import { parse as parseYaml } from 'yaml';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import type { Root } from 'mdast';
import { toString } from 'mdast-util-to-string';
import { extractParagraphs } from '../blog/paragraphs';
import type { Post } from '../blog/posts';

/** `content/i18n/en/posts/<slug>.md`: the only frontmatter a translation may carry (contract §3). */
export interface PostTranslation {
  slug: string;
  sourceHash: string;
  title: string;
  description: string;
  series?: string;
  sourceTitle?: string;
  body: string;
}

export type TranslationStatus = 'original' | 'translated' | 'missing' | 'stale' | 'misaligned' | 'invalid';

export class TranslationError extends Error {}

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;
const REQUIRED = ['translationOf', 'sourceHash', 'title', 'description'] as const;
const OPTIONAL = ['series', 'sourceTitle'] as const;

export function parseTranslation(file: string, source: string): PostTranslation {
  const slug = (file.split('/').pop() ?? '').replace(/\.md$/, '');
  const match = FRONTMATTER.exec(source.replace(/^﻿/, ''));
  if (!match) throw new TranslationError(`${file}: missing frontmatter`);
  const data = parseYaml(match[1]) as Record<string, unknown> | null;
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new TranslationError(`${file}: frontmatter must be a mapping`);
  const extra = Object.keys(data).filter(key => !(REQUIRED as readonly string[]).includes(key) && !(OPTIONAL as readonly string[]).includes(key));
  if (extra.length) throw new TranslationError(`${file}: fields not allowed in a translation: ${extra.join(', ')}`);
  for (const key of [...REQUIRED, ...OPTIONAL]) {
    const value = data[key];
    if (value === undefined && (OPTIONAL as readonly string[]).includes(key)) continue;
    if (typeof value !== 'string' || !value.trim()) throw new TranslationError(`${file}: \`${key}\` must be a non-empty string`);
  }
  if (data.translationOf !== slug) throw new TranslationError(`${file}: translationOf must be "${slug}"`);
  if (!/^[0-9a-f]{64}$/.test(data.sourceHash as string)) throw new TranslationError(`${file}: sourceHash must be a SHA-256 hex digest`);
  return {
    slug,
    sourceHash: data.sourceHash as string,
    title: (data.title as string).trim(),
    description: (data.description as string).trim(),
    ...(data.series !== undefined ? { series: (data.series as string).trim() } : {}),
    ...(data.sourceTitle !== undefined ? { sourceTitle: (data.sourceTitle as string).trim() } : {}),
    body: source.replace(/^﻿/, '').slice(match[0].length),
  };
}

export async function sha256Hex(text: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

const parseMarkdown = (body: string) => unified().use(remarkParse).use(remarkGfm).parse(body) as Root;

/** What must match between source and translation: the extracted paragraphs and the explicit heading ids, in order. */
export function bodyStructure(body: string) {
  const tree = parseMarkdown(body);
  const headingIds: string[] = [];
  for (const node of tree.children) if (node.type === 'heading') {
    const id = /\s+\{#([a-z][a-z0-9-]*)\}$/.exec(toString(node))?.[1];
    if (id) headingIds.push(id);
  }
  const paragraphs = extractParagraphs(parseMarkdown(body));
  return { anchors: paragraphs.map(p => p.anchor), kinds: paragraphs.map(p => p.kind), headingIds };
}

export function checkAlignment(sourceBody: string, translatedBody: string): string[] {
  const source = bodyStructure(sourceBody), translated = bodyStructure(translatedBody);
  const problems: string[] = [];
  if (source.anchors.length !== translated.anchors.length) {
    problems.push(`paragraph count ${translated.anchors.length}, source has ${source.anchors.length}`);
  } else {
    const kind = source.kinds.findIndex((k, i) => k !== translated.kinds[i]);
    if (kind >= 0) problems.push(`paragraph ${kind + 1} is a ${translated.kinds[kind]}, source has a ${source.kinds[kind]}`);
  }
  if (source.headingIds.join() !== translated.headingIds.join()) {
    problems.push(`heading ids [${translated.headingIds.join(', ')}], source has [${source.headingIds.join(', ')}]`);
  }
  return problems;
}

/** Whether a translation lines up with its source, and the source anchors its paragraphs take. */
export interface Alignment { anchors: string[]; problems: string[] }

/**
 * Parses both texts: far too slow to run per request for every post (seconds of CPU on a Worker). Computed at build
 * time into `content/i18n/en/alignment.json`; the server only looks entries up.
 */
export function alignTranslation(sourceBody: string, translationBody: string): Alignment {
  const problems = checkAlignment(sourceBody, translationBody);
  return { anchors: problems.length ? [] : bodyStructure(sourceBody).anchors, problems };
}

/** One record per translated slug, valid only for the exact source file and translation body it was computed from. */
export interface AlignmentRecord extends Alignment { sourceHash: string; bodyHash: string }

export interface LocalizedPost {
  post: Post;
  status: TranslationStatus;
  /** Paragraph anchors for an English body: the source's, in order. */
  sourceAnchors?: string[];
  problems?: string[];
}

/**
 * The English view of a post. Anything short of a fresh, aligned translation falls back to the Japanese original
 * (status says why); that is a safety net, and `npm run i18n:check -- --strict` keeps it from shipping.
 */
export function localizePost(post: Post, sourceHash: string | undefined, translation: PostTranslation | undefined,
  align: () => Alignment | undefined = () => translation && alignTranslation(post.body, translation.body)): LocalizedPost {
  if (post.lang === 'en') return { post, status: 'original' };
  if (!translation) return { post, status: 'missing' };
  if (!sourceHash || translation.sourceHash !== sourceHash) return { post, status: 'stale' };
  const alignment = align();
  // No alignment on record for exactly these two texts: treated like a stale translation, never parsed per request.
  if (!alignment) return { post, status: 'stale', problems: ['alignment index out of date (npm run i18n:overlay)'] };
  if (alignment.problems.length) return { post, status: 'misaligned', problems: alignment.problems };
  return {
    status: 'translated',
    sourceAnchors: alignment.anchors,
    post: {
      ...post,
      lang: 'en',
      title: translation.title,
      description: translation.description,
      body: translation.body,
      ...(post.series && translation.series ? { series: { ...post.series, name: translation.series } } : {}),
      ...(post.video && translation.sourceTitle ? { video: { ...post.video, title: translation.sourceTitle } } : {}),
    },
  };
}
