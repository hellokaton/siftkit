# How much do extra labels help?

Two independent three-class tasks, each with 480 training examples, 120 calibration examples and 300 test examples. Each split and training prefix is balanced across labels. The model starts fresh at each size. We removed matching text from the preceding pilot. Source labels may be noisy. These are task comparisons, not a language comparison.

* Chinese news uses sports, finance and technology headlines from a reshuffled subset of [TNEWS validation](https://huggingface.co/datasets/clue/clue/tree/28178267a609dd08bdc703dd6c931dfc2c2f4431/tnews). This is not the official leaderboard task. Authors were not separated.
* English triage uses maintainer labels on [public GitHub issues](https://github.com/cli/cli/issues) for bugs, feature requests, and questions or documentation. Training, calibration and testing used 11, 4 and 7 different repositories respectively. We excluded pull requests and conflicting labels and removed form headers and label prefixes. Text was redacted and limited to 520 characters. No issue texts, titles or IDs are distributed.

The frozen GGUF row uses the public CPU backbone in this release. Its historical embedding prompt used a different end-of-message delimiter. The release uses the tokenizer's complete marker, so this is an experiment on the same weights, not a claim about replaying the packaged CLI. We fitted standardized logistic classifiers and evaluated FP16 coefficients. The other rows are separate BF16 GPU experiments, five epochs of rank-four LoRA on query and value projections for BGE-M3 and down projections for Qwen3.5. None of those adapters ship here.

Each accuracy column counts correct answers out of 300 with no abstentions. Macro F1, confidence diagnostics and the risk table use the 480-example fit. Calibration uses one temperature selected by validation log loss. ECE uses ten equal-width bins. High confidence means a top probability of at least 0.90. A zero denominator indicates no predictions above the cutoff.

| Task | Model | 45 | 120 | 240 | 480 | Macro F1 | ECE before → after | High-confidence errors before → after |
|---|---|---:|---:|---:|---:|---:|---|---|
| zh | Qwen3.5 0.8B GGUF | 228 | 232 | 233 | 234 | 0.7802 | 0.0368 → 0.0449 | 2/93 → 1/83 |
| zh | BGE-M3 LoRA | 220 | 228 | 227 | 232 | 0.7737 | 0.1212 → 0.0449 | 24/206 → 1/64 |
| zh | Qwen3.5 0.8B LoRA | 226 | 233 | 245 | 240 | 0.7995 | 0.0426 → 0.0962 | 2/94 → 0/71 |
| zh | Qwen3.5 4B LoRA | 234 | 237 | 241 | 238 | 0.793 | 0.1131 → 0.0453 | 21/207 → 1/92 |
| en | Qwen3.5 0.8B GGUF | 187 | 197 | 211 | 208 | 0.6934 | 0.0854 → 0.065 | 7/80 → 0/11 |
| en | BGE-M3 LoRA | 142 | 182 | 190 | 212 | 0.706 | 0.1724 → 0.0331 | 35/193 → 2/25 |
| en | Qwen3.5 0.8B LoRA | 205 | 210 | 206 | 210 | 0.7012 | 0.1513 → 0.057 | 22/161 → 1/37 |
| en | Qwen3.5 4B LoRA | 237 | 235 | 225 | 234 | 0.7747 | 0.1951 → 0.071 | 57/278 → 0/0 |

## When the classifier abstains

The first error fraction applies a fixed cutoff fitted to keep 80% of calibration examples. The remaining columns are retrospective diagnostics on ranked test scores. The last two count the largest prefix out of 300 with observed error at or below the stated level. These test-set maxima cannot set deployment thresholds.

| Task | Model | Fixed cutoff errors | At 50% | At 70% | At 80% | Kept at ≤5% error | Kept at ≤10% error |
|---|---|---:|---:|---:|---:|---:|---:|
| zh | Qwen3.5 0.8B GGUF | 37/240 | 12/150 | 28/210 | 37/240 | 112 | 165 |
| zh | BGE-M3 LoRA | 33/228 | 15/150 | 27/210 | 38/240 | 102 | 182 |
| zh | Qwen3.5 0.8B LoRA | 27/236 | 7/150 | 21/210 | 30/240 | 172 | 221 |
| zh | Qwen3.5 4B LoRA | 39/254 | 9/150 | 22/210 | 34/240 | 143 | 202 |
| en | Qwen3.5 0.8B GGUF | 68/250 | 30/150 | 56/210 | 64/240 | 25 | 87 |
| en | BGE-M3 LoRA | 58/250 | 20/150 | 44/210 | 53/240 | 21 | 71 |
| en | Qwen3.5 0.8B LoRA | 63/256 | 19/150 | 43/210 | 56/240 | 64 | 137 |
| en | Qwen3.5 4B LoRA | 46/240 | 16/150 | 40/210 | 46/240 | 86 | 145 |

More labels helped the encoder on issue triage, but the largest prefix did not always win. On English issues the calibrated 4B run had no predictions above 0.90. A smaller error count can simply reflect fewer suggestions. Check both the denominator and the source distribution.

[Aggregate results](metrics.json) include approximate Wilson 95% intervals. They do not adjust for correlated repositories or selection of a cutoff after inspection. These data were accessed on 2026-12-26. Raw evaluation sets are excluded. Use the evaluate command on a separate labeled set from your own traffic.
