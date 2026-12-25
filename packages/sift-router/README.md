# sift-router

Zero-dependency 3-tier calibrated decision cascade SDK (`noul` / `choice` / `score`) with Split Conformal & Mondrian gating, optional `Qwen3Guard-0.6B` safety checks, and daily USD budget circuit breakers.

## Usage

```ts
import { CascadeRouter, choice, noul } from "./src/index.ts";

const router = new CascadeRouter({
  tier2: { baseUrl: "http://127.0.0.1:8088" },
  safetyGate: { enabled: true },
  tier3: {
    provider: "gemini-relay",
    budget: { caller: "my-app", dailyCapUsd: 0.2 },
  },
});

const out = await router.decide("Invoice #8821 was double-paid.", {
  team: choice("Owning team", { billing: "Invoices/refunds", engineering: "Bugs/outages" }),
  urgent: noul("Money discrepancy or downtime?"),
});
```

## Examples & Tests

See [`examples/`](examples/) (all support `--demo` offline) and run:

```bash
node ./tests/router.test.ts
```
