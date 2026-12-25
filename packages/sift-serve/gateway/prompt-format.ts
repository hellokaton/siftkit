/**
 * Shared prompt formatting and calibrated logprob readout math for the
 * `choice-token-logprobs` System-1 backend.
 *
 * Default `jevany-letter` format matches `SimpleJev/JevAny` `jevany/letter_readout.py`
 * and `jevany/letter_predictor.py` byte-for-byte (Cygnet / JevAny one-token option-ID readout):
 *   - System prompt: official JevAny calibration engine prompt
 *   - User prompt: `<state>\n\n<instructions>\n\nOptions:\nA. ...\nB. ...\n\nAnswer with the case-sensitive ID of exactly one option, and nothing else:`
 *   - `noul` order: `A` = `false` ("No"), `B` = `true` ("Yes") -> `noul = P(B)`
 *   - `choice` order: `A..Z, a..z` (up to 52 options) in `criteria` insertion order
 *   - `score` order: `A..J` in `criteria` level order (0..K-1) -> expected value `sum(i * P(i))`
 *   - Qwen3.5 non-thinking ChatML assistant prefix: `<|im_start|>assistant\n<think>\n\n</think>\n\n`
 *
 * Also supports `areno-v1` (`true`/`false`, `A..Z`, `0..9`) if needed.
 */

export interface NoulQuestion {
  type: "noul";
  instructions: string;
  criteria?: Readonly<Record<string, string | null>>;
}

export interface ChoiceQuestion {
  type: "choice";
  instructions: string;
  criteria: Readonly<Record<string, string | null>>;
}

export interface ScoreQuestion {
  type: "score";
  instructions: string;
  criteria: readonly string[];
}

export type DecisionQuestion = NoulQuestion | ChoiceQuestion | ScoreQuestion;

export interface NoulAnswer {
  type: "noul";
  noul: number;
  confidence: number;
  probabilities: { true: number; false: number };
}

export interface ChoiceAnswer {
  type: "choice";
  choice: string;
  confidence: number;
  probabilities: Record<string, number>;
}

export interface ScoreAnswer {
  type: "score";
  score: number;
  confidence: number;
  probabilities: number[];
  legend: string[];
}

export type DecisionAnswer = NoulAnswer | ChoiceAnswer | ScoreAnswer;

export type PromptFormat = "jevany-letter" | "areno-v1";

export interface TopLogprobEntry {
  token: string;
  logprob: number;
}

export interface FormattedQuestionPrompt {
  prompt: string;
  /** Ordered list of candidate option slots (each slot has exact case-sensitive token label). */
  slots: {
    key: string;
    primaryLabel: string;
    aliases: string[];
  }[];
}

export const CHOICE_SYMBOLS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

export const JEVANY_SYSTEM_PROMPT =
  "You are a calibration engine. You never answer in prose. You are given a state, a question and " +
  "a numbered set of options, and you choose exactly one option. You reply with that option's " +
  "case-sensitive ID and nothing else — a single character, no words, no punctuation, no explanation.";

/**
 * Normalize `input` (gemini-decisions.ts format) or `state` (TypeSafe /v1/systemone format)
 * into plain text plus optional data-URL images.
 */
export function normalizeInput(raw: unknown): { text: string; files: string[] } {
  if (typeof raw === "string") return { text: raw, files: [] };
  if (Array.isArray(raw)) {
    const texts: string[] = [];
    const files: string[] = [];
    for (const part of raw) {
      if (typeof part === "string") {
        texts.push(part);
      } else if (part && typeof part === "object") {
        const p = part as Record<string, unknown>;
        if (typeof p.text === "string") {
          texts.push(p.text);
        } else if (p.type === "image" && typeof p.mime_type === "string" && typeof p.data === "string") {
          files.push(`data:${p.mime_type};base64,${p.data}`);
        } else if (p.inlineData && typeof p.inlineData === "object") {
          const d = p.inlineData as Record<string, unknown>;
          if (typeof d.mimeType === "string" && typeof d.data === "string") {
            files.push(`data:${d.mimeType};base64,${d.data}`);
          }
        } else {
          texts.push(JSON.stringify(part));
        }
      }
    }
    return { text: texts.join("\n"), files };
  }
  if (raw === null || raw === undefined) return { text: "", files: [] };
  return { text: JSON.stringify(raw, null, 1), files: [] };
}

