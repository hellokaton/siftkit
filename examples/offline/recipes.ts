import { extractSync } from "../../packages/siftdom/src/index.ts";
import type { Scenario } from "./samples.ts";

export function run(scenario: Scenario, html: string) {
  const page = extractSync(html, scenario === "markdown"
    ? { formats: ["markdown"], frontmatter: true }
    : { formats: ["text"] });
  const { modelVersion, title, publishedAt, isArticle, isArticleConfidence } = page;
  const model = { modelVersion, title, publishedAt, isArticle, isArticleConfidence };

  // Everything below is an application choice. No model calls or side effects.
  const blocks = page.bodyText?.split(/\n\n+/).map(s => s.trim()).filter(Boolean) ?? [];
  switch (scenario) {
    case "feed": {
      const excerpt = blocks[0];
      const app = title && publishedAt && excerpt && isArticle
        ? { action: "preview", card: { title, publishedAt, excerpt } }
        : { action: "hold", hasExcerpt: Boolean(excerpt) };
      return { scenario, model, app } as const;
    }
    case "markdown": {
      // We already know the user saved a guide. No article classifier gate.
      const app = page.markdown
        ? { action: "convert", markdown: page.markdown }
        : { action: "no-static-content" };
      return { scenario, model, app } as const;
    }
    case "triage": {
      const hasBody = blocks.length !== 0;
      const action = hasBody !== isArticle ? "review" : isArticle ? "queue" : "skip";
      return { scenario, model, app: { action, hasBody } } as const;
    }
    case "chunks": {
      // Keep the first occurrence and its 1-based position in the extracted text.
      const seen = new Set<string>();
      const chunks = [];
      const duplicates = [];
      for (const [i, text] of blocks.entries()) {
        if (seen.has(text)) duplicates.push(i + 1);
        else chunks.push({ block: i + 1, text });
        seen.add(text);
      }
      return { scenario, model, app: { action: chunks.length ? "index" : "empty", chunks, duplicates } } as const;
    }
  }
}
