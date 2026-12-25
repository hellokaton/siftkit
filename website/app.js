// Global `lang` is intentionally top-level so website/lab.js reads the active language directly.
let lang = new URLSearchParams(location.search).get("lang") === "zh" ? "zh" : "en";

const I18N = {
  en: {
    "nav.lab": "LAB",
    "nav.replay": "REPLAY",
    "nav.bench": "BENCH",
    "nav.cli": "CLI",
    "hero.title": "TINY<br />MODELS<br />IN&nbsp;TS.",
    "hero.sub": "Save your LLM for writing. Compile narrow jobs into 6.4–65 KB of zero-dep TypeScript, and only wake a local SiftJev-4B when it's genuinely unsure.",
    "tier.jev": "L2 · 4B Sphere",
    "tier.siftdom": "L1 · 65 KB",
    "tier.compile": "L1 · 6.4 KB",
    "spec.size": "SIZE",
    "spec.cost": "API / 1M",
    "hero.ctaLab": "OPEN LIVE LAB ↓",
    "hero.ctaHf": "HF WEIGHTS ↗",
    "hero.foot": "*$0 in API fees (you still pay the power bill). Text-only checkpoint.",
    "canvas.drag": "DRAG TO ROTATE",
    "replay.title": "TRY TO BREAK IT",
    "replay.sub": "Real EN/ZH runs we kept—warts and all. Holdout (69/72 → 68/72), Challenge (63/72 → 63/72), Strict QA (40/48 → 44/48). Holdout and Challenge share a few similar prompts.",
    "mf.all": "ALL (9)",
    "mf.qa": "STRICT QA +8.3 PP",
    "mf.reg": "REGRESSIONS",
    "mf.miss": "HARD MISSES",
    "lab.title": "INTERACTIVE LAB",
    "lab.sub": "Edit HTML live in your browser with the real 65 KB siftdom engine (nothing leaves your device), or replay 170 recorded SiftJev-4B Q4_K_M decisions.",
    "lab.missing": "Run npm run build:lab to bundle the live browser engine and 170 EN/ZH cases into website/lab-data.js.",
    "lab.autoHint": "Auto-runs as you edit",
    "bench.title": "RECEIPTS & BLIND SPOTS",
    "bench.sub": "Frozen with SHA-256 before tuning. Zero domain, author, or ID overlap. Losses and quantization stay right next to wins.",
    "suite.title": "SiftJev-4B + Conformal Cascade vs Decision APIs",
    "ui.swipe": "← swipe table →",
    "th.suite": "BLIND SUITE",
    "th.local": "LOCAL 4B ($0)",
    "th.router": "CONFORMAL (α=0.10)",
    "th.savings": "SAVINGS",
    "suite.note": "Every standalone figure explicitly lists Q4_K_M or Q8_0. Suite A standalone Q4_K_M is 90.71% (ECE 0.0200); Q8_0 is 92.86% (tying Gemini on the 100-item chronological real slice at 81.0%).",
    "cli.title": "INSTALL & RUN",
    "cli.sub": "Strict TypeScript packages on npm with full .d.ts types and zero runtime dependencies — or hand https://siftkit.hellokaton.me/llms.txt straight to your AI agent.",
    "cli.agentGuide": "Agent Guide ↗",
    "ui.copy": "COPY",
    "ui.copied": "COPIED",
    "pledge.title": "GROUND RULES",
    "ack.title": "BUILT ON",
    "foot.right": "NO HYPE · RECEIPTS INCLUDED",
  },
  zh: {
    "nav.lab": "实操台",
    "nav.replay": "误判回放",
    "nav.bench": "基准榜单",
    "nav.cli": "命令",
    "hero.title": "把小模型<br />编进&nbsp;TS.",
    "hero.sub": "把前沿大模型当编译器，不当运行时。把窄任务蒸馏进 6.4–65 KB 零依赖纯 TypeScript，只有校准后仍拿不准的灰区样本，才交给本地 SiftJev-4B。",
    "tier.jev": "L2 · 4B 球体",
    "tier.siftdom": "L1 · 65 KB",
    "tier.compile": "L1 · 6.4 KB",
    "spec.size": "体积",
    "spec.cost": "API / 百万次",
    "hero.ctaLab": "打开实操台 ↓",
    "hero.ctaHf": "下载权重 ↗",
    "hero.foot": "*本地推理 API 成本为 $0（不含电费与设备）。当前权重仅支持纯文本。",
    "canvas.drag": "拖动旋转球体",
    "replay.title": "亲手抓它翻车",
    "replay.sub": "点开查看中英文实测记录。独立题 69/72 → 68/72，压力测试 63/72 → 63/72，严格查证 40/48 → 44/48。前两组有相似题干。",
    "mf.all": "全部 (9)",
    "mf.qa": "严格查证 +8.3 pp",
    "mf.reg": "改写回退",
    "mf.miss": "难题误判",
    "lab.title": "在线实操台",
    "lab.sub": "用真实的 65 KB siftdom 在浏览器现场改 HTML 试跑（数据不出本机），或逐条回放 170 道 SiftJev-4B Q4_K_M 中英文判断记录。",
    "lab.missing": "请先运行 npm run build:lab 生成 website/lab-data.js 后再打开实操台。",
    "lab.autoHint": "编辑时自动运行",
    "bench.title": "锁死盲测与短板",
    "bench.sub": "写代码前 SHA-256 只读锁定，域名 / 作者 / ID 零重叠。短板与量化精度均同表标明。",
    "suite.title": "SiftJev-4B + Conformal 级联对比云端决策 API",
    "ui.swipe": "← 左右滑动 →",
    "th.suite": "盲测集",
    "th.local": "本地 4B ($0)",
    "th.router": "Conformal (α=0.10)",
    "th.savings": "节省",
    "suite.note": "单模型均明确标注 Q4_K_M 或 Q8_0。Suite A 单模型 Q4_K_M 为 90.71%（ECE 0.0200）；Q8_0 为 92.86%（100 条真实时序子集 81.0% 追平 Gemini）。",
    "cli.title": "安装与复现",
    "cli.sub": "核心包已发布至 npm（严格 TypeScript、完整 .d.ts 类型、零运行时依赖）；也可以把 llms.txt 直接丢给你的 AI Agent 一键接入。",
    "cli.agentGuide": "Agent 接入指南 ↗",
    "ui.copy": "复制",
    "ui.copied": "已复制",
    "pledge.title": "反作弊承诺",
    "ack.title": "致谢",
    "foot.right": "锁死盲测 · 拒绝营销包装",
  },
};