export function buildQuestionPrompt(
  inputText: string,
  question: DecisionQuestion,
  format: PromptFormat = "jevany-letter",
): FormattedQuestionPrompt {
  const stateText = inputText.trimEnd();
  const instructionText = question.instructions.trimEnd();
  const slots: FormattedQuestionPrompt["slots"] = [];
  const optionLines: string[] = [];

  if (format === "areno-v1") {
    if (question.type === "noul") {
      const falseDesc = question.criteria?.false?.trim() || "No";
      const trueDesc = question.criteria?.true?.trim() || "Yes";
      optionLines.push(`false. ${falseDesc}`);
      optionLines.push(`true. ${trueDesc}`);
      slots.push({ key: "false", primaryLabel: "false", aliases: ["false", "False", " false"] });
      slots.push({ key: "true", primaryLabel: "true", aliases: ["true", "True", " true"] });
    } else if (question.type === "choice") {
      const entries = Object.entries(question.criteria);
      if (entries.length < 2 || entries.length > 26) {
        throw new Error(`areno-v1 choice requires 2..26 criteria, got ${entries.length}`);
      }
      entries.forEach(([key, desc], idx) => {
        const letter = CHOICE_SYMBOLS[idx]!;
        const textDesc = desc && desc.trim() ? desc.trim() : key;
        optionLines.push(`${letter}. ${textDesc}`);
        slots.push({ key, primaryLabel: letter, aliases: [letter] });
      });
    } else if (question.type === "score") {
      if (question.criteria.length < 2 || question.criteria.length > 10) {
        throw new Error(`score question requires 2..10 levels, got ${question.criteria.length}`);
      }
      question.criteria.forEach((desc, idx) => {
        const digit = String(idx);
        optionLines.push(`${digit}. ${desc}`);
        slots.push({ key: digit, primaryLabel: digit, aliases: [digit] });
      });
    }
  } else {
    // Official SimpleJev/JevAny `letter_readout.py` + `letter_predictor.py` format
    if (question.type === "noul") {
      // Exact JevAny / Cygnet order: A = false ("No"), B = true ("Yes")
      const falseDesc = question.criteria?.false?.trim() || "No";
      const trueDesc = question.criteria?.true?.trim() || "Yes";
      optionLines.push(`A. ${falseDesc}`);
      optionLines.push(`B. ${trueDesc}`);
      slots.push({ key: "false", primaryLabel: "A", aliases: ["A"] });
      slots.push({ key: "true", primaryLabel: "B", aliases: ["B"] });
    } else if (question.type === "choice") {
      const entries = Object.entries(question.criteria);
      if (entries.length < 2 || entries.length > CHOICE_SYMBOLS.length) {
        throw new Error(
          `choice question requires 2..${CHOICE_SYMBOLS.length} criteria, got ${entries.length}`,
        );
      }
      entries.forEach(([key, desc], idx) => {
        const letter = CHOICE_SYMBOLS[idx]!;
        const textDesc = desc && desc.trim() ? desc.trim() : key;
        optionLines.push(`${letter}. ${textDesc}`);
        slots.push({ key, primaryLabel: letter, aliases: [letter] });
      });
    } else if (question.type === "score") {
      if (question.criteria.length < 2 || question.criteria.length > 10) {
        throw new Error(`score question requires 2..10 levels, got ${question.criteria.length}`);
      }
      question.criteria.forEach((desc, idx) => {
        const letter = CHOICE_SYMBOLS[idx]!;
        optionLines.push(`${letter}. ${desc}`);
        slots.push({ key: String(idx), primaryLabel: letter, aliases: [letter] });
      });
    } else {
      throw new Error(`unsupported question type: ${String((question as { type?: unknown }).type)}`);
    }
  }

  const userContent = [
    stateText,
    "",
    instructionText,
    "",
    "Options:",
    ...optionLines,
    "",
    "Answer with the case-sensitive ID of exactly one option, and nothing else:",
  ].join("\n");

  const prompt =
    `<|im_start|>system\n${JEVANY_SYSTEM_PROMPT}<|im_end|>\n` +
    `<|im_start|>user\n${userContent}<|im_end|>\n` +
    `<|im_start|>assistant\n<think>\n\n</think>\n\n`;

  return { prompt, slots };
}

