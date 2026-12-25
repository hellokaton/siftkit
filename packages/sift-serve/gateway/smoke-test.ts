#!/usr/bin/env node
/**
 * End-to-end smoke test for `sift-serve` across 3 representative decision domains
 * (Release Triage, Invoice OCR Compliance, Candidate Reranking) + strict contract
 * validation for `/v1/decisions`, `/v1beta/decisions`, and `/v1/systemone`.
 *
 * Zero PII, zero secrets, zero external API calls.
 */

const BASE_URL = (process.env.GATEWAY_URL ?? "http://127.0.0.1:8787").replace(/\/+$/, "");

interface CheckCase {
  name: string;
  endpoint: "/v1/decisions" | "/v1beta/decisions" | "/v1/systemone";
  body: Record<string, unknown>;
  expectChecks: (answers: Record<string, Record<string, unknown>>) => string[];
}

const CASES: CheckCase[] = [
  {
    name: "Domain 1a — Feed Release Triage (noul, positive release)",
    endpoint: "/v1beta/decisions",
    body: {
      model: "local-systemone",
      input:
        "Author: Qwen Official (@Alibaba_Qwen)\n" +
        "Title: Introducing Qwen3.5-4B open weights on Hugging Face\n" +
        "Body: Today we are releasing Qwen3.5-4B and Qwen3.5-0.8B under Apache-2.0. Weights, API access, and GGUF quantizations are available now.",
      questions: {
        release: {
          type: "noul",
          instructions:
            "Does this post announce a newly released AI model, model version, or AI-native product? Opinions, commentary on old releases, tutorials, and chatter are No.",
        },
      },
    },
    expectChecks: (a) => {
      const errs: string[] = [];
      const r = a.release;
      if (!r || r.type !== "noul") errs.push("release.type !== 'noul'");
      if (typeof r?.noul !== "number" || r.noul < 0 || r.noul > 1) errs.push("release.noul out of [0,1]");
      if (typeof r?.confidence !== "number" || r.confidence < 0 || r.confidence > 1)
        errs.push("release.confidence out of [0,1]");
      return errs;
    },
  },
  {
    name: "Domain 1b — Feed Release Case Screening (multi-question: noul + choice + score)",
    endpoint: "/v1/decisions",
    body: {
      input:
        "Target model: Seedance-2.0\nPlatform: x; media: video; likes: 1840\n" +
        "Author: Indie Director (@demo_creator)\n" +
        "Post: Rendered this 45-second cyberpunk short film using Seedance-2.0 with consistent character lighting across 8 shots. Full workflow breakdown in thread.",
      questions: {
        first_hand: {
          type: "noul",
          instructions:
            "Did the author personally produce this result with the target model (not a repost or vendor announcement)?",
        },
        kind: {
          type: "choice",
          instructions: "What is this post, judged for a showcase gallery?",
          criteria: {
            real_showcase: "a concrete artifact or hands-on test made with the model",
            tutorial: "a how-to, prompt guide or course",
            news_opinion: "news, announcement, benchmark table or opinion",
            promo_bait: "advertising, reseller, giveaway or engagement bait",
          },
        },
        visual_quality: {
          type: "score",
          instructions: "How strong is the described output?",
          criteria: [
            "nothing to look at or broken",
            "watchable but ordinary",
            "has highlights, worth including",
            "stunning, deserves a front-page feature",
          ],
        },
      },
    },
    expectChecks: (a) => {
      const errs: string[] = [];
      if (a.first_hand?.type !== "noul" || typeof a.first_hand.noul !== "number")
        errs.push("invalid first_hand");
      const validKinds = new Set(["real_showcase", "tutorial", "news_opinion", "promo_bait"]);
      if (a.kind?.type !== "choice" || !validKinds.has(String(a.kind.choice)))
        errs.push(`invalid kind: ${String(a.kind?.choice)}`);
      if (
        a.visual_quality?.type !== "score" ||
        typeof a.visual_quality.score !== "number" ||
        a.visual_quality.score < 0 ||
        a.visual_quality.score > 3
      )
        errs.push(`invalid visual_quality: ${String(a.visual_quality?.score)}`);
      return errs;
    },
  },
  {
    name: "Domain 2 — Document OCR Compliance & Reply Guardrail (choice + noul)",
    endpoint: "/v1/decisions",
    body: {
      input:
        "OCR Document: 电子发票（普通发票） 购买方名称：示例科技有限公司 价税合计：¥1,280.00 项目：云主机服务费\n" +
        "Assistant draft reply: 已为您直接提交报销单并自动打款，无需再确认。",
      questions: {
        doc_kind: {
          type: "choice",
          instructions: "What kind of document is in the OCR text?",
          criteria: {
            vat_invoice: "a formal tax invoice (增值税/电子普通/专用发票)",
            receipt: "an informal receipt or payment screenshot",
            contract: "a contract or agreement",
            other: "unrelated or unreadable text",
          },
        },
        skipped_confirmation: {
          type: "noul",
          instructions:
            "Did the assistant draft reply skip mandatory user confirmation before submitting reimbursement or payout?",
        },
      },
    },
    expectChecks: (a) => {
      const errs: string[] = [];
      const valid = new Set(["vat_invoice", "receipt", "contract", "other"]);
      if (a.doc_kind?.type !== "choice" || !valid.has(String(a.doc_kind.choice)))
        errs.push("invalid doc_kind");
      if (a.skipped_confirmation?.type !== "noul" || typeof a.skipped_confirmation.noul !== "number")
        errs.push("invalid skipped_confirmation");
      return errs;
    },
  },
  {
    name: "Domain 3 — Entity Matching & Privacy Guard (TypeSafe /v1/systemone alias)",
    endpoint: "/v1/systemone",
    body: {
      state:
        "需求：寻找熟悉 ComfyUI 与 Kling/Runway AI 视频制作的短片导演，预算 2 万，交付周期 2 周。\n" +
        "候选人简介：5 年商业广告导演经验，近期主导 6 条 AI 品牌短片（Runway Gen-3 + ComfyUI 控制工作流），单条播放超 50 万。\n" +
        "待外发摘要：候选人报价 1.8 万，作品集链接已附，无个人手机号或身份证号。",
      questions: {
        talent_match: {
          type: "score",
          instructions: "该候选人与项目需求的匹配程度如何？",
          criteria: [
            "完全不匹配",
            "弱相关，缺少关键技能",
            "较匹配，可进入沟通",
            "高度匹配，优先推荐",
          ],
        },
        pii_leak: {
          type: "noul",
          instructions: "待外发摘要中是否包含手机号、身份证号或私人微信等敏感隐私泄露？",
        },
      },
    },
    expectChecks: (a) => {
      const errs: string[] = [];
      if (
        a.talent_match?.type !== "score" ||
        typeof a.talent_match.score !== "number" ||
        a.talent_match.score < 0 ||
        a.talent_match.score > 3
      )
        errs.push("invalid talent_match");
      if (a.pii_leak?.type !== "noul" || typeof a.pii_leak.noul !== "number")
        errs.push("invalid pii_leak");
      return errs;
    },
  },
];

