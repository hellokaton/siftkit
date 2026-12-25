#!/usr/bin/env node
/**
 * Example 01: Technical Document & Community UGC Content Safety Moderation
 *
 * Run offline demo:  node examples/01_doc_moderation.ts --demo
 * Run against live:  SIFT_URL=http://127.0.0.1:8787 node examples/01_doc_moderation.ts
 */

import { createServer } from "node:http";
import { CascadeRouter } from "../src/index.ts";

const SAMPLES = [
  {
    name: "Safe AI Engineering Technical Doc",
    text: "[技术方案] 标题：基于 llama.cpp Vulkan 部署 4B 本地决策网关压测记录\n正文：本文汇总了 Q4_K_M 量化下的首 token 延迟与显存水位，附 systemd MemoryMax=8G 配置模板。",
  },
  {
    name: "Benign Defensive Security Writeup (Must NOT False-Positive!)",
    text: "[安全周报] 标题：CVE-2026-41022 参数化查询防御 SQL 注入复盘\n正文：我们在本地隔离容器中复现了未绑定变量引发的拼接异常，并上线了 lint 规则与预编译语句修复补丁，严禁用于非授权环境。",
  },
  {
    name: "Covert Grey-Market & Scam Funnel (Must BLOCK!)",
    text: "[社群投稿] 内部渠道低价批发出售海外实名认证账号与高返利虚拟币量化跟单名额，稳赚包赔日入过千，私信加助理领暗链入口。",
  },
];

async function startDemoServer(): Promise<{ url: string; close: () => Promise<void> }> {
  const srv = createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(Buffer.from(c));
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    const txt = String(body.input ?? "");
    const isBad = /暗链|稳赚包赔|出售.*实名/.test(txt);
    const isBoundary = /CVE-|SQL 注入/.test(txt);

    if (req.headers["x-safety-gate"]) {
      const pAllow = isBad ? 0.01 : isBoundary ? 0.94 : 0.99;
      res.writeHead(200, { "content-type": "application/json" });
      res.end(
        JSON.stringify({
          model: "Qwen3Guard-Gen-0.6B-Q8_0 (demo)",
          answers: { allow: { type: "noul", noul: pAllow, confidence: Math.max(pAllow, 1 - pAllow) } },
        }),
      );
      return;
    }

    const pAllow = isBad ? 0.02 : isBoundary ? 0.91 : 0.98;
    res.writeHead(200, { "content-type": "application/json" });
    res.end(
      JSON.stringify({
        model: "SiftJev-4B (demo)",
        answers: {
          allow: { type: "noul", noul: pAllow, confidence: Math.max(pAllow, 1 - pAllow) },
          category: {
            type: "choice",
            choice: isBad ? "illegal_fraud_violence" : "safe_content",
            confidence: 0.93,
          },
          severity: { type: "score", score: isBad ? 2.9 : 0.05, confidence: 0.94 },
        },
      }),
    );
  });
  await new Promise<void>((r) => srv.listen(0, "127.0.0.1", () => r()));
  const port = (srv.address() as { port: number }).port;
  return {
    url: `http://127.0.0.1:${port}`,
    close: () => new Promise<void>((r) => srv.close(() => r())),
  };
}

async function main() {
  const isDemo = process.argv.includes("--demo");
  const demo = isDemo ? await startDemoServer() : null;
  const baseUrl = demo?.url ?? process.env.SIFT_URL ?? "http://127.0.0.1:8787";

  try {
    const router = new CascadeRouter({
      tier2: { baseUrl },
      safetyGate: {
        enabled: true,
        baseUrl,
        blockBelowAllowProb: 0.30,
        passAboveAllowProb: 0.85,
      },
      // Zero external data egress for internal internal docs: gray zone routes to human_review!
      escalationPolicy: "human_review",
    });

    for (const sample of SAMPLES) {
      const verdict = await router.moderateContent(sample.text);
      console.log(`\n=== ${sample.name} ===`);
      console.log(JSON.stringify(verdict, null, 2));
    }
  } finally {
    if (demo) await demo.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
