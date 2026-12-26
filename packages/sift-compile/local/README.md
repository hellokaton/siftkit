# SiftKit Local 0.2.0

Train a short-text classifier on your CPU. Supply a short question, 2–10 label names, training examples and separate validation examples. SiftKit learns a small linear classifier, calibrates its scores and can abstain. It never calls a remote model. The download contains a frozen 463,747,232-byte Qwen3.5-0.8B GGUF and no fitted classifiers.

[Download the Linux-tested bundle](https://github.com/hellokaton/siftkit/releases/download/v0.2.0/siftkit-0.2.0.zip) · [Chinese and English experiments](BENCHMARKS.md)

## Run the example

Extract the ZIP and change into its directory. Install Python 3.11 or later and llama.cpp with llama-server on PATH, or set LLAMA_SERVER to the executable path. Tested on Linux x86-64 with llama.cpp b13710. The runtime and Python dependencies are separate downloads. A temporary server binds to loopback without authentication. Use a trusted machine. A source checkout needs the same model.gguf next to this README.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python . check
python . fit social-demo.json demo.npz
python . run --head demo.npz < example.jsonl
python . evaluate --head demo.npz < eval-demo.jsonl
```

The fictional Chinese examples ask whether a post announces a downloadable tool. They illustrate the format only. Reuse your own wording and labels. Fit requires a new output filename. Only use heads you trust.

* Training takes one JSON object as in [social-demo.json](social-demo.json). Set lang to zh or en. Include every label in both splits. Keep people, sources or templates separate across splits when testing transfer.
* Run takes one JSON object per line with a text field, up to 520 plain-text characters. The selected head defines the task and language. A null suggestion signals abstention. Check error for malformed inputs. All decisions require review.
* Evaluate takes text and label per line. Never reuse training or validation examples. Accuracy counts every row. Risk counts errors among suggestions only and is null when there are none. The ranked diagnostics describe this test set and never alter the threshold.

Temperature minimizes validation log loss on a fixed grid. The cutoff is the lowest score among the top 80% of validation examples, rounded up. Ties and source changes affect actual coverage. Scores are estimates. Do not automate consequential actions from them.

## 中文

解压后在目录内按上面的命令运行。先准备自己标注的训练集、校准集和独立测试集。示例用虚构中文动态演示怎样判断工具是否开放下载。包内没有现成业务分类器，也没有真实社媒语料。训练只更新分类头，底座保持不变。运行时如果 suggestion 为空，请查阅原文。评估时同时看全答准确率、给出建议的比例和建议中的错误率。样本来源改变后要重新验证。

See LICENSE and NOTICE in the release for the Apache 2.0 license, model attribution and quantization details.
