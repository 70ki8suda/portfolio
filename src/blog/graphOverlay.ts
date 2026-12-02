import { useEffect, useState } from 'react';
import { useLocale } from '../i18n/messages';
import type { Locale } from '../i18n/locale';
import type { GraphData } from './graphTypes';
import { paragraphHash } from './paragraphs';

/** Static English overlay for the Japanese graph payloads (`public/i18n/en/graph-overlay.json`). */
export const GRAPH_OVERLAY_URL = '/i18n/en/graph-overlay.json';
export interface GraphOverlay {
  version: 1;
  locale: 'en';
  tags: Record<string, string>;
  concepts: Record<string, { label: string; group: string; description: string; source: string }>;
  articles: Record<string, { title: string }>;
  nodes: Record<string, { text: string; context: string; section: string; source: string }>;
  categories: Record<string, string>;
}
/** Which items were replaced by English. Everything else is still the Japanese original. */
export interface GraphTranslated { nodes: ReadonlySet<string>; concepts: ReadonlySet<string>; articles: ReadonlySet<string> }
export interface OverlaidGraph { data: GraphData; translated: GraphTranslated }

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const own = <T>(map: Record<string, T> | undefined, key: string): T | undefined => map && Object.prototype.hasOwnProperty.call(map, key) ? map[key] : undefined;
const str = (value: unknown): value is string => typeof value === 'string';

export function isGraphOverlay(value: unknown): value is GraphOverlay {
  return isRecord(value) && value.version === 1 && value.locale === 'en'
    && isRecord(value.tags) && isRecord(value.concepts) && isRecord(value.articles) && isRecord(value.nodes);
}

/**
 * Returns a new payload with English substituted where the overlay entry is fresh, i.e. its `source` hash matches the
 * Japanese text now in the payload. Stale, missing or unknown entries leave the Japanese in place. The input is not mutated;
 * ids, anchors, coordinates and edges are always carried over unchanged.
 */
export function applyGraphOverlay(data: GraphData, overlay: GraphOverlay | null | undefined): OverlaidGraph {
  const nodes = new Set<string>(), concepts = new Set<string>(), articles = new Set<string>();
  if (!overlay) return { data, translated: { nodes, concepts, articles } };
  const conceptList = data.concepts.map(concept => {
    const en = own(overlay.concepts, concept.id);
    if (!en || !str(en.label) || en.source !== paragraphHash(`${concept.label}\n${concept.group ?? ''}\n${concept.description ?? ''}`)) return concept;
    concepts.add(concept.id);
    return { ...concept, label: en.label, ...(concept.group !== undefined ? { group: str(en.group) ? en.group : concept.group } : {}),
      ...(concept.description !== undefined ? { description: str(en.description) ? en.description : concept.description } : {}) };
  });
  const articleList = data.articles.map(article => {
    const en = own(overlay.articles, article.slug);
    const tags = article.tags.map(tag => own(overlay.tags, tag) ?? tag);
    if (!en || !str(en.title) || !en.title) return { ...article, tags };
    articles.add(article.slug);
    return { ...article, title: en.title, tags };
  });
  const nodeList = data.nodes.map(node => {
    const en = own(overlay.nodes, node.id);
    if (!en || !str(en.text) || en.source !== paragraphHash(`${node.text}\n${node.context ?? ''}\n${node.section}`)) return node;
    nodes.add(node.id);
    return { ...node, text: en.text, section: str(en.section) ? en.section : node.section, ...(node.context !== undefined ? { context: str(en.context) ? en.context : node.context } : {}) };
  });
  return { data: { ...data, concepts: conceptList, articles: articleList, nodes: nodeList }, translated: { nodes, concepts, articles } };
}

/**
 * The `lang` attribute for data-derived text. Japanese pages return undefined everywhere (the page is already `ja`);
 * English pages return 'ja' for anything that is still the Japanese original.
 */
export interface GraphLang {
  node: (id: string) => 'ja' | undefined;
  concept: (id: string) => 'ja' | undefined;
  article: (slug: string) => 'ja' | undefined;
  /** Content the overlay never covers (claim speakers, conditions, evidence quotes, claim labels). */
  fixed: 'ja' | undefined;
}
export function makeGraphLang(locale: Locale, translated?: GraphTranslated): GraphLang {
  if (locale !== 'en') return { node: () => undefined, concept: () => undefined, article: () => undefined, fixed: undefined };
  return {
    node: id => translated?.nodes.has(id) ? undefined : 'ja',
    concept: id => translated?.concepts.has(id) ? undefined : 'ja',
    article: slug => translated?.articles.has(slug) ? undefined : 'ja',
    fixed: 'ja',
  };
}

let pending: Promise<GraphOverlay | null> | undefined;
/** Fetched once per document; any failure (404, bad JSON, wrong shape) just means Japanese. */
export function loadGraphOverlay(): Promise<GraphOverlay | null> {
  pending ??= fetch(GRAPH_OVERLAY_URL, { headers: { accept: 'application/json' } })
    .then(response => response.ok ? response.json() as Promise<unknown> : null)
    .then(value => isGraphOverlay(value) ? value : null)
    .catch(() => null);
  return pending;
}
/** For tests: forget the cached request. */
export function resetGraphOverlayCache() { pending = undefined; }

/**
 * undefined while loading (English only), null when there is nothing to apply. Japanese pages never fetch.
 */
export function useGraphOverlay(): GraphOverlay | null | undefined {
  const locale = useLocale();
  const [overlay, setOverlay] = useState<GraphOverlay | null | undefined>(undefined);
  useEffect(() => {
    if (locale !== 'en') return;
    let cancelled = false;
    void loadGraphOverlay().then(value => { if (!cancelled) setOverlay(value); });
    return () => { cancelled = true; };
  }, [locale]);
  return locale === 'en' ? overlay : null;
}
