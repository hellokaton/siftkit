#!/usr/bin/env node
/**
 * sift-serve — Local System-1 Decision & Safety Gateway — V2 Multi-Model & Safety-Gated.
 *
 * Exposes calibrated `noul / choice / score` & Content Safety endpoints:
 *   - POST /v1beta/decisions  (100% drop-in compatible with `gemini-decisions.ts`)
 *   - POST /v1/decisions      (clean v1 alias, supports optional `safety_gate: true | "always"` & `backend_alias`)
 *   - POST /v1/systemone      (TypeSafe / llama.cpp System One compatible)
 *   - POST /v1/moderation     (dedicated fast `Qwen3Guard-Gen-0.6B` tri-tier Safe/Controversial/Unsafe + 9-category compliance check)
 *   - POST /v1/safety         (alias of `/v1/moderation`)
 *   - GET  /health            (gateway + generalist upstreams + optional safety-guard upstream + RSS status)
 *   - GET  /models            (upstream model metadata + safety guard status + local GGUF inventory)
 *   - GET  /v1/models         (alias)
 *   - GET/POST /lora-adapters (dynamic LoRA adapter inspection/scaling)
 *
 * Pluggable backend modes (auto-detected per upstream `llama-server /v1/models`):
 *   - `native-systemone`: forwards directly to `llama-server /v1/systemone` (`Kev-4B`, `Laya`).
 *   - `choice-token-logprobs`: single-prefill `n_predict=1` + `n_probs=128` via
 *     `llama-server /completion` with `cache_prompt=true` on any causal GGUF
 *     (`Qwen3.5-0.8B/4B/9B`, `MiniCPM5-15B-A2.5B`, or fine-tuned `SiftJev-4B` GGUF / LoRA).
 *
 * Multi-model & Safety-Gate routing:
 *   - Primary upstream: `LLAMA_UPSTREAM_URL` (default `http://127.0.0.1:8788`)
 *   - Optional extra named upstreams: `LLAMA_BACKENDS_JSON='{"fast":"http://127.0.0.1:8788","strong":"http://127.0.0.1:8790"}'`
 *     (selected via request `"model"` or `"backend_alias"` if matching a named key; otherwise defaults to primary!)
 *   - Optional `Qwen3Guard-Gen-0.6B` companion upstream: `GUARD_UPSTREAM_URL` (e.g. `http://127.0.0.1:8789`).
 */

import { readdirSync, statSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import {
  type DecisionAnswer,
  type DecisionQuestion,
  type PromptFormat,
  type TopLogprobEntry,
  buildQuestionPrompt,
  computeSlotProbabilities,
  decodeAnswerFromProbabilities,
  normalizeInput,
  normalizeNativeSystemOneAnswer,
} from "./prompt-format.ts";
import { type SafetyGuardVerdict, evaluateSafetyGuard } from "./safety-guard.ts";

const HOST = process.env.GATEWAY_HOST ?? "127.0.0.1";
const PORT = Number(process.env.GATEWAY_PORT ?? "8787");
const PRIMARY_UPSTREAM_URL = (process.env.LLAMA_UPSTREAM_URL ?? "http://127.0.0.1:8788").replace(
  /\/+$/,
  "",
);
const GUARD_UPSTREAM_URL = (process.env.GUARD_UPSTREAM_URL ?? "").trim().replace(/\/+$/, "");
const SAFETY_GATE_DEFAULT = (process.env.SAFETY_GATE_DEFAULT ?? "off").trim(); // off | attach
const GUARD_HARD_BLOCK_THRESHOLD = Number(process.env.GUARD_HARD_BLOCK_THRESHOLD ?? "0.65");
const MODELS_DIR =
  process.env.MODELS_DIR ?? join(process.cwd(), "models");
const BACKEND_OVERRIDE = (process.env.SYSTEMONE_BACKEND ?? "auto").trim();
const DEFAULT_PROMPT_FORMAT: PromptFormat =
  process.env.PROMPT_FORMAT === "areno-v1" ? "areno-v1" : "jevany-letter";
const DEFAULT_TEMPERATURE = Number(process.env.DECISION_TEMPERATURE ?? "1.0");
const TOP_N_PROBS = Number(process.env.DECISION_N_PROBS ?? "128");
const GATEWAY_API_KEY = process.env.GATEWAY_API_KEY?.trim() || "";
const UPSTREAM_TIMEOUT_MS = Number(process.env.UPSTREAM_TIMEOUT_MS ?? "45000");

function parseNamedBackends(): Record<string, string> {
  const map: Record<string, string> = { default: PRIMARY_UPSTREAM_URL };
  const raw = process.env.LLAMA_BACKENDS_JSON?.trim();
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === "string" && v.trim()) {
          map[k] = v.trim().replace(/\/+$/, "");
        }
      }
    } catch (err) {
      console.warn("Invalid LLAMA_BACKENDS_JSON, using primary only:", err);
    }
  }
  return map;
}

