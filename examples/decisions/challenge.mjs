import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { parseArgs } from "node:util";
import { selectCases } from "./scenarios.mjs";
import { review } from "./review.mjs";

const { values: { live, save, details } } = parseArgs({
  options: { live: { type: "boolean" }, save: { type: "boolean" }, details: { type: "boolean" } },
});
if (save && !live) throw new Error("Use --save with --live");
const read = name => JSON.parse(readFileSync(new URL(name, import.meta.url), "utf8"));
const rows = read("challenge.json");
const votes = live ? [] : read("votes.json");
const known = new Set([...selectCases(), ...read("holdout.json")].map(r => r.input.trim()));
assert.equal(rows.length, 72);
// One-based positions in the frozen file. Keep both in the primary report.
const overlaps = new Set([45, 63]);
const sensitivity = [0, 0, 0, 0, 0];
const counts = { all: [0, 0, 0, 0, 0] };
for (const [i, {scenario, lang, input, expected}] of rows.entries()) {
  assert.ok(input.trim() && !known.has(input.trim()));
  known.add(input.trim());
  const variants = selectCases(scenario, lang);
  const legal = label => variants.some(r => r.expected === label);
  assert.ok(legal(expected));
  const group = scenario + "." + lang;
  counts[group] ??= [0, 0, 0, 0, 0];
  const row = { id: group + "." + i, input, question: variants[0].question };
  const pair = live ? [] : [...votes[i]];
  const decision = await review(row, live ? undefined : async () => ({ label: pair.shift() }));
  assert.ok(!pair.length && decision.votes.every(legal));
  if (live) votes.push(decision.votes);
  const wrong = decision.votes[0] !== expected;
  const reviewNeeded = decision.route === "review";
  if (reviewNeeded) assert.ok(!("label" in decision));
  const groups = [counts[group], counts.all];
  if (!overlaps.has(i + 1)) groups.push(sensitivity);
  for (const acc of groups) {
    acc[0]++;
    acc[1] += Number(wrong);
    acc[2] += Number(reviewNeeded);
    acc[3] += Number(wrong && reviewNeeded);
    acc[4] += Number(!reviewNeeded && decision.label !== expected);
  }
  if (details) console.log(row.id, { input, expected, ...decision });
}
assert.equal(votes.length, rows.length);
console.log(live ? "LOCAL / 本机" : "REPLAY / 回放", "n, original errors, review, errors referred, errors still suggested");
for (const [name, stats] of Object.entries(counts)) {
  if (name !== "all") assert.equal(stats[0], 12);
  console.log(name.padEnd(14), ...stats);
}
assert.equal(sensitivity[0], rows.length - overlaps.size);
console.log("Post hoc check excluding challenge items 45 and 63", ...sensitivity);
if (save) writeFileSync(new URL("votes.json", import.meta.url), JSON.stringify(votes, null, 2) + "\n");
