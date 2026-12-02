/** Presentation labels only. Full article titles and semantic inputs stay in the graph payload. */
export const graphArticleLabels: Readonly<Record<string, string>> = {
  'solarpunk-capitalist-realism-and-spirituality': '資本主義リアリズム',
};
import { createElement, Fragment, type ReactNode } from 'react';
import type { GraphData, GraphNode } from './graphTypes';
import type { GraphLang } from './graphOverlay';

/** Text in its own language only when that differs from the page: `lang` is 'ja' on an English page, otherwise undefined. */
export function LangText({ lang, children }: { lang: 'ja' | undefined; children?: ReactNode }) {
  return lang ? createElement('span', { lang }, children) : createElement(Fragment, null, children);
}
/** Short label for a claim, with its language: English summary label, else translated node text, else the Japanese label. */
export function claimLabel(data: GraphData, node: GraphNode, lang: GraphLang): { text: string; lang: 'ja' | undefined } {
  const label = data.claims?.summaries?.[node.id]?.label ?? data.preview?.claims?.[node.id]?.label;
  if (label && (lang.claimEn(node.id) || !lang.nodeEn(node.id))) return { text: label, lang: lang.claim(node.id) };
  return { text: node.text, lang: lang.node(node.id) };
}
