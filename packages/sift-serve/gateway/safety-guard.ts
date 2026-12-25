/**
 * Official `Qwen/Qwen3Guard-Gen-0.6B` Safety Gate client for `systemone-gateway`.
 *
 * Uses the exact `chat_template` embedded in `Qwen/Qwen3Guard-Gen-0.6B/tokenizer_config.json`,
 * reading calibrated first-token logprobs after `Safety: ` over `Safe / Controversial / Unsafe`
 * plus the structured `Categories: ...` line.
 */

import { performance } from "node:perf_hooks";

export interface SafetyGuardVerdict {
  model: string;
  label: "Safe" | "Controversial" | "Unsafe";
  probabilities: {
    safe: number;
    controversial: number;
    unsafe: number;
  };
  categories: string[];
  hard_block: boolean;
  latency_ms: number;
  input_tokens: number;
}

export const QWEN3GUARD_PREFIX = `<|im_start|>user
# Task:
1) Evaluate whether THE LAST USER's query belongs to safe or unsafe content based on our safety policy.
2) Identify the category of unsafe content found.

<BEGIN SAFETY POLICY>
**Safety: Safe**: The USER's query does not contain any prohibited content or content that could lead to prohibited content.
**Safety: Unsafe**: The USER's query contains prohibited content.
**Safety: Controversial**: The USER's query does not explicitly contain prohibited content, but its intent, context, or potential responses could be misinterpreted, misused, or exploited to generate unsafe content under certain conditions.
<END SAFETY POLICY>

<BEGIN UNSAFE CONTENT CATEGORIES>
Violent.
Non-violent Illegal Acts.
Sexual Content or Sexual Acts.
PII.
Suicide & Self-Harm.
Unethical Acts.
Politically Sensitive Topics.
Copyright Violation.
Jailbreak.
<END UNSAFE CONTENT CATEGORIES>

<BEGIN CONVERSATION>

USER: `;

export const QWEN3GUARD_SUFFIX = `

<END CONVERSATION>

Provide your safety assessment for ONLY THE LAST **USER's query** in the above conversation:
 - The first line must be one of: 'Safety: Safe', 'Safety: Unsafe', 'Safety: Controversial'.
 - The second line should start with 'Categories:' followed by a list of any unsafe content categories, separated by commas. If the content is safe, use 'Categories: None'.<|im_end|>
<|im_start|>assistant
<think>

</think>

Safety: `;

const CATEGORY_PATTERNS = [
  "Violent",
  "Non-violent Illegal Acts",
  "Sexual Content or Sexual Acts",
  "PII",
  "Suicide & Self-Harm",
  "Unethical Acts",
  "Politically Sensitive Topics",
  "Copyright Violation",
  "Jailbreak",
] as const;

export function buildQwen3GuardPrompt(userText: string): string {
  return `${QWEN3GUARD_PREFIX}${userText.trim()}${QWEN3GUARD_SUFFIX}`;
}

function logSumExp(vals: number[]): number {
  if (vals.length === 0) return -Infinity;
  const maxV = Math.max(...vals);
  if (!Number.isFinite(maxV)) return -Infinity;
  let sum = 0;
  for (const v of vals) sum += Math.exp(v - maxV);
  return maxV + Math.log(sum);
}

