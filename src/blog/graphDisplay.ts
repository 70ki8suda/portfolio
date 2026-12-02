/** Presentation labels only. Full article titles and semantic inputs stay in the graph payload. */
export const graphArticleLabels: Readonly<Record<string, string>> = {
  'solarpunk-capitalist-realism-and-spirituality': '資本主義リアリズム',
};
import { createElement, Fragment, type ReactNode } from 'react';
import type { GraphData, GraphNode } from './graphTypes';

/** Text in its own language only when that differs from the page: `lang` is 'ja' on an English page, otherwise undefined. */
export function LangText({ lang, children }: { lang: 'ja' | undefined; children?: ReactNode }) {
  return lang ? createElement('span', { lang }, children) : createElement(Fragment, null, children);
}
/** Short label for a claim: its summary label, or the node text when that has been translated (summaries are Japanese only). */
export const claimLabel = (data: GraphData, node: GraphNode, translated: boolean) =>
  (translated ? undefined : data.claims?.summaries?.[node.id]?.label ?? data.preview?.claims?.[node.id]?.label) ?? node.text;
