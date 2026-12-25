# Four offline HTML recipes

English · [简体中文](README.zh-CN.md)

Run these from the repository root with Node 24 or Node 22.18+. On Node 22.6–22.17 add `--experimental-strip-types` immediately after `node`. The examples run the bundled [siftdom](../../packages/siftdom) extractor on your CPU. They need no install, gateway, API key or network access and write only to stdout and stderr.

```sh
node examples/offline/run.ts --list
node examples/offline/run.ts triage --lang en --show-input
node examples/offline/run.ts
node examples/offline/test.ts
```

The second command compares two pages with the same title and date. Look at the English directory. In `siftdom-0.1.0` it gets `isArticle: true`, even though the extractor found no body. The app prints **`review`**. You can see the exact HTML above the decision.

## What changes between the two pages?

Each command runs a sample and a contrast in both languages. Use `--lang en` or `--lang zh` for one language. The `siftdom` line reports extractor fields. The `app` line shows what the [recipe](recipes.ts) would do. All actions are previews.

| Scenario | Sample | Contrast |
| --- | --- | --- |
| `feed` | Build a feed card from the saved ferry article's title, date (`2025-04-18`) and first extracted block. | Remove the date tag. The date becomes `null` and the article flag also flips. The card needs all three fields and a positive article flag, so it stays on `hold`. |
| `markdown` | Convert a photo numbering guide with front matter, a heading and a fenced JS example. | Leave only the page shell and a script tag. The extractor never runs page scripts and the app reports `no-static-content`. |
| `triage` | Queue a station essay when both the article flag and body are present. | Replace the story with a list of links. Both signals are absent in Chinese (`skip`). They disagree in English (`review`). |
| `chunks` | Split seed library instructions at blank lines. Keep blocks 1 and 2 and report block 3 as a duplicate. | Change just the return time from 16:00 to 17:00. Keep all three blocks. Exact matching after trimming cannot resolve a contradiction. |

For known guides and reference pages, `markdown` and `chunks` use extracted content even when `isArticle` is false. Neither checks that the text is complete. The feed recipe starts with HTML saved from an article link. It does not fetch or parse RSS.

## Try a saved page

```sh
node examples/offline/run.ts feed --input examples/offline/saved.html
node examples/offline/run.ts markdown --input - --json < examples/offline/saved.html
```

Replace [saved.html](saved.html) with a UTF-8 HTML file you can use locally. Pick one scenario and omit `--lang`. A dash reads stdin. `--json` prints an array of reports. Adding `--show-input` includes the full source, so keep private output local. Empty input, unreadable paths and invalid scenarios exit with code 1. A valid page with no extracted body still returns a report.

The [paired inputs](samples.ts) and saved page are original synthetic examples for learning. They provide no estimate of accuracy. Follow the [data policy](../../docs/DATA_POLICY.md) before sharing any alternative inputs.
