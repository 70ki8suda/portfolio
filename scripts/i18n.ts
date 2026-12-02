/**
 * Translation tooling (contract: /tmp/70ki8suda-i18n-contract.md, mirrored in docs/i18n.md).
 *
 *   npm run i18n:source -- <slug>        Japanese paragraphs, anchors and sourceHash for one article (JSON)
 *   npm run i18n:source -- --graph       every graph string that needs English, with its `source` hash (JSON)
 *   npm run i18n:check                   coverage report; fails only on broken translation files
 *   npm run i18n:check -- --strict       publishing gate: fails on anything missing, stale or misaligned
 *   add --json to i18n:check for machine-readable output
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { collectPosts } from '../src/blog/parsePost';
import { paragraphHash } from '../src/blog/paragraphs';
import { STATIC_PAGES } from '../src/i18n/staticPages';
import { bodyStructure, localizePost, parseTranslation, sha256Hex, type PostTranslation } from '../src/i18n/translations';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import { extractParagraphs } from '../src/blog/paragraphs';

const root = process.cwd();
const POSTS = join(root, 'content/posts');
const TRANSLATIONS = join(root, 'content/i18n/en/posts');
const OVERLAY = join(root, 'content/i18n/en/graph.json');
const GRAPHS = ['public/paragraph-graph.json', 'public/claim-graph.json'];

type Graph = {
  articles: { slug: string; title: string; tags: string[] }[];
  concepts: { id: string; label: string; group: string; description: string }[];
  nodes: { id: string; text: string; context?: string; section?: string }[];
};
type Overlay = {
  tags?: Record<string, string>;
  concepts?: Record<string, { label: string; group: string; description: string; source: string }>;
  articles?: Record<string, { title: string }>;
  nodes?: Record<string, { text: string; context?: string; section?: string; source: string }>;
  categories?: Record<string, string>;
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

interface Report {
  posts: { translated: string[]; missing: string[]; stale: string[]; misaligned: Record<string, string[]>; orphans: string[]; invalid: Record<string, string> };
  graph: { present: boolean; missing: Record<'tags' | 'concepts' | 'articles' | 'nodes' | 'categories', string[]>; stale: string[] };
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
    graph: { present: existsSync(OVERLAY), missing: { tags: [], concepts: [], articles: [], nodes: [], categories: [] }, stale: [] },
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
  report.posts.orphans = [...translations.keys()].filter(slug => !posts.some(p => p.slug === slug));

  const overlay: Overlay = report.graph.present ? JSON.parse(readFileSync(OVERLAY, 'utf8')) : {};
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
  // Article titles come from the article translations first; the overlay only covers graph-only titles.
  for (const a of new Map(graphs.flatMap(g => g.articles).map(a => [a.slug, a])).values()) {
    if (!overlay.articles?.[a.slug] && !report.posts.translated.includes(a.slug)) report.graph.missing.articles.push(a.slug);
  }
  for (const page of STATIC_PAGES) {
    const file = join(root, 'public/en', page, 'index.html');
    if (!existsSync(file) || !/<html[^>]*\blang="en"/.test(readFileSync(file, 'utf8'))) report.staticPages.missing.push(`/en${page}`);
  }
  report.ui.japaneseInEnglish = await uiCheck();

  const problems = Object.keys(report.posts.invalid).length + Object.keys(report.posts.misaligned).length + report.posts.orphans.length;
  const gaps = report.posts.missing.length + report.posts.stale.length + report.graph.stale.length
    + Object.values(report.graph.missing).reduce((n, l) => n + l.length, 0) + report.staticPages.missing.length + report.ui.japaneseInEnglish.length;

  if (args.includes('--json')) console.log(JSON.stringify(report, null, 2));
  else {
    const list = (label: string, items: string[]) => items.length && console.log(`${label} (${items.length}): ${items.slice(0, 12).join(', ')}${items.length > 12 ? ', …' : ''}`);
    console.log(`posts: ${report.posts.translated.length}/${posts.length} translated`);
    list('  missing', report.posts.missing); list('  stale', report.posts.stale); list('  orphan translations', report.posts.orphans);
    for (const [slug, p] of Object.entries(report.posts.misaligned)) console.log(`  misaligned ${slug}: ${p.join('; ')}`);
    for (const [f, e] of Object.entries(report.posts.invalid)) console.log(`  invalid ${f}: ${e}`);
    console.log(`graph overlay: ${report.graph.present ? 'present' : 'absent'}`);
    for (const [k, v] of Object.entries(report.graph.missing)) list(`  missing ${k}`, v);
    list('  stale', report.graph.stale);
    list('static pages missing', report.staticPages.missing);
    list('UI English with Japanese', report.ui.japaneseInEnglish);
    console.log(problems ? `${problems} broken translation file(s)` : gaps ? `${gaps} gap(s) — not ready to publish as complete` : 'complete');
  }
  if (problems || (strict && gaps)) process.exitCode = 1;
}

const [command, ...args] = process.argv.slice(2);
await (command === 'source' ? source(args) : command === 'check' ? check(args) : Promise.reject(new Error('usage: i18n.ts source|check')));