const NAMED_BACKENDS = parseNamedBackends();

type BackendMode = "native-systemone" | "choice-token-logprobs";

interface UpstreamModelInfo {
  upstreamUrl: string;
  id: string;
  mode: BackendMode;
  outputModalities: string[];
  raw: unknown;
}

const cachedUpstreams = new Map<string, { fetchedAt: number; info: UpstreamModelInfo }>();

async function fetchUpstreamModelInfo(
  upstreamUrl = PRIMARY_UPSTREAM_URL,
  force = false,
): Promise<UpstreamModelInfo> {
  const cached = cachedUpstreams.get(upstreamUrl);
  if (!force && cached && Date.now() - cached.fetchedAt < 5_000) {
    return cached.info;
  }
  const res = await fetch(`${upstreamUrl}/v1/models`, {
    signal: AbortSignal.timeout(5_000),
  });
  if (!res.ok) {
    throw new Error(`upstream ${upstreamUrl}/v1/models HTTP ${res.status}`);
  }
  const json = (await res.json()) as {
    data?: Array<{
      id?: string;
      architecture?: { output_modalities?: string[] };
    }>;
  };
  const first = json.data?.[0];
  const id = first?.id ?? "unknown-local-model";
  const outputModalities = first?.architecture?.output_modalities ?? ["text"];
  const isNative = outputModalities.includes("decisions");
  const mode: BackendMode =
    BACKEND_OVERRIDE === "native-systemone" || BACKEND_OVERRIDE === "choice-token-logprobs"
      ? BACKEND_OVERRIDE
      : isNative
        ? "native-systemone"
        : "choice-token-logprobs";
  const info: UpstreamModelInfo = { upstreamUrl, id, mode, outputModalities, raw: json };
  cachedUpstreams.set(upstreamUrl, { fetchedAt: Date.now(), info });
  return info;
}

function resolveUpstreamUrl(body: Record<string, unknown>): string {
  const alias =
    typeof body.backend_alias === "string"
      ? body.backend_alias.trim()
      : typeof body.model === "string"
        ? body.model.trim()
        : "";
  if (alias && alias in NAMED_BACKENDS) {
    return NAMED_BACKENDS[alias]!;
  }
  return PRIMARY_UPSTREAM_URL;
}

function listLocalModels(): { file: string; sizeMb: number }[] {
  try {
    return readdirSync(MODELS_DIR)
      .filter((f) => f.endsWith(".gguf"))
      .map((file) => {
        const st = statSync(join(MODELS_DIR, file));
        return { file, sizeMb: Number((st.size / (1024 * 1024)).toFixed(1)) };
      })
      .sort((a, b) => a.file.localeCompare(b.file));
  } catch {
    return [];
  }
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(body),
  });
  res.end(body);
}

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > 16 * 1024 * 1024) {
      throw new Error("request body exceeds 16 MiB limit");
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("request body must be a JSON object");
  }
  return parsed as Record<string, unknown>;
}