/** Log-sum-exp helper for numerically stable probability accumulation across aliases. */
function logSumExp(values: number[]): number {
  if (values.length === 0) return -Infinity;
  const maxVal = Math.max(...values);
  if (!Number.isFinite(maxVal)) return -Infinity;
  let sum = 0;
  for (const v of values) sum += Math.exp(v - maxVal);
  return maxVal + Math.log(sum);
}

/**
 * Normalized certainty in [0, 1]: `1 - H(p) / ln(K)`.
 * 0 = uniform uncertainty across all K options, 1 = deterministic certainty.
 */
export function normalizedConfidence(probs: readonly number[]): number {
  const k = probs.length;
  if (k <= 1) return 1;
  let h = 0;
  for (const p of probs) {
    if (p > 1e-12) h -= p * Math.log(p);
  }
  const conf = 1 - h / Math.log(k);
  return Math.max(0, Math.min(1, Number.isFinite(conf) ? conf : 0));
}

/**
 * Softmax over option slots from `top_logprobs` with optional temperature scaling.
 */
export function computeSlotProbabilities(
  slots: FormattedQuestionPrompt["slots"],
  topLogprobs: readonly TopLogprobEntry[],
  temperature = 1.0,
): number[] {
  const temp = Number.isFinite(temperature) && temperature > 0 ? temperature : 1.0;
  const tokenToLogprobs = new Map<string, number[]>();
  let minLogprob = -12;
  for (const entry of topLogprobs) {
    if (typeof entry.token === "string" && Number.isFinite(entry.logprob)) {
      const list = tokenToLogprobs.get(entry.token) ?? [];
      list.push(entry.logprob);
      tokenToLogprobs.set(entry.token, list);
      if (entry.logprob < minLogprob) minLogprob = entry.logprob;
    }
  }
  const missingFloor = minLogprob - 10;

  const slotLogits = slots.map((slot) => {
    const matched: number[] = [];
    for (const alias of slot.aliases) {
      const lps = tokenToLogprobs.get(alias);
      if (lps) matched.push(...lps);
    }
    if (matched.length === 0) return missingFloor / temp;
    return logSumExp(matched) / temp;
  });

  const denom = logSumExp(slotLogits);
  if (!Number.isFinite(denom)) {
    return slots.map(() => 1 / slots.length);
  }
  const raw = slotLogits.map((x) => Math.exp(x - denom));
  const sum = raw.reduce((a, b) => a + b, 0);
  return sum > 0 ? raw.map((x) => x / sum) : slots.map(() => 1 / slots.length);
}

/**
 * Convert slot probabilities into a typed `DecisionAnswer` compatible with `gemini-decisions.ts`.
 */
