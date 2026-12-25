import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { run } from "./recipes.ts";
import { sample, scenarios, type Scenario } from "./samples.ts";

const usage = `node examples/offline/run.ts [scenario] [--lang en|zh] [--show-input] [--json]
node examples/offline/run.ts <scenario> --input FILE|- [--json]`;
const names = Object.keys(scenarios) as Scenario[];

function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      list: { type: "boolean" },
      help: { type: "boolean", short: "h" },
      lang: { type: "string" },
      input: { type: "string" },
      "show-input": { type: "boolean" },
      json: { type: "boolean" },
    },
  });
  if (values.list || values.help) {
    console.log(usage);
    for (const name of names) console.log(name.padEnd(12), scenarios[name]);
    return;
  }

  const chosen = positionals[0] as Scenario | undefined;
  if (positionals.length > 1 || (chosen !== undefined && !names.includes(chosen))) {
    throw new Error("Choose one scenario from --list / 请从 --list 中选一个场景");
  }
  const { lang, input } = values;
  if (lang !== undefined && lang !== "en" && lang !== "zh") {
    throw new Error("--lang must be en or zh / 语言仅支持 en 或 zh");
  }

  const reports: (ReturnType<typeof run> & { label: string; html?: string })[] = [];
  function report(name: Scenario, label: string, html: string) {
    const result = run(name, html);
    reports.push({ label, ...(values["show-input"] && { html }), ...result });
    if (values.json) return;
    console.log(`\n[ ${name} / ${label} ]`);
    if (values["show-input"]) console.log(html);
    console.log("siftdom", JSON.stringify(result.model));
    console.log("app", result.app.action);
    if (result.scenario === "markdown") {
      if (result.app.markdown) console.log(result.app.markdown);
    } else {
      const { action, ...details } = result.app;
      console.log(JSON.stringify(details, null, 2));
    }
  }

  if (input !== undefined) {
    if (!chosen || lang !== undefined || !input) {
      throw new Error("Use --input with one scenario and no --lang / 本地输入需指定场景，省略 --lang");
    }
    report(chosen, "local", readFileSync(input === "-" ? 0 : input, "utf8"));
  } else {
    for (const name of chosen ? [chosen] : names) {
      for (const language of ["en", "zh"] as const) {
        if (lang && lang !== language) continue;
        report(name, language + " / sample", sample(name, language, false));
        report(name, language + " / contrast", sample(name, language, true));
      }
    }
  }
  if (values.json) console.log(JSON.stringify(reports, null, 2));
}

try {
  main();
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  console.error(usage);
  process.exitCode = 1;
}