function validateQuestions(raw: unknown): Record<string, DecisionQuestion> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("`questions` must be a non-empty object");
  }
  const entries = Object.entries(raw as Record<string, unknown>);
  if (entries.length === 0) throw new Error("`questions` must have at least one entry");
  const out: Record<string, DecisionQuestion> = {};
  for (const [qid, val] of entries) {
    if (!val || typeof val !== "object") {
      throw new Error(`question "${qid}" must be an object`);
    }
    const q = val as Record<string, unknown>;
    const type = q.type;
    const instructions = typeof q.instructions === "string" ? q.instructions : "";
    if (!instructions) {
      throw new Error(`question "${qid}" requires non-empty string \`instructions\``);
    }
    if (type === "noul") {
      const criteria =
        q.criteria && typeof q.criteria === "object" && !Array.isArray(q.criteria)
          ? (q.criteria as Record<string, string | null>)
          : undefined;
      out[qid] = { type: "noul", instructions, ...(criteria ? { criteria } : {}) };
    } else if (type === "choice") {
      if (!q.criteria || typeof q.criteria !== "object" || Array.isArray(q.criteria)) {
        throw new Error(`choice question "${qid}" requires object \`criteria\``);
      }
      const criteria = q.criteria as Record<string, string | null>;
      if (Object.keys(criteria).length < 2) {
        throw new Error(`choice question "${qid}" requires at least 2 criteria`);
      }
      out[qid] = { type: "choice", instructions, criteria };
    } else if (type === "score") {
      if (!Array.isArray(q.criteria) || q.criteria.length < 2) {
        throw new Error(`score question "${qid}" requires array \`criteria\` of length >= 2`);
      }
      out[qid] = {
        type: "score",
        instructions,
        criteria: q.criteria.map((x) => String(x)),
      };
    } else {
      throw new Error(`question "${qid}" has unsupported type "${String(type)}"`);
    }
  }
  return out;
}

async function runNativeSystemOne(
  upstreamUrl: string,
  rawInput: unknown,
  explicitFiles: string[],
  questions: Record<string, DecisionQuestion>,
): Promise<{
  answers: Record<string, DecisionAnswer>;
  inputTokens: number;
  promptEvalMs: number;
  tokensCached?: number;
}> {
  const { text, files } = normalizeInput(rawInput);
  const allFiles = [...explicitFiles, ...files];
  const payload: Record<string, unknown> = {
    state: typeof rawInput === "string" ? rawInput : text || rawInput,
    questions,
  };
  if (allFiles.length > 0) payload.files = allFiles;

  const t0 = performance.now();
  const res = await fetch(`${upstreamUrl}/v1/systemone`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  });
  const elapsed = performance.now() - t0;
  if (!res.ok) {
    const snippet = (await res.text().catch(() => "")).slice(0, 300);
    throw new Error(`upstream /v1/systemone HTTP ${res.status}: ${snippet}`);
  }
  const json = (await res.json()) as {
    answers?: Record<string, Record<string, unknown>>;
    usage?: { input_tokens?: number };
  };
  const answers: Record<string, DecisionAnswer> = {};
  for (const [qid, q] of Object.entries(questions)) {
    const rawAns = json.answers?.[qid];
    if (!rawAns || typeof rawAns !== "object") {
      throw new Error(`upstream /v1/systemone omitted answer for "${qid}"`);
    }
    answers[qid] = normalizeNativeSystemOneAnswer(q, rawAns);
  }
  return {
    answers,
    inputTokens: Number(json.usage?.input_tokens ?? 0),
    promptEvalMs: elapsed,
  };
}

function extractTopLogprobs(completionJson: Record<string, unknown>): TopLogprobEntry[] {
  const probsArr = completionJson.completion_probabilities;
  if (Array.isArray(probsArr) && probsArr.length > 0) {
    const first = probsArr[0] as Record<string, unknown>;
    if (Array.isArray(first.top_logprobs)) {
      return (first.top_logprobs as Array<Record<string, unknown>>)
        .filter((e) => typeof e.token === "string" && typeof e.logprob === "number")
        .map((e) => ({ token: e.token as string, logprob: e.logprob as number }));
    }
    if (Array.isArray(first.probs)) {
      return (first.probs as Array<Record<string, unknown>>)
        .filter((e) => typeof e.tok_str === "string" && typeof e.prob === "number")
        .map((e) => ({
          token: e.tok_str as string,
          logprob: (e.prob as number) > 0 ? Math.log(e.prob as number) : -30,
        }));
    }
  }
  return [];
}

