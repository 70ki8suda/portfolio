/**
 * Translation tooling (see docs/i18n.md).
 *
 *   npm run i18n:source -- <slug>        Japanese paragraphs, anchors and sourceHash for one article (JSON)
 *   npm run i18n:source -- --graph       every graph string that needs English, with its `source` hash (JSON)
 *   npm run i18n:overlay                 writes public/i18n/en/graph-overlay.json from content/i18n/en/graph.json
 *                                        plus everything derivable from article translations (titles, paragraph text, quotes)
 *   npm run i18n:check                   coverage report; fails only on broken translation files
 *   npm run i18n:check -- --strict       publishing gate: fails on anything missing, stale or misaligned
 *   add --json to i18n:check for machine-readable output
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { claimSummarySource, quoteKey } from '../src/blog/graphOverlay';
import { claimSource } from './claim-source';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { collectPosts } from '../src/blog/parsePost';
import { paragraphHash } from '../src/blog/paragraphs';
import { STATIC_PAGES } from '../src/i18n/staticPages';
import { alignTranslation, bodyStructure, localizePost, parseTranslation, sha256Hex, type AlignmentRecord, type PostTranslation } from '../src/i18n/translations';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import { extractParagraphs } from '../src/blog/paragraphs';

const root = process.cwd();
const POSTS = join(root, 'content/posts');
const TRANSLATIONS = join(root, 'content/i18n/en/posts');
const OVERLAY = join(root, 'content/i18n/en/graph.json');
const PUBLISHED_OVERLAY = join(root, 'public/i18n/en/graph-overlay.json');
const ALIGNMENT = join(root, 'content/i18n/en/alignment.json');
const GRAPHS = ['public/paragraph-graph.json', 'public/claim-graph.json'];

type Evidence = { anchor: string; text: string; kind: string };
type ClaimSummary = { label: string; speaker: string; conditions: string[]; evidence: Evidence[]; relatedPoints?: { text: string; speaker: string; conditions: string[]; evidence: Evidence[] }[] };
type Graph = {
  articles: { slug: string; title: string; tags: string[] }[];
  concepts: { id: string; label: string; group: string; description: string }[];
  nodes: { id: string; slug: string; anchor: string; text: string; context?: string; section?: string }[];
  claims?: { summaries: Record<string, ClaimSummary> };
};
type ClaimEntry = { label: string; speaker: string; conditions: string[]; relatedPoints?: { text: string; speaker: string; conditions: string[] }[]; source: string };
/** Neon's source file. `nodes[id].text`/`section` may be omitted for paragraphs of translated articles (derived). */
type Overlay = {
  tags?: Record<string, string>;
  concepts?: Record<string, { label: string; group: string; description: string; source: string }>;
  articles?: Record<string, { title: string }>;
  nodes?: Record<string, { text?: string; context?: string; section?: string; source: string }>;
  claims?: Record<string, ClaimEntry>;
  quotes?: Record<string, string>;
  categories?: Record<string, string>;
};
type Published = {
  version: 1; locale: 'en';
  tags: Record<string, string>;
  concepts: NonNullable<Overlay['concepts']>;
  articles: Record<string, { title: string }>;
  nodes: Record<string, { text: string; context: string; section: string; source: string }>;
  claims: Record<string, ClaimEntry>;
  quotes: Record<string, string>;
  categories: Record<string, string>;
};

const conceptSource = (c: Graph['concepts'][number]) => paragraphHash(`${c.label}\n${c.group}\n${c.description}`);
const nodeSource = (n: Graph['nodes'][number]) => paragraphHash(`${n.text}\n${n.context ?? ''}\n${n.section ?? ''}`);

function readSources() {
  const files = Object.fromEntries(readdirSync(POSTS).filter(f => f.endsWith('.md')).map(f => [`content/posts/${f}`, readFileSync(join(POSTS, f), 'utf8')]));
  const posts = collectPosts(files, { includeDrafts: false });
  return { files, posts };
}
const readGraphs = () => GRAPHS.filter(f => existsSync(join(root, f))).map(f => JSON.parse(readFileSync(join(root, f), 'utf8')) as Graph);

