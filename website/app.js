const BENCH_DATA = {
  siftdom: {
    honestKey: "honest.siftdom",
    charts: [
      {
        titleEn: "WebMainBench Zero-Shot (n=158)",
        titleZh: "WebMainBench 零样本总分（n=158）",
        unit: "Body F1 ↑",
        max: 1,
        rows: [
          { label: "siftdom", value: 0.9011, fmt: "0.9011", cls: "win" },
          { label: "webxtract 0.0.7", value: 0.887, fmt: "0.8870" },
          { label: "Defuddle 0.19.13", value: 0.7941, fmt: "0.7941" },
          { label: "Regex baseline", value: 0.7342, fmt: "0.7342" },
        ],
      },
      {
        titleEn: "Non-Article Trap Specificity (n=77)",
        titleZh: "非文章陷阱页拦截特异性（n=77）",
        unit: "Higher better ↑",
        max: 100,
        rows: [
          { label: "siftdom", value: 92.21, fmt: "92.21%", cls: "win" },
          { label: "webxtract 0.0.7", value: 51.95, fmt: "51.95%" },
          { label: "Defuddle 0.19.13", value: 3.9, fmt: "3.90%" },
          { label: "Regex baseline", value: 1.3, fmt: "1.30%" },
        ],
      },
      {
        titleEn: "Held-Out Chinese News (n=60)",
        titleZh: "留出中文新闻正文（n=60）",
        unit: "Body F1 ↑",
        max: 1,
        rows: [
          { label: "siftdom", value: 0.9678, fmt: "0.9678", cls: "win" },
          { label: "webxtract 0.0.7", value: 0.9632, fmt: "0.9632" },
          { label: "Defuddle 0.19.13", value: 0.8589, fmt: "0.8589" },
          { label: "Regex baseline", value: 0.6706, fmt: "0.6706" },
        ],
      },
      {
        titleEn: "Warm CPU Markdown Latency (p50)",
        titleZh: "CPU Markdown 延迟（p50）",
        unit: "ms ↓ (shorter better)",
        max: 80,
        rows: [
          { label: "siftdom", value: 5.32, fmt: "5.32 ms", cls: "win" },
          { label: "webxtract 0.0.7", value: 6.9, fmt: "6.90 ms", cls: "alt" },
          { label: "Defuddle (+linkedom)", value: 75.91, fmt: "75.91 ms" },
        ],
      },
    ],
  },
  siftjev: {
    honestKey: "honest.siftjev",
    charts: [
      {
        titleEn: "Real ZH Social (n=450, 425 authors)",
        titleZh: "真实中文社媒（n=450，425 位未见作者）",
        unit: "Accuracy ↑",
        max: 80,
        rows: [
          { label: "SiftJev-4B Q4_K_M", value: 68.22, fmt: "68.22%", cls: "win" },
          { label: "Base Qwen3.5-4B", value: 67.11, fmt: "67.11%" },
          { label: "gemini-decision-2", value: 65.56, fmt: "65.56%" },
          { label: "jev-1.16.0", value: 63.11, fmt: "63.11%" },
        ],
      },
      {
        titleEn: "Unseen Generalist + Safety (n=160)",
        titleZh: "未见通用任务 + 内容安全（n=160）",
        unit: "Accuracy ↑",
        max: 100,
        rows: [
          { label: "gemini-decision-2", value: 96.25, fmt: "96.25%", cls: "alt" },
          { label: "SiftJev-4B Q4_K_M", value: 95.63, fmt: "95.63%", cls: "win" },
          { label: "jev-1.16.0", value: 95.0, fmt: "95.00%" },
          { label: "Base Qwen3.5-4B", value: 91.25, fmt: "91.25%" },
        ],
      },
      {
        titleEn: "Cross-Domain Triage V1 (n=280)",
        titleZh: "跨业务域盲测 V1（n=280）",
        unit: "Accuracy ↑",
        max: 100,
        rows: [
          { label: "gemini-decision-2", value: 93.21, fmt: "93.21%", cls: "alt" },
          { label: "SiftJev-4B Q8_0", value: 92.86, fmt: "92.86%", cls: "win" },
          { label: "SiftJev-4B Q4_K_M", value: 90.71, fmt: "90.71%", cls: "win" },
          { label: "jev-1.16.0", value: 90.0, fmt: "90.00%" },
        ],
      },
      {
        titleEn: "API Spend per 1M Decisions",
        titleZh: "每百万次调用 API 成本",
        unit: "USD ↓",
        max: 40,
        rows: [
          { label: "SiftJev-4B (local)", value: 0.3, fmt: "$0.00", cls: "win" },
          { label: "sift-router (B)", value: 3.0, fmt: "$3.00", cls: "alt" },
          { label: "jev-1.16.0", value: 22.67, fmt: "$22.67" },
          { label: "gemini-decision-2", value: 28.98, fmt: "$28.98" },
        ],
      },
    ],
  },
  compile: {
    honestKey: "honest.compile",
    charts: [
      {
        titleEn: "ZH Social Covert-Ad Gate (40 seeds)",
        titleZh: "中文社媒软广识别（40 条种子）",
        unit: "Blind Acc ↑",
        max: 100,
        rows: [
          { label: "sift-compile (TS)", value: 81.0, fmt: "81.00%", cls: "win" },
          { label: "sift-compile (sel.)", value: 85.37, fmt: "85.37%", cls: "alt" },
          { label: "TF-IDF + LogReg", value: 69.0, fmt: "69.00%" },
          { label: "Keyword regex", value: 68.0, fmt: "68.00%" },
        ],
      },
      {
        titleEn: "Phishing URL & SMS Gate (40 seeds)",
        titleZh: "钓鱼链接与短信风控（40 条种子）",
        unit: "Blind Acc ↑",
        max: 100,
        rows: [
          { label: "sift-compile (sel.)", value: 86.32, fmt: "86.32%", cls: "alt" },
          { label: "sift-compile (full)", value: 79.17, fmt: "79.17%", cls: "win" },
          { label: "TF-IDF + LogReg", value: 78.33, fmt: "78.33%" },
          { label: "Keyword regex", value: 67.5, fmt: "67.50%" },
        ],
      },
      {
        titleEn: "Compiled Gzip Size & Latency",
        titleZh: "产物体积与延迟",
        unit: "0 deps, pure TS",
        max: 8,
        rows: [
          { label: "Phishing (6.1 µs)", value: 6.44, fmt: "6.44 KB", cls: "win" },
          { label: "ZH Promo (17 µs)", value: 7.17, fmt: "7.17 KB", cls: "win" },
          { label: "Issue Triage (38 µs)", value: 7.55, fmt: "7.55 KB", cls: "alt" },
        ],
      },
      {
        titleEn: "Calibration Error — Phishing ECE",
        titleZh: "校准误差 — 钓鱼风控 ECE",
        unit: "ECE ↓ (lower better)",
        max: 0.25,
        rows: [
          { label: "sift-compile (full)", value: 0.048, fmt: "0.0480", cls: "win" },
          { label: "Keyword regex", value: 0.0617, fmt: "0.0617" },
          { label: "TF-IDF + LogReg", value: 0.2096, fmt: "0.2096" },
        ],
      },
    ],
  },
};

