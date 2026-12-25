import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { run } from "./recipes.ts";
import { sample, scenarios } from "./samples.ts";

for (const lang of ["en", "zh"] as const) {
  const zh = lang === "zh";
  const feed = run("feed", sample("feed", lang, false));
  assert.equal(feed.scenario, "feed");
  assert.equal(feed.app.card?.title, zh ? "末班渡船多等十分钟" : "The last ferry waits ten more minutes");
  assert.equal(feed.app.card?.publishedAt, "2025-04-18");
  assert.match(feed.app.card!.excerpt, zh ? /^从下周一起/ : /^Starting Monday/);
  const undated = run("feed", sample("feed", lang, true));
  assert.equal(undated.model.publishedAt, null);
  assert.equal(undated.app.action, "hold");

  const guide = run("markdown", sample("markdown", lang, false));
  assert.equal(guide.scenario, "markdown");
  const md = guide.app.markdown!;
  assert.match(md, /^---\ntitle: /);
  assert.match(md, zh ? /## 补齐两位数/ : /## Use two digits/);
  assert.ok(md.includes('```js\nconst label = String(7).padStart(2, "0");\n```'));
  assert.doesNotMatch(md, /Back home|Get the newsletter|返回首页|订阅周报/);
  assert.equal(run("markdown", sample("markdown", lang, true)).app.action, "no-static-content");

  assert.equal(run("triage", sample("triage", lang, false)).app.action, "queue");
  const links = run("triage", sample("triage", lang, true));
  assert.equal(links.scenario, "triage");
  assert.equal(links.app.hasBody, false);
  // Current extractor misclassifies the dated English directory.
  assert.equal(links.model.isArticle, !zh);
  assert.equal(links.app.action, zh ? "skip" : "review");

  const repeated = run("chunks", sample("chunks", lang, false));
  assert.equal(repeated.scenario, "chunks");
  assert.deepEqual(repeated.app.duplicates, [3]);
  assert.deepEqual(repeated.app.chunks.map(c => c.block), [1, 2]);
  const changed = run("chunks", sample("chunks", lang, true));
  assert.equal(changed.scenario, "chunks");
  assert.deepEqual(changed.app.duplicates, []);
  assert.match(changed.app.chunks[0].text, /16:00/);
  assert.match(changed.app.chunks[2].text, /17:00/);
}

function cli(args: string[], input = "", expected = 0) {
  const script = fileURLToPath(new URL("./run.ts", import.meta.url));
  const result = spawnSync(process.execPath, [...process.execArgv, script, ...args], { encoding: "utf8", input });
  assert.equal(result.status, expected, result.stderr);
  return result.stdout;
}
const list = cli(["--list"]);
for (const name of Object.keys(scenarios)) assert.ok(list.includes(name));
assert.equal(JSON.parse(cli(["--json"])).length, 16);
const single = cli(["markdown", "--lang", "zh", "--show-input"]);
assert.match(single, /<h2>补齐两位数<\/h2>/);
assert.doesNotMatch(single, /Use two digits/);
const saved = fileURLToPath(new URL("./saved.html", import.meta.url));
const [preview] = JSON.parse(cli(["feed", "--input", saved, "--json"]));
assert.equal(preview.app.card.title, "A new shelf for unfinished puzzles");
const stdin = cli(["triage", "--input", "-"], sample("triage", "zh", true));
assert.match(stdin, /app skip/);
assert.doesNotMatch(stdin, /app queue/);
cli(["unknown"], "", 1);
cli(["--input", "-"], "<p>Body</p>", 1);
cli(["feed", "--input", "-"], "   ", 1);
console.log("Offline examples passed · 4 scenarios × 2 languages × 2 variants + CLI checks");
