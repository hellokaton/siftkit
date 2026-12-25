# siftdom

Zero-dependency bilingual (ZH/EN) HTML article, Markdown, title, publish date, and `isArticle` extractor powered by 2-stage stacked quantized GBDTs and 1D Viterbi DP (`65.67 KB` gzipped, `~2.7–5.3 ms` warm CPU).

## Usage

```ts
import { extractSync } from "./src/index.ts";

const result = extractSync(html, {
  url: "https://example.com/2026/12/post",
  formats: ["text", "markdown"],
});

console.log({
  isArticle: result.isArticle,
  title: result.title,
  publishedAt: result.publishedAt,
  markdown: result.markdown,
});
```

## Benchmarks & Known Gaps

See [`../../docs/BENCHMARKS.md`](../../docs/BENCHMARKS.md#1-siftdom--locked-blind-benchmark-pass) for the locked 442-page blind scorecard, independent 28-page live OOS audit (`28/28`), and honest gaps.

## Test

```bash
node ./tests/smoke.test.ts
```