async function source(args: string[]) {
  if (args.includes('--graph')) {
    const graphs = readGraphs();
    const { posts } = readSources();
    const tags = new Set([...posts.flatMap(p => p.tags), ...graphs.flatMap(g => g.articles.flatMap(a => a.tags))]);
    const out = {
      tags: Object.fromEntries([...tags].sort().map(t => [t, ''])),
      concepts: Object.fromEntries(graphs.flatMap(g => g.concepts).map(c => [c.id, { ja: { label: c.label, group: c.group, description: c.description }, source: conceptSource(c) }])),
      nodes: Object.fromEntries(graphs.flatMap(g => g.nodes).map(n => [n.id, { ja: { text: n.text, context: n.context ?? '', section: n.section ?? '' }, source: nodeSource(n) }])),
      claims: Object.fromEntries(graphs.flatMap(g => Object.entries(g.claims?.summaries ?? {})).map(([id, s]) => [id, {
        ja: { label: s.label, speaker: s.speaker, conditions: s.conditions, relatedPoints: (s.relatedPoints ?? []).map(({ text, speaker, conditions }) => ({ text, speaker, conditions })) },
        source: claimSummarySource(s) }])),
      // Evidence quotes not derivable from article translations yet (key → Japanese text). Supply these in `quotes`
      // only if they remain after the articles are translated: most are filled automatically.
      unresolvedQuotes: await (async () => {
        const built = await buildOverlay();
        return Object.fromEntries(graphs.flatMap(g => Object.values(g.claims?.summaries ?? {})).flatMap(s => [...s.evidence, ...(s.relatedPoints ?? []).flatMap(p => p.evidence)])
          .filter(e => !built.quotes[quoteKey(e.text)]).map(e => [quoteKey(e.text), e.text]));
      })(),
    };
    console.log(JSON.stringify(out, null, 2));
    return;
  }
  const slug = args.find(a => !a.startsWith('-'));
  if (!slug) throw new Error('usage: npm run i18n:source -- <slug> | --graph');
  const raw = readFileSync(join(POSTS, `${slug}.md`), 'utf8');
  const { posts } = readSources();
  const post = posts.find(p => p.slug === slug);
  if (!post) throw new Error(`${slug} is not a visible post`);
  const paragraphs = extractParagraphs(unified().use(remarkParse).use(remarkGfm).parse(post.body));
  console.log(JSON.stringify({
    slug, sourceHash: await sha256Hex(raw), title: post.title, description: post.description,
    series: post.series?.name, sourceTitle: post.video?.title, headingIds: bodyStructure(post.body).headingIds,
    paragraphs: paragraphs.map(({ order, anchor, kind, section, text }) => ({ order, anchor, kind, section, text })),
  }, null, 2));
}

/** English paragraph text and section for every paragraph of a fresh, aligned translation, keyed `slug:anchor`. */
async function translatedParagraphs() {
  const { files, posts } = readSources();
  const byId = new Map<string, { ja: string; en: string; section: string }>();
  // Non-paragraph blocks (lists, tables) quoted as section evidence: Japanese block text → English block text.
  const blocks = new Map<string, string>();
  const titles: Record<string, string> = {};
  if (!existsSync(TRANSLATIONS)) return { byId, blocks, titles };
  for (const post of posts) {
    const file = join(TRANSLATIONS, `${post.slug}.md`);
    if (!existsSync(file)) continue;
    let t: PostTranslation;
    const raw = readFileSync(file, 'utf8');
    try { t = parseTranslation(`content/i18n/en/posts/${post.slug}.md`, raw); } catch { continue; }
    const result = localizePost(post, await sha256Hex(files[`content/posts/${post.slug}.md`]), t);
    if (result.status !== 'translated') continue;
    titles[post.slug] = result.post.title;
    const md = (body: string, anchors?: readonly string[]) => extractParagraphs(unified().use(remarkParse).use(remarkGfm).parse(body), false, anchors);
    const ja = md(post.body), en = md(result.post.body, result.sourceAnchors);
    ja.forEach((p, i) => byId.set(`${post.slug}:${p.anchor}`, { ja: p.text, en: en[i].text, section: en[i].section }));
    // Blocks pair up by order only when every block sits in the same section with the same kind.
    const jaBlocks = claimSource(files[`content/posts/${post.slug}.md`]).blocks, enBlocks = claimSource(raw).blocks;
    if (jaBlocks.length === enBlocks.length && jaBlocks.every((b, i) => b.sectionId === enBlocks[i].sectionId && b.kind === enBlocks[i].kind)) {
      jaBlocks.forEach((b, i) => blocks.set(b.text, enBlocks[i].text));
    }
  }
  return { byId, blocks, titles };
}