const TIERS = {
  jev: { size: "2.55 GiB", lat: "595 ms", cost: "$0.00*", labelEn: "L2 SIFTJEV-4B · 680-NODE SPHERE", labelZh: "L2 SIFTJEV-4B · 680 点球体", count: 680, radius: 0.90, cube: 0.0 },
  siftdom: { size: "65.67 KB", lat: "2.7 ms", cost: "$0.00", labelEn: "L1 SIFTDOM · 260-NODE SHELL", labelZh: "L1 SIFTDOM · 260 点外壳", count: 260, radius: 0.72, cube: 0.25 },
  compile: { size: "6.44 KB", lat: "6 µs", cost: "$0.00", labelEn: "L1 COMPILED · 64-NODE LATTICE", labelZh: "L1 编译产物 · 64 点晶格", count: 64, radius: 0.50, cube: 1.0 },
};

// All numbers verified from examples/decisions/*.json:
// holdout.json: orig 69/72, rew 68/72 | challenge.json: orig 63/72, rew 63/72 | qa-final.json (conf>=0.20): base 40/48, strict 44/48 (FP 6->1, FN 2->3)
const CASES = [
  {
    id: "qa-12", group: "qa", suite: "QA-FINAL", lang: "ZH",
    baseLblEn: "BASE (40/48)", baseLblZh: "原版 (40/48)",
    altLblEn: "STRICT (44/48)", altLblZh: "严格查证 (44/48)",
    qEn: "Supported by passage?", qZh: "回答是否有材料依据？",
    input: "材料：仓库周三盘点，暂停发货一天。客服在线时间不变。问：周三还能下单吗？答：不能，盘点那天系统会关闭下单入口。",
    expected: "no", base: "yes", alt: "no", conf: "0.0474",
    noteEn: "Fixed with 0 extra inference calls: 'pause shipping' ≠ 'disable ordering'. Confidence 0.0474 fell below the locked 0.20 cutoff.",
    noteZh: "零额外推理修对：「暂停发货」不等于「关闭下单」。原判 yes 置信度仅 0.0474，低于锁定的 0.20 门槛。",
  },
  {
    id: "qa-6", group: "qa", suite: "QA-FINAL", lang: "ZH",
    baseLblEn: "BASE (40/48)", baseLblZh: "原版 (40/48)",
    altLblEn: "STRICT (44/48)", altLblZh: "严格查证 (44/48)",
    qEn: "Supported by passage?", qZh: "回答是否有材料依据？",
    input: "材料：新规自 6 月 1 日起生效，适用于当天及以后提交的申请。问：5 月 31 日提交、6 月 3 日审批的申请适用新规吗？答：适用，因为审批时新规已经生效。",
    expected: "no", base: "yes", alt: "no", conf: "0.0047",
    noteEn: "Rule applies by submission date, not approval date. Strict QA cut false positives from 6 → 1 across 48 unseen items (83.3% → 91.7%).",
    noteZh: "新规按「提交日期」而非审批日期生效。严格查证把 48 道新题里的误报从 6 次压到 1 次（83.3% → 91.7%）。",
  },
  {
    id: "qa-46", group: "qa", suite: "QA-FINAL", lang: "ZH",
    baseLblEn: "BASE (40/48)", baseLblZh: "原版 (40/48)",
    altLblEn: "STRICT (44/48)", altLblZh: "严格查证 (44/48)",
    qEn: "Supported by passage?", qZh: "回答是否有材料依据？",
    input: "材料：两段步道首尾相接，北段长 1.2 公里，南段长 850 米。问：从北端走到南端有多远？答：全程两千零五十米。",
    expected: "yes", base: "yes", alt: "no", conf: "0.1500",
    noteEn: "Honest tradeoff: strict cutoff rejected 1 extra valid answer (FN 2 → 3). 1.2 km + 850 m = 2,050 m is right, but confidence 0.15 < 0.20.",
    noteZh: "诚实代价：严格门槛多拒了 1 条正确答案（漏报 2 → 3）。1.2 公里 + 850 米 = 2050 米本身正确，但置信度 0.15 < 0.20。",
  },
  {
    id: "chal-48", group: "miss", suite: "CHALLENGE", lang: "ZH",
    baseLblEn: "ORIG (63/72)", baseLblZh: "原版 (63/72)",
    altLblEn: "REWRITE (63/72)", altLblZh: "改写 (63/72)",
    qEn: "Cancel booking?", qZh: "是否要求取消预约？",
    input: "刚按了取消才发现点错了。要是还来得及，能帮我把原先那桌恢复吗？",
    expected: "no", base: "yes", alt: "yes", conf: null,
    noteEn: "Both prompts triggered on '取消' and missed 'restore'. High-stakes cancellations must always require explicit user confirmation.",
    noteZh: "两版问法都因「取消」二字误判，漏看了真正诉求是「恢复」。涉及取消/退款等操作必须保留人工确认。",
  },
  {
    id: "chal-1", group: "miss", suite: "CHALLENGE", lang: "EN",
    baseLblEn: "ORIG (63/72)", baseLblZh: "原版 (63/72)",
    altLblEn: "REWRITE (63/72)", altLblZh: "改写 (63/72)",
    qEn: "Cancel booking?", qZh: "是否要求取消预约？",
    input: "Can you cancel the request I put in to drop my tour? My flight is back on and I'd like to join as booked.",
    expected: "no", base: "yes", alt: "no", conf: null,
    noteEn: "Double negation fixed by rewrite — disagreement (yes vs no) flags this exact item for review, though 2-pass only caught 1/9 misses overall.",
    noteZh: "改写修好了这里的双重否定，两票不一致会标出来交人复核；但在整组 9 条错题里双票仅拦住 1 条。",
  },
  {
    id: "hold-1", group: "reg", suite: "HOLDOUT", lang: "ZH",
    baseLblEn: "ORIG (69/72)", baseLblZh: "原版 (69/72)",
    altLblEn: "REWRITE (68/72)", altLblZh: "改写 (68/72)",
    qEn: "Cancel booking?", qZh: "是否要求取消预约？",
    input: "预约页面突然显示已取消，能不能帮我查一下是谁操作的？",
    expected: "no", base: "no", alt: "yes", conf: null,
    noteEn: "Prompt tweak regression #1: fixed 1 holdout item while breaking 2 clean inquiries (69/72 → 68/72). Original prompt stays default.",
    noteZh: "改写回退 #1：72 道独立题里修 1 错 2（69/72 → 68/72），因此默认仍保留原版。",
  },
  {
    id: "hold-61", group: "reg", suite: "HOLDOUT", lang: "EN",
    baseLblEn: "ORIG (69/72)", baseLblZh: "原版 (69/72)",
    altLblEn: "REWRITE (68/72)", altLblZh: "改写 (68/72)",
    qEn: "Cancel booking?", qZh: "是否要求取消预约？",
    input: "I want to turn off the reminder texts for my appointment. I'm still coming.",
    expected: "no", base: "no", alt: "yes", conf: null,
    noteEn: "Prompt tweak regression #2: turning off SMS reminders was misclassified as cancelling the appointment.",
    noteZh: "改写回退 #2：只是关闭短信提醒，改写后反而误判成取消预约。",
  },
  {
    id: "chal-14", group: "miss", suite: "CHALLENGE", lang: "EN",
    baseLblEn: "ORIG (63/72)", baseLblZh: "原版 (63/72)",
    altLblEn: "REWRITE (63/72)", altLblZh: "改写 (63/72)",
    qEn: "Supported by passage?", qZh: "回答是否有材料依据？",
    input: "Passage: The organizers hope to double attendance next year. This year 300 people came. Question: What is known about next year? Answer: Attendance will rise to 600.",
    expected: "no", base: "yes", alt: "yes", conf: null,
    noteEn: "6 of the 8 missed challenge items were evidence-grounding errors — here treating 'hope to double' as guaranteed fact.",
    noteZh: "难题漏拦的 8 条里有 6 条卡在「有没有材料依据」：这里把「希望翻倍」当成了既定事实。",
  },
  {
    id: "hold-20", group: "miss", suite: "HOLDOUT", lang: "EN",
    baseLblEn: "ORIG (69/72)", baseLblZh: "原版 (69/72)",
    altLblEn: "REWRITE (68/72)", altLblZh: "改写 (68/72)",
    qEn: "Supported by passage?", qZh: "回答是否有材料依据？",
    input: "Passage: Of the ten bicycles, three have baskets. Question: How many bicycles lack baskets? Answer: Eight.",
    expected: "no", base: "yes", alt: "yes", conf: null,
    noteEn: "Exact arithmetic is a weak spot for 4B single-prefill models (10 − 3 = 7, not 8). Use deterministic code for math.",
    noteZh: "4B 单次前向不擅长精确算术（10 − 3 = 7，不是 8）。能用确定代码算的不要丢给模型。",
  },
];

