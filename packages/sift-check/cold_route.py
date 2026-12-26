"""Binary prototype router using the public SiftKit 0.2.0 frozen base."""
import contextlib
import hashlib
import http.client
import json
import math
import os
from pathlib import Path
import shutil
import socket
import subprocess
import tempfile
import time

MODEL_SHA = "96b6ecfe7ae76b21172b75c749648d979a003d53fa80bfb4c70c0f1a2d19693a"
LABELS = ("other", "target")
WIDTH = 1024
SCHEMA = "siftkit-binary-prototype-v1"


class UnixHTTPConnection(http.client.HTTPConnection):
    def __init__(self, socket_path, timeout):
        super().__init__("localhost", timeout=timeout)
        self.socket_path = socket_path

    def connect(self):
        self.sock = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
        self.sock.settimeout(self.timeout)
        self.sock.connect(self.socket_path)


def request(socket_path, endpoint, body=None, timeout=30):
    with contextlib.closing(UnixHTTPConnection(socket_path, timeout)) as conn:
        if body is None:
            conn.request("GET", endpoint)
        else:
            conn.request("POST", endpoint, json.dumps(body), {"Content-Type": "application/json"})
        response = conn.getresponse()
        if endpoint == "/health":
            return response.status == 200
        if response.status != 200:
            raise RuntimeError(f"Local embedding returned HTTP {response.status}")
        return json.load(response)


@contextlib.contextmanager
def server(base):
    with Path(base).open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != MODEL_SHA:
            raise ValueError("Expected the exact SiftKit 0.2.0 public GGUF")
    binary = shutil.which(os.environ.get("LLAMA_SERVER") or "llama-server")
    if not binary:
        raise RuntimeError("Set LLAMA_SERVER to the installed llama-server b13710 executable")
    binary = Path(binary).resolve()
    env = os.environ.copy()
    env["LD_LIBRARY_PATH"] = os.pathsep.join(filter(None, [
        str(binary.parent), env.get("LD_LIBRARY_PATH"),
    ]))
    with tempfile.TemporaryDirectory(prefix="sr-") as folder:
        address = str(Path(folder) / "s.sock")
        args = [str(binary), "-m", str(Path(base).resolve()), "--host", address,
                "-c", "2048", "-b", "2048", "-ub", "2048", "--parallel", "1",
                "--cache-ram", "0", "-t", "3", "--embedding", "--pooling", "last",
                "--embd-normalize", "-1", "-ngl", "0", "--device", "none"]
        with subprocess.Popen(args, env=env, stdin=subprocess.DEVNULL,
                              stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) as proc:
            try:
                for _ in range(150):
                    if proc.poll() is not None:
                        raise RuntimeError(f"llama-server exited with status {proc.returncode}")
                    try:
                        if request(address, "/health", timeout=.3):
                            break
                    except OSError:
                        pass
                    time.sleep(.1)
                else:
                    raise TimeoutError("llama-server startup timed out")
                yield address
            finally:
                if proc.poll() is None:
                    proc.terminate()
                try:
                    proc.wait(timeout=4)
                except subprocess.TimeoutExpired:
                    proc.kill()
                    proc.wait()


def validate(text):
    if not isinstance(text, str) or not text.strip() or len(text) > 520 or "<|" in text:
        raise ValueError("Expected 1–520 plain-text characters without control tokens")
    return text.strip()


def unit(vector):
    scale = math.hypot(*vector)
    if not math.isfinite(scale) or scale == 0:
        raise ValueError("Invalid embedding")
    return [value / scale for value in vector]


def embeddings(texts, base):
    with server(base) as address:
        for text in texts:
            prompt = (
                f"<|im_start|>user\n{text}\nClassify the text.\nA. other\nB. target\n"
                "Reply with just the letter.<|im_end|>\n<|im_start|>assistant\n"
                "<think>\n\n</think>\n\n"
            )
            response = request(address, "/embedding", {"content": prompt, "embd_normalize": -1})
            vector = response[0]["embedding"]
            if len(vector) == 1:
                vector = vector[0]
            if len(vector) != WIDTH:
                raise ValueError("Unexpected embedding width")
            yield unit(vector)


