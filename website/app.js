const STAGE_SCENES = {
  compile: {
    left: "7.17 KB gz · 0 deps · node:vm sandbox",
    right: "0.013 ms p50 · $0.00 / call",
    lines: [
      { html: `<span class="muted">$</span> sift-compile --spec <span class="tok-str">"Detect promo / private-traffic bait"</span> --seeds 40` },
      { html: `<span class="accent-ink">▸</span> Synthesizing pure-TS feature functions + boundary counterfactuals...` },
      { html: `<span class="accent-ink">▸</span> Verifying SHA-256 blind lock (<span class="mono">0</span> author / hash overlap)` },
      { html: `<div class="stage-kv"><span>Round 1 → 2 Val Macro-F1</span><span class="emerald">0.9000 → 0.9500</span></div>` },
      { html: `<div class="stage-kv"><span>Blind Acc (n=100) vs TF-IDF</span><span class="emerald">81.00% (+12.0 pp)</span></div>` },
      { html: `<div class="stage-kv"><span>Split Conformal Selective Acc</span><span>85.37% (18% abstain)</span></div>` },
      { html: `<span class="emerald">✓</span> Emitted <strong>promo-gate.ts</strong> (2.6 KB TS-only / 7.17 KB full, 0 imports)` },
    ],
  },
  extract: {
    left: "65.67 KB gz · 0 deps · 2-stage GBDT",
    right: "2.72 ms idle · 28/28 live OOS",
    lines: [
      { html: `<span class="muted">&gt;</span> extractSync(rawHtml, { url: <span class="tok-str">"https://example.com/post"</span> })` },
      { html: `<div class="stage-kv"><span>isArticle</span><span class="emerald">true (trap spec. 92.21%)</span></div>` },
      { html: `<div class="stage-kv"><span>title</span><span>"Quantized GBDTs for HTML"</span></div>` },
      { html: `<div class="stage-kv"><span>publishedAt</span><span>"2026-12-20" (±1d 86.79%)</span></div>` },
      { html: `<div class="stage-kv"><span>WebMainBench ZH / EN</span><span class="emerald">0.9084 / 0.8948 (#1 both)</span></div>` },
      { html: `<span class="emerald">✓</span> Stripped nav, ads, footers &amp; inline split spans in <strong>2.7 ms</strong>` },
    ],
  },
  decide: {
    left: "SiftJev-4B Q4_K_M · 0 output tokens",
    right: "595 ms Vulkan · $0.00 / call",
    lines: [
      { html: `<span class="muted">POST</span> /v1/decisions <span class="muted">— single prefill logit readout</span>` },
      { html: `<div class="prob-bar-wrap"><span>promo_bait</span><div class="prob-track"><div class="prob-fill" style="width:94%"></div></div><span class="mono">0.94</span></div>` },
      { html: `<div class="prob-bar-wrap"><span>tutorial</span><div class="prob-track"><div class="prob-fill dim" style="width:4%"></div></div><span class="mono">0.04</span></div>` },
      { html: `<div class="prob-bar-wrap"><span>news_launch</span><div class="prob-track"><div class="prob-fill dim" style="width:2%"></div></div><span class="mono">0.02</span></div>` },
      { html: `<div class="prob-bar-wrap"><span>safety_guard</span><div class="prob-track"><div class="prob-fill ok" style="width:99%"></div></div><span class="mono">safe</span></div>` },
      { html: `<div class="stage-kv"><span>Conformal set |C(x)|</span><span class="emerald">1 → resolved locally ($0)</span></div>` },
    ],
  },
};

