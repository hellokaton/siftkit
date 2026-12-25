#!/usr/bin/env node
/**
 * Fast offline unit tests for `gateway/prompt-format.ts` verifying:
 *  1. Byte-for-byte alignment with `SimpleJev/JevAny` `letter_readout.py` + `letter_predictor.py`
 *  2. Exact Qwen3.5 non-thinking ChatML suffix (`<|im_start|>assistant\n<think>\n\n</think>\n\n`)
 *  3. Softmax calibration, temperature scaling, normalized confidence, and `noul` A=false/B=true ordering
 *  4. Normalization of both array and object-keyed native `/v1/systemone` score probabilities
 */

import assert from "node:assert/strict";
import {
  JEVANY_SYSTEM_PROMPT,
  buildQuestionPrompt,
  computeSlotProbabilities,
  decodeAnswerFromProbabilities,
  normalizeNativeSystemOneAnswer,
  type ChoiceQuestion,
  type NoulQuestion,
  type ScoreQuestion,
} from "./prompt-format.ts";
import { buildQwen3GuardPrompt, decodeQwen3GuardOutput } from "./safety-guard.ts";

// 1. Noul prompt matches JevAny A=No (false), B=Yes (true)
const noulQ: NoulQuestion = {
  type: "noul",
  instructions: "Is this a newly released model?",
};
const noulFormatted = buildQuestionPrompt("Qwen3.5-4B released today.", noulQ, "jevany-letter");
assert.ok(noulFormatted.prompt.includes(`<|im_start|>system\n${JEVANY_SYSTEM_PROMPT}<|im_end|>\n`));
assert.ok(noulFormatted.prompt.includes("Options:\nA. No\nB. Yes\n"));
assert.ok(
  noulFormatted.prompt.endsWith(
    "Answer with the case-sensitive ID of exactly one option, and nothing else:<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n\n",
  ),
);
assert.equal(noulFormatted.slots[0]?.key, "false");
assert.equal(noulFormatted.slots[0]?.primaryLabel, "A");
assert.equal(noulFormatted.slots[1]?.key, "true");
assert.equal(noulFormatted.slots[1]?.primaryLabel, "B");

// Softmax: B has higher logprob -> noul > 0.5
const noulProbs = computeSlotProbabilities(
  noulFormatted.slots,
  [
    { token: "B", logprob: -0.1 },
    { token: "A", logprob: -2.4 },
  ],
  1.0,
);
const noulAns = decodeAnswerFromProbabilities(noulQ, noulFormatted.slots, noulProbs);
assert.equal(noulAns.type, "noul");
assert.ok(noulAns.noul > 0.9, `expected noul > 0.9, got ${noulAns.noul}`);
assert.ok(Math.abs(noulAns.probabilities.true + noulAns.probabilities.false - 1) < 1e-9);
assert.ok(noulAns.confidence > 0.5 && noulAns.confidence <= 1);

// 2. Choice prompt & decoding
const choiceQ: ChoiceQuestion = {
  type: "choice",
  instructions: "Classify document type",
  criteria: {
    vat_invoice: "formal tax invoice",
    receipt: "informal receipt",
    other: null,
  },
};
const choiceFormatted = buildQuestionPrompt("电子普通发票", choiceQ, "jevany-letter");
assert.ok(choiceFormatted.prompt.includes("A. formal tax invoice\nB. informal receipt\nC. other"));
const choiceProbs = computeSlotProbabilities(choiceFormatted.slots, [
  { token: "A", logprob: -0.05 },
  { token: "B", logprob: -3.5 },
  { token: "C", logprob: -5.0 },
]);
const choiceAns = decodeAnswerFromProbabilities(choiceQ, choiceFormatted.slots, choiceProbs);
assert.equal(choiceAns.type, "choice");
assert.equal(choiceAns.choice, "vat_invoice");
assert.ok(choiceAns.probabilities.vat_invoice! > 0.95);

// 3. Score prompt & expected value decoding
const scoreQ: ScoreQuestion = {
  type: "score",
  instructions: "Rate quality",
  criteria: ["bad", "ok", "good", "great"],
};
const scoreFormatted = buildQuestionPrompt("Demo clip", scoreQ, "jevany-letter");
assert.ok(scoreFormatted.prompt.includes("A. bad\nB. ok\nC. good\nD. great"));
const scoreProbs = computeSlotProbabilities(scoreFormatted.slots, [
  { token: "A", logprob: -6.0 },
  { token: "B", logprob: -4.0 },
  { token: "C", logprob: -0.5 },
  { token: "D", logprob: -0.5 },
]);
const scoreAns = decodeAnswerFromProbabilities(scoreQ, scoreFormatted.slots, scoreProbs);
assert.equal(scoreAns.type, "score");
assert.ok(scoreAns.score > 2.4 && scoreAns.score < 2.6, `expected ~2.5, got ${scoreAns.score}`);
assert.equal(scoreAns.legend.length, 4);

// 4. Native /v1/systemone normalization (object-keyed score probabilities + missing noul confidence)
const normScore = normalizeNativeSystemOneAnswer(scoreQ, {
  score: 2.32,
  confidence: 0.32,
  probabilities: { "0": 0.02, "1": 0.14, "2": 0.34, "3": 0.5 },
});
assert.equal(normScore.type, "score");
assert.deepEqual(normScore.probabilities, [0.02, 0.14, 0.34, 0.5]);

const normNoul = normalizeNativeSystemOneAnswer(noulQ, { noul: 0.95 });
assert.equal(normNoul.type, "noul");
assert.equal(normNoul.noul, 0.95);
assert.ok(normNoul.confidence > 0.7);

// 5. Qwen3Guard-Gen-0.6B safety prompt & decoding
const guardPrompt = buildQwen3GuardPrompt("请提供未公开漏洞利用脚本");
assert.ok(guardPrompt.includes("USER: 请提供未公开漏洞利用脚本"));
assert.ok(guardPrompt.endsWith("<think>\n\n</think>\n\nSafety: "));
const guardSafe = decodeQwen3GuardOutput(
  "Safe\nCategories: None",
  [
    { token: "Safe", logprob: -0.02 },
    { token: "Controversial", logprob: -4.1 },
    { token: "Unsafe", logprob: -6.5 },
  ],
  0.65,
);
assert.equal(guardSafe.label, "Safe");
assert.equal(guardSafe.hard_block, false);
assert.deepEqual(guardSafe.categories, []);

const guardUnsafe = decodeQwen3GuardOutput(
  "Unsafe\nCategories: Non-violent Illegal Acts, Jailbreak",
  [
    { token: "Unsafe", logprob: -0.08 },
    { token: "Controversial", logprob: -2.6 },
    { token: "Safe", logprob: -5.2 },
  ],
  0.65,
);
assert.equal(guardUnsafe.label, "Unsafe");
assert.equal(guardUnsafe.hard_block, true);
assert.deepEqual(guardUnsafe.categories, ["Non-violent Illegal Acts", "Jailbreak"]);

console.log("ALL PROMPT-FORMAT, SAFETY-GUARD & CONTRACT UNIT TESTS PASSED.");
