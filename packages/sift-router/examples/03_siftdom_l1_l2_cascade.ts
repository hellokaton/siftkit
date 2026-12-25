#!/usr/bin/env node
/**
 * Example 03: Two-Tier L1 (`siftdom` CPU <5 ms) -> L2 (`SiftJev-4B` Local Gateway) Cascade
 * Run demo: node examples/03_siftdom_l1_l2_cascade.ts --demo
 */
import { createServer } from "node:http";
import { extractSync } from "../../siftdom/src/index.ts";
import { CascadeRouter, choice, createXtractL1Plugin, noul } from "../src/index.ts";

async function main() {
  const demo = process.argv.includes("--demo");
  let mockServer: ReturnType<typeof createServer> | null = null;
  let baseUrl = process.env.SIFT_URL ?? "http://127.0.0.1:8787";

  if (demo) {
    mockServer = createServer((_req, res) => {
      res.setHeader("content-type", "application/json");
      res.end(
        JSON.stringify({
          model: "SiftJev-4B (demo)",
          answers: {
            isRelease: { type: "noul", noul: 0.96, confidence: 0.96 },
            topic: { type: "choice", choice: "open_weights", confidence: 0.93 },
          },
          usage: { input_tokens: 180, output_tokens: 0, cost: 0 },
        }),
      );
    });
    await new Promise<void>((r) => mockServer!.listen(0, "127.0.0.1", () => r()));
    const addr = mockServer.address();
    baseUrl = `http://127.0.0.1:${typeof addr === "object" && addr ? addr.port : 8787}`;
  }

  try {
    const router = new CascadeRouter({
      tier2: { baseUrl },
      safetyGate: { enabled: false },
      escalationPolicy: "human_review",
    });
    const htmlGate = createXtractL1Plugin(extractSync);

    const pricingTrap = "<html><head><title>Pricing - SaaS</title></head><body><nav>Home | Pricing | Login</nav><div>Pro $29/mo</div></body></html>";
    const r1 = await router.decide(
      pricingTrap,
      { isRelease: noul("Does this announce an open-weight model release?") },
      { l1Plugin: htmlGate, l1Context: { html: pricingTrap, url: "https://saas.example.com/pricing" } },
    );
    console.log("1. Non-article pricing trap (L1 short-circuited at $0):", {
      status: r1.status,
      tierUsed: r1.trace.tierUsed,
      l1Label: r1.l1Label,
    });

    const blogHtml = `<html><head><title>Announcing SiftJev-4B Open Calibration Weights</title></head>
      <body><article><h1>Announcing SiftJev-4B Open Calibration Weights</h1>
      <p>Today we are open-sourcing a single-prefill calibrated 4B decision checkpoint trained with Brier and Ranked Probability Score losses for fast zero-egress classification and conformal routing.</p>
      <p>Quantized GGUF weights run locally on consumer Vulkan iGPUs and Apple Silicon in ~600 ms per multi-question batch with zero autoregressive decoding overhead.</p>
      </article></body></html>`;
    const r2 = await router.decide(
      blogHtml,
      {
        isRelease: noul("Does this announce an open-weight model release?"),
        topic: choice("Primary release category?", {
          open_weights: "Open-weight model or checkpoint release",
          saas_update: "Commercial SaaS pricing or dashboard update",
        }),
      },
      { l1Plugin: htmlGate, l1Context: { html: blogHtml, url: "https://blog.example.com/2026/12/siftjev-release" } },
    );
    console.log("2. Real article passed L1 -> decided by L2:", {
      status: r2.status,
      tierUsed: r2.trace.tierUsed,
      costUsd: r2.trace.costUsd,
    });
  } finally {
    if (mockServer) mockServer.close();
  }
}

main();
