# Roadmap

Concrete, scoped milestones — no speculative vaporware.

## v0.1.0 (Completed Locally)

- [x] `siftdom` v2 (`65.67 KB` gz, `0` deps, `#1` on `WebMainBench` zero-shot `0.9011` & `28/28` fresh live OOS, audited `PASS`)
- [x] `sift-router` zero-dep 3-tier cascade SDK with `val`-only Split Conformal / Mondrian gating & UTC+8 USD circuit breaker (audited `PASS`)
- [x] `sift-serve` dual-model local `llama.cpp` System-1 + `Qwen3Guard-0.6B` safety gateway with `systemd` `MemoryMax=8G` (audited `PASS`)
- [x] `sift-compile` one-click task-agnostic tiny model compiler (`1-sentence spec + 40 seeds` -> `6.4–7.6 KB` gz `.ts` classifier in `node:vm` sandbox, audited `PASS`)
- [x] `SiftJev-4B` (`Q4_K_M` & `Q8_0` GGUF + 5-dimension `val` ablations + `12/12` live OOS checks, audited `PASS`)
- [x] Clean public `siftkit` git repository initialized locally after strict zero-secret / zero-PII / zero-internal-name audit (no remote push until explicitly authorized)

## v0.2 — Closing Verified Gaps & Public Registry Release

- [ ] Close `siftdom` English long-body gap (`WCXB test` `0.8961` → `>=0.925`) and `defuddle_zeroshot` unit-test regression (`0.8571` → `>=0.91`)
- [ ] Publish `siftdom` and `sift-router` to npm under `Apache-2.0` (manual author approval)
- [ ] Publish `SiftJev-4B-GGUF` (`Q4_K_M` / `Q8_0`) + reproducible evaluation harness to Hugging Face (manual author approval)

## v0.3 — Faster Tiers & Agent Tooling

- [ ] Optional `SiftJev-9B` checkpoint trained with native CUDA `causal-conv1d` DeltaNet kernels
- [ ] `<30 ms` multilingual encoder tier (`mmBERT-base` / `bge-m3` ONNX INT8) between `<70 KB` GBDTs and `4B` System-1 LLM
- [ ] Low-power backend benchmarks (AMD XDNA 2 NPU & Apple Silicon MLX)
- [ ] Lightweight MCP server exposing `siftdom`, `sift-compile`, and `sift-router` to coding and workflow agents
