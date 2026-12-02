import { useEffect, useState } from 'react';
import { useLocale } from '../i18n/messages';
import type { Locale } from '../i18n/locale';
import type { GraphData } from './graphTypes';
import type { ClaimSummary, ClaimEvidence } from './claimPreview';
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
  /** Optional: English claim summaries, fresh only while `source` matches `claimSummarySource` of the Japanese summary. */
  claims?: Record<string, EnglishClaim>;
  /** Optional: English evidence quotes keyed by `quoteKey(japaneseText)`. */
  quotes?: Record<string, string>;
}
export interface EnglishClaim {
  label: string; speaker: string; conditions: string[];
  relatedPoints?: { text: string; speaker: string; conditions: string[] }[];
  source: string;
}
/** Hash of everything translated in a Japanese claim summary; a mismatch means the overlay entry is stale. */
export const claimSummarySource = (s: Pick<ClaimSummary, 'label' | 'speaker' | 'conditions' | 'relatedPoints'>) =>
  paragraphHash(JSON.stringify([s.label, s.speaker, s.conditions, (s.relatedPoints ?? []).map(p => [p.text, p.speaker, p.conditions])]));
export const quoteKey = (text: string) => paragraphHash(text);
/** Which items were replaced by English. Everything else is still the Japanese original. */
export interface GraphTranslated {
  nodes: ReadonlySet<string>; concepts: ReadonlySet<string>; articles: ReadonlySet<string>;
  /** Claim ids whose label, speaker, conditions and related points are English. */
  claims: ReadonlySet<string>;
  /** The English texts that replaced Japanese evidence quotes (an untranslated quote is not in the set). */
  quotes: ReadonlySet<string>;
}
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
  const nodes = new Set<string>(), concepts = new Set<string>(), articles = new Set<string>(), claims = new Set<string>(), quotes = new Set<string>();
  if (!overlay) return { data, translated: { nodes, concepts, articles, claims, quotes } };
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
  const evidence = (list: ClaimEvidence[]) => list.map(e => {
    const en = own(overlay.quotes, quoteKey(e.text));
    if (!str(en) || !en) return e;
    quotes.add(en);
    return { ...e, text: en };
  });
  const summaries = (map: Record<string, ClaimSummary>) => Object.fromEntries(Object.entries(map).map(([id, s]) => {
    const en = own(overlay.claims, id);
    const points = s.relatedPoints ?? [];
    const fresh = !!en && str(en.label) && str(en.speaker) && Array.isArray(en.conditions) && en.conditions.length === s.conditions.length
      && en.source === claimSummarySource(s) && (en.relatedPoints?.length ?? 0) === points.length
      && points.every((p, i) => { const q = en.relatedPoints![i]; return q && str(q.text) && str(q.speaker) && Array.isArray(q.conditions) && q.conditions.length === p.conditions.length; });
    if (fresh) claims.add(id);
    const next: ClaimSummary = {
      ...s,
      ...(fresh ? { speaker: en!.speaker, conditions: en!.conditions, ...(s.label !== undefined ? { label: en!.label } : {}) } : {}),
      evidence: evidence(s.evidence),
      ...(s.relatedPoints ? { relatedPoints: points.map((p, i) => ({ ...p, ...(fresh ? { text: en!.relatedPoints![i].text, speaker: en!.relatedPoints![i].speaker, conditions: en!.relatedPoints![i].conditions } : {}), evidence: evidence(p.evidence) })) } : {}),
    };
    return [id, next];
  }));
  const result: GraphData = { ...data, concepts: conceptList, articles: articleList, nodes: nodeList };
  if (data.claims) result.claims = { ...data.claims, summaries: summaries(data.claims.summaries) };
  if (data.preview) result.preview = { ...data.preview, claims: summaries(data.preview.claims) };
  return { data: result, translated: { nodes, concepts, articles, claims, quotes } };
}

/**
 * The `lang` attribute for data-derived text. Japanese pages return undefined everywhere (the page is already `ja`);
 * English pages return 'ja' for anything that is still the Japanese original.
 */
export interface GraphLang {
  node: (id: string) => 'ja' | undefined;
  /** Claim label, speaker, conditions and related points. */
  claim: (id: string) => 'ja' | undefined;
  /** An evidence quote, by the text as displayed. */
  quote: (text: string) => 'ja' | undefined;
  nodeEn: (id: string) => boolean;
  claimEn: (id: string) => boolean;
  concept: (id: string) => 'ja' | undefined;
  article: (slug: string) => 'ja' | undefined;
  /** Content the overlay never covers (claim speakers, conditions, evidence quotes, claim labels). */
  fixed: 'ja' | undefined;
}
export function makeGraphLang(locale: Locale, translated?: GraphTranslated): GraphLang {
  if (locale !== 'en') return { node: () => undefined, claim: () => undefined, quote: () => undefined, nodeEn: () => false, claimEn: () => false, concept: () => undefined, article: () => undefined, fixed: undefined };
  return {
    node: id => translated?.nodes.has(id) ? undefined : 'ja',
    claim: id => translated?.claims.has(id) ? undefined : 'ja',
    quote: text => translated?.quotes.has(text) ? undefined : 'ja',
    nodeEn: id => !!translated?.nodes.has(id),
    claimEn: id => !!translated?.claims.has(id),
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