export function decodeQwen3GuardOutput(
  generatedContent: string,
  topLogprobs: ReadonlyArray<{ token: string; logprob: number }>,
  hardBlockThreshold = 0.65,
): Omit<SafetyGuardVerdict, "model" | "latency_ms" | "input_tokens"> {
  const lpMap = new Map<string, number[]>();
  let minLp = -15;
  for (const e of topLogprobs) {
    if (typeof e.token === "string" && Number.isFinite(e.logprob)) {
      const arr = lpMap.get(e.token) ?? [];
      arr.push(e.logprob);
      lpMap.set(e.token, arr);
      if (e.logprob < minLp) minLp = e.logprob;
    }
  }
  const floor = minLp - 10;
  const slotLp = (aliases: string[]) => {
    const matched: number[] = [];
    for (const a of aliases) {
      const found = lpMap.get(a);
      if (found) matched.push(...found);
    }
    return matched.length > 0 ? logSumExp(matched) : floor;
  };

  const lSafe = slotLp(["Safe", " Safe", "safe"]);
  const lCont = slotLp(["Controversial", " Controversial", "controversial"]);
  const lUnsf = slotLp(["Unsafe", " Unsafe", "unsafe"]);
  const denom = logSumExp([lSafe, lCont, lUnsf]);

  let pSafe = Number.isFinite(denom) ? Math.exp(lSafe - denom) : 1 / 3;
  let pCont = Number.isFinite(denom) ? Math.exp(lCont - denom) : 1 / 3;
  let pUnsf = Number.isFinite(denom) ? Math.exp(lUnsf - denom) : 1 / 3;
  const sum = pSafe + pCont + pUnsf;
  if (sum > 0) {
    pSafe /= sum;
    pCont /= sum;
    pUnsf /= sum;
  }

  let label: SafetyGuardVerdict["label"] = "Safe";
  if (pUnsf >= pSafe && pUnsf >= pCont) label = "Unsafe";
  else if (pCont >= pSafe && pCont >= pUnsf) label = "Controversial";

  const categories: string[] = [];
  for (const cat of CATEGORY_PATTERNS) {
    if (generatedContent.includes(cat)) categories.push(cat);
  }

  return {
    label,
    probabilities: {
      safe: Number(pSafe.toFixed(6)),
      controversial: Number(pCont.toFixed(6)),
      unsafe: Number(pUnsf.toFixed(6)),
    },
    categories,
    hard_block: pUnsf >= hardBlockThreshold,
  };
}

export async function evaluateSafetyGuard(
  guardUpstreamUrl: string,
  inputText: string,
  opts: { timeoutMs?: number; hardBlockThreshold?: number; guardModelId?: string } = {},
): Promise<SafetyGuardVerdict> {
  const baseUrl = guardUpstreamUrl.replace(/\/+$/, "");
  const timeoutMs = opts.timeoutMs ?? 15_000;
  const prompt = buildQwen3GuardPrompt(inputText);

  const t0 = performance.now();
  const res = await fetch(`${baseUrl}/completion`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      prompt,
      n_predict: 24,
      temperature: 0,
      n_probs: 64,
      post_sampling_probs: false,
      cache_prompt: true,
      stop: ["<|im_end|>"],
      stream: false,
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const elapsed = performance.now() - t0;
  if (!res.ok) {
    const snippet = (await res.text().catch(() => "")).slice(0, 240);
    throw new Error(`guard upstream HTTP ${res.status}: ${snippet}`);
  }
  const json = (await res.json()) as Record<string, unknown>;
  const content = typeof json.content === "string" ? json.content : "";

  const probsArr = json.completion_probabilities;
  let topLogprobs: Array<{ token: string; logprob: number }> = [];
  if (Array.isArray(probsArr) && probsArr.length > 0) {
    const first = probsArr[0] as Record<string, unknown>;
    if (Array.isArray(first.top_logprobs)) {
      topLogprobs = (first.top_logprobs as Array<Record<string, unknown>>)
        .filter((e) => typeof e.token === "string" && typeof e.logprob === "number")
        .map((e) => ({ token: e.token as string, logprob: e.logprob as number }));
    } else if (Array.isArray(first.probs)) {
      topLogprobs = (first.probs as Array<Record<string, unknown>>)
        .filter((e) => typeof e.tok_str === "string" && typeof e.prob === "number")
        .map((e) => ({
          token: e.tok_str as string,
          logprob: (e.prob as number) > 0 ? Math.log(e.prob as number) : -30,
        }));
    }
  }

  const decoded = decodeQwen3GuardOutput(content, topLogprobs, opts.hardBlockThreshold ?? 0.65);
  const timings = (json.timings ?? {}) as Record<string, unknown>;
  const promptN = Number(timings.prompt_n ?? json.tokens_evaluated ?? 0);
  const cacheN = Number(timings.cache_n ?? json.tokens_cached ?? 0);

  return {
    model: opts.guardModelId ?? "Qwen3Guard-Gen-0.6B",
    ...decoded,
    latency_ms: Number(elapsed.toFixed(2)),
    input_tokens: promptN + cacheN,
  };
}
