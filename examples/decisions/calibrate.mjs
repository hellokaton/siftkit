// The two earlier QA splits are now development data for this new experiment.
import { readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import assert from "node:assert/strict";
import { selectCases } from "./scenarios.mjs";
import { predict } from "./run.mjs";
import { missingEvidence, strictQA, qaCut } from "./evidence.mjs";

const { values: { live, save, fit, details } } = parseArgs({
  options: { live: { type: "boolean" }, save: { type: "boolean" }, fit: { type: "boolean" }, details: { type: "boolean" } },
});
if (save && fit) throw new Error("Keep calibration.json frozen. Run --fit --live without --save.");
if (save && !live) throw new Error("Use --save with --live");
const read = name => JSON.parse(readFileSync(new URL(name, import.meta.url), "utf8"));
const prior = [...read("holdout.json"), ...read("challenge.json")];
const dev = prior.filter(r => r.scenario === "qa");
const used = new Set([...selectCases(), ...prior].map(r => r.input.trim()));
const record = async (rows, file, measure = live) => {
  assert.equal(rows.length, 48);
  const answers = measure ? [] : read(file);
  for (const [i, { lang, input, expected }] of rows.entries()) {
    assert.ok(["en", "zh"].includes(lang) && ["yes", "no"].includes(expected) && input.trim());
    if (measure) {
      const question = selectCases("qa", lang)[0].question;
      const a = await predict({ input, question });
      const b = await predict({ input, question: missingEvidence(lang) });
      answers.push([a.label, a.confidence, b.label === "yes" ? "no" : "yes"]);
    }
    const [label, confidence, reverse] = answers[i];
    assert.ok(["yes", "no"].includes(label) && ["yes", "no"].includes(reverse));
    assert.ok(Number.isFinite(confidence) && confidence >= 0 && confidence <= 1);
  }
  assert.equal(answers.length, rows.length);
  if (measure && save) writeFileSync(new URL(file, import.meta.url), JSON.stringify(answers, null, 2) + "\n");
  return rows.map((r, i) => ({ ...r, answer: answers[i] }));
};
const classify = ([label, confidence], cut) => strictQA(label, confidence, cut);
const hits = (rows, cut) => rows.filter(r => classify(r.answer, cut) === r.expected).length;
const calibration = await record(dev, "calibration.json", live && fit);
// One shared cutoff. Prefer the smaller change on ties. No new examples touched yet.
const best = [0, .05, .1, .2, .3, .4, .5].reduce((a, b) => hits(calibration, b) > hits(calibration, a) ? b : a);
const cut = qaCut; // Locked on 48 earlier examples before opening qa-final.json.
if (!fit) assert.equal(best, cut, "Calibration changed. Keep the frozen development record.");
console.log(live && fit ? "LOCAL" : "REPLAY", "development", hits(calibration, 0), "→", hits(calibration, cut), "of", dev.length, "cut", cut, "best on development", best);
if (!fit) {
  console.log(live ? "LOCAL final" : "REPLAY final");
  const fresh = read("qa-final.json");
  for (const {input} of fresh) {
    assert.ok(!used.has(input.trim()));
    used.add(input.trim());
  }
  const test = await record(fresh, "qa-results.json");
  for (const lang of ["zh", "en", "all"]) {
    const rows = test.filter(r => lang === "all" || lang === r.lang);
    assert.equal(rows.length, lang === "all" ? 48 : 24);
    const fp = c => rows.filter(r => r.expected === "no" && classify(r.answer, c) === "yes").length;
    const fn = c => rows.filter(r => r.expected === "yes" && classify(r.answer, c) === "no").length;
    console.log(lang, { n: rows.length, original: hits(rows, 0), stricter: hits(rows, cut),
      reversed: rows.filter(r => r.expected === r.answer[2]).length,
      falseYes: [fp(0), fp(cut)], falseNo: [fn(0), fn(cut)] });
  }
  if (details) for (const r of test) console.log({ ...r, stricter: classify(r.answer, cut) });
}