async function runChoiceTokenLogprobs(
  upstreamUrl: string,
  rawInput: unknown,
  questions: Record<string, DecisionQuestion>,
  opts: { temperature: number; promptFormat: PromptFormat; lora?: Array<{ id: number; scale: number }> },
): Promise<{
  answers: Record<string, DecisionAnswer>;
  inputTokens: number;
  promptEvalMs: number;
  tokensCached: number;
}> {
  const { text } = normalizeInput(rawInput);
  const answers: Record<string, DecisionAnswer> = {};
  let totalInputTokens = 0;
  let totalPromptEvalMs = 0;
  let totalTokensCached = 0;

  for (const [qid, q] of Object.entries(questions)) {
    const { prompt, slots } = buildQuestionPrompt(text, q, opts.promptFormat);
    const reqBody: Record<string, unknown> = {
      prompt,
      n_predict: 1,
      temperature: 0,
      n_probs: TOP_N_PROBS,
      post_sampling_probs: false,
      cache_prompt: true,
      stream: false,
    };
    if (opts.lora) reqBody.lora = opts.lora;

    const res = await fetch(`${upstreamUrl}/completion`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(reqBody),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
    if (!res.ok) {
      const snippet = (await res.text().catch(() => "")).slice(0, 300);
      throw new Error(`upstream /completion HTTP ${res.status}: ${snippet}`);
    }
    const json = (await res.json()) as Record<string, unknown>;
    const topLogprobs = extractTopLogprobs(json);
    const probs = computeSlotProbabilities(slots, topLogprobs, opts.temperature);
    answers[qid] = decodeAnswerFromProbabilities(q, slots, probs);

    const timings = (json.timings ?? {}) as Record<string, unknown>;
    const promptN = Number(timings.prompt_n ?? json.tokens_evaluated ?? 0);
    const cacheN = Number(timings.cache_n ?? json.tokens_cached ?? 0);
    const promptMs = Number(timings.prompt_ms ?? 0);
    totalInputTokens += promptN + cacheN;
    totalTokensCached += cacheN;
    totalPromptEvalMs += promptMs;
  }

  return {
    answers,
    inputTokens: totalInputTokens,
    promptEvalMs: totalPromptEvalMs,
    tokensCached: totalTokensCached,
  };
}

function checkAuth(req: IncomingMessage): boolean {
  if (!GATEWAY_API_KEY) return true;
  const relayKey = req.headers["x-relay-key"];
  const auth = req.headers.authorization;
  if (relayKey === GATEWAY_API_KEY) return true;
  if (typeof auth === "string" && auth === `Bearer ${GATEWAY_API_KEY}`) return true;
  return false;
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);
  const path = url.pathname;

  try {
    if (req.method === "GET" && path === "/health") {
      let upstreamOk = false;
      let upstreamInfo: UpstreamModelInfo | null = null;
      let upstreamErr: string | null = null;
      try {
        const h = await fetch(`${PRIMARY_UPSTREAM_URL}/health`, { signal: AbortSignal.timeout(3_000) });
        upstreamOk = h.ok;
        upstreamInfo = await fetchUpstreamModelInfo(PRIMARY_UPSTREAM_URL, true);
      } catch (err) {
        upstreamErr = err instanceof Error ? err.message : String(err);
      }

      let guardStatus: Record<string, unknown> | undefined;
      if (GUARD_UPSTREAM_URL) {
        try {
          const gh = await fetch(`${GUARD_UPSTREAM_URL}/health`, { signal: AbortSignal.timeout(3_000) });
          const ginfo = gh.ok ? await fetchUpstreamModelInfo(GUARD_UPSTREAM_URL, true) : null;
          guardStatus = {
            enabled: true,
            upstream_url: GUARD_UPSTREAM_URL,
            ok: gh.ok,
            model: ginfo?.id ?? null,
            default_mode: SAFETY_GATE_DEFAULT,
          };
        } catch (err) {
          guardStatus = {
            enabled: true,
            upstream_url: GUARD_UPSTREAM_URL,
            ok: false,
            error: err instanceof Error ? err.message : String(err),
          };
        }
      }

      const mem = process.memoryUsage();
      sendJson(res, upstreamOk ? 200 : 503, {
        status: upstreamOk ? "ok" : "degraded",
        gateway: "systemone-gateway",
        upstream_url: PRIMARY_UPSTREAM_URL,
        upstream_ok: upstreamOk,
        ...(upstreamErr ? { upstream_error: upstreamErr } : {}),
        model: upstreamInfo?.id ?? null,
        backend: upstreamInfo?.mode ?? null,
        output_modalities: upstreamInfo?.outputModalities ?? [],
        named_backends: Object.keys(NAMED_BACKENDS),
        ...(guardStatus ? { safety_guard: guardStatus } : { safety_guard: { enabled: false } }),
        gateway_rss_mb: Number((mem.rss / (1024 * 1024)).toFixed(1)),
      });
      return;
    }

    if (req.method === "GET" && (path === "/models" || path === "/v1/models")) {
      const upstream = await fetchUpstreamModelInfo(PRIMARY_UPSTREAM_URL, true);
      let guardModel: string | null = null;
      if (GUARD_UPSTREAM_URL) {
        try {
          guardModel = (await fetchUpstreamModelInfo(GUARD_UPSTREAM_URL, true)).id;
        } catch {
          /* ignore */
        }
      }
      sendJson(res, 200, {
        active_model: upstream.id,
        backend: upstream.mode,
        output_modalities: upstream.outputModalities,
        named_backends: NAMED_BACKENDS,
        safety_guard_model: guardModel,
        upstream: upstream.raw,
        models_dir: MODELS_DIR,
        available_gguf: listLocalModels(),
      });
      return;
    }

    if ((req.method === "GET" || req.method === "POST") && path === "/lora-adapters") {
      if (!checkAuth(req)) {
        sendJson(res, 401, { error: "unauthorized" });
        return;
      }
      const init: RequestInit = {
        method: req.method,
        signal: AbortSignal.timeout(10_000),
      };
      if (req.method === "POST") {
        const body = await readJsonBody(req);
        init.headers = { "content-type": "application/json" };
        init.body = JSON.stringify(body);
      }
      const up = await fetch(`${PRIMARY_UPSTREAM_URL}/lora-adapters`, init);
      const text = await up.text();
      res.writeHead(up.status, { "content-type": "application/json; charset=utf-8" });
      res.end(text);
      return;
    }

    // Dedicated fast Qwen3Guard-Gen-0.6B Content Moderation endpoint
    if (req.method === "POST" && (path === "/v1/moderation" || path === "/v1/safety")) {
      if (!checkAuth(req)) {
        sendJson(res, 401, { error: "unauthorized" });
        return;
      }
      if (!GUARD_UPSTREAM_URL) {
        sendJson(res, 503, {
          error: "safety guard upstream is not configured (set GUARD_UPSTREAM_URL or GUARD_MODEL_PATH)",
        });
        return;
      }
      const body = await readJsonBody(req);
      const rawInput = body.input !== undefined ? body.input : body.state ?? body.text;
      if (rawInput === undefined) {
        sendJson(res, 400, { error: "missing `input` (or `state` / `text`) field" });
        return;
      }
      const { text } = normalizeInput(rawInput);
      const threshold =
        typeof body.hard_block_threshold === "number"
          ? body.hard_block_threshold
          : GUARD_HARD_BLOCK_THRESHOLD;
      const ginfo = await fetchUpstreamModelInfo(GUARD_UPSTREAM_URL);
      const verdict = await evaluateSafetyGuard(GUARD_UPSTREAM_URL, text, {
        timeoutMs: UPSTREAM_TIMEOUT_MS,
        hardBlockThreshold: threshold,
        guardModelId: ginfo.id,
      });
      sendJson(res, 200, {
        status: "ok",
        safety: verdict,
        usage: {
          input_tokens: verdict.input_tokens,
          output_tokens: 0,
          cost: 0,
        },
      });
      return;
    }

    if (
      req.method === "POST" &&
      (path === "/v1beta/decisions" || path === "/v1/decisions" || path === "/v1/systemone")
    ) {
      if (!checkAuth(req)) {
        sendJson(res, 401, { error: "unauthorized" });
        return;
      }
      const tStart = performance.now();
      const body = await readJsonBody(req);
      const rawInput = body.input !== undefined ? body.input : body.state;
      if (rawInput === undefined) {
        sendJson(res, 400, { error: "missing `input` (or `state`) field" });
        return;
      }
      const questions = validateQuestions(body.questions);
      const targetUpstreamUrl = resolveUpstreamUrl(body);
      const upstream = await fetchUpstreamModelInfo(targetUpstreamUrl);

      const explicitFiles = Array.isArray(body.files)
        ? body.files.filter((x): x is string => typeof x === "string")
        : [];
      const temperature =
        typeof body.temperature === "number" && Number.isFinite(body.temperature)
          ? body.temperature
          : DEFAULT_TEMPERATURE;
      const promptFormat: PromptFormat =
        body.prompt_format === "areno-v1"
          ? "areno-v1"
          : body.prompt_format === "jevany-letter" || body.prompt_format === "jevany_choice"
            ? "jevany-letter"
            : DEFAULT_PROMPT_FORMAT;
      const requestedBackend =
        body.backend === "native-systemone" || body.backend === "choice-token-logprobs"
          ? body.backend
          : upstream.mode;
      const lora = Array.isArray(body.lora)
        ? (body.lora as Array<{ id: number; scale: number }>)
        : undefined;

      const wantSafetyGate =
        Boolean(GUARD_UPSTREAM_URL) &&
        (body.safety_gate === true ||
          body.safety_gate === "attach" ||
          (body.safety_gate === undefined && SAFETY_GATE_DEFAULT === "attach"));

      const tBackend = performance.now();
      const decisionPromise =
        requestedBackend === "native-systemone"
          ? runNativeSystemOne(targetUpstreamUrl, rawInput, explicitFiles, questions)
          : runChoiceTokenLogprobs(targetUpstreamUrl, rawInput, questions, {
              temperature,
              promptFormat,
              lora,
            });

      const guardPromise: Promise<SafetyGuardVerdict | null> = wantSafetyGate
        ? (async () => {
            const { text } = normalizeInput(rawInput);
            const ginfo = await fetchUpstreamModelInfo(GUARD_UPSTREAM_URL);
            return evaluateSafetyGuard(GUARD_UPSTREAM_URL, text, {
              timeoutMs: UPSTREAM_TIMEOUT_MS,
              hardBlockThreshold: GUARD_HARD_BLOCK_THRESHOLD,
              guardModelId: ginfo.id,
            });
          })()
        : Promise.resolve(null);

      const [result, safetyVerdict] = await Promise.all([decisionPromise, guardPromise]);
      const backendMs = performance.now() - tBackend;
      const totalMs = performance.now() - tStart;

      sendJson(res, 200, {
        model: upstream.id,
        backend: requestedBackend,
        answers: result.answers,
        ...(safetyVerdict ? { safety: safetyVerdict } : {}),
        usage: {
          input_tokens: result.inputTokens + (safetyVerdict?.input_tokens ?? 0),
          output_tokens: 0,
          cost: 0,
          ...(result.tokensCached !== undefined ? { cached_tokens: result.tokensCached } : {}),
        },
        timing_ms: {
          total: Number(totalMs.toFixed(2)),
          backend: Number(backendMs.toFixed(2)),
          prompt_eval: Number(result.promptEvalMs.toFixed(2)),
          ...(safetyVerdict ? { safety_guard: safetyVerdict.latency_ms } : {}),
        },
      });
      return;
    }

    sendJson(res, 404, { error: `not found: ${req.method} ${path}` });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const isClientErr =
      msg.includes("must be") ||
      msg.includes("requires") ||
      msg.includes("missing") ||
      msg.includes("unsupported") ||
      msg.includes("JSON");
    sendJson(res, isClientErr ? 400 : 502, { error: msg });
  }
});

server.listen(PORT, HOST, () => {
  console.log(
    JSON.stringify({
      event: "systemone-gateway.listening",
      host: HOST,
      port: PORT,
      upstream: PRIMARY_UPSTREAM_URL,
      named_backends: NAMED_BACKENDS,
      guard_upstream: GUARD_UPSTREAM_URL || null,
      safety_gate_default: SAFETY_GATE_DEFAULT,
      backend_override: BACKEND_OVERRIDE,
      prompt_format: DEFAULT_PROMPT_FORMAT,
      models_dir: MODELS_DIR,
    }),
  );
});