const BENCH = {
  siftdom: {
    gapKey: "gap.siftdom",
    charts: [
      {
        en: "WebMainBench Zero-Shot (n=158)",
        zh: "WebMainBench 零样本总分（n=158）",
        unit: "Body F1 ↑",
        max: 1,
        rows: [
          { l: "siftdom", v: 0.9011, f: "0.9011", c: "win" },
          { l: "webxtract 0.0.7", v: 0.887, f: "0.8870" },
          { l: "Defuddle 0.19.13", v: 0.7941, f: "0.7941" },
          { l: "Regex baseline", v: 0.7342, f: "0.7342" },
        ],
      },
      {
        en: "Trap Specificity (n=77)",
        zh: "非文章陷阱页拦截特异性（n=77）",
        unit: "Higher ↑",
        max: 100,
        rows: [
          { l: "siftdom", v: 92.21, f: "92.21%", c: "win" },
          { l: "webxtract 0.0.7", v: 51.95, f: "51.95%" },
          { l: "Defuddle 0.19.13", v: 3.9, f: "3.90%" },
          { l: "Regex baseline", v: 1.3, f: "1.30%" },
        ],
      },
      {
        en: "Held-Out ZH News (n=60)",
        zh: "留出中文新闻正文（n=60）",
        unit: "Body F1 ↑",
        max: 1,
        rows: [
          { l: "siftdom", v: 0.9678, f: "0.9678", c: "win" },
          { l: "webxtract 0.0.7", v: 0.9632, f: "0.9632" },
          { l: "Defuddle 0.19.13", v: 0.8589, f: "0.8589" },
          { l: "Regex baseline", v: 0.6706, f: "0.6706" },
        ],
      },
      {
        en: "WCXB isArticle F1 (n=120)",
        zh: "WCXB 正文页判别 F1（n=120）",
        unit: "F1 ↑",
        max: 1,
        rows: [
          { l: "siftdom", v: 0.9355, f: "0.9355", c: "win" },
          { l: "webxtract 0.0.7", v: 0.8108, f: "0.8108" },
          { l: "Defuddle 0.19.13", v: 0.6742, f: "0.6742" },
          { l: "Regex baseline", v: 0.6667, f: "0.6667" },
        ],
      },
    ],
  },
  siftjev: {
    gapKey: "gap.siftjev",
    charts: [
      {
        en: "Real ZH Social (n=450, 425 authors)",
        zh: "真实中文社媒（n=450，425 未见作者）",
        unit: "Acc ↑",
        max: 80,
        rows: [
          { l: "SiftJev-4B Q4_K_M", v: 68.22, f: "68.22%", c: "win" },
          { l: "Base Qwen3.5-4B", v: 67.11, f: "67.11%" },
          { l: "gemini-decision-2", v: 65.56, f: "65.56%" },
          { l: "jev-1.16.0", v: 63.11, f: "63.11%" },
        ],
      },
      {
        en: "Unseen Generalist + Safety (n=160)",
        zh: "未见通用 + 内容安全（n=160）",
        unit: "Acc ↑",
        max: 100,
        rows: [
          { l: "gemini-decision-2", v: 96.25, f: "96.25%", c: "alt" },
          { l: "SiftJev-4B Q4_K_M", v: 95.63, f: "95.63%", c: "win" },
          { l: "jev-1.16.0", v: 95.0, f: "95.00%" },
          { l: "Base Qwen3.5-4B", v: 91.25, f: "91.25%" },
        ],
      },
      {
        en: "Cross-Domain Triage V1 (n=280)",
        zh: "跨业务域盲测 V1（n=280）",
        unit: "Acc ↑",
        max: 100,
        rows: [
          { l: "gemini-decision-2", v: 93.21, f: "93.21%", c: "alt" },
          { l: "SiftJev-4B Q8_0", v: 92.86, f: "92.86%", c: "win" },
          { l: "SiftJev-4B Q4_K_M", v: 90.71, f: "90.71%", c: "win" },
          { l: "jev-1.16.0", v: 90.0, f: "90.00%" },
        ],
      },
      {
        en: "API Cost per 1M Decisions",
        zh: "每百万次调用 API 成本",
        unit: "USD ↓",
        max: 40,
        rows: [
          { l: "SiftJev-4B local", v: 0.4, f: "$0.00", c: "win" },
          { l: "sift-router (B)", v: 3.0, f: "$3.00", c: "alt" },
          { l: "jev-1.16.0", v: 22.67, f: "$22.67" },
          { l: "gemini-decision-2", v: 28.98, f: "$28.98" },
        ],
      },
    ],
  },
  compile: {
    gapKey: "gap.compile",
    charts: [
      {
        en: "ZH Social Covert-Ad (40 seeds)",
        zh: "中文社媒软广识别（40 种子）",
        unit: "Acc ↑",
        max: 100,
        rows: [
          { l: "sift-compile (sel.)", v: 85.37, f: "85.37%", c: "alt" },
          { l: "sift-compile (TS)", v: 81.0, f: "81.00%", c: "win" },
          { l: "TF-IDF + LogReg", v: 69.0, f: "69.00%" },
          { l: "Keyword regex", v: 68.0, f: "68.00%" },
        ],
      },
      {
        en: "Phishing URL & SMS (40 seeds)",
        zh: "钓鱼链接与短信风控（40 种子）",
        unit: "Acc ↑",
        max: 100,
        rows: [
          { l: "sift-compile (sel.)", v: 86.32, f: "86.32%", c: "alt" },
          { l: "sift-compile (full)", v: 79.17, f: "79.17%", c: "win" },
          { l: "TF-IDF + LogReg", v: 78.33, f: "78.33%" },
          { l: "Keyword regex", v: 67.5, f: "67.50%" },
        ],
      },
      {
        en: "Calibration Error — Phishing ECE",
        zh: "校准误差 — 钓鱼风控 ECE",
        unit: "ECE ↓",
        max: 0.25,
        rows: [
          { l: "sift-compile (full)", v: 0.048, f: "0.0480", c: "win" },
          { l: "Keyword regex", v: 0.0617, f: "0.0617" },
          { l: "TF-IDF + LogReg", v: 0.2096, f: "0.2096" },
        ],
      },
      {
        en: "Gzipped TS Size (0 deps)",
        zh: "压缩后体积（零依赖）",
        unit: "KB ↓",
        max: 8,
        rows: [
          { l: "Phishing (6 µs)", v: 6.44, f: "6.44 KB", c: "win" },
          { l: "ZH Promo (17 µs)", v: 7.17, f: "7.17 KB", c: "win" },
          { l: "Issue Triage (38 µs)", v: 7.55, f: "7.55 KB", c: "alt" },
        ],
      },
    ],
  },
};

