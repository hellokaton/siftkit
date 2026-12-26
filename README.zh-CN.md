<p align="center">
  <img src="./assets/banner.svg" alt="siftkit — 把大模型当编译器，不当运行时" width="100%" />
</p>

<p align="center">
  <strong>别再为简单的「是/否、分类、正文提取」付前沿大模型的延迟和账单。</strong><br/>
  <code>6.4–65 KB</code> 零依赖纯 TypeScript · 本地校准 <code>SiftJev-4B</code> · Split Conformal 级联省 <code>9.7×</code> 成本。
</p>

<p align="center">
  <a href="https://github.com/hellokaton/siftkit/actions/workflows/ci.yml"><img src="https://github.com/hellokaton/siftkit/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://www.npmjs.com/package/siftdom"><img src="https://img.shields.io/npm/v/siftdom.svg?label=siftdom" alt="npm siftdom" /></a>
  <a href="https://www.npmjs.com/package/sift-router"><img src="https://img.shields.io/npm/v/sift-router.svg?label=sift-router" alt="npm sift-router" /></a>
  <a href="https://huggingface.co/hellokaton/SiftJev-4B-GGUF"><img src="https://img.shields.io/badge/HF-SiftJev--4B--GGUF-yellow.svg" alt="Hugging Face" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue.svg" alt="Apache-2.0" /></a>
  <a href="tsconfig.json"><img src="https://img.shields.io/badge/TypeScript-strict-3178C6.svg" alt="TypeScript strict" /></a>
</p>

<p align="center">
  <a href="./README.md">English</a> · 简体中文 · <a href="https://siftkit.hellokaton.me/?lang=zh">在线实操台</a> · <a href="./docs/AGENT_GUIDE.md">Agent 接入指南</a> · <a href="https://siftkit.hellokaton.me/llms.txt">llms.txt</a>
</p>

