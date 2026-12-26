# What can safely skip the next call?

Offline CPU runs on 2026-12-26. All rows count. The task is to route one category to a local handler. An unmatched item goes back to the existing handler. A miss is a target that needed that fallback. A false positive is an unrelated item sent to the local handler. Passing applies only to the tested distribution and action. No live requests or payments were made.

| Source and task | Language | Label origin | Candidate and result | Potential saved calls if every item needed one | False positives / other · misses / target | Batch ms per row · model bytes |
|---|---|---|---|---:|---|---|
| [MASSIVE](MASSIVE.md) closed two-language queue | zh/en | Source locale | Code point rule, passed | 1,355/2,851 (47.53%) | 0/1,494 · 2/1,357 | 0.00091 · 0 |
| [BANKING77](BANKING77.md) ATM support | en | Eight official intent IDs | Quantized fastText, passed | 295/3,055 (9.66%) | 6/2,736 · 30/319 | 0.0098 · 369,998 |
| [CLINC150](AGENT.md) read-only organizer | en | Three source intents in a 32-intent subset | Quantized fastText, blocked | 0, shadow 63/959 | 1/869 · 28/90 | 0.0155 · 367,946 |
| [MASSIVE](MASSIVE.md) six intents | zh | Official intent IDs | Quantized fastText, blocked | 0, shadow 254/2,727 | 8/2,133 · 348/594 | 0.0138 · 366,329 |
| [MASSIVE](MASSIVE.md) six intents | en | Official intent IDs | Quantized fastText, blocked | 0, shadow 435/2,947 | 18/2,329 · 201/618 | 0.0115 · 375,671 |
| [After-sales](https://huggingface.co/datasets/hzqaq6/intent-dataset/tree/902f6fb819a21ee651cbb5c487aba8a9717ab87a) | zh | Published examples, unknown annotation provenance | Frozen 0.8B base, no threshold, blocked | 0/24 | 0/18 · 6/6 at diagnostic 0.95 | 132.98 · 463,747,232 + 20,806 |

For a blocked candidate all traffic returns to review. The error columns describe the candidate before that safeguard. No abstentions count as correct local decisions. A call ratio is neither a token ratio nor a dollar saving. Local routing only avoids a call if the previous workflow called a model for that step. Results from the language queue and intent tests overlap and must never be added.

## Two passing scopes

- The closed queue uses one locale per official prompt ID selected by a fixed hash, with no locale field given to the predictor. At least two characters in U+4E00–U+9FFF select the Chinese queue. Never apply this to open multilingual input. Japanese, mixed scripts and romanized Chinese can violate the assumption. This test is language dispatch only.
- ATM routing identified 289 of 319 targets with 6 false positives. Among suggestions 97.97% were correct. The Wilson lower bound was 95.63% on all rows and 95.61% on singleton evidence. The 2,760 remaining requests still require the original handler.
- An independent agent received only SKILL.md, the project spec, local fastText, the two historical splits and an unlabeled inbox. Its own implementation selected 288, with 282 correct, 6 wrong and 37 misses on the same 3,055 held-out requests. This checks portability on one project. The two implementations saw the same task, so their results are correlated.

The organizer got 62 of 63 suggestions right (98.41%). Its lower bound was 91.54%, below 95%. The Chinese and English six-intent lower bounds were 93.91% and 93.55%. None earned approval.

## Latency and rollback

Per-row batch timing above divides a single local prediction batch by its full size. It excludes model training. The following single-request measurements include local routing checks, with one persistent process per backend. The stream reads an ID-hash ordering of the test set. The first call is reported separately. Reopening the classifier per request is slower.

| Route | First ms | Warm median / p95 ms | Warm under 1 ms | Audit files, bytes | Batch agreement | Disabled |
|---|---:|---:|---:|---:|---:|---|
| ATM | 4.273 | 0.0309 / 0.0478 | 3,054/3,054 | 400,218 | 3,055/3,055 | review |
| Language | 2.199 | 0.0194 / 0.0226 | 2,850/2,850 | 2,894 | 2,851/2,851 | review |

Includes local scoring in the Python iterator and the fastText IPC, excludes caller JSON transport and Python startup. Disk excludes Python and separately installed runtimes. Timing is machine-specific. An initial drift guard tripped on a short, ordinary burst in the language replay. Streaming now uses complete disjoint windows of 100. Replaying the same inputs verifies the change but supplies no fresh statistical evidence for drift detection.

## Reproduce from local sources

Start in the package folder. Follow the source links above to obtain the pinned files. Data files and models are omitted. Use separate directories outside version control for each dataset. In the commands below, RAW and OUT point to existing local source and scratch directories. Standard Python 3.11+ suffices for rule inference. For the optional components see [backend notes](FASTTEXT.md). Parquet preparation requires PyArrow.

```sh
python3 examples/prepare_massive.py --raw-dir "$RAW/massive" --out-dir "$OUT/intents"
python3 examples/prepare_language.py "$OUT/intents" "$OUT/lang"
python3 route.py audit "$OUT/lang" "$OUT/language-run" --split source --rules "$OUT/lang/rules.json" --independent
python3 examples/stream_bench.py "$OUT/language-run" "$OUT/lang/test.csv"

python3 examples/prepare_banking77.py --raw-dir "$RAW/bank" --out-dir "$OUT/bank"
python3 route.py audit "$OUT/bank" "$OUT/atm-run" --split source --independent
python3 examples/stream_bench.py "$OUT/atm-run" "$OUT/bank/test.csv"
```

These three examples return status 1 after the audit. The after-sales source is a small public set of 120 examples. Class 1 maps to target. Within each original class sort by text SHA-256 and cut 18/6/6. The source URL and license metadata were checked 2026-12-26. No redistribution of this corpus is assumed.

```sh
python3 route.py audit "$OUT/intents" "$OUT/intent-run" --split source --independent
python3 examples/prepare_agent.py "$RAW/data_full.json" --out "$OUT/organizer"
python3 route.py audit "$OUT/organizer" "$OUT/organizer-run" --split source --independent
python3 examples/prepare_shop.py "$RAW/data.jsonl" "$OUT/shop"
python3 route.py audit "$OUT/shop" "$OUT/shop-run" --split source --base "$RAW/model.gguf"
```

## Two ways to get a misleading green light

1. A perfect score against automated decisions can simply mean that the new model copied an old mistake. A trial without independent labels remains disabled even if it gets every row right. Run `python3 -m unittest discover -s tests -p test_trial.py` for the proxy-label and repeated-row counterexamples.
2. For [NYC TLC](SOURCES.md) total cents, identical inputs had incompatible recorded outcomes. With VendorID and nine amounts, any deterministic per-row function misses at least 2,503/48,205 in July, 2,354/46,306 in August and 2,674/48,893 in September. Adding the drop-off area lifts the September hindsight ceiling from 94.53% to 95.71%. Choosing that field on July–August, fitting on August and testing on September raises matches from 43,688 to 45,073 (92.19%). It fixes 1,513 and loses 128. The separately supplied earlier vendor and location estimator reached 46,059, still 986 ahead. The external estimator and its predictions are omitted. Reproduce the comparison with your own pre-existing predictions using `--reference`.

For [ACS B11001](SOURCES.md), 17 held-out jurisdictions each have three different subtotals. The same five inputs alone cap agreement at 17/51. Adding the requested subtotal type allows 51/51. Both the published group sums and a separate ordinary regression per group with no intercept, rounded to integers, got 51/51. This is a structured arithmetic example. No learned model was needed. The CLI only calculates the ceiling. [Captured output](terminal.txt).

```sh
python3 examples/acs_baseline.py acs.csv  # optional, needs scikit-learn
A=fare_amount,extra,mta_tax,tip_amount,tolls_amount,ehail_fee,improvement_surcharge,congestion_surcharge,cbd_congestion_fee
python3 . september.csv --fields "VendorID,$A" --target target --try DOLocationID --history august.csv --amounts "$A"
python3 -c 'import csv,sys; r=csv.DictReader(open("acs.csv")); w=csv.DictWriter(sys.stdout,r.fieldnames); w.writeheader(); w.writerows(x for x in r if x["split"]=="test")' > held.csv
python3 . held.csv --fields B11001003,B11001005,B11001006,B11001008,B11001009 --target target --try group,region,division
```