/** The published overlay: Neon's entries, filled in from article translations where the text is the article's own. */
async function buildOverlay(): Promise<Published> {
  const source: Overlay = existsSync(OVERLAY) ? JSON.parse(readFileSync(OVERLAY, 'utf8')) : {};
  const { byId, blocks, titles } = await translatedParagraphs();
  const byJaText = new Map([...byId.values()].map(p => [quoteKey(p.ja), p.en]));
  const quotes: Record<string, string> = {};
  const quote = (text: string) => {
    const key = quoteKey(text);
    if (source.quotes?.[key]) quotes[key] = source.quotes[key];
    else if (byJaText.has(key)) quotes[key] = byJaText.get(key)!;
    else if (blocks.has(text)) quotes[key] = blocks.get(text)!;
    else {
      // A block quote is a section's paragraphs joined by newlines; it is English only if every line is.
      const lines = text.split('\n').map(line => byJaText.get(quoteKey(line.trim())));
      if (lines.length > 1 && lines.every(Boolean)) quotes[key] = lines.join('\n');
    }
  };
  const nodes: Published['nodes'] = {};
  for (const g of readGraphs()) {
    for (const n of g.nodes) {
      const entry = source.nodes?.[n.id];
      if (!entry) continue;
      const derived = byId.get(n.id);
      const text = entry.text ?? derived?.en;
      if (text === undefined) continue;
      nodes[n.id] = { text, context: entry.context ?? '', section: entry.section ?? derived?.section ?? '', source: entry.source };
    }
    for (const s of Object.values(g.claims?.summaries ?? {})) for (const e of [...s.evidence, ...(s.relatedPoints ?? []).flatMap(p => p.evidence)]) quote(e.text);
  }
  const sort = <T>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
  return {
    version: 1, locale: 'en',
    tags: sort(source.tags ?? {}),
    concepts: sort(source.concepts ?? {}),
    // Article translations are the authority for titles; the overlay covers graph-only titles.
    articles: sort({ ...source.articles, ...Object.fromEntries(Object.entries(titles).map(([slug, title]) => [slug, { title }])) }),
    nodes: sort(nodes),
    claims: sort(source.claims ?? {}),
    quotes: sort(quotes),
    categories: sort(source.categories ?? {}),
  };
}

function readTranslations() {
  const translations = new Map<string, PostTranslation>();
  for (const f of existsSync(TRANSLATIONS) ? readdirSync(TRANSLATIONS).filter(f => f.endsWith('.md')) : []) {
    const t = parseTranslation(`content/i18n/en/posts/${f}`, readFileSync(join(TRANSLATIONS, f), 'utf8'));
    translations.set(t.slug, t);
  }
  return translations;
}

/** The alignment the server looks up instead of parsing both texts per request. Only fresh translations get one. */
async function buildAlignment(): Promise<string> {
  const { files, posts } = readSources(), translations = readTranslations();
  const index: Record<string, AlignmentRecord> = {};
  for (const post of [...posts].sort((a, b) => a.slug.localeCompare(b.slug))) {
    const t = translations.get(post.slug), sourceHash = await sha256Hex(files[`content/posts/${post.slug}.md`]);
    if (!t || t.sourceHash !== sourceHash) continue;
    index[post.slug] = { sourceHash, bodyHash: await sha256Hex(t.body), ...alignTranslation(post.body, t.body) };
  }
  return JSON.stringify(index) + '\n';
}

async function overlay() {
  const alignment = await buildAlignment();
  writeFileSync(ALIGNMENT, alignment);
  console.log(`wrote ${relative(root, ALIGNMENT)} (${alignment.length} bytes)`);
  const published = JSON.stringify(await buildOverlay()) + '\n';
  mkdirSync(dirname(PUBLISHED_OVERLAY), { recursive: true });
  writeFileSync(PUBLISHED_OVERLAY, published);
  console.log(`wrote ${relative(root, PUBLISHED_OVERLAY)} (${published.length} bytes)`);
}

