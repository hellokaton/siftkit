import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const { arms, rows } = JSON.parse(readFileSync(new URL("../../website/relations.json", import.meta.url)));
assert.deepEqual(arms, ["quick2097", "answer901", "answer902", "steps901", "steps902", "verify901", "verify902"]);
assert.equal(rows.length, 1000);
rows.forEach((row, i) => {
  assert.equal(row.id, i);
  assert.match(row.votes, /^[01]{7}$/);
  assert.ok([0, 1].includes(row.label));
  if (["semantic", "arithmetic"].includes(row.kind)) assert.ok(row.input && row.reason && row.draft);
});
const count = predicate => rows.filter(predicate).length;
assert.equal(count(r => r.input), 520);
assert.equal(count(r => r.label), 500);
assert.equal(count(r => r.secondLabel !== undefined), 7);
for (const lang of ["zh", "en"]) {
  assert.equal(count(r => r.lang === lang), 500);
  for (const fixed of [true, false]) {
    assert.ok(count(r => r.lang === lang && r.input &&
      (Number(r.votes[3]) === r.label) === fixed) > 1);
  }
}
const stats = arms.map((_, i) => {
  const correct = r => Number(r.votes[i]) === r.label;
  return [count(correct), count(r => r.kind !== "business" && correct(r)), count(r => !r.label && !correct(r))];
});
assert.deepEqual(stats, [
  [834,597,4], [769,532,30], [777,541,14], [875,637,18],
  [907,668,6], [903,665,17], [904,666,17],
]);
assert.equal(count(r => Number(r.votes[3]) === (r.secondLabel ?? r.label)), 870);
console.log("Verified seven runs, paired cases, error counts and alternate labels.");

const readResults = path => JSON.parse(readFileSync(new URL(path, import.meta.url)));
const local = readResults("./local.json");
assert.deepEqual(local.models, ["SiftJev-4B", "Qwen3.5-4B", "Qwen3.5-9B"]);
assert.equal(local.cases.length, 120);
assert.equal(new Set(local.cases.map(r => r.id)).size, 120);
assert.equal(local.cases.filter(r => r.lang === "zh").length, 60);
assert.deepEqual(["qa", "support", "ticket"].map(task =>
  local.cases.filter(r => r.task === task).length), [72, 24, 24]);
const localStats = local.models.map((_, i) => {
  const hits = local.cases.filter(r => r.predictions[i][0] === r.label);
  const elapsed = local.cases.map(r => r.predictions[i][1]).sort((a, b) => a - b);
  return [hits.filter(r => r.task === "qa").length,
    hits.filter(r => ["support", "ticket"].includes(r.task)).length,
    hits.length, Math.round((elapsed[59] + elapsed[60]) / 2)];
});
assert.deepEqual(localStats, [[62, 47, 109, 381], [61, 48, 109, 383], [66, 46, 112, 655]]);
for (const path of ["../../README.md", "../../README.zh-CN.md"]) {
  const guide = readFileSync(new URL(path, import.meta.url), "utf8");
  localStats.forEach(([qa, other, total, ms], i) => {
    const row = guide.split("\n").find(line => line.replaceAll("*", "").startsWith(`| ${local.models[i]} |`));
    assert.ok(row?.includes(`| ${qa}/72 | ${other}/48 | ${total}/120 | ${ms} ms |`), path);
  });
}
assert.equal(local.cases.filter(r => r.lang === "en").length, 60);

const dev = readResults("./selection.json");
assert.deepEqual(dev.models, ["steps901", "Qwen3.5-4B (pruned)", "Phi-4-mini-instruct", "Qwen3.5-2B", "Qwen3.5-0.8B"]);
assert.equal(dev.cases.length, 1000);
assert.equal(dev.cases.filter(r => r.qa).length, 760);
assert.deepEqual(dev.models.map((_, i) => {
  const hits = dev.cases.filter(r => Number(r.votes[i]) === r.label);
  return [hits.length, hits.filter(r => r.qa).length];
}), [[903, 669], [801, 562], [764, 540], [637, 424], [521, 385]]);
console.log("Verified the Q4 comparison and the separate development set.");
