// ============================================================================
// AUTO-COMPILED STANDALONE ZERO-DEPENDENCY MODULE: siftdom v2.0.0
// Generated on 2026-12-25T10:00:40.102477+00:00 (Strictly trained on domain-disjoint v2_train + v2_val ONLY)
// Heads: blockS1 (80t), blockS2 (53t),
//        date (41t), title (65t),
//        isArticle (71t) — Total: 310 quantized trees
// ============================================================================

/**
 * siftdom v2 Core Engine (Zero Runtime Dependencies, Pure TypeScript/JS).
 *
 * V2 Architectural Upgrades over V1 (`exp-a3`):
 *   1. Single-pass HTML5 arena parser (`indexOf('<')`) now extracts `<link rel="canonical">`,
 *      parses multi-line JSON-LD (`@graph` + `@id` + `Article` & `WebPage`), deduplicates KaTeX/MathML
 *      dual trees, applies CJK/punctuation-aware inline spacing, distinguishes data tables from legacy
 *      multi-paragraph layout tables, and clears outer-wrapper inherited chrome flags on containers
 *      holding >= 55% of page prose (fixing ASP.NET `<form>` & `.page-with-sidebar` zero-F1 bugs).
 *   2. 2-Stage Stacked Block/Passage GBDTs (`block_s1` 46-dim -> `block_s2` 30-dim neighborhood sequence
 *      + container consensus) + container-aware 1D Viterbi Dynamic Programming span smoothing & edge trimming.
 *   3. Multilingual Date Candidate Generator & Ranker (EN/ZH/FR/DE/ES/PT/IT/NL/RU/UK months, CJK/colon-safe
 *      ISO, European `DD.MM.YYYY`, 2-digit slash dates, lead-paragraph press datelines, canonical URL dates,
 *      SSR/WeChat script timestamps, and multi-`<article>` card / footnote / revision filtering).
 *   4. Exact-F1 Regression Title Ranker with CJK-bigram + Latin-word cross-channel similarity (`<h1>`,
 *      `og:title`, JSON-LD `headline`, `<title>` multi-separator prefix/suffix/brand stripping).
 *   5. URL-Dropout-Hardened `isArticle` Classifier combining Stage-2 contiguous narrative concentration
 *      vs repeated sibling card-grid dispersion, SaaS/commerce CTA traps, and URL path geometry.
 *   6. Compact `bfloat16` + `Uint16` binary forest packing (5 bytes/split, 3 bytes/leaf), unpacked once at
 *      module load into `Float32Array`s for zero-overhead `<5 ms` warm CPU inference.
 */

export interface ExtractOptions {
  url?: string | null;
  formats?: readonly ("text" | "markdown" | "html")[];
  frontmatter?: boolean;
}

export interface CodeBlockItem {
  language: string;
  code: string;
}

export interface ImageItem {
  url: string;
  alt: string;
}

export interface ExtractResult {
  modelVersion: string;
  isArticle: boolean;
  isArticleConfidence: number;
  title: string | null;
  titleConfidence: number;
  publishedAt: string | null;
  publishedAtRaw: string | null;
  publishedAtConfidence: number;
  authors: string[];
  bodyText?: string | null;
  markdown?: string | null;
  html?: string | null;
  wordCount: number;
  images?: ImageItem[];
  codeBlocks?: CodeBlockItem[];
  domain?: string;
  site?: string | null;
  description?: string | null;
  language?: string | null;
  parseTime: number;
}

// ── Context & Semantic Bitmasks ──────────────────────────────────────────────

const CTX_MAIN = 1 << 0;
const CTX_ARTICLE = 1 << 1;
const CTX_HEADER = 1 << 2;
const CTX_FOOTER = 1 << 3;
const CTX_NAV = 1 << 4;
const CTX_ASIDE = 1 << 5;
const CTX_FORM = 1 << 6;
const CTX_BUTTON = 1 << 7;
const CTX_CODE = 1 << 8;
const CTX_PRE = 1 << 9;
const CTX_TABLE = 1 << 10;
const CTX_BLOCKQUOTE = 1 << 11;
const CTX_FIGURE = 1 << 12;
const CTX_LINK = 1 << 13;
const CTX_HIDDEN = 1 << 14;
const CTX_CITE_OR_NOTE = 1 << 15;

const CHR_SIDEBAR = 1 << 0;
const CHR_RELATED = 1 << 1;
const CHR_COMMENT = 1 << 2;
const CHR_SHARE = 1 << 3;
const CHR_NEWSLETTER = 1 << 4;
const CHR_PROMO = 1 << 5;
const CHR_COOKIE = 1 << 6;
const CHR_FOOTER = 1 << 7;
const CHR_MENU = 1 << 8;
const CHR_BREADCRUMB = 1 << 9;
const CHR_BIO = 1 << 10;

const CNT_BODY = 1 << 0;
const CNT_BYLINE = 1 << 1;
const CNT_PUBLISH = 1 << 2;
const CNT_TITLE = 1 << 3;
const CNT_CALLOUT = 1 << 4;

const VOID_TAGS = new Set([
  "area", "base", "br", "col", "embed", "hr", "img", "input",
  "link", "meta", "param", "source", "track", "wbr",
]);

const RAW_TEXT_TAGS = new Set(["script", "style", "noscript", "template", "svg", "canvas", "iframe", "textarea", "select"]);

const BLOCK_TAGS = new Set([
  "address", "article", "aside", "blockquote", "body", "caption", "dd", "details",
  "dialog", "div", "dl", "dt", "fieldset", "figcaption", "figure", "footer", "form",
  "h1", "h2", "h3", "h4", "h5", "h6", "header", "hgroup", "hr", "li", "main", "nav",
  "ol", "p", "pre", "section", "summary", "table", "tbody", "td", "tfoot", "th", "thead", "tr", "ul",
]);

const P_CLOSERS = new Set([
  "address", "article", "aside", "blockquote", "details", "div", "dl", "fieldset",
  "figcaption", "figure", "footer", "form", "h1", "h2", "h3", "h4", "h5", "h6",
  "header", "hgroup", "hr", "main", "nav", "ol", "p", "pre", "section", "table", "ul",
]);

const NAMED_ENTITIES: Readonly<Record<string, string>> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  ndash: "–", mdash: "—", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”",
  hellip: "…", copy: "©", reg: "®", trade: "™", bull: "•", middot: "·",
  rarr: "→", larr: "←", uarr: "↑", darr: "↓", harr: "↔",
  times: "×", divide: "÷", plusmn: "±", ne: "≠", le: "≤", ge: "≥",
  deg: "°", euro: "€", pound: "£", yen: "¥", cent: "¢", sect: "§", para: "¶",
  laquo: "«", raquo: "»", lsaquo: "‹", rsaquo: "›", prime: "′", Prime: "″",
  minus: "−", infin: "∞", thinsp: " ", ensp: " ", emsp: " ", zwj: "", zwnj: "",
  alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", theta: "θ",
  pi: "π", lambda: "λ", sigma: "σ", mu: "μ", omega: "ω",
};

export function decodeEntities(raw: string): string {
  if (!raw || !raw.includes("&")) return raw;
  return raw.replace(/&(?:#x([0-9a-fA-F]{1,6})|#(\d{1,7})|([a-zA-Z][a-zA-Z0-9]{1,14}));?/g, (full, hex, dec, named) => {
    if (hex) {
      const cp = Number.parseInt(hex, 16);
      return cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : full;
    }
    if (dec) {
      const cp = Number.parseInt(dec, 10);
      return cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : full;
    }
    if (named && Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, named)) {
      return NAMED_ENTITIES[named]!;
    }
    const lower = named ? named.toLowerCase() : "";
    if (lower && Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, lower)) {
      return NAMED_ENTITIES[lower]!;
    }
    return full;
  });
}

const CJK_SINGLE_RE = /[\u2E80-\u9FFF\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFFEF]/;
const CJK_GLOBAL_RE = /[\u2E80-\u9FFF\uF900-\uFAFF]/g;
const NO_SPACE_BEFORE = ",.;:!?)]}，。；：！？）】》”’";
const NO_SPACE_AFTER = "([{（【《“‘";

function needsInlineSpace(prevCh: string, nextCh: string): boolean {
  if (!prevCh || !nextCh) return false;
  if (prevCh <= " " || nextCh <= " ") return false;
  if (NO_SPACE_BEFORE.includes(nextCh) || NO_SPACE_AFTER.includes(prevCh)) return false;
  if (CJK_SINGLE_RE.test(prevCh) && CJK_SINGLE_RE.test(nextCh)) return false;
  return true;
}

export function countWords(s: string): number {
  let words = 0, inWord = false, han = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if ((c >= 0x3400 && c <= 0x9fff) || (c >= 0x3040 && c <= 0x30ff)) {
      han++;
      inWord = false;
      continue;
    }
    const isSpace = c <= 32 || c === 160;
    if (!inWord && !isSpace) words++;
    inWord = !isSpace;
  }
  return words + Math.ceil(han / 2);
}

export function countCjk(s: string): number {
  if (!s) return 0;
  CJK_GLOBAL_RE.lastIndex = 0;
  let c = 0;
  while (CJK_GLOBAL_RE.exec(s) !== null) c++;
  return c;
}

function popcount(x: number): number {
  let n = x, c = 0;
  while (n) {
    n &= n - 1;
    c++;
  }
  return c;
}