interface Report {
  posts: { translated: string[]; missing: string[]; stale: string[]; misaligned: Record<string, string[]>; orphans: string[]; invalid: Record<string, string> };
  alignmentUpToDate: boolean;
  graph: { present: boolean; upToDate: boolean; missing: Record<'tags' | 'concepts' | 'articles' | 'nodes' | 'claims' | 'quotes', string[]>; stale: string[] };
  staticPages: { missing: string[] };
  ui: { japaneseInEnglish: string[] };
}

const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
// Art headings that stay Japanese by design (each next to an English gloss).
const ALLOWED_JA = new Set(['声字実相', '衆妙音', '済生利民', '寂静', '結縁', '日本語']);

async function uiCheck(): Promise<string[]> {
  const found: string[] = [];
  const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.messages.ts') ? [join(dir, e.name)] : []);
  for (const file of walk(join(root, 'src'))) {
    const mod = await import(pathToFileURL(file).href) as Record<string, { en?: unknown }>;
    for (const [name, messages] of Object.entries(mod)) {
      const visit = (value: unknown, path: string) => {
        if (typeof value === 'function') {
          // Probe with neutral arguments; Japanese in the output means an untranslated template.
          try { value = (value as (...a: unknown[]) => unknown)(...Array(value.length).fill(1)); } catch { return; }
        }
        if (typeof value === 'string') {
          const stripped = [...ALLOWED_JA].reduce((s, w) => s.replaceAll(w, ''), value);
          if (CJK.test(stripped)) found.push(`${relative(root, file)} ${name}.en.${path}: ${value.slice(0, 60)}`);
        } else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) visit(v, path ? `${path}.${k}` : k);
      };
      if (messages && typeof messages === 'object' && 'en' in messages) visit(messages.en, '');
    }
  }
  return found;
}