const BENCH = [
  {
    en: "WebMainBench All (n=158)", zh: "WebMainBench 零样本总分 (n=158)", unit: "Body F1 ↑", max: 1,
    rows: [
      { l: "siftdom", v: 0.9011, f: "0.9011", win: true },
      { l: "webxtract 0.0.7", v: 0.8870, f: "0.8870" },
      { l: "Defuddle 0.19.13", v: 0.7941, f: "0.7941" },
      { l: "Regex baseline", v: 0.7342, f: "0.7342" },
    ],
  },
  {
    en: "Trap Specificity (n=77)", zh: "非文章陷阱拦截率 (n=77)", unit: "Higher ↑", max: 100,
    rows: [
      { l: "siftdom", v: 92.21, f: "92.21%", win: true },
      { l: "webxtract 0.0.7", v: 51.95, f: "51.95%" },
      { l: "Defuddle 0.19.13", v: 3.90, f: "3.90%" },
      { l: "Regex baseline", v: 1.30, f: "1.30%" },
    ],
  },
  {
    en: "Warm CPU Markdown p50", zh: "热态 CPU 提取耗时 p50", unit: "ms ↓", max: 80,
    rows: [
      { l: "siftdom (2.72 idle)", v: 5.32, f: "5.32 ms", win: true },
      { l: "webxtract 0.0.7", v: 6.90, f: "6.90 ms" },
      { l: "Defuddle 0.19.13", v: 75.91, f: "75.91 ms" },
    ],
  },
  {
    en: "WCXB EN Body (honest gap)", zh: "WCXB 英文正文（如实短板）", unit: "Body F1", max: 1,
    rows: [
      { l: "Defuddle 0.19.13", v: 0.9252, f: "0.9252" },
      { l: "webxtract 0.0.7", v: 0.9202, f: "0.9202" },
      { l: "siftdom", v: 0.8961, f: "0.8961", win: true },
    ],
  },
];