const SIM_DATA = {
  suiteB: {
    local: {
      share: 100,
      acc: "95.63%",
      costPerM: 0,
      geminiPerM: 28.98,
      jevPerM: 22.67,
      noteEn: "100% local on Vulkan ($0 API cost). 0/18 benign FPR and 18/18 hard-violation recall.",
      noteZh: "100% 本地核显推理（$0 API 成本），良性误杀 0/18，高危召回 18/18。",
    },
    conformal: {
      share: 91,
      acc: "96.25%",
      costPerM: 3.0,
      geminiPerM: 28.98,
      jevPerM: 22.67,
      noteEn: "9.7× lower monthly API spend at identical 96.25% accuracy (0/18 benign FPR, 18/18 hard recall).",
      noteZh: "与 gemini-decision-2 持平 96.25% 准确率，API 月账单直降 9.7×。",
    },
  },
  suiteA: {
    local: {
      share: 100,
      acc: "92.86%",
      costPerM: 0,
      geminiPerM: 30.82,
      jevPerM: 23.69,
      noteEn: "Using SiftJev-4B Q8_0 locally: ties Gemini on the 100-item chronological real slice (81.0%) at $0.",
      noteZh: "使用本地 SiftJev-4B Q8_0：在 100 条真实时序子集上以 $0 追平 Gemini（81.0%）。",
    },
    conformal: {
      share: 88,
      acc: "93.57%",
      costPerM: 3.69,
      geminiPerM: 30.82,
      jevPerM: 23.69,
      noteEn: "8.4× lower API spend while beating both standalone Gemini (93.21%) and Jev (90.00%).",
      noteZh: "API 成本降低 8.4×，同时准确率反超 Gemini（93.21%）与 Jev（90.00%）。",
    },
  },
  suiteC: {
    local: {
      share: 100,
      acc: "68.22%",
      costPerM: 0,
      geminiPerM: 36.72,
      jevPerM: 26.62,
      noteEn: "Ranks #1 standalone at $0/call — promo/safety guard slice hits 92.00% (+9.33 pp over both cloud APIs).",
      noteZh: "单模型 $0 成本排全场第一，软广/安全子任务达 92.00%（领先双云端 +9.33 pp）。",
    },
    conformal: {
      share: 54,
      acc: "72.00%",
      costPerM: 19.47,
      geminiPerM: 36.72,
      jevPerM: 26.62,
      noteEn: "1.9× cheaper than Gemini while pushing real social blind accuracy to 72.00% (+6.44 pp vs Gemini).",
      noteZh: "比 Gemini 省近一半成本，同时把真实社媒准确率拉高到 72.00%（+6.44 pp）。",
    },
  },
};