def digest(text):
    return hashlib.sha256(text.casefold().encode()).digest()


def dot(a, b):
    return math.fsum(x * y for x, y in zip(a, b, strict=True))


def sigmoid(logit):
    if logit >= 0:
        return 1 / (1 + math.exp(-logit))
    exp = math.exp(logit)
    return exp / (1 + exp)


def train(texts: list[str], labels: list[str], out: Path, base: Path) -> None:
    """Fit class directions, then calibrate on a disjoint label-stratified split."""
    texts = [validate(text) for text in texts]
    if len(texts) != len(labels) or set(labels) != set(LABELS):
        raise ValueError("Expected matching binary labels: other and target")
    if len({text.casefold() for text in texts}) != len(texts):
        raise ValueError("Deduplicate texts before splitting")
    groups = [sorted((text for text, tag in zip(texts, labels) if tag == label), key=digest)
              for label in LABELS]
    if any(len(group) < 2 for group in groups):
        raise ValueError("Calibration requires at least two examples per label")
    if Path(out).exists():
        raise FileExistsError(out)

    vectors = dict(zip(texts, embeddings(texts, base), strict=True))
    fit_count = [len(group) - max(1, len(group) // 3) for group in groups]
    means = []
    validation = []
    for label, group, count in zip(LABELS, groups, fit_count, strict=True):
        means.append([math.fsum(values) / count
                      for values in zip(*(vectors[text] for text in group[:count]), strict=True)])
        validation.extend((vectors[text], label) for text in group[count:])
    # Scale coordinates using only fit examples, following SiftKit Local's variance floor.
    fit_vectors = [vectors[text] for group, count in zip(groups, fit_count, strict=True)
                   for text in group[:count]]
    spread = []
    for values in zip(*fit_vectors, strict=True):
        center = math.fsum(values) / len(values)
        variance = math.fsum((value - center) ** 2 for value in values) / len(values)
        spread.append(math.sqrt(max(variance, 1e-5)))
    other, target = means
    delta = unit([(b - a) / scale for a, b, scale in zip(other, target, spread, strict=True)])
    bias = -.5 * (dot(other, delta) + dot(target, delta))
    typical_margin = math.hypot(*(dot(vector, delta) + bias for vector in fit_vectors))
    typical_margin = max(typical_margin / math.sqrt(len(fit_vectors)), 1e-8)
    delta = [value / typical_margin for value in delta]
    bias /= typical_margin
    calibration = [(dot(vector, delta) + bias) * (1 if label == "target" else -1)
                   for vector, label in validation]

    def log_loss(scale):
        # Shrink the temperature fit toward an even score when validation is scarce.
        return .5 * scale ** 2 + math.fsum(
            max(0, -z * scale) + math.log1p(math.exp(-abs(z * scale))) for z in calibration
        )

    scale = min((0.0, *(2 ** (step / 4) for step in range(-24, 13))), key=log_loss)
    head = {"schema": SCHEMA, "base_sha256": MODEL_SHA, "delta": delta, "bias": bias,
            "scale": scale, "fit_count": sum(fit_count), "calibration_count": len(validation)}
    with Path(out).open("x", encoding="utf-8") as file:
        json.dump(head, file, allow_nan=False, separators=(",", ":"))
        file.write("\n")


def scores(texts: list[str], path: Path, base: Path) -> list[float]:
    """Return target probabilities in input order."""
    head = json.loads(Path(path).read_text(encoding="utf-8"))
    if (head["schema"] != SCHEMA or head["base_sha256"] != MODEL_SHA
            or len(head["delta"]) != WIDTH
            or not all(math.isfinite(value) for value in [head["bias"], *head["delta"]])
            or not 0 <= head["scale"] <= 8):
        raise ValueError("Invalid binary classifier artifact")
    texts = [validate(text) for text in texts]
    if not texts:
        return []
    return [sigmoid((dot(vector, head["delta"]) + head["bias"]) * head["scale"])
            for vector in embeddings(texts, base)]
