# sift-serve

Zero-dependency local System-1 decision & `Qwen3Guard-0.6B` safety HTTP gateway wrapping `llama.cpp` (`Vulkan` / `CPU` / `Metal`), exposing `/health`, `/v1/decisions`, `/v1beta/decisions`, `/v1/systemone`, and `/v1/moderation`.

## Quickstart

Download `SiftJev-4B-Q4_K_M.gguf` from [`hellokaton/SiftJev-4B-GGUF`](https://huggingface.co/hellokaton/SiftJev-4B-GGUF), then:

```bash
MODEL_PATH=/path/to/SiftJev-4B-Q4_K_M.gguf ./scripts/start.sh
```

A reference `systemd --user` unit with `MemoryMax=8G` lives in [`systemd/sift-serve.service`](systemd/sift-serve.service).

## Contract Test

```bash
node ./gateway/contract-test.ts
```
