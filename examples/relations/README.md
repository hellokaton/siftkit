# Can a model catch its own mistakes?

[Interactive examples](https://siftkit.hellokaton.me/#relations) · [Predictions](../../website/relations.json) · [Adapter](https://github.com/hellokaton/siftkit/releases/download/v0.1.1/steps901.safetensors)

A plate has **two** sides. If 6 dm² on **each** side must stay bare, subtracting 6 once gives the wrong answer. On case 88 the model made that mistake independently, then accepted the same wrong result in the proposed answer. See the original draft on the site.

## Run on CPU

This experimental LoRA uses the text weights of [Qwen3.5-4B at revision 851bf6e](https://huggingface.co/Qwen/Qwen3.5-4B/tree/851bf6e806efd8d0a36b00ddf55e13ccb7b8cd0a). Supply that complete local snapshot, including the tokenizer and original weights. The script prunes the vocabulary in memory and attaches rank-4 updates to four projection types. It requires room for the full BF16 base, temporary embeddings and activations. The 6 MB adapter alone cannot run or be applied to the SiftJev GGUF.

Tested on Linux with CPU PyTorch 2.16.0, Transformers 5.27.1 and safetensors 0.8.0. From the repository root, after installing those dependencies and obtaining the base, download the adapter once.

```sh
cd examples/relations
curl -fL -O https://github.com/hellokaton/siftkit/releases/download/v0.1.1/steps901.safetensors
echo '12f769d3bd0acb29d52c3087fdac6e88bbcb77c40d6ff216f54d5c7d8fbe8a6e  steps901.safetensors' | sha256sum -c -
python3 run.py --model /path/to/local/snapshot < sample.jsonl
```

Inference runs offline. Each JSON line supplies `lang` (zh or en), `task` from [instructions.json](instructions.json) and `input`. For QA, separate the proposed answer with the final `答：` or `Answer:`. The runner buffers the file and processes up to eight requests at once. Each output includes the zero-based line index, decision (1 means yes), raw B minus A logit margin, draft and batch time. A margin is uncalibrated. Both sample decisions were 0 on CPU. The first was a false rejection.

## What was measured

A frozen synthetic set covers 106 template families, with 500 cases per language and 500 positive labels overall. QA combines 320 quantitative reasoning, 200 arithmetic and 240 reading cases. Another 240 cover support, research, meetings and releases. Related templates limit generalization. No production traffic was sampled.

| Recipe and seed | All / 1000 | QA / 760 | False accepts / 500 | False rejects / 500 |
| --- | ---: | ---: | ---: | ---: |
| Previous recipe 2097 | 834 | 597 | 4 | 162 |
| Final value 901 | 769 | 532 | 30 | 201 |
| Final value 902 | 777 | 541 | 14 | 209 |
| **Intermediate quantities 901 · released** | **875** | **637** | **18** | **107** |
| Intermediate quantities 902 | 907 | 668 | 6 | 87 |
| Draft verification 901 | 903 | 665 | 17 | 80 |
| Draft verification 902 | 904 | 666 | 17 | 79 |

Only the released checkpoint was retained. Selection used a separate older set before reading these scores. Eligible recipes had to improve mean overall accuracy without losing QA or long-text accuracy against the baseline on the older data. We took the first seed of the highest eligible recipe. The best individual new-set result (90.7%) is exploratory. No run cleared 95% overall or on QA. The released model scored 421/500 in Chinese and 454/500 in English. CPU decisions matched all 16 stratified GPU spot checks, with 14 correct. Full scores used BF16 on H100.

Each new recipe used 1,024 paired correct and incorrect numerical answers plus 128 reading and business pairs replayed twice, for 160 updates. The previous recipe used 512 records and 64 updates, so its comparison includes a data change. The two intermediate recipes supervise quantities. Draft verification also trains on correct drafts for half the numerical examples. Generated token counts vary. At inference, one model drafts up to 64 tokens without the candidate and averages direct and draft-conditioned margins. Business tasks and prompts of at least 2,048 tokens use direct judgment. No calculator or external judge runs at inference.

Use `node check.mjs` in this directory to recompute the counts from the recorded decisions. Each character in `votes` corresponds to the same index in `arms`. All 1,000 labels and seven sets of predictions are public. The 520 numerical rows include the question, reference calculation and released model draft. The others have decision metadata only. A second AI review disagreed on 7 of 480 non-numerical labels. Four appear incorrect and three ambiguous. We preserved the original labels and included the alternatives as `secondLabel`. Substituting all seven changes the released score to 870/1,000. Treat this as an audit of an experiment, not a certification.