const SIM = {
  suiteB: {
    local: { share: 100, acc: "95.63%", sift: 0, gem: 28.98, jev: 22.67, en: "100% local on Vulkan ($0 API cost). 0/18 benign FPR and 18/18 hard recall.", zh: "100% 本地核显推理（$0），良性误杀 0/18，高危召回 18/18。" },
    conformal: { share: 91, acc: "96.25%", sift: 3.0, gem: 28.98, jev: 22.67, en: "9.7× cheaper than Gemini at identical 96.25% accuracy (0/18 benign FPR, 18/18 hard recall).", zh: "这组测试均为 96.25%，调用费约为 Gemini 的十分之一。" },
  },
  suiteA: {
    local: { share: 100, acc: "92.86%", sift: 0, gem: 30.82, jev: 23.69, en: "SiftJev-4B Q8_0 locally ties Gemini on the 100-item chronological real slice (81.0%) at $0.", zh: "本地 Q8_0 在 100 条真实时序子集上以 $0 追平 Gemini（81.0%）。" },
    conformal: { share: 88, acc: "93.57%", sift: 3.69, gem: 30.82, jev: 23.69, en: "8.4× cheaper than Gemini while beating both standalone Gemini (93.21%) and Jev (90.00%).", zh: "API 成本直降 8.4×，同时反超 Gemini（93.21%）与 Jev（90.00%）。" },
  },
  suiteC: {
    local: { share: 100, acc: "68.22%", sift: 0, gem: 36.72, jev: 26.62, en: "#1 standalone at $0/call — promo/safety guard hits 92.00% (+9.33 pp over both cloud APIs).", zh: "单模型 $0 成本排第一，软广安全子任务达 92.00%（领先双云端 +9.33 pp）。" },
    conformal: { share: 54, acc: "72.00%", sift: 19.47, gem: 36.72, jev: 26.62, en: "1.9× cheaper than Gemini while pushing real social blind accuracy to 72.00% (+6.44 pp).", zh: "比 Gemini 省近一半成本，真实社媒准确率拉高到 72.00%（+6.44 pp）。" },
  },
};

const VOLS = [0.1, 1, 5, 20, 50];
const VOL_LBLS = ["100K / mo", "1M / mo", "5M / mo", "20M / mo", "50M / mo"];

