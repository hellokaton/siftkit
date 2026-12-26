# Bilingual routing data

This demo uses the official Amazon Science MASSIVE 1.1 `zh-CN` and `en-US` Parquet exports at revision `2c02f1bc446b202987536ab9b2014579b1e7af3e`. The source files were obtained on 2026-12-26. Amazon Science publishes MASSIVE under CC BY 4.0. [Dataset card](https://huggingface.co/datasets/AmazonScience/massive) · [Chinese files](https://huggingface.co/datasets/AmazonScience/massive/tree/2c02f1bc446b202987536ab9b2014579b1e7af3e/zh-CN) · [English files](https://huggingface.co/datasets/AmazonScience/massive/tree/2c02f1bc446b202987536ab9b2014579b1e7af3e/en-US) · [Publisher repository](https://github.com/alexa/massive) · [License](https://creativecommons.org/licenses/by/4.0/)

Keep the raw and generated data outside version control. Place `massive-train.parquet`, `massive-validation.parquet`, and `massive-test.parquet` from the pinned links under `raw/zh/` and `raw/en/`. Run with Python and PyArrow from the directory containing the script. The script checks each file against its pinned SHA-256 before writing output.

```sh
python prepare_massive.py --raw-dir raw --out-dir data
```

The three UTF-8 CSVs have columns `id,lang,text,label,source`. The source column is the original prompt ID shared across languages. The ID combines the language and original source ID, for example `zh:<source-id>`. The CSV preserves the original utterance. The label is `target` for `alarm_query`, `alarm_set`, `calendar_query`, `calendar_set`, `music_query`, and `play_music`. The other 54 source intents map to `other`.

The conversion keeps official split membership, writing the source `dev` partition to `validation.csv`. For matching within each language, it applies Unicode NFKC and case folding, extracts runs of word characters, and joins them with single spaces for English or without spaces for Chinese. Rows with an empty matching key are dropped. None of the pinned rows had an empty key. A row is dropped if that language and normalized text appear in an earlier retained partition in the order train, validation, test. Within-partition duplicates are retained. The two languages may share underlying source prompts, whose source IDs stay in the same official partition.

| Output | Chinese kept | Chinese dropped | English kept | English dropped | Total kept |
| --- | ---: | ---: | ---: | ---: | ---: |
| `train.csv` | 11,514 | 0 | 11,514 | 0 | 23,028 |
| `validation.csv` | 1,889 | 144 | 2,022 | 11 | 3,911 |
| `test.csv` | 2,727 | 247 | 2,947 | 27 | 5,674 |