const VOLUMES = [0.1, 1, 5, 20, 50];
const VOLUME_LABELS = ["100K / mo", "1M / mo", "5M / mo", "20M / mo", "50M / mo"];

const CODE_SNIPPETS = {
  siftdom: {
    file: "extract.ts",
    code: `import { extractSync } from "./packages/siftdom/src/index.ts";

const result = extractSync(html, {
  url: "https://example.com/2026/12/launch",
  formats: ["text", "markdown"],
});

console.log({
  isArticle: result.isArticle,     // true (92.2% trap rejection)
  title: result.title,
  publishedAt: result.publishedAt, // ISO date
  markdown: result.markdown,       // ~5.3 ms p50, 0 deps
});`,
  },
  router: {
    file: "route.ts",
    code: `import { CascadeRouter, choice, noul } from "./packages/sift-router/src/index.ts";

const router = new CascadeRouter({
  tier2: { baseUrl: process.env.SIFT_URL ?? "http://127.0.0.1:8088" },
  safetyGate: { enabled: true },
  tier3: {
    provider: "gemini-relay",
    budget: { caller: "my-app", dailyCapUsd: 0.2 }, // omit key for $0 air-gap
  },
});

const out = await router.decide("Invoice #8821 was double-paid.", {
  team: choice("Owning team", {
    billing: "Invoices, refunds, subscription issues",
    engineering: "Bugs, outages, SDK errors",
  }),
  urgent: noul("Money discrepancy or production downtime?"),
});`,
  },
  serve: {
    file: "terminal",
    code: `# Download quantized weights from Hugging Face (2.55 GiB)
hf download hellokaton/SiftJev-4B-GGUF SiftJev-4B-Q4_K_M.gguf --local-dir ./models

# Serve locally with llama.cpp (Vulkan / Metal / CUDA, or -ngl 0 for CPU)
MODEL_PATH=./models/SiftJev-4B-Q4_K_M.gguf \\
  ./packages/sift-serve/scripts/start.sh

# Health check
curl http://127.0.0.1:8088/health`,
  },
  compile: {
    file: "terminal",
    code: `# Compile 1-sentence spec + 40 labeled seeds into a <10 KB zero-dep TS file
python3 packages/sift-compile/bin/sift-compile \\
  --spec "Detect promotional ads or private-traffic bait in Chinese social posts." \\
  --seeds ./seeds.jsonl \\
  --val ./val.jsonl \\
  --out ./compiled/promo-gate.ts`,
  },
};