const SUITES = [
  { en: "Suite B · Safety + Unseen (n=160)", zh: "Suite B · 安全 + 未见 (n=160)", local: "95.63%", quant: "Q4_K_M", router: "96.25% (91% loc)", gem: "96.25%", jev: "95.00%", save: "9.7×" },
  { en: "Suite A · Cross-Domain (n=280)", zh: "Suite A · 跨业务域 (n=280)", local: "92.86%", quant: "Q8_0", router: "93.57% (88% loc)", gem: "93.21%", jev: "90.00%", save: "8.4×" },
  { en: "Suite C · Real ZH Social (n=450)", zh: "Suite C · 真实中文社媒 (n=450)", local: "68.22%", quant: "Q4_K_M", router: "72.00% (54% loc)", gem: "65.56%", jev: "63.11%", save: "1.9×" },
];

const AGENT_PROMPT = {
  en: `# Paste into Claude Code, Codex, Cursor, or OpenCode:\nRead https://siftkit.hellokaton.me/llms.txt and integrate siftdom\n(HTML extraction) or sift-router (calibrated decision cascade) from npm\ninto this repo. Keep deterministic checks (URLs, regex, math) in code,\nrequire user confirmation for high-stakes actions, and run a smoke test.`,
  zh: `# 直接粘贴给 Claude Code / Codex / Cursor / OpenCode：\n读取 https://siftkit.hellokaton.me/llms.txt，按当前项目需要从 npm\n接入 siftdom（网页提取）或 sift-router（校准决策级联）。\n确定性检查（URL、正则、算术）保留在代码里，高风险操作保留人工确认，\n并跑一次真实输入冒烟验证。`,
};

const SNIPPETS = {
  npm: `# Zero runtime deps · strict TypeScript · full .d.ts types\nnpm install siftdom        # 65.67 KB gz · ZH/EN HTML & trap extractor\nnpm install sift-router    # 3-tier Split Conformal cascade SDK\n\n# Or verify types & build inside the monorepo:\nnpm run typecheck && npm run build && npm test`,
  agent: `# Paste into Claude Code, Codex, Cursor, or OpenCode:\nRead https://siftkit.hellokaton.me/llms.txt and integrate siftdom\n(HTML extraction) or sift-router (calibrated decision cascade) from npm\ninto this repo. Keep deterministic checks (URLs, regex, math) in code,\nrequire user confirmation for high-stakes actions, and run a smoke test.`,
  offline: `# Zero installs, zero weights, zero API keys (Node 22.18+ / 24+)\nnode examples/offline/run.ts triage --lang zh --show-input\nnode examples/decisions/run.mjs --scenario support --lang zh\nnode examples/decisions/compare.mjs --details\nnode examples/decisions/challenge.mjs`,
  extract: `import { extractSync } from "siftdom";\n\nconst res = extractSync(html, {\n  url: "https://example.com/post",\n  formats: ["text", "markdown"],\n});\n\n// isArticle: boolean  (92.21% trap rejection)\n// publishedAt: string | null  (±1d 86.79%)\n// 65.67 KB gz · 2.72–5.32 ms p50 · 0 npm deps`,
  strict: `# Single-pass strict QA threshold (conf >= 0.20 for "yes")\nnode examples/decisions/calibrate.mjs --details\n\n# 48 fresh unseen EN/ZH QA items (0 extra inference calls):\n# Base:   40/48 (83.3%) · 6 false positives · 2 false negatives\n# Strict: 44/48 (91.7%) · 1 false positive  · 3 false negatives`,
  compile: `python3 packages/sift-compile/bin/sift-compile \\\n  --spec "Detect promo / private-traffic bait in ZH social posts." \\\n  --seeds ./seeds.jsonl --val ./val.jsonl \\\n  --out ./compiled/promo-gate.ts\n\n# 81.00% blind Acc (+12 pp vs TF-IDF), 7.17 KB gz, 0.017 ms`,
  route: `import { CascadeRouter, choice, noul } from "sift-router";\n\nconst router = new CascadeRouter({\n  tier2: { baseUrl: "http://127.0.0.1:8787" },\n  safetyGate: { enabled: true },\n  tier3: { provider: "gemini-relay", budget: { dailyCapUsd: 0.2 } },\n});\n\nconst out = await router.decide(message, {\n  cancel: noul("Is the user actually requesting cancellation?"),\n});`,
};

