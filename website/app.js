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
    "rel.link": "Which model do I need? ↓",
    "rel.title": "ANSWER CHECKING · RESEARCH ADAPTER",
    "rel.desc": "For researchers. The 6.01 MB adapter requires the original Qwen3.5-4B snapshot (9.32 GB of weights) and our Python runner. It cannot load into the GGUF.",
    "rel.base": "All · 875/1,000",
    "rel.ship": "Answer checks · 637/760",
    "rel.best": "Business · 238/240",
    "rel.note": "500 synthetic cases per language. The adapter accepted 18 of 500 negatives and rejected 107 of 500 positives. Explore its drafts on the 520 numerical cases.",
    "rel.fixed": "Correct",
    "rel.lost": "Incorrect",
    "rel.next": "Next case →",
    "rel.draft": "Model draft",
    "rel.key": "Reference calculation",
    "rel.data": "Raw predictions · JSON ↓",
    "rel.run": "CPU runner & model comparisons ↗",
    "hero.ctaHf": "4B GGUF · 2.74 GB ↗",
    "hero.foot": "*$0 in API fees (you still pay the power bill). Text-only checkpoint. Traditional Chinese uses --lang zh directly.",
    "canvas.drag": "DRAG TO ROTATE",
    "replay.title": "WHERE IT SHINES & SLIPS",
    "replay.sub": "Recorded runs on synthetic EN/ZH examples showing why we pair tiny models with deterministic code and human confirmation. Holdout (69/72 → 68/72), Challenge (63/72 → 63/72), Strict QA (40/48 → 44/48).",
    "choice.title": "SAME 120 QUESTIONS · LOCAL Q4_K_M",
    "choice.model": "Model",
    "choice.size": "File",
    "choice.score": "Correct",
    "choice.note": "120 synthetic examples (60 per language) cover 72 answer checks and 48 support and ticket decisions. Same prompts and hardware. Warm median latency excludes loading. Qwen 9B got three more right and took 274 ms longer per median request.",
    "choice.detail": "See per-case results ↗",
    "choice.exp": "Looking for the 6 MB adapter? ↓",
    "what.title": "CHOOSE BY TASK",
    "what.sub": "For text decisions, start with SiftJev-4B Q4. Extraction and fixed-label classifiers run without it.",
    "what.1.t": "Extract an article",
    "what.1.d": "Install siftdom for Markdown, titles and dates. The compressed extractor runs on CPU with no model download.",
    "what.2.t": "Classify a fixed set of labels",
    "what.2.d": "Use sift-compile to turn labeled examples into a TypeScript classifier. Only the compiled file runs in your app.",
    "what.3.t": "Route tickets or judge meaning",
    "what.3.d": "Load the Q4_K_M file with llama.cpp or sift-serve. It contains the full text model. Allow extra memory for runtime and context.",
    "mf.all": "ALL (9)",
    "mf.qa": "STRICT QA +8.3 PP",
    "mf.reg": "REGRESSIONS",
    "mf.miss": "HARD MISSES",
    "lab.title": "INTERACTIVE LAB",
    "lab.sub": "Edit HTML live in your browser with the real 65 KB siftdom engine (nothing leaves your device), or replay 170 recorded SiftJev-4B Q4_K_M decisions.",
    "lab.missing": "Run npm run build:lab to bundle the live browser engine and 170 EN/ZH cases into website/lab-data.js.",
    "lab.loading": "Loading local browser engine (83 KB gz) on demand…",
    "lab.autoHint": "Auto-runs as you edit",
    "batch.title": "REAL BATCH REPLAY",
    "batch.sub": "One dot equals one real locked-blind item. Watch how Split Conformal routing keeps routine traffic local at $0 and only escalates uncertain items.",
    "batch.replay": "↻ REPLAY",
    "batch.legLocal": "LOCAL ($0 API)",
    "batch.legCloud": "ESCALATED (API)",
    "batch.kTotal": "PROCESSED",
    "batch.kLocal": "LOCAL ($0)",
    "batch.kAcc": "ACCURACY",
    "batch.kEff": "COST / 1M",
    "batch.foot": "Exact counts, accuracies, p50 latencies, and costs from locked blind suites (dot positions shuffled for display).",
    "bench.title": "RECEIPTS & BLIND SPOTS",
    "bench.sub": "Frozen with SHA-256 before tuning. Zero domain, author, or ID overlap. Losses and quantization stay right next to wins.",
    "suite.title": "SiftJev-4B + Conformal Cascade vs Decision APIs",
    "ui.swipe": "← swipe table →",
    "th.suite": "BLIND SUITE",
    "th.local": "LOCAL 4B ($0)",
    "th.router": "CONFORMAL (α=0.10)",
    "th.savings": "SAVINGS",
    "suite.note": "The local column uses the public Q4_K_M file throughout. The cascade can also call a paid API. Savings apply to the cascade.",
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
    "nav.replay": "实测对照",
    "nav.bench": "基准榜单",
    "nav.cli": "命令",
    "hero.title": "把小模型<br />编进&nbsp;TS.",
    "hero.sub": "把大模型留给真正需要创作的地方。把提取、分类、路由编进 6.4–65 KB 零依赖纯 TS，纯 CPU 几毫秒跑完；拿不准再交给本地 SiftJev-4B 或云端兜底。",
    "tier.jev": "L2 · 4B 球体",
    "tier.siftdom": "L1 · 65 KB",
    "tier.compile": "L1 · 6.4 KB",
    "spec.size": "体积",
    "spec.cost": "API / 百万次",
    "hero.ctaLab": "打开实操台 ↓",
    "rel.link": "我该下载哪个模型？↓",
    "rel.title": "答案核验实验 · 6 MB 适配器",
    "rel.desc": "复现实验需要 Qwen3.5-4B 原始权重（9.32 GB）、6.01 MB 适配器和配套 Python 脚本。适配器无法加载到 GGUF 上。",
    "rel.base": "全部 · 875/1,000",
    "rel.ship": "材料核验 · 637/760",
    "rel.best": "业务判断 · 238/240",
    "rel.note": "中英文合成题各 500 道。500 道负例中误接受 18 道，500 道正例中误拒绝 107 道。下方可查看 520 道定量题的模型草稿和参考算式。",
    "rel.fixed": "判对",
    "rel.lost": "判错",
    "rel.next": "下一题 →",
    "rel.draft": "模型草稿",
    "rel.key": "参考计算",
    "rel.data": "逐题预测 · JSON ↓",
    "rel.run": "CPU 复跑与模型对比 ↗",
    "hero.ctaHf": "下载 4B · 2.74 GB ↗",
    "hero.foot": "*$0 指 API 费用（自备设备与电费）。当前权重仅支持纯文本。繁体中文直接传 --lang zh 即可。",
    "canvas.drag": "拖动旋转球体",
    "replay.title": "实测对照：哪里准、哪里会错",
    "replay.sub": "先看中英文合成题的实测记录，再决定把什么交给小模型：独立题（69/72 → 68/72）、压力测试（63/72 → 63/72）、严格查证（40/48 → 44/48）。前两组含相似题干。",
    "choice.title": "同题实测 · 本地 Q4_K_M",
    "choice.model": "模型",
    "choice.size": "文件",
    "choice.score": "答对",
    "choice.note": "中英文合成示例各 60 题，共 72 道答案核验和 48 道客服与工单题。同机、同提示词。p50 为预热后的请求耗时中位数，不含加载。Qwen 9B 多答对 3 题，耗时中位数多 274 毫秒。",
    "choice.detail": "查看逐题结果 ↗",
    "choice.exp": "6 MB 适配器怎么用？↓",
    "what.title": "按任务选模型",
    "what.sub": "本地语义判断用 SiftJev-4B Q4。只做网页提取或固定分类，无需下载 4B 权重。",
    "what.1.t": "网页正文提取",
    "what.1.d": "安装 siftdom 即可提取正文、标题和日期。标注的是压缩后大小，CPU 直接运行。",
    "what.2.t": "固定标签分类",
    "what.2.d": "用 sift-compile 把标注样本编译成 TypeScript 分类器。部署时只需编译产物。",
    "what.3.t": "工单分流与语义判断",
    "what.3.d": "通过 llama.cpp 或 sift-serve 加载一个 Q4_K_M 文件即可。文件包含完整文本模型，运行和上下文还需要额外内存。",
    "mf.all": "全部 (9)",
    "mf.qa": "严格查证 +8.3 pp",
    "mf.reg": "改写回退",
    "mf.miss": "难题误判",
    "lab.title": "在线实操台",
    "lab.sub": "用真实的 65 KB siftdom 在浏览器现场改 HTML 试跑（数据不出本机），或逐条回放 170 道 SiftJev-4B Q4_K_M 中英文判断记录。",
    "lab.missing": "请先运行 npm run build:lab 生成 website/lab-data.js 后再打开实操台。",
    "lab.loading": "正在按需加载实操引擎（83 KB gz）…",
    "lab.autoHint": "编辑时自动运行",
    "batch.title": "真实批跑回放",
    "batch.sub": "每一个点都对应 1 条真实锁死盲测样本：看 Split Conformal 路由如何把常规流量留在本地免费跑，只把拿不准的灰区送云端。",
    "batch.replay": "↻ 重放",
    "batch.legLocal": "本地完成 ($0 API)",
    "batch.legCloud": "升云端复核 (API)",
    "batch.kTotal": "已处理样本",
    "batch.kLocal": "本地拦截率 ($0)",
    "batch.kAcc": "实测准确率",
    "batch.kEff": "百万次成本",
    "batch.foot": "全部样本数、准确率、p50 耗时与成本均来自锁死盲测表（点阵顺序随机打散便于展示）。",
    "bench.title": "锁死盲测与短板",
    "bench.sub": "写代码前 SHA-256 只读锁定，域名 / 作者 / ID 零重叠。短板与量化精度均同表标明。",
    "suite.title": "SiftJev-4B + Conformal 级联对比云端决策 API",
    "ui.swipe": "← 左右滑动 →",
    "th.suite": "盲测集",
    "th.local": "本地 4B ($0)",
    "th.router": "Conformal (α=0.10)",
    "th.savings": "节省",
    "suite.note": "本地列统一使用公开下载的 Q4_K_M。路由方案可能调用付费 API，费用节省倍数仅适用于路由方案。",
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
  siftdom: {
    size: "65.67 KB", lat: "2.7 ms", cost: "$0.00",
    labelEn: "L1 SIFTDOM · 480-NODE SHELL", labelZh: "L1 SIFTDOM · 480 点双层球",
    count: 480, radius: 0.84, cube: 0.0, coreRatio: 0.58, ringAlpha: 0.16, wireAlpha: 0.0, dotMin: 2.8, dotSpan: 4.4,
  },
  compile: {
    size: "6.44 KB", lat: "6 µs", cost: "$0.00",
    labelEn: "L1 COMPILED · 125-NODE CRYSTAL", labelZh: "L1 编译产物 · 125 点晶格",
    count: 125, radius: 0.54, cube: 1.0, coreRatio: 1.0, ringAlpha: 0.0, wireAlpha: 0.22, dotMin: 3.4, dotSpan: 4.6,
  },
  jev: {
    size: "2.55 GiB", lat: "595 ms", cost: "$0.00*",
    labelEn: "L2 SIFTJEV-4B · 680-NODE SPHERE", labelZh: "L2 SIFTJEV-4B · 680 点球体",
    count: 680, radius: 0.94, cube: 0.0, coreRatio: 1.0, ringAlpha: 0.10, wireAlpha: 0.0, dotMin: 2.6, dotSpan: 4.8,
  },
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
  { en: "Suite A · Cross-Domain (n=280)", zh: "Suite A · 跨业务域 (n=280)", local: "90.71%", quant: "Q4_K_M", router: "93.57% (88% loc)", gem: "93.21%", jev: "90.00%", save: "8.4×" },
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