const I18N = {
  en: {
    "nav.benchmarks": "Benchmarks",
    "nav.simulator": "Cascade",
    "nav.packages": "Packages",
    "nav.quickstart": "Quickstart",
    "hero.title": "Treat LLMs as compilers,<br/>not runtimes.",
    "hero.subtitle":
      "Compile a one-sentence spec and forty examples into a sub-10 KB, zero-dependency TypeScript model — then route only ambiguous semantic judgments to a calibrated local 4B checkpoint and budget-capped fallback.",
    "hero.ctaGithub": "Explore on GitHub",
    "hero.ctaHf": "Download SiftJev-4B",
    "hero.proof":
      "Apache-2.0 · Zero npm dependencies · 11/11 tracks independently verified · 74/74 fresh OOS checks passed · Total lab spend ~$3.88",
    "hero.diagramCap":
      "Frontier models run offline to synthesize features and edge cases. At runtime, only calibrated uncertainty leaves your machine.",
    copy: "Copy",
    copied: "Copied",
    "bench.title": "Locked Blind Benchmarks",
    "bench.desc":
      "Every suite was SHA-256 locked before feature engineering or training. Zero domain, author, or ID overlap. Losses are printed beside wins.",
    "honest.label": "Known gaps (never hidden):",
    "honest.siftdom":
      "WCXB English body F1 is 0.8961 vs Defuddle (0.9252) and webxtract 0.0.7 (0.9202); WCXB title F1 is 0.9425 vs webxtract (0.9565); Defuddle's own unit-test fixtures score 0.8571 (-4.79 pp vs an earlier prototype).",
    "honest.siftjev":
      "Text-only (no vision projector). Standalone Q4_K_M scores 74.0% on the 100-item chronological V1 slice vs Gemini (81.0%), while Q8_0 ties at 81.0%. Viral engagement prediction from raw text alone caps around 30% for all models.",
    "honest.compile":
      "On 3-class unseen-repo GitHub issue triage with only 15 seeds per class, sift-compile trails keyword regex by -1.66 pp (49.17% vs 50.83%) — and Split Conformal truthfully abstains 100% to Tier 2 instead of guessing.",
    "sim.title": "Interactive Cascade Simulator",
    "sim.desc":
      "Preview audited Split Conformal operating points from our blind evaluations. Slide monthly call volume to compare cost against commercial decision APIs.",
    "sim.suiteLabel": "Evaluation Suite",
    "sim.suiteB": "Generalist + Safety",
    "sim.suiteA": "Cross-Domain Triage",
    "sim.suiteC": "Real ZH Social",
    "sim.modeLabel": "Routing Mode",
    "sim.modeLocal": "Local only ($0)",
    "sim.modeConformal": "Mondrian Conformal",
    "sim.volumeLabel": "Monthly decisions",
    "sim.splitLabel": "Traffic split (audited operating point)",
    "sim.accLabel": "Blind Accuracy",
    "sim.costLabel": "Monthly Cost (siftkit)",
    "pkg.title": "Four Focused Packages",
    "pkg.desc":
      "Zero runtime bloat. Ship a single 6 KB classifier or run the full local calibrated gateway.",
    "pkg.compile":
      "Pass a one-sentence spec and 30–50 labeled seeds. Synthesizes pure-TS feature functions and boundary counterfactuals inside a hermetic node:vm sandbox, fits Split Conformal abstention, and emits a zero-dependency classifier running in 6–74 µs.",
    "pkg.siftdom":
      "Bilingual (ZH/EN) HTML article, Markdown, title, publish date, and isArticle extractor. Two-stage stacked GBDTs plus 1D Viterbi DP beat webxtract 0.0.7 and Defuddle on WebMainBench zero-shot (0.9011) and reject 92.2% of non-article traps.",
    "pkg.router":
      "Three-tier cascade SDK with noul / choice / score builders, LAC and Mondrian Split Conformal gating, Qwen3Guard safety integration, and a UTC+8 daily USD budget circuit breaker. Drop credentials to stay 100% air-gapped.",
    "pkg.serve":
      "Dual-model local HTTP gateway (/v1/decisions, /v1/moderation) wrapping SiftJev-4B (single-prefill logits, zero output tokens) and Qwen3Guard-Gen-0.6B across Vulkan, Metal, CUDA, or CPU. Includes a MemoryMax=8G systemd unit.",
    "pkg.source": "Source →",
    "pkg.weights": "Weights on HF →",
    "qs.title": "Quickstart",
    "qs.desc": "Runs out of the box on Node 22.6+ or Node 24+ with zero installs.",
    "pledge.title": "Anti-Cheat Pledge",
    "pledge.1": "Blind suites are SHA-256 locked read-only before model or feature code is written.",
    "pledge.2": "Zero registrable-domain, author, repo, or ID overlap across train, val, and blind eval.",
    "pledge.3": "Zero hardcoded site selectors or benchmark-fixture special cases.",
    "pledge.4": "Zero same-source teacher grading — losses ship in the same table as wins.",
    "ack.title": "Acknowledgements",
    "footer.bench": "Full Benchmarks",
    "footer.card": "Model Card",
  },
  zh: {
    "nav.benchmarks": "基准测试",
    "nav.simulator": "级联模拟",
    "nav.packages": "核心组件",
    "nav.quickstart": "快速上手",
    "hero.title": "把大模型当编译器，<br/>而不是运行时。",
    "hero.subtitle":
      "用一句话规则和 40 条样本，自动编译出不到 10 KB、零依赖的纯 TypeScript 微模型；只有真正拿不准的开放语义题，才交给校准后的本地 4B 模型和带预算熔断的云端兜底。",
    "hero.ctaGithub": "前往 GitHub",
    "hero.ctaHf": "下载 SiftJev-4B",
    "hero.proof":
      "Apache-2.0 · 零 npm 依赖 · 11/11 模块独立验收 PASS · 74/74 全新 OOS 测试通过 · 全程总成本约 $3.88",
    "hero.diagramCap":
      "强模型只离线跑一次用来写特征和造边界反例；线上运行时，只有校准后仍不确定的灰区样本才会离开本机。",
    copy: "复制",
    copied: "已复制",
    "bench.title": "锁死盲测基准",
    "bench.desc":
      "全部盲测集在特征工程和训练开始前 SHA-256 只读锁死，域名、作者与 ID 零重叠，短板与胜绩同表公开。",
    "honest.label": "如实披露的短板：",
    "honest.siftdom":
      "WCXB 英文正文 F1 为 0.8961（低于 Defuddle 0.9252 和 webxtract 0.0.7 的 0.9202）；WCXB 标题 F1 为 0.9425（低于 webxtract 0.9565）；Defuddle 自家单测集为 0.8571（较早期原型 -4.79 pp）。",
    "honest.siftjev":
      "当前版本纯文本（不含视觉投影头）；100 条 V1 真实时序子集上 Q4_K_M 为 74.0%（Gemini 81.0%），Q8_0 以 81.0% 追平；纯文本预测社媒爆款热度对所有模型都在 30% 左右封顶。",
    "honest.compile":
      "三分类未见仓库 GitHub Issue 分流（每类仅 15 条种子）为 49.17%，略低于关键词正则 50.83%（-1.66 pp）——Split Conformal 如实 100% 触发拒识并转交二层，绝不瞎蒙。",
    "sim.title": "交互式级联模拟器",
    "sim.desc":
      "直接基于真实盲测验收的 Split Conformal 工作点，拖动月调用量直观对比商用决策 API 账单。",
    "sim.suiteLabel": "评测套件",
    "sim.suiteB": "未见通用 + 安全",
    "sim.suiteA": "跨业务域分诊",
    "sim.suiteC": "真实中文社媒",
    "sim.modeLabel": "路由模式",
    "sim.modeLocal": "纯本地（$0）",
    "sim.modeConformal": "Mondrian Conformal",
    "sim.volumeLabel": "每月决策调用量",
    "sim.splitLabel": "流量分配（已验收工作点）",
    "sim.accLabel": "盲测准确率",
    "sim.costLabel": "siftkit 月成本",
    "pkg.title": "四个极简核心包",
    "pkg.desc": "零运行时臃肿。既可只引一个 6 KB 分类器，也可起完整的本地校准网关。",
    "pkg.compile":
      "传入一句话规则和 30–50 条种子样本，在 node:vm 安全沙箱里自动生成纯 TS 特征和边界反例，拟合 Split Conformal 拒识阈值，输出 6–74 µs 运行的零依赖分类器。",
    "pkg.siftdom":
      "中英双语网页正文、Markdown、标题、发布日期与正文页判别提取器。两阶段堆叠 GBDT + 一维维特比平滑在 WebMainBench 零样本拿 0.9011 第一，非文章陷阱拦截率 92.2%。",
    "pkg.router":
      "三级级联 SDK，内置 noul / choice / score 构造器、LAC 与 Mondrian Split Conformal 门控、Qwen3Guard 安全接入及 UTC+8 日预算熔断。不配密钥即可 100% 离线运行。",
    "pkg.serve":
      "双模型本地 HTTP 网关（/v1/decisions、/v1/moderation），封装 SiftJev-4B（单次 prefill 零输出 token）与 Qwen3Guard-Gen-0.6B，支持 Vulkan / Metal / CUDA / CPU 与 systemd 限内存常驻。",
    "pkg.source": "查看源码 →",
    "pkg.weights": "HF 下载权重 →",
    "qs.title": "快速上手",
    "qs.desc": "Node 22.6+ / Node 24+ 开箱即跑，无需 npm install。",
    "pledge.title": "反作弊承诺",
    "pledge.1": "所有盲测集在写特征和训练代码前完成 SHA-256 只读锁定。",
    "pledge.2": "训练、验证、盲测之间域名、作者、仓库与 ID 严格零重叠。",
    "pledge.3": "严禁硬编码站点选择器或针对测试样例打补丁。",
    "pledge.4": "严禁同源教师自评自夸，短板与回退同表如实公开。",
    "ack.title": "致谢",
    "footer.bench": "完整基准报告",
    "footer.card": "模型卡",
  },
};

