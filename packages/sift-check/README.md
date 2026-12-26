# SiftKit local triage · 0.3.0-rc.1

[中文](README.zh-CN.md) · [Agent instructions](SKILL.md) · [Public results](examples/RESULTS.md)

Give an agent the Markdown file and one request. “Find a costly decision in this repo, try a reversible local shortcut, and show me what it gets wrong on later data. Keep it offline.” The Markdown includes an independent count check that runs with just Python. For a standalone smoke test, run `python3 route.py demo` from this folder. It uses a temporary synthetic fixture. No downloads, external calls or service changes.

Use [cleanlab](https://github.com/cleanlab/cleanlab) for label quality, [Great Expectations](https://github.com/great-expectations/great_expectations) and [pandera](https://github.com/unionai-oss/pandera) for validation, [ydata-profiling](https://github.com/ydataai/ydata-profiling) for profiling and [fastText](https://github.com/facebookresearch/fastText) for classification. SiftKit combines a file-specific error floor, conflicting record pairs, forward comparisons and a reversible routing check. It claims no new ML algorithm. The base commands use Python 3.11+ on Linux. Code is Apache-2.0. Datasets, backends and models retain their own licenses. Project links checked 2026-12-26.

## Check a table before training

```sh
python3 .
python3 . examples/current.csv --fields request --try plan,region
python3 . examples/current.csv --fields request --target response --try plan,region --history examples/history.csv --json
python3 build.py sift-check.pyz
python3 sift-check.pyz --version
```

The optional zipapp contains just the table checker. Use UTF-8 CSV with unique headers. Only choose inputs visible at decision time. Data records start at 1 after the header. A quoted multi-line cell still occupies one record. No cell values appear in output. Names of selected columns and record numbers are visible.

For exact string comparisons on this file, a deterministic function of input x can match at most `sum_x max_y count(x,y)` records. Each group must choose one outcome. Picking its mode attains that count in hindsight. The gap to the file size is the minimum number of misses. This is related to [approximate functional dependencies](https://static.aminer.org/pdf/PDF/000/304/044/fun_an_efficient_algorithm_for_mining_functional_and_embedded_dependencies.pdf#page=3). It cannot estimate population Bayes error or future accuracy. A row ID creates trivial singleton keys. No labels means only inventory and review pairs. The checker reads selected columns into RAM.

- `--goal .95 --fail-if-impossible` exits 1 if the bound rules out the goal on this file. Bad input exits 2. Normal execution exits 0. Counts use exact rational arithmetic. `--examples N` lists up to N conflicts ranked by unavoidable errors.
- Each `--try` field is tested separately. For replay, supply a disjoint earlier CSV via `--history`. The caller is responsible for chronology. The default baseline predicts the earlier mode per key, then the overall mode for unseen keys. A nonblank candidate overrides only with a strict majority and sufficient support (default 2). Ties favor the smallest value.
- `--amounts` switches to a sum plus the earlier modal residual by remaining fields and missing-component pattern. Blanks count as zero in the sum. Unseen groups add zero. Use canonical integer strings for components, totals and optional predictions. Default support is 10. `--reference` compares against a prediction column on the later file. Never supply outcomes as predictions.
- Check total gains, losses and differences against the strongest existing comparator. Choose fields on development data before evaluating fresh records.

## Run an audit

Create a new private directory outside version control. Supply train.csv, validation.csv and test.csv with columns `id,lang,text,label,time`. Use unique IDs, `zh` for Chinese, `en` for English, and labels `target` or `other`. Dates are ISO calendar dates in strictly disjoint periods. For source partitions replace `time` with `source`, use group IDs, and set `--split source`. A row ID by itself cannot enforce separation by customer, author or template. Establish those groups upstream. Only include decisions known before each cutoff.

```sh
python3 route.py audit input new-trial --split time --rules rules.json
python3 route.py audit independent-data another-trial --split source --independent
python3 route.py enable another-trial RECEIPT
python3 route.py run another-trial incoming.csv
python3 route.py serve another-trial
python3 route.py disable another-trial
```

1. Choose the scope and reference before examining test labels. The audit registers file hashes, checks normalized overlap across splits and reports training collisions. A 95% full-file training ceiling is a conservative screening policy. Poor full-answer accuracy can still coexist with a useful selective strategy.
2. Supply literal event prefixes such as `{"en":["payment.failed "]}` or an inclusive Unicode range via `{"und":{"range":[19968,40959],"min":2}}`. With no rules and at least 50 examples per class the audit uses [quantized fastText](examples/FASTTEXT.md). With fewer examples, `--base model.gguf` opts into the pinned 0.2.0 CPU base and separate temperature calibration. An unavailable backend blocks approval. Too few cases produce review only.
3. Validation chooses maximum target hits on a fixed score grid with at least ten suggestions, empirical precision ≥95% and false positive rate ≤1%. The selection is frozen before parsing test outcomes. If selection fails, a diagnostic at 0.95 cannot qualify. Each language must pass both raw and singleton checks. Repeated normalized text and repeated source groups are excluded from singleton support. Require at least 20 targets, 100 others, recall ≥10%, a two-sided 95% Wilson lower precision bound ≥95% and upper false-positive bound ≤1%. These are per-metric intervals and depend on representative independent evidence. Related examples can overstate certainty.
4. Exit 0 means eligible, 1 means rejected, 2 means error. The default is shadow only. `--independent` is an explicit attestation of independent labels and honest partitions. Neither a flag nor a hash authenticates provenance. Local files cannot prevent a privileged operator from rewriting history or retuning on a holdout. Retain the receipt separately. Use a fresh holdout after changes.

Enable only after review and only with the exact printed receipt. Output is a suggestion. No consequential action is taken. Batch input is CSV with lang,text. Streaming uses sequential JSON lines with the same two keys on stdin and one JSON decision per line on stdout. Keep the same process open for low latency. Stream mode loads a verified snapshot, checks the stop switch each request and supports rules and fastText. Prototype scoring is batch-only and needs `--base`. Text with less than half its tokens in the fitted vocabulary falls back. Unseen languages, backend failures or disabled runs fall back. The batch drift guard requires at least 20 rows per language. The streaming guard checks successive disjoint windows of 100 per language and latches review after a shift. A coverage change over 20 percentage points in either direction or an increase of that size in unknown tokens' affected row share triggers review. These checks cannot catch every distribution shift. A failed command or absent response must always leave the original handler in place. Disabling a run is permanent.

Artifacts can contain vocabulary, literal rules and cohort fingerprints. Keep them private. Run `python3 -B -m unittest discover -s tests -v` to test. Optional backend tests use SIFTKIT_FASTTEXT_TEST_BIN or SIFTKIT_PUBLIC_BASE with LLAMA_SERVER.