const CODE = {
  siftdom: {
    file: "extract.ts",
    raw: `import { extractSync } from "./packages/siftdom/src/index.ts";\n\nconst result = extractSync(html, {\n  url: "https://example.com/2026/12/launch",\n  formats: ["text", "markdown"],\n});\n\nconsole.log({\n  isArticle: result.isArticle,     // true (92.2% trap rejection)\n  title: result.title,\n  publishedAt: result.publishedAt, // ISO date\n  markdown: result.markdown,       // ~5.3 ms p50, 0 deps\n});`,
    html: `<span class="tok-kw">import</span> { extractSync } <span class="tok-kw">from</span> <span class="tok-str">"./packages/siftdom/src/index.ts"</span>;\n\n<span class="tok-kw">const</span> result = <span class="tok-fn">extractSync</span>(html, {\n  url: <span class="tok-str">"https://example.com/2026/12/launch"</span>,\n  formats: [<span class="tok-str">"text"</span>, <span class="tok-str">"markdown"</span>],\n});\n\nconsole.<span class="tok-fn">log</span>({\n  isArticle: result.isArticle,     <span class="tok-cm">// true (92.2% trap rejection)</span>\n  title: result.title,\n  publishedAt: result.publishedAt, <span class="tok-cm">// ISO date</span>\n  markdown: result.markdown,       <span class="tok-cm">// ~5.3 ms p50, 0 deps</span>\n});`,
  },
  router: {
    file: "route.ts",
    raw: `import { CascadeRouter, choice, noul } from "./packages/sift-router/src/index.ts";\n\nconst router = new CascadeRouter({\n  tier2: { baseUrl: process.env.SIFT_URL ?? "http://127.0.0.1:8088" },\n  safetyGate: { enabled: true },\n  tier3: {\n    provider: "gemini-relay",\n    budget: { caller: "my-app", dailyCapUsd: 0.2 }, // omit key for $0 air-gap\n  },\n});\n\nconst out = await router.decide("Invoice #8821 was double-paid.", {\n  team: choice("Owning team", { billing: "Invoices/refunds", engineering: "Bugs/outages" }),\n  urgent: noul("Money discrepancy or production downtime?"),\n});`,
    html: `<span class="tok-kw">import</span> { CascadeRouter, choice, noul } <span class="tok-kw">from</span> <span class="tok-str">"./packages/sift-router/src/index.ts"</span>;\n\n<span class="tok-kw">const</span> router = <span class="tok-kw">new</span> <span class="tok-fn">CascadeRouter</span>({\n  tier2: { baseUrl: process.env.SIFT_URL ?? <span class="tok-str">"http://127.0.0.1:8088"</span> },\n  safetyGate: { enabled: <span class="tok-kw">true</span> },\n  tier3: {\n    provider: <span class="tok-str">"gemini-relay"</span>,\n    budget: { caller: <span class="tok-str">"my-app"</span>, dailyCapUsd: 0.2 }, <span class="tok-cm">// omit key for $0 air-gap</span>\n  },\n});\n\n<span class="tok-kw">const</span> out = <span class="tok-kw">await</span> router.<span class="tok-fn">decide</span>(<span class="tok-str">"Invoice #8821 was double-paid."</span>, {\n  team: <span class="tok-fn">choice</span>(<span class="tok-str">"Owning team"</span>, { billing: <span class="tok-str">"Invoices/refunds"</span>, engineering: <span class="tok-str">"Bugs/outages"</span> }),\n  urgent: <span class="tok-fn">noul</span>(<span class="tok-str">"Money discrepancy or production downtime?"</span>),\n});`,
  },
  serve: {
    file: "terminal",
    raw: `hf download hellokaton/SiftJev-4B-GGUF SiftJev-4B-Q4_K_M.gguf --local-dir ./models\nMODEL_PATH=./models/SiftJev-4B-Q4_K_M.gguf ./packages/sift-serve/scripts/start.sh\ncurl http://127.0.0.1:8088/health`,
    html: `<span class="tok-cm"># Download quantized weights from Hugging Face (2.55 GiB)</span>\n<span class="tok-fn">hf</span> download hellokaton/SiftJev-4B-GGUF SiftJev-4B-Q4_K_M.gguf --local-dir ./models\n\n<span class="tok-cm"># Serve locally with llama.cpp (Vulkan / Metal / CUDA, or -ngl 0 for CPU)</span>\nMODEL_PATH=./models/SiftJev-4B-Q4_K_M.gguf ./packages/sift-serve/scripts/start.sh\n\n<span class="tok-cm"># Health check</span>\n<span class="tok-fn">curl</span> http://127.0.0.1:8088/health`,
  },
  compile: {
    file: "terminal",
    raw: `python3 packages/sift-compile/bin/sift-compile \\\n  --spec "Detect promotional ads in Chinese social posts." \\\n  --seeds ./seeds.jsonl --val ./val.jsonl --out ./compiled/promo-gate.ts`,
    html: `<span class="tok-cm"># Compile 1-sentence spec + 40 seeds into a &lt;10 KB zero-dep TS file</span>\n<span class="tok-fn">python3</span> packages/sift-compile/bin/sift-compile \\\n  --spec <span class="tok-str">"Detect promotional ads in Chinese social posts."</span> \\\n  --seeds ./seeds.jsonl \\\n  --val ./val.jsonl \\\n  --out ./compiled/promo-gate.ts`,
  },
};

