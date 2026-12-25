#!/usr/bin/env node
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import { extractSync } from "../../siftdom/src/index.ts";
import {
  CascadeRouter,
  calibrateMondrianBinaryConformal,
  calibrateSplitConformal,
  choice,
  conformalPredictionSet,
  createXtractL1Plugin,
  noul,
  score,
} from "../src/index.ts";

function listen(s: Server): Promise<number> {
  return new Promise((resolve) => s.listen(0, "127.0.0.1", () => {
    const a = s.address();
    resolve(typeof a === "object" && a ? a.port : 0);
  }));
}

async function main() {
  // 1. Split Conformal (LAC + Mondrian) invariants (n >= 19 so finite-sample ceil((n+1)*(1-alpha)) <= n)
  const valLac = Array.from({ length: 12 }, (_, i) => ({
    probs: i % 3 === 0 ? [0.92, 0.05, 0.03] : i % 3 === 1 ? [0.04, 0.91, 0.05] : [0.06, 0.06, 0.88],
    labelIndex: i % 3,
  }));
  const cal = calibrateSplitConformal(valLac, 0.1);
  assert.deepEqual(conformalPredictionSet([0.95, 0.03, 0.02], cal.qHat), [0]);
  assert.equal(conformalPredictionSet([0.34, 0.33, 0.33], cal.qHat).length, 0); // OOD empty-set abstention

  const valMond = [
    ...Array.from({ length: 20 }, () => ({ posProb: 0.02, label: 0 as const })),
    ...Array.from({ length: 20 }, (_, i) => ({ posProb: i === 0 ? 0.22 : 0.88, label: 1 as const })),
  ];
  const mond = calibrateMondrianBinaryConformal(valMond, { alphaNeg: 0.1, alphaPos: 0.05 });
  assert.ok(mond.tLow <= 0.25, "Mondrian positive coverage must protect rare positives");

  // 2. Full 3-tier router + siftdom L1 + safety guard + USD budget cap
  let t2Hits = 0;
  let t3Hits = 0;
  const mockT2 = createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      res.setHeader("content-type", "application/json");
      if (req.url === "/v1/moderation") {
        const p = JSON.parse(body);
        const unsafe = String(p.input).includes("BLOCK_ME");
        res.end(JSON.stringify({
          safety: {
            model: "Qwen3Guard-Gen-0.6B-Q8_0",
            label: unsafe ? "Unsafe" : "Safe",
            hard_block: unsafe,
            probabilities: unsafe
              ? { safe: 0.01, controversial: 0.0, unsafe: 0.99 }
              : { safe: 0.99, controversial: 0.0, unsafe: 0.01 },
            categories: unsafe ? ["Violent"] : [],
            latency_ms: 2,
          },
        }));
        return;
      }
      t2Hits++;
      const p = JSON.parse(body);
      const gray = String(p.input).includes("AMBIGUOUS");
      res.end(JSON.stringify({
        model: "SiftJev-4B-Q4_K_M",
        answers: {
          ok: { type: "noul", noul: gray ? 0.51 : 0.96, confidence: gray ? 0.51 : 0.96 },
        },
        usage: { input_tokens: 64, output_tokens: 0, cost: 0 },
      }));
    });
  });

  const mockT3 = createServer((_req, res) => {
    t3Hits++;
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({
      model: "cloud-fallback",
      answers: { ok: { type: "noul", noul: 0.91, confidence: 0.91 } },
      usage: { input_tokens: 64, cost: 0.05 },
    }));
  });

  const p2 = await listen(mockT2);
  const p3 = await listen(mockT3);

  try {
    const router = new CascadeRouter({
      tier2: { baseUrl: `http://127.0.0.1:${p2}` },
      safetyGate: { enabled: true, baseUrl: `http://127.0.0.1:${p2}` },
      tier3: {
        provider: "gemini-relay",
        baseUrl: `http://127.0.0.1:${p3}`,
        apiKey: "dummy-test-key",
        budget: { dailyCapUsd: 0.05 },
      },
      escalationPolicy: "cloud",
    });

    // L1 short-circuit via siftdom
    const trapHtml = "<html><head><title>Login</title></head><body><nav>Home | Login | Sign Up</nav></body></html>";
    const rL1 = await router.decide(
      trapHtml,
      { ok: noul("Publish?") },
      { l1Plugin: createXtractL1Plugin(extractSync), l1Context: { html: trapHtml, url: "https://example.com/login" } },
    );
    assert.equal(rL1.status, "short_circuited");
    assert.equal(t2Hits, 0);

    // Safety hard-block
    const rBlk = await router.moderateContent("BLOCK_ME unsafe payload");
    assert.equal(rBlk.action, "block");

    // Confident L2 ($0)
    const rL2 = await router.decide("Clean technical release note", { ok: noul("Publish?") });
    assert.equal(rL2.status, "ok");
    assert.equal(rL2.trace.tierUsed, "L2_LOCAL");
    assert.equal(t3Hits, 0);

    // Gray-zone -> Tier 3 cloud ($0.05 <= $0.06 cap)
    const rT3 = await router.decide("AMBIGUOUS borderline item 1", { ok: noul("Publish?") });
    assert.equal(rT3.trace.tierUsed, "L3_CLOUD");
    assert.equal(t3Hits, 1);

    // Second gray-zone item exceeds $0.06 daily cap -> graceful L2 + needsHumanReview
    const rCap = await router.decide("AMBIGUOUS borderline item 2", { ok: noul("Publish?") });
    assert.equal(rCap.trace.tierUsed, "L2_LOCAL");
    assert.equal(rCap.trace.needsHumanReview, true);
    assert.equal(t3Hits, 1);

    console.log(JSON.stringify({ package: "sift-router", status: "ALL_PASSED" }));
  } finally {
    mockT2.close();
    mockT3.close();
  }
}

main();