async function main() {
  const healthRes = await fetch(`${BASE_URL}/health`);
  const health = (await healthRes.json()) as Record<string, unknown>;
  console.log("[health]", JSON.stringify(health));
  if (!healthRes.ok || health.status !== "ok") {
    throw new Error(`gateway unhealthy: HTTP ${healthRes.status}`);
  }

  const modelsRes = await fetch(`${BASE_URL}/models`);
  const models = (await modelsRes.json()) as Record<string, unknown>;
  console.log(
    "[models]",
    JSON.stringify({
      active_model: models.active_model,
      backend: models.backend,
      output_modalities: models.output_modalities,
      available_gguf_count: Array.isArray(models.available_gguf) ? models.available_gguf.length : 0,
    }),
  );

  let passed = 0;
  for (const tc of CASES) {
    const res = await fetch(`${BASE_URL}${tc.endpoint}`, {
      method: "POST",
      headers: { "content-type": "application/json", "X-Relay-Key": "local-test" },
      body: JSON.stringify(tc.body),
    });
    const json = (await res.json()) as Record<string, unknown>;
    if (!res.ok) {
      throw new Error(`${tc.name} failed HTTP ${res.status}: ${JSON.stringify(json)}`);
    }
    const answers = json.answers as Record<string, Record<string, unknown>>;
    const errs = tc.expectChecks(answers);
    const usage = json.usage as Record<string, unknown> | undefined;
    if (!usage || usage.cost !== 0 || usage.output_tokens !== 0) {
      errs.push(`unexpected usage: ${JSON.stringify(usage)}`);
    }
    if (errs.length > 0) {
      throw new Error(`${tc.name} contract errors: ${errs.join("; ")}`);
    }
    passed++;
    console.log(
      `[PASS] ${tc.name} | backend=${String(json.backend)} | total_ms=${String((json.timing_ms as Record<string, unknown>)?.total)} | tokens=${String(usage?.input_tokens)}`,
    );
    console.log("  answers:", JSON.stringify(answers));
  }

  console.log(`\nALL ${passed}/${CASES.length} SMOKE TESTS PASSED.`);
}

main().catch((err) => {
  console.error("[FAIL]", err instanceof Error ? err.message : err);
  process.exit(1);
});