let lang = "en";
let benchTab = "siftdom";
let simSuite = "suiteB";
let simMode = "conformal";
let codeTab = "siftdom";

function fmtUsd(v) {
  if (v === 0) return "$0.00";
  if (v >= 1000) return "$" + v.toLocaleString("en-US", { maximumFractionDigits: 0 });
  return "$" + v.toFixed(2);
}

function renderBench() {
  const data = BENCH_DATA[benchTab];
  const panel = document.getElementById("bench-panel");
  const honest = document.getElementById("honest-copy");
  honest.textContent = I18N[lang][data.honestKey];

  panel.innerHTML = `<div class="bench-grid">${data.charts
    .map((chart) => {
      const title = lang === "zh" ? chart.titleZh : chart.titleEn;
      const rows = chart.rows
        .map((r) => {
          const pct = Math.max(3, Math.min(100, (r.value / chart.max) * 100));
          const c = r.cls ? ` ${r.cls}` : "";
          return `<div class="bar-row">
            <span class="bar-label${c}">${r.label}</span>
            <div class="bar-track"><div class="bar-fill${c}" style="width:${pct}%"></div></div>
            <span class="bar-val${c}">${r.fmt}</span>
          </div>`;
        })
        .join("");
      return `<div class="bench-metric"><h3>${title}<span>${chart.unit}</span></h3>${rows}</div>`;
    })
    .join("")}</div>`;
}

