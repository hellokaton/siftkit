"""Run short-text classifiers on a local CPU or fit one on your own labels."""
import argparse
import contextlib
import hashlib
import json
import os
from pathlib import Path
import shutil
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request

import numpy as np

ROOT = Path(__file__).resolve().parent
VERSION = '0.2.0'
MODEL_SHA = '96b6ecfe7ae76b21172b75c749648d979a003d53fa80bfb4c70c0f1a2d19693a'
HTTP = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def checksum(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def verify():
    if checksum(ROOT / 'model.gguf') != MODEL_SHA:
        raise ValueError('Unexpected model. Check the package checksum.')
    manifest = ROOT / 'SHA256SUMS'
    if not manifest.exists():
        return
    for line in manifest.read_text().splitlines():
        digest, name = line.split('  ', 1)
        if not name or Path(name).name != name:
            raise ValueError('Invalid manifest path')
        if name != 'model.gguf' and checksum(ROOT / name) != digest:
            raise ValueError(f'Unexpected file contents: {name}')


@contextlib.contextmanager
def server():
    binary = shutil.which(os.getenv('LLAMA_SERVER') or 'llama-server')
    if not binary:
        raise ValueError('Install llama-server and set LLAMA_SERVER to its path.')
    with socket.socket() as s:
        s.bind(('127.0.0.1', 0))
        port = s.getsockname()[1]
    url = f'http://127.0.0.1:{port}'
    args = [binary, '-m', str(ROOT / 'model.gguf'), '--host', '127.0.0.1',
            '--port', str(port), '-c', '2048', '-b', '2048', '-ub', '2048',
            '--parallel', '1', '--cache-ram', '0', '-t', '3', '--embedding',
            '--pooling', 'last', '--embd-normalize', '-1', '-ngl', '0', '--device', 'none']
    env = os.environ.copy()
    env['LD_LIBRARY_PATH'] = os.pathsep.join(filter(None, [
        str(Path(binary).resolve().parent), env.get('LD_LIBRARY_PATH')]))
    process = subprocess.Popen(args, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(300):
            if process.poll() is not None:
                raise RuntimeError('llama-server exited. Check the build and local memory.')
            try:
                with HTTP.open(url + '/health', timeout=1) as resp:
                    if resp.status == 200:
                        break
            except (urllib.error.URLError, TimeoutError):
                time.sleep(.1)
        else:
            raise TimeoutError('llama-server startup timed out')
        yield url
    finally:
        process.terminate()
        try:
            process.wait(timeout=8)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait()


def validate_text(text):
    if not isinstance(text, str) or not text.strip() or len(text) > 520 or '<|' in text:
        raise ValueError('Expected 1–520 characters of plain text without control tokens.')
    return text.strip()


def vector(url, text, lang, spec):
    if lang not in ('zh', 'en') or lang not in spec:
        raise ValueError('Language not supported for this task')
    instruction, labels = spec[lang]
    options = '\n'.join(f'{chr(65+i)}. {label}' for i, label in enumerate(labels))
    tail = '只回答字母。' if lang == 'zh' else 'Reply with just the letter.'
    prompt = (f'<|im_start|>user\n{validate_text(text)}\n{instruction}\n{options}\n{tail}'
              '<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n\n')
    body = json.dumps({'content': prompt, 'embd_normalize': -1}).encode()
    req = urllib.request.Request(url + '/embedding', body, {'Content-Type': 'application/json'})
    with HTTP.open(req, timeout=60) as response:
        obj = json.load(response)
    vec = (obj[0] if isinstance(obj, list) else obj)['embedding']
    x = np.asarray(vec, dtype=np.float32).squeeze()
    if x.shape != (1024,) or not np.isfinite(x).all():
        raise ValueError('Invalid embedding')
    return x


def softmax(z):
    e = np.exp(z - z.max(axis=-1, keepdims=True))
    return e / e.sum(axis=-1, keepdims=True)


def fit(x, y, n, spec):
    from sklearn.linear_model import LogisticRegression
    x = np.asarray(x, dtype=float)
    y = np.asarray(y)
    if not 0 < n < len(x):
        raise ValueError('Training and validation are both required.')
    mu = x[:n].mean(0)
    sd = np.maximum(x[:n].std(0), 1e-5) ** .5
    scale = np.sqrt(np.mean(np.sum(((x[:n] - mu) / sd) ** 2, axis=1)))
    count = len(next(iter(spec.values()))[1])
    if scale < 1e-8 or any(set(part) != set(range(count)) for part in (y[:n], y[n:])):
        raise ValueError('Use distinct examples and include every class in both splits.')
    model = LogisticRegression(C=5).fit((x[:n] - mu) / sd / scale, y[:n])
    w = model.coef_ / sd / scale
    b = model.intercept_ - w @ mu
    if count == 2:
        w = np.vstack([np.zeros_like(w), w])
        b = np.r_[0., b]
    w, b = w.astype('<f2'), b.astype('<f4')
    if not np.isfinite(w).all() or not np.isfinite(b).all():
        raise ValueError('Cannot represent classifier in FP16')
    z = x[n:] @ w.astype(float).T + b
    def loss(t):
        return -np.log(softmax(z / t)[np.arange(len(z)), y[n:]] + 1e-12).mean()
    temp = min(np.geomspace(.1, 10, 51), key=loss)
    scores = softmax(z / temp).max(1)
    return dict(w=w, b=b, temp=temp, threshold=np.sort(scores)[-int(np.ceil(.8 * len(z)))],
                spec=json.dumps(spec, ensure_ascii=False), model=MODEL_SHA)


def predict(x, lang, head):
    spec = json.loads(str(head['spec']))
    z = (head['w'].astype(float) @ x + head['b']) / float(head['temp'])
    probs = softmax(z)
    if not np.isfinite(probs).all() or not 0 <= float(head['threshold']) <= 1:
        raise ValueError('Invalid head')
    best = int(probs.argmax())
    score = float(probs[best])
    abstain = score < float(head['threshold'])
    return dict(suggestion=None if abstain else spec[lang][1][best], abstain=abstain,
                score=round(score, 5), requires_review=True)


def load(path):
    loaded = np.load(path, allow_pickle=False)
    if not isinstance(loaded, np.lib.npyio.NpzFile):
        raise ValueError('Expected a SiftKit NPZ file')
    with loaded as data:
        obj = dict(data)
    if str(obj['model']) != MODEL_SHA:
        raise ValueError('Classifier is for another model')
    spec = json.loads(str(obj['spec']))
    if not isinstance(spec, dict) or len(spec) != 1 or not set(spec) <= {'zh', 'en'}:
        raise ValueError('Invalid classifier language')
    _, labels = next(iter(spec.values()))
    if (not 2 <= len(labels) <= 10 or obj['w'].shape != (len(labels), 1024)
            or obj['b'].shape != (len(labels),) or not .1 <= float(obj['temp']) <= 10
            or not 0 <= float(obj['threshold']) <= 1):
        raise ValueError('Invalid classifier dimensions or calibration')
    return obj


def train(source, dest):
    cfg = json.loads(source.read_text(encoding='utf-8'))
    lang, labels = cfg['lang'], cfg['labels']
    if not isinstance(labels, list):
        raise ValueError('Expected a list of labels')
    labels = [validate_text(label) for label in labels]
    if (lang not in ('zh', 'en') or
            not 2 <= len(labels) <= 10 or len(set(labels)) != len(labels) or
            any(len(label) > 50 for label in labels)):
        raise ValueError('Expected zh/en and 2–10 distinct short labels')
    if not cfg['train'] or not cfg['validation']:
        raise ValueError('Training and validation are both required.')
    spec = {lang: [validate_text(cfg['task']), labels]}
    rows = cfg['train'] + cfg['validation']
    texts = [validate_text(r['text']) for r in rows]
    y = [labels.index(validate_text(r['label'])) for r in rows]
    if len({s.casefold() for s in texts}) != len(rows):
        raise ValueError('Remove repeated examples across both splits')
    n = len(cfg['train'])
    if any(set(part) != set(range(len(labels))) for part in (y[:n], y[n:])):
        raise ValueError('Include every class in both splits.')
    if dest.exists():
        raise ValueError('Choose a new output filename.')
    with server() as url:
        head = fit([vector(url, t, lang, spec) for t in texts], y, n, spec)
    with dest.open('xb') as f:
        np.savez(f, **head)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--version', action='version', version=VERSION)
    sub = p.add_subparsers(dest='cmd', required=True)
    sub.add_parser('check')
    run = sub.add_parser('run')
    run.add_argument('--head', type=Path, required=True)
    evaluate = sub.add_parser('evaluate')
    evaluate.add_argument('--head', type=Path, required=True)
    fit_cmd = sub.add_parser('fit')
    fit_cmd.add_argument('data', type=Path)
    fit_cmd.add_argument('output', type=Path)
    args = p.parse_args()
    verify()
    if args.cmd == 'check':
        print(f'SiftKit {VERSION} verified')
        return
    if args.cmd == 'fit':
        train(args.data, args.output)
        return
    h = load(args.head)
    with server() as url:
        spec = json.loads(str(h['spec']))
        lang = next(iter(spec))
        if args.cmd == 'evaluate':
            from evaluate import evaluate_stream
            evaluate_stream(sys.stdin, spec[lang][1], h,
                            lambda text: vector(url, text, lang, spec))
            return
        for line in sys.stdin:
            if not line.strip():
                continue
            start = time.monotonic()
            try:
                r = json.loads(line)
                if not isinstance(r, dict) or set(r) != {'text'}:
                    raise ValueError('Invalid record')
                x = vector(url, r['text'], lang, spec)
                out = predict(x, lang, h)
            except (ValueError, TypeError, KeyError, OSError, RecursionError):
                out = dict(suggestion=None, abstain=True, requires_review=True,
                           error='Invalid input or unavailable inference')
            out['ms'] = round(1000 * (time.monotonic() - start), 1)
            print(json.dumps(out, ensure_ascii=False), flush=True)


if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError, RuntimeError, KeyError, TypeError, ImportError) as exc:
        sys.exit(str(exc))