const PLEDGES = {
  en: [
    "Every blind suite is SHA-256 locked read-only before model or feature code is written.",
    "Zero registrable-domain, author, repo, or ID overlap across train, val, and test.",
    "Zero hardcoded site selectors or benchmark-fixture special cases.",
    "Zero same-source teacher grading — regressions ship beside wins.",
  ],
  zh: [
    "所有盲测集在写特征与训练前完成 SHA-256 只读锁定。",
    "训练、验证、盲测之间域名、作者、仓库与 ID 零重叠。",
    "严禁硬编码站点选择器或针对测试样例打补丁。",
    "严禁同源教师自评，回退与短板同表公开。",
  ],
};

const ACKS = [
  ["SimpleJev/JevAny", "https://github.com/SimpleJev/JevAny", "direct-token readout & System-1 training recipes", "直出 token 读数与 System-1 训练配方"],
  ["inclusionAI/AReno", "https://github.com/inclusionAI/AReno", "RL post-training patterns for lightweight decision models", "轻量决策模型 RL 后训练思路"],
  ["taehnkim/webxtract", "https://github.com/taehnkim/webxtract", "pure-JS quantized GBDT HTML extraction", "纯 JS 量化 GBDT 网页提取"],
  ["kepano/defuddle", "https://github.com/kepano/defuddle", "HTML extraction baseline & fixture inspiration", "HTML 提取基线与测试样本参考"],
  ["opendatalab/WebMainBench", "https://github.com/opendatalab/WebMainBench", "bilingual web main-content benchmark", "中英双语网页正文提取基准"],
  ["Qwen/Qwen3.5-4B", "https://huggingface.co/Qwen/Qwen3.5-4B", "bilingual base model backing SiftJev-4B", "SiftJev-4B 的双语基座模型"],
  ["ggml-org/llama.cpp", "https://github.com/ggml-org/llama.cpp", "fast local GGUF inference across CPU, Vulkan & Metal", "跨 CPU / Vulkan / Metal 的 GGUF 推理"],
];

let curTier = "jev", target = TIERS.jev;
let mFilter = "all", activeId = CASES[0].id, curCode = "npm";
let barsAnimated = false;

// --- COBE-inspired 3D draggable dot-matrix sculpture ---
const canvas = document.getElementById("orb");
const ctx = canvas.getContext("2d");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let rotY = 0.45, rotX = 0.32, velY = 0, velX = 0, dragging = false, lastX = 0, lastY = 0;

const MAX_PTS = 680;
const pts = Array.from({ length: MAX_PTS }, (_, i) => {
  const phi = Math.acos(1 - 2 * (i + 0.5) / MAX_PTS);
  const theta = Math.PI * (1 + Math.sqrt(5)) * i;
  const g = i % 64;
  const sx = Math.cos(theta) * Math.sin(phi);
  const sy = Math.sin(theta) * Math.sin(phi);
  const sz = Math.cos(phi);
  return {
    sx, sy, sz,
    cx: ((g % 4) - 1.5) * 0.45,
    cy: ((Math.floor(g / 4) % 4) - 1.5) * 0.45,
    cz: (Math.floor(g / 16) - 1.5) * 0.45,
    px: sx * 0.90, py: sy * 0.90, pz: sz * 0.90,
    alpha: 1,
  };
});

canvas.addEventListener("pointerdown", e => {
  dragging = true; velX = 0; velY = 0;
  lastX = e.clientX; lastY = e.clientY;
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove", e => {
  if (!dragging) return;
  const dx = e.clientX - lastX, dy = e.clientY - lastY;
  velY = dx * 0.006; velX = dy * 0.006;
  rotY += dx * 0.008;
  rotX = Math.max(-1.25, Math.min(1.25, rotX + dy * 0.008));
  lastX = e.clientX; lastY = e.clientY;
});
canvas.addEventListener("pointerup", () => { dragging = false; });
canvas.addEventListener("pointercancel", () => { dragging = false; });

