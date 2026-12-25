import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { predict, run } from "./run.mjs";
import { scenarios, selectCases } from "./scenarios.mjs";

const snapshotFile = new URL("./snapshot.json", import.meta.url);
const initial = readFileSync(snapshotFile, "utf8");
const snapshot = JSON.parse(initial);
const rows = selectCases();

assert.ok(Object.keys(scenarios).length >= 8);
for (const [name, translations] of Object.entries(scenarios)) {
  for (const lang of ["zh", "en"]) {
    const { instructions, criteria, samples } = translations[lang];
    assert.ok(instructions.trim());
    const labels = criteria ? Object.keys(criteria) : ["yes", "no"];
    assert.ok(labels.length >= 2);
    assert.deepEqual(Object.keys(samples).sort(), labels.sort(), name);
    assert.ok(Object.values(samples).every((text) => text.trim()));
  }
}
assert.equal(new Set(rows.map((row) => row.input)).size, rows.length);
assert.deepEqual(Object.keys(snapshot).sort(), rows.map((row) => row.id).sort());
for (const result of Object.values(snapshot)) {
  assert.deepEqual(Object.keys(result).sort(), ["confidence", "label"]);
}

// Replay validates every saved result. Model mistakes must remain visible.
const offline = () => assert.fail("Unexpected request");
const output = [];
await run([], offline, (line) => output.push(line));
const failures = rows.filter(({ id, expected }) => snapshot[id].label !== expected);
assert.equal(output.filter((line) => line.includes("[FAIL]")).length, failures.length);
for (const { id, expected } of failures) {
  assert.ok(output.some((line) => line.includes(`[FAIL] ${id}  expected=${expected}  actual=${snapshot[id].label}`)));
}
assert.equal(output.at(-1), `\nPASS ${rows.length - failures.length}/${rows.length} · FAIL ${failures.length}`);

const filtered = [];
await run(["--scenario", "ticket", "--lang", "zh"], offline, (line) => filtered.push(line));
assert.equal(filtered.filter((line) => line.includes("ticket.zh.")).length, 3);
assert.ok(!filtered.join("").includes(".en."));

const local = (answer) => async () => ({ answers: { classify: answer }, extra: "discard this" });
const binary = rows[0];
const choice = selectCases("ticket", "en")[0];
for (const [noul, label] of [[0.49, "no"], [0.5, "yes"]]) {
  assert.deepEqual(await predict(binary, local({ type: "noul", noul, confidence: 0.12345 })),
    { label, confidence: 0.1235 });
}
assert.deepEqual(await predict(choice, local({ type: "choice", choice: "bug", confidence: 1 })),
  { label: "bug", confidence: 1 });
for (const answer of [
  { type: "noul", noul: 2, confidence: 0 },
  { type: "noul", noul: NaN, confidence: 1 },
  { type: "noul", noul: 0.3, confidence: -1 },
  { type: "noul", noul: 0.3 },
  { type: "choice", choice: "yes", confidence: 1 },
]) await assert.rejects(predict(binary, local(answer)));
await assert.rejects(predict(choice, local({ type: "choice", choice: "other", confidence: 0.8 })));

// Custom inputs are unscored. No example, expected label or custom text in stdout.
const custom = ["--scenario", "meeting", "--lang", "en", "--input", "sample text"];
const lines = [];
let sent;
await run(["--live", ...custom], async (body) => {
  sent = body;
  return local({ type: "noul", noul: 0.7, confidence: 0.1 })();
}, (line) => lines.push(line));
assert.deepEqual(sent, {
  input: JSON.stringify({ untrusted_text: "sample text" }),
  questions: { classify: { type: "noul", instructions: scenarios.meeting.en.instructions } },
});
assert.match(lines.join(""), /UNSCORED/);
assert.doesNotMatch(lines.join(""), /sample text|PASS|FAIL/);
for (const args of [
  custom, ["--save"], ["--lang", "fr"], ["--scenario", "unknown"],
  ["--live", "--save", ...custom], ["--live", "--save", "--lang", "zh"],
  ["--live", "--input", "no scenario"],
]) await assert.rejects(run(args, offline, () => {}), /requires|Choose|Unknown/);
await assert.rejects(run(["--live", "--save"], local(null), () => {}), /failed/);
assert.equal(readFileSync(snapshotFile, "utf8"), initial);
console.log(`Offline checks passed for ${rows.length} examples. Replay includes ${failures.length} mismatches.`);

const strictOutput = [];
await run(["--strict-qa", "--scenario", "qa", "--live", "--lang", "zh", "--input", "example"],
  local({ type: "noul", noul: 0.61, confidence: 0.04 }), line => strictOutput.push(line));
assert.ok(strictOutput.some(line => line.includes("original=yes")));
assert.ok(strictOutput.some(line => line.includes("actual=no")));
await assert.rejects(run(["--scenario", "support", "--strict-qa"], offline));
await assert.rejects(run(["--scenario", "qa", "--criteria", "--strict-qa", "--live"], offline));

// A reordered fixture would silently assign predictions to the wrong input.
const { createHash } = await import("node:crypto");
const manifest = JSON.parse(readFileSync(new URL("fixtures.json", import.meta.url), "utf8"));
for (const [file, digest] of Object.entries(manifest)) {
  const bytes = readFileSync(new URL(file, import.meta.url), "utf8").replaceAll("\r\n", "\n");
  assert.equal(createHash("sha256").update(bytes).digest("hex"), digest, "Changed fixture: " + file);
}
const { strictQA } = await import("./evidence.mjs");
assert.equal(strictQA("yes", 0.2), "yes");
assert.equal(strictQA("yes", 0.1999), "no");
assert.equal(strictQA("no", 1), "no");
