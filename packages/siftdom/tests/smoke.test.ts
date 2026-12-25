#!/usr/bin/env node
import assert from "node:assert/strict";
import { MODEL_VERSION, extractSync } from "../src/index.ts";

assert.equal(MODEL_VERSION, "siftdom-2.0.0");

// 1. Bilingual article extraction + date + title + markdown
const articleHtml = `<!doctype html>
<html lang="zh-CN">
<head>
  <title>深入解析两阶段量化 GBDT 网页正文提取架构 - 技术博客</title>
  <meta property="article:published_time" content="2026-12-20T09:30:00Z" />
</head>
<body>
  <header><nav><a href="/">首页</a> | <a href="/pricing">定价</a> | <a href="/login">登录</a></nav></header>
  <main>
    <article>
      <h1>深入解析两阶段量化 GBDT 网页正文提取架构</h1>
      <p>在现代 AI 应用的数据管道中，网页正文提取往往成为延迟和噪声瓶颈。传统无头浏览器或大型 DOM 解析库不仅体积庞大，而且容易把侧边栏推荐、页脚版权以及登录弹窗混入正文。</p>
      <p>通过将第一阶段单块特征树与第二阶段邻域上下文树堆叠，并结合一维维特比动态规划平滑，我们可以在不到 5 毫秒的纯 CPU 时间内获得干净的 Markdown 正文与精准的发布日期。</p>
      <p>这套零依赖纯 TypeScript 实现压缩后仅 65.67 KB，可在 Node.js、Bun 以及边缘 Serverless 环境中直接运行，无需加载任何外部 DOM 依赖库。</p>
    </article>
  </main>
  <footer><p>Copyright 2026 Example Tech Blog. All rights reserved.</p></footer>
</body>
</html>`;

const art = extractSync(articleHtml, {
  url: "https://blog.example.com/2026/12/quantized-gbdt-dom-extraction",
  formats: ["text", "markdown"],
});
assert.equal(art.modelVersion, "siftdom-2.0.0");
assert.equal(art.isArticle, true, "Expected real article HTML to classify as isArticle=true");
assert.ok(art.title?.includes("GBDT"), "Expected extracted title to contain GBDT");
assert.equal(art.publishedAt?.slice(0, 10), "2026-12-20");
assert.ok(art.bodyText?.includes("维特比动态规划"), "Expected bodyText to contain core paragraph");
assert.ok(art.markdown?.includes("维特比动态规划"), "Expected markdown to contain core paragraph");
assert.ok(!art.bodyText?.includes("All rights reserved"), "Expected footer boilerplate to be stripped");

// 2. Non-article SaaS pricing/navigation trap rejection
const trapHtml = `<!doctype html>
<html>
<head><title>Pricing & Plans - Acme Cloud</title></head>
<body>
  <nav><a href="/">Home</a><a href="/features">Features</a><a href="/pricing">Pricing</a><a href="/signup">Sign Up</a></nav>
  <section>
    <div>Starter $9/mo — Sign Up</div>
    <div>Pro $29/mo — Start Free Trial</div>
    <div>Enterprise — Contact Sales</div>
  </section>
</body>
</html>`;

const trap = extractSync(trapHtml, { url: "https://acme.example.com/pricing" });
assert.equal(trap.isArticle, false, "Expected pricing page trap to classify as isArticle=false");

console.log(JSON.stringify({ package: "siftdom", version: MODEL_VERSION, status: "SMOKE_PASSED" }));