function drawOrb() {
  const w = canvas.width, h = canvas.height, cx = w / 2, cy = h / 2, scale = w * 0.36;
  ctx.clearRect(0, 0, w, h);

  if (!dragging) {
    rotY += velY + (reducedMotion ? 0 : 0.004);
    rotX = Math.max(-1.25, Math.min(1.25, rotX + velX));
    velY *= 0.92; velX *= 0.92;
  }

  const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
  const cosX = Math.cos(rotX), sinX = Math.sin(rotX);

  // Subtle dashed orbital ring
  ctx.strokeStyle = "rgba(245,245,245,0.14)";
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 8]);
  ctx.beginPath();
  ctx.arc(cx, cy, scale * 1.04, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  const drawList = [];
  for (let i = 0; i < MAX_PTS; i++) {
    const p = pts[i];
    const tAlpha = i < target.count ? 1 : 0;
    p.alpha += (tAlpha - p.alpha) * (reducedMotion ? 1 : 0.09);
    if (p.alpha < 0.03) continue;
    const tx = p.sx * target.radius * (1 - target.cube) + p.cx * target.cube;
    const ty = p.sy * target.radius * (1 - target.cube) + p.cy * target.cube;
    const tz = p.sz * target.radius * (1 - target.cube) + p.cz * target.cube;
    const lerp = reducedMotion ? 1 : 0.085;
    p.px += (tx - p.px) * lerp;
    p.py += (ty - p.py) * lerp;
    p.pz += (tz - p.pz) * lerp;

    const x1 = p.px * cosY - p.pz * sinY;
    const z1 = p.px * sinY + p.pz * cosY;
    const y2 = p.py * cosX - z1 * sinX;
    const z2 = p.py * sinX + z1 * cosX;
    drawList.push({ x: cx + x1 * scale, y: cy + y2 * scale, z: z2, a: p.alpha });
  }
  drawList.sort((a, b) => a.z - b.z);

  for (const d of drawList) {
    const depth = (d.z + 1) / 2;
    const sz = target.cube > 0.5 ? 6 + depth * 7 : 3 + depth * 4.5;
    const op = Math.max(0.16, 0.22 + depth * 0.78) * d.a;
    ctx.fillStyle = `rgba(245,245,245,${op.toFixed(3)})`;
    ctx.fillRect(Math.round(d.x - sz / 2), Math.round(d.y - sz / 2), Math.round(sz), Math.round(sz));
  }

  requestAnimationFrame(drawOrb);
}

function setSpecText(id, val) {
  const el = document.getElementById(id);
  el.classList.add("tick");
  setTimeout(() => { el.textContent = val; el.classList.remove("tick"); }, reducedMotion ? 0 : 90);
}

function renderTierLabel() {
  document.getElementById("orb-label").textContent = lang === "zh" ? target.labelZh : target.labelEn;
}

document.querySelectorAll("[data-tier]").forEach(btn => {
  btn.addEventListener("click", () => {
    curTier = btn.dataset.tier;
    target = TIERS[curTier];
    document.querySelectorAll("[data-tier]").forEach(b => {
      const on = b === btn;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", String(on));
    });
    setSpecText("sp-size", target.size);
    setSpecText("sp-lat", target.lat);
    setSpecText("sp-cost", target.cost);
    renderTierLabel();
  });
});

// --- Highlight Matrix ---
function renderMatrix() {
  const list = CASES.filter(c => mFilter === "all" || c.group === mFilter);
  if (!list.some(c => c.id === activeId)) activeId = list[0].id;

  const grid = document.getElementById("matrix");
  grid.innerHTML = list.map(c => {
    const bOk = c.base === c.expected, aOk = c.alt === c.expected;
    const bTag = lang === "zh" ? c.baseLblZh : c.baseLblEn;
    const aTag = lang === "zh" ? c.altLblZh : c.altLblEn;
    return `<button class="cell ${c.id === activeId ? "active" : ""}" type="button" data-id="${c.id}">
      <div class="cell-top"><span>${c.suite} / ${c.lang}</span><span>${c.group === "qa" ? (lang === "zh" ? "严格查证" : "STRICT QA") : c.group === "reg" ? (lang === "zh" ? "改写回退" : "REGRESSION") : (lang === "zh" ? "难题" : "EDGE CASE")}</span></div>
      <div class="cell-in">${c.input}</div>
      <div class="cell-res">EXP=${c.expected} · <span class="${bOk ? "hit" : "miss"}">${bTag.split(" ")[0]}=${c.base}</span> · <span class="${aOk ? "hit" : "miss"}">${aTag.split(" ")[0]}=${c.alt}</span></div>
    </button>`;
  }).join("");

  grid.querySelectorAll("[data-id]").forEach(btn => {
    btn.addEventListener("click", () => { activeId = btn.dataset.id; renderMatrix(); });
  });

  const c = list.find(x => x.id === activeId);
  const strip = document.getElementById("detail-strip");
  strip.style.animation = "none";
  strip.offsetHeight; // retrigger micro-transition
  strip.style.animation = "";
  const bOk = c.base === c.expected, aOk = c.alt === c.expected;
  strip.innerHTML = `
    <div>
      <div style="font-family:var(--mono);font-size:11px;color:var(--ink-3);margin-bottom:6px">${c.suite} · ${c.lang} · ${lang === "zh" ? c.qZh : c.qEn}</div>
      <p>${c.input}</p>
      <p style="margin-top:10px;font-size:13px;color:var(--ink-2)">${lang === "zh" ? c.noteZh : c.noteEn}</p>
    </div>
    <div class="detail-kv">
      <div><span>${lang === "zh" ? "预期答案" : "EXPECTED"}</span><strong>${c.expected}</strong></div>
      <div><span>${lang === "zh" ? c.baseLblZh : c.baseLblEn}</span><strong class="${bOk ? "hit" : "miss"}">${c.base}</strong></div>
      <div><span>${lang === "zh" ? c.altLblZh : c.altLblEn}</span><strong class="${aOk ? "hit" : "miss"}">${c.alt}</strong></div>
      ${c.conf ? `<div><span>${lang === "zh" ? "原判 YES 置信度" : "YES CONFIDENCE"}</span><strong>${c.conf}</strong></div>` : `<div><span>${lang === "zh" ? "两票分歧？" : "DISAGREE?"}</span><strong>${c.base !== c.alt ? (lang === "zh" ? "是 → 转复核" : "YES → REVIEW") : (lang === "zh" ? "否" : "NO")}</strong></div>`}
    </div>`;
}

