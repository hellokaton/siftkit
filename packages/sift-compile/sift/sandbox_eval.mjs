#!/usr/bin/env node
/**
 * sift-compile Hermetic Feature Sandbox & Validator (`sift/sandbox_eval.mjs`).
 *
 * Validates and executes LLM-synthesized TypeScript/JS feature functions `(text: string) => number`
 * inside a zero-privilege `node:vm` context:
 *   - Rejects any `import`, `require`, `process`, `globalThis`, `fetch`, `eval`, `Function`, prototype access.
 *   - Enforces strict wall-clock timeout per feature and clamps `NaN`/`Infinity` -> `0`.
 */

import fs from "node:fs";
import { performance } from "node:perf_hooks";
import vm from "node:vm";

const FORBIDDEN_TOKENS_RE =
  /\b(?:import|require|process|globalThis|global|window|document|fetch|XMLHttpRequest|WebSocket|Worker|SharedArrayBuffer|Atomics|Proxy|Reflect|eval|Function|setTimeout|setInterval|setImmediate|Buffer|__dirname|__filename|constructor|__proto__|prototype)\b/;

function stripTsTypes(code) {
  // Strip lightweight TS parameter/return type annotations from `(text: string): number => ...`
  return code
    .trim()
    .replace(/^\(\s*([a-zA-Z_$][\w$]*)\s*:\s*string\s*\)\s*(?::\s*(?:number|boolean)\s*)?=>/, "($1) =>")
    .replace(/^function\s*\(\s*([a-zA-Z_$][\w$]*)\s*:\s*string\s*\)\s*(?::\s*(?:number|boolean)\s*)?/, "function($1)");
}

function createSafeContext() {
  const sandbox = Object.create(null);
  Object.assign(sandbox, {
    Math,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Set,
    Map,
    RegExp,
    JSON,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    encodeURIComponent,
    decodeURIComponent,
  });
  return vm.createContext(sandbox, {
    codeGeneration: { strings: false, wasm: false },
  });
}

function main() {
  const inPath = process.argv[2];
  const outPath = process.argv[3];
  if (!inPath || !outPath) {
    throw new Error("Usage: node sift/sandbox_eval.mjs <input.json> <output.json>");
  }

  const req = JSON.parse(fs.readFileSync(inPath, "utf8"));
  const features = req.features || [];
  const texts = req.texts || [];
  const ctx = createSafeContext();

  const validFeatures = [];
  const rejected = [];
  const cols = [];

  for (const feat of features) {
    const name = String(feat.name || "").replace(/[^a-zA-Z0-9_]/g, "_");
    const rawCode = String(feat.code || feat.expr || "").trim();
    if (!name || !rawCode || rawCode.length > 1800) {
      rejected.push({ name, reason: "bad_name_or_len" });
      continue;
    }
    if (FORBIDDEN_TOKENS_RE.test(rawCode)) {
      rejected.push({ name, reason: "forbidden_identifier" });
      continue;
    }
    const jsCode = stripTsTypes(rawCode);
    let fn;
    try {
      const script = new vm.Script(`(${jsCode})`, { filename: `feat_${name}.js` });
      fn = script.runInContext(ctx, { timeout: 60 });
      if (typeof fn !== "function") {
        rejected.push({ name, reason: "not_a_function" });
        continue;
      }
    } catch (err) {
      rejected.push({ name, reason: `compile_err:${String(err?.message || err).slice(0, 60)}` });
      continue;
    }

    const col = new Array(texts.length);
    let ok = true;
    const t0 = performance.now();
    try {
      for (let i = 0; i < texts.length; i++) {
        const v = fn(String(texts[i] ?? ""));
        let num = typeof v === "boolean" ? (v ? 1 : 0) : Number(v);
        if (!Number.isFinite(num)) num = 0;
        else if (num > 1e6) num = 1e6;
        else if (num < -1e6) num = -1e6;
        col[i] = num;
        if (i === 16 && performance.now() - t0 > 45) {
          ok = false;
          rejected.push({ name, reason: "too_slow_on_warmup" });
          break;
        }
      }
    } catch (err) {
      ok = false;
      rejected.push({ name, reason: `runtime_err:${String(err?.message || err).slice(0, 60)}` });
    }
    const elapsed = performance.now() - t0;
    if (!ok) continue;
    if (elapsed > Math.max(80, texts.length * 0.25)) {
      rejected.push({ name, reason: `too_slow:${elapsed.toFixed(1)}ms` });
      continue;
    }

    validFeatures.push({ name, js_code: jsCode, elapsed_ms: Number(elapsed.toFixed(2)) });
    cols.push(col);
  }

  // Transpose cols [F][N] -> matrix [N][F]
  const n = texts.length;
  const fCount = validFeatures.length;
  const matrix = Array.from({ length: n }, (_, i) => {
    const row = new Array(fCount);
    for (let j = 0; j < fCount; j++) row[j] = cols[j][i];
    return row;
  });

  fs.writeFileSync(
    outPath,
    JSON.stringify({ valid_features: validFeatures, rejected, matrix }),
    "utf8",
  );
}

main();
