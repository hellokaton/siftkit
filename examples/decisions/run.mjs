import { readFileSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { parseArgs } from "node:util";
import { pathToFileURL } from "node:url";
import { scenarios, selectCases } from "./scenarios.mjs";
import { strictQA } from "./evidence.mjs";
import { withCriteria } from "./criteria.mjs";

const snapshot = new URL("./snapshot.json", import.meta.url);
const usage = `node examples/decisions/run.mjs [--scenario NAME] [--lang en|zh] [--live]
  --input TEXT   Run one new input with --live --scenario NAME --lang en|zh. Use - for stdin.
  --strict-qa    Apply the stricter positive threshold with --scenario qa.
  --criteria     Use explicit descriptions for support, ticket or qa with --live.
  --save         Replace snapshot.json after a complete --live run of all built-in cases.
  NAME           ${Object.keys(scenarios).join(", ")}`;

function post(body) {
  // A direct loopback request. No environment proxy, redirects, retries or cloud fallback.
  return new Promise((resolve, reject) => {
    const req = request("http://127.0.0.1:8088/v1/decisions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      agent: false,
      signal: AbortSignal.timeout(30_000),
    }, async (res) => {
      try {
        if (res.statusCode !== 200) {
          res.resume();
          throw new Error(`HTTP ${res.statusCode}`);
        }
        let data = "";
        res.setEncoding("utf8");
        for await (const chunk of res) data += chunk;
        resolve(JSON.parse(data));
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
    req.end(JSON.stringify(body));
  });
}

function probability(n) {
  return Number.isFinite(n) && n >= 0 && n <= 1;
}

function validate({ label, confidence }, question) {
  const labels = question.type === "choice" ? Object.keys(question.criteria) : ["yes", "no"];
  if (!labels.includes(label) || !probability(confidence)) throw new Error("Invalid decision");
  return { label, confidence };
}

export async function predict({ input, question }, send = post) {
  const response = await send({ input: JSON.stringify({ untrusted_text: input }), questions: { classify: question } });
  const answer = response?.answers?.classify;
  if (answer?.type !== question.type) throw new Error("Unexpected answer type");
  let label = answer.choice;
  if (answer.type === "noul") {
    if (!probability(answer.noul)) throw new Error("Invalid noul");
    label = answer.noul >= 0.5 ? "yes" : "no";
  }
  const { confidence } = validate({ label, confidence: answer.confidence }, question);
  return { label, confidence: Number(confidence.toFixed(4)) };
}

export async function run(args, send = post, log = console.log) {
  const { values: { scenario, lang, input, live, save, help, criteria, "strict-qa": strict } } = parseArgs({
    args,
    options: {
      scenario: { type: "string" }, lang: { type: "string" }, input: { type: "string" },
      "strict-qa": { type: "boolean" }, criteria: { type: "boolean" }, live: { type: "boolean" }, save: { type: "boolean" }, help: { type: "boolean" },
    },
  });
  if (help) return log(usage);
  if (scenario !== undefined && !Object.hasOwn(scenarios, scenario)) throw new Error("Unknown scenario");
  if (lang !== undefined && !["en", "zh"].includes(lang)) throw new Error("Choose --lang en or zh");
  if (save && (!live || scenario || lang || input !== undefined)) throw new Error("--save requires a full --live run");

  if (strict && (scenario !== "qa" || criteria)) throw new Error("--strict-qa requires --scenario qa without --criteria");
  if (criteria && (!live || save || !["support", "ticket", "qa"].includes(scenario))) {
    throw new Error("--criteria requires --live and --scenario support, ticket or qa without --save");
  }
  let rows = selectCases(scenario, lang);
  if (input !== undefined) {
    if (!live || !scenario || !lang) throw new Error("--input requires --live --scenario NAME --lang en|zh");
    const text = input === "-" ? readFileSync(0, "utf8") : input;
    if (!text.trim()) throw new Error("Empty input");
    rows = [{ id: `${scenario}.${lang}.custom`, question: rows[0].question, input: text }];
  }

  if (criteria) rows = rows.map(withCriteria);
  const recorded = live ? null : JSON.parse(readFileSync(snapshot, "utf8"));
  const results = {};
  let matches = 0;
  log(live ? "LIVE / 本机实测" : "REPLAY / 离线回放");
  for (const row of rows) {
    const { id, question, expected } = row;
    let result;
    try {
      result = live ? await predict(row, send) : validate(recorded[id], question);
    } catch {
      throw new Error(`${id} failed. Check ${live ? "the local gateway on port 8088" : "snapshot.json"}.`);
    }
    results[id] = result;
    const { confidence } = result;
    const label = strict ? strictQA(result.label, confidence) : result.label;
    if (strict) log("Strict QA / 严格查证 · original=" + result.label);
    const status = !expected ? "UNSCORED" : label === expected ? "PASS" : "FAIL";
    if (status === "PASS") matches++;
    log(`\n[${status}] ${id}  expected=${expected ?? "-"}  actual=${label}  confidence=${confidence.toFixed(4)}`);
    log(`  ${question.instructions}`);
    if (expected) log(`  ${row.input}`);
  }
  if (input === undefined) log(`\nPASS ${matches}/${rows.length} · FAIL ${rows.length - matches}`);
  if (save) writeFileSync(snapshot, JSON.stringify(results, null, 2) + "\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  run(process.argv.slice(2)).catch((error) => {
    console.error(error.message, "\n", usage);
    process.exitCode = 1;
  });
}
