# Agent Quickstart Guide (`siftkit`)

Designed to be pasted into **Claude Code, Codex, Cursor, Windsurf, OpenCode, or any coding agent**.
Machine-readable summary: [`https://siftkit.hellokaton.me/llms.txt`](https://siftkit.hellokaton.me/llms.txt)

## Copy-Paste Prompt

```text
Read https://siftkit.hellokaton.me/llms.txt and integrate siftkit into this project:
- For HTML article / date / Markdown / trap extraction: install `siftdom` from npm (0 runtime deps, full .d.ts types).
- For calibrated noul / choice / score routing with budget caps: install `sift-router` from npm (0 runtime deps, full .d.ts types).
- Keep deterministic checks (URLs, regexes, arithmetic, dates) in code, keep high-stakes actions behind explicit user confirmation, and verify with a real smoke test on actual inputs.
```

## Choose the Right Tier

| Need | Use | Runtime & Cost |
| :--- | :--- | :--- |
| Extract article body, Markdown, title, `publishedAt`, `isArticle` from HTML | `npm install siftdom` | `65.67 KB` gz, `0` deps, `~2.7–5.3 ms` CPU, `$0` |
| Route closed judgments (`noul` / `choice` / `score`) with conformal abstention & daily USD cap | `npm install sift-router` | Pure TS, `0` deps, Node / Bun / Workers |
| Compile a narrow classification task (`40–50` seeds) into `<10 KB` pure TS | `packages/sift-compile` (Python CLI → TS) | `6.4–7.6 KB` gz output, `~6–74 µs` CPU, `$0` |
| Run a local open-semantic System-1 decision gateway | `packages/sift-serve` + `hellokaton/SiftJev-4B-GGUF` | Vulkan / Metal / CUDA / CPU, `0` output tokens, `$0` API |

## Minimal Verified Snippets

### 1. HTML Extraction (`siftdom`)

```ts
import { extractSync } from "siftdom";

const res = extractSync(html, {
  url: "https://example.com/post",
  formats: ["text", "markdown"],
});

if (!res.isArticle) {
  // Non-article trap page (92.21% specificity on locked blind trap suite).
  // Inspect res.bodyText carefully before dropping if you need pricing/directory text.
}
```

### 2. Calibrated Decision Cascade (`sift-router`)

```ts
import { CascadeRouter, choice, noul } from "sift-router";

const router = new CascadeRouter({
  tier2: { baseUrl: process.env.SIFT_URL ?? "http://127.0.0.1:8787" },
  safetyGate: { enabled: true },
  tier3: {
    provider: "gemini-relay",
    baseUrl: process.env.DECISION_FALLBACK_URL,
    apiKey: process.env.DECISION_FALLBACK_KEY, // omit for zero-egress human_review
    budget: { caller: "my-app", dailyCapUsd: 0.2 },
  },
});

const out = await router.decide(message, {
  team: choice("Owning team", {
    billing: "Invoices, refunds, payment failures",
    engineering: "Bugs, outages, SDK errors",
    sales: "Enterprise quotes, security reviews",
  }),
  cancelBooking: noul("Is the user explicitly requesting cancellation now?"),
});

if (out.status === "ok" && out.answers.cancelBooking.noul) {
  // High-stakes action: always ask the user to confirm before executing.
}
```

### 3. Strict Single-Pass QA Grounding Cutoff

On 48 unseen EN/ZH evidence-grounding items, requiring `confidence >= 0.20` before accepting `"yes"` lifted accuracy from `40/48` (`83.3%`) to `44/48` (`91.7%`) with zero extra inference calls (`falseYes: 6 → 1`, `falseNo: 2 → 3`). Reproduce:

```sh
node examples/decisions/calibrate.mjs --details
```

## Guardrails for Agents

1. **Always check exact facts in code** — never ask a 4B single-prefill model to do arithmetic (`10 - 3`), regex URL matching, or exact date diffs.
2. **Never auto-execute irreversible actions** (cancel booking, refund, delete) solely from a classifier label — keep explicit confirmation.
3. **Never add site-specific selector hacks** when tuning `siftdom`.
4. **Always test changes on unseen held-out items** — prompt tweaks often fix dev errors while introducing regressions (`holdout: 69/72 → 68/72`).
5. **Know the honest gaps**: `siftdom` trails Defuddle on WCXB EN body (`0.8961` vs `0.9252`) and webxtract on WCXB title (`0.9425` vs `0.9565`); `SiftJev-4B` is text-only (no vision projector).
