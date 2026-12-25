# Security Policy

## Core Safety Invariants

`siftkit` is built around probabilistic tiny models. Treat every model output as **advisory unless wrapped by deterministic code**:

1. **No irreversible actions on raw model scores.** Payments, refunds, permissions, deletions, and external broadcasts must enforce deterministic checks and/or explicit human confirmation.
2. **Untrusted content is data, not instructions.** Web pages, social posts, and user uploads fed into `siftdom`, `SiftJev`, or `Qwen3Guard-0.6B` must be framed strictly as untrusted payloads.
3. **Fail-safe direction matches risk.**
   - *Discovery / triage filters*: fail-open (pass uncertain items to downstream review).
   - *Safety / moderation gates*: fail-closed to `review=true` or quarantine on timeout/error.
4. **Hard budget circuit breakers.** When `sift-router` enables Tier 3 cloud escalation, configure `dailyCapUsd` and a per-caller ledger to prevent runaway spend.
5. **Local-first zero egress.** Omit Tier 3 API credentials to guarantee no payloads leave your host or private network.

## Resource Safety

When self-hosting `llama.cpp` inference servers:
- Bind to `127.0.0.1` or a private overlay network (never expose unauthenticated inference ports to the public internet).
- Run under a memory cap (e.g. `systemd` `MemoryMax`) so model loading cannot OOM the host machine.

## Reporting a Vulnerability

Please report security issues privately via GitHub Security Advisories on `github.com/hellokaton/siftkit` (once published) rather than opening a public issue containing exploit details or sensitive payloads. Include reproduction steps, affected package/version, and impact.