function renderSim() {
  const volIdx = Number(document.getElementById("volume-range").value);
  const m = VOLUMES[volIdx];
  const d = SIM_DATA[simSuite][simMode];
  document.getElementById("volume-out").textContent = VOLUME_LABELS[volIdx];
  document.getElementById("meter-local").style.width = `${d.share}%`;
  document.getElementById("meter-cloud").style.width = `${100 - d.share}%`;
  document.getElementById("sim-split-text").textContent =
    lang === "zh"
      ? `${d.share}% 本地 · ${100 - d.share}% 云端`
      : `${d.share}% local · ${100 - d.share}% cloud`;
  document.getElementById("sim-acc").textContent = d.acc;
  document.getElementById("sim-cost").textContent = fmtUsd(d.costPerM * m);
  document.getElementById("sim-gemini").textContent = fmtUsd(d.geminiPerM * m);
  document.getElementById("sim-jev").textContent = fmtUsd(d.jevPerM * m);
  document.getElementById("sim-note").textContent = lang === "zh" ? d.noteZh : d.noteEn;
}

function renderCode() {
  const item = CODE_SNIPPETS[codeTab];
  document.getElementById("code-filename").textContent = item.file;
  document.getElementById("code-content").textContent = item.code;
}

function applyLang() {
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  document.getElementById("lang-toggle").textContent = lang === "zh" ? "EN" : "中文";
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (I18N[lang][key]) el.textContent = I18N[lang][key];
  });
  document.querySelectorAll("[data-i18n-html]").forEach((el) => {
    const key = el.getAttribute("data-i18n-html");
    if (I18N[lang][key]) el.innerHTML = I18N[lang][key];
  });
  renderBench();
  renderSim();
}