const I18N = {
  en: {
    "nav.lab": "Try it",
    "illustration": "Illustration · preset output",
    "lab.title": "Try a real input.",
    "lab.sub": "Run four HTML tools in your browser or inspect eight recorded decision tasks, including mistakes.",
    "nav.race": "Speed",
    "nav.system": "Architecture",
    "nav.bench": "Benchmarks",
    "nav.code": "Code",
    "hero.badge": "v0.1.0 · View CI results",
    "hero.title": "Treat LLMs as compilers,<br/>not runtimes.",
    "hero.sub": "Turn a one-sentence spec and 40 labeled examples into a sub-10 KB, zero-dependency TypeScript classifier — and route only calibrated uncertainty to a local 4B model or budget-capped fallback.",
    "hero.ctaPrimary": "Try the examples",
    "hero.ctaSecondary": "SiftJev-4B Weights",
    copy: "Copy",
    copied: "Copied",
    "strip.1": "Compiled pure-TS models, zero deps",
    "strip.2": "Warm CPU inference, no GPU required",
    "strip.3": "Cheaper via Conformal routing (Suite B)",
    "strip.4": "Total training + benchmark lab spend",
    "race.title": "Feel the latency gap.",
    "race.sub": "Same HTML corpus, same CPU, warm Markdown extraction. Hit run to replay real measured p50 latencies at 16× slow motion.",
    "race.btn": "Run latency race",
    "race.note": "Warm CPU p50 on locked 442-page blind benchmark (idle siftdom drops to 2.72 ms). 14.3× faster than Defuddle, 22.9% faster than webxtract.",
    "bento.title": "Four sharp tools. Zero runtime bloat.",
    "bento.sub": "Use a single 6 KB TypeScript file in a Worker, or run the full calibrated local System-1 stack.",
    "bento.router": "Split Conformal escalation with UTC+8 daily USD circuit breaker.",
    "sim.B": "Safety + Unseen",
    "sim.A": "Triage V1",
    "sim.C": "ZH Social",
    "sim.local": "Local $0",
    "sim.vol": "Monthly calls",
    "bento.compile": "One-sentence spec + 40 seeds → <10 KB pure TS.",
    "bento.compileNote": "Hermetic node:vm sandbox, SHA-256 locked holdouts, zero hand-written task features. When 15 seeds/class aren't enough, Split Conformal honestly refuses to guess.",
    "bento.siftdom": "ZH/EN HTML extraction + trap rejection.",
    "bento.siftdomNote": "Two-stage stacked quantized GBDTs + 1D Viterbi DP in 65.67 KB gzipped with zero npm dependencies. Runs in Node, Bun, browsers, and Cloudflare Workers.",
    "bento.serve": "Local single-prefill System-1 gateway on llama.cpp (0 output tokens).",
    "bento.q4": "68.22% Real Social (#1) · 95.63% Safety+Unseen · ~595 ms",
    "bento.q8": "92.86% V1 Cross-domain · 81.0% Real Chrono (ties Gemini)",
    "bento.serveNote": "Runs on Vulkan iGPU, Apple Silicon Metal, CUDA, or AVX-512 CPU. Pairs optionally with Qwen3Guard-Gen-0.6B behind /v1/decisions & /v1/moderation.",
    "bench.title": "Locked blind benchmarks.",
    "bench.sub": "SHA-256 locked before coding. Zero domain/author/ID overlap. Losses published next to wins.",
    "gap.lbl": "Honest gaps:",
    "gap.siftdom": "WCXB English body F1 is 0.8961 vs Defuddle (0.9252) and webxtract 0.0.7 (0.9202); WCXB title F1 is 0.9425 vs webxtract (0.9565); Defuddle's own unit tests score 0.8571 (-4.79 pp vs an earlier prototype).",
    "gap.siftjev": "Text-only (no vision projector). Standalone Q4_K_M scores 74.0% on the 100-item chronological V1 slice vs Gemini (81.0%), while Q8_0 ties at 81.0%. Viral engagement prediction from raw text alone caps around 30% for all models.",
    "gap.compile": "On 3-class unseen-repo GitHub issue triage with only 15 seeds/class, sift-compile trails keyword regex by -1.66 pp (49.17% vs 50.83%) — and Split Conformal truthfully abstains 100% to Tier 2 instead of guessing.",
    "code.title": "Drop it in. Zero installs.",
    "code.sub": "Runs directly on Node 22.18+ or Node 24+.",
    "pledge.title": "Anti-cheat pledge",
    "pledge.1": "Blind suites are SHA-256 locked read-only before model or feature code exists.",
    "pledge.2": "Zero registrable-domain, author, repo, or ID overlap across train, val, and test.",
    "pledge.3": "Zero hardcoded site selectors or benchmark-fixture special cases.",
    "pledge.4": "Zero same-source teacher grading — regressions ship beside wins.",
    "ack.title": "Acknowledgements",
  },
  zh: {
    "nav.lab": "动手试",
    "illustration": "流程示意 · 预设输出",
    "lab.title": "自己动手试",
    "lab.sub": "4 个网页处理场景可在浏览器里直接运行。另有 8 个判断场景，保留了本机实测的正确和错误回答。",
    "nav.race": "速度实测",
    "nav.system": "架构",
    "nav.bench": "基准榜单",
    "nav.code": "上手代码",
    "hero.badge": "v0.1.0 · 查看 CI 结果",
    "hero.title": "把大模型当编译器，<br/>而不是运行时。",
    "hero.sub": "一句话规则 + 40 条样本，自动编译出不到 10 KB、零依赖的纯 TypeScript 分类器；只有校准后仍拿不准的开放语义题，才交给本地 4B 模型或带预算熔断的云端兜底。",
    "hero.ctaPrimary": "试用中英文示例",
    "hero.ctaSecondary": "下载 SiftJev-4B",
    copy: "复制",
    copied: "已复制",
    "strip.1": "编译产物纯 TS，零外部依赖",
    "strip.2": "纯 CPU 毫秒级推理，免显卡",
    "strip.3": "Conformal 级联省下 API 成本（Suite B）",
    "strip.4": "全部训练与盲测实验总花费",
    "race.title": "亲眼感受延迟代差。",
    "race.sub": "同一批 HTML 网页、同一颗 CPU、热态 Markdown 提取。点击开跑，按 16× 慢动作回放真实 p50 耗时。",
    "race.btn": "开始延迟竞速",
    "race.note": "基于 442 页锁死盲测热态 CPU p50（siftdom 空载低至 2.72 ms）。比 Defuddle 快 14.3×，比 webxtract 快 22.9%。",
    "bento.title": "四个组件，各做一件事",
    "bento.sub": "既可以只把 6 KB 文件扔进 Worker，也可以起整套本地校准 System-1 网关。",
    "bento.router": "Split Conformal 灰区升级，内置 UTC+8 日预算熔断。",
    "sim.B": "安全 + 未见",
    "sim.A": "V1 跨业务",
    "sim.C": "中文社媒",
    "sim.local": "纯本地 $0",
    "sim.vol": "月调用量",
    "bento.compile": "40 条样本生成小于 10 KB 的 TS 文件。",
    "bento.compileNote": "node:vm 沙箱 + SHA-256 锁盲测 + 零手写特征。当每类 15 条种子确实不够学时，Conformal 如实拒识交给二层，绝不瞎猜。",
    "bento.siftdom": "提取中英文正文，筛掉目录页。",
    "bento.siftdomNote": "两阶段堆叠量化 GBDT + 一维维特比 DP，压缩后 65.67 KB 零依赖，直跑 Node / Bun / 浏览器 / CF Worker。",
    "bento.serve": "基于 llama.cpp 的本地单次 prefill 决策网关（0 输出 token）。",
    "bento.q4": "中文社媒 68.22%（第一）· 安全+未见 95.63% · ~595 ms",
    "bento.q8": "V1 跨业务 92.86% · 真实时序 81.0%（追平 Gemini）",
    "bento.serveNote": "支持 Vulkan 核显 / Apple Silicon Metal / CUDA / AVX-512 CPU，可挂 Qwen3Guard-Gen-0.6B 提供合规审核。",
    "bench.title": "锁死盲测基准。",
    "bench.sub": "写代码前 SHA-256 只读锁定，域名/作者/ID 零重叠，短板与胜绩同表公开。",
    "gap.lbl": "如实短板：",
    "gap.siftdom": "WCXB 英文正文 F1 为 0.8961（低于 Defuddle 0.9252 和 webxtract 0.9202）；WCXB 标题 F1 为 0.9425；Defuddle 自家单测集 0.8571（较早期原型 -4.79 pp）。",
    "gap.siftjev": "纯文本（无视觉塔）。100 条 V1 时序子集 Q4_K_M 为 74.0%（Gemini 81.0%），Q8_0 以 81.0% 追平；纯文本预测爆款热度对所有模型都卡在 ~30%。",
    "gap.compile": "三分类未见仓库 Issue 分流（每类 15 种子）49.17%，略输正则 50.83%（-1.66 pp）——Split Conformal 100% 诚实拒识转交二层。",
    "code.title": "免安装示例",
    "code.sub": "Node 22.18+ / Node 24+ 直接运行。",
    "pledge.title": "反作弊承诺",
    "pledge.1": "先用 SHA-256 固定盲测集，再做特征和训练。",
    "pledge.2": "训练、验证、盲测之间域名、作者、仓库与 ID 零重叠。",
    "pledge.3": "禁用站点专属选择器，也不为单题改规则。",
    "pledge.4": "严禁同源教师自评，回退与短板同表公开。",
    "ack.title": "致谢",
  },
};

