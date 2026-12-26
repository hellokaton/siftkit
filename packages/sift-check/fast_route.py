"""Offline binary classifier using the optional official fastText CLI."""

import os
from pathlib import Path
import re
import shutil
import subprocess
from tempfile import TemporaryDirectory
import unicodedata
from zipfile import BadZipFile, ZipFile

_LABEL_PREFIX = "@class:"
_LABELS = {label: f"{_LABEL_PREFIX}{label}" for label in ("target", "other")}
_METADATA = {b"siftkit-fasttext-1\nword\n": "word", b"siftkit-fasttext-1\nchar\n": "char"}
_MODEL = "model.ftz"
_MODE = "tokenizer.txt"


def _tokens(text: str, mode: str) -> str:
    words = re.findall(r"\w+", unicodedata.normalize("NFKC", text).casefold())
    return " ".join(words if mode == "word" else "".join(words))


def _run(
    executable: str,
    command: str,
    *args: str,
    data: bytes | None = None,
) -> bytes:
    try:
        result = subprocess.run(
            [executable, command, *args],
            stdin=subprocess.DEVNULL if data is None else None,
            input=data,
            stdout=subprocess.DEVNULL if data is None else subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            check=True,
            timeout=15 if command == "predict-prob" else 180,
        )
    except (OSError, ValueError, subprocess.SubprocessError):
        raise ValueError(f"fastText {command} failed. Check the local installation and model.") from None
    return result.stdout or b""


def train(
    texts: list[str], labels: list[str], out: Path, mode: str, executable: str = "fasttext"
) -> None:
    """Train on both classes and atomically publish a new quantized model bundle."""
    if mode not in _METADATA.values():
        raise ValueError("Unsupported fastText tokenization mode.")
    if len(texts) != len(labels) or set(labels) != _LABELS.keys():
        raise ValueError("Training requires one label per text and both target and other labels.")
    if out.exists() or out.is_symlink():
        raise ValueError("Choose a new fastText model path.")

    try:
        with TemporaryDirectory(dir=out.parent) as directory:
            scratch = Path(directory)
            prepared = scratch / "train.txt"
            with prepared.open("w", encoding="utf-8", newline="\n") as output:
                for text, label in zip(texts, labels):
                    tokens = _tokens(text, mode)
                    if not tokens:
                        raise ValueError("Training text must contain tokens.")
                    output.write(f"{_LABELS[label]} {tokens}\n")

            prefix = scratch / "model"
            paths = ["-input", str(prepared), "-output", str(prefix)]
            _run(
                executable, "supervised", *paths, "-label", _LABEL_PREFIX,
                "-lr", "1.0", "-epoch", "25", "-wordNgrams", "2", "-bucket", "200000",
                "-dim", "50", "-loss", "softmax", "-thread", "1", "-seed", "37",
                "-verbose", "0",
            )
            _run(
                executable, "quantize", *paths, "-cutoff", "9000", "-dsub", "2",
                "-qnorm", "-thread", "1", "-verbose", "0",
            )

            bundle = scratch / "bundle.zip"
            with ZipFile(bundle, "w") as archive:
                archive.write(prefix.with_suffix(".ftz"), _MODEL)
                archive.writestr(_MODE, f"siftkit-fasttext-1\n{mode}\n")
            bundle.chmod(0o600)
            os.link(bundle, out)
    except FileExistsError:
        raise ValueError("Choose a new fastText model path.") from None
    except (OSError, UnicodeError):
        raise ValueError("Could not write the fastText model bundle.") from None


def _target_score(row: bytes) -> float:
    parts = row.split()
    expected = {value.encode("ascii") for value in _LABELS.values()}
    if len(parts) != 4 or set(parts[::2]) != expected:
        raise ValueError("Invalid fastText prediction labels.")
    try:
        probabilities = dict(zip(parts[::2], map(float, parts[1::2])))
    except ValueError:
        raise ValueError("Invalid fastText confidence.") from None
    # fastText adds a small epsilon in log space before printing probabilities.
    if any(not 0.0 <= value <= 1.00002 for value in probabilities.values()):
        raise ValueError("Invalid fastText confidence.")
    return min(1.0, probabilities[_LABELS["target"].encode("ascii")])


def scores(texts: list[str], path: Path, executable: str = "fasttext") -> list[float]:
    """Return local model confidence for target. Empty inputs score zero."""
    try:
        with ZipFile(path) as archive:
            if sorted(archive.namelist()) != [_MODEL, _MODE]:
                raise ValueError("Unsupported fastText model bundle.")
            with archive.open(_MODE) as metadata:
                mode = _METADATA.get(metadata.read(max(map(len, _METADATA)) + 1))
            if mode is None:
                raise ValueError("Unsupported fastText model bundle.")

            prepared = [_tokens(text, mode) for text in texts]
            nonempty = [tokens for tokens in prepared if tokens]
            if not nonempty:
                return [0.0] * len(texts)

            with TemporaryDirectory() as directory:
                model = Path(directory) / _MODEL
                with archive.open(_MODEL) as source, model.open("wb") as output:
                    shutil.copyfileobj(source, output)
                result = _run(
                    executable, "predict-prob", str(model), "-", "2",
                    data=("\n".join(nonempty) + "\n").encode("utf-8"),
                )
    except (OSError, UnicodeError, BadZipFile, RuntimeError, NotImplementedError):
        raise ValueError("Could not read the fastText model bundle.") from None

    rows = result.splitlines()
    if len(rows) != len(nonempty):
        raise ValueError("Unexpected number of fastText predictions.")
    predictions = iter(map(_target_score, rows))
    return [next(predictions) if tokens else 0.0 for tokens in prepared]


def warm(stack, path):
    """One local process per language, used sequentially inside an ExitStack."""
    import select

    with ZipFile(path) as archive:
        mode = _METADATA.get(archive.read(_MODE))
        if mode is None:
            raise ValueError("Unsupported tokenization.")
        scratch = Path(stack.enter_context(TemporaryDirectory()))
        model = scratch / _MODEL
        model.write_bytes(archive.read(_MODEL))
    proc = stack.enter_context(subprocess.Popen(
        ["fasttext", "predict-prob", str(model), "-", "2"], stdin=subprocess.PIPE,
        stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
    ))

    def stop():
        if proc.poll() is None:
            proc.kill()

    stack.callback(stop)

    def score(text):
        data = _tokens(text, mode).encode("utf-8")
        if not data:
            return 0.
        if len(data) > 4000:
            raise ValueError("Use batch inference for long inputs.")
        proc.stdin.write(data + b"\n")
        proc.stdin.flush()
        if not select.select([proc.stdout], [], [], 2)[0]:
            stop()
            raise TimeoutError("No local prediction.")
        return _target_score(proc.stdout.readline(256))

    return score