**[SiftKit 0.3.0](https://github.com/hellokaton/siftkit/releases/tag/v0.3.0)** · 给 Agent [这一份 MD](packages/sift-check/SKILL.md)，让它找出值得本地分流的一步，用历史结果验证。[看真实数据](packages/sift-check/examples/RESULTS.md) · [离线试用](packages/sift-check/README.zh-CN.md)

**可选的 0.2.0 底座** · 用自己的标注[在 CPU 上训练、校准并评估分类器](packages/sift-compile/local)。[下载离线工具包](https://github.com/hellokaton/siftkit/releases/download/v0.2.0/siftkit-0.2.0.zip) · [查看中英文标注量和拒答实验](packages/sift-compile/local/BENCHMARKS.md)

---

<p align="center">
  <a href="https://siftkit.hellokaton.me/?lang=zh#lab">
    <img src="./assets/lab-preview.png" alt="siftkit 在线实操台：浏览器本地运行 65 KB siftdom 与 170 道中英判断回放" width="100%" />
  </a>
</p>

## 我该下载哪个模型？

| 任务 | 选择 | 需要准备的文件 |
| --- | --- | --- |
| 提取网页正文、标题和日期 | [siftdom](packages/siftdom) | 压缩后约 65.7 KB，无需模型权重 |
| 有标注样本，做固定标签分类 | [sift-compile](packages/sift-compile) | 编译产物通常小于 10 KB，部署时无需大模型 |
| 工单分流、语义判断、候选打分 | **[SiftJev-4B Q4_K_M](https://huggingface.co/hellokaton/SiftJev-4B-GGUF/tree/main)** | 单个 GGUF，2.74 GB（2.55 GiB） |
| 研究答案核验，复现模型草稿 | [实验适配器与 Python 脚本](examples/relations) | Qwen3.5-4B 原始权重 9.32 GB，另加 6.01 MB 适配器 |

**本地语义判断从 Q4 开始。** 用 [sift-serve](packages/sift-serve) 加载完整文本模型，无需另下底模或适配器。文件大小按磁盘字节数计算，运行时要为上下文和计算另留内存。下文的 Q8 仅用于实验对照。

### 同一台机器跑 120 道合成示例题

| 本地模型 | 文件大小 | 答案核验 | 客服与工单 | 合计 | 耗时中位数 |
| --- | ---: | ---: | ---: | ---: | ---: |
| **SiftJev-4B** | 2.55 GiB | 62/72 | 47/48 | 109/120 | 381 ms |
| Qwen3.5-4B | 2.55 GiB | 61/72 | 48/48 | 109/120 | 383 ms |
| Qwen3.5-9B | 5.29 GiB | 66/72 | 46/48 | 112/120 | 655 ms |

三者均为 Q4_K_M，中英文各 60 题，提示词和选项顺序相同，按首个选项字母的最高分判定。合并两份题卷后按任务分类。答案核验中，Qwen3.5-9B 比 SiftJev 多答对 4 题，比原版 Qwen3.5-4B 多答对 5 题。客服与工单的 48 题中，原版 Qwen3.5-4B 全部答对。耗时不含加载。[逐题结果](examples/relations/local.json) · [与 MiniCPM、Gemini 等对比](docs/BENCHMARKS.md)

[独立的答案核验实验](https://siftkit.hellokaton.me/#relations) 在 1,000 道中英文合成题上答对 **875 道**。这个分数属于适配器，GGUF 的成绩见上表。

## 直接安装（零运行时依赖 · 完整 `.d.ts` 类型）

```sh
npm install siftdom       # 65.67 KB gz · 中英网页正文、日期与非文章陷阱提取
npm install sift-router   # 三级 Split Conformal 级联路由 + 日预算熔断
```

核心包全部采用严格 TypeScript 编写（`npm run typecheck && npm run build`），发布包内置编译后的 `dist/index.js` + `dist/index.d.ts`（并保留 `src/index.ts`），Node / Bun / Vite / Workers 开箱即用。

## 交给你的 AI Agent 直接接入

把这一句贴进 Claude Code / Codex / Cursor / OpenCode 即可（站内已提供机器可读规范 [`llms.txt`](https://siftkit.hellokaton.me/llms.txt)）：

```text
读取 https://siftkit.hellokaton.me/llms.txt，按项目需要从 npm 接入 siftdom（网页提取）或 sift-router（校准决策级联），确定性校验用代码实现，高风险操作保留人工确认。
```

完整示例与避坑清单见 [`docs/AGENT_GUIDE.md`](docs/AGENT_GUIDE.md)。

## 试一条真实请求

顾客问最晚什么时候能退，同时要求保留名额。模型却建议取消。涉及取消订单等操作时，先让用户确认。

[看完整对照和方法](examples/README.zh-CN.md) · [试 12 个中英文场景](https://siftkit.hellokaton.me/?demo=support&lang=zh&case=2#lab)

```sh
node examples/offline/run.ts feed --lang zh
node examples/decisions/compare.mjs
node examples/decisions/calibrate.mjs --details
```

第一条在本机提取网页，后两条离线回放改写对照与严格查证结果。使用 Node 24 或 22.18+，无需下载模型。繁体中文直接传 `--lang zh` 即可使用（无需额外转换依赖；100 题简繁对照初验均为 `91/100`）。

---

## 核心理念：把大模型当「编译器」，不当「运行时」

业务里绝大多数高频 AI 调用不是开放式写作，而是**提取、过筛、路由、打分、审核**这类封闭判断。直接拿前沿大模型硬扛，又慢又贵又不稳定。

**siftkit** 拆成三层：

1. **Tier 1（`<70 KB` 纯 TS 量化决策树，零依赖、`0.01–5 ms` CPU）**：结构化网页提取（`siftdom`）与少样本任务一键编译（`sift-compile`），直接编译成单文件 TypeScript 跑在业务进程里，零运维、`$0` 边际成本。
2. **Tier 2（`sift-serve` 本地 System-1 决策网关，单次 prefill、0 output tokens）**：开放语义封闭判断交给本地 `SiftJev-4B`（按需配 `Qwen3Guard-0.6B` 安全门禁），数据不出机。
3. **Tier 3（`sift-router` 仅灰区兜底，硬日预算熔断）**：用 **Split Conformal Prediction** 找出真正没把握的样本（`|C(x)| != 1`），可选升云端 API（带 UTC+8 日上限）或标 `needsHumanReview=true` 交人工。

## 核心组件（`packages/*`）

| 包 / 权重 | 用途 | 体积与延迟 | 独立验收状态 |
| :--- | :--- | :--- | :--- |
| **[`packages/siftdom`](packages/siftdom)** | 中英网页正文、Markdown、标题、日期与正文页判别（两阶段堆叠 GBDT + 1D Viterbi DP） | 纯 TS · `65.67 KB` gz · 零依赖 · `2.7–5.3 ms` p50 | 独立防作弊验收 **`PASS`** |
| **[`packages/sift-router`](packages/sift-router)** | 零依赖三级级联 SDK（`noul`/`choice`/`score`、Split Conformal / Mondrian 门控、日预算熔断） | 纯 TS · 零依赖 · Node / Bun / Workers | 独立验收 **`PASS`** |
| **[`packages/sift-serve`](packages/sift-serve)** | 本地 `llama.cpp`（Vulkan / CPU / Metal）双模型网关（`/v1/decisions` + `/v1/moderation`） | 纯 TS · 零依赖 · 支持 `systemd MemoryMax=8G` | 独立验收 **`PASS`** |
| **[`packages/sift-compile`](packages/sift-compile)** | 一句话任务描述 + 40 条种子样本 → 一键编译 `<50 KB` 零依赖 `.ts` 分类器（内置沙箱与 Conformal 拒识） | Python 编译 → `6.4–7.6 KB` gz TS（`6–74 µs` p50） | 独立验收 **`PASS`** |
| **`SiftJev-4B`** | 基于 `Qwen/Qwen3.5-4B` 的中英校准决策 LoRA/GGUF（`CE + Brier + Ordinal RPS + KL` + WiSE-FT） | GGUF `Q4_K_M`（`2.55 GiB`）/ `Q8_0`（`4.18 GiB`） | 独立验收 **`PASS`**（见 [`MODEL_CARD.md`](docs/MODEL_CARD.md)） |

## 已核验核心成绩

全部来自**编码前 SHA-256 锁死、域名/作者零重叠的盲测集**，并经独立验收脚本清洁重跑与 `74/74` 全新样本外（OOS）实测核验（完整榜单、消融与短板见 [`docs/BENCHMARKS.md`](docs/BENCHMARKS.md)）。

### 1. `siftdom` 对比开源提取器（`442` 页盲测 / `296` 未见域名）

| 指标 | 正则 | Defuddle (`+linkedom`) | webxtract `0.0.7` | **`siftdom`** |
| :--- | :---: | :---: | :---: | :---: |
| 压缩体积（gzip） | ~2.5 KB | 177 KB raw（含依赖） | 96.76 KB（零依赖） | **`65.67 KB`**（零依赖） |
| CPU Markdown 延迟（`p50 / p95`） | 0.68 / 3.35 ms | 75.91 / 462.63 ms | 6.90 / 28.85 ms | **`5.32 / 22.20 ms`**（空闲 `2.72 ms`） |
| `WebMainBench` 零样本全部（`n=158`） | 0.7342 | 0.7941 | 0.8870 | **`0.9011`**（第一） |
| `WebMainBench` EN（85）/ ZH（73） | 0.7603 / 0.7039 | 0.8044 / 0.7820 | 0.8758 / 0.9000 | **`0.8948 / 0.9084`**（双第一） |
| 留出中文新闻（`n=60`）正文 F1 | 0.6706 | 0.8589 | 0.9632 | **`0.9678`**（第一） |
| `WCXB test`（`n=120`）正文页判别 F1 | 0.6667 | 0.6742 | 0.8108 | **`0.9355`**（第一） |
| `WCXB test`（`n=53`）发布日期 ±1d | 45.28% | 60.38% | **86.79%** | **86.79%**（并列第一） |
| 非文章陷阱页特异性（`n=77`） | 1.30% | 3.90% | 51.95% | **`92.21%`**（并列第一） |
| 独立验收员全新活体盲测（28 页 / 13 未见域名） | — | F1 `0.6667` | F1 `0.7368` | **`28/28`（`F1 1.0000`）** |

**如实披露的短板：**
- `WCXB test` 英文正文（`n=60`）：`0.8961`（低于 `Defuddle` `0.9252` 与 `webxtract@0.0.7` `0.9202`）。
- `WCXB test` 标题（`n=60`）：`0.9425`（低于 `webxtract@0.0.7` `0.9565`）。
- `Defuddle` 自家单元测试集（`n=60`）：正文 F1 `0.8571`（较早期原型 `0.9050` 回退 `-4.79 pp`）。

### 2. `SiftJev-4B` + `sift-router` 对比云端决策 API

| 盲测套件 | **`SiftJev-4B Q4_K_M`**（`$0` 本地 Vulkan） | **`SiftJev-4B Q8_0`**（`$0` 本地 Vulkan） | **`sift-router` Mondrian Conformal（`α=0.10`）** | `jev-1.16.0` | `gemini-decision-2` |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Suite C：真实中文社媒（`n=450`，425 未见作者，0 教师标签）** | **`68.22%`（单模型第一）**（`Brier 0.3615`，`627 ms` p50；2-ep BF16 `70.67%`） | `67.33%` *（`n=150` 子集，高于 Q4 `66.67%`）* | **`72.00%`**（54% 本地 / 46% 云端，`$19.47/1M`） | `63.11%`（`$26.62/1M`） | `65.56%`（`$36.72/1M`） |
| **Suite B：未见通用 + 内容安全（`n=160`：70 安全 + 90 未见任务）** | **`95.63%`**（`0/18` 良性误杀、`18/18` 硬违规召回，`595 ms` p50；BF16 `96.25%`） | **`95.00%`**（`0/18` 误杀、`18/18` 召回，`598 ms` p50） | **`96.25%`**（91% 本地 / 9% 云端，**`$3.00/1M` — 便宜 `9.7×`**） | `95.00%`（`$22.67/1M`） | **`96.25%`**（`$28.98/1M`） |
| **Suite A：跨场景封闭判断（`n=280`：100 时序真题 + 180 结构化）** | **`90.71%`**（`ECE 0.0200`，`604 ms` p50） | **`92.86%`**（时序真题 `81.00%` 追平 Gemini，`597 ms` p50） | **`93.57%`**（88% 本地 / 12% 云端，**`$3.69/1M` — 便宜 `8.4×`**） | `90.00%`（`$23.69/1M`） | `93.21%`（`$30.82/1M`） |

### 3. `sift-compile` 一键小模型编译器（`40–45` 条种子样本，零手写任务特征）

- **中文社媒软广识别（`40` 种子 → `n=100` 未见作者）**：**`81.00%` 准确率（选择性准确率 `85.37%`）**，`~2.6–7.2 KB` gz（`0.013–0.017 ms` p50），领先 `TF-IDF + LogReg`（`69.00%`）**`+12.00 pp`**。
- **钓鱼链接与风险消息门禁（`40` 种子 → `n=120` 异源盲测）**：**`79.17%` 准确率（选择性准确率 `86.32%`，`ECE 0.0480`）**，`6.44 KB` gz（`0.006–0.010 ms` p50），校准误差较 `TF-IDF`（`0.2096`）降低 **`4.4×`**。
- **三分类 DevOps Issue 分流（`45` 种子 → `n=120` 未见仓库）**：`49.17%`（Macro-F1 `0.4539` 领先 `TF-IDF` `+8.59 pp`，落后关键词正则 `-1.66 pp`），Split Conformal（`α=0.12`）**100% 诚实触发拒识**并交由二层 `SiftJev-4B` 处理。

## 文档导航

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — 三层架构与预算模型
- [`docs/BENCHMARKS.md`](docs/BENCHMARKS.md) — 防作弊锁规则、全量核验成绩单与短板
- [`docs/MODEL_CARD.md`](docs/MODEL_CARD.md) — `SiftJev-4B` 模型卡与消融实验
- [`docs/DATA_POLICY.md`](docs/DATA_POLICY.md) — 开源与私有数据硬边界
- [`docs/CONTRIBUTING.md`](docs/CONTRIBUTING.md) — 贡献与基准提交规范
- [`docs/SECURITY.md`](docs/SECURITY.md) — 安全边界与漏洞反馈
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — 里程碑与演进路线

## 致谢

站在以下优秀开源项目与研究工作之上：

- [SimpleJev/JevAny](https://github.com/SimpleJev/JevAny) — direct-token 读出与 System-1 决策训练配方
- [inclusionAI/AReno](https://github.com/inclusionAI/AReno) — 轻量决策模型的后训练思路
- [taehnkim/webxtract](https://github.com/taehnkim/webxtract) — 开创纯 JS 量化 GBDT 网页提取范式
- [kepano/defuddle](https://github.com/kepano/defuddle) — 网页正文提取基准与测试样例参考
- [opendatalab/WebMainBench](https://github.com/opendatalab/WebMainBench) — 中英双语网页正文提取公开基准
- [Qwen/Qwen3.5-4B](https://huggingface.co/Qwen/Qwen3.5-4B) — `SiftJev-4B` 的中英基座模型
- [ggml-org/llama.cpp](https://github.com/ggml-org/llama.cpp) — 跨 CPU / Vulkan / Metal 的高速本地 GGUF 推理引擎

## 许可协议

Apache License 2.0，详见 [`LICENSE`](LICENSE)。基础模型权重遵循其各自上游协议。