export function decodeAnswerFromProbabilities(
  question: DecisionQuestion,
  slots: FormattedQuestionPrompt["slots"],
  probs: number[],
): DecisionAnswer {
  const confidence = normalizedConfidence(probs);
  if (question.type === "noul") {
    // Slots are ordered [false (A), true (B)] in both jevany-letter and areno-v1
    const trueIdx = slots.findIndex((s) => s.key === "true");
    const falseIdx = slots.findIndex((s) => s.key === "false");
    const pTrue = trueIdx >= 0 ? (probs[trueIdx] ?? 0.5) : 0.5;
    const pFalse = falseIdx >= 0 ? (probs[falseIdx] ?? 1 - pTrue) : 1 - pTrue;
    return {
      type: "noul",
      noul: pTrue,
      confidence,
      probabilities: { true: pTrue, false: pFalse },
    };
  }
  if (question.type === "choice") {
    let bestIdx = 0;
    for (let i = 1; i < probs.length; i++) {
      if (probs[i]! > probs[bestIdx]!) bestIdx = i;
    }
    const probMap: Record<string, number> = {};
    slots.forEach((slot, idx) => {
      probMap[slot.key] = probs[idx] ?? 0;
    });
    return {
      type: "choice",
      choice: slots[bestIdx]!.key,
      confidence,
      probabilities: probMap,
    };
  }
  // score
  let expected = 0;
  for (let i = 0; i < probs.length; i++) expected += i * probs[i]!;
  return {
    type: "score",
    score: expected,
    confidence,
    probabilities: probs,
    legend: [...question.criteria],
  };
}

/**
 * Normalize a raw `/v1/systemone` answer from native llama.cpp decision models
 * (e.g. Kev-4B, Laya) into the exact `gemini-decisions.ts` contract.
 */
export function normalizeNativeSystemOneAnswer(
  question: DecisionQuestion,
  raw: Record<string, unknown>,
): DecisionAnswer {
  if (question.type === "noul") {
    const pTrue = typeof raw.noul === "number" && Number.isFinite(raw.noul) ? raw.noul : 0.5;
    const pFalse = Math.max(0, Math.min(1, 1 - pTrue));
    const conf =
      typeof raw.confidence === "number" && Number.isFinite(raw.confidence)
        ? raw.confidence
        : normalizedConfidence([pTrue, pFalse]);
    return {
      type: "noul",
      noul: pTrue,
      confidence: conf,
      probabilities: { true: pTrue, false: pFalse },
    };
  }
  if (question.type === "choice") {
    const probsRaw = (raw.probabilities && typeof raw.probabilities === "object"
      ? raw.probabilities
      : {}) as Record<string, number>;
    const keys = Object.keys(question.criteria);
    const probs: Record<string, number> = {};
    const vec: number[] = [];
    for (const k of keys) {
      const v = typeof probsRaw[k] === "number" && Number.isFinite(probsRaw[k]) ? probsRaw[k]! : 0;
      probs[k] = v;
      vec.push(v);
    }
    const choiceKey =
      typeof raw.choice === "string" && raw.choice in question.criteria ? raw.choice : keys[0]!;
    const conf =
      typeof raw.confidence === "number" && Number.isFinite(raw.confidence)
        ? raw.confidence
        : normalizedConfidence(vec);
    return {
      type: "choice",
      choice: choiceKey,
      confidence: conf,
      probabilities: probs,
    };
  }
  // score: llama.cpp /v1/systemone returns probabilities as either an array or {"0": p0, "1": p1, ...}
  const probsRaw = raw.probabilities;
  const probs = question.criteria.map((_, idx) => {
    const v = Array.isArray(probsRaw)
      ? probsRaw[idx]
      : probsRaw && typeof probsRaw === "object"
        ? (probsRaw as Record<string, unknown>)[String(idx)]
        : undefined;
    return typeof v === "number" && Number.isFinite(v) ? v : 0;
  });
  const scoreVal =
    typeof raw.score === "number" && Number.isFinite(raw.score)
      ? raw.score
      : probs.reduce((acc, p, idx) => acc + idx * p, 0);
  const conf =
    typeof raw.confidence === "number" && Number.isFinite(raw.confidence)
      ? raw.confidence
      : normalizedConfidence(probs);
  return {
    type: "score",
    score: scoreVal,
    confidence: conf,
    probabilities: probs,
    legend: [...question.criteria],
  };
}
