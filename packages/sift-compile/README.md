# sift-compile

One-click task-agnostic tiny model compiler: pass a **1-sentence task spec + 30–50 labeled seed examples**, and `sift-compile` synthesizes candidate pure-TS features + boundary counterfactuals offline, validates them inside a hermetic `node:vm` sandbox, fits Split Conformal abstention quantiles, and emits a standalone `<50 KB`, zero-dependency TypeScript classifier (`6–74 µs` p50).

## Quickstart

```bash
python3 -m py_compile sift/compiler.py eval.py
node --check sift/sandbox_eval.mjs
./bin/sift-compile --help
```

## Verified Results

See [`../../docs/BENCHMARKS.md`](../../docs/BENCHMARKS.md) for the locked 3-task blind evaluation across Chinese social promo detection, phishing risk gating, and 3-class DevOps issue triage.