let curTier = "siftdom", target = TIERS.siftdom;
let mFilter = "all", activeId = CASES[0].id, curCode = "npm";
let barsAnimated = false;

// --- COBE-inspired 3D draggable dot-matrix sculpture ---
const canvas = document.getElementById("orb");
const ctx = canvas.getContext("2d");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let rotY = 0.52, rotX = 0.34, velY = 0, velX = 0, dragging = false, lastX = 0, lastY = 0;

const MAX_PTS = 680;
const INNER_SHELL_COUNT = 120;
const OUTER_SHELL_COUNT = 360;
const CUBE_SIDE = 5;
const CUBE_HALF = 0.54;
const CUBE_STEP = (CUBE_HALF * 2) / (CUBE_SIDE - 1);

const CUBE_CORNERS = [];
for (let z = -1; z <= 1; z += 2) {
  for (let y = -1; y <= 1; y += 2) {
    for (let x = -1; x <= 1; x += 2) {
      CUBE_CORNERS.push([x * 0.56, y * 0.56, z * 0.56]);
    }
  }
}
const CUBE_EDGES = [
  [0, 1], [2, 3], [4, 5], [6, 7],
  [0, 2], [1, 3], [4, 6], [5, 7],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

function fibPoint(i, total) {
  const phi = Math.acos(1 - (2 * (i + 0.5)) / total);
  const theta = Math.PI * (1 + Math.sqrt(5)) * i;
  return [
    Math.cos(theta) * Math.sin(phi),
    Math.sin(theta) * Math.sin(phi),
    Math.cos(phi),
  ];
}

const pts = Array.from({ length: MAX_PTS }, (_, i) => {
  // Full 680-node cloud coordinate (L2 4B)
  const [lx, ly, lz] = fibPoint(i, MAX_PTS);
  // Dual-layer shell coordinate (L1 65 KB): 360 outer + 120 inner core
  const isInner = i >= OUTER_SHELL_COUNT && i < OUTER_SHELL_COUNT + INNER_SHELL_COUNT;
  const [sx, sy, sz] = i < OUTER_SHELL_COUNT
    ? fibPoint(i, OUTER_SHELL_COUNT)
    : isInner
      ? fibPoint(i - OUTER_SHELL_COUNT, INNER_SHELL_COUNT)
      : [lx, ly, lz];
  // 5x5x5 = 125 crystal lattice coordinate (L1 6.4 KB)
  const g = i % (CUBE_SIDE * CUBE_SIDE * CUBE_SIDE);
  const cx = -CUBE_HALF + (g % CUBE_SIDE) * CUBE_STEP;
  const cy = -CUBE_HALF + (Math.floor(g / CUBE_SIDE) % CUBE_SIDE) * CUBE_STEP;
  const cz = -CUBE_HALF + Math.floor(g / (CUBE_SIDE * CUBE_SIDE)) * CUBE_STEP;

  const initScale = isInner ? TIERS.siftdom.radius * TIERS.siftdom.coreRatio : TIERS.siftdom.radius;
  return {
    sx, sy, sz, isInner,
    lx, ly, lz,
    cx, cy, cz,
    px: sx * initScale, py: sy * initScale, pz: sz * initScale,
    alpha: i < TIERS.siftdom.count ? 1 : 0,
  };
});

let curWire = 0, curRing = TIERS.siftdom.ringAlpha;

function project3D(x, y, z, cosY, sinY, cosX, sinX, cx, cy, scale) {
  const x1 = x * cosY - z * sinY;
  const z1 = x * sinY + z * cosY;
  const y2 = y * cosX - z1 * sinX;
  const z2 = y * sinX + z1 * cosX;
  return [cx + x1 * scale, cy + y2 * scale, z2];
}

function drawTiltRing(radius, tiltX, tiltZ, alpha, cosY, sinY, cosX, sinX, cx, cy, scale) {
  if (alpha < 0.006) return;
  const segs = 96;
  const cTX = Math.cos(tiltX), sTX = Math.sin(tiltX);
  const cTZ = Math.cos(tiltZ), sTZ = Math.sin(tiltZ);
  ctx.strokeStyle = `rgba(245,245,245,${alpha.toFixed(3)})`;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    let rx = Math.cos(a) * radius;
    let ry = 0;
    let rz = Math.sin(a) * radius;
    // Tilt X
    const ty = ry * cTX - rz * sTX;
    const tz = ry * sTX + rz * cTX;
    ry = ty; rz = tz;
    // Tilt Z
    const fx = rx * cTZ - ry * sTZ;
    const fy = rx * sTZ + ry * cTZ;
    const [px, py] = project3D(fx, fy, rz, cosY, sinY, cosX, sinX, cx, cy, scale);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
}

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
  const lerp = reducedMotion ? 1 : 0.085;

  // Subtle dashed outer orbit framing the sculpture
  ctx.strokeStyle = "rgba(245,245,245,0.12)";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 9]);
  ctx.beginPath();
  ctx.arc(cx, cy, scale * 1.05, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Smooth cross-fade for geometric guide lines
  curRing += (target.ringAlpha - curRing) * lerp;
  curWire += (target.wireAlpha - curWire) * lerp;

  if (curRing > 0.006) {
    drawTiltRing(target.radius * 1.02, 0.22, -0.18, curRing, cosY, sinY, cosX, sinX, cx, cy, scale);
    drawTiltRing(target.radius * 1.02, Math.PI / 2, 0.35, curRing * 0.55, cosY, sinY, cosX, sinX, cx, cy, scale);
  }

  if (curWire > 0.006) {
    const projected = CUBE_CORNERS.map(([x, y, z]) => project3D(x, y, z, cosY, sinY, cosX, sinX, cx, cy, scale));
    ctx.strokeStyle = `rgba(245,245,245,${curWire.toFixed(3)})`;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    for (const [a, b] of CUBE_EDGES) {
      ctx.moveTo(projected[a][0], projected[a][1]);
      ctx.lineTo(projected[b][0], projected[b][1]);
    }
    ctx.stroke();
  }

  const isDual = curTier === "siftdom";
  const drawList = [];
  for (let i = 0; i < MAX_PTS; i++) {
    const p = pts[i];
    const tAlpha = i < target.count ? 1 : 0;
    p.alpha += (tAlpha - p.alpha) * (reducedMotion ? 1 : 0.09);
    if (p.alpha < 0.03) continue;

    let tx, ty, tz;
    if (target.cube > 0.5) {
      tx = p.cx; ty = p.cy; tz = p.cz;
    } else if (isDual) {
      const r = p.isInner ? target.radius * target.coreRatio : target.radius;
      tx = p.sx * r; ty = p.sy * r; tz = p.sz * r;
    } else {
      tx = p.lx * target.radius; ty = p.ly * target.radius; tz = p.lz * target.radius;
    }

    p.px += (tx - p.px) * lerp;
    p.py += (ty - p.py) * lerp;
    p.pz += (tz - p.pz) * lerp;

    const [sx, sy, sz] = project3D(p.px, p.py, p.pz, cosY, sinY, cosX, sinX, cx, cy, scale);
    drawList.push({ x: sx, y: sy, z: sz, a: p.alpha, inner: isDual && p.isInner });
  }
  drawList.sort((a, b) => a.z - b.z);

  for (const d of drawList) {
    const depth = (d.z + 1) / 2;
    const sz = d.inner
      ? 2.2 + depth * 2.8
      : target.dotMin + depth * target.dotSpan;
    const baseOp = d.inner ? 0.14 + depth * 0.42 : 0.22 + depth * 0.78;
    const op = Math.max(0.10, baseOp) * d.a;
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
function escHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function highlightJson(raw) {
  const esc = escHtml(raw);
  return esc.replace(
    /(&quot;(?:\\.|[^&]|&(?!quot;))*?&quot;)(\s*:)?|\b(true|false)\b|\b(null)\b|(-?\d+(?:\.\d+)?)/g,
    (m, str, colon, bool, nil, num) => {
      if (str && colon) return `<span class="tok-key">${str}</span>${colon}`;
      if (str) return `<span class="tok-str">${str}</span>`;
      if (bool) return `<span class="tok-bool">${bool}</span>`;
      if (nil) return `<span class="tok-null">${nil}</span>`;
      if (num) return `<span class="tok-num">${num}</span>`;
      return m;
    }
  );
}

// Single-pass highlighter so quotes/comments never double-wrap spans
function highlightSnippet(raw) {
  return raw.split("\n").map(line => {
    const trimmed = line.trimStart();
    if (trimmed.startsWith("#") || trimmed.startsWith("//")) {
      return `<span class="tok-cm">${escHtml(line)}</span>`;
    }
    const esc = escHtml(line);
    return esc.replace(
      /(\/\/.*$|#(?![0-9a-fA-F]{3,6}\b).*$)|(&quot;(?:\\.|[^&]|&(?!quot;))*?&quot;)|\b(import|from|const|await|new|if|return)\b/g,
      (m, cm, str, kw) => {
        if (cm) return `<span class="tok-cm">${cm}</span>`;
        if (str) return `<span class="tok-str">${str}</span>`;
        if (kw) return `<span class="tok-kw">${kw}</span>`;
        return m;
      }
    );
  }).join("\n");
}

function renderCode() {
  const view = document.getElementById("code-view");
  view.style.animation = "none";
  view.offsetHeight;
  view.style.animation = "";
  const raw = curCode === "agent" ? AGENT_PROMPT[lang] : SNIPPETS[curCode];
  view.innerHTML = curCode === "agent" ? escHtml(raw) : highlightSnippet(raw);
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
  const prev = btn.dataset.origLabel || btn.textContent;
  btn.dataset.origLabel = prev;
  btn.textContent = ok ? okLabel : (lang === "zh" ? "复制失败" : "FAILED");
  btn.classList.toggle("is-ok", ok);
  btn.classList.toggle("is-fail", !ok);
  clearTimeout(btn._flashTimer);
  btn._flashTimer = setTimeout(() => {
    btn.textContent = prev;
    btn.classList.remove("is-ok", "is-fail");
    delete btn.dataset.origLabel;
  }, 1300);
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

// Show the released adapter on all 520 public numerical cases.
let relationRows, relationFailed = false, correct = true, caseNumber = 0;
const rel = key => document.getElementById("rel-" + key);
function renderRelations() {
  const zh = lang === "zh";
  if (relationFailed) {
    rel("input").textContent = zh ? "数据加载失败，请刷新或下载 JSON。" : "Could not load cases. Refresh or download the JSON.";
    return;
  }
  if (!relationRows) return;
  const cases = relationRows.filter(r => r.input && r.lang === lang &&
    (r.decision === r.label) === correct);
  const i = caseNumber % cases.length;
  const row = cases[i];
  rel("index").textContent = "#" + row.id + "   /   " + (i + 1) + " / " + cases.length;
  for (const k of ["input", "draft", "reason"]) rel(k).textContent = row[k];
  const word = v => (zh ? ["拒绝", "接受"] : ["Reject", "Accept"])[v];
  const labels = [(zh ? "模型判定 · " : "Model · ") + word(row.decision),
    (zh ? "应当 · " : "Expected · ") + word(row.label)];
  rel("verdict").replaceChildren(...labels.map(label => {
    const span = document.createElement("span");
    span.textContent = label;
    return span;
  }));
  rel("verdict").style.color = correct ? "var(--hit)" : "var(--miss)";
}
for (const key of ["fixed", "lost", "next"]) {
  rel(key).onclick = () => {
    if (key === "next") caseNumber++;
    else {
      caseNumber = 0;
      correct = key === "fixed";
      for (const k of ["fixed", "lost"]) {
        rel(k).classList.toggle("active", k === key);
        rel(k).setAttribute("aria-pressed", String(k === key));
      }
    }
    renderRelations();
  };
}
const relationObserver = new IntersectionObserver(async entries => {
  if (!entries.some(entry => entry.isIntersecting)) return;
  relationObserver.disconnect();
  try {
    const response = await fetch("./relations.json?v=011");
    if (!response.ok) throw Error("Unavailable");
    const { arms, rows } = await response.json();
    const index = arms.indexOf("steps901");
    if (index < 0) throw Error("Missing adapter results");
    relationRows = rows.map(row => ({ ...row, decision: Number(row.votes[index]) }));
  } catch { relationFailed = true; }
  renderRelations();
}, {rootMargin: "500px"});
relationObserver.observe(document.getElementById("relations"));

function applyLang() {
  caseNumber = 0;
  renderRelations();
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
  document.documentElement.classList.remove("is-zh-pending");
}

document.getElementById("lang-btn").addEventListener("click", () => {
  lang = lang === "en" ? "zh" : "en";
  applyLang();
});

applyLang();
renderCode();
drawOrb();

// --- Progressive dual-card syntax-highlighted UX layer for #lab (keeps lab.js untouched) ---
(function initLabPolish() {
  const inputEl = document.getElementById("lab-input");
  const outputEl = document.getElementById("lab-output");
  const cardsEl = document.getElementById("lab-cards");
  const runBtn = document.getElementById("lab-run");
  const restoreBtn = document.getElementById("lab-restore");
  const autoHint = document.getElementById("lab-auto-hint");
  const statusChip = document.getElementById("lab-status-chip");
  const pulse = document.getElementById("lab-pulse");
  const localBtn = document.getElementById("lab-local");
  const copyOut = document.getElementById("lab-copy-out");
  const copyCmd = document.getElementById("lab-copy-cmd");
  if (!inputEl || !outputEl || !cardsEl || !runBtn || !statusChip) return;

  function renderCards(txt, isLocal, isErr) {
    if (isLocal) {
      const parts = txt.split(/\n{2,}/);
      if (parts.length >= 2 && (parts[0].includes("→") || parts[0].includes("Application"))) {
        const actionLine = parts[0];
        const actionVal = (actionLine.split("→")[1] || "").trim();
        const appBody = parts[1] || "";
        const modelIdx = parts.indexOf("siftdom");
        const modelBody = modelIdx >= 0 ? parts.slice(modelIdx + 1).join("\n\n") : "";
        const badgeCls = /hold|skip|drop/i.test(actionVal) ? "bad" : "ok";
        const appTitle = lang === "zh" ? "应用处理结果" : "APP OUTPUT";
        const modelTitle = lang === "zh" ? "siftdom 提取结果" : "SIFTDOM OUTPUT";
        cardsEl.innerHTML = `
          <div class="lab-card">
            <div class="lab-card-head">
              <span>${appTitle}</span>
              ${actionVal ? `<span class="lab-card-badge ${badgeCls}">${escHtml(actionVal)}</span>` : ""}
            </div>
            <pre class="lab-card-body">${appBody.trim().startsWith("{") ? highlightJson(appBody) : escHtml(appBody)}</pre>
          </div>
          ${modelBody ? `<div class="lab-card">
            <div class="lab-card-head"><span>${modelTitle}</span><span class="lab-card-badge">0 deps</span></div>
            <pre class="lab-card-body">${modelBody.trim().startsWith("{") ? highlightJson(modelBody) : escHtml(modelBody)}</pre>
          </div>` : ""}`;
        return;
      }
      cardsEl.innerHTML = `<div class="lab-card"><div class="lab-card-head"><span>${lang === "zh" ? "输出" : "OUTPUT"}</span></div><pre class="lab-card-body">${escHtml(txt)}</pre></div>`;
      return;
    }

    // Structured 4B replay mode: Verdict grid + notes/criteria card
    const lines = txt.split("\n");
    const cells = [];
    const noteLines = [];
    for (const ln of lines) {
      const m = ln.match(/^(Expected|Original|Explicit criteria|Strict QA|Confidence|预期|原始回答|写清选项后|严格查证|置信度)\s{2,}(.+)$/);
      if (m) {
        const k = m[1], v = m[2].trim();
        const isBad = v.includes("✕") || v.includes("mismatch") || v.includes("误判");
        const isOk = v.includes("✓");
        const cleanV = v.replace(/\s*(✕|✓|mismatch|误判)\s*/g, "").trim();
        cells.push(`<div class="lab-verdict-cell"><div class="lab-verdict-k">${escHtml(k)}</div><div class="lab-verdict-v ${isBad ? "bad" : isOk ? "ok" : ""}">${escHtml(cleanV)}${isBad ? " ✕" : isOk ? " ✓" : ""}</div></div>`);
      } else if (ln.trim()) {
        noteLines.push(ln);
      }
    }
    cardsEl.innerHTML = `
      <div class="lab-card ${isErr ? "is-miss" : ""}">
        <div class="lab-card-head">
          <span>${lang === "zh" ? "实测判定明细" : "RECORDED VERDICT"}</span>
          <span>SiftJev-4B · Q4_K_M</span>
        </div>
        ${cells.length ? `<div class="lab-verdict-grid">${cells.join("")}</div>` : ""}
        ${noteLines.length ? `<pre class="lab-card-body" style="color:var(--ink-2)">${escHtml(noteLines.join("\n"))}</pre>` : ""}
      </div>`;
  }

  let lastSignature = "";
  function syncLabStatus() {
    const isLocal = localBtn && localBtn.getAttribute("aria-pressed") === "true";
    const isErr = outputEl.classList.contains("lab-error");
    const txt = outputEl.textContent || "";
    const sig = `${lang}|${isLocal}|${isErr}|${txt.length}|${txt.slice(0, 80)}`;
    if (sig === lastSignature) return;
    lastSignature = sig;

    if (pulse) pulse.classList.toggle("is-replay", !isLocal);
    if (autoHint) autoHint.hidden = !isLocal;

    const missNow = !isLocal && (isErr || txt.includes("mismatch") || txt.includes("误判"));
    if (isLocal) {
      statusChip.textContent = lang === "zh" ? "实时" : "LIVE";
      statusChip.className = "lab-status-chip";
    } else if (missNow) {
      statusChip.textContent = lang === "zh" ? "误判" : "MISMATCH";
      statusChip.className = "lab-status-chip is-miss";
    } else {
      statusChip.textContent = lang === "zh" ? "匹配" : "MATCH";
      statusChip.className = "lab-status-chip";
    }

    renderCards(txt, isLocal, missNow);
    cardsEl.classList.remove("is-updating");
    if (!reducedMotion) {
      cardsEl.style.animation = "none";
      cardsEl.offsetHeight;
      cardsEl.style.animation = "";
    }
  }

  // Smooth debounced auto-run while editing HTML locally (cancelled cleanly on mode/task switch)
  let debounceTimer = null;
  const cancelAutoRun = () => {
    if (debounceTimer) { clearTimeout(debounceTimer); debounceTimer = null; }
  };
  inputEl.addEventListener("input", () => {
    if (inputEl.readOnly || runBtn.hidden) return;
    cardsEl.classList.add("is-updating");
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
  ["lab-task", "lab-more"].forEach(id => {
    const node = document.getElementById(id);
    if (node) node.addEventListener("change", () => { cancelAutoRun(); setTimeout(syncLabStatus, 20); });
  });
  if (restoreBtn) restoreBtn.addEventListener("click", () => {
    cancelAutoRun();
    setTimeout(() => {
      const prev = lang === "zh" ? "恢复示例" : "Reset input";
      restoreBtn.classList.add("is-ok");
      restoreBtn.textContent = lang === "zh" ? "已恢复 ✓" : "Reset ✓";
      clearTimeout(restoreBtn._flashTimer);
      restoreBtn._flashTimer = setTimeout(() => {
        restoreBtn.classList.remove("is-ok");
        restoreBtn.textContent = prev;
        syncLabStatus();
      }, 950);
    }, 0);
  });

  if (copyOut) copyOut.addEventListener("click", () => flashButtonCopy(copyOut, outputEl.textContent || "", I18N[lang]["ui.copied"]));
  if (copyCmd) copyCmd.addEventListener("click", () => {
    const cmd = document.getElementById("lab-command");
    flashButtonCopy(copyCmd, cmd ? cmd.textContent || "" : "", I18N[lang]["ui.copied"]);
  });

  window.addEventListener("sift-lab-ready", () => {
    lastSignature = "";
    syncLabStatus();
  });
  setTimeout(syncLabStatus, 40);
})();

// --- Real Locked-Suite Batch Throughput Visualizer (exact counts from docs/BENCHMARKS.md) ---
(function initBatchViz() {
  const cv = document.getElementById("batch-canvas");
  if (!cv) return;
  const ctx = cv.getContext("2d");
  const ASSET_VER = "20261226c";
  const BATCH_DATA = {
    suiteB: {
      total: 160, local: 145, cloud: 15, cols: 32,
      localPct: "90.6%", acc: "96.25%",
      accSubEn: "ties Gemini 96.25% · 0/18 FPR", accSubZh: "追平 Gemini 96.25% · 0/18 误报",
      effEn: "$3.00", effZh: "$3.00",
      effSubEn: "9.7× cheaper vs $28.98", effSubZh: "省 9.7×（纯云端 $28.98）",
      noteEn: "p50: 595 ms local · 1,208 ms cloud", noteZh: "p50：本地 595 ms · 云端 1,208 ms",
      unitEn: "safety + unseen items", unitZh: "安全与未见任务题",
      effKeyEn: "COST / 1M", effKeyZh: "百万次成本",
    },
    suiteA: {
      total: 280, local: 246, cloud: 34, cols: 40,
      localPct: "87.9%", acc: "93.57%",
      accSubEn: "beats Gemini 93.21% (+0.36 pp)", accSubZh: "反超 Gemini 93.21%（+0.36 pp）",
      effEn: "$3.69", effZh: "$3.69",
      effSubEn: "8.4× cheaper vs $30.82", effSubZh: "省 8.4×（纯云端 $30.82）",
      noteEn: "p50: 595 ms local · 1,208 ms cloud", noteZh: "p50：本地 595 ms · 云端 1,208 ms",
      unitEn: "cross-domain items", unitZh: "跨业务域题",
      effKeyEn: "COST / 1M", effKeyZh: "百万次成本",
    },
    suiteC: {
      total: 450, local: 243, cloud: 207, cols: 45,
      localPct: "54.0%", acc: "72.00%",
      accSubEn: "+6.44 pp vs Gemini (65.56%)", accSubZh: "比 Gemini 高 +6.44 pp（65.56%）",
      effEn: "$19.47", effZh: "$19.47",
      effSubEn: "1.9× cheaper · 425 unseen authors", effSubZh: "省 1.9× · 425 位未见作者",
      noteEn: "p50: 595 ms local · 1,382 ms cloud", noteZh: "p50：本地 595 ms · 云端 1,382 ms",
      unitEn: "real ZH social posts", unitZh: "真实中文社媒帖",
      effKeyEn: "COST / 1M", effKeyZh: "百万次成本",
    },
    html: {
      total: 442, local: 442, cloud: 0, cols: 34,
      localPct: "100%", acc: "92.21%",
      accSubEn: "trap rejection · WebMain F1 0.9011", accSubZh: "陷阱拦截率 · 正文 F1 0.9011",
      effEn: "2.35 s", effZh: "2.35 s",
      effSubEn: "vs 33.6 s Defuddle (p50 × 442)", effSubZh: "对比 Defuddle 33.6 s（快 14.3×）",
      noteEn: "CPU p50: 5.32 ms · 0 LLM calls", noteZh: "CPU p50：5.32 ms · 零大模型调用",
      unitEn: "blind web pages (296 domains)", unitZh: "盲测网页（296 个域名）",
      effKeyEn: "442-PAGE EST.", effKeyZh: "442 页估算耗时",
    },
  };

  function makeOrder(key, d) {
    const arr = Array.from({ length: d.total }, (_, i) => (i < d.cloud ? 1 : 0));
    let seed = key.split("").reduce((a, c) => a * 31 + c.charCodeAt(0), 17);
    for (let i = arr.length - 1; i > 0; i--) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const j = seed % (i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  let activeKey = "suiteB";
  let orders = Object.fromEntries(Object.entries(BATCH_DATA).map(([k, d]) => [k, makeOrder(k, d)]));
  let rafId = null;
  let progress = reducedMotion ? 1 : 0;

  function drawDots(p) {
    const d = BATCH_DATA[activeKey];
    const order = orders[activeKey];
    const cols = d.cols;
    const rows = Math.ceil(d.total / cols);
    const W = cv.width, H = cv.height;
    ctx.clearRect(0, 0, W, H);

    const padX = 12, padY = 12;
    const cellW = (W - padX * 2) / cols;
    const cellH = (H - padY * 2) / rows;
    const sz = Math.max(4, Math.min(12, Math.floor(Math.min(cellW, cellH) * 0.62)));
    const gridW = cols * cellW;
    const gridH = rows * cellH;
    const ox = (W - gridW) / 2 + (cellW - sz) / 2;
    const oy = (H - gridH) / 2 + (cellH - sz) / 2;

    const shown = Math.floor(p * d.total);
    for (let i = 0; i < d.total; i++) {
      const r = Math.floor(i / cols);
      const c = i % cols;
      const x = Math.round(ox + c * cellW);
      const y = Math.round(oy + r * cellH);
      if (i < shown) {
        ctx.fillStyle = order[i] === 0 ? "#F5F5F5" : "#52525B";
      } else {
        ctx.fillStyle = "#19191B";
      }
      ctx.fillRect(x, y, sz, sz);
    }

    // Update KPI counters live with sweep
    const ratio = shown / d.total;
    const zh = lang === "zh";
    document.getElementById("bk-total").textContent = String(shown);
    document.getElementById("bk-total-sub").textContent = zh ? d.unitZh : d.unitEn;
    const localSoFar = Math.round(d.local * ratio);
    const cloudSoFar = Math.max(0, shown - localSoFar);
    document.getElementById("bk-local").textContent = p >= 1 ? d.localPct : (shown ? `${Math.round((localSoFar / shown) * 100)}%` : "0%");
    document.getElementById("bk-local-sub").textContent = zh
      ? `${localSoFar} 本地 · ${cloudSoFar} 云端`
      : `${localSoFar} local · ${cloudSoFar} cloud`;
    document.getElementById("bk-acc").textContent = p >= 0.99 ? d.acc : "…";
    document.getElementById("bk-acc-sub").textContent = zh ? d.accSubZh : d.accSubEn;
    document.getElementById("bk-eff-k").textContent = zh ? d.effKeyZh : d.effKeyEn;
    document.getElementById("bk-eff").textContent = p >= 0.99 ? (zh ? d.effZh : d.effEn) : "…";
    document.getElementById("bk-eff-sub").textContent = zh ? d.effSubZh : d.effSubEn;
    document.getElementById("batch-note").textContent = zh ? d.noteZh : d.noteEn;
  }

  function playSweep() {
    if (rafId) cancelAnimationFrame(rafId);
    if (reducedMotion) {
      progress = 1;
      drawDots(1);
      return;
    }
    progress = 0;
    const start = performance.now();
    const dur = 1150;
    const step = now => {
      const t = Math.min(1, (now - start) / dur);
      // easeOutCubic
      progress = 1 - Math.pow(1 - t, 3);
      drawDots(progress);
      if (t < 1) rafId = requestAnimationFrame(step);
      else rafId = null;
    };
    rafId = requestAnimationFrame(step);
  }

  document.querySelectorAll("[data-batch]").forEach(btn => {
    btn.addEventListener("click", () => {
      activeKey = btn.dataset.batch;
      document.querySelectorAll("[data-batch]").forEach(b => {
        const on = b === btn;
        b.classList.toggle("active", on);
        b.setAttribute("aria-selected", String(on));
      });
      playSweep();
    });
  });

  const replay = document.getElementById("batch-replay");
  if (replay) replay.addEventListener("click", playSweep);
  document.getElementById("lang-btn").addEventListener("click", () => drawDots(progress));

  drawDots(progress);
  const io = new IntersectionObserver(entries => {
    if (entries.some(e => e.isIntersecting)) {
      playSweep();
      io.disconnect();
    }
  }, { threshold: 0.25 });
  io.observe(cv);

  // --- Lazy-load lab-data.js (83 KB gz) & lab.js only when approaching #lab ---
  let labState = "idle";
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.async = false;
      s.onload = resolve;
      s.onerror = reject;
      document.body.appendChild(s);
    });
  }
  async function loadLab() {
    if (labState !== "idle") return;
    labState = "loading";
    try {
      await loadScript(`./lab-data.js?v=${ASSET_VER}`);
      await loadScript(`./lab.js?v=${ASSET_VER}`);
      labState = "ready";
      window.dispatchEvent(new CustomEvent("sift-lab-ready"));
    } catch {
      labState = "idle";
      const missing = document.getElementById("lab-missing");
      if (missing) missing.textContent = I18N[lang]["lab.missing"];
    }
  }

  const labSec = document.getElementById("lab");
  if (location.hash === "#lab" || new URLSearchParams(location.search).has("demo")) {
    loadLab();
  } else if (labSec) {
    const labIo = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) {
        labIo.disconnect();
        loadLab();
      }
    }, { rootMargin: "500px 0px" });
    labIo.observe(labSec);
  }
  document.querySelectorAll('a[href="#lab"]').forEach(a => {
    a.addEventListener("click", loadLab, { once: true });
  });
})();