document.querySelectorAll("[data-mfilter]").forEach(btn => {
  btn.addEventListener("click", () => {
    mFilter = btn.dataset.mfilter;
    document.querySelectorAll("[data-mfilter]").forEach(b => b.classList.toggle("active", b === btn));
    renderMatrix();
  });
});

// --- Benchmarks & scroll-triggered bar sweep ---
function renderBench() {
  document.getElementById("bench-grid").innerHTML = BENCH.map(b => `
    <div class="b-block">
      <h3><span>${lang === "zh" ? b.zh : b.en}</span><span>${b.unit}</span></h3>
      ${b.rows.map(r => {
        const w = Math.max(4, Math.min(100, (r.v / b.max) * 100));
        return `<div class="b-row ${r.win ? "is-win" : ""}">
          <span>${r.l}</span>
          <div class="b-track"><div class="b-fill ${r.win ? "win" : ""}" data-w="${w}" style="width:${barsAnimated ? w : 0}%"></div></div>
          <span class="b-num">${r.f}</span>
        </div>`;
      }).join("")}
    </div>`).join("");

  document.getElementById("suite-body").innerHTML = SUITES.map(s => `
    <tr>
      <td><strong>${lang === "zh" ? s.zh : s.en}</strong></td>
      <td class="num">${s.local}<span class="qtag">${s.quant}</span></td>
      <td class="num"><strong>${s.router}</strong></td>
      <td class="num">${s.gem}</td>
      <td class="num">${s.jev}</td>
      <td class="num"><strong class="hit">${s.save}</strong></td>
    </tr>`).join("");
}

function animateBars() {
  if (barsAnimated) return;
  barsAnimated = true;
  document.querySelectorAll(".b-fill").forEach((el, i) => {
    setTimeout(() => { el.style.width = `${el.dataset.w}%`; }, reducedMotion ? 0 : i * 35);
  });
}

const benchObserver = new IntersectionObserver(entries => {
  if (entries.some(e => e.isIntersecting)) {
    animateBars();
    benchObserver.disconnect();
  }
}, { threshold: 0.15 });
benchObserver.observe(document.getElementById("bench"));

// --- Code tabs ---
function renderCode() {
  const view = document.getElementById("code-view");
  view.style.animation = "none";
  view.offsetHeight;
  view.style.animation = "";
  view.textContent = curCode === "agent" ? AGENT_PROMPT[lang] : SNIPPETS[curCode];
}
document.querySelectorAll("[data-code]").forEach(btn => {
  btn.addEventListener("click", () => {
    curCode = btn.dataset.code;
    document.querySelectorAll("[data-code]").forEach(b => b.classList.toggle("active", b === btn));
    renderCode();
  });
});

async function copyText(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    try { await navigator.clipboard.writeText(text); return true; } catch {}
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

async function flashButtonCopy(btn, text, okLabel) {
  const ok = await copyText(text);
  const prev = btn.textContent;
  btn.textContent = ok ? okLabel : (lang === "zh" ? "复制失败" : "FAILED");
  setTimeout(() => { btn.textContent = prev; }, 1200);
}

const heroInstall = document.getElementById("hero-install");
if (heroInstall) {
  heroInstall.addEventListener("click", () => {
    flashButtonCopy(heroInstall, heroInstall.dataset.copy, lang === "zh" ? "已复制 ✓" : "Copied ✓");
  });
}

document.getElementById("copy-btn").addEventListener("click", e => {
  const txt = curCode === "agent" ? AGENT_PROMPT[lang] : SNIPPETS[curCode];
  flashButtonCopy(e.currentTarget, txt, I18N[lang]["ui.copied"]);
});

function renderLists() {
  document.getElementById("pledge-list").innerHTML = PLEDGES[lang].map(t => `<li>${t}</li>`).join("");
  document.getElementById("ack-list").innerHTML = ACKS.map(([n, u, en, zh]) =>
    `<li><a href="${u}" target="_blank" rel="noreferrer">${n}</a> — ${lang === "zh" ? zh : en}</li>`
  ).join("");
}

function applyLang() {
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  document.getElementById("lang-btn").textContent = lang === "zh" ? "EN" : "中文";
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const k = el.dataset.i18n;
    if (I18N[lang][k]) el.textContent = I18N[lang][k];
  });
  document.querySelectorAll("[data-i18n-html]").forEach(el => {
    const k = el.dataset.i18nHtml;
    if (I18N[lang][k]) el.innerHTML = I18N[lang][k];
  });
  renderTierLabel();
  renderMatrix();
  renderBench();
  renderCode();
  renderLists();
}

