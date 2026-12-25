// A paired experiment. Freeze both question templates before opening holdout.json.
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { parseArgs } from "node:util";
import { predict } from "./run.mjs";
import { selectCases } from "./scenarios.mjs";
import { withCriteria } from "./criteria.mjs";

const { values: { live, save, details } } = parseArgs({
  options: { live: { type: "boolean" }, save: { type: "boolean" }, details: { type: "boolean" } },
});
if (save && !live) throw new Error("Use --save with --live");
const read = name => JSON.parse(readFileSync(new URL(name, import.meta.url), "utf8"));
const development = selectCases().filter(row => withCriteria(row) !== row);
const holdout = read("holdout.json").map(({ scenario, lang, input, expected }, i) => {
  const variants = selectCases(scenario, lang);
  assert.ok(variants.some(r => r.expected === expected));
  assert.ok(input.trim());
  return { id: [scenario, lang, i].join("."), input, expected, question: variants[0].question };
});
assert.equal(new Set([...selectCases(), ...holdout].map(r => r.input.trim())).size, selectCases().length + 72);
assert.equal(holdout.length, 72);
const records = live ? {} : read("comparison.json");
console.log(live ? "LOCAL / 本机" : "REPLAY / 回放");
for (const [group, rows] of Object.entries({ development, holdout })) {
  const counts = { all: [0, 0, 0, 0, 0] };
  for (const row of rows) {
    const { id, expected } = row;
    const [task, lang] = id.split(".");
    const key = task + "." + lang;
    counts[key] ??= [0, 0, 0, 0, 0];
    const revision = withCriteria(row);
    assert.notEqual(revision, row);
    if (live) records[id] = [(await predict(row)).label, (await predict(revision)).label];
    const pair = records[id];
    assert.equal(pair.length, 2);
    assert.ok(pair.every(label => selectCases(task, lang).some(item => item.expected === label)));
    const [a, b] = pair.map(label => Number(label === expected));
    for (const acc of [counts[key], counts.all]) {
      acc[0]++;
      acc[1] += a;
      acc[2] += b;
      acc[3] += Number(a < b);
      acc[4] += Number(a > b);
    }
    if (details) console.log(id, { expected, original: pair[0], revised: pair[1], input: row.input });
  }
  console.log(group, "    n    original    revised    fixed    regressed");
  for (const [name, stats] of Object.entries(counts)) {
    if (group === "holdout" && name !== "all") assert.equal(stats[0], 12);
    console.log(name.padEnd(14), ...stats);
  }
}
assert.equal(Object.keys(records).length, development.length + holdout.length);
if (save) writeFileSync(new URL("comparison.json", import.meta.url), JSON.stringify(records, null, 2) + "\n");
