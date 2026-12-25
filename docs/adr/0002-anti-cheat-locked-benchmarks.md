# ADR 0002: Cryptographically Locked, Domain-Disjoint Benchmarks

- **Status:** Accepted
- **Date:** 2026-12-25
- **Author:** `hellokaton`

## Context

Small models trained on web scrapes or LLM-distilled datasets are notoriously easy to fool: random row splits leak templates across domains, inspecting blind failures during iteration leaks test information into heuristics, and grading a distilled student with its own teacher measures imitation rather than real accuracy.

## Decision

Enforce five mandatory anti-cheat invariants across every `siftkit` experiment:
1. Blind evaluation files are SHA-256 locked (`chmod 444`) **before** model or feature code is written.
2. Zero registrable-domain (`eTLD+1`), author, or near-duplicate shingle overlap between train/val and blind/OOS suites.
3. No hardcoded site/domain rules in model code or feature extractors.
4. No same-source teacher-only grading.
5. Headline numbers require independent script reproduction plus fresh unseen live OOS checks, and regressions are published next to wins.

## Consequences

- **Positive**: Results hold up under external scrutiny and generalize to unseen real-world inputs.
- **Negative**: Lower headline vanity numbers than leaky benchmarks; slower iteration because blind suites cannot be cherry-picked.