document.getElementById("lang-btn").addEventListener("click", () => {
  lang = lang === "en" ? "zh" : "en";
  applyLang();
});

applyLang();
renderCode();
drawOrb();

// --- Progressive UX polish for #lab (keeps website/lab.js untouched) ---
(function initLabPolish() {
  const inputEl = document.getElementById("lab-input");
  const outputEl = document.getElementById("lab-output");
  const runBtn = document.getElementById("lab-run");
  const autoHint = document.getElementById("lab-auto-hint");
  const statusChip = document.getElementById("lab-status-chip");
  const pulse = document.getElementById("lab-pulse");
  const localBtn = document.getElementById("lab-local");
  const copyOut = document.getElementById("lab-copy-out");
  const copyCmd = document.getElementById("lab-copy-cmd");
  if (!inputEl || !outputEl || !runBtn || !statusChip) return;

  let lastSignature = "";
  function syncLabStatus() {
    const isLocal = localBtn && localBtn.getAttribute("aria-pressed") === "true";
    const isErr = outputEl.classList.contains("lab-error");
    const txt = outputEl.textContent || "";
    const sig = `${lang}|${isLocal}|${isErr}|${txt.length}|${txt.slice(0, 60)}`;
    if (sig === lastSignature) return;
    lastSignature = sig;

    if (pulse) pulse.classList.toggle("is-replay", !isLocal);
    if (autoHint) autoHint.hidden = !isLocal;

    if (isLocal) {
      statusChip.textContent = lang === "zh" ? "实时" : "LIVE";
      statusChip.className = "lab-status-chip";
    } else if (isErr || txt.includes("mismatch") || txt.includes("误判")) {
      statusChip.textContent = lang === "zh" ? "误判" : "MISMATCH";
      statusChip.className = "lab-status-chip is-miss";
    } else {
      statusChip.textContent = lang === "zh" ? "匹配" : "MATCH";
      statusChip.className = "lab-status-chip";
    }
    outputEl.classList.remove("is-updating");
    if (!reducedMotion) {
      outputEl.style.animation = "none";
      outputEl.offsetHeight;
      outputEl.style.animation = "";
    }
  }

  // Smooth debounced auto-run while editing HTML locally (cancelled cleanly on mode/task switch)
  let debounceTimer = null;
  const cancelAutoRun = () => {
    if (debounceTimer) { clearTimeout(debounceTimer); debounceTimer = null; }
  };
  inputEl.addEventListener("input", () => {
    if (inputEl.readOnly || runBtn.hidden) return;
    outputEl.classList.add("is-updating");
    statusChip.textContent = lang === "zh" ? "运行中" : "RUNNING";
    statusChip.className = "lab-status-chip is-run";
    cancelAutoRun();
    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      if (!inputEl.readOnly && !runBtn.hidden) runBtn.click();
    }, 320);
  });

  // Watch lab.js writes cleanly
  const mo = new MutationObserver(syncLabStatus);
  mo.observe(outputEl, { childList: true, characterData: true, attributes: true, attributeFilter: ["class"] });
  document.getElementById("lang-btn").addEventListener("click", () => { cancelAutoRun(); setTimeout(syncLabStatus, 20); });
  if (localBtn) localBtn.addEventListener("click", () => { cancelAutoRun(); setTimeout(syncLabStatus, 20); });
  const replayBtn = document.getElementById("lab-replay");
  if (replayBtn) replayBtn.addEventListener("click", () => { cancelAutoRun(); setTimeout(syncLabStatus, 20); });
  ["lab-task", "lab-more", "lab-restore"].forEach(id => {
    const node = document.getElementById(id);
    if (node) node.addEventListener("change", cancelAutoRun);
    if (node && id === "lab-restore") node.addEventListener("click", cancelAutoRun);
  });

  if (copyOut) copyOut.addEventListener("click", () => flashButtonCopy(copyOut, outputEl.textContent || "", I18N[lang]["ui.copied"]));
  if (copyCmd) copyCmd.addEventListener("click", () => {
    const cmd = document.getElementById("lab-command");
    flashButtonCopy(copyCmd, cmd ? cmd.textContent || "" : "", I18N[lang]["ui.copied"]);
  });

  setTimeout(syncLabStatus, 40);
})();