let lang = new URLSearchParams(location.search).get("lang") === "zh" ? "zh" : "en";
let stageKey = "compile";
let benchKey = "siftdom";
let simSuite = "suiteB";
let simMode = "conformal";
let codeKey = "siftdom";
let raceTimers = [];

function fmtUsd(v) {
  if (v === 0) return "$0.00";
  if (v >= 1000) return "$" + v.toLocaleString("en-US", { maximumFractionDigits: 0 });
  return "$" + v.toFixed(2);
}

function renderStage() {
  const s = STAGE_SCENES[stageKey];
  document.getElementById("stage-stat-left").textContent = s.left;
  document.getElementById("stage-stat-right").textContent = s.right;
  const body = document.getElementById("stage-body");
  body.innerHTML = "";
  s.lines.forEach((ln, i) => {
    const div = document.createElement("div");
    div.className = "stage-line";
    div.style.animationDelay = `${i * 75}ms`;
    div.innerHTML = ln.html;
    body.appendChild(div);
  });
}

function renderBench() {
  const d = BENCH[benchKey];
  document.getElementById("gap-text").textContent = I18N[lang][d.gapKey];
  document.getElementById("bench-box").innerHTML = `<div class="bench-grid">${d.charts
    .map((ch) => {
      const title = lang === "zh" ? ch.zh : ch.en;
      const rows = ch.rows
        .map((r) => {
          const pct = Math.max(3, Math.min(100, (r.v / ch.max) * 100));
          const c = r.c ? ` ${r.c}` : "";
          return `<div class="b-row">
            <span class="b-lbl${c}">${r.l}</span>
            <div class="b-track"><div class="b-fill${c}" style="width:${pct}%"></div></div>
            <span class="b-val${c}">${r.f}</span>
          </div>`;
        })
        .join("");
      return `<div class="bench-item"><h3>${title}<span>${ch.unit}</span></h3>${rows}</div>`;
    })
    .join("")}</div>`;
}

