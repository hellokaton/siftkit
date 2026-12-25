// Build a classic script so the complete lab also works from a local file.
import { readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { sample, scenarios } from "../examples/offline/samples.ts";
import { selectCases } from "../examples/decisions/scenarios.mjs";
import { strictQA } from "../examples/decisions/evidence.mjs";
import { run } from "../examples/offline/recipes.ts";
import { strict as assert } from "node:assert";
import { runInNewContext } from "node:vm";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const strip = path => stripTypeScriptTypes(read(path)).replace(/^export default .*$/gm, "").replace(/^export /gm, "");
const snapshot = JSON.parse(read("examples/decisions/snapshot.json"));
const comparison = JSON.parse(read("examples/decisions/comparison.json"));
const cases = selectCases().map(row => ({
  ...row, observed: snapshot[row.id].label, revised: comparison[row.id]?.[1],
}));
for (const [i, row] of JSON.parse(read("examples/decisions/holdout.json")).entries()) {
  const { scenario, lang, expected, input } = row;
  const id = [scenario, lang, i].join(".");
  const [observed, revised] = comparison[id];
  cases.push({ id, question: selectCases(scenario, lang)[0].question, expected, input, observed, revised, heldOut: true });
}
const qaAnswers = JSON.parse(read("examples/decisions/qa-results.json"));
for (const [i, row] of JSON.parse(read("examples/decisions/qa-final.json")).entries()) {
  const [observed, confidence] = qaAnswers[i];
  cases.push({ id: "qa." + row.lang + ".final" + i, question: selectCases("qa", row.lang)[0].question,
    expected: row.expected, input: row.input, observed, revised: strictQA(observed, confidence),
    heldOut: true, strict: true, confidence });
}
const samples = {};
for (const key of Object.keys(scenarios)) {
  for (const lang of ["en", "zh"]) {
    samples[key + "." + lang] = [false, true].map(contrast => sample(key, lang, contrast));
  }
}
const bundle = [
  '"use strict"; window.siftLab = (() => {',
  strip("packages/siftdom/src/index.ts"),
  strip("examples/offline/recipes.ts").replace(/^import \{ extractSync \} from .*$/m, ""),
  'return { run, samples: ' + JSON.stringify(samples) + ', cases: ' + JSON.stringify(cases) + ' };',
  '})();',
].join("\n");
const window = {};
runInNewContext(bundle, { window, atob, URL, performance, TextDecoder, TextEncoder });
for (const [key, pair] of Object.entries(samples)) {
  const scenario = key.split(".")[0];
  for (const html of pair) {
    assert.equal(JSON.stringify(window.siftLab.run(scenario, html)), JSON.stringify(run(scenario, html)));
  }
}
writeFileSync(new URL("../website/lab-data.js", import.meta.url), bundle);
console.log("Browser bundle checked against CLI recipes. Recorded decisions:", cases.length);