document.getElementById("lang-toggle").addEventListener("click", () => {
  lang = lang === "en" ? "zh" : "en";
  applyLang();
});

document.querySelectorAll("[data-bench-tab]").forEach((btn) => {
  btn.addEventListener("click", () => {
    benchTab = btn.getAttribute("data-bench-tab");
    document.querySelectorAll("[data-bench-tab]").forEach((b) => {
      const on = b === btn;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", String(on));
    });
    renderBench();
  });
});

document.querySelectorAll("[data-sim-suite]").forEach((btn) => {
  btn.addEventListener("click", () => {
    simSuite = btn.getAttribute("data-sim-suite");
    document.querySelectorAll("[data-sim-suite]").forEach((b) => b.classList.toggle("active", b === btn));
    renderSim();
  });
});

document.querySelectorAll("[data-sim-mode]").forEach((btn) => {
  btn.addEventListener("click", () => {
    simMode = btn.getAttribute("data-sim-mode");
    document.querySelectorAll("[data-sim-mode]").forEach((b) => b.classList.toggle("active", b === btn));
    renderSim();
  });
});

document.getElementById("volume-range").addEventListener("input", renderSim);

document.querySelectorAll("[data-code-tab]").forEach((btn) => {
  btn.addEventListener("click", () => {
    codeTab = btn.getAttribute("data-code-tab");
    document.querySelectorAll("[data-code-tab]").forEach((b) => {
      const on = b === btn;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", String(on));
    });
    renderCode();
  });
});

document.querySelectorAll("[data-copy-target]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const el = document.getElementById(btn.getAttribute("data-copy-target"));
    const span = btn.querySelector("span");
    try {
      await navigator.clipboard.writeText(el.textContent);
      btn.classList.add("copied");
      span.textContent = I18N[lang].copied;
      setTimeout(() => {
        btn.classList.remove("copied");
        span.textContent = I18N[lang].copy;
      }, 1500);
    } catch {
      span.textContent = "Error";
    }
  });
});

applyLang();
renderCode();