function renderSim() {
  const idx = Number(document.getElementById("vol-slider").value);
  const m = VOLS[idx];
  const d = SIM[simSuite][simMode];
  document.getElementById("vol-out").textContent = VOL_LBLS[idx];
  document.getElementById("split-local").style.width = `${d.share}%`;
  document.getElementById("split-cloud").style.width = `${100 - d.share}%`;
  document.getElementById("sim-split-lbl").textContent =
    lang === "zh" ? `${d.share}% 本地 ($0) · ${100 - d.share}% 云端` : `${d.share}% local ($0) · ${100 - d.share}% cloud`;
  document.getElementById("sim-acc").textContent = `${d.acc} acc`;
  document.getElementById("cost-sift").textContent = fmtUsd(d.sift * m);
  document.getElementById("cost-gem").textContent = fmtUsd(d.gem * m);
  document.getElementById("cost-jev").textContent = fmtUsd(d.jev * m);
  document.getElementById("sim-caption").textContent = lang === "zh" ? d.zh : d.en;
}

function renderCode() {
  const c = CODE[codeKey];
  document.getElementById("code-file").textContent = c.file;
  document.getElementById("code-view").innerHTML = c.html;
  document.getElementById("code-raw").value = c.raw;
}

function runRace() {
  raceTimers.forEach(clearTimeout);
  raceTimers = [];
  const scale = 22; // 16x-22x human-readable slow motion
  const entries = [
    { id: "siftdom", ms: 5.32, w: 7.0 },
    { id: "webxtract", ms: 6.9, w: 9.1 },
    { id: "defuddle", ms: 75.91, w: 100 },
  ];
  const status = document.getElementById("race-status");
  status.textContent = lang === "zh" ? "竞速中..." : "racing...";

  entries.forEach((e) => {
    const bar = document.getElementById(`race-${e.id}`);
    const tm = document.getElementById(`race-t-${e.id}`);
    bar.style.transition = "none";
    bar.style.width = "0%";
    tm.textContent = "0.00 ms";
  });

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      entries.forEach((e) => {
        const bar = document.getElementById(`race-${e.id}`);
        const tm = document.getElementById(`race-t-${e.id}`);
        const dur = Math.round(e.ms * scale);
        bar.style.transition = `width ${dur}ms linear`;
        bar.style.width = `${e.w}%`;
        raceTimers.push(
          setTimeout(() => {
            tm.textContent = `${e.ms.toFixed(2)} ms${e.id === "siftdom" ? " ✓" : ""}`;
            if (e.id === "defuddle") {
              status.textContent = lang === "zh" ? "siftdom 领先 14.3× 完成" : "siftdom finished 14.3× faster";
            }
          }, dur),
        );
      });
    });
  });
}