function collapseWs(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

export function normKey(s: string | null | undefined): string {
  if (!s) return "";
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

// CJK-bigram + Latin-word multiset F1 (used for multilingual title consensus!)
export function mixedSimilarityF1(a: string | null | undefined, b: string | null | undefined): number {
  if (!a || !b) return 0;
  const tok = (s: string): string[] => {
    const nk = normKey(s);
    if (!nk) return [];
    const out: string[] = [];
    for (const part of nk.split(" ")) {
      if (!part) continue;
      if (/[\u3400-\u9fff]/.test(part)) {
        if (part.length === 1) out.push(part);
        else for (let i = 0; i < part.length - 1; i++) out.push(part.slice(i, i + 2));
      } else {
        out.push(part);
      }
    }
    return out;
  };
  const ta = tok(a);
  const tb = tok(b);
  if (!ta.length || !tb.length) return 0;
  const counts = new Map<string, number>();
  for (const w of tb) counts.set(w, (counts.get(w) || 0) + 1);
  let hits = 0;
  for (const w of ta) {
    const left = counts.get(w) || 0;
    if (left > 0) {
      hits++;
      counts.set(w, left - 1);
    }
  }
  return hits ? (2 * hits) / (ta.length + tb.length) : 0;
}

// ── DOM Arena Node Types ─────────────────────────────────────────────────────

export interface DomNode {
  id: number;
  stopId: number;
  tag: string;
  attrs: Record<string, string>;
  parent: number;
  children: number[];
  depth: number;
  ctx: number;
  ownChrome: number;
  chrome: number;
  content: number;
  text: string;
}

export interface ParsedDocument {
  nodes: DomNode[];
  bodyIdx: number;
  headTitle: string;
  canonicalHref: string | null;
  baseHref: string | null;
  metaTags: Array<{ key: string; content: string; inHead: boolean }>;
  jsonLdRaw: string[];
  ssrScripts: string[];
  wechatScriptDate: string | null;
  counts: {
    article: number;
    button: number;
    inputSelect: number;
    navLinks: number;
    table: number;
    pre: number;
    h1: number;
    h234: number;
    cardHeadings: number;
  };
}

const HIDDEN_STYLE_RE = /(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*hidden)\b/i;
const EXPLICIT_HIDDEN_CLASS_RE =
  /(?:^|\s)(?:hidden|sr[-_]?only|visually[-_]?hidden|screen[-_]?reader[-_]?(?:text|only)|a11y[-_]?hidden|u-visually-hidden|offscreen|line-numbers|rouge-gutter|lntd|hljs-ln-numbers|katex-html)(?=\s|$)/i;
const RESPONSIVE_SHOW_RE = /\b(?:sm|md|lg|xl|2xl):(?:block|flex|grid|table|inline|inline-block|inline-flex)\b/;

const SIDEBAR_WRAPPER_GUARD_RE =
  /\b(?:(?:has|with|no)[-_]?sidebar|sidebar[-_]?(?:layout|wrapper|container|grid|content|main|page|enabled|disabled|none|left|right)|content[-_]?sidebar|main[-_]?sidebar[-_]?wrap)\b/i;
const COMMENT_WRAPPER_GUARD_RE = /\bcomments?[-_]?(?:open|enabled|closed|allowed|template|wrapper[-_]?page)\b/i;
const SHARE_WRAPPER_GUARD_RE = /\bshare[-_]?(?:article|post|story|page|container|layout)\b/i;

function classifyAttrs(tag: string, attrs: Record<string, string>): { hidden: boolean; ownChrome: number; content: number; citeOrNote: boolean } {
  const cls = attrs.class || "";
  const id = attrs.id || "";
  const role = (attrs.role || "").toLowerCase();
  const style = attrs.style || "";
  const useId = tag !== "article" && tag !== "main" && tag !== "section" && !/^h[1-6]$/.test(tag);
  const combined = `${cls} ${useId ? id : ""} ${attrs["aria-label"] || ""} ${attrs["data-testid"] || ""}`.toLowerCase();

  const neverHideTag = tag === "body" || tag === "html" || tag === "main" || tag === "article";
  const hidden =
    !neverHideTag &&
    (Object.prototype.hasOwnProperty.call(attrs, "hidden") ||
      HIDDEN_STYLE_RE.test(style) ||
      role === "tabpanel" && attrs["aria-hidden"] === "true" ||
      (attrs["aria-hidden"] === "true" && tag !== "span" && tag !== "math" && !/math|mjx/i.test(cls)) ||
      (EXPLICIT_HIDDEN_CLASS_RE.test(cls) && !RESPONSIVE_SHOW_RE.test(cls)));

  let ownChrome = 0;
  if (!neverHideTag) {
    if (role === "navigation" || /\b(?:navbar|nav[-_](?:bar|menu|links|list|items)|site[-_]header|top[-_]bar|main[-_]menu|mobile[-_]menu|toc\b|table[-_]of[-_]contents)\b/.test(combined)) {
      ownChrome |= CHR_MENU;
    }
    if (
      role === "complementary" ||
      (/\b(?:sidebar|side[-_]bar|right[-_]rail|left[-_]rail|widget[-_]area)\b/.test(combined) && !SIDEBAR_WRAPPER_GUARD_RE.test(combined))
    ) {
      ownChrome |= CHR_SIDEBAR;
    }
    if (/\b(?:related[-_]?(?:posts?|articles?|stories|content|links|news)|recommend(?:ed|ations)?|more[-_]stories|read[-_]next|also[-_]read|further[-_]reading|you[-_]may[-_]like)\b/.test(combined)) {
      ownChrome |= CHR_RELATED;
    }
    if (
      (/\b(?:comments?[-_]?(?:area|section|list|box|form|respond|thread)|disqus|utterances|giscus)\b|^comments?$/.test(combined)) &&
      tag !== "code" &&
      !COMMENT_WRAPPER_GUARD_RE.test(combined)
    ) {
      ownChrome |= CHR_COMMENT;
    }
    if (/\b(?:share[-_]?(?:buttons?|bar|box|links|widget|tools)|social[-_]?(?:share|bar|links))\b/.test(combined) && !SHARE_WRAPPER_GUARD_RE.test(combined)) {
      ownChrome |= CHR_SHARE;
    }
    if (/\b(?:newsletter[-_]?(?:signup|box|form|widget|cta)|subscribe[-_]?(?:box|form|widget|cta)|mailing[-_]list)\b/.test(combined)) {
      ownChrome |= CHR_NEWSLETTER;
    }
    if (/\b(?:ad[-_]?(?:unit|slot|banner|container|box)|banner[-_]ad|sponsor[-_]box|upsell|advertisement)\b/.test(combined)) {
      ownChrome |= CHR_PROMO;
    }
    if (role === "dialog" || /\b(?:cookie[-_]?(?:banner|consent|notice|bar)|gdpr[-_]?banner|consent[-_]?modal|popup[-_]?modal)\b/.test(combined)) {
      ownChrome |= CHR_COOKIE;
    }
    if (role === "contentinfo" || /\b(?:site[-_]footer|page[-_]footer|global[-_]footer|icp[-_])\b/.test(combined)) {
      ownChrome |= CHR_FOOTER;
    }
    if (/\b(?:breadcrumbs?)\b/.test(combined)) {
      ownChrome |= CHR_BREADCRUMB;
    }
    if (/\b(?:author[-_]?(?:bio|box|card|info|profile)|about[-_]the[-_]author)\b/.test(combined)) {
      ownChrome |= CHR_BIO;
    }
  }

  let content = 0;
  const itemprop = (attrs.itemprop || "").toLowerCase();
  if (
    itemprop === "articlebody" ||
    itemprop === "text" ||
    id === "js_content" ||
    /\b(?:article[-_]?(?:body|content|text|main)|post[-_]?(?:body|content|text)|entry[-_]content|markdown[-_]?(?:body|preview)|rich_media_content|story[-_]?(?:body|content)|single[-_]?post[-_]?content|prose)\b/.test(combined)
  ) {
    content |= CNT_BODY;
  }
  if (itemprop === "author" || /\b(?:byline|author[-_]name|post[-_]author)\b/.test(combined)) content |= CNT_BYLINE;
  if (
    itemprop === "datepublished" ||
    itemprop === "datecreated" ||
    id === "publish_time" ||
    /\b(?:publish[-_]?(?:date|time)|pub[-_]?date|post[-_]date|entry[-_]date|article[-_]date|dateline|timestamp)\b/.test(combined)
  ) {
    content |= CNT_PUBLISH;
  }
  if (itemprop === "headline" || id === "activity-name" || /\b(?:article[-_]title|post[-_]title|entry[-_]title|headline)\b/.test(combined)) {
    content |= CNT_TITLE;
  }
  if (/\b(?:callout|admonition|note|tip|warning|caution|important|sidenote)\b/.test(combined)) {
    content |= CNT_CALLOUT;
  }

  const citeOrNote =
    tag === "cite" ||
    role === "doc-noteref" ||
    role === "doc-endnotes" ||
    role === "doc-bibliography" ||
    /\b(?:footnotes?|endnotes?|references|bibliography|reflist|cite[-_]?note|citation)\b/.test(combined);

  return { hidden, ownChrome, content, citeOrNote };
}

function parseAttributes(rawAttrStr: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  if (!rawAttrStr) return attrs;
  const len = rawAttrStr.length;
  let i = 0;
  while (i < len) {
    while (i < len && rawAttrStr.charCodeAt(i) <= 32) i++;
    if (i >= len || rawAttrStr[i] === "/") {
      i++;
      continue;
    }
    const nameStart = i;
    while (
      i < len &&
      rawAttrStr.charCodeAt(i) > 32 &&
      rawAttrStr[i] !== "=" &&
      rawAttrStr[i] !== "/" &&
      rawAttrStr[i] !== ">"
    ) {
      i++;
    }
    const name = rawAttrStr.slice(nameStart, i).toLowerCase();
    if (!name) {
      i++;
      continue;
    }
    while (i < len && rawAttrStr.charCodeAt(i) <= 32) i++;
    if (i < len && rawAttrStr[i] === "=") {
      i++;
      while (i < len && rawAttrStr.charCodeAt(i) <= 32) i++;
      if (i < len && (rawAttrStr[i] === '"' || rawAttrStr[i] === "'")) {
        const quote = rawAttrStr[i]!;
        i++;
        const valStart = i;
        const closeIdx = rawAttrStr.indexOf(quote, i);
        if (closeIdx === -1) {
          attrs[name] = decodeEntities(rawAttrStr.slice(valStart));
          break;
        }
        attrs[name] = decodeEntities(rawAttrStr.slice(valStart, closeIdx));
        i = closeIdx + 1;
      } else {
        const valStart = i;
        while (i < len && rawAttrStr.charCodeAt(i) > 32 && rawAttrStr[i] !== ">") i++;
        attrs[name] = decodeEntities(rawAttrStr.slice(valStart, i));
      }
    } else {
      attrs[name] = "";
    }
  }
  return attrs;
}

export function parseHtmlArena(html: string): ParsedDocument {
  const nodes: DomNode[] = [
    {
      id: 0,
      stopId: 0,
      tag: "#root",
      attrs: {},
      parent: -1,
      children: [],
      depth: 0,
      ctx: 0,
      ownChrome: 0,
      chrome: 0,
      content: 0,
      text: "",
    },
  ];
  const stack: number[] = [0];
  let bodyIdx = 0;
  let inHeadSection = false;
  let headTitle = "";
  let fallbackTitle = "";
  let canonicalHref: string | null = null;
  let baseHref: string | null = null;
  let wechatScriptDate: string | null = null;
  const hasWechatHint = html.includes("rich_media_content") || html.includes("js_content");

  const metaTags: Array<{ key: string; content: string; inHead: boolean }> = [];
  const jsonLdRaw: string[] = [];
  const ssrScripts: string[] = [];
  const counts = {
    article: 0,
    button: 0,
    inputSelect: 0,
    navLinks: 0,
    table: 0,
    pre: 0,
    h1: 0,
    h234: 0,
    cardHeadings: 0,
  };

  const len = html.length;
  let pos = 0;

  const pushText = (rawSlice: string) => {
    if (inHeadSection) return;
    const parentIdx = stack[stack.length - 1]!;
    const pNode = nodes[parentIdx]!;
    const preserveWs = (pNode.ctx & (CTX_PRE | CTX_CODE)) !== 0;
    if (!preserveWs && !/\S/.test(rawSlice)) {
      if (rawSlice.length > 0 && pNode.children.length > 0) {
        const lastChild = nodes[pNode.children[pNode.children.length - 1]!]!;
        if (lastChild.tag === "#text") {
          if (!lastChild.text.endsWith(" ")) lastChild.text += " ";
        } else {
          const id = nodes.length;
          nodes.push({
            id,
            stopId: id,
            tag: "#text",
            attrs: {},
            parent: parentIdx,
            children: [],
            depth: stack.length,
            ctx: pNode.ctx,
            ownChrome: 0,
            chrome: pNode.chrome,
            content: pNode.content,
            text: " ",
          });
          pNode.children.push(id);
        }
      }
      return;
    }
    const decoded = decodeEntities(rawSlice);
    const id = nodes.length;
    nodes.push({
      id,
      stopId: id,
      tag: "#text",
      attrs: {},
      parent: parentIdx,
      children: [],
      depth: stack.length,
      ctx: pNode.ctx,
      ownChrome: 0,
      chrome: pNode.chrome,
      content: pNode.content,
      text: preserveWs ? decoded : decoded.replace(/[\t\r\n ]+/g, " "),
    });
    pNode.children.push(id);
  };

  const closeUpTo = (targetTag: string) => {
    for (let s = stack.length - 1; s >= 1; s--) {
      if (nodes[stack[s]!]!.tag === targetTag) {
        stack.length = s;
        return true;
      }
    }
    return false;
  };

  while (pos < len) {
    const lt = html.indexOf("<", pos);
    if (lt === -1) {
      if (pos < len) pushText(html.slice(pos));
      break;
    }
    if (lt > pos) pushText(html.slice(pos, lt));

    if (html[lt + 1] === "!") {
      if (html.startsWith("<!--", lt)) {
        const endComment = html.indexOf("-->", lt + 4);
        pos = endComment === -1 ? len : endComment + 3;
        continue;
      }
      if (html.startsWith("<![CDATA[", lt)) {
        const endCdata = html.indexOf("]]>", lt + 9);
        if (endCdata === -1) {
          pushText(html.slice(lt + 9));
          break;
        }
        pushText(html.slice(lt + 9, endCdata));
        pos = endCdata + 3;
        continue;
      }
      const gt = html.indexOf(">", lt + 2);
      pos = gt === -1 ? len : gt + 1;
      continue;
    }

    if (html[lt + 1] === "?") {
      const gt = html.indexOf(">", lt + 2);
      pos = gt === -1 ? len : gt + 1;
      continue;
    }

    if (html[lt + 1] === "/") {
      const gt = html.indexOf(">", lt + 2);
      if (gt === -1) break;
      const closeTag = html.slice(lt + 2, gt).trim().split(/\s+/)[0]?.toLowerCase() || "";
      if (closeTag === "head") inHeadSection = false;
      else if (closeTag && closeTag !== "html" && closeTag !== "body") {
        closeUpTo(closeTag);
      }
      pos = gt + 1;
      continue;
    }

    const firstCh = html.charCodeAt(lt + 1);
    const isAlpha = (firstCh >= 65 && firstCh <= 90) || (firstCh >= 97 && firstCh <= 122);
    if (!isAlpha) {
      pushText("<");
      pos = lt + 1;
      continue;
    }

    let scan = lt + 2;
    while (scan < len) {
      const c = html.charCodeAt(scan);
      if (c <= 32 || c === 47 || c === 62) break;
      scan++;
    }
    const tag = html.slice(lt + 1, scan).toLowerCase();

    let gt = scan;
    let quote = 0;
    while (gt < len) {
      const c = html.charCodeAt(gt);
      if (quote) {
        if (c === quote) quote = 0;
      } else if (c === 34 || c === 39) {
        quote = c;
      } else if (c === 62) {
        break;
      }
      gt++;
    }
    if (gt >= len) break;

    const rawAttrs = html.slice(scan, gt);
    const selfClosing = rawAttrs.endsWith("/") || VOID_TAGS.has(tag);
    const attrs = parseAttributes(rawAttrs);
    pos = gt + 1;

    if (tag === "head") {
      inHeadSection = !selfClosing;
      continue;
    }
    if (tag === "body") {
      inHeadSection = false;
    }

    if (tag === "base" && attrs.href && !baseHref) {
      baseHref = attrs.href.trim();
      continue;
    }

    if (tag === "link") {
      const rel = (attrs.rel || "").toLowerCase();
      if (rel && attrs.href && rel.split(/\s+/).includes("canonical")) {
        if (!canonicalHref || inHeadSection) canonicalHref = attrs.href.trim();
      }
      continue;
    }

    if (tag === "title") {
      const endIdx = html.toLowerCase().indexOf("</title", pos);
      if (endIdx !== -1) {
        const tVal = collapseWs(decodeEntities(html.slice(pos, endIdx)));
        if (tVal) {
          if ((inHeadSection || bodyIdx === 0) && !headTitle) headTitle = tVal;
          else if (!fallbackTitle) fallbackTitle = tVal;
        }
        const closeGt = html.indexOf(">", endIdx + 7);
        pos = closeGt === -1 ? len : closeGt + 1;
      }
      continue;
    }

    if (tag === "meta") {
      const content = (attrs.content || "").trim();
      if (content) {
        const inH = inHeadSection || bodyIdx === 0;
        for (const kName of ["property", "name", "itemprop", "http-equiv"]) {
          const k = (attrs[kName] || "").toLowerCase().trim();
          if (k) metaTags.push({ key: k, content, inHead: inH });
        }
      }
      continue;
    }

    if (RAW_TEXT_TAGS.has(tag)) {
      if (tag === "select") counts.inputSelect++;
      if (selfClosing) continue;
      const lowerClose = `</${tag}`;
      let searchFrom = pos;
      let endTagIdx = -1;
      while (searchFrom < len) {
        const idx = html.indexOf("</", searchFrom);
        if (idx === -1) break;
        if (html.slice(idx, idx + lowerClose.length).toLowerCase() === lowerClose) {
          const nextC = html.charCodeAt(idx + lowerClose.length);
          if (nextC === 62 || nextC <= 32 || nextC === 47) {
            endTagIdx = idx;
            break;
          }
        }
        searchFrom = idx + 2;
      }
      const inner = endTagIdx === -1 ? html.slice(pos) : html.slice(pos, endTagIdx);
      if (tag === "script") {
        const stype = (attrs.type || "").toLowerCase();
        if (stype.includes("ld+json") && inner.trim()) {
          jsonLdRaw.push(inner.trim());
        } else {
          if (hasWechatHint && !wechatScriptDate && (inner.includes("create_time") || inner.includes("var ct"))) {
            const wm =
              /\bcreate_time\s*:\s*['"](\d{4}-\d{2}-\d{2}(?:\s+\d{2}:\d{2}(?::\d{2})?)?)['"]/.exec(inner) ||
              /\bvar\s+ct\s*=\s*["'](\d{10})["']/.exec(inner);
            if (wm) wechatScriptDate = wm[1]!;
          }
          if (
            attrs.id === "__NEXT_DATA__" ||
            (inner.length < 300_000 &&
              /(?:publishedAt|publishTime|publish_time|datePublished|firstPublishedAt|pubDate|created_at|__NEXT_DATA__|__INITIAL_STATE__|__next_f|__NUXT__)/.test(
                inner,
              ))
          ) {
            ssrScripts.push(inner.slice(0, 200_000));
          }
        }
      }
      if (endTagIdx === -1) break;
      const closeGt = html.indexOf(">", endTagIdx + lowerClose.length);
      pos = closeGt === -1 ? len : closeGt + 1;
      continue;
    }

    // HTML5 implicit auto-closing rules
    const topTag = nodes[stack[stack.length - 1]!]!.tag;
    if (P_CLOSERS.has(tag) && topTag === "p") {
      stack.pop();
    } else if (tag === "li" && topTag === "li") {
      stack.pop();
    } else if ((tag === "dt" || tag === "dd") && (topTag === "dt" || topTag === "dd")) {
      stack.pop();
    } else if ((tag === "td" || tag === "th") && (topTag === "td" || topTag === "th")) {
      stack.pop();
    } else if (tag === "tr") {
      if (topTag === "td" || topTag === "th") stack.pop();
      if (nodes[stack[stack.length - 1]!]!.tag === "tr") stack.pop();
    }

    const parentIdx = stack[stack.length - 1]!;
    const pNode = nodes[parentIdx]!;

    let ctx = pNode.ctx;
    const role = (attrs.role || "").toLowerCase();
    if (tag === "main" || role === "main") ctx |= CTX_MAIN;
    if (tag === "article" || role === "article") {
      ctx |= CTX_ARTICLE;
      if (!(ctx & CTX_HIDDEN)) counts.article++;
    }
    if (tag === "header" || role === "banner") ctx |= CTX_HEADER;
    if (tag === "footer" || role === "contentinfo") ctx |= CTX_FOOTER;
    if (tag === "nav" || role === "navigation") ctx |= CTX_NAV;
    if (tag === "aside" || role === "complementary") ctx |= CTX_ASIDE;
    if (tag === "form" || role === "search") ctx |= CTX_FORM;
    if (tag === "button" || role === "button") {
      ctx |= CTX_BUTTON;
      if (!(ctx & CTX_HIDDEN)) counts.button++;
    }
    if (tag === "input") {
      const itype = (attrs.type || "").toLowerCase();
      if (itype !== "hidden") counts.inputSelect++;
    }
    if (tag === "code" || tag === "kbd" || tag === "samp") ctx |= CTX_CODE;
    if (tag === "pre") {
      ctx |= CTX_PRE;
      if (!(ctx & CTX_HIDDEN)) counts.pre++;
    }
    if (tag === "table") {
      ctx |= CTX_TABLE;
      if (!(ctx & CTX_HIDDEN)) counts.table++;
    }
    if (tag === "blockquote") ctx |= CTX_BLOCKQUOTE;
    if (tag === "figure") ctx |= CTX_FIGURE;
    if (tag === "a" && attrs.href) {
      ctx |= CTX_LINK;
      if ((ctx & CTX_NAV) !== 0) counts.navLinks++;
    }
    // KaTeX / MathJax annotation deduplication
    if (tag === "annotation" && /math|katex/i.test(pNode.attrs.class || pNode.tag)) {
      ctx |= CTX_HIDDEN;
    }

    const attrFlags = classifyAttrs(tag, attrs);
    if (attrFlags.hidden) ctx |= CTX_HIDDEN;
    if (attrFlags.citeOrNote) ctx |= CTX_CITE_OR_NOTE;
    const chrome = pNode.chrome | attrFlags.ownChrome;
    const content = pNode.content | attrFlags.content;

    if (!(ctx & CTX_HIDDEN)) {
      if (tag === "h1") counts.h1++;
      else if (tag === "h2" || tag === "h3" || tag === "h4") {
        counts.h234++;
        if (ctx & CTX_LINK) counts.cardHeadings++;
      }
      if (tag === "a" && /^h[2-4]$/.test(pNode.tag)) counts.cardHeadings++;
    }

    const id = nodes.length;
    nodes.push({
      id,
      stopId: id,
      tag,
      attrs,
      parent: parentIdx,
      children: [],
      depth: stack.length,
      ctx,
      ownChrome: attrFlags.ownChrome,
      chrome,
      content,
      text: "",
    });
    pNode.children.push(id);
    if (tag === "body" && bodyIdx === 0) bodyIdx = id;

    if (!selfClosing) {
      stack.push(id);
    }
  }

  for (let i = nodes.length - 1; i >= 1; i--) {
    const n = nodes[i]!;
    if (n.parent >= 0 && n.stopId > nodes[n.parent]!.stopId) {
      nodes[n.parent]!.stopId = n.stopId;
    }
  }
  nodes[0]!.stopId = nodes.length - 1;

  return {
    nodes,
    bodyIdx,
    headTitle: headTitle || fallbackTitle,
    canonicalHref,
    baseHref,
    metaTags,
    jsonLdRaw,
    ssrScripts,
    wechatScriptDate,
    counts,
  };
}

// ── Single-Pass Subtree Text & Link Counter ──────────────────────────────────

function appendInlineText(cur: string, chunk: string, preservePre: boolean): string {
  if (!chunk) return cur;
  if (preservePre) return cur + chunk;
  if (!cur) return chunk.replace(/^ +/, "");
  if (cur.endsWith(" ") || cur.endsWith("\n")) {
    return cur + (chunk.startsWith(" ") ? chunk.slice(1) : chunk);
  }
  if (chunk.startsWith(" ")) {
    const rest = chunk.slice(1);
    if (!rest) return cur + " ";
    // Remove artificial indentation space between two CJK characters (`<span>人工智能</span>\n<span>大模型</span>`)
    if (CJK_SINGLE_RE.test(cur[cur.length - 1]!) && CJK_SINGLE_RE.test(rest[0]!)) {
      return cur + rest;
    }
    return cur + " " + rest;
  }
  // No whitespace existed in HTML between inline elements (`<span>C</span>ycle` -> `"Cycle"`!)
  return cur + chunk;
}

export function nodeText(doc: ParsedDocument, nodeId: number, skipHidden = true): string {
  const root = doc.nodes[nodeId]!;
  if (root.tag === "#text") return root.text;
  const preservePre = root.tag === "pre";
  let out = "";
  for (let i = nodeId + 1; i <= root.stopId; i++) {
    const n = doc.nodes[i]!;
    if (skipHidden && (n.ctx & CTX_HIDDEN)) {
      i = n.stopId;
      continue;
    }
    if (n.tag === "br") {
      out += preservePre ? "\n" : " ";
    } else if ((n.tag === "td" || n.tag === "th") && out.length > 0 && !out.endsWith("| ") && !out.endsWith("\n")) {
      out = out.trimEnd() + " | ";
    } else if (n.tag === "tr" && out.length > 0 && !out.endsWith("\n")) {
      out = out.trimEnd() + "\n";
    } else if (BLOCK_TAGS.has(n.tag) && out.length > 0 && !/\s$/.test(out)) {
      out += preservePre ? "\n" : " ";
    } else if (n.tag === "#text") {
      out = appendInlineText(out, n.text, preservePre);
    }
  }
  return preservePre ? out.replace(/^\r?\n+|\s+$/g, "") : collapseWs(out);
}

export function extractBlockTextAndLinks(
  doc: ParsedDocument,
  nodeId: number,
  skipHidden = true,
): { text: string; linkWords: number; linkCount: number } {
  const root = doc.nodes[nodeId]!;
  const preservePre = root.tag === "pre";
  let out = "";
  let linkWords = 0;
  let linkCount = 0;
  let activeLinkStop = -1;
  let activeLinkBuf = "";

  for (let i = nodeId; i <= root.stopId; i++) {
    const n = doc.nodes[i]!;
    if (skipHidden && i > nodeId && (n.ctx & CTX_HIDDEN)) {
      i = n.stopId;
      continue;
    }
    if (activeLinkStop >= 0 && i > activeLinkStop) {
      linkWords += countWords(activeLinkBuf);
      activeLinkBuf = "";
      activeLinkStop = -1;
    }
    if (n.tag === "a" && activeLinkStop < 0 && n.attrs.href) {
      const h = n.attrs.href.trim();
      if (h && !h.startsWith("#") && !h.startsWith("javascript:")) {
        linkCount++;
        activeLinkStop = n.stopId;
        activeLinkBuf = "";
      }
    }
    if (i === nodeId) continue;
    if (n.tag === "br") {
      out += preservePre ? "\n" : " ";
      if (activeLinkStop >= 0) activeLinkBuf += " ";
    } else if ((n.tag === "td" || n.tag === "th") && out.length > 0 && !out.endsWith("| ") && !out.endsWith("\n")) {
      out = out.trimEnd() + " | ";
    } else if (n.tag === "tr" && out.length > 0 && !out.endsWith("\n")) {
      out = out.trimEnd() + "\n";
    } else if (BLOCK_TAGS.has(n.tag) && out.length > 0 && !/\s$/.test(out)) {
      out += preservePre ? "\n" : " ";
    } else if (n.tag === "#text") {
      out = appendInlineText(out, n.text, preservePre);
      if (activeLinkStop >= 0) activeLinkBuf += " " + n.text;
    }
  }
  if (activeLinkStop >= 0) {
    linkWords += countWords(activeLinkBuf);
  }
  const text = preservePre ? out.replace(/^\r?\n+|\s+$/g, "") : collapseWs(out);
  return { text, linkWords, linkCount };
}

// `justext` multilingual function-word / stopword density (EN + ZH + EU common function words)
const STOPWORDS = new Set([
  "the", "of", "and", "to", "in", "a", "is", "that", "for", "it", "as", "was", "with", "on", "by",
  "are", "be", "this", "from", "at", "or", "an", "have", "has", "not", "but", "which", "we", "can",
  "they", "their", "more", "will", "when", "into", "than", "also", "its", "our", "how", "about", "were",
  "had", "been", "would", "could", "should", "there", "what", "who", "all", "one", "if", "so", "no",
  // Common FR/DE/ES function words for multilingual WCXB articles
  "de", "la", "le", "les", "des", "en", "un", "une", "du", "est", "que", "dans", "pour", "sur", "par",
  "der", "die", "das", "und", "den", "von", "mit", "sich", "auf", "für", "ist", "im", "dem", "nicht",
  "el", "los", "las", "del", "por", "con", "una", "para", "es", "como", "más",
]);
const ZH_PARTICLES_RE = /[的了是在和与对将为等也而但从到中上下这那有被把让及或着过之于并更已都就还]/g;

export function stopwordDensity(text: string, wordCountVal: number, cjkCountVal: number): number {
  if (!text || wordCountVal <= 0) return 0;
  let hits = 0;
  if (cjkCountVal > 3) {
    ZH_PARTICLES_RE.lastIndex = 0;
    while (ZH_PARTICLES_RE.exec(text) !== null) hits++;
  }
  const latinWords = text.toLowerCase().match(/[a-zà-ÿ]{1,12}/g);
  if (latinWords) {
    for (const w of latinWords) if (STOPWORDS.has(w)) hits++;
  }
  return Math.min(1, hits / Math.max(wordCountVal, 1));
}

// ── Multilingual & CJK-Safe Date Parser (30+ EN/ZH/EU/Press/Slash Formats) ───

const MONTH_NAMES: Readonly<Record<string, number>> = {
  // English
  january: 1, jan: 1, february: 2, feb: 2, march: 3, mar: 3, april: 4, apr: 4,
  may: 5, june: 6, jun: 6, july: 7, jul: 7, august: 8, aug: 8,
  september: 9, sept: 9, sep: 9, october: 10, oct: 10, november: 11, nov: 11, december: 12, dec: 12,
  // French
  janvier: 1, janv: 1, "février": 2, fevrier: 2, "févr": 2, fevr: 2, "fév": 2, fev: 2,
  mars: 3, avril: 4, avr: 4, mai: 5, juin: 6, juillet: 7, juil: 7, "août": 8, aout: 8,
  septembre: 9, octobre: 10, novembre: 11, "décembre": 12, decembre: 12, "déc": 12,
  // German
  januar: 1, "jänner": 1, februar: 2, "märz": 3, maerz: 3, mrz: 3,
  juni: 6, juli: 7, oktober: 10, okt: 10, dezember: 12, dez: 12,
  // Spanish / Portuguese / Italian / Dutch
  enero: 1, ene: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7,
  agosto: 8, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12, dic: 12,
  janeiro: 1, fevereiro: 2, "março": 3, marco: 3, maio: 5, junho: 6, julho: 7,
  setembro: 9, outubro: 10, novembro: 11, dezembro: 12,
  gennaio: 1, febbraio: 2, aprile: 4, maggio: 5, giugno: 6, luglio: 7,
  settembre: 9, ottobre: 10, dicembre: 12,
  januari: 1, februari: 2, maart: 3, mei: 5, augustus: 8,
  // Russian & Ukrainian genitive
  "января": 1, "февраля": 2, "марта": 3, "апреля": 4, "мая": 5, "июня": 6,
  "июля": 7, "августа": 8, "сентября": 9, "октября": 10, "ноября": 11, "декабря": 12,
  "січня": 1, "лютого": 2, "березня": 3, "квітня": 4, "травня": 5, "червня": 6,
  "липня": 7, "серпня": 8, "вересня": 9, "жовтня": 10, "листопада": 11, "грудня": 12,
};

const MONTH_PAT = Object.keys(MONTH_NAMES)
  .sort((a, b) => b.length - a.length)
  .map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
  .join("|");

export function validYmd(y: number, m: number, d: number): string | null {
  if (y < 1990 || y > 2029 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return `${y}-${m < 10 ? "0" + m : m}-${d < 10 ? "0" + d : d}`;
}

function expandTwoDigitYear(rawY: string): number | null {
  const y = Number.parseInt(rawY, 10);
  if (rawY.length === 4) return y >= 1990 && y <= 2029 ? y : null;
  if (rawY.length === 2) {
    if (y >= 0 && y <= 28) return 2000 + y;
    if (y >= 90 && y <= 99) return 1900 + y;
  }
  return null;
}

export interface ParsedDateHit {
  iso: string;
  raw: string;
  hasPubCue: boolean;
  hasUpdCue: boolean;
  hasCopyCue: boolean;
  isAmbiguous: boolean;
}

const PUB_CUE_RE =
  /\b(?:published|posted|written|created|released|date|publi[ée]|post[ée]|ver[öo]ffentlicht|publicado)\b|发布|发表|发文|刊发|公布|时间|日期/i;
const UPD_CUE_RE =
  /\b(?:(?:last\s+)?updated|(?:last\s+)?modified|(?:last\s+)?edited|revised|mis[e]?\s+[àa]\s+jour|aktualisiert|actualizado)\b|更新|修改|修订|编辑于/i;
const STRICT_UPD_PREFIX_RE = /(?:updated|modified|revised|edited|更新(?:时间|于)?|最后更新|修改时间)\s*(?:on|at)?\s*[:：·\-]?\s*$/i;
const COPY_CUE_RE = /©|\b(?:copyright|all rights reserved)\b|版权所有|著作权/i;
const EU_DATE_CTX_RE = /\b(?:le|du|publi[ée]|post[ée]|am|vom|publicado|el)\b/i;

const ISO_YMD_RE = /(?<!\d)(199\d|20[0-2]\d)([-/.])(0?[1-9]|1[0-2])\2(0?[1-9]|[12]\d|3[01])(?!\d)/g;
const CJK_YMD_RE = /(?<!\d)(199\d|20[0-2]\d)\s*年\s*(0?[1-9]|1[0-2])\s*月\s*(0?[1-9]|[12]\d|3[01])\s*日/g;
const MONTH_FIRST_RE = new RegExp(
  `(?<![\\p{L}\\p{N}_])(?<mon>${MONTH_PAT})\\.?\\s+(?<d>\\d{1,2})(?:st|nd|rd|th|er)?\\.?\\s*(?:,\\s*|\\s+)(?<y>199\\d|20[0-2]\\d)(?!\\d)`,
  "giu",
);
const DAY_FIRST_RE = new RegExp(
  `(?<![\\p{L}\\p{N}_./-])(?<d>\\d{1,2})(?:st|nd|rd|th|er)?\\.?\\s+(?:de\\s+|d')?(?<mon>${MONTH_PAT})\\.?\\s*(?:(?:de\\s+|,\\s*)|\\s+)(?<y>199\\d|20[0-2]\\d)(?!\\d)`,
  "giu",
);
const YEAR_FIRST_TEXT_RE = new RegExp(
  `(?<![\\p{L}\\p{N}_./-])(?<y>199\\d|20[0-2]\\d)(?:\\s*,\\s*|\\s+)(?<mon>${MONTH_PAT})\\.?\\s+(?<d>\\d{1,2})(?:st|nd|rd|th)?(?!\\d)`,
  "giu",
);
const DOT_OR_DASH_DMY_RE = /(?<![\d/.-])(0?[1-9]|[12]\d|3[01])([.-])(0?[1-9]|1[0-2])\2(199\d|20[0-2]\d)(?![\d/.-])/g;
const SLASH_MDY_DMY_RE = /(?<![\d/.$-])(\d{1,2})\/(\d{1,2})\/(199\d|20[0-2]\d|\d{2})(?![\d/.%$-])/g;

export function extractDatesFromString(rawText: string, allowEpoch = false, preferEuDmy = false): ParsedDateHit[] {
  if (!rawText) return [];
  const s = rawText.trim();
  if (!s) return [];

  if (allowEpoch && /^\d{10}(?:\d{3})?$/.test(s)) {
    const ms = s.length === 13 ? Number(s) : Number(s) * 1000;
    const dt = new Date(ms);
    const iso = validYmd(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
    if (iso) return [{ iso, raw: s, hasPubCue: false, hasUpdCue: false, hasCopyCue: false, isAmbiguous: false }];
  }

  if (!/\d{4}|\d[/. -]\d/.test(s)) return [];

  const rawHits: Array<ParsedDateHit & { start: number; end: number; prio: number }> = [];
  const pushHit = (prio: number, iso: string | null, raw: string, idx: number, isAmbiguous = false) => {
    if (!iso) return;
    const end = idx + raw.length;
    const before = s.slice(Math.max(0, idx - 48), idx);
    const after = s.slice(end, Math.min(s.length, end + 32));
    if (/(?:施行|生效)日期[：:\s]*$/.test(before) || /^\s*起?(?:施行|生效)/.test(after)) return;
    const strictUpd = STRICT_UPD_PREFIX_RE.test(before);
    const hasPub = !strictUpd && (PUB_CUE_RE.test(before) || PUB_CUE_RE.test(after.slice(0, 14)));
    const hasUpd = strictUpd || UPD_CUE_RE.test(before) || (!hasPub && UPD_CUE_RE.test(after.slice(0, 14)));
    const hasCopy = COPY_CUE_RE.test(`${before} ${after}`);
    rawHits.push({ iso, raw, start: idx, end, prio, hasPubCue: hasPub, hasUpdCue: hasUpd, hasCopyCue: hasCopy, isAmbiguous });
  };

  if (s.includes("年")) {
    for (const m of s.matchAll(CJK_YMD_RE)) {
      pushHit(1, validYmd(+m[1]!, +m[2]!, +m[3]!), m[0], m.index!);
    }
  }
  for (const m of s.matchAll(ISO_YMD_RE)) {
    const prev = m.index! > 0 ? s[m.index! - 1]! : "";
    if (m[2] === "." && /[vV\d]/.test(prev)) continue;
    pushHit(1, validYmd(+m[1]!, +m[3]!, +m[4]!), m[0], m.index!);
  }
  for (const m of s.matchAll(MONTH_FIRST_RE)) {
    const mon = MONTH_NAMES[m.groups!.mon!.toLowerCase()];
    if (mon) pushHit(2, validYmd(+m.groups!.y!, mon, +m.groups!.d!), m[0], m.index!);
  }
  for (const m of s.matchAll(DAY_FIRST_RE)) {
    const mon = MONTH_NAMES[m.groups!.mon!.toLowerCase()];
    if (mon) pushHit(2, validYmd(+m.groups!.y!, mon, +m.groups!.d!), m[0], m.index!);
  }
  for (const m of s.matchAll(YEAR_FIRST_TEXT_RE)) {
    const mon = MONTH_NAMES[m.groups!.mon!.toLowerCase()];
    if (mon) pushHit(2, validYmd(+m.groups!.y!, mon, +m.groups!.d!), m[0], m.index!);
  }
  if (s.includes(".") || s.includes("-")) {
    for (const m of s.matchAll(DOT_OR_DASH_DMY_RE)) {
      const prev = m.index! > 0 ? s[m.index! - 1]! : "";
      if (m[2] === "." && /[vV]/.test(prev)) continue;
      pushHit(3, validYmd(+m[4]!, +m[3]!, +m[1]!), m[0], m.index!);
    }
  }
  if (s.includes("/")) {
    for (const m of s.matchAll(SLASH_MDY_DMY_RE)) {
      const y = expandTwoDigitYear(m[3]!);
      if (!y) continue;
      const a = +m[1]!, b = +m[2]!;
      const before = s.slice(Math.max(0, m.index! - 25), m.index!);
      const eu = preferEuDmy || EU_DATE_CTX_RE.test(before);
      if (a > 12 && b <= 12) pushHit(4, validYmd(y, b, a), m[0], m.index!, false);
      else if (b > 12 && a <= 12) pushHit(4, validYmd(y, a, b), m[0], m.index!, false);
      else if (a >= 1 && a <= 12 && b >= 1 && b <= 12) {
        pushHit(4, eu ? validYmd(y, b, a) : validYmd(y, a, b), m[0], m.index!, a !== b);
      }
    }
  }

  if (!rawHits.length) return [];
  rawHits.sort((a, b) => a.prio - b.prio || (b.end - b.start) - (a.end - a.start) || a.start - b.start);
  const chosen: Array<ParsedDateHit & { start: number; end: number }> = [];
  for (const h of rawHits) {
    if (chosen.some((c) => !(h.end <= c.start || h.start >= c.end))) continue;
    chosen.push(h);
  }
  chosen.sort((a, b) => a.start - b.start);
  return chosen;
}

export function extractUrlDate(rawUrl: string | null | undefined): { iso: string; compact: boolean } | null {
  if (!rawUrl) return null;
  let pathname = "";
  try {
    pathname = decodeURIComponent(new URL(rawUrl).pathname);
  } catch {
    pathname = rawUrl.split(/[?#]/)[0] || "";
  }
  const mSep = /(?:^|\/|[_-])(199\d|20[0-2]\d)[/-](0?[1-9]|1[0-2])[/-](0?[1-9]|[12]\d|3[01])(?=[/_.-]|$)/.exec(pathname);
  if (mSep) {
    const iso = validYmd(+mSep[1]!, +mSep[2]!, +mSep[3]!);
    if (iso) return { iso, compact: false };
  }
  const mHalf = /(?:^|\/)(199\d|20[0-2]\d)\/(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])(?=[/_.-]|$)/.exec(pathname);
  if (mHalf) {
    const iso = validYmd(+mHalf[1]!, +mHalf[2]!, +mHalf[3]!);
    if (iso) return { iso, compact: true };
  }
  const m8 = /(?:^|[/_-])(20[0-2]\d)(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])(?=[/_.-]|$)/.exec(pathname);
  if (m8) {
    const iso = validYmd(+m8[1]!, +m8[2]!, +m8[3]!);
    if (iso) return { iso, compact: true };
  }
  const m6 = /(?:\/(?:news|post|article|blog|p|d)|[_-])(2[0-6])(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])(?=[/_.#-]|$)/i.exec(pathname);
  if (m6) {
    const iso = validYmd(2000 + Number(m6[1]), +m6[2]!, +m6[3]!);
    if (iso) return { iso, compact: true };
  }
  return null;
}

// ── Relaxed Multi-Line JSON-LD & Structured Metadata Extractor ───────────────

export interface StructuredMeta {
  ogTitle: string | null;
  ogType: string | null;
  ogSiteName: string | null;
  ogDescription: string | null;
  ogImage: string | null;
  ogUrl: string | null;
  twitterTitle: string | null;
  canonicalUrl: string | null;
  language: string | null;
  authors: string[];
  metaPubDates: string[];
  metaModDates: string[];
  ldArticleCount: number;
  ldNonArticleCount: number;
  ldHeadlines: string[];
  ldNames: string[];
  ldArticlePubDates: string[];
  ldWebPagePubDates: string[];
  ldModDates: string[];
  ldAuthors: string[];
  ldUrls: string[];
  ssrPubDates: string[];
}

const ARTICLE_LD_RE =
  /^(?:Article|BlogPosting|NewsArticle|TechArticle|ScholarlyArticle|SocialMediaPosting|DiscussionForumPosting|Report|OpinionNewsArticle|AnalysisNewsArticle|ReportageNewsArticle|ReviewNewsArticle|BackgroundNewsArticle|LiveBlogPosting|Posting)$/i;
const WEBPAGE_LD_RE = /^(?:WebPage|ItemPage)$/i;
const NON_ARTICLE_LD_RE =
  /^(?:Product|ProductGroup|Offer|AggregateOffer|ItemList|CollectionPage|SearchResultsPage|SoftwareApplication|WebApplication|FAQPage|Store|AutoDealer|RealEstateListing)$/i;

const META_PUB_KEYS = new Set([
  "article:published_time", "article:published", "og:published_time", "datepublished",
  "publishdate", "publish_date", "pubdate", "firstpublishedtime", "dc.date", "dc.date.issued",
  "dc.date.published", "dcterms.created", "dcterms.issued", "datecreated", "published_at",
  "parsely-pub-date", "sailthru.date", "citation_publication_date", "citation_online_date", "date",
]);
const META_MOD_KEYS = new Set([
  "article:modified_time", "article:modified", "datemodified", "og:updated_time",
  "og:modified_time", "last-modified", "lastmodifiedtime", "dcterms.modified", "revised",
]);
const META_AUTHOR_KEYS = new Set([
  "author", "authors", "article:author", "dc.creator", "dcterms.creator",
  "parsely-author", "sailthru.author", "citation_author", "creator",
]);

function escapeControlsInJsonStrings(text: string): string {
  let out = "";
  let inStr = false;
  let esc = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (inStr) {
      if (esc) {
        out += ch;
        esc = false;
      } else if (ch === "\\") {
        out += ch;
        esc = true;
      } else if (ch === '"') {
        out += ch;
        inStr = false;
      } else if (ch === "\n") out += "\\n";
      else if (ch === "\r") out += "\\r";
      else if (ch === "\t") out += "\\t";
      else if (ch.charCodeAt(0) < 0x20) out += " ";
      else out += ch;
    } else {
      if (ch === '"') inStr = true;
      out += ch;
    }
  }
  return out;
}

function parseJsonRelaxed(raw: string): unknown {
  const t = raw.trim();
  if (!t) return null;
  try { return JSON.parse(t); } catch {}
  let cleaned = t
    .replace(/^\s*<!--\s*|\s*-->\s*$/g, "")
    .replace(/^\s*<!\[CDATA\[\s*|\s*\]\]>\s*$/g, "");
  cleaned = escapeControlsInJsonStrings(cleaned).replace(/,\s*([}\]])/g, "$1");
  try { return JSON.parse(cleaned); } catch {}
  if (cleaned.includes("&quot;") || cleaned.includes("&#34;")) {
    try { return JSON.parse(escapeControlsInJsonStrings(decodeEntities(cleaned))); } catch {}
  }
  return null;
}

function firstJsonStr(v: unknown): string | null {
  if (typeof v === "string") {
    const s = collapseWs(decodeEntities(v));
    return s || null;
  }
  if (Array.isArray(v)) {
    for (const it of v) {
      const s = firstJsonStr(it);
      if (s) return s;
    }
  } else if (v && typeof v === "object") {
    const r = v as Record<string, unknown>;
    return firstJsonStr(r["@value"] ?? r.name ?? r.text ?? r.url ?? r["@id"]);
  }
  return null;
}

function walkJsonLd(obj: unknown, out: StructuredMeta, depth = 0): void {
  if (!obj || typeof obj !== "object" || depth > 14) return;
  if (Array.isArray(obj)) {
    for (const it of obj) walkJsonLd(it, out, depth + 1);
    return;
  }
  const rec = obj as Record<string, unknown>;
  if (Array.isArray(rec["@graph"])) walkJsonLd(rec["@graph"], out, depth + 1);

  const rawType = rec["@type"];
  const types = Array.isArray(rawType) ? rawType : rawType ? [rawType] : [];
  let isArt = false;
  let isWp = false;
  for (const t of types) {
    if (typeof t !== "string") continue;
    const shortT = t.split("/").pop() || t;
    if (ARTICLE_LD_RE.test(shortT)) {
      out.ldArticleCount++;
      isArt = true;
    } else if (WEBPAGE_LD_RE.test(shortT)) {
      isWp = true;
    } else if (NON_ARTICLE_LD_RE.test(shortT)) {
      out.ldNonArticleCount++;
    }
  }

  const dp = firstJsonStr(rec.datePublished) || firstJsonStr(rec.dateCreated);
  const dm = firstJsonStr(rec.dateModified);
  if (dp) {
    if (isArt) out.ldArticlePubDates.push(dp);
    else out.ldWebPagePubDates.push(dp);
  }
  if (dm) out.ldModDates.push(dm);

  const hl = firstJsonStr(rec.headline);
  const nm = firstJsonStr(rec.name);
  if (hl && (isArt || isWp || out.ldArticleCount > 0 || types.length === 0)) {
    out.ldHeadlines.push(hl);
  }
  if (nm && (isArt || isWp)) {
    out.ldNames.push(nm);
  }

  if (isArt || isWp) {
    const u = firstJsonStr(rec.url) || firstJsonStr(rec.mainEntityOfPage);
    if (u && /^https?:\/\//i.test(u)) out.ldUrls.push(u);
  }

  const pushAuth = (a: unknown) => {
    if (typeof a === "string") {
      const s = collapseWs(decodeEntities(a));
      if (s && !s.startsWith("http") && s.length < 90) out.ldAuthors.push(s);
    } else if (a && typeof a === "object") {
      const ar = a as Record<string, unknown>;
      const n = firstJsonStr(ar.name);
      if (n && !n.startsWith("http") && n.length < 90) out.ldAuthors.push(n);
    }
  };
  if (Array.isArray(rec.author)) rec.author.forEach(pushAuth);
  else if (rec.author) pushAuth(rec.author);

  for (const [k, v] of Object.entries(rec)) {
    if (k === "@graph" || k === "author" || k === "publisher" || k === "image" || k === "logo") continue;
    if (v && typeof v === "object") walkJsonLd(v, out, depth + 1);
  }
}

const SSR_DATE_RE =
  /\\?"(?:publishedAt|publishTime|publish_time|datePublished|firstPublishedAt|first_published_at|pubDate|pub_time|articleDate)\\?"\s*:\s*(?:\\?"([^"\\]{8,40})\\?"|(1[5-8]\d{8}(?:\d{3})?)\b)/g;

export function resolveUrl(href: string | null | undefined, baseUrl: string | null): string | null {
  if (!href) return null;
  const h = href.trim();
  if (!h || h.startsWith("javascript:") || h.startsWith("data:") || h.startsWith("mailto:")) return null;
  if (/^https?:\/\//i.test(h)) return h;
  if (!baseUrl) return h;
  try {
    return new URL(h, baseUrl).toString();
  } catch {
    return h;
  }
}

export function extractStructuredMeta(doc: ParsedDocument, pageUrl: string | null): StructuredMeta {
  const htmlNode = doc.nodes.find((n) => n.tag === "html");
  const baseForResolve = resolveUrl(doc.baseHref, pageUrl) || pageUrl;
  const out: StructuredMeta = {
    ogTitle: null,
    ogType: null,
    ogSiteName: null,
    ogDescription: null,
    ogImage: null,
    ogUrl: null,
    twitterTitle: null,
    canonicalUrl: resolveUrl(doc.canonicalHref, baseForResolve),
    language: htmlNode?.attrs.lang?.trim() || null,
    authors: [],
    metaPubDates: [],
    metaModDates: [],
    ldArticleCount: 0,
    ldNonArticleCount: 0,
    ldHeadlines: [],
    ldNames: [],
    ldArticlePubDates: [],
    ldWebPagePubDates: [],
    ldModDates: [],
    ldAuthors: [],
    ldUrls: [],
    ssrPubDates: [],
  };

  if (doc.wechatScriptDate) out.metaPubDates.push(doc.wechatScriptDate);

  // Prefer <head> meta tags over <body> meta tags
  const sortedMeta = [...doc.metaTags].sort((a, b) => Number(b.inHead) - Number(a.inHead));
  for (const { key, content } of sortedMeta) {
    if (key === "og:title" && !out.ogTitle) out.ogTitle = collapseWs(content);
    else if (key === "og:type" && !out.ogType) out.ogType = content.toLowerCase();
    else if (key === "og:site_name" && !out.ogSiteName) out.ogSiteName = collapseWs(content);
    else if ((key === "og:description" || key === "description") && !out.ogDescription) out.ogDescription = collapseWs(content);
    else if ((key === "og:image" || key === "twitter:image") && !out.ogImage) out.ogImage = content;
    else if (key === "og:url" && !out.ogUrl) out.ogUrl = resolveUrl(content, baseForResolve) || content;
    else if (key === "twitter:title" && !out.twitterTitle) out.twitterTitle = collapseWs(content);
    else if (META_PUB_KEYS.has(key)) out.metaPubDates.push(content);
    else if (META_MOD_KEYS.has(key)) out.metaModDates.push(content);
    else if (META_AUTHOR_KEYS.has(key) && !content.startsWith("http") && content.length < 100) out.authors.push(collapseWs(content));
  }

  for (const raw of doc.jsonLdRaw) {
    const parsed = parseJsonRelaxed(raw);
    if (parsed !== null) {
      walkJsonLd(parsed, out);
    } else {
      const dp = /"datePublished"\s*:\s*"([^"]{8,40})"/.exec(raw)?.[1];
      if (dp) out.ldArticlePubDates.push(dp);
      const hl = /"headline"\s*:\s*"([^"\\]{4,250})"/.exec(raw)?.[1];
      if (hl) out.ldHeadlines.push(collapseWs(decodeEntities(hl)));
      if (/"@type"\s*:\s*"(?:News|Blog|Tech|Scholarly)?Article"/i.test(raw) || /"@type"\s*:\s*"BlogPosting"/i.test(raw)) {
        out.ldArticleCount++;
      }
    }
  }

  for (const scr of doc.ssrScripts) {
    SSR_DATE_RE.lastIndex = 0;
    let m;
    let hits = 0;
    while ((m = SSR_DATE_RE.exec(scr)) !== null && hits < 6) {
      const val = m[1] || m[2];
      if (val) {
        out.ssrPubDates.push(val);
        hits++;
      }
    }
  }

  return out;
}

// ── Multi-Separator Multilingual + CJK Title Brand Stripper ──────────────────

const STRONG_SEP_RE = /\s+(?:\||｜|\\|::|»|«|·|•)\s+|\s*(?:\||｜|»|«)\s*/g;
const DASH_SEP_RE = /\s+(?:—|–|-)\s+/g;
const ANY_SEP_RE = /\s+(?:\||｜|\\|::|»|«|·|•|—|–|-|_)\s+|\s*(?:\||｜|»|«)\s*|(?<=[\u4e00-\u9fff])_(?=[\u4e00-\u9fff])/g;
const NOT_BRAND_SUBTITLE_RE =
  /^(?:part\s+\d+|chapter\s+\d+|episode\s+\d+|vol\.?\s*\d+|20\d{2}|19\d{2}|q[1-4]\s+20\d{2}|overview|introduction|intro|summary|conclusion|faq|guide|tutorial|update|updates|release\s+notes?|deep\s+dive|a\s+deep\s+dive|what'?s\s+new)\b/i;
const SITE_HINT_RE =
  /\b(?:blog|engineering|developers?|tech(?:nology)?|labs?|news|journal|insights|docs|documentation|magazine|press|media|daily|times|post|gazette|herald|tribune|chronicle|review|wire)\b|\.(?:com|org|net|io|ai|dev|cn|co)\b|网$|报$|新闻$|日报$|周刊$|资讯$|科技$|财经$/i;
const BRAND_NOISE_SET = new Set(["the", "official", "blog", "news", "online"]);

function matchesBrandName(seg: string, siteName: string | null): boolean {
  if (!seg || !siteName) return false;
  const a = normKey(seg);
  const b = normKey(siteName);
  if (!a || !b) return false;
  if (a === b) return true;
  const stripNoise = (s: string) => s.split(" ").filter((w) => w && !BRAND_NOISE_SET.has(w)).join(" ");
  const ac = stripNoise(a);
  const bc = stripNoise(b);
  if (ac && bc && ac === bc) return true;
  if (countWords(seg) <= 5 && (a.includes(b) || b.includes(a))) return true;
  return false;
}

export function stripTitleBrand(rawTitle: string, siteName: string | null): string {
  const cleaned = collapseWs(rawTitle);
  if (!cleaned) return "";

  if (siteName) {
    const anyMatches = [...cleaned.matchAll(ANY_SEP_RE)];
    if (anyMatches.length) {
      const last = anyMatches[anyMatches.length - 1]!;
      const left = cleaned.slice(0, last.index!).trim();
      const right = cleaned.slice(last.index! + last[0].length).trim();
      if (left && right && matchesBrandName(right, siteName) && countWords(left) >= 2) return left;

      const first = anyMatches[0]!;
      const pre = cleaned.slice(0, first.index!).trim();
      const rest = cleaned.slice(first.index! + first[0].length).trim();
      if (pre && rest && matchesBrandName(pre, siteName) && countWords(rest) >= 2) return rest;
    }
  }

  const strongMatches = [...cleaned.matchAll(STRONG_SEP_RE)];
  if (strongMatches.length) {
    const last = strongMatches[strongMatches.length - 1]!;
    const left = cleaned.slice(0, last.index!).trim();
    const right = cleaned.slice(last.index! + last[0].length).trim();
    if (
      left &&
      right &&
      !NOT_BRAND_SUBTITLE_RE.test(right) &&
      right.length <= 42 &&
      countWords(right) <= 5 &&
      (countWords(left) >= 2 || left.length >= 8)
    ) {
      return left;
    }
    const first = strongMatches[0]!;
    const pre = cleaned.slice(0, first.index!).trim();
    const rest = cleaned.slice(first.index! + first[0].length).trim();
    if (
      pre &&
      rest &&
      !NOT_BRAND_SUBTITLE_RE.test(pre) &&
      pre.length <= 26 &&
      countWords(pre) <= 3 &&
      countWords(rest) >= 4 &&
      (SITE_HINT_RE.test(pre) || pre.length * 2 <= rest.length)
    ) {
      return rest;
    }
  }

  const dashMatches = [...cleaned.matchAll(DASH_SEP_RE)];
  if (dashMatches.length) {
    const last = dashMatches[dashMatches.length - 1]!;
    const left = cleaned.slice(0, last.index!).trim();
    const right = cleaned.slice(last.index! + last[0].length).trim();
    if (
      left &&
      right &&
      !NOT_BRAND_SUBTITLE_RE.test(right) &&
      right.length <= 34 &&
      countWords(right) <= 4 &&
      countWords(left) >= 3 &&
      left.length > right.length &&
      (SITE_HINT_RE.test(right) || /^[A-Z0-9][\w.&'-]*(?:\s+[A-Z0-9][\w.&'-]*){0,2}$/.test(right) || /[\u4e00-\u9fff]{2,10}/.test(right))
    ) {
      return left;
    }
  }

  // Chinese underscore brand suffix `标题_频道_新浪网`
  const cjkUnd = cleaned.split(/(?<=[\u4e00-\u9fff])_(?=[\u4e00-\u9fff])/);
  if (cjkUnd.length >= 2 && cjkUnd[0]!.trim().length >= 5 && cjkUnd.slice(1).every((p) => p.trim().length <= 16)) {
    return cjkUnd[0]!.trim();
  }

  return cleaned;
}

// ── Atomic Content Block Extraction & Readability/CETD Container Stats ────────

export interface ContentBlock {
  index: number;
  nodeId: number;
  tag: string;
  text: string;
  wordCount: number;
  unlinkedWords: number;
  linkWords: number;
  linkCount: number;
  cjkCount: number;
  sentencePunct: number;
  commaCount: number;
  endsWithSent: number;
  digitCount: number;
  stopDensity: number;
  depth: number;
  ctx: number;
  effectiveChrome: number;
  content: number;
  parentIdx: number;
  grandParentIdx: number;
  isRepeated: boolean;
  hasTailBoilerplate: boolean;
  inWinner: number;
  features: number[];
}

const ATOMIC_TAGS = new Set(["p", "h1", "h2", "h3", "h4", "h5", "h6", "pre", "blockquote", "li", "figcaption", "table", "dt", "dd"]);

const TAIL_BOILERPLATE_RE =
  /^(?:[（(【]?\s*(?:责任编辑|责编|编辑|校对|审核|签发|撰文)\s*[：:\s]|版权声明[：:\s]|免责声明[：:\s]|本文(?:来自|转自|系|由|首发于)|原文(?:链接|地址|标题)[：:\s]|(?:相关|推荐|延伸|热门)(?:阅读|文章|推荐|资讯|内容)$|(?:扫码|长按|微信)?关注(?:公众号|我们)|一键三连|点个?(?:在看|赞)|打印本页|关闭窗口|All rights reserved|Copyright\s*©|Subscribe to (?:our|the) newsletter|Share this (?:article|post|story)|Related (?:posts|articles|stories):?$|Read (?:more|next):)/i;

const ICP_OR_LEGAL_RE = /(?:ICP备\d+号|公网安备\s*\d+|增值电信业务经营许可证|违法和不良信息举报|Privacy Policy\s*[|·]\s*Terms)/i;

function isTrueDataTable(doc: ParsedDocument, tableId: number): boolean {
  const root = doc.nodes[tableId]!;
  const role = (root.attrs.role || "").toLowerCase();
  let rows = 0, cells = 0, ths = 0, paras = 0, hasCaptionOrThead = false;
  for (let i = tableId + 1; i <= root.stopId; i++) {
    const n = doc.nodes[i]!;
    if (n.ctx & CTX_HIDDEN) {
      i = n.stopId;
      continue;
    }
    if (n.tag === "table") return false; // nested table -> outer is layout table!
    if (n.tag === "article" || n.tag === "main" || n.tag === "nav" || n.tag === "h1" || n.tag === "aside") {
      return false; // page-layout table!
    }
    if (n.tag === "thead" || n.tag === "caption") hasCaptionOrThead = true;
    else if (n.tag === "tr") rows++;
    else if (n.tag === "th") { ths++; cells++; }
    else if (n.tag === "td") cells++;
    else if (n.tag === "p") paras++;
  }
  const explicitSemantics = hasCaptionOrThead || ths >= 1 || role === "table" || role === "grid";
  // Legacy multi-paragraph layout tables have 0 <th>/<thead> and pack >= 3 <p> paragraphs inside a <td>!
  if (!explicitSemantics && paras >= 3) return false;
  if (!explicitSemantics && root.stopId - tableId > 140) return false;
  return rows >= 2 && (explicitSemantics || (cells >= 4 && paras <= 1));
}

export interface ContainerStat {
  nodeId: number;
  firstBlock: number;
  lastBlock: number;
  blockCount: number;
  words: number;
  linkWords: number;
  proseWords: number;
  longestBlock: number;
  paraCount: number;
  density: number;
  repeatSiblings: number;
  ordinalInSiblings: number;
  repeatGroupWords: number;
}

export interface DateCandidate {
  iso: string;
  raw: string;
  features: number[];
}

export interface TitleCandidate {
  value: string;
  norm: string;
  features: number[];
}

export interface PageExtractionState {
  doc: ParsedDocument;
  meta: StructuredMeta;
  rawInputUrl: string | null;
  url: string | null;
  primaryH1Id: number;
  primaryH1Text: string;
  blocks: ContentBlock[];
  containerStats: Map<number, ContainerStat>;
  winnerContainerId: number;
  winnerDensity: number;
  maxSiblingProseWords: number;
  maxSiblingParaCount: number;
  repeatedCardContainers: number;
  repeatedCardWords: number;
  totalWords: number;
  totalLinkWords: number;
  totalUnlinkedWords: number;
  widgetFormNodes: Set<number>;
  dateCandidates: DateCandidate[];
  titleCandidates: TitleCandidate[];
}

export function buildExtractionState(html: string, url: string | null = null): PageExtractionState {
  const doc = parseHtmlArena(html);
  const meta = extractStructuredMeta(doc, url);
  const startNode = doc.bodyIdx || 0;
  const totalNodes = Math.max(doc.nodes.length, 1);

  // Identify small UI widget <form>s vs page-wrapping ASP.NET/CMS <form>s!
  const widgetFormNodes = new Set<number>();
  for (let i = startNode; i < doc.nodes.length; i++) {
    const n = doc.nodes[i]!;
    if (n.tag === "form") {
      let formParas = 0, hasArticleOrH1 = false;
      for (let j = i + 1; j <= n.stopId; j++) {
        const cn = doc.nodes[j]!;
        if (cn.tag === "article" || cn.tag === "main" || cn.tag === "h1") {
          hasArticleOrH1 = true;
          break;
        }
        if (cn.tag === "p") formParas++;
      }
      if (!hasArticleOrH1 && formParas < 3 && n.stopId - i < 120) {
        widgetFormNodes.add(i);
      }
    }
  }

  // Locate primary visible <h1>
  const siteNorm = normKey(meta.ogSiteName);
  let primaryH1Id = -1;
  let primaryH1Text = "";
  let fallbackH1Id = -1;
  let fallbackH1Text = "";
  const allVisibleH1s: Array<{ id: number; text: string }> = [];

  for (let i = startNode; i < doc.nodes.length; i++) {
    const n = doc.nodes[i]!;
    if (n.ctx & CTX_HIDDEN) {
      i = n.stopId;
      continue;
    }
    if (n.tag === "h1") {
      const t = nodeText(doc, i);
      if (t) {
        allVisibleH1s.push({ id: i, text: t });
        if (fallbackH1Id === -1) {
          fallbackH1Id = i;
          fallbackH1Text = t;
        }
        const inChromeNav =
          (n.ctx & CTX_NAV) !== 0 ||
          ((n.ctx & CTX_HEADER) !== 0 && !(n.ctx & (CTX_ARTICLE | CTX_MAIN)) && countWords(t) <= 3);
        if (!inChromeNav && (!siteNorm || normKey(t) !== siteNorm)) {
          if (primaryH1Id === -1) {
            primaryH1Id = i;
            primaryH1Text = t;
          }
        }
      }
    }
  }
  if (primaryH1Id === -1 && fallbackH1Id !== -1) {
    primaryH1Id = fallbackH1Id;
    primaryH1Text = fallbackH1Text;
  }

  // Bottom-up block-descendant map for custom web-component wrappers
  const hasBlockDesc = new Uint8Array(doc.nodes.length);
  for (let i = doc.nodes.length - 1; i >= 1; i--) {
    const n = doc.nodes[i]!;
    if (n.ctx & CTX_HIDDEN) continue;
    const isBlk = n.tag !== "#text" && n.tag !== "br" && BLOCK_TAGS.has(n.tag);
    if ((hasBlockDesc[i] || isBlk) && n.parent > 0) {
      hasBlockDesc[n.parent] = 1;
    }
  }

  type RawBlock = {
    nodeId: number;
    tag: string;
    text: string;
    wordCount: number;
    unlinkedWords: number;
    linkWords: number;
    linkCount: number;
    cjkCount: number;
    sentencePunct: number;
    commaCount: number;
    endsWithSent: number;
    digitCount: number;
    stopDensity: number;
    depth: number;
    ctx: number;
    content: number;
    parentIdx: number;
    grandParentIdx: number;
    hasTailBoilerplate: boolean;
    inWidgetForm: boolean;
    inlineNodeIds?: number[];
  };

  const rawBlocks: RawBlock[] = [];
  const textFreq = new Map<string, number>();

  const isInsideWidgetForm = (nid: number): boolean => {
    let cur = nid;
    while (cur > 0) {
      if (widgetFormNodes.has(cur)) return true;
      cur = doc.nodes[cur]!.parent;
    }
    return false;
  };

  const emitBlockRecord = (
    nodeId: number,
    tag: string,
    txt: string,
    linkWords: number,
    linkCount: number,
    parentIdx: number,
    inlineNodeIds?: number[],
  ) => {
    if (!txt) return;
    const wc = countWords(txt);
    if (wc === 0) return;
    const n = doc.nodes[nodeId]!;
    const unlinked = Math.max(0, wc - Math.min(wc, linkWords));
    const cjk = countCjk(txt);
    let sentPunct = 0, commas = 0, digits = 0;
    for (let k = 0; k < txt.length; k++) {
      const ch = txt[k]!;
      if (ch === "." || ch === "!" || ch === "?" || ch === "。" || ch === "！" || ch === "？") sentPunct++;
      else if (ch === "," || ch === "，" || ch === "、" || ch === ";") commas++;
      else if (ch >= "0" && ch <= "9") digits++;
    }
    const endsWithSent = /[.!?。！？"”’）)]$/.test(txt) ? 1 : 0;
    const stopDens = stopwordDensity(txt, wc, cjk);
    const hasTail =
      (txt.length < 220 && TAIL_BOILERPLATE_RE.test(txt)) ||
      (txt.length < 180 && ICP_OR_LEGAL_RE.test(txt));
    if (wc >= 4) textFreq.set(txt, (textFreq.get(txt) || 0) + 1);
    const gpIdx = parentIdx > 0 ? Math.max(0, doc.nodes[parentIdx]!.parent) : 0;

    rawBlocks.push({
      nodeId,
      tag,
      text: txt,
      wordCount: wc,
      unlinkedWords: unlinked,
      linkWords: Math.min(wc, linkWords),
      linkCount,
      cjkCount: cjk,
      sentencePunct: sentPunct,
      commaCount: commas,
      endsWithSent,
      digitCount: digits,
      stopDensity: stopDens,
      depth: n.depth,
      ctx: n.ctx,
      content: n.content,
      parentIdx,
      grandParentIdx: gpIdx,
      hasTailBoilerplate: hasTail,
      inWidgetForm: (n.ctx & CTX_FORM) !== 0 ? isInsideWidgetForm(nodeId) : false,
      ...(inlineNodeIds ? { inlineNodeIds } : {}),
    });
  };

  const walkForBlocks = (nid: number): void => {
    const n = doc.nodes[nid]!;
    if (n.ctx & CTX_HIDDEN) return;
    if (n.tag === "#text") return;

    if (n.tag === "table") {
      if (isTrueDataTable(doc, nid)) {
        const info = extractBlockTextAndLinks(doc, nid, true);
        emitBlockRecord(nid, "table", info.text, info.linkWords, info.linkCount, n.parent);
        return;
      }
    } else if (n.tag === "p" || n.tag === "pre" || /^h[1-6]$/.test(n.tag) || n.tag === "figcaption") {
      const info = extractBlockTextAndLinks(doc, nid, n.tag !== "pre");
      emitBlockRecord(nid, n.tag, info.text, info.linkWords, info.linkCount, n.parent);
      return;
    } else if (ATOMIC_TAGS.has(n.tag) && !hasBlockDesc[nid]) {
      const info = extractBlockTextAndLinks(doc, nid, true);
      emitBlockRecord(nid, n.tag, info.text, info.linkWords, info.linkCount, n.parent);
      return;
    }

    let inlineRun: number[] = [];
    const flushInline = () => {
      if (!inlineRun.length) return;
      let txt = "";
      let lw = 0, lc = 0;
      for (const cid of inlineRun) {
        const cn = doc.nodes[cid]!;
        if (cn.ctx & CTX_HIDDEN) continue;
        if (cn.tag === "br") txt += " ";
        else if (cn.tag === "#text") txt = appendInlineText(txt, cn.text, false);
        else {
          const info = extractBlockTextAndLinks(doc, cid, true);
          txt = appendInlineText(txt, info.text, false);
          lw += info.linkWords;
          lc += info.linkCount;
        }
      }
      const cleaned = collapseWs(txt);
      if (cleaned) {
        const emitTag = n.tag === "blockquote" ? "blockquote" : n.tag === "li" ? "li" : n.tag === "td" ? "div" : "p";
        emitBlockRecord(nid, emitTag, cleaned, lw, lc, nid, [...inlineRun]);
      }
      inlineRun = [];
    };

    for (const cid of n.children) {
      const ch = doc.nodes[cid]!;
      if (ch.ctx & CTX_HIDDEN) continue;
      const isChildBlock =
        ch.tag !== "#text" &&
        ch.tag !== "br" &&
        (BLOCK_TAGS.has(ch.tag) || hasBlockDesc[cid] === 1);
      if (isChildBlock) {
        flushInline();
        walkForBlocks(cid);
      } else {
        inlineRun.push(cid);
      }
    }
    flushInline();
  };

  walkForBlocks(startNode);

  // Compute total words & node-level unlinked prose accumulation so we can:
  //   (1) Clear outer-wrapper false `ownChrome` flags on any ancestor holding >= 55% of page unlinked words!
  //   (2) Build Readability/CETD container stats & repeated-sibling card group signatures!
  const nBlocks = rawBlocks.length;
  let totalWords = 0, totalLinkWords = 0, totalUnlinkedWords = 0;
  const nodeSubtreeUnlinked = new Float64Array(doc.nodes.length);

  for (let i = 0; i < nBlocks; i++) {
    const b = rawBlocks[i]!;
    totalWords += b.wordCount;
    totalLinkWords += b.linkWords;
    totalUnlinkedWords += b.unlinkedWords;
    let cur = b.nodeId;
    while (cur > 0) {
      nodeSubtreeUnlinked[cur] += b.unlinkedWords;
      cur = doc.nodes[cur]!.parent;
    }
  }

  // Recompute clean `effectiveChrome` per DOM node (stripping `ownChrome` from outer layout wrappers >= 55% page prose!)
  const effChromeByNode = new Int32Array(doc.nodes.length);
  const wrapperCutoff = Math.max(80, totalUnlinkedWords * 0.55);
  for (let i = 1; i < doc.nodes.length; i++) {
    const n = doc.nodes[i]!;
    const pChr = n.parent > 0 ? effChromeByNode[n.parent]! : 0;
    const isOuterWrapper =
      nodeSubtreeUnlinked[i]! >= wrapperCutoff &&
      n.tag !== "nav" &&
      n.tag !== "footer" &&
      n.tag !== "aside";
    effChromeByNode[i] = pChr | (isOuterWrapper ? 0 : n.ownChrome);
  }

  // Build prefix prose & Readability ancestor container stats
  const prefixFree = new Float64Array(nBlocks + 1);
  const maxProseBefore = new Float64Array(nBlocks + 1);
  const maxProseAfter = new Float64Array(nBlocks + 1);
  for (let i = 0; i < nBlocks; i++) {
    const u = rawBlocks[i]!.unlinkedWords;
    prefixFree[i + 1] = prefixFree[i]! + u;
    maxProseBefore[i + 1] = Math.max(maxProseBefore[i]!, u);
  }
  for (let i = nBlocks - 1; i >= 0; i--) {
    maxProseAfter[i] = Math.max(maxProseAfter[i + 1]!, rawBlocks[i]!.unlinkedWords);
  }

  const containerStats = new Map<number, ContainerStat>();
  const siblingProse = new Map<number, { words: number; paras: number }>();

  for (let i = 0; i < nBlocks; i++) {
    const b = rawBlocks[i]!;
    const effChr = effChromeByNode[b.nodeId]!;
    const cleanProseCtx =
      !(b.ctx & (CTX_NAV | CTX_FOOTER | CTX_BUTTON)) &&
      !b.inWidgetForm &&
      effChr === 0 &&
      !b.hasTailBoilerplate;

    if (cleanProseCtx && (b.tag === "p" || b.tag === "div" || b.tag === "blockquote") && (b.sentencePunct > 0 || b.unlinkedWords >= 15)) {
      const prev = siblingProse.get(b.parentIdx) || { words: 0, paras: 0 };
      prev.words += b.unlinkedWords;
      prev.paras += 1;
      siblingProse.set(b.parentIdx, prev);
    }

    const ev = cleanProseCtx ? (b.unlinkedWords * b.unlinkedWords) / Math.max(b.wordCount, 1) : 0;
    let cur = b.parentIdx;
    let dist = 1;
    while (cur > 0 && cur !== doc.bodyIdx && dist <= 7) {
      let st = containerStats.get(cur);
      if (!st) {
        st = {
          nodeId: cur,
          firstBlock: i,
          lastBlock: i,
          blockCount: 0,
          words: 0,
          linkWords: 0,
          proseWords: 0,
          longestBlock: 0,
          paraCount: 0,
          density: 0,
          repeatSiblings: 1,
          ordinalInSiblings: 0,
          repeatGroupWords: 0,
        };
        containerStats.set(cur, st);
      }
      st.lastBlock = i;
      st.blockCount++;
      st.words += b.wordCount;
      st.linkWords += b.linkWords;
      st.proseWords += b.unlinkedWords;
      if (b.wordCount > st.longestBlock) st.longestBlock = b.wordCount;
      if (b.tag === "p") st.paraCount++;
      if (dist <= 5) st.density += ev / dist;
      cur = doc.nodes[cur]!.parent;
      dist++;
    }
  }

  // Repeated sibling container signatures (`tag + first 2 classes` under same parent)
  const sibGroupsByParent = new Map<number, Map<string, ContainerStat[]>>();
  for (const st of containerStats.values()) {
    const n = doc.nodes[st.nodeId]!;
    if (n.parent <= 0) continue;
    let m = sibGroupsByParent.get(n.parent);
    if (!m) {
      m = new Map();
      sibGroupsByParent.set(n.parent, m);
    }
    const clsKey = (n.attrs.class || "").trim().split(/\s+/).slice(0, 2).join(" ");
    const sig = `${n.tag}:${clsKey}`;
    let arr = m.get(sig);
    if (!arr) {
      arr = [];
      m.set(sig, arr);
    }
    arr.push(st);
  }

  let repeatedCardContainers = 0;
  let repeatedCardWords = 0;
  for (const m of sibGroupsByParent.values()) {
    for (const arr of m.values()) {
      const grpWords = arr.reduce((acc, s) => acc + s.words, 0);
      for (let idx = 0; idx < arr.length; idx++) {
        const s = arr[idx]!;
        s.repeatSiblings = arr.length;
        s.ordinalInSiblings = idx;
        s.repeatGroupWords = grpWords;
      }
      if (arr.length >= 4) {
        const linkedCount = arr.filter((s) => s.linkWords > 0 && s.words <= 120).length;
        if (linkedCount >= 3) {
          repeatedCardContainers += arr.length;
          repeatedCardWords += grpWords;
        }
      }
    }
  }

  // Identify winning prose container
  let winnerContainerId = doc.bodyIdx || 0;
  let winnerDensity = 1;
  for (const st of containerStats.values()) {
    const n = doc.nodes[st.nodeId]!;
    if (n.ctx & (CTX_NAV | CTX_FOOTER)) continue;
    const linkRatio = st.linkWords / Math.max(st.words, 1);
    let adj = st.density * (1 - 0.75 * linkRatio);
    if (n.tag === "article") adj *= 1.25;
    else if (n.tag === "main") adj *= 1.12;
    if (n.content & CNT_BODY) adj *= 1.35;
    if (st.repeatSiblings >= 4 && st.proseWords < totalUnlinkedWords * 0.35) adj *= 0.45;
    st.density = adj;
    if (adj > winnerDensity) {
      winnerDensity = adj;
      winnerContainerId = st.nodeId;
    }
  }

  let maxSiblingProseWords = 0;
  let maxSiblingParaCount = 0;
  for (const v of siblingProse.values()) {
    if (v.words > maxSiblingProseWords) maxSiblingProseWords = v.words;
    if (v.paras > maxSiblingParaCount) maxSiblingParaCount = v.paras;
  }

  const winnerStop = doc.nodes[winnerContainerId]?.stopId ?? totalNodes;
  const headingNormKey = normKey(meta.ogTitle || stripTitleBrand(doc.headTitle, meta.ogSiteName) || primaryH1Text);
  const totalFreeSafe = Math.max(totalUnlinkedWords, 1);

  // Build Stage-1 ContentBlock features (46 domain-agnostic features)
  const blocks: ContentBlock[] = rawBlocks.map((b, idx) => {
    const isRepeated = (textFreq.get(b.text) || 0) >= 2;
    const effChr = effChromeByNode[b.nodeId]!;
    const p1 = containerStats.get(b.parentIdx);
    const p2 = containerStats.get(b.grandParentIdx);
    const inWinner = b.nodeId >= winnerContainerId && b.nodeId <= winnerStop ? 1 : 0;

    const prev1 = idx > 0 ? rawBlocks[idx - 1]! : null;
    const next1 = idx + 1 < nBlocks ? rawBlocks[idx + 1]! : null;
    const win5Free =
      (prefixFree[Math.min(nBlocks, idx + 3)]! - prefixFree[Math.max(0, idx - 2)]!) / totalFreeSafe;

    const linkDensity = b.linkWords / Math.max(b.wordCount, 1);
    const isHeading = /^h[1-6]$/.test(b.tag) ? 1 : 0;
    const eqTitle = headingNormKey && normKey(b.text) === headingNormKey ? 1 : 0;

    const features = [
      // Tag indicators (0..8)
      b.tag === "p" ? 1 : 0,
      isHeading,
      b.tag === "h1" ? 1 : 0,
      b.tag === "pre" ? 1 : 0,
      b.tag === "blockquote" ? 1 : 0,
      b.tag === "li" ? 1 : 0,
      b.tag === "table" ? 1 : 0,
      b.tag === "figcaption" ? 1 : 0,
      b.tag === "div" || b.tag === "section" ? 1 : 0,
      // Coordinates & cumulative prose distribution (9..17)
      b.nodeId / totalNodes,
      idx / Math.max(nBlocks, 1),
      Math.log1p(idx),
      Math.log1p(nBlocks - 1 - idx),
      b.depth,
      prefixFree[idx]! / totalFreeSafe,
      prefixFree[idx + 1]! / totalFreeSafe,
      Math.log1p(maxProseBefore[idx]!),
      Math.log1p(maxProseAfter[idx + 1]!),
      // Landmarks & soft chrome/content bitmasks (18..29)
      b.ctx & CTX_MAIN ? 1 : 0,
      b.ctx & CTX_ARTICLE ? 1 : 0,
      b.ctx & CTX_HEADER ? 1 : 0,
      b.ctx & CTX_FOOTER ? 1 : 0,
      b.ctx & CTX_NAV ? 1 : 0,
      b.ctx & CTX_ASIDE && !(b.content & CNT_CALLOUT) ? 1 : 0,
      b.inWidgetForm || (b.ctx & CTX_BUTTON) !== 0 ? 1 : 0,
      effChr & (CHR_MENU | CHR_BREADCRUMB) ? 1 : 0,
      effChr & (CHR_SIDEBAR | CHR_RELATED) ? 1 : 0,
      effChr & (CHR_COMMENT | CHR_SHARE | CHR_BIO) ? 1 : 0,
      effChr & (CHR_FOOTER | CHR_NEWSLETTER | CHR_PROMO | CHR_COOKIE) ? 1 : 0,
      b.content & (CNT_BODY | CNT_CALLOUT) ? 1 : 0,
      // Block lexical & prose statistics (30..40)
      primaryH1Id > 0 ? (b.nodeId - primaryH1Id) / totalNodes : 0,
      Math.log1p(b.wordCount),
      Math.log1p(b.unlinkedWords),
      linkDensity,
      Math.min(20, b.linkCount),
      Math.min(20, b.sentencePunct),
      Math.min(20, b.commaCount),
      b.endsWithSent,
      b.cjkCount / Math.max(b.text.length, 1),
      b.stopDensity,
      (isRepeated ? 2 : 0) + (b.hasTailBoilerplate ? 4 : 0) + eqTitle,
      // Ancestor container & neighbor context (41..48 -> 49 total features)
      inWinner,
      p1 ? p1.proseWords / totalFreeSafe : 0,
      p1 ? p1.linkWords / Math.max(p1.words, 1) : linkDensity,
      p1 ? Math.min(2.0, p1.density / Math.max(winnerDensity, 1)) : 0,
      p2 ? Math.min(2.0, p2.density / Math.max(winnerDensity, 1)) : 0,
      p1 ? Math.log1p(p1.repeatSiblings) : 0,
      Math.log1p((prev1?.unlinkedWords ?? 0) + (next1?.unlinkedWords ?? 0)),
      win5Free + (prev1?.parentIdx === b.parentIdx ? 0.25 : 0) + (next1?.parentIdx === b.parentIdx ? 0.25 : 0),
    ];

    return {
      ...b,
      index: idx,
      effectiveChrome: effChr,
      isRepeated,
      inWinner,
      features,
    };
  });

  // ── Build Date Candidates (Head 3, 35 domain-agnostic features) ────────────
  const effectiveUrl = meta.canonicalUrl || meta.ogUrl || meta.ldUrls[0] || url || null;
  const urlDateObj = extractUrlDate(effectiveUrl) || extractUrlDate(url);
  const preferEuDmy = /\b(?:fr|de|es|it|pt|nl|ru|uk)\b/i.test(meta.language || "") || /\.(?:de|fr|es|it|nl|ch|at|ru|ua|uk|eu|au)(?:\/|$)/i.test(effectiveUrl || "");

  // Identify primary <article> vs multi-card secondary <article> elements
  const articleNodes: number[] = [];
  for (let i = startNode; i < doc.nodes.length; i++) {
    const n = doc.nodes[i]!;
    if (!(n.ctx & CTX_HIDDEN) && n.tag === "article") articleNodes.push(i);
  }
  const isSecondaryCardArticle = (nid: number): boolean => {
    if (articleNodes.length <= 1 || nid < 0) return false;
    let cur = nid;
    while (cur > 0) {
      if (doc.nodes[cur]!.tag === "article") {
        const artStop = doc.nodes[cur]!.stopId;
        if (primaryH1Id >= cur && primaryH1Id <= artStop) return false;
        const st = containerStats.get(cur);
        if ((st?.paraCount ?? 0) < 2) return true;
        break;
      }
      cur = doc.nodes[cur]!.parent;
    }
    return false;
  };

  type AccDate = {
    iso: string;
    raw: string;
    bits: number[]; // 10 channels
    hits: number;
    nodeId: number;
    ctx: number;
    chrome: number;
    content: number;
    isLinkedOther: boolean;
    hasPubCue: boolean;
    hasUpdCue: boolean;
    hasCopyCue: boolean;
    isAmbiguous: boolean;
  };
  const dateMap = new Map<string, AccDate>();

  const recordDate = (hit: ParsedDateHit, channel: number, nodeId = -1, isLinkedOther = false) => {
    if (nodeId >= 0) {
      const n = doc.nodes[nodeId]!;
      if (n.ctx & CTX_CITE_OR_NOTE) return;
      if (isSecondaryCardArticle(nodeId)) return;
      const effChr = effChromeByNode[nodeId]!;
      if ((effChr & (CHR_RELATED | CHR_COMMENT)) !== 0) return;
    }
    let entry = dateMap.get(hit.iso);
    if (!entry) {
      const n = nodeId >= 0 ? doc.nodes[nodeId]! : null;
      entry = {
        iso: hit.iso,
        raw: hit.raw,
        bits: new Array(10).fill(0),
        hits: 0,
        nodeId,
        ctx: n ? n.ctx : 0,
        chrome: nodeId >= 0 ? effChromeByNode[nodeId]! : 0,
        content: n ? n.content : 0,
        isLinkedOther,
        hasPubCue: hit.hasPubCue,
        hasUpdCue: hit.hasUpdCue,
        hasCopyCue: hit.hasCopyCue,
        isAmbiguous: hit.isAmbiguous,
      };
      dateMap.set(hit.iso, entry);
    }
    entry.bits[channel] = 1;
    entry.hits++;
    if (hit.hasPubCue) entry.hasPubCue = true;
    if (!hit.isAmbiguous) entry.isAmbiguous = false;
    if (hit.hasUpdCue && channel >= 5) entry.hasUpdCue = true;
    if (hit.hasCopyCue) entry.hasCopyCue = true;

    if (nodeId >= 0) {
      const n = doc.nodes[nodeId]!;
      const curBad = entry.nodeId < 0 || (entry.ctx & (CTX_NAV | CTX_ASIDE | CTX_FOOTER)) !== 0 || entry.isLinkedOther;
      const newGood = (n.ctx & (CTX_NAV | CTX_ASIDE | CTX_FOOTER)) === 0 && !isLinkedOther;
      if (curBad && newGood) {
        entry.nodeId = nodeId;
        entry.ctx = n.ctx;
        entry.chrome = effChromeByNode[nodeId]!;
        entry.content = n.content;
        entry.isLinkedOther = false;
      }
    }
  };

  // Ch 0: JSON-LD Article datePublished / dateCreated
  for (const s of meta.ldArticlePubDates) for (const h of extractDatesFromString(s, true, preferEuDmy)) recordDate(h, 0);
  // Ch 1: JSON-LD WebPage datePublished + <meta> published keys
  for (const s of meta.ldWebPagePubDates) for (const h of extractDatesFromString(s, true, preferEuDmy)) recordDate(h, 1);
  for (const s of meta.metaPubDates) for (const h of extractDatesFromString(s, true, preferEuDmy)) recordDate(h, 2);
  // Ch 3: SSR hydration JSON
  for (const s of meta.ssrPubDates) for (const h of extractDatesFromString(s, true, preferEuDmy)) recordDate(h, 3);
  // Ch 4: URL path date (canonical/og:url/input url)
  if (urlDateObj) {
    recordDate({ iso: urlDateObj.iso, raw: urlDateObj.iso, hasPubCue: true, hasUpdCue: false, hasCopyCue: false, isAmbiguous: false }, 4);
  }

  // Ch 5 & 6: DOM itemprop="datePublished" & <time datetime>
  for (let i = startNode + 1; i < doc.nodes.length; i++) {
    const n = doc.nodes[i]!;
    if (n.ctx & (CTX_HIDDEN | CTX_CODE | CTX_PRE | CTX_CITE_OR_NOTE)) {
      i = n.stopId;
      continue;
    }
    const itemprop = (n.attrs.itemprop || "").toLowerCase();
    if (itemprop === "datemodified") continue;
    if (itemprop === "datepublished" || itemprop === "datecreated") {
      const raw = n.attrs.content || n.attrs.datetime || nodeText(doc, i);
      for (const h of extractDatesFromString(raw, true, preferEuDmy)) recordDate({ ...h, hasPubCue: true }, 5, i, false);
    } else if (n.tag === "time" || n.attrs.datetime) {
      const raw = n.attrs.datetime || nodeText(doc, i);
      const linked = (n.ctx & CTX_LINK) !== 0;
      for (const h of extractDatesFromString(raw, true, preferEuDmy)) {
        if (!h.hasUpdCue) recordDate(h, 6, i, linked);
      }
    }
  }

  // Ch 7 & 8: Byline/dateline blocks + opening press-release datelines on lead paragraphs!
  for (let bi = 0; bi < blocks.length; bi++) {
    const b = blocks[bi]!;
    if (b.tag === "pre" || b.tag === "code" || (b.ctx & (CTX_BLOCKQUOTE | CTX_CITE_OR_NOTE))) continue;
    let slice = "";
    let isLeadOpening = false;
    if (b.text.length <= 220) {
      slice = b.text;
    } else if (bi <= 10 && b.inWinner && b.tag === "p") {
      // Check first 140 chars of lead paragraphs for `CITY, Month DD, YYYY —` press datelines
      slice = b.text.slice(0, 140);
      isLeadOpening = true;
    } else {
      continue;
    }
    const hits = extractDatesFromString(slice, false, preferEuDmy);
    if (!hits.length) continue;
    const nearH1 = primaryH1Id > 0 && Math.abs(b.nodeId - primaryH1Id) <= 40;
    const isBylineOrPub = (b.content & (CNT_PUBLISH | CNT_BYLINE)) !== 0;
    if (isLeadOpening && !nearH1 && !isBylineOrPub && !/[—–\-:]/.test(slice)) continue;
    const isLinked = b.linkCount > 0 && b.linkWords * 2 >= b.wordCount;
    const ch = isBylineOrPub ? 7 : nearH1 ? 8 : 8;
    for (const h of hits) {
      if (h.hasUpdCue && !h.hasPubCue && dateMap.size > 0) continue;
      recordDate(h, ch, b.nodeId, isLinked);
    }
  }

  // Ch 9: Modified date fallback (recorded with weak modified bit)
  for (const s of [...meta.ldModDates, ...meta.metaModDates]) {
    for (const h of extractDatesFromString(s, true, preferEuDmy)) recordDate({ ...h, hasUpdCue: true }, 9);
  }

  const REF_NOW_MS = Date.UTC(2026, 11, 27);
  const dateEntries = [...dateMap.values()];
  const sortedIsoDates = dateEntries.map((d) => d.iso).sort();
  const earliestIso = sortedIsoDates[0] || "";
  const latestIso = sortedIsoDates[sortedIsoDates.length - 1] || "";

  const dateCandidates: DateCandidate[] = dateEntries.map((d, idx) => {
    const channelSum = d.bits.reduce((a, b) => a + b, 0);
    const structuredPub = d.bits[0]! + d.bits[1]! + d.bits[2]! + d.bits[3]! + d.bits[4]! + d.bits[5]!;
    const modifiedOnly = d.bits[9] === 1 && structuredPub === 0 && d.bits[6] === 0 && d.bits[7] === 0 ? 1 : 0;
    const inNavOrAside = (d.ctx & (CTX_NAV | CTX_ASIDE)) !== 0 || (d.chrome & (CHR_SIDEBAR | CHR_MENU | CHR_RELATED)) !== 0 ? 1 : 0;
    const inFooter = (d.ctx & CTX_FOOTER) !== 0 || (d.chrome & CHR_FOOTER) !== 0 ? 1 : 0;
    const inArticleOrMain = (d.ctx & (CTX_ARTICLE | CTX_MAIN)) !== 0 ? 1 : 0;
    const inWinner = d.nodeId >= winnerContainerId && d.nodeId <= winnerStop ? 1 : 0;
    const distH1 = d.nodeId >= 0 && primaryH1Id > 0 ? Math.abs(d.nodeId - primaryH1Id) / totalNodes : d.nodeId >= 0 ? 0.5 : 0.0;
    const signedH1 = d.nodeId >= 0 && primaryH1Id > 0 ? (d.nodeId - primaryH1Id) / totalNodes : 0.0;
    const relPos = d.nodeId >= 0 ? d.nodeId / totalNodes : 0.0;
    const dtMs = Date.parse(`${d.iso}T00:00:00Z`);
    const isFuture = dtMs > REF_NOW_MS ? 1 : 0;
    const year = Number(d.iso.slice(0, 4));
    const matchesUrlExact = urlDateObj && urlDateObj.iso === d.iso ? 1 : 0;
    const matchesUrlYm = urlDateObj && urlDateObj.iso.slice(0, 7) === d.iso.slice(0, 7) ? 1 : 0;

    return {
      iso: d.iso,
      raw: d.raw,
      features: [
        ...d.bits, // 0..9 (10)
        structuredPub,
        channelSum,
        d.hits,
        modifiedOnly,
        inArticleOrMain,
        inWinner,
        (d.ctx & CTX_HEADER) !== 0 ? 1 : 0,
        inNavOrAside,
        inFooter,
        d.isLinkedOther ? 1 : 0,
        distH1,
        signedH1,
        relPos,
        d.hasPubCue ? 1 : 0,
        d.hasUpdCue ? 1 : 0,
        d.hasCopyCue ? 1 : 0,
        d.isAmbiguous ? 1 : 0,
        matchesUrlExact,
        matchesUrlYm,
        isFuture,
        2026 - year,
        dateEntries.length,
        idx,
        d.iso === earliestIso ? 1 : 0,
        d.iso === latestIso && dateEntries.length > 1 ? 1 : 0,
      ], // 35 features
    };
  });

  // ── Build Title Candidates (Head 4, 28 domain-agnostic features) ───────────
  type AccTitle = {
    value: string;
    norm: string;
    bits: number[]; // 11 channels
    hits: number;
    inHeaderOrNav: boolean;
    inArticleOrMain: boolean;
  };
  const titleMap = new Map<string, AccTitle>();
  const addTitleCand = (rawVal: string | null | undefined, ch: number, inHeaderOrNav = false, inArticleOrMain = false) => {
    if (!rawVal) return;
    const v = collapseWs(rawVal);
    if (!v || v.length < 2 || v.length > 360) return;
    const nk = normKey(v);
    if (!nk) return;
    let entry = titleMap.get(nk);
    if (!entry) {
      entry = { value: v, norm: nk, bits: new Array(11).fill(0), hits: 0, inHeaderOrNav, inArticleOrMain };
      titleMap.set(nk, entry);
    }
    entry.bits[ch] = 1;
    entry.hits++;
    if (inArticleOrMain) entry.inArticleOrMain = true;
    if (!inHeaderOrNav) entry.inHeaderOrNav = false;
  };

  const ogStripped = meta.ogTitle ? stripTitleBrand(meta.ogTitle, meta.ogSiteName) : null;
  const headStripped = doc.headTitle ? stripTitleBrand(doc.headTitle, meta.ogSiteName) : null;

  if (meta.ogTitle) {
    addTitleCand(meta.ogTitle, 0);
    addTitleCand(ogStripped, 1);
  }
  for (const hl of meta.ldHeadlines) {
    addTitleCand(hl, 2);
    addTitleCand(stripTitleBrand(hl, meta.ogSiteName), 2);
  }
  for (const nm of meta.ldNames) {
    addTitleCand(stripTitleBrand(nm, meta.ogSiteName), 3);
  }
  if (doc.headTitle) {
    addTitleCand(headStripped, 4);
    addTitleCand(doc.headTitle, 5);
    // Multi-separator structural splits (handles `Headline | Category | Site` and `Site | Headline`)
    const strongParts = doc.headTitle.split(/\s+(?:\||｜|::|»|«|•|·|—|–)\s+|\s*(?:\||｜|»|«)\s*/).map((s) => s.trim()).filter(Boolean);
    if (strongParts.length >= 2) {
      addTitleCand(strongParts[0], 8);
      if (strongParts.length >= 3) addTitleCand(strongParts.slice(0, -1).join(" - "), 8);
      addTitleCand(strongParts[strongParts.length - 1], 9);
    }
    const dashParts = doc.headTitle.split(/\s+-\s+/).map((s) => s.trim()).filter(Boolean);
    if (dashParts.length >= 2) {
      addTitleCand(dashParts[0], 8);
      if (dashParts.length >= 3) addTitleCand(dashParts.slice(0, -1).join(" - "), 8);
    }
  }
  if (meta.twitterTitle) {
    addTitleCand(stripTitleBrand(meta.twitterTitle, meta.ogSiteName), 6);
    addTitleCand(meta.twitterTitle, 6);
  }
  // All visible non-nav H1s (up to 3) + itemprop="headline"
  for (const h1Item of allVisibleH1s.slice(0, 3)) {
    const h1Node = doc.nodes[h1Item.id]!;
    const badH1 = (h1Node.ctx & CTX_NAV) !== 0 || ((h1Node.ctx & CTX_HEADER) !== 0 && !(h1Node.ctx & (CTX_ARTICLE | CTX_MAIN)));
    const goodH1 = (h1Node.ctx & (CTX_ARTICLE | CTX_MAIN)) !== 0 || (h1Node.content & CNT_TITLE) !== 0;
    addTitleCand(h1Item.text, 7, badH1, goodH1);
  }
  for (let i = startNode + 1; i < doc.nodes.length; i++) {
    const n = doc.nodes[i]!;
    if (n.ctx & CTX_HIDDEN) { i = n.stopId; continue; }
    if ((n.attrs.itemprop || "").toLowerCase() === "headline") {
      addTitleCand(n.attrs.content || nodeText(doc, i), 10, false, true);
    }
  }
  for (const b of blocks) {
    if (b.tag === "h2" && (b.inWinner || (b.ctx & (CTX_ARTICLE | CTX_MAIN)) !== 0) && !(b.ctx & CTX_NAV)) {
      addTitleCand(b.text, 10, false, true);
      break;
    }
  }

  const ldFirst = meta.ldHeadlines[0] ? stripTitleBrand(meta.ldHeadlines[0], meta.ogSiteName) : null;
  const pageTitleNorm = normKey(doc.headTitle);
  const slugTokens = new Set(
    normKey((effectiveUrl || "").split(/[?#]/)[0]?.replace(/^https?:\/\/[^/]+/i, "") || "")
      .split(" ")
      .filter((t) => t.length >= 2),
  );

  const GENERIC_NAV_TITLE_RE =
    /^(?:home|homepage|index|untitled|welcome|documentation|docs|pricing|login|sign in|blog|news|articles?|archive|首页|文档|价格|登录|新闻|博客|正文)$/i;

  const titleCandidates: TitleCandidate[] = [...titleMap.values()].map((t) => {
    const wc = countWords(t.value);
    const hasStrongSep = /\s+(?:\||｜|\\|::|»|«|•|·)\s+|\s*(?:\||｜)\s*/.test(t.value) ? 1 : 0;
    const hasDashSep = /\s+(?:—|–|-)\s+/.test(t.value) ? 1 : 0;
    const eqSite = matchesBrandName(t.value, meta.ogSiteName) ? 1 : 0;
    const containsSite = siteNorm && siteNorm.length >= 2 && !eqSite && t.norm.includes(siteNorm) ? 1 : 0;
    const hasTrailingSiteHint =
      (hasStrongSep || hasDashSep) && SITE_HINT_RE.test(t.value.split(/\s+(?:\||｜|\\|—|–|-|::)\s+/).pop() || "") ? 1 : 0;

    const terms = t.norm.split(" ").filter(Boolean);
    let slugHits = 0;
    for (const w of terms) if (slugTokens.has(w)) slugHits++;
    const simH1 = primaryH1Text ? mixedSimilarityF1(t.value, primaryH1Text) : -1;
    const simOg = ogStripped ? mixedSimilarityF1(t.value, ogStripped) : -1;
    const simHead = headStripped ? mixedSimilarityF1(t.value, headStripped) : -1;
    const simLd = ldFirst ? mixedSimilarityF1(t.value, ldFirst) : -1;
    const ogHeadConsensus = simOg >= 0.96 && simHead >= 0.96 ? 1 : 0;

    return {
      value: t.value,
      norm: t.norm,
      features: [
        ...t.bits, // 0..10 (11)
        t.bits.reduce((a, b) => a + b, 0),
        t.hits + ogHeadConsensus,
        Math.log1p(t.value.length),
        Math.log1p(wc),
        t.value.length / Math.max(doc.headTitle.length, 1),
        hasStrongSep,
        hasDashSep,
        hasTrailingSiteHint,
        eqSite,
        containsSite,
        simH1,
        simOg,
        simHead,
        simLd,
        pageTitleNorm && pageTitleNorm.startsWith(t.norm) ? 1 : 0,
        terms.length ? slugHits / terms.length : 0,
        (t.inArticleOrMain ? 1 : 0) - (t.inHeaderOrNav ? 1 : 0) - (GENERIC_NAV_TITLE_RE.test(t.value.trim()) ? 2 : 0),
      ], // 28 features
    };
  });

  return {
    doc,
    meta,
    rawInputUrl: url,
    url: effectiveUrl,
    primaryH1Id,
    primaryH1Text,
    blocks,
    containerStats,
    winnerContainerId,
    winnerDensity,
    maxSiblingProseWords,
    maxSiblingParaCount,
    repeatedCardContainers,
    repeatedCardWords,
    totalWords,
    totalLinkWords,
    totalUnlinkedWords,
    widgetFormNodes,
    dateCandidates,
    titleCandidates,
  };
}

// ── Stage-2 Stacked Sequence & Container Consensus Block Features (30 dims) ──

export function buildStage2BlockFeatures(state: PageExtractionState, s1Probs: readonly number[]): number[][] {
  const { blocks, doc, totalUnlinkedWords } = state;
  const n = blocks.length;
  if (!n) return [];

  // Aggregate Stage-1 positive prose mass & weighted mean score per parent / grandparent container
  const parentWeightedSum = new Map<number, number>();
  const parentWeight = new Map<number, number>();
  const parentPosWords = new Map<number, number>();
  let totalPosWords = 0;
  let firstCoreIdx = -1;
  let lastCoreIdx = -1;

  for (let i = 0; i < n; i++) {
    const b = blocks[i]!;
    const p = s1Probs[i] ?? 0;
    const w = Math.max(1, b.unlinkedWords);
    parentWeightedSum.set(b.parentIdx, (parentWeightedSum.get(b.parentIdx) || 0) + p * w);
    parentWeight.set(b.parentIdx, (parentWeight.get(b.parentIdx) || 0) + w);
    if (b.grandParentIdx > 0 && b.grandParentIdx !== b.parentIdx) {
      parentWeightedSum.set(b.grandParentIdx, (parentWeightedSum.get(b.grandParentIdx) || 0) + p * w);
      parentWeight.set(b.grandParentIdx, (parentWeight.get(b.grandParentIdx) || 0) + w);
    }
    if (p >= 0.5) {
      totalPosWords += b.unlinkedWords;
      parentPosWords.set(b.parentIdx, (parentPosWords.get(b.parentIdx) || 0) + b.unlinkedWords);
      if (b.grandParentIdx > 0 && b.grandParentIdx !== b.parentIdx) {
        parentPosWords.set(b.grandParentIdx, (parentPosWords.get(b.grandParentIdx) || 0) + b.unlinkedWords);
      }
    }
    if (p >= 0.58 && b.unlinkedWords >= 10 && !b.hasTailBoilerplate) {
      if (firstCoreIdx === -1) firstCoreIdx = i;
      lastCoreIdx = i;
    }
  }

  let bestPosContainerId = state.winnerContainerId;
  let bestPosContainerWords = 0;
  for (const [cid, pw] of parentPosWords.entries()) {
    if (cid === doc.bodyIdx || cid <= 0) continue;
    if (pw > bestPosContainerWords) {
      bestPosContainerWords = pw;
      bestPosContainerId = cid;
    }
  }
  const bestPosStop = doc.nodes[bestPosContainerId]?.stopId ?? doc.nodes.length;

  // Prefix sums of weighted Stage-1 probabilities for O(1) window means
  const prefPW = new Float64Array(n + 1);
  const prefW = new Float64Array(n + 1);
  const prefUnlinked = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) {
    const w = Math.max(1, blocks[i]!.unlinkedWords);
    prefPW[i + 1] = prefPW[i]! + (s1Probs[i] ?? 0) * w;
    prefW[i + 1] = prefW[i]! + w;
    prefUnlinked[i + 1] = prefUnlinked[i]! + blocks[i]!.unlinkedWords;
  }

  const winMean = (lo: number, hi: number): number => {
    const a = Math.max(0, lo);
    const b = Math.min(n, hi + 1);
    if (b <= a) return 0;
    return (prefPW[b]! - prefPW[a]!) / Math.max(prefW[b]! - prefW[a]!, 1);
  };

  const out: number[][] = new Array(n);
  for (let i = 0; i < n; i++) {
    const b = blocks[i]!;
    const p0 = s1Probs[i] ?? 0;
    const pm1 = i >= 1 ? s1Probs[i - 1]! : 0;
    const pp1 = i + 1 < n ? s1Probs[i + 1]! : 0;
    const pm2 = i >= 2 ? s1Probs[i - 2]! : 0;
    const pp2 = i + 2 < n ? s1Probs[i + 2]! : 0;
    const pm3 = i >= 3 ? s1Probs[i - 3]! : 0;
    const pp3 = i + 3 < n ? s1Probs[i + 3]! : 0;

    const prevSameP = i >= 1 && blocks[i - 1]!.parentIdx === b.parentIdx ? pm1 : -0.1;
    const nextSameP = i + 1 < n && blocks[i + 1]!.parentIdx === b.parentIdx ? pp1 : -0.1;
    const maxPrev3 = Math.max(pm1, pm2, pm3);
    const maxNext3 = Math.max(pp1, pp2, pp3);
    const bridge2 = Math.min(Math.max(pm1, pm2), Math.max(pp1, pp2));

    const parMeanP = (parentWeightedSum.get(b.parentIdx) || 0) / Math.max(parentWeight.get(b.parentIdx) || 1, 1);
    const parPosW = parentPosWords.get(b.parentIdx) || 0;
    const gpMeanP = b.grandParentIdx > 0
      ? (parentWeightedSum.get(b.grandParentIdx) || 0) / Math.max(parentWeight.get(b.grandParentIdx) || 1, 1)
      : parMeanP;
    const gpPosW = b.grandParentIdx > 0 ? (parentPosWords.get(b.grandParentIdx) || 0) : parPosW;

    const inBestPos = b.nodeId >= bestPosContainerId && b.nodeId <= bestPosStop ? 1 : 0;
    const betweenCore = firstCoreIdx >= 0 && i >= firstCoreIdx && i <= lastCoreIdx ? 1 : 0;
    const relInCore =
      firstCoreIdx >= 0 && lastCoreIdx > firstCoreIdx
        ? Math.max(-1, Math.min(2, (i - firstCoreIdx) / (lastCoreIdx - firstCoreIdx)))
        : 0.5;
    let wordsOutsideCore = 0;
    if (firstCoreIdx >= 0) {
      if (i < firstCoreIdx) wordsOutsideCore = prefUnlinked[firstCoreIdx]! - prefUnlinked[i]!;
      else if (i > lastCoreIdx) wordsOutsideCore = prefUnlinked[i + 1]! - prefUnlinked[lastCoreIdx + 1]!;
    }

    const isMediaOrHead = /^h[2-6]$/.test(b.tag) || b.tag === "pre" || b.tag === "table" || b.tag === "blockquote" || b.tag === "li" || b.tag === "figcaption" ? 1 : 0;
    const softPenalty =
      popcount(b.effectiveChrome) +
      ((b.ctx & (CTX_NAV | CTX_FOOTER)) !== 0 ? 3 : 0) +
      (b.hasTailBoilerplate ? 4 : 0) +
      (b.isRepeated ? 1.5 : 0) -
      ((b.content & (CNT_BODY | CNT_CALLOUT)) !== 0 ? 2 : 0);

    out[i] = [
      p0,
      pm1,
      pp1,
      pm2,
      pp2,
      pm3,
      pp3,
      prevSameP,
      nextSameP,
      winMean(i - 1, i + 1),
      winMean(i - 2, i + 2),
      winMean(i - 4, i + 4),
      maxPrev3,
      maxNext3,
      bridge2,
      parMeanP,
      Math.log1p(parPosW),
      parPosW / Math.max(totalPosWords, 1),
      gpMeanP,
      Math.log1p(gpPosW),
      inBestPos,
      b.inWinner,
      bestPosContainerWords / Math.max(totalUnlinkedWords, 1),
      betweenCore,
      relInCore,
      Math.log1p(wordsOutsideCore),
      b.tag === "p" ? 1 : 0,
      isMediaOrHead,
      Math.log1p(b.unlinkedWords),
      b.linkWords / Math.max(b.wordCount, 1) + 0.15 * Math.max(0, softPenalty),
    ];
  }
  return out;
}

// ── Page-Level `isArticle` Feature Vector (Head 5, 45 dims, URL-Dropout Ready) ─

const NON_ARTICLE_PATH_SEG_RE =
  /(?:^|\/)(?:pricing|plans|products?|shop|store|cart|checkout|collections?|catalog|models|spaces|library|categories|category|tags?|topics?|trending|explore|search|login|signin|signup|register|contact|about(?:-us)?|careers|jobs|status)(?:\/|$)/i;
const ARTICLE_PATH_SEG_RE =
  /(?:^|\/)(?:blog|news|posts?|articles?|research|publications?|stories|story|press|announcements?|releases?|updates?|archives?|detail|p|zh\/news|zh-cn\/news)(?:\/|$)|\/(?:199\d|20[0-2]\d)[/-]\d{1,2}/i;
const PRICE_CTA_BLOCK_RE =
  /(?:\$\s*\d+(?:\.\d+)?\s*(?:\/\s*(?:mo|month|yr|year|user|seat|1m|million)|per\s+(?:month|user|seat|million))|[¥￥€£]\s*\d+(?:\.\d+)?\s*(?:\/\s*(?:月|年|百万))?|free\s+tier|start\s+free\s+trial|contact\s+sales|book\s+a\s+demo|get\s+started\s+for\s+free|add\s+to\s+(?:cart|bag|basket)|buy\s+now|立即试用|免费试用|联系销售|预约演示|立即购买|加入购物车)/i;

export function buildPageFeatures(
  state: PageExtractionState,
  s2BlockScores: readonly number[],
  bestDateProb: number,
  bestTitleProb: number,
  maskUrl = false,
): number[] {
  const { doc, meta, blocks } = state;
  const { counts } = doc;

  const urlToUse = maskUrl ? null : state.url;
  let pathname = "";
  let hasHostUrl = 0;
  if (urlToUse) {
    try {
      const u = new URL(urlToUse);
      pathname = u.pathname || "/";
      hasHostUrl = 1;
    } catch {
      pathname = urlToUse.split(/[?#]/)[0]?.replace(/^https?:\/\/[^/]+/i, "") || "";
    }
  }
  const cleanPath = pathname.replace(/\/+$/, "");
  const segs = cleanPath.split("/").filter(Boolean);
  const hasExplicitPath = segs.length > 0 ? 1 : 0;
  const isLocaleRootOnly = segs.length === 1 && /^(?:en|zh|zh-cn|zh-hans|ja|ko|en-us|fr|de|es)$/i.test(segs[0]!) ? 1 : 0;
  const urlIsBareRoot = hasHostUrl === 1 && (segs.length === 0 || isLocaleRootOnly === 1) ? 1 : 0;
  const lastSeg = segs[segs.length - 1] || "";
  const lastSegHasSlugOrId = hasExplicitPath && /[-_]|\d{4,}|\.(?:s?html?|php|aspx?)$/i.test(lastSeg) ? 1 : 0;
  const nonArtUrlSeg = hasExplicitPath && NON_ARTICLE_PATH_SEG_RE.test(pathname) ? 1 : 0;
  const artUrlSeg = hasExplicitPath && ARTICLE_PATH_SEG_RE.test(pathname) ? 1 : 0;
  const hasUrlDate = !maskUrl && extractUrlDate(urlToUse) !== null ? 1 : 0;

  let selectedProseWords = 0;
  let selectedParaCount = 0;
  let selectedStopwordWeighted = 0;
  let longProsePCount = 0;
  let linkedBlocksCount = 0;
  let longestBlockWords = 0;
  let priceCtaBlocks = 0;
  let codeOrTableBlocks = 0;
  let peakScore = 0;

  // Track max contiguous Stage-2 prose under a single parent container
  const posWordsByParent = new Map<number, number>();
  const posParasByParent = new Map<number, number>();

  const sortedScores = [...s2BlockScores].sort((a, b) => b - a);
  const top5Mean = sortedScores.length
    ? sortedScores.slice(0, 5).reduce((a, b) => a + b, 0) / Math.min(5, sortedScores.length)
    : 0;

  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i]!;
    const s = s2BlockScores[i] ?? 0;
    if (s > peakScore) peakScore = s;
    if (b.linkCount > 0 && b.linkWords * 2 >= b.wordCount) linkedBlocksCount++;
    if (b.tag === "pre" || b.tag === "table") codeOrTableBlocks++;

    if (s >= 0.45) {
      selectedProseWords += b.unlinkedWords;
      selectedStopwordWeighted += b.unlinkedWords * b.stopDensity;
      if (b.tag === "p" || b.tag === "blockquote" || b.tag === "div") {
        selectedParaCount++;
        posWordsByParent.set(b.parentIdx, (posWordsByParent.get(b.parentIdx) || 0) + b.unlinkedWords);
        posParasByParent.set(b.parentIdx, (posParasByParent.get(b.parentIdx) || 0) + 1);
      }
    }
    if (
      (b.tag === "p" || b.tag === "div" || b.tag === "blockquote") &&
      b.unlinkedWords >= 20 &&
      b.sentencePunct >= 1 &&
      !(b.ctx & (CTX_NAV | CTX_FOOTER)) &&
      b.effectiveChrome === 0
    ) {
      longProsePCount++;
      if (b.unlinkedWords > longestBlockWords) longestBlockWords = b.unlinkedWords;
    }
    if (b.wordCount <= 45 && PRICE_CTA_BLOCK_RE.test(b.text)) {
      priceCtaBlocks++;
    }
  }

  let bestParentPosWords = 0;
  let bestParentPosParas = 0;
  for (const w of posWordsByParent.values()) if (w > bestParentPosWords) bestParentPosWords = w;
  for (const c of posParasByParent.values()) if (c > bestParentPosParas) bestParentPosParas = c;

  const winnerStat = state.containerStats.get(state.winnerContainerId);
  const winnerProseShare = (winnerStat?.proseWords ?? 0) / Math.max(state.totalUnlinkedWords, 1);
  const winnerLinkDens = (winnerStat?.linkWords ?? 0) / Math.max(winnerStat?.words ?? 1, 1);

  const ogType = meta.ogType || "";
  const ogIsArticle = ogType === "article" || ogType.startsWith("article:") ? 1 : 0;
  const ogIsWebsite = ogType === "website" ? 1 : 0;
  const ogIsProduct = ogType.startsWith("product") ? 1 : 0;
  const globalLinkDens = state.totalLinkWords / Math.max(state.totalWords, 1);
  const headingToProseRatio = counts.h234 / Math.max(longProsePCount, 1);
  const meanSelectedStopwordDens = selectedStopwordWeighted / Math.max(selectedProseWords, 1);
  const h1Words = countWords(state.primaryH1Text);
  const repeatedCardWordShare = state.repeatedCardWords / Math.max(state.totalWords, 1);
  const tutorialStructure =
    codeOrTableBlocks >= 1 && selectedProseWords >= 25 && priceCtaBlocks === 0 && counts.cardHeadings <= 3 ? 1 : 0;
  const isDocsOverviewPattern =
    !ogIsArticle &&
    meta.ldArticleCount === 0 &&
    counts.navLinks >= 14 &&
    hasExplicitPath &&
    /^(?:docs?|guide|overview|introduction|getting-started|quickstart|reference|api)$/i.test(lastSeg)
      ? 1
      : 0;

  return [
    ogIsArticle,
    ogIsWebsite,
    ogIsProduct,
    meta.ldArticleCount > 0 ? 1 : 0,
    meta.ldNonArticleCount > 0 ? 1 : 0,
    meta.authors.length + meta.ldAuthors.length > 0 ? 1 : 0,
    meta.metaPubDates.length + meta.ldArticlePubDates.length + meta.ldWebPagePubDates.length,
    bestDateProb,
    bestDateProb >= 0.55 ? 1 : 0,
    bestTitleProb,
    // URL geometry (10..17) — hardened via 50% URL-dropout augmentation!
    hasExplicitPath,
    urlIsBareRoot,
    hasUrlDate,
    segs.length,
    lastSeg.length,
    lastSegHasSlugOrId,
    nonArtUrlSeg,
    artUrlSeg,
    // Pure-DOM prose concentration & card dispersion (18..44)
    Math.log1p(state.totalUnlinkedWords),
    Math.log1p(selectedProseWords),
    selectedProseWords / Math.max(state.totalUnlinkedWords, 1),
    selectedParaCount,
    longProsePCount,
    Math.log1p(state.maxSiblingProseWords),
    state.maxSiblingParaCount,
    Math.log1p(bestParentPosWords),
    bestParentPosParas,
    Math.log1p(longestBlockWords),
    winnerProseShare,
    winnerLinkDens,
    globalLinkDens,
    headingToProseRatio,
    counts.cardHeadings,
    state.repeatedCardContainers,
    repeatedCardWordShare,
    counts.article,
    counts.article === 1 ? 1 : 0,
    counts.article >= 4 ? 1 : 0,
    counts.navLinks,
    counts.button,
    counts.inputSelect,
    priceCtaBlocks,
    peakScore,
    top5Mean,
    meanSelectedStopwordDens,
    h1Words,
    tutorialStructure,
    isDocsOverviewPattern,
    linkedBlocksCount / Math.max(blocks.length, 1),
  ]; // 49 features
}

// ── Compact `bfloat16` + `Uint16` Packed Forest Unpacker ─────────────────────

export type ForestScorer = (features: readonly number[]) => number;

export interface UnpackedModelBundle {
  blockS1: ForestScorer;
  blockS2: ForestScorer;
  date: ForestScorer;
  title: ForestScorer;
  page: ForestScorer;
  params: {
    blockThr: number;
    viterbiSamePen: number;
    viterbiDiffPen: number;
    dateThr: number;
    pageThr: number;
  };
}

export function unpackForests(base64Weights: string): UnpackedModelBundle {
  const rawStr = atob(base64Weights);
  const bytes = new Uint8Array(rawStr.length);
  for (let i = 0; i < rawStr.length; i++) bytes[i] = rawStr.charCodeAt(i);
  const view = new DataView(bytes.buffer);
  let pos = 0;

  const blockThr = view.getFloat32(pos, true); pos += 4;
  const viterbiSamePen = view.getFloat32(pos, true); pos += 4;
  const viterbiDiffPen = view.getFloat32(pos, true); pos += 4;
  const dateThr = view.getFloat32(pos, true); pos += 4;
  const pageThr = view.getFloat32(pos, true); pos += 4;

  const f32Tmp = new Float32Array(1);
  const u32Tmp = new Uint32Array(f32Tmp.buffer);
  const bf16ToF32 = (u16: number): number => {
    u32Tmp[0] = u16 << 16;
    return f32Tmp[0]!;
  };

  const readForest = (isRegression: boolean): ForestScorer => {
    const plattA = view.getFloat32(pos, true); pos += 4;
    const plattB = view.getFloat32(pos, true); pos += 4;
    const nTrees = view.getUint16(pos, true); pos += 2;
    const nNodes = view.getUint16(pos, true); pos += 2;

    const roots = new Uint16Array(nTrees);
    for (let t = 0; t < nTrees; t++) {
      roots[t] = view.getUint16(pos, true);
      pos += 2;
    }

    const feat = new Uint8Array(nNodes);
    const right = new Uint16Array(nNodes);
    const vals = new Float32Array(nNodes);

    for (let i = 0; i < nNodes; i++) {
      const f = bytes[pos++]!;
      feat[i] = f;
      vals[i] = bf16ToF32(view.getUint16(pos, true));
      pos += 2;
      if (f !== 255) {
        right[i] = view.getUint16(pos, true);
        pos += 2;
      }
    }

    if (isRegression) {
      return (x: readonly number[]): number => {
        let sum = plattB;
        for (let t = 0; t < nTrees; t++) {
          let idx = roots[t]!;
          while (feat[idx] !== 255) {
            idx = (x[feat[idx]!] ?? 0) <= vals[idx]! ? idx + 1 : right[idx]!;
          }
          sum += vals[idx]!;
        }
        return sum < 0 ? 0 : sum > 1 ? 1 : sum;
      };
    }

    return (x: readonly number[]): number => {
      let margin = 0;
      for (let t = 0; t < nTrees; t++) {
        let idx = roots[t]!;
        while (feat[idx] !== 255) {
          idx = (x[feat[idx]!] ?? 0) <= vals[idx]! ? idx + 1 : right[idx]!;
        }
        margin += vals[idx]!;
      }
      const z = plattA * margin + plattB;
      const c = z < -30 ? -30 : z > 30 ? 30 : z;
      return 1 / (1 + Math.exp(-c));
    };
  };

  return {
    blockS1: readForest(false),
    blockS2: readForest(false),
    date: readForest(false),
    title: readForest(true), // Exact F1 regression scorer!
    page: readForest(false),
    params: { blockThr, viterbiSamePen, viterbiDiffPen, dateThr, pageThr },
  };
}

// ── 1D Viterbi Sequence DP Smoother & Edge Hygiene ───────────────────────────

function clampLogit(p: number): number {
  const c = p < 1e-4 ? 1e-4 : p > 1 - 1e-4 ? 1 - 1e-4 : p;
  return Math.log(c / (1 - c));
}

export function selectArticleBlockIndices(
  state: PageExtractionState,
  s2Probs: readonly number[],
  blockThreshold: number,
  sameParentPen: number,
  diffParentPen: number,
  titleVal: string | null,
  pubRaw: string | null,
): number[] {
  const { blocks, doc, winnerContainerId } = state;
  const n = blocks.length;
  if (!n) return [];

  const titleNorm = normKey(titleVal);
  const thrLogit = clampLogit(blockThreshold);
  const HARD_CHROME = CHR_COOKIE | CHR_COMMENT | CHR_SHARE | CHR_NEWSLETTER | CHR_PROMO | CHR_BREADCRUMB | CHR_MENU;

  // Hard eligibility mask for blocks that must never be emitted as article prose
  const hardBlocked = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const b = blocks[i]!;
    if (
      b.hasTailBoilerplate ||
      (b.ctx & (CTX_NAV | CTX_BUTTON)) !== 0 ||
      ((b.ctx & CTX_FOOTER) !== 0 && !(b.ctx & CTX_ARTICLE)) ||
      (b.effectiveChrome & HARD_CHROME) !== 0 ||
      (b.tag === "h1" && (b.nodeId === state.primaryH1Id || (titleNorm && normKey(b.text) === titleNorm))) ||
      (pubRaw && b.wordCount <= 8 && b.text.includes(pubRaw))
    ) {
      hardBlocked[i] = 1;
    }
  }

  // 2-State 1D Viterbi DP (`state 0 = OUT`, `state 1 = IN`)
  const dp0 = new Float64Array(n);
  const dp1 = new Float64Array(n);
  const back0 = new Uint8Array(n);
  const back1 = new Uint8Array(n);

  for (let i = 0; i < n; i++) {
    const b = blocks[i]!;
    const weight = Math.min(3.2, 0.75 + 0.35 * Math.log1p(b.unlinkedWords));
    const emit1 = hardBlocked[i] ? -50.0 : (clampLogit(s2Probs[i] ?? 0) - thrLogit) * weight;

    if (i === 0) {
      dp0[0] = 0;
      dp1[0] = emit1 - 0.15;
      continue;
    }

    const samePar = blocks[i - 1]!.parentIdx === b.parentIdx && !hardBlocked[i - 1] && !hardBlocked[i];
    const pen = samePar ? sameParentPen : diffParentPen;

    // Transition into OUT (0)
    const stay0 = dp0[i - 1]!;
    const exit1 = dp1[i - 1]! - pen;
    if (stay0 >= exit1) {
      dp0[i] = stay0;
      back0[i] = 0;
    } else {
      dp0[i] = exit1;
      back0[i] = 1;
    }

    // Transition into IN (1)
    const enter0 = dp0[i - 1]! - pen + emit1;
    const stay1 = dp1[i - 1]! + emit1;
    if (stay1 >= enter0) {
      dp1[i] = stay1;
      back1[i] = 1;
    } else {
      dp1[i] = enter0;
      back1[i] = 0;
    }
  }

  let curState = dp1[n - 1]! > dp0[n - 1]! ? 1 : 0;
  const viterbiSel: number[] = [];
  for (let i = n - 1; i >= 0; i--) {
    if (curState === 1 && !hardBlocked[i]) viterbiSel.push(i);
    curState = curState === 1 ? back1[i]! : back0[i]!;
  }
  viterbiSel.reverse();

  let selected = viterbiSel;

  // Semantic landmark confinement: if an explicit single `<article>` or `<main>` holds >= 88% of selected prose, drop stray outside chrome
  const winTag = doc.nodes[winnerContainerId]?.tag;
  if (selected.length >= 2 && (winTag === "article" || winTag === "main")) {
    const winStop = doc.nodes[winnerContainerId]!.stopId;
    let inW = 0, outW = 0;
    for (const idx of selected) {
      const b = blocks[idx]!;
      if (b.nodeId >= winnerContainerId && b.nodeId <= winStop) inW += b.unlinkedWords;
      else outW += b.unlinkedWords;
    }
    if (inW >= 60 && inW >= (inW + outW) * 0.88) {
      selected = selected.filter((idx) => blocks[idx]!.nodeId >= winnerContainerId && blocks[idx]!.nodeId <= winStop);
    }
  }

  // Fallback recovery if DP selected nothing on a terse / single-block page
  if (!selected.length) {
    const stop = doc.nodes[winnerContainerId]?.stopId ?? doc.nodes.length;
    for (let i = 0; i < n; i++) {
      if (hardBlocked[i]) continue;
      const b = blocks[i]!;
      if (b.nodeId < winnerContainerId || b.nodeId > stop) continue;
      if (b.effectiveChrome !== 0 || (b.ctx & (CTX_ASIDE | CTX_FOOTER))) continue;
      if (b.linkWords * 2 < b.wordCount && (b.unlinkedWords >= 8 || b.tag === "pre" || b.tag === "table")) {
        selected.push(i);
      }
    }
  }

  // Bridge clean subheadings, code blocks, tables, and figures strictly inside the same winning container between selected prose
  if (selected.length >= 2) {
    const first = selected[0]!;
    const last = selected[selected.length - 1]!;
    const selSet = new Set(selected);
    const winStop = doc.nodes[winnerContainerId]?.stopId ?? doc.nodes.length;
    for (let i = first + 1; i < last; i++) {
      if (selSet.has(i) || hardBlocked[i]) continue;
      const b = blocks[i]!;
      if (b.effectiveChrome !== 0 || b.isRepeated || (b.ctx & (CTX_ASIDE | CTX_FOOTER))) continue;
      if (b.nodeId < winnerContainerId || b.nodeId > winStop) continue;
      if ((/^h[2-6]$/.test(b.tag) && b.linkWords < b.wordCount) || b.tag === "pre" || b.tag === "table" || b.tag === "blockquote") {
        selSet.add(i);
      }
    }
    selected = [...selSet].sort((a, b) => a - b);
  }

  // Trim peripheral link-heavy or sidebar/footer edge blocks at the ends of selection
  while (
    selected.length > 1 &&
    ((blocks[selected[0]!]!.effectiveChrome & (CHR_SIDEBAR | CHR_RELATED | CHR_FOOTER)) !== 0 ||
      (blocks[selected[0]!]!.linkCount >= 3 && blocks[selected[0]!]!.linkWords * 2 >= blocks[selected[0]!]!.wordCount))
  ) {
    selected.shift();
  }
  while (
    selected.length > 1 &&
    ((blocks[selected[selected.length - 1]!]!.effectiveChrome & (CHR_SIDEBAR | CHR_RELATED | CHR_FOOTER | CHR_BIO)) !== 0 ||
      (blocks[selected[selected.length - 1]!]!.linkCount >= 3 &&
        blocks[selected[selected.length - 1]!]!.linkWords * 2 >= blocks[selected[selected.length - 1]!]!.wordCount))
  ) {
    selected.pop();
  }

  return selected;
}

// ── Clean Plain-Text & Structured Markdown Renderer ──────────────────────────

function detectCodeLang(doc: ParsedDocument, preId: number): string {
  const root = doc.nodes[preId]!;
  for (let i = preId; i <= root.stopId; i++) {
    const n = doc.nodes[i]!;
    const cls = `${n.attrs.class || ""} ${n.attrs["data-language"] || ""} ${n.attrs["data-lang"] || ""}`;
    const m = /\b(?:language|lang|brush|highlight-source)-([a-zA-Z0-9_+#.-]{1,20})\b/i.exec(cls);
    if (m) return m[1]!.toLowerCase();
    if (n.attrs["data-lang"]) return n.attrs["data-lang"].toLowerCase();
  }
  return "";
}

function extractCleanCodeText(doc: ParsedDocument, preId: number): string {
  const root = doc.nodes[preId]!;
  let out = "";
  for (let i = preId + 1; i <= root.stopId; i++) {
    const n = doc.nodes[i]!;
    if (n.ctx & CTX_HIDDEN) {
      i = n.stopId;
      continue;
    }
    const cls = n.attrs.class || "";
    if (/\b(?:line-numbers|gutter|rouge-gutter|lntd|hljs-ln-numbers)\b/i.test(cls)) {
      i = n.stopId;
      continue;
    }
    if (n.tag === "br") out += "\n";
    else if ((n.tag === "div" || n.tag === "p" || n.tag === "li") && out.length > 0 && !out.endsWith("\n")) out += "\n";
    else if (n.tag === "#text") out += n.text;
  }
  return out.replace(/^\r?\n+|\s+$/g, "");
}

function renderInlineMarkdown(
  doc: ParsedDocument,
  nodeId: number,
  baseUrl: string | null,
  imagesOut: ImageItem[],
): string {
  const n = doc.nodes[nodeId]!;
  if (n.ctx & CTX_HIDDEN) return "";
  if (n.tag === "#text") return n.text;
  if (n.tag === "br") return "\n";
  if (n.tag === "img") {
    const src = resolveUrl(n.attrs["data-src"] || n.attrs["data-original"] || n.attrs.src, baseUrl);
    const alt = collapseWs(n.attrs.alt || "");
    if (src && !/avatar|icon|logo|pixel|spacer/i.test(src)) {
      imagesOut.push({ url: src, alt });
      return `![${alt}](${src})`;
    }
    return "";
  }

  let inner = "";
  for (const cid of n.children) {
    inner += renderInlineMarkdown(doc, cid, baseUrl, imagesOut);
  }

  if (n.tag === "code" || n.tag === "kbd" || n.tag === "samp") {
    const clean = inner.replace(/\s+/g, " ").trim();
    if (!clean) return "";
    const tick = clean.includes("`") ? "`` " : "`";
    const tickEnd = clean.includes("`") ? " ``" : "`";
    return `${tick}${clean}${tickEnd}`;
  }
  if (n.tag === "strong" || n.tag === "b") {
    const t = inner.trim();
    return t ? `**${t}**` : "";
  }
  if (n.tag === "em" || n.tag === "i") {
    const t = inner.trim();
    return t ? `*${t}*` : "";
  }
  if (n.tag === "del" || n.tag === "s") {
    const t = inner.trim();
    return t ? `~~${t}~~` : "";
  }
  if (n.tag === "a") {
    const t = collapseWs(inner);
    if (!t) return "";
    const resolved = resolveUrl(n.attrs.href, baseUrl);
    return resolved && !n.attrs.href?.startsWith("#") ? `[${t}](${resolved})` : t;
  }
  return inner;
}

function renderTableMarkdown(doc: ParsedDocument, tableId: number, baseUrl: string | null, imagesOut: ImageItem[]): string {
  const root = doc.nodes[tableId]!;
  const rows: string[][] = [];
  let i = tableId + 1;
  while (i <= root.stopId) {
    const n = doc.nodes[i]!;
    if (n.ctx & CTX_HIDDEN) {
      i = n.stopId + 1;
      continue;
    }
    if (n.tag === "tr") {
      const cells: string[] = [];
      for (const cid of n.children) {
        const cn = doc.nodes[cid]!;
        if (cn.tag === "td" || cn.tag === "th") {
          const cellMd = collapseWs(renderInlineMarkdown(doc, cid, baseUrl, imagesOut)).replace(/\|/g, "\\|");
          cells.push(cellMd);
        }
      }
      if (cells.length) rows.push(cells);
      i = n.stopId + 1;
      continue;
    }
    i++;
  }
  if (!rows.length) return "";
  const cols = Math.max(...rows.map((r) => r.length));
  if (cols === 0) return "";
  const padRow = (r: string[]) => {
    const padded = [...r];
    while (padded.length < cols) padded.push("");
    return `| ${padded.join(" | ")} |`;
  };
  const header = padRow(rows[0]!);
  const sep = `| ${new Array(cols).fill("---").join(" | ")} |`;
  const body = rows.slice(1).map(padRow);
  return [header, sep, ...body].join("\n");
}

export function runExtractorWithForests(
  html: string,
  forests: UnpackedModelBundle,
  options: ExtractOptions = {},
  modelVersion = "siftdom-2.0.0",
): ExtractResult {
  const t0 = performance.now();
  if (typeof html !== "string" || !html.trim()) {
    throw new Error("html must be a non-empty string");
  }
  const url = options.url ?? null;
  const reqFormats = options.formats?.length ? new Set(options.formats) : new Set<"text" | "markdown" | "html">(["text"]);
  const wantText = reqFormats.has("text");
  const wantMd = reqFormats.has("markdown");
  const wantHtml = reqFormats.has("html");

  const state = buildExtractionState(html, url);

  // Stage 1 -> Stage 2 stacked block probabilities
  const s1Scores = state.blocks.map((b) => forests.blockS1(b.features));
  const s2Feats = buildStage2BlockFeatures(state, s1Scores);
  const s2Scores = s2Feats.map((x) => forests.blockS2(x));

  // Score Title candidates (Exact-F1 regression scorer)
  let bestTitle: { value: string; p: number } | null = null;
  for (const c of state.titleCandidates) {
    const p = forests.title(c.features);
    if (!bestTitle || p > bestTitle.p) bestTitle = { value: c.value, p };
  }

  // Score Date candidates
  let bestDate: { iso: string; raw: string; p: number } | null = null;
  for (const c of state.dateCandidates) {
    const p = forests.date(c.features);
    if (!bestDate || p > bestDate.p) bestDate = { iso: c.iso, raw: c.raw, p };
  }

  // Score Page `isArticle`
  const pageFeat = buildPageFeatures(
    state,
    s2Scores,
    bestDate?.p ?? 0,
    bestTitle?.p ?? 0,
    false,
  );
  const pageProb = forests.page(pageFeat);
  const isArticle = pageProb >= forests.params.pageThr;

  const title = bestTitle ? bestTitle.value : null;
  const dateAccepted = bestDate && bestDate.p >= forests.params.dateThr;
  const publishedAt = dateAccepted ? bestDate!.iso : null;
  const publishedAtRaw = dateAccepted ? bestDate!.raw : null;

  const selectedIdx = selectArticleBlockIndices(
    state,
    s2Scores,
    forests.params.blockThr,
    forests.params.viterbiSamePen,
    forests.params.viterbiDiffPen,
    title,
    publishedAtRaw,
  );

  const textParts: string[] = [];
  const mdParts: string[] = [];
  const htmlParts: string[] = [];
  const images: ImageItem[] = [];
  const codeBlocks: CodeBlockItem[] = [];
  let outWordCount = 0;

  for (const idx of selectedIdx) {
    const b = state.blocks[idx]!;
    outWordCount += b.wordCount;

    if (wantText) {
      if (b.tag === "pre") {
        const code = extractCleanCodeText(state.doc, b.nodeId);
        if (code) textParts.push(code);
      } else {
        textParts.push(b.text);
      }
    }

    if (wantMd || wantHtml) {
      if (b.tag === "pre") {
        const lang = detectCodeLang(state.doc, b.nodeId);
        const code = extractCleanCodeText(state.doc, b.nodeId);
        if (code) {
          codeBlocks.push({ language: lang, code });
          if (wantMd) {
            const fence = code.includes("```") ? "~~~~" : "```";
            mdParts.push(`${fence}${lang}\n${code}\n${fence}`);
          }
          if (wantHtml) htmlParts.push(`<pre><code>${code.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</code></pre>`);
        }
      } else if (b.tag === "table") {
        const tblMd = renderTableMarkdown(state.doc, b.nodeId, state.url, images);
        if (tblMd && wantMd) mdParts.push(tblMd);
        if (wantHtml) htmlParts.push(`<table><tr><td>${b.text}</td></tr></table>`);
      } else if (/^h([1-6])$/.test(b.tag)) {
        const lvl = Number(b.tag[1]);
        const inline = collapseWs(renderInlineMarkdown(state.doc, b.nodeId, state.url, images)) || b.text;
        if (wantMd) mdParts.push(`${"#".repeat(lvl)} ${inline}`);
        if (wantHtml) htmlParts.push(`<h${lvl}>${inline}</h${lvl}>`);
      } else if (b.tag === "blockquote") {
        const inline = collapseWs(renderInlineMarkdown(state.doc, b.nodeId, state.url, images)) || b.text;
        if (wantMd) mdParts.push(`> ${inline}`);
        if (wantHtml) htmlParts.push(`<blockquote><p>${inline}</p></blockquote>`);
      } else if (b.tag === "li") {
        const parentTag = state.doc.nodes[b.parentIdx]?.tag;
        const bullet = parentTag === "ol" ? "1." : "-";
        const inline = collapseWs(renderInlineMarkdown(state.doc, b.nodeId, state.url, images)) || b.text;
        if (wantMd) mdParts.push(`${bullet} ${inline}`);
        if (wantHtml) htmlParts.push(`<li>${inline}</li>`);
      } else {
        const inlineIds = (b as ContentBlock & { inlineNodeIds?: number[] }).inlineNodeIds;
        const inline = inlineIds
          ? collapseWs(inlineIds.map((cid) => renderInlineMarkdown(state.doc, cid, state.url, images)).join("")) || b.text
          : collapseWs(renderInlineMarkdown(state.doc, b.nodeId, state.url, images)) || b.text;
        if (wantMd) mdParts.push(inline);
        if (wantHtml) htmlParts.push(`<p>${inline}</p>`);
      }
    }
  }

  let domain = "";
  if (state.url) {
    try {
      domain = new URL(state.url).hostname.replace(/^www\./i, "");
    } catch {
      domain = "";
    }
  }

  const authors = [...new Set([...state.meta.authors, ...state.meta.ldAuthors])].slice(0, 5);
  let markdownOut = wantMd ? (mdParts.join("\n\n").trim() || null) : undefined;
  if (wantMd && options.frontmatter && markdownOut) {
    const fmLines = ["---"];
    if (title) fmLines.push(`title: ${JSON.stringify(title)}`);
    if (authors.length) fmLines.push(`author: ${JSON.stringify(authors.join(", "))}`);
    if (state.meta.ogSiteName) fmLines.push(`site: ${JSON.stringify(state.meta.ogSiteName)}`);
    if (publishedAt) fmLines.push(`published: ${JSON.stringify(publishedAt)}`);
    if (state.url && /^https?:\/\//i.test(state.url)) fmLines.push(`source: ${JSON.stringify(state.url)}`);
    if (domain) fmLines.push(`domain: ${JSON.stringify(domain)}`);
    if (state.meta.language) fmLines.push(`language: ${JSON.stringify(state.meta.language)}`);
    fmLines.push(`word_count: ${outWordCount}`);
    fmLines.push("---", "");
    markdownOut = fmLines.join("\n") + markdownOut;
  }

  const elapsed = Number((performance.now() - t0).toFixed(3));
  const res: ExtractResult = {
    modelVersion,
    isArticle,
    isArticleConfidence: isArticle ? pageProb : 1 - pageProb,
    title,
    titleConfidence: bestTitle?.p ?? 0,
    publishedAt,
    publishedAtRaw,
    publishedAtConfidence: dateAccepted ? bestDate!.p : 1 - (bestDate?.p ?? 0),
    authors,
    wordCount: outWordCount,
    parseTime: elapsed,
  };
  if (wantText) res.bodyText = textParts.join("\n\n").trim() || null;
  if (wantMd) {
    res.markdown = markdownOut;
    res.images = images;
    res.codeBlocks = codeBlocks;
    res.domain = domain;
    res.site = state.meta.ogSiteName;
    res.description = state.meta.ogDescription;
    res.language = state.meta.language;
  }
  if (wantHtml) res.html = htmlParts.join("\n") || null;
  return res;
}


const PACKED_FOREST_B64 = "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";
const COMPILED_FORESTS = unpackForests(PACKED_FOREST_B64);

export const MODEL_VERSION = "siftdom-2.0.0";

export function extractSync(html: string, options: ExtractOptions = {}): ExtractResult {
  return runExtractorWithForests(html, COMPILED_FORESTS, options, MODEL_VERSION);
}

export async function extract(html: string, options: ExtractOptions = {}): Promise<ExtractResult> {
  return runExtractorWithForests(html, COMPILED_FORESTS, options, MODEL_VERSION);
}

export async function extractMany(
  htmls: readonly string[],
  options: ExtractOptions = {},
): Promise<{ modelVersion: string; results: Array<{ status: "ok"; result: ExtractResult } | { status: "error"; error: { message: string } }> }> {
  const results = htmls.map((h) => {
    try {
      return { status: "ok" as const, result: extractSync(h, options) };
    } catch (err) {
      return { status: "error" as const, error: { message: err instanceof Error ? err.message : String(err) } };
    }
  });
  return { modelVersion: MODEL_VERSION, results };
}

export default { extract, extractSync, extractMany, MODEL_VERSION };
