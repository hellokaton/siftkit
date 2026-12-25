#!/usr/bin/env node
/**
 * Example 02: Multi-Platform Social Post (X / Xiaohongshu / WeChat MP) & Livestream Quality Scoring
 *
 * Run offline demo:  node examples/02_social_post_and_quality.ts --demo
 * Run against live:  SIFT_URL=http://127.0.0.1:8787 node examples/02_social_post_and_quality.ts
 */

import { createServer } from "node:http";
import { CascadeRouter } from "../src/index.ts";

const POSTS = [
  {
    platform: "xiaohongshu" as const,
    authorFollowerTier: "micro_1k_10k" as const,
    metricsSummary: "likes=420, collects=610, comments=48 (8.5x above author-tier median)",
    title: "单文件跑通本地 ComfyUI + Flux 批量换背景工作流（附完整节点 JSON）",
    text: "整理了三天实测踩坑：用 12GB 显存跑 1024 分辨率不爆显存的三个关键节点参数、光影融合蒙版写法，全部开源在仓库里直接导入即可复现。",
  },
  {
    platform: "x" as const,
    authorFollowerTier: "macro_>100k" as const,
    metricsSummary: "likes=310, retweets=28, views=95,000 (0.3x author-tier baseline)",
    text: "AI is changing EVERYTHING in 2027. Most devs have no idea what's coming. Comment 'AGENT' and follow + RT so I can DM you my $199 prompt pack!",
  },
  {
    platform: "livestream" as const,
    authorFollowerTier: "mid_10k_100k" as const,
    metricsSummary: "avg_watch_min=34.2, completion_rate=61%, qa_questions=42",
    title: "社区晚间直播复盘：从零训练 30KB 极小决策树替代正则",
    text: "直播 75 分钟现场演示了特征抽取、样本时间切分防穿越、int16 叶子量化与 Node.js 零依赖编译，观众跟着跑通了两个真实仓库的基准测试。",
  },
];

async function startDemoServer() {
  const srv = createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(Buffer.from(c));
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    const txt = String(body.input ?? "");
    const isBait = /Comment 'AGENT'|prompt pack/i.test(txt);
    const isTutorial = /完整节点|直播复盘/.test(txt);

    res.writeHead(200, { "content-type": "application/json" });
    res.end(
      JSON.stringify({
        model: "SiftJev-4B (demo)",
        answers: {
          category: {
            type: "choice",
            choice: isBait ? "promo" : isTutorial ? "tutorial" : "showcase",
            confidence: 0.91,
          },
          quality: {
            type: "score",
            score: isBait ? 0.12 : 2.75,
            confidence: 0.88,
          },
          isPromoOrBait: {
            type: "noul",
            noul: isBait ? 0.98 : 0.03,
            confidence: 0.97,
          },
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
      escalationPolicy: "none",
    });

    for (const post of POSTS) {
      const res = await router.classifyAndScorePost(post);
      console.log(`\n=== [${post.platform}] ${post.title ?? post.text.slice(0, 48)} ===`);
      if (res.status === "ok") {
        console.log({
          category: res.answers.category.choice,
          qualityScore_0_to_3: Number(res.answers.quality.score.toFixed(2)),
          isPromoOrBaitProb: Number(res.answers.isPromoOrBait.noul.toFixed(3)),
          tierUsed: res.trace.tierUsed,
          costUsd: res.costUsd,
        });
      }
    }
  } finally {
    if (demo) await demo.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
