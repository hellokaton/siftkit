(() => {
  if (!window.siftLab) return;
  const { samples, cases, run } = window.siftLab;
  const el = id => document.getElementById("lab-" + id);
  const t = (en, zh) => lang === "zh" ? zh : en;
  const names = {
    feed: ["Feed preview", "订阅卡片"], markdown: ["HTML to Markdown", "网页转 Markdown"],
    triage: ["Reading queue", "阅读队列"], chunks: ["Deduplicate passages", "知识库去重"],
    support: ["Cancel a booking?", "要取消预约吗？"], ticket: ["Route a ticket", "工单分流"],
    qa: ["Check an answer", "回答有依据吗？"], meeting: ["Meeting tasks", "会议待办"],
    community: ["Sales pitches", "社区推销"], research: ["Research evidence", "实验结果"],
    release: ["Upgrade impact", "升级影响"], education: ["Hint or solution?", "提示还是答案？"],
  };
  const hints = {
    feed: ["Remove the date. Can we still publish the card?", "去掉日期，这张卡片还能发布吗？"],
    markdown: ["Try a page with only a script. What text survives?", "换成只有脚本的空壳页面，能提取到什么？"],
    triage: ["Swap the story for a directory. Does the article flag agree with the body?", "把正文换成目录，看看文章标记和正文是否一致。"],
    chunks: ["Change the time by one hour. Will the passage still be removed?", "把时间改一小时，这一段还会被去重吗？"],
  };
  const params = new URLSearchParams(location.search);
  let task = Object.hasOwn(names, params.get("demo")) ? params.get("demo") : "feed";
  let index = Number(params.get("case") || 1) - 1;
  const local = () => Object.hasOwn(hints, task);
  const drafts = new Map();
  const key = () => [task, lang, index].join(".");
  function renderOutput() {
    if (!local()) return;
    const out = el("output");
    out.classList.remove("lab-error");
    const input = el("input").value;
    if (!input.trim()) {
      out.textContent = t("Paste some HTML first.", "请先粘贴 HTML。");
      return;
    }
    try {
      const { model, app } = run(task, input);
      out.textContent = [t("Application", "应用处理") + "  →  " + app.action,
        app.markdown || JSON.stringify(app.card || app, null, 2),
        "siftdom", JSON.stringify(model, null, 2)].join("\n\n");
    } catch {
      out.textContent = t("Could not process this HTML. Try a shorter excerpt.", "解析失败，请试试更短的片段。");
    }
  }
  function show() {
    const live = local();
    const rows = live ? samples[task + "." + lang] : cases.filter(r => r.id.startsWith(task + "." + lang + "."));
    if (!Number.isInteger(index) || index < 0 || index >= rows.length) index = 0;
    el("local").textContent = t("Run in browser", "浏览器实跑");
    el("replay").textContent = t("4B replay", "4B 实测回放");
    el("local").setAttribute("aria-pressed", String(live));
    el("replay").setAttribute("aria-pressed", String(!live));
    el("task").setAttribute("aria-label", t("Task", "场景"));
    el("task").replaceChildren(...Object.keys(names).filter(k => Object.hasOwn(hints, k) === live)
      .map(k => new Option(t(...names[k]), k, false, k === task)));
    const primary = live ? rows : rows.filter(r => !r.heldOut);
    el("extra").hidden = primary.length === rows.length;
    el("more").setAttribute("aria-label", t("Independent cases", "独立题目"));
    el("more").replaceChildren(new Option(t("Explore held-out cases", "另看独立测试题"), "", false, index < primary.length),
      ...rows.slice(primary.length).map((r, i) => new Option(
        (r.strict ? t("Strict QA ", "严格查证 ") + (i + 1 - rows.filter(item => item.heldOut && !item.strict).length) : t("Test ", "独立题 ") + (i + 1)) + (r.observed !== r.revised ? t(" · changed", " · 结果变化") : ""),
        i + primary.length, false, index === i + primary.length)));
    el("pair").replaceChildren(...primary.map((_, i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = live ? (i ? t("Contrast", "对照") : t("Sample", "示例")) : t("Case ", "样例 ") + (i + 1);
      button.setAttribute("aria-pressed", String(i === index));
      button.onclick = () => { index = i; show(); el("pair").children[i].focus(); };
      return button;
    }));
    el("input").readOnly = !live;
    el("run").hidden = el("restore").hidden = !live;
    el("run").textContent = t("Run on this HTML", "运行这段 HTML");
    el("restore").textContent = t("Reset input", "恢复示例");
    el("guide").textContent = t("Source & method ↗", "源码与方法 ↗");
    el("guide").href = "https://github.com/hellokaton/siftkit/blob/main/examples/README" + t("", ".zh-CN") + ".md";
    el("link").textContent = live ? t("Link to original example ↗", "原始示例链接 ↗")
      : t("Link to this case ↗", "本条样例链接 ↗");
    el("link").href = "?demo=" + task + "&lang=" + lang + "&case=" + (index + 1) + "#lab";
    const row = rows[index];
    if (live) {
      el("prompt").textContent = t(...hints[task]);
      el("input-label").textContent = t("HTML · editable · stays on device", "HTML · 可编辑 · 仅在本机处理");
      el("result-label").textContent = t("Local output · siftdom", "本地结果 · siftdom");
      el("input").value = drafts.get(key()) ?? row;
      el("command").textContent = "node examples/offline/run.ts " + task + " --lang " + lang + " --show-input";
      renderOutput();
    } else {
      el("prompt").textContent = row.question.instructions;
      el("input-label").textContent = t("Synthetic input · read only", "原创模拟输入 · 只读");
      el("input").value = row.input;
      el("result-label").textContent = t("Recorded locally · SiftJev-4B Q4_K_M", "本机实测记录 · SiftJev-4B Q4_K_M");
      const regression = row.revised && row.observed === row.expected && row.revised !== row.expected;
      el("output").classList.toggle("lab-error", row.expected !== row.observed || Boolean(regression));
      const mark = row.revised === row.expected ? "  ✓" : regression
        ? t("  ✕ new error", "  ✕ 新增误判") : t("  ✕ mismatch", "  ✕ 误判");
      const lines = [t("Expected", "预期") + "   " + row.expected,
        t("Original", "原始回答") + "   " + row.observed + (row.expected === row.observed ? "  ✓" : t("  ✕ mismatch", "  ✕ 误判"))];
      if (row.strict) lines.push(t("Strict QA", "严格查证") + "   " + row.revised + mark,
        t("Confidence", "置信度") + "   " + row.confidence.toFixed(4), "",
        t("Keep yes only at confidence ≥ 0.20. On 48 fresh cases, correct answers rose from 40 to 44.",
          "置信度达到 0.20 才保留 yes。另测 48 题，答对数从 40 提到 44。"));
      else if (row.revised) lines.push(t("Explicit criteria", "写清选项后") + "   " + row.revised +
        mark, "", row.heldOut ? t("Held out. Original 69/72, revised 68/72 across three tasks.", "独立题。三个场景合计，原版 69/72，改写后 68/72。") : t("Development case. On 72 new cases the original got 69 right and the revision got 68.", "这是开发题。另测 72 道新题，原版答对 69 道，改写后答对 68 道。"));
      if (row.question.criteria) lines.push("", t("Original labels", "原始标签说明"), ...Object.entries(row.question.criteria).map(([k, v]) => k + " — " + v));
      el("output").textContent = lines.join("\n");
      el("command").textContent = row.strict ? "node examples/decisions/calibrate.mjs --details" : row.revised ? "node examples/decisions/compare.mjs --details" : "node examples/decisions/run.mjs --scenario " + task + " --lang " + lang;
    }
  }
  const choose = name => { task = name; index = 0; show(); };
  el("more").onchange = e => { index = Number(e.target.value); show(); };
  el("task").onchange = e => choose(e.target.value);
  el("local").onclick = () => { if (!local()) choose("feed"); };
  el("replay").onclick = () => { if (local()) { task = "support"; index = 1; show(); } };
  el("run").onclick = renderOutput;
  el("restore").onclick = () => { drafts.delete(key()); show(); };
  el("input").oninput = e => {
    drafts.set(key(), e.target.value);
    el("output").textContent = t("Input changed. Run to refresh.", "输入已修改，请重新运行。");
  };
  document.getElementById("lang-btn").addEventListener("click", show);
  show();
  el("frame").hidden = false;
  el("missing").hidden = true;
})();
