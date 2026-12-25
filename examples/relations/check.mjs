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
    assert.ok(count(r => r.lang === lang && r.input && r.votes[0] !== r.votes[3] &&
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
