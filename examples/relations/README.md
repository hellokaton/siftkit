# Can a model catch its own mistakes?

[Interactive examples](https://siftkit.hellokaton.me/#relations) · [Predictions](../../website/relations.json) · [Adapter](https://github.com/hellokaton/siftkit/releases/download/v0.1.1/steps901.safetensors)

A plate has **two** sides. If 6 dm² on **each** side must stay bare, subtracting 6 once gives the wrong answer. On case 88 the model made that mistake independently, then accepted the same wrong result in the proposed answer. See the draft under Incorrect on the site.

## Run on CPU

This experimental LoRA uses the text weights of [Qwen3.5-4B at revision 851bf6e](https://huggingface.co/Qwen/Qwen3.5-4B/tree/851bf6e806efd8d0a36b00ddf55e13ccb7b8cd0a). Supply that complete local snapshot, including the tokenizer and original weights. The script prunes the vocabulary in memory and attaches rank-4 updates to four projection types. It requires room for the full BF16 base, temporary embeddings and activations. The two original weight shards total 9.32 GB. The 6.01 MB adapter alone cannot run or be applied to the SiftJev GGUF.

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

| Released adapter | Correct | Accuracy |
| --- | ---: | ---: |
| All | 875/1,000 | 87.5% |
| Answer checks | 637/760 | 83.8% |
| Business decisions | 238/240 | 99.2% |

Chinese scored 421/500 and English 454/500. The model accepted 18 of 500 negatives and rejected 107 of 500 positives. CPU decisions matched all 16 stratified GPU spot checks, with 14 correct. Full scores used BF16 on H100.

Training used 1,024 pairs of correct and incorrect numerical answers plus 128 reading and business pairs replayed twice, for 160 updates. The model learns intermediate quantities. At inference it drafts up to 64 tokens without seeing the candidate and averages direct and draft-conditioned margins. Business tasks and prompts of at least 2,048 tokens use direct judgment. No calculator or external judge runs at inference.

## How does it compare with other models?

The comparison below used a **separate development set** that informed checkpoint selection. All models saw the same questions. Only the adapter was tuned for this experiment. These numbers cannot estimate its advantage on the independent test above.

| BF16 model | Development / 1,000 | Answer checks / 760 | Business / 240 |
| --- | ---: | ---: | ---: |
| Qwen3.5-4B with the released adapter | 903 | 669 | 234 |
| Qwen3.5-4B with the same vocabulary pruning | 801 | 562 | 239 |
| Phi-4-mini-instruct | 764 | 540 | 224 |
| Qwen3.5-2B | 637 | 424 | 213 |
| Qwen3.5-0.8B | 521 | 385 | 136 |

The adapter scored highest on answer checks. The unadapted 4B scored highest on business decisions. [Recorded predictions](selection.json) list one decision per model in header order. The [local GGUF comparison](local.json) is a different test of 120 synthetic examples using llama.cpp on Vulkan. Group by `task`. The 48 examples in `qa-final` and 24 in `holdout` make up the 72 answer checks. The remaining 48 cover support and tickets. Entries pair the predicted option index with elapsed milliseconds, in model order. The timing excludes warm-up and model loading. See the [download guide](../../README.md#which-model-do-i-need).

Run `node check.mjs` in this directory to recompute all three tables. In the frozen [test data](../../website/relations.json), read the character of `votes` at the position of `steps901` in `arms`. The 520 numerical rows include the question, reference calculation and released model draft. The others have decision metadata only. A second AI review disagreed on 7 of 480 non-numerical labels. Four appear incorrect and three ambiguous. We preserved the original labels and included alternatives as `secondLabel`. Substituting all seven changes the score to 870/1,000.
