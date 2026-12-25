# Data Policy & Open-Source Hygiene

This repository enforces a strict boundary between **publishable open artifacts** and **private / restricted data**.

## What MAY Be Published in `siftkit`

- All source code, schemas, CLI tooling, and unit tests (`Apache-2.0`).
- Compiled zero-dependency L1 models (`siftdom`, synthetic-trained reference scorers) containing **numeric tree thresholds only** — zero raw text, zero URLs, zero domain lists.
- Synthetic data generators (`scripts/generate_*.py`) and deterministic seeds.
- Benchmark evaluation harnesses, SHA-256 lock manifests, and aggregate metric JSONs containing **zero raw restricted texts**.
- Publicly licensed upstream datasets referenced by download script + checksum (respecting original licenses such as `WebMainBench`, `WCXB`, etc.).
- Model adapter/merged weights (`SiftJev-*`) after passing PII, leakage, and upstream-license audits.

## What MUST NEVER Be Committed or Published

- **Private / organizational data**: internal chat logs, employee/creator names, phone numbers, emails, invoices, financial receipts, or proprietary business labels.
- **Raw scraped social payloads**: full X, Xiaohongshu, WeChat MP, or third-party user posts without redistribution rights. (Keep fetch/normalize scripts and aggregate anonymized benchmark manifests only.)
- **Secrets & credentials**: API keys, bearer tokens, `.env` files, cloud configs, SSH keys, or relay endpoints.
- **Large binary weights & caches**: `.gguf`, `.safetensors`, `.pt`, `.bin`, `.tar.gz`, `node_modules/`, `.venv/`.

## Pre-Release Verification Checklist

Run before every public release or `git push`:

1. Secret scan (regex + high-entropy check across staged files and git history).
2. PII scan (emails, phone numbers, national IDs, private URLs, handles).
3. Verify `.gitignore` excludes `models/`, `data/raw/`, `*.env`, `*.gguf`, `*.safetensors`, `*.log`, `*.tar.gz`.
4. Confirm every external dataset cited includes source URL, license, and retrieval date.
5. Verify no benchmark split overlaps with training data (zero domain/author/hash overlap).

## Takedown / Removal

If any third-party dataset reference or sample raises a licensing or privacy concern, open an issue (or contact the maintainer directly) and it will be removed promptly.