async function check(args: string[]) {
  const strict = args.includes('--strict');
  const { files, posts } = readSources();
  const report: Report = {
    posts: { translated: [], missing: [], stale: [], misaligned: {}, orphans: [], invalid: {} },
    alignmentUpToDate: false,
    graph: { present: existsSync(OVERLAY), upToDate: false, missing: { tags: [], concepts: [], articles: [], nodes: [], claims: [], quotes: [] }, stale: [] },
    staticPages: { missing: [] },
    ui: { japaneseInEnglish: [] },
  };
  const translations = new Map<string, PostTranslation>();
  for (const f of existsSync(TRANSLATIONS) ? readdirSync(TRANSLATIONS).filter(f => f.endsWith('.md')) : []) {
    try {
      const t = parseTranslation(`content/i18n/en/posts/${f}`, readFileSync(join(TRANSLATIONS, f), 'utf8'));
      translations.set(t.slug, t);
    } catch (e) { report.posts.invalid[f] = (e as Error).message; }
  }
  for (const post of posts) {
    const result = localizePost(post, await sha256Hex(files[`content/posts/${post.slug}.md`]), translations.get(post.slug));
    if (result.status === 'translated' || result.status === 'original') report.posts.translated.push(post.slug);
    else if (result.status === 'misaligned') report.posts.misaligned[post.slug] = result.problems ?? [];
    else (result.status === 'stale' ? report.posts.stale : report.posts.missing).push(post.slug);
  }
  // A translation whose Japanese source is a draft is held with it (not served), not an orphan.
  const held = [...translations.keys()].filter(slug => !posts.some(p => p.slug === slug) && files[`content/posts/${slug}.md`] !== undefined);
  report.posts.orphans = [...translations.keys()].filter(slug => !posts.some(p => p.slug === slug) && !held.includes(slug));

  const overlay = await buildOverlay();
  report.alignmentUpToDate = existsSync(ALIGNMENT) && readFileSync(ALIGNMENT, 'utf8') === await buildAlignment();
  report.graph.upToDate = existsSync(PUBLISHED_OVERLAY) && readFileSync(PUBLISHED_OVERLAY, 'utf8') === JSON.stringify(overlay) + '\n';
  const graphs = readGraphs();
  const tags = new Set([...posts.flatMap(p => p.tags), ...graphs.flatMap(g => g.articles.flatMap(a => a.tags))]);
  report.graph.missing.tags = [...tags].filter(t => !overlay.tags?.[t]);
  for (const c of new Map(graphs.flatMap(g => g.concepts).map(c => [c.id, c])).values()) {
    const e = overlay.concepts?.[c.id];
    if (!e) report.graph.missing.concepts.push(c.id); else if (e.source !== conceptSource(c)) report.graph.stale.push(`concept ${c.id}`);
  }
  for (const n of new Map(graphs.flatMap(g => g.nodes).map(n => [n.id, n])).values()) {
    const e = overlay.nodes?.[n.id];
    if (!e) report.graph.missing.nodes.push(n.id); else if (e.source !== nodeSource(n)) report.graph.stale.push(`node ${n.id}`);
  }
  for (const a of new Map(graphs.flatMap(g => g.articles).map(a => [a.slug, a])).values()) {
    if (!overlay.articles[a.slug]) report.graph.missing.articles.push(a.slug);
  }
  for (const g of graphs) for (const [id, s] of Object.entries(g.claims?.summaries ?? {})) {
    const e = overlay.claims[id];
    if (!e) report.graph.missing.claims.push(id); else if (e.source !== claimSummarySource(s)) report.graph.stale.push(`claim ${id}`);
    for (const ev of [...s.evidence, ...(s.relatedPoints ?? []).flatMap(p => p.evidence)]) {
      const key = quoteKey(ev.text);
      if (!overlay.quotes[key] && !report.graph.missing.quotes.includes(key)) report.graph.missing.quotes.push(key);
    }
  }
  for (const page of STATIC_PAGES) {
    const file = join(root, 'public/en', page, 'index.html');
    if (!existsSync(file) || !/<html[^>]*\blang="en"/.test(readFileSync(file, 'utf8'))) report.staticPages.missing.push(`/en${page}`);
  }
  // The owner-only dream deck is bundled from private/, not public/.
  const dream = join(root, 'private/dream-cards/en.html');
  if (!existsSync(dream) || !/<html[^>]*\blang="en"/.test(readFileSync(dream, 'utf8'))) report.staticPages.missing.push('/en/dream-cards/');
  report.ui.japaneseInEnglish = await uiCheck();

  const problems = Object.keys(report.posts.invalid).length + Object.keys(report.posts.misaligned).length + report.posts.orphans.length;
  const gaps = report.posts.missing.length + report.posts.stale.length + report.graph.stale.length
    + Object.values(report.graph.missing).reduce((n, l) => n + l.length, 0) + report.staticPages.missing.length + report.ui.japaneseInEnglish.length
    + (report.graph.upToDate ? 0 : 1) + (report.alignmentUpToDate ? 0 : 1);

  if (args.includes('--json')) console.log(JSON.stringify(report, null, 2));
  else {
    const list = (label: string, items: string[]) => items.length && console.log(`${label} (${items.length}): ${items.slice(0, 12).join(', ')}${items.length > 12 ? ', …' : ''}`);
    console.log(`posts: ${report.posts.translated.length}/${posts.length} translated`);
    list('  missing', report.posts.missing); list('  stale', report.posts.stale); list('  orphan translations', report.posts.orphans); list('  held with draft source', held);
    for (const [slug, p] of Object.entries(report.posts.misaligned)) console.log(`  misaligned ${slug}: ${p.join('; ')}`);
    for (const [f, e] of Object.entries(report.posts.invalid)) console.log(`  invalid ${f}: ${e}`);
    console.log(`paragraph alignment index ${report.alignmentUpToDate ? 'up to date' : 'OUT OF DATE (run npm run i18n:overlay)'}`);
    console.log(`graph overlay source: ${report.graph.present ? 'present' : 'absent'}; published overlay ${report.graph.upToDate ? 'up to date' : 'OUT OF DATE (run npm run i18n:overlay)'}`);
    for (const [k, v] of Object.entries(report.graph.missing)) list(`  missing ${k}`, v);
    list('  stale', report.graph.stale);
    list('static pages missing', report.staticPages.missing);
    list('UI English with Japanese', report.ui.japaneseInEnglish);
    console.log(problems ? `${problems} broken translation file(s)` : gaps ? `${gaps} gap(s) — not ready to publish as complete` : 'complete');
  }
  if (problems || (strict && gaps)) process.exitCode = 1;
}

const [command, ...args] = process.argv.slice(2);
await (command === 'source' ? source(args) : command === 'check' ? check(args) : command === 'overlay' ? overlay()
  : Promise.reject(new Error('usage: i18n.ts source|check|overlay')));