function applyLang() {
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  document.getElementById("lang-btn").textContent = lang === "zh" ? "EN" : "中文";
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const k = el.getAttribute("data-i18n");
    if (I18N[lang][k]) el.textContent = I18N[lang][k];
  });
  document.querySelectorAll("[data-i18n-html]").forEach((el) => {
    const k = el.getAttribute("data-i18n-html");
    if (I18N[lang][k]) el.innerHTML = I18N[lang][k];
  });
  renderBench();
  renderSim();
}

// Spotlight mouse tracking on glow cards
document.querySelectorAll(".glow-card").forEach((card) => {
  card.addEventListener("pointermove", (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - r.left}px`);
    card.style.setProperty("--my", `${e.clientY - r.top}px`);
  });
});

document.getElementById("lang-btn").addEventListener("click", () => {
  lang = lang === "en" ? "zh" : "en";
  applyLang();
});

document.querySelectorAll("[data-stage]").forEach((b) => {
  b.addEventListener("click", () => {
    stageKey = b.getAttribute("data-stage");
    document.querySelectorAll("[data-stage]").forEach((x) => x.classList.toggle("active", x === b));
    renderStage();
  });
});
document.getElementById("stage-replay").addEventListener("click", renderStage);
document.getElementById("race-btn").addEventListener("click", runRace);

document.querySelectorAll("[data-suite]").forEach((b) => {
  b.addEventListener("click", () => {
    simSuite = b.getAttribute("data-suite");
    document.querySelectorAll("[data-suite]").forEach((x) => x.classList.toggle("active", x === b));
    renderSim();
  });
});
document.querySelectorAll("[data-mode]").forEach((b) => {
  b.addEventListener("click", () => {
    simMode = b.getAttribute("data-mode");
    document.querySelectorAll("[data-mode]").forEach((x) => x.classList.toggle("active", x === b));
    renderSim();
  });
});
document.getElementById("vol-slider").addEventListener("input", renderSim);

document.querySelectorAll("[data-bench]").forEach((b) => {
  b.addEventListener("click", () => {
    benchKey = b.getAttribute("data-bench");
    document.querySelectorAll("[data-bench]").forEach((x) => x.classList.toggle("active", x === b));
    renderBench();
  });
});

document.querySelectorAll("[data-code]").forEach((b) => {
  b.addEventListener("click", () => {
    codeKey = b.getAttribute("data-code");
    document.querySelectorAll("[data-code]").forEach((x) => x.classList.toggle("active", x === b));
    renderCode();
  });
});

document.querySelectorAll("[data-copy]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const id = btn.getAttribute("data-copy");
    const el = document.getElementById(id);
    const val = el.tagName === "TEXTAREA" ? el.value : el.textContent;
    const span = btn.querySelector("span");
    try {
      await navigator.clipboard.writeText(val);
      btn.classList.add("copied");
      span.textContent = I18N[lang].copied;
      setTimeout(() => {
        btn.classList.remove("copied");
        span.textContent = I18N[lang].copy;
      }, 1500);
    } catch {
      span.textContent = "Err";
    }
  });
});

applyLang();
renderStage();
renderCode();
