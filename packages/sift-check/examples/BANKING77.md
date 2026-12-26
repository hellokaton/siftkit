# BANKING77 customer-support routing

PolyAI's BANKING77 is a published English benchmark of online banking customer-service queries with 77 source intent labels. This demo uses its ATM and cash withdrawal labels as one route. The dataset is English-only. Source accessed 2026-12-26. [Dataset card](https://huggingface.co/datasets/PolyAI/banking77) · [Pinned Parquet files](https://huggingface.co/datasets/PolyAI/banking77/tree/1846984189f2bc0ac51c6fc3a600fa9e1714e0c6/data) · [Publisher repository](https://github.com/PolyAI-LDN/task-specific-datasets/tree/master/banking_data) · [Casanueva et al. (2020)](https://aclanthology.org/2020.nlp4convai-1.5/)

The source license is CC BY 4.0 and requires attribution when sharing. This demo ships the conversion script and documentation only. Download the two files locally and keep the raw and generated corpus and individual utterances out of version control and publication. [License](https://creativecommons.org/licenses/by/4.0/)

| File under `raw/` | SHA-256 |
| --- | --- |
| `train-00000-of-00001.parquet` | `8dc89b87a188509c42cce5a086e8f7c1ff4a225bdd9ae3f23e6cdfa5806e363a` |
| `test-00000-of-00001.parquet` | `1f40f777c33f0edfa6c530ff84fe2878db6490838c12d22d036f626948905341` |

Run with Python and PyArrow from this directory.

```sh
python prepare_banking77.py --raw-dir raw --out-dir data
```

The CSV columns are `id,lang,text,label,source`. The upstream files contain no per-row IDs. Here `source` uses the pinned file's official partition and 1-based row index, such as `banking77:train:1`. The `id` adds `en:` to the source key. The eight frozen source intents map to `target`. All others map to `other`.

The route and splitting rule were written before downloading official test data. The frozen specification refers to the upstream CSVs. The publisher's pinned Hugging Face Parquet export supplies the same official train and test partitions in this conversion. Frozen specification SHA-256 is `95d435d5569a5d2a643e109679d4285a191f27c411f8596c825ea250e7914c41`. [Frozen route specification](route-spec.md)

| Output | Source partition | Target | Other | Cross-split duplicates dropped |
| --- | --- | ---: | ---: | ---: |
| `train.csv` | Train | 918 | 7,115 | 0 |
| `validation.csv` | Train | 224 | 1,736 | 10 |
| `test.csv` | Test | 319 | 2,736 | 25 |

No empty keys were found. All emitted source IDs are unique and the three splits are disjoint after normalization. The raw Parquet inputs total 385,962 bytes.
