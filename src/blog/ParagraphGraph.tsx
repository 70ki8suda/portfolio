import { touchTargets } from './graphTouchTargets';
import { ClaimDetails } from './ClaimDetails';
import {claimSummaries,claimLinks,hasClaims,legacyClaimLocation} from './claimGraph';
import { claimVisibility } from './claimVisibility';
import type { PostListGroup } from './posts';
import { claimPreviewMode, claimSearchText, originalAnchor, type ClaimPreviewMode } from './claimPreview';
import { readRelatedParagraphs } from './relatedParagraphs';
import { graphArticleLabels, LangText, claimLabel } from './graphDisplay';
import { useLocale, useMessages } from '../i18n/messages';
import { graphMessages } from './graph.messages';
import { applyGraphOverlay, makeGraphLang, useGraphOverlay, type GraphTranslated } from './graphOverlay';
import { Component, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentType, type KeyboardEvent, type ReactNode, type RefAttributes } from 'react';
import { Link } from '@tanstack/react-router';
import * as stylex from '@stylexjs/stylex';
import type { GraphData, GraphNode } from './graphTypes';
import { isGraphPayload, watchGraph } from './graphRefresh';
import { buildGraphLayout, selectedEdgeId, type ArticleRelation, type Point, type Relation } from './graphLayout';
import { CONCEPT_ZOOM, fitScale, isCamera, MAX_ZOOM, MIN_ZOOM, nextLevel, overviewCamera, PARAGRAPH_ZOOM, toScreen, type Camera, type Level } from './graphCamera';
import type { SceneEdgeData, SceneHandle, SceneNodeData, SceneRing, SceneView } from './ParagraphGraphScene';
import { graph } from '../styles/graph.stylex';

export interface GraphSearch {
  preview?: ClaimPreviewMode;
  article?: string;
  concept?: string;
  q?: string;
  node?: string;
}
interface Props {
  embedded?: boolean;
  search: GraphSearch & { tag?: string; category?: PostListGroup };
  onChange: (search: GraphSearch) => void;
}
type SceneComponent = ComponentType<Parameters<typeof import('./ParagraphGraphScene').default>[0] & RefAttributes<SceneHandle>>;
type SceneNodes = Parameters<typeof import('./ParagraphGraphScene').default>[0]['nodes'];
type SceneEdges = Parameters<typeof import('./ParagraphGraphScene').default>[0]['edges'];

const articleColor=(slug:string)=>{
  let hash=2166136261;for(const c of slug)hash=Math.imul(hash^c.charCodeAt(0),16777619);
  return '#'+[0,8,16].map(shift=>(50+((hash>>>shift)&255)%100).toString(16).padStart(2,'0')).join('');
};
const PAPER = '#faf8f3';
const INK = '#24282b';
const CYAN = '#366b87';
const AMBER = '#a06851';
const GREY = '#8d8f88';
const TERRITORY = 172;
const levelZoom: Record<Level, number> = { article: 1, paragraph: 2.2, concept: 3.6 };

const clip = (text: string, max: number) => text.length > max ? `${text.slice(0, max)}…` : text;
const normalize = (text: string) => text.normalize('NFKC').toLocaleLowerCase();
/** Long titles become two short lines; the full title stays available as a tooltip and accessible name. */
function shortTitle(title: string, slug: string, english = false): string[] {
  if (!english && graphArticleLabels[slug]) return [graphArticleLabels[slug]];
  const base = title.split(/\s+[—–]\s+/)[0].trim();
  // English words are narrower than the Japanese the budget was set for, but the line is longer in characters.
  const max = english ? 24 : 15;
  if (base.length <= max) return [base];
  // Prefer a natural break: before an opening bracket, or after a space or punctuation mark.
  let cut = english ? 20 : 13;
  for (let i = max + 1; i >= 5; i--) {
    if (/[「『（(]/.test(base[i] ?? '') || /[\s、。：・」』）)]/.test(base[i - 1] ?? '')) { cut = i; break; }
  }
  const rest = base.slice(cut).trim();
  return [base.slice(0, cut).trim(), rest.length > max ? `${rest.slice(0, max - 1)}…` : rest];
}
const linkKey = (edge: { source: string; target: string }) => `${edge.source}|${edge.target}`;


export default function ParagraphGraph(props: Props) {
  const m = useMessages(graphMessages);
  const locale = useLocale();
  // English pages fetch the overlay once and wait for it (a failed or missing one resolves to null, i.e. Japanese).
  const overlay = useGraphOverlay();
  const preview = claimPreviewMode(props.search.preview, process.env.GRAPH_CLAIM_PREVIEW === '1');
  const [data, setData] = useState<GraphData>();
  const [Scene, setScene] = useState<SceneComponent>();
  const [error, setError] = useState(false);
  const [refreshFailed, setRefreshFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const refresh = useRef<() => void>(() => {});
  useEffect(() => {
    const watcher = watchGraph({
      data: payload => { setData(payload); setRefreshFailed(false); },
      error: () => setRefreshFailed(true),
      recovered: () => setRefreshFailed(false),
    }, preview, preview ? undefined : '/graph-view.json');
    refresh.current = watcher.refresh;
    return watcher.stop;
  }, [preview]);
  useEffect(() => {
    let cancelled = false;
    setError(false);
    void import('./ParagraphGraphScene').then(module => { if (!cancelled) setScene(() => module.default as SceneComponent); })
      .catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; };
  }, [attempt]);
  useEffect(() => {
    if (!data) return;
    const next = { ...props.search };
    if (next.article && !data.articles.some(a => a.slug === next.article)) delete next.article;
    if (next.node && !data.nodes.some(n => n.id === next.node) && !legacyClaimLocation(data,next.node)) delete next.node;
    if (next.concept && !data.concepts.some(c => c.id === next.concept)) delete next.concept;
    if (next.article !== props.search.article || next.node !== props.search.node || next.concept !== props.search.concept) props.onChange(next);
  }, [data, props.search, props.onChange]);
  const overlaid = useMemo(() => data && overlay !== undefined ? applyGraphOverlay(data, overlay) : undefined, [data, overlay]);
  const listLink = <Link to="/knowdes" search={{ ...(props.search.tag ? { tag: props.search.tag } : {}), ...(props.search.category ? { category: props.search.category } : {}) }} {...stylex.props(graph.button)}>{m.backToList}</Link>;
  // Recheck retained state as well: a hot update can preserve an older payload.
  if (error || (!data && refreshFailed) || (data !== undefined && !isGraphPayload(data))) return <div lang={locale} {...stylex.props(graph.status)} role="alert">{m.loadFailed} <button type="button" {...stylex.props(graph.button)} onClick={() => { refresh.current(); setAttempt(a => a + 1); }}>{m.reload}</button> {listLink}</div>;
  if (!data || !Scene || !overlaid) return <p lang={locale} role="status" {...stylex.props(graph.status)}>{m.loading}</p>;
  return <GraphExplorer {...props} data={overlaid.data} translated={overlaid.translated} Scene={Scene} refreshFailed={refreshFailed} retry={() => refresh.current()} />;
}

/** `go` is an edge-of-screen pointer that jumps to something outside the view. */
type Hit = { kind: 'article' | 'node' | 'concept' | 'link' | 'go'; id: string };

/** WebGL can be unavailable or lost. The search panel and the list link keep working without the drawing. */
class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function GraphExplorer({ data: sourceData, translated, search, onChange, Scene, refreshFailed, retry, embedded }: Props & { data: GraphData; translated: GraphTranslated; Scene: SceneComponent; refreshFailed: boolean; retry: () => void }) {
  const m = useMessages(graphMessages);
  const locale = useLocale();
  const lang = useMemo(() => makeGraphLang(locale, translated), [locale, translated]);
  const levelLabels: Record<Level, string> = { article: m.levelArticle, paragraph: '', concept: m.levelConcept };
  const stanceLabels = { source: m.stanceSource, author: m.stanceAuthor, critic: m.stanceCritic, mixed: m.stanceMixed };
  const enTitle = (slug: string) => locale === 'en' && !lang.article(slug);
  const shortOf = (slug: string, title: string) => shortTitle(title, slug, enTitle(slug));
  const titleClip = (slug: string, text: string, max: number) => clip(text, enTitle(slug) ? max * 2 : max);
  const visibility = useMemo(() => claimVisibility(sourceData), [sourceData]);
  // Rendering only: never persist this subset or send it through the source payload validator.
  const data = useMemo(() => {
    if (!visibility.hidden.size) return sourceData;
    const ids=new Set(visibility.nodes.map(n=>n.id)), slugs=new Set(visibility.articles.map(a=>a.slug));
    const tags=new Set(visibility.nodes.flatMap(n=>n.tags));
    return {...sourceData, nodes:visibility.nodes, articles:visibility.articles, edges:visibility.edges,
      concepts:sourceData.concepts.filter(c=>tags.has(c.id)),
      semanticNeighbors:Object.fromEntries(Object.entries(sourceData.semanticNeighbors).filter(([id])=>ids.has(id)).map(([id,ns])=>[id,ns.filter(n=>ids.has(n.id))])),
      conceptNeighbors:Object.fromEntries(Object.entries(sourceData.conceptNeighbors).filter(([id])=>ids.has(id)).map(([id,ns])=>[id,ns.filter(n=>ids.has(n))])),
      articleNeighbors:Object.fromEntries(Object.entries(sourceData.articleNeighbors).filter(([id])=>slugs.has(id.slice(8))).map(([id,ns])=>[id,ns.filter(n=>slugs.has(n.id.slice(8)))]))};
  }, [sourceData,visibility]);
  const legacySelected = search.node ? legacyClaimLocation(sourceData,search.node) : undefined;
  const hiddenSelected = search.node && visibility.hidden.has(search.node) ? sourceData.nodes.find(n=>n.id===search.node) : undefined;
  const nodeUnit = m.unitMany(hasClaims(data));
  const nodeOne = m.unitOne(hasClaims(data));
  const displayLevelLabels = {...levelLabels, paragraph: m.levelUnit(nodeUnit)};
  const title = (slug: string, text?: string) => <LangText lang={lang.article(slug)}>{text ?? articles.get(slug)?.title}</LangText>;
  const sectionOf = (node: GraphNode, last = false, max = 26) => {
    const text = last ? node.section.split(' / ').at(-1) : node.section;
    return text ? <LangText lang={lang.node(node.id)}>{last ? clip(text, max) : text}</LangText> : m.intro;
  };
  const conceptLabel = (id: string) => { const c = concepts.get(id); return c ? <LangText lang={lang.concept(c.id)}>{c.label}</LangText> : null; };
  const layout = useMemo(() => {
    const visible=buildGraphLayout(data);
    // Visibility must not change the world fit, semantic positions, or camera scale.
    if (data!==sourceData) visible.bounds=buildGraphLayout(sourceData).bounds;
    return visible;
  }, [data,sourceData]);
  const nodes = useMemo(() => new Map(data.nodes.map(n => [n.id, n])), [data]);
  const concepts = useMemo(() => new Map(data.concepts.map(c => [c.id, c])), [data]);
  const articles = useMemo(() => new Map(data.articles.map((article, index) => [article.slug, {
    ...article, index, color: articleColor(article.slug), count: data.nodes.filter(n => n.slug === article.slug).length,
  }])), [data]);
  const relations = useMemo(() => {
    const map = new Map<string, Relation[]>();
    for (const edge of layout.paragraphEdges) for (const id of [edge.source, edge.target]) map.set(id, [...(map.get(id) ?? []), edge]);
    return map;
  }, [layout]);
  const members = useMemo(() => {
    const map = new Map<string, GraphNode[]>();
    for (const node of data.nodes) for (const tag of node.tags) map.set(tag, [...(map.get(tag) ?? []), node]);
    return map;
  }, [data]);

  const root = useRef<HTMLDivElement>(null);
  const scene = useRef<SceneHandle>(null);
  const labels = useRef<HTMLDivElement>(null);
  const sheetTitle = useRef<HTMLHeadingElement>(null);
  const levelRef = useRef<Level>('article');
  const pointer = useRef<Point>({ x: 0, y: 0 });
  const pressed = useRef<Point>({ x: 0, y: 0 });
  const dragged = useRef(false);
  const pointerType = useRef('mouse');
  const interacted = useRef(false);
  const [size, setSize] = useState<{ width: number; height: number }>();
  const [ready, setReady] = useState(false);
  const [level, setLevel] = useState<Level>('article');
  const [view, setView] = useState<SceneView>();
  const [moving, setMoving] = useState(false);

  const [hover, setHover] = useState<{ text: string; x: number; y: number; lang?: 'ja' }>();
  const [panel, setPanel] = useState<'find' | 'help'>();
  const [nearby, setNearby] = useState<Hit[]>([]);
  const nearbyPanel = useRef<HTMLElement>(null);
  useEffect(() => { setNearby([]); }, [size, data, search.node, search.article, search.concept, level]);
  useEffect(() => { if(panel)setNearby([]); }, [panel]);
  useEffect(() => { if (nearby.length) nearbyPanel.current?.querySelector<HTMLButtonElement>('[data-nearby-choice]')?.focus({preventScroll:true}); }, [nearby]);
  const closeNearby = () => { setNearby([]); root.current?.focus({preventScroll:true}); };
  const [link, setLink] = useState<string>();
  const [expanded, setExpanded] = useState(false);
  const [more, setMore] = useState(false);
  const [query, setQuery] = useState(search.q ?? '');
  const [limit, setLimit] = useState(30);
  const composing = useRef(false);
  // The camera is remembered per history entry and per focus, so the browser's back button returns to the same
  // place while a fresh visit or an explicit ?article= / ?node= link is never overridden by an older position.
  const storageKey = () => {
    const entry = typeof history === 'undefined' ? null : history.state as { __TSR_key?: string; key?: string } | null;
    return `paragraph-map-camera:${data.projection.id}:${entry?.__TSR_key ?? entry?.key ?? 'direct'}:${search.article ?? ''}:${search.node ?? ''}`;
  };
  const storageKeyRef = useRef(storageKey);
  storageKeyRef.current = storageKey;
  const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const position = useCallback((id: string) => layout.paragraphs.get(id) ?? { x: 0, y: 0 }, [layout]);
  const fit = size ? fitScale(layout.bounds, size) : 1;
  const fitRef = useRef(fit);
  fitRef.current = fit;
  const articleAt = useCallback((slug: string) => layout.articles.get(slug) ?? { x: 0, y: 0 }, [layout]);
  const conceptAt = useCallback((id: string) => layout.concepts.get(id) ?? { x: 0, y: 0 }, [layout]);
  /** World position for every id the scene draws: `a:` article hubs, `c:` concepts, bare paragraph ids. */
  const scenePosition = useCallback((id: string) => id.startsWith('a:') ? articleAt(id.slice(2)) : id.startsWith('c:') ? conceptAt(id.slice(2)) : position(id), [articleAt, conceptAt, position]);
  const onDragged = () => {}; // Semantic coordinates cannot be rearranged by dragging.


  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const measure = () => { const rect = element.getBoundingClientRect(); if (rect.width && rect.height) setSize({ width: rect.width, height: rect.height }); };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const current = (): Camera | undefined => {
    const now = scene.current?.view();
    return now ? { x: now.x, y: now.y, k: now.zoom / fitRef.current } : undefined;
  };
  const moveGuard = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const animateTo = useCallback((target: Camera, animated = true) => {
    const k = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, target.k));
    const zoom = k * fitRef.current;
    const now = scene.current?.view();
    // The map counts as moving from the moment a move is asked for, not from the camera's first frame of it.
    // Otherwise "selected" (or "focused") and "still about to move" are both true for a while with nothing to
    // tell them apart. The guard covers a request the camera decides needs no movement, which reports nothing.
    if (started.current && now && (Math.abs(now.zoom / zoom - 1) > 0.001 || Math.hypot(now.x - target.x, now.y - target.y) * zoom > 0.5)) {
      setMoving(true);
      clearTimeout(moveGuard.current);
      moveGuard.current = setTimeout(() => { const view = scene.current?.view(); setMoving(false); if (view) setView(view); }, 1500);
    }
    scene.current?.moveTo(target.x, target.y, zoom, animated && !reducedMotion());
  }, []);
  useEffect(() => () => clearTimeout(moveGuard.current), []);
  const articleCamera = useCallback((slug: string): Camera | undefined => {
    const hub = layout.articles.has(slug) ? articleAt(slug) : undefined;
    if (!hub || !size) return undefined;
    const target = Math.min(size.width, size.height) / (TERRITORY * 2 + 60);
    return { x: hub.x, y: hub.y, k: Math.max(PARAGRAPH_ZOOM + 0.2, Math.min(CONCEPT_ZOOM - 0.2, target / fitRef.current)) };
  }, [layout, size, articleAt]);
  const nodeCamera = useCallback((id: string): Camera => {
    const p = position(id);
    const k = Math.max(current()?.k ?? 1, 2.2);
    // On a phone the detail sheet covers the map below a 152px band at the top, so the selected point and its label sit in that band.
    const lift = size && size.width <= 680 ? (size.height / 2 - Math.min(72, size.height * 0.3)) / (fitRef.current * k) : 0;
    return { x: p.x, y: p.y + lift, k };
  }, [position, size]);

  // Reagraph fits the whole graph once, asynchronously, some time after it mounts. Until the reader touches the
  // map, the position asked for by the URL or the history entry is put back whenever that fit displaces it.
  const intended = useRef<{ camera: Camera; zoom: number; until: number } | undefined>(undefined);
  const onView = useCallback((next: SceneView, resting: boolean) => {
    const k = next.zoom / fitRef.current;
    const want = intended.current;
    if (want && !interacted.current && performance.now() < want.until) {
      const offBy = Math.hypot(next.x - want.camera.x, next.y - want.camera.y) * next.zoom;
      if (Math.abs(next.zoom / want.zoom - 1) > 0.002 || offBy > 1) { scene.current?.moveTo(want.camera.x, want.camera.y, want.zoom, false); return; }
    }
    const nextLevelValue = nextLevel(levelRef.current, k);
    if (nextLevelValue !== levelRef.current) { levelRef.current = nextLevelValue; setLevel(nextLevelValue); }
    if (!resting) { setNearby(previous=>previous.length?[]:previous); setMoving(true); return; }
    clearTimeout(moveGuard.current);
    setMoving(false);
    setView(next);
    if (interacted.current) try { sessionStorage.setItem(storageKeyRef.current(), JSON.stringify({ x: next.x, y: next.y, k })); } catch { /* The URL still restores selection and focus. */ }
  }, []);

  // Reagraph fits the whole graph once when it mounts; the reader's own position is applied after that.
  const started = useRef(false);
  useEffect(() => {
    if (!ready || !size || started.current) return;
    started.current = true;
    let stored: unknown;
    try { stored = JSON.parse(sessionStorage.getItem(storageKey()) ?? 'null'); } catch { stored = undefined; }
    const initial = isCamera(stored) ? stored
      : search.node && nodes.has(search.node) ? nodeCamera(search.node)
      : (search.article && articleCamera(search.article)) || overviewCamera(layout.bounds);
    intended.current = { camera: { ...initial, k: Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, initial.k)) }, zoom: Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, initial.k)) * fitRef.current, until: performance.now() + 8000 };
    const place = () => { if (!interacted.current) { animateTo(initial, false); const now = scene.current?.view(); if (now) onView(now, true); } };
    place();
    const timers = [setTimeout(place, 120), setTimeout(place, 400)];
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, size]);

  const previousData = useRef(data);
  useLayoutEffect(() => {
    if (previousData.current === data) return;
    const sameProjection=previousData.current.projection.id===data.projection.id;
    previousData.current = data;
    setHover(undefined); setLink(undefined);
    if (!started.current || !size) return;
    if(sameProjection) { const now=scene.current?.view(); if(now) { scene.current?.moveTo(now.x,now.y,now.zoom,false); onView(now,true); } return; }
    const node = search.node ? layout.paragraphs.get(search.node) : undefined;
    const hub = search.article ? layout.articles.get(search.article) : undefined;
    const target = node ? { x: node.x, y: node.y + (size.width <= 680 ? size.height * .2 / (fit * 2.2) : 0), k: 2.2 }
      : hub ? { ...hub, k: Math.max(PARAGRAPH_ZOOM + .2, Math.min(CONCEPT_ZOOM - .2, Math.min(size.width, size.height) / (TERRITORY * 2 + 60) / fit)) }
      : overviewCamera(layout.bounds);
    interacted.current = false;
    intended.current = { camera: target, zoom: target.k * fitRef.current, until: performance.now() + 8000 };
    animateTo(target, false);
  }, [data, layout, size, fit, search.node, search.article, animateTo]);

  useEffect(() => {
    const release = () => scene.current?.setPan(true);
    window.addEventListener('pointerup', release, true);
    window.addEventListener('pointercancel', release, true);
    return () => { window.removeEventListener('pointerup', release, true); window.removeEventListener('pointercancel', release, true); };
  }, []);
  // A resize changes the overview fit; preserve the absolute pixels per world unit.
  const lastFit = useRef(fit);
  useEffect(() => {
    const previous = lastFit.current;
    lastFit.current = fit;
    const now = scene.current?.view();
    if (!started.current || !now || previous === fit) return;
    scene.current?.moveTo(now.x, now.y, now.zoom, false);
    const after = scene.current?.view();
    if (after) onView({ ...after, zoom: now.zoom, width: size?.width ?? after.width, height: size?.height ?? after.height }, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fit]);
  // Compared with the previous value rather than a "first run" flag: development StrictMode runs effects twice
  // on mount, and a flag would then treat the mount itself as a change.
  // Layout effects: the request to move is made in the same commit that shows the new focus or selection.
  const lastArticle = useRef(search.article);
  useLayoutEffect(() => {
    if (lastArticle.current === search.article) return;
    lastArticle.current = search.article;
    const target = search.article && !search.node ? articleCamera(search.article) : undefined;
    if (target) { interacted.current = true; animateTo(target); }
    // Leaving a focused article through the browser's back button returns to the whole map.
    else if (!search.article && !search.node) { interacted.current = true; animateTo(overviewCamera(layout.bounds)); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search.article]);
  const lastNode = useRef(search.node);
  useLayoutEffect(() => {
    if (lastNode.current === search.node) return;
    lastNode.current = search.node;
    setExpanded(false);
    if (!search.node || !nodes.has(search.node) || !size) return;
    const screen = scene.current?.project(position(search.node));
    // On a phone the sheet may reach up to the band `nodeCamera` aims for, so only a point already in that band stays put.
    const comfortable = !!screen && screen.x > 60 && screen.x < size.width - 60 && (size.width <= 680 ? screen.y > 64 && screen.y < 84 : screen.y > 80 && screen.y < size.height * 0.85);
    if (levelRef.current === 'article' || !comfortable) { interacted.current = true; animateTo(nodeCamera(search.node)); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search.node]);
  useEffect(() => { setQuery(search.q ?? ''); }, [search.q]);
  useEffect(() => { setLimit(30); }, [query, search.article]);
  useEffect(() => { setMore(false); }, [link, search.concept]);

  const selected = search.node ? nodes.get(search.node) : undefined;
  const related = useMemo(() => selected ? readRelatedParagraphs(data.retrieval, data.nodes, selected.id) : {state:'legacy' as const}, [data, selected]);
  const exploration = claimLinks(data);
  const summaries = claimSummaries(data);
  const visibleQueryIds = exploration?.queryIds.filter(id=>nodes.has(id)) ?? [];
  const exploratoryMeasured = !!selected && !!exploration?.queryIds.includes(selected.id);
  const selectedRelations = useMemo<Relation[]>(() => selected ? [
    ...(exploration ? (exploration.neighbors[selected.id] ?? []).map(n=>({source:selected.id,target:n.id,kind:'semantic' as const,score:n.score}))
      : (related.state === 'reviewed' || related.state === 'local') ? related.items.map(n=>({source:selected.id,target:n.id,kind:'semantic' as const}))
      : related.state === 'legacy' ? (data.semanticNeighbors[selected.id]??[]).map(n=>({source:selected.id,target:n.id,kind:'semantic' as const,score:n.score})) : []),
    ...(relations.get(selected.id)??[]).filter(e=>e.kind==='explicit'||e.kind==='sequence'),
  ] : [], [selected, relations, data, related, exploration]);
  const neighbors = useMemo(() => new Set(selectedRelations.flatMap(e => [e.source, e.target])), [selectedRelations]);
  const activeLink = link ? layout.articleEdges.find(edge => linkKey(edge) === link) : undefined;
  const matches = useMemo(() => {
    const text = search.q ? normalize(search.q.trim()) : '';
    if (!text && !search.concept) return undefined;
    return new Set(data.nodes.filter(n => (!search.concept || n.tags.includes(search.concept))
      && (!text || normalize(`${n.text} ${claimSearchText(data, n)} ${n.section} ${articles.get(n.slug)?.title ?? ''} ${n.tags.map(t => concepts.get(t)?.label ?? '').join(' ')}`).includes(text))).map(n => n.id));
  }, [data, search.q, search.concept, articles, concepts]);

  const selectNode = (id: string, focusSheet = false) => {
    interacted.current = true;
    setLink(undefined);
    onChange({ ...search, node: id });
    if (focusSheet) { setPanel(undefined); requestAnimationFrame(() => sheetTitle.current?.focus()); }
  };
  const selectConcept = (id: string) => { setLink(undefined); onChange({ ...search, concept: id, node: undefined }); };
  const focusArticle = (slug: string) => {
    setPanel(undefined);
    root.current?.focus({ preventScroll: true });
    interacted.current = true;
    setLink(undefined);
    if (search.article === slug && !search.node) { const target = articleCamera(slug); if (target) animateTo(target); } else onChange({ ...search, article: slug, node: undefined });
  };
  const showOverview = () => { interacted.current = true; setLink(undefined); animateTo(overviewCamera(layout.bounds)); if (search.article || search.node) onChange({ q: search.q, concept: search.concept, ...(search.preview ? {preview:search.preview} : {}) }); };
  const closeSheet = () => { if (link) setLink(undefined); else if (search.node) onChange({ ...search, node: undefined }); else if (search.concept) onChange({ ...search, concept: undefined }); else if(search.article) onChange({...search,article:undefined}); };
  const flyTo = (p: Point, k?: number) => { interacted.current = true; animateTo({ x: p.x, y: p.y, k: k ?? Math.max(current()?.k ?? 1, 2.2) }); };
  const zoomBy = (factor: number) => { interacted.current = true; scene.current?.zoomBy(factor, !reducedMotion()); };
  const goToLevel = (target: Level) => {
    interacted.current = true;
    const now = current();
    if (target === 'article') { animateTo(search.article && now ? { ...now, k: 1 } : overviewCamera(layout.bounds)); return; }
    const hub = !search.node && search.article && layout.articles.has(search.article) ? articleAt(search.article) : undefined;
    const center = hub && levelRef.current === 'article' ? hub : now ?? overviewCamera(layout.bounds);
    animateTo({ x: center.x, y: center.y, k: levelZoom[target] });
  };
  const activate = (hit: Hit) => {
    setNearby([]);
    if (hit.kind === 'article') focusArticle(hit.id);
    else if (hit.kind === 'node') selectNode(hit.id);
    else if (hit.kind === 'concept') selectConcept(hit.id);
    else if (hit.kind === 'go') pointersOut.find(item => item.key === hit.id)?.go();
    else setLink(hit.id);
  };
  /** A finger cannot hit a 5px dot, so a missed tap selects the closest visible thing within a 44px target. */
  const nearest = (point: Point): { hit: Hit; distance: number } | undefined => {
    let best: Hit | undefined;
    let distance = 22;
    const consider = (hit: Hit, world: Point, slack = 0) => {
      const screen = scene.current?.project(world);
      if (!screen) return;
      const d = Math.hypot(screen.x - point.x, screen.y - point.y) - slack;
      if (d < distance) { distance = d; best = hit; }
    };
    for (const slug of layout.articles.keys()) consider({ kind: 'article', id: slug }, articleAt(slug), levelRef.current === 'article' ? 18 : 0);
    if (levelRef.current !== 'article') for (const node of data.nodes) consider({ kind: 'node', id: node.id }, position(node.id));
    if (levelRef.current === 'concept') for (const id of layout.concepts.keys()) consider({ kind: 'concept', id }, conceptAt(id));
    return best ? { hit: best, distance } : undefined;
  };
  const nearbyAt = (point: Point): Hit[] => {
    const items: (Hit & Point)[] = [];
    const add = (hit:Hit, world:Point) => { const p=scene.current?.project(world); if(p && size && p.x>=0 && p.y>=0 && p.x<=size.width && p.y<=size.height) items.push({...hit,...p}); };
    for(const slug of layout.articles.keys()) add({kind:'article',id:slug},articleAt(slug));
    if(levelRef.current!=='article') for(const node of data.nodes) add({kind:'node',id:node.id},position(node.id));
    if(levelRef.current==='concept') for(const id of layout.concepts.keys()) add({kind:'concept',id},conceptAt(id));
    return touchTargets(items,point).map(({kind,id})=>({kind,id}));
  };
  /** Labels never intercept the pointer (so a drag or pinch can start on them); a click on one is resolved here. */
  const labelAt = (x: number, y: number): Hit | undefined => {
    const label = [...(labels.current?.querySelectorAll<HTMLElement>('[data-hit]') ?? [])].find(element => {
      if(getComputedStyle(element).visibility==='hidden')return false;
      const box = element.getBoundingClientRect();
      const pad = Math.max(0, (36 - Math.min(box.width, box.height)) / 2);
      return x >= box.left - pad && x <= box.right + pad && y >= box.top - pad && y <= box.bottom + pad;
    })?.dataset.hit;
    if (!label) return undefined;
    const index = label.indexOf(':');
    return { kind: label.slice(0, index) as Hit['kind'], id: label.slice(index + 1) };
  };
  /** The node drawn under a screen point: exactly the discs the scene draws, so there is no dead zone around them. */
  const nodeUnder = (point: Point): boolean => {
    const zoom = scene.current?.view()?.zoom;
    if (!zoom) return false;
    return drawn.current.some(node => {
      const world = scenePosition(node.id);
      const screen = world && scene.current?.project(world);
      return !!screen && Math.hypot(screen.x - point.x, screen.y - point.y) <= node.radius * zoom + 1;
    });
  };
  const onBackground = (event: MouseEvent) => {
    if(dragged.current)return;
    const rect = root.current?.getBoundingClientRect();
    const touch = (event as PointerEvent).pointerType === 'touch' || (event as PointerEvent).pointerType === 'pen';
    const hit = touch && rect ? nearest({ x: event.clientX - rect.left, y: event.clientY - rect.top })?.hit : undefined;
    if (hit) activate(hit);
    else if (link || search.node) closeSheet();
  };
  const describe = (item: SceneNodeData | SceneEdgeData) => item.kind === 'node' ? clip(nodes.get(item.ref)?.text ?? '', 64)
    : item.kind === 'article' ? articles.get(item.ref)?.title ?? ''
    : item.kind === 'concept' ? m.countInConcept(concepts.get(item.ref)?.label ?? '', (members.get(item.ref) ?? []).length, nodeUnit)
    : item.kind === 'link' ? (() => {
      const edge = layout.articleEdges.find(e => linkKey(e) === item.ref);
      return edge ? `${[edge.semanticCount ? m.linkSemantic(nodeUnit, edge.semanticCount) : '', edge.conceptCount ? m.linkConcept(edge.conceptCount) : ''].filter(Boolean).join(' · ')}${m.linkSuffix}` : '';
    })() : '';
  const hoverLang = (item: SceneNodeData | SceneEdgeData) => item.kind === 'node' ? lang.node(item.ref) : item.kind === 'article' ? lang.article(item.ref) : item.kind === 'concept' ? lang.concept(item.ref) : undefined;
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    const moves: Record<string, [number, number]> = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] };
    if (moves[event.key]) { event.preventDefault(); interacted.current = true; scene.current?.panBy(...moves[event.key]); }
    else if (event.key === '+' || event.key === '=') { event.preventDefault(); zoomBy(1.35); }
    else if (event.key === '-') { event.preventDefault(); zoomBy(1 / 1.35); }
    else if (event.key === '0' || event.key === 'Home') { event.preventDefault(); showOverview(); }
    else if (event.key === '/') { event.preventDefault(); setPanel('find'); }
    else if (event.key === 'Escape') {
      event.preventDefault();
      if (nearby.length) closeNearby();
      else if (panel) setPanel(undefined);
      else if (link || search.node || search.concept) closeSheet();
      else showOverview();
    }
  };

  // Screen-space decisions (labels, off-screen pointers) are made once the camera rests.
  const camera: Camera | undefined = view ? { x: view.x, y: view.y, k: view.zoom / fit } : undefined;
  const screenOf = (p: Point) => view && camera ? toScreen(camera, fit, view, p) : undefined;

  const tagLabels = useMemo(() => {
    const kept: GraphNode[] = [];
    if (!view || level !== 'paragraph') return kept;
    const placed: Point[] = [];
    const ordered = [...data.nodes].sort((a, b) => Number(b.id === search.node) - Number(a.id === search.node)
      || Number(neighbors.has(b.id)) - Number(neighbors.has(a.id)) || (relations.get(b.id)?.length ?? 0) - (relations.get(a.id)?.length ?? 0) || a.id.localeCompare(b.id));
    for (const node of ordered) {
      const s = screenOf(position(node.id));
      if (!s || s.x < 0 || s.x > view.width || s.y < 0 || s.y > view.height) continue;
      if (placed.some(p => Math.abs(p.x - s.x) < 108 && Math.abs(p.y - s.y) < 20)) continue;
      placed.push(s);
      kept.push(node);
    }
    return kept;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, level, data, position, search.node, neighbors, relations]);
  const pointersOut = useMemo(() => {
    const result: { key: string; label: string; title: string; lang?: 'ja'; x: number; y: number; go: () => void }[] = [];
    if (!view || moving) return result;
    const edge = (p: Point) => {
      const s = screenOf(p);
      if (!s || (s.x >= 0 && s.x <= view.width && s.y >= 0 && s.y <= view.height)) return undefined;
      // Stay clear of the corner controls and the legend.
      return { x: Math.max(96, Math.min(view.width - 96, s.x)), y: Math.max(88, Math.min(view.height - (view.width > 680 ? 132 : 88), s.y)) };
    };
    if (level !== 'article') for (const article of data.articles) {
      const at = edge(articleAt(article.slug));
      if (at) result.push({ key: `a:${article.slug}`, label: `→ ${titleClip(article.slug, shortOf(article.slug, article.title)[0], 11)}`, title: article.title, lang: lang.article(article.slug), ...at, go: () => focusArticle(article.slug) });
    }
    if (level === 'concept' && search.concept && layout.concepts.has(search.concept)) {
      const p = conceptAt(search.concept);
      const at = edge(p);
      if (at) result.push({ key: `c:${search.concept}`, label: `→ ${concepts.get(search.concept)?.label ?? ''}`, title: m.toConceptPosition, lang: lang.concept(search.concept), ...at, go: () => flyTo(p, CONCEPT_ZOOM + 0.4) });
    }
    // Keep pointers from stacking on one edge.
    return result.filter((item, index) => result.slice(0, index).every(other => Math.abs(other.x - item.x) > 150 || Math.abs(other.y - item.y) > 40));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, moving, level, data, layout, search.concept, search.article, search.node]);

  // What Reagraph draws. The node and edge sets themselves change with the level, not only their size.
  const hubPixels = (count: number) => level === 'article' ? 7 + Math.sqrt(count) * .25 : 4;
  const unit = 1 / (fit * levelZoom[level]);

  const sceneNodes = useMemo<SceneNodes>(() => {
    const result: SceneNodes = [];
    for (const article of data.articles) {
      const info = articles.get(article.slug)!;
      const quiet = matches && !data.nodes.some(n => n.slug === article.slug && matches.has(n.id));
      result.push({ id: `a:${article.slug}`,
        data: { kind: 'article', ref: article.slug, radius: hubPixels(info.count) * unit, fill: PAPER, stroke: info.color, opacity: quiet ? 0.4 : 1, ring: search.article === article.slug && level === 'article' ? info.color : undefined } satisfies SceneNodeData });
    }
    if (level === 'article') return result;
    for (const node of data.nodes) {
      const tone = articles.get(node.slug)?.color ?? GREY;
      const isSelected = node.id === selected?.id;
      const near = neighbors.has(node.id);
      const opacity = isSelected || near ? 1 : matches ? (matches.has(node.id) ? 1 : 0.14) : selected ? 0.4 : search.article && node.slug !== search.article ? 0.4 : 0.95;
      const paint = node.stance === 'author' ? { fill: PAPER, stroke: tone } : node.stance === 'critic' ? { fill: tone, stroke: AMBER }
        : node.stance === 'mixed' ? { fill: PAPER, stroke: AMBER } : { fill: tone, stroke: tone };
      result.push({ id: node.id, data: { kind: 'node', ref: node.id, radius: (isSelected ? 6.5 : near ? 5.5 : 4.5) * unit, ...paint, opacity, ring: isSelected ? INK : undefined } satisfies SceneNodeData });
    }
    if (level === 'concept') for (const id of layout.concepts.keys()) {
      const active = id === search.concept || !!selected?.tags.includes(id);
      result.push({ id: `c:${id}`, data: { kind: 'concept', ref: id, radius: 7 * unit, fill: active ? AMBER : PAPER, stroke: AMBER, opacity: 1, diamond: true } satisfies SceneNodeData });
    }
    return result;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, articles, layout, level, unit, matches, selected, neighbors, search.article, search.concept]);
  // World radius of everything currently drawn (the selection ring included), for press hit testing.
  const drawn = useRef<{ id: string; radius: number }[]>([]);
  drawn.current = sceneNodes.map(node => { const item = node.data as SceneNodeData; return { id: node.id, radius: item.radius * (item.ring ? 1.75 : 1) }; });
  const sceneEdges = useMemo<SceneEdges>(() => {
    if(level==='article') return search.article ? (data.articleNeighbors[`article:${search.article}`]??[]).map(n=>({id:`a-near:${n.id}`,source:`a:${search.article}`,target:`a:${n.id.slice(8)}`,size:unit,fill:CYAN,data:{kind:'relation',ref:''} satisfies SceneEdgeData})) : [];
    return selectedRelations.map(e=>({id:selectedEdgeId(e),source:e.source,target:e.target,size:1.5*unit,fill:e.kind==='semantic'?CYAN:GREY,data:{kind:'relation',ref:''} satisfies SceneEdgeData}));
  },[level,data,search.article,selectedRelations,unit]);
  const rings:SceneRing[]=[];


  const row = (node: GraphNode, focusSheet = true, extra?: string, reason?: string) => <li key={`${extra ?? ''}${node.id}`} {...stylex.props(graph.row)}>
    <button type="button" aria-pressed={selected?.id === node.id} {...stylex.props(graph.rowButton, selected?.id === node.id && graph.rowCurrent)} onClick={() => selectNode(node.id, focusSheet)}>
      <span {...stylex.props(graph.rowMeta)}>{title(node.slug, titleClip(node.slug, shortOf(node.slug, articles.get(node.slug)?.title ?? '').join(''), 22))} · {sectionOf(node, true)}{extra ? ` · ${extra}` : ''}</span>
      <span lang={lang.node(node.id)} {...stylex.props(graph.rowText)}>{clip(node.text, 84)}</span>
      {reason && <span lang={lang.fixed} {...stylex.props(graph.note)}>{reason}</span>}
    </button>
  </li>;
  const indexSummary = (index:{subject:string;claim:string;question:string;speaker:string;qualifications:string}) => <dl {...stylex.props(graph.note)}>
    <dt>{m.idxSubject}</dt><dd lang={lang.fixed}>{index.subject}</dd><dt>{m.idxClaim}</dt><dd lang={lang.fixed}>{index.claim}</dd><dt>{m.idxQuestion}</dt><dd lang={lang.fixed}>{index.question}</dd>
    <dt>{m.idxSpeaker}</dt><dd lang={lang.fixed}>{index.speaker}</dd>{index.qualifications && <><dt>{m.idxQualifications}</dt><dd lang={lang.fixed}>{index.qualifications}</dd></>}
  </dl>;
  const relationGroup = (kind: Relation['kind']) => {
    const items = selectedRelations.filter(e => e.kind === kind).sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
      .map(e => ({ edge: e, node: nodes.get(e.source === selected?.id ? e.target : e.source) })).filter((item): item is { edge: Relation; node: GraphNode } => !!item.node);
    const reviewed = kind === 'semantic' && related.state === 'reviewed';
    const local = kind === 'semantic' && related.state === 'local';
    if (!items.length && !reviewed && !local && !((data.preview || data.claims) && kind === 'semantic')) return null;
    const relationLabels = { semantic: m.relSemantic(nodeUnit), concept: m.relConcept(nodeUnit), sequence: m.relSequence, explicit: m.relExplicit };
    const label = exploration && kind === 'semantic' ? m.groupExploratory : local ? m.groupLocal : reviewed ? m.groupReviewed : relationLabels[kind];
    return <section key={kind} aria-label={label}>
      <h3 {...stylex.props(graph.groupHeading)}>{label} · {exploration && kind==='semantic' && !exploratoryMeasured ? m.uncounted : items.length}</h3>
      {data.preview && !exploration && kind === 'semantic' && !items.length && <p {...stylex.props(graph.note)}>{m.noPreviewCandidates}</p>}
      {exploration && kind === 'semantic' && <p {...stylex.props(graph.note)}>{exploratoryMeasured ? m.exploratoryNote(!items.length) : m.exploratoryUnmeasured}</p>}
      {reviewed && !items.length && <p {...stylex.props(graph.note)}>{m.reviewedEmpty}</p>}
      {local && <p {...stylex.props(graph.note)}>{m.localNote(!items.length)}</p>}
      {kind === 'semantic' && !reviewed && !local && !exploration && <p {...stylex.props(graph.note)}>{m.vectorNote}</p>}
      {kind === 'concept' && <p {...stylex.props(graph.note)}>{m.conceptNote(nodeUnit)}</p>}
      <ul {...stylex.props(graph.rows)}>{items.map(({ edge, node }) => {
        const indexed = local && related.state === 'local' ? related.items.find(item=>item.id===node.id)?.index : undefined;
        if(indexed)return <li key={node.id} {...stylex.props(graph.row)}>
          <button type="button" {...stylex.props(graph.rowButton)} onClick={()=>selectNode(node.id,false)}>
            <span {...stylex.props(graph.rowMeta)}>{title(node.slug)} · {sectionOf(node)}</span>
            <span lang={lang.node(node.id)} {...stylex.props(graph.rowText)}>{clip(node.text,84)}</span>
          </button>
          <details><summary {...stylex.props(graph.textButton)}>{m.readSourceAndIndex}</summary>
            <blockquote lang={lang.node(node.id)} {...stylex.props(graph.quote)}>{node.text}</blockquote>
            {indexSummary(indexed)}
            <Link to="/knowdes/$slug" params={{slug:node.slug}} hash={originalAnchor(data, node)} {...stylex.props(graph.readLink)}>{m.readThisParagraph} {m.arrow}</Link>
          </details>
        </li>;
        if(exploration && kind==='semantic')return <li key={node.id} {...stylex.props(graph.row)}>
          <button type="button" {...stylex.props(graph.rowButton)} onClick={()=>selectNode(node.id)}>
            <span {...stylex.props(graph.rowMeta)}>{title(node.slug)} · {m.bgeScore(edge.score?.toFixed(2) ?? '')}</span>
            <span lang={lang.node(node.id)} {...stylex.props(graph.rowText)}>{clip(node.text,84)}</span>
          </button>
          <details><summary {...stylex.props(graph.textButton)}>{m.readClaimAndConditions}</summary>
            <blockquote lang={lang.node(node.id)} {...stylex.props(graph.quote)}>{node.text}</blockquote>
            <p lang={lang.fixed} {...stylex.props(graph.note)}>{m.speaker(summaries![node.id].speaker)}</p>
            {summaries![node.id].conditions.map((c,i)=><p key={i} lang={lang.fixed} {...stylex.props(graph.note)}>{c}</p>)}
            <Link to="/knowdes/$slug" params={{slug:node.slug}} hash={originalAnchor(data,node)} {...stylex.props(graph.readLink)}>{m.readCandidateSource}</Link>
          </details>
        </li>;
        return row(node,false,edge.score!==undefined?m.scoreExtra(exploration ? m.bgeScoreLabel : m.similarityLabel, edge.score.toFixed(2)):undefined,reviewed && related.state==='reviewed'?related.items.find(item=>item.id===node.id)?.reason:undefined);
      })}</ul>
    </section>;
  };
  const evidence = (kind: 'semantic' | 'concept', relation: ArticleRelation) => {
    const all = relation.examples.filter(e => e.kind === kind).sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || a.source.localeCompare(b.source));
    if (!all.length) return null;
    const shared = new Map<string, number>();
    for (const e of all) for (const tag of nodes.get(e.source)?.tags ?? []) if (nodes.get(e.target)?.tags.includes(tag)) shared.set(tag, (shared.get(tag) ?? 0) + 1);
    const top = [...shared.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const pairsLabel = kind === 'semantic' ? m.pairsSemantic(nodeUnit) : m.pairsConcept(nodeUnit);
    return <section aria-label={pairsLabel}>
      <h3 {...stylex.props(graph.groupHeading)}>{m.pairsHeading(pairsLabel, all.length)}</h3>
      <p {...stylex.props(graph.note)}>{kind === 'semantic'
        ? exploration ? m.pairsExploratoryNote(exploration.queryIds.length) : m.pairsSemanticNote(nodeUnit, data.similarity.threshold)
        : m.pairsConceptNote(nodeUnit)}</p>
      <ul {...stylex.props(graph.chips)} aria-label={m.topConcepts}>{top.map(([tag, count]) => <li key={tag}><button type="button" {...stylex.props(graph.chip)} onClick={() => selectConcept(tag)}>{concepts.has(tag) ? conceptLabel(tag) : tag} {count}</button></li>)}</ul>
      <ul {...stylex.props(graph.rows)}>{all.slice(0, more ? 40 : 3).flatMap((e, index) => [e.source, e.target].map(id => nodes.get(id)).filter((n): n is GraphNode => !!n)
        .map((n, side) => row(n, false, `${m.pairNumber(index + 1)}${side === 0 && e.score ? ` · ${exploration ? m.bgeScoreLabel : m.similarityLabel} ${e.score.toFixed(2)}` : ''}`)))}</ul>
      {all.length > 3 && !more && <button type="button" {...stylex.props(graph.textButton)} onClick={() => setMore(true)}>{m.morePairs(Math.min(all.length, 40) - 3)}</button>}
    </section>;
  };

  let sheet: { title: string; body: ReactNode } | undefined;
  if (activeLink) {
    const a = articles.get(activeLink.source), b = articles.get(activeLink.target);
    sheet = { title: m.sheetArticleLink, body: <>
      <p {...stylex.props(graph.meta)}><span {...stylex.props(graph.metaStrong)}>{a && title(a.slug)}</span><br />{m.sheetArticlePairAnd}<br /><span {...stylex.props(graph.metaStrong)}>{b && title(b.slug)}</span></p>
      <p {...stylex.props(graph.note)}>{m.sheetArticleLinkNote(nodeUnit)}</p>
      {evidence('semantic', activeLink)}
      {evidence('concept', activeLink)}
    </> };
  } else if (selected && data.claims) {
    sheet = {title:m.sheetClaim,body:<ClaimDetails key={selected.id} data={data} id={selected.id} lang={lang} onSelect={id=>selectNode(id)} onSelectConcept={selectConcept} />};
  } else if (selected) {
    sheet = { title: hasClaims(data) ? m.sheetClaim : m.sheetParagraph, body: <>
      <p {...stylex.props(graph.meta)}><span {...stylex.props(graph.metaStrong)}>{title(selected.slug)}</span><br />{sectionOf(selected)}</p>
      <blockquote lang={lang.node(selected.id)} {...stylex.props(graph.quote, !expanded && graph.clamp)}>{selected.text}</blockquote>
      {selected.text.length > 150 && <button type="button" {...stylex.props(graph.textButton)} aria-expanded={expanded} onClick={() => setExpanded(v => !v)}>{expanded ? m.collapse : m.showAll}</button>}
      {(selected.context || selected.stance) && <p {...stylex.props(graph.note)}>{selected.stance ? m.stanceSentence(stanceLabels[selected.stance]) : ''}<LangText lang={lang.node(selected.id)}>{selected.context ?? ''}</LangText>{selected.kind === 'quote' ? m.quoteParagraph : ''}</p>}
      {summaries?.[selected.id] && <section aria-label={m.evidenceLabel}>
        <p lang={lang.fixed} {...stylex.props(graph.note)}>{m.speaker(summaries![selected.id].speaker)}</p>
        {summaries![selected.id].conditions.map((c, i) => <p key={i} lang={lang.fixed} {...stylex.props(graph.note)}>{c}</p>)}
        <details><summary {...stylex.props(graph.textButton)}>{m.readEvidence(summaries![selected.id].evidence.length)}</summary>
          {summaries![selected.id].evidence.map((e, i) => <div key={`${e.anchor}:${i}`}><blockquote lang={lang.fixed} {...stylex.props(graph.quote, e.kind === 'block' && graph.sourceBlock)}>{e.text}</blockquote>
            <Link to="/knowdes/$slug" params={{slug:selected.slug}} hash={e.anchor} {...stylex.props(graph.readLink)}>{e.kind === 'block' ? m.toBlock : m.toPlace}</Link></div>)}
        </details>
      </section>}
      {!!summaries?.[selected.id]?.relatedPoints?.length && <details><summary {...stylex.props(graph.textButton)}>{m.relatedPoints}</summary>
        {summaries![selected.id].relatedPoints!.map((p,i)=><section key={i}>
          <p lang={lang.fixed} {...stylex.props(graph.meta)}>{p.text}</p><p lang={lang.fixed} {...stylex.props(graph.note)}>{m.speaker(p.speaker)}</p>
          {p.conditions.map((c,j)=><p key={j} lang={lang.fixed} {...stylex.props(graph.note)}>{c}</p>)}
          {p.evidence.map((e,j)=><div key={j}><blockquote lang={lang.fixed} {...stylex.props(graph.quote, e.kind === 'block' && graph.sourceBlock)}>{e.text}</blockquote>
            <Link to="/knowdes/$slug" params={{slug:selected.slug}} hash={e.anchor} {...stylex.props(graph.readLink)}>{m.toRelatedSource}</Link></div>)}
        </section>)}
      </details>}
      <ul {...stylex.props(graph.chips)} aria-label={m.conceptsOfUnit(nodeOne)}>{selected.tags.map(tag => <li key={tag}><button type="button" {...stylex.props(graph.chip)} onClick={() => selectConcept(tag)}>{concepts.has(tag) ? conceptLabel(tag) : tag}</button></li>)}</ul>
      <Link to="/knowdes/$slug" params={{ slug: selected.slug }} hash={originalAnchor(data, selected)} {...stylex.props(graph.readLink)}>{m.readOriginal} <span aria-hidden="true">{m.arrow}</span></Link>
      {related.state === 'local' && <details><summary {...stylex.props(graph.textButton)}>{m.indexOfSelected}</summary>{indexSummary(related.index)}</details>}
      {(['semantic', 'concept', 'explicit', 'sequence'] as const).map(relationGroup)}
      {(related.state === 'reviewed' || related.state === 'local' || exploration) && <details><summary {...stylex.props(graph.textButton)}>{m.rawNeighbors}</summary>
        <p {...stylex.props(graph.note)}>{m.rawNeighborsNote}</p>
        <ul {...stylex.props(graph.rows)}>{(data.semanticNeighbors[selected.id]??[]).map(item=>{const node=nodes.get(item.id);return node?row(node,false,m.cosine(item.score.toFixed(2))):null;})}</ul>
      </details>}
    </> };
  } else if (search.node) {
    sheet = { title: m.sheetUnit(nodeOne), body: hiddenSelected ? <><p {...stylex.props(graph.meta)}>{m.hiddenClaim}</p>
      <Link to="/knowdes/$slug" params={{slug:hiddenSelected.slug}} hash={originalAnchor(sourceData,hiddenSelected)} {...stylex.props(graph.readLink)}>{m.readOriginalPlace}</Link></> : legacySelected ? <><p {...stylex.props(graph.meta)}>{m.legacyLink}</p><Link to="/knowdes/$slug" params={{slug:legacySelected.slug}} hash={legacySelected.anchor} {...stylex.props(graph.readLink)}>{m.readOriginalArticle}</Link></> : <p {...stylex.props(graph.meta)}>{m.removedUnit(nodeOne)}</p> };
  } else if (search.concept && concepts.has(search.concept)) {
    const concept = concepts.get(search.concept)!;
    const list = members.get(concept.id) ?? [];
    const at = layout.concepts.has(concept.id) ? conceptAt(concept.id) : undefined;
    sheet = { title: m.sheetConcept, body: <>
      <p {...stylex.props(graph.meta)}><span lang={lang.concept(concept.id)} {...stylex.props(graph.metaStrong)}>{concept.label}</span>{concept.description ? <><br /><LangText lang={lang.concept(concept.id)}>{concept.description}</LangText></> : null}</p>
      <p {...stylex.props(graph.note)}>{m.conceptTagNote(list.length, nodeUnit, data.articles.filter(article => list.some(n => n.slug === article.slug)).length)}</p>
      {at && <button type="button" {...stylex.props(graph.textButton)} onClick={() => flyTo(at, CONCEPT_ZOOM + 0.4)}>{m.toConceptInGraph}</button>}
      <ul {...stylex.props(graph.rows)}>{[...list].sort((x, y) => (articles.get(x.slug)?.index ?? 0) - (articles.get(y.slug)?.index ?? 0) || x.order - y.order).slice(0, more ? 200 : 8).map(n => row(n, false))}</ul>
      {list.length > 8 && !more && <button type="button" {...stylex.props(graph.textButton)} onClick={() => setMore(true)}>{m.showEvery(list.length)}</button>}
    </> };
  }

  if(!sheet && search.article && articles.has(search.article)) {
    const a=articles.get(search.article)!;
    sheet={title:m.sheetArticle,body:<><p {...stylex.props(graph.meta)}>{title(a.slug)}</p><Link to="/knowdes/$slug" params={{slug:a.slug}} {...stylex.props(graph.readLink)}>{m.readArticle}</Link>
      <h3 {...stylex.props(graph.groupHeading)}>{m.similarArticles}</h3><ul {...stylex.props(graph.rows)}>{(data.articleNeighbors[`article:${a.slug}`]??[]).map(n=>{const other=articles.get(n.id.slice(8));return other?<li key={n.id}><button type="button" {...stylex.props(graph.rowButton)} onClick={()=>focusArticle(other.slug)}>{title(other.slug)} · {n.score.toFixed(2)}</button></li>:null;})}</ul>
      <h3 {...stylex.props(graph.groupHeading)}>{m.unitsOfArticle(nodeUnit)}</h3><ul {...stylex.props(graph.rows)}>{data.nodes.filter(n=>n.slug===a.slug).map(n=>row(n,false))}</ul></>};
  }

  if (!sheet && search.article && sourceData.articles.some(a=>a.slug===search.article) && !articles.has(search.article)) {
    sheet={title:m.sheetArticle,body:<><p {...stylex.props(graph.meta)}>{m.noClaimsForArticle}</p><Link to="/knowdes/$slug" params={{slug:search.article}} {...stylex.props(graph.readLink)}>{m.readArticle}</Link></>};
  }

  const found = useMemo(() => {
    const text = normalize(query.trim());
    const list = (text ? data.nodes.filter(n => normalize(`${n.text} ${claimSearchText(data, n)} ${n.section} ${articles.get(n.slug)?.title ?? ''} ${n.tags.map(t => concepts.get(t)?.label ?? '').join(' ')}`).includes(text))
      : search.article ? data.nodes.filter(n => n.slug === search.article) : [])
      .sort((a, b) => (articles.get(a.slug)?.index ?? 0) - (articles.get(b.slug)?.index ?? 0) || a.order - b.order);
    return { text, list, concepts: text ? data.concepts.filter(c => normalize(`${c.label} ${c.description ?? ''}`).includes(text)).slice(0, 6) : [] };
  }, [query, data, search.article, articles, concepts]);
  const commitQuery = (value: string) => { if (!composing.current && (value.trim() || undefined) !== search.q) onChange({ ...search, q: value.trim() || undefined }); };

  return <div ref={root} lang={locale} role="group" aria-label={m.canvasLabel(nodeUnit)} tabIndex={0}
    data-testid="graph-canvas" data-level={level} data-zoom={view ? (view.zoom / fit).toFixed(2) : undefined} data-moving={moving || undefined}
    data-nodes={sceneNodes.length} data-edges={sceneEdges.length} data-visible-claims={exploration ? data.nodes.length : undefined} data-hidden-claims={exploration ? visibility.hidden.size : undefined}
    onKeyDown={onKeyDown} onPointerDownCapture={event => {
      interacted.current = true;
      setHover(undefined);
      pressed.current = { x: event.clientX, y: event.clientY };
      pointerType.current = event.pointerType;
      dragged.current = false;
      // Nodes stay at their semantic coordinates; every canvas drag pans the camera.
      if (event.target instanceof HTMLCanvasElement) {
        setNearby([]);
        scene.current?.setPan(true);
      }
    }} onWheelCapture={event => { interacted.current = true; if(event.target instanceof HTMLCanvasElement)setNearby([]); }}
    onTouchStartCapture={event => { if (event.touches.length > 1) dragged.current = true; }}
    onPointerCancelCapture={() => { dragged.current = true; }}
    onContextMenuCapture={event => { if (event.target instanceof HTMLCanvasElement) { event.preventDefault(); dragged.current = true; } }}
    onPointerUpCapture={event => {
      if (Math.hypot(event.clientX - pressed.current.x, event.clientY - pressed.current.y) > 6) dragged.current = true;
    }}
    onClickCapture={event => {
      if (dragged.current && event.detail !== 0) { event.stopPropagation(); return; }
      // A label wins over whatever line happens to run underneath it, but never after a drag.
      if (!(event.target instanceof HTMLCanvasElement) || Math.hypot(event.clientX - pressed.current.x, event.clientY - pressed.current.y) > 6) return;
      // Labels sit on top of the dots (an article's name lies across its own paragraphs), so a dot that is
      // clearly meant always wins over the label covering it.
      const rect = event.currentTarget.getBoundingClientRect();
      const point = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      const label = labelAt(event.clientX, event.clientY);
      let hit: Hit | undefined;
      if (pointerType.current === 'touch' || pointerType.current === 'pen') {
        // With a finger the closest thing within a 44px target is chosen here. Left to the WebGL hit test, a tap
        // beside a dot lands on whichever thin line passes under it and selects nothing.
        const choices = nearbyAt(point);
        if(choices.length>1) { event.stopPropagation(); setPanel(undefined); setNearby(choices); return; }
        const near = nearest(point);
        hit = near && (near.distance <= 14 || !label) ? near.hit : label;
      } else if (!nodeUnder(point)) hit = label;
      if (hit) { event.stopPropagation(); activate(hit); }
    }}
    onPointerMoveCapture={event => {
      const rect = event.currentTarget.getBoundingClientRect();
      pointer.current = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      if (event.buttons !== 0 && Math.hypot(event.clientX - pressed.current.x, event.clientY - pressed.current.y) > 6) dragged.current = true;
    }}
    {...stylex.props(graph.root, embedded && graph.embeddedRoot)}>
    {size && <div {...stylex.props(graph.scene)}>
      <SceneBoundary fallback={<p role="alert" {...stylex.props(graph.status)}>{m.sceneFailed(nodeUnit)}</p>}><Scene ref={scene} nodes={sceneNodes} edges={sceneEdges} positions={scenePosition} rings={rings} background={PAPER} accent={CYAN}
        minZoom={fit * MIN_ZOOM} maxZoom={fit * MAX_ZOOM} labels={labels}
        onReady={() => setReady(true)} onView={onView}
        // Letting go of a dragged node is not a choice of that node.
        onNode={item => { if (!dragged.current) activate({ kind: item.kind, id: item.ref }); }}
        onEdge={item => { if (item.kind === 'link' && !dragged.current) setLink(item.ref); }}
        onBackground={onBackground}
        onHover={item => { const text = item ? describe(item) : ''; setHover(text ? { text, lang: item ? hoverLang(item) : undefined, ...pointer.current } : undefined); }}
        onDragged={onDragged} /></SceneBoundary>
    </div>}

    <div ref={labels} data-testid="graph-labels" {...stylex.props(graph.labels)}>
      {data.articles.map(article => {
        const info = articles.get(article.slug)!;
        const p = articleAt(article.slug);
        const radius = hubPixels(info.count);
        return <div key={article.slug} data-wx={p.x} data-wy={p.y} {...stylex.props(graph.anchor)}>

          <button type="button" data-kind="article" data-hit={`article:${article.slug}`} title={article.title} lang={lang.article(article.slug)} aria-label={m.hubLabel(article.title, info.count, nodeUnit)} aria-pressed={search.article === article.slug}
            data-clamp="" data-priority={search.article===article.slug?'1':'0'} style={{ top: radius + 4 }} {...stylex.props(graph.hubLabel)} onClick={() => focusArticle(article.slug)}>
            {shortOf(article.slug, article.title).map(text => <span key={text} {...stylex.props(graph.hubLine)}>{text}</span>)}
          </button>
        </div>;
      })}
      {level === 'concept' && [...layout.concepts.keys()].map(id => { const p = conceptAt(id); return <div key={id} data-wx={p.x} data-wy={p.y} {...stylex.props(graph.anchor)}>
        <button type="button" data-kind="concept" data-hit={`concept:${id}`} aria-pressed={search.concept === id} {...stylex.props(graph.conceptLabel, (id === search.concept || !!selected?.tags.includes(id)) && graph.conceptLabelActive)} lang={lang.concept(id)} onClick={() => selectConcept(id)}>{concepts.get(id)?.label}</button>
      </div>; })}
      {pointersOut.map(item => <button key={item.key} type="button" title={item.title} lang={item.lang} data-testid="graph-offscreen" data-priority="2" data-hit={`go:${item.key}`} style={{ left: item.x, top: item.y }} {...stylex.props(graph.glass, graph.edgeChip)} onClick={event=>{if(event.detail===0||!dragged.current)item.go();}}>{item.label}</button>)}
      {tagLabels.map(node => { const p = position(node.id); return <div key={node.id} data-wx={p.x} data-wy={p.y} {...stylex.props(graph.anchor)}>
        {node.id===search.node && <svg aria-hidden="true" {...stylex.props(graph.labelLeader)}><line data-label-leader="" x1="0" y1="0" x2="0" y2="12" /></svg>}
        <span data-kind="paragraph-tag" data-priority={node.id===search.node?'3':'0'} data-node={node.id} data-clamp={node.id===search.node?'':undefined} lang={node.id===search.node ? (translated.nodes.has(node.id) ? lang.node(node.id) : claimSummaries(data)?.[node.id]?.label ? lang.fixed : lang.node(node.id)) : node.tags[0] ? lang.concept(node.tags[0]) : undefined} {...stylex.props(graph.tagLabel, node.id===search.node && graph.selectedTag)}>{node.id===search.node ? clip(claimLabel(data, node, translated.nodes.has(node.id)), 20) : concepts.get(node.tags[0])?.label}{node.id!==search.node && node.tags.length > 1 ? ` +${node.tags.length - 1}` : ''}</span>
      </div>; })}
    </div>

    {hover && <div role="presentation" style={{ left: Math.min(hover.x + 14, (size?.width ?? 600) - 290), top: hover.y + 16 }} {...stylex.props(graph.glass, graph.tooltip)}>{hover.lang ? <span lang={hover.lang}>{hover.text}</span> : hover.text}</div>}

    {refreshFailed && <div role="status" {...stylex.props(graph.refreshNotice)}>
      {m.refreshFailed} <button type="button" onClick={retry} {...stylex.props(graph.button)}>{m.retryRefresh}</button>
    </div>}
    {!embedded && process.env.GRAPH_CLAIM_PREVIEW === '1' && <div {...stylex.props(graph.glass, graph.previewControl)}>
        <label>{m.previewData} <select aria-label={m.previewData} value={search.preview ?? ''} onChange={e => onChange({preview: claimPreviewMode(e.target.value, true)})}>
          <option value="">{m.previewPublic}</option><option value="paragraphs">{m.previewParagraphs}</option><option value="claims">{m.previewClaims}</option><option value="exploratory">{m.previewExploratory}</option><option value="rollout">{m.previewRollout}</option>
        </select></label>
        {data.preview && <p {...stylex.props(graph.note)}>{m.previewPreviewLine(data.nodes.length, exploration ? m.previewTotalClaims(sourceData.nodes.length) : '', data.preview.baselineCount, exploration ? m.previewDetailExploratory(exploration.queryIds.length) : m.previewDetailPlain)}</p>}
        {data.claims && <p {...stylex.props(graph.note)}>{m.previewClaimsLine(data.articles.length, data.nodes.length, sourceData.nodes.length, visibility.hidden.size, data.claims.baselineCount)}</p>}
        {exploration && <label>{m.previewStart} <select {...stylex.props(graph.previewSelect)} aria-label={m.previewStart} value={exploratoryMeasured ? selected!.id : ''} onChange={e=>{if(e.target.value)selectNode(e.target.value);}}>
          <option value="">{m.previewPick(visibleQueryIds.length)}</option>{visibleQueryIds.map(id=><option key={id} value={id}>{clip(nodes.get(id)!.text,28)}</option>)}
        </select></label>}
        {exploration && <p {...stylex.props(graph.note)}>{m.previewNotQuality(sourceData.nodes.length)}</p>}
      </div>}
    {!embedded && <div data-label-obstacle="" {...stylex.props(graph.corner, graph.topLeft)}>
      <Link to="/knowdes" search={{ ...(search.tag ? { tag: search.tag } : {}), ...(search.category ? { category: search.category } : {}) }} {...stylex.props(graph.glass, graph.control)}><span aria-hidden="true">←</span> {m.list}</Link>
      <span {...stylex.props(graph.glass, graph.title)}>graph view</span>
    </div>}
    <div data-label-obstacle="" {...stylex.props(graph.corner, graph.topRight)}>
      <button type="button" aria-expanded={panel === 'find'} {...stylex.props(graph.glass, graph.control, panel === 'find' && graph.controlActive)} onClick={() => setPanel(p => p === 'find' ? undefined : 'find')}>{m.find}</button>
      <button type="button" aria-expanded={panel === 'help'} aria-label={m.helpButton} {...stylex.props(graph.glass, graph.control, panel === 'help' && graph.controlActive)} onClick={() => setPanel(p => p === 'help' ? undefined : 'help')}>?</button>
    </div>
    <div data-label-obstacle="" {...stylex.props(graph.corner, graph.bottomLeft)}>
      <button type="button" aria-label={m.zoomOut} {...stylex.props(graph.glass, graph.control)} onClick={() => zoomBy(1 / 1.5)}>−</button>
      <button type="button" aria-label={m.zoomIn} {...stylex.props(graph.glass, graph.control)} onClick={() => zoomBy(1.5)}>＋</button>
      <button type="button" {...stylex.props(graph.glass, graph.control)} onClick={showOverview}>{m.overview}</button>
      <div role="group" aria-label={m.levels} {...stylex.props(graph.glass, graph.levels)}>
        {(['article', 'paragraph'] as const).map(item => <button key={item} type="button" aria-pressed={level === item} {...stylex.props(graph.levelButton, level === item && graph.levelCurrent)} onClick={() => goToLevel(item)}>{displayLevelLabels[item]}</button>)}
      </div>
    </div>
    {!sheet && <p data-label-obstacle="" {...stylex.props(graph.corner,graph.glass,graph.legend,graph.bottomRight)}>{m.legend}</p>}
    <p role="status" {...stylex.props(graph.srOnly)}>{m.showing(displayLevelLabels[level])}</p>

    {panel === 'find' && <section role="dialog" aria-label={m.findDialog(nodeUnit)} data-testid="graph-find" data-label-obstacle="" {...stylex.props(graph.glass, graph.panel)}>
      <div {...stylex.props(graph.panelHead)}><h2 {...stylex.props(graph.panelTitle)}>{m.find}</h2><button type="button" aria-label={m.close} {...stylex.props(graph.close)} onClick={() => setPanel(undefined)}>×</button></div>
      <div {...stylex.props(graph.panelBody)}>
        <label><span {...stylex.props(graph.srOnly)}>{m.searchLabel(nodeUnit)}</span>
          <input type="search" autoFocus placeholder={m.searchPlaceholder} value={query} {...stylex.props(graph.input)}
            onChange={event => { setQuery(event.target.value); if (!composing.current) commitQuery(event.target.value); }}
            onCompositionStart={() => { composing.current = true; }}
            onCompositionEnd={event => { composing.current = false; commitQuery(event.currentTarget.value); }}
            onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); setPanel(undefined); root.current?.focus(); } }} /></label>
        <h3 {...stylex.props(graph.groupHeading)}>{m.articles}</h3>
        <ul {...stylex.props(graph.chips)} aria-label={m.focusArticles}>
          {data.articles.map(article => <li key={article.slug}><button type="button" title={article.title} lang={lang.article(article.slug)} aria-pressed={search.article === article.slug} {...stylex.props(graph.chip, search.article === article.slug && graph.rowCurrent)} onClick={() => focusArticle(article.slug)}>{titleClip(article.slug, shortOf(article.slug, article.title).join(''), 16)}</button></li>)}
          {search.article && <li><button type="button" {...stylex.props(graph.chip)} onClick={showOverview}>{m.backToOverview}</button></li>}
        </ul>
        {found.concepts.length > 0 && <><h3 {...stylex.props(graph.groupHeading)}>{m.concepts}</h3>
          <ul {...stylex.props(graph.chips)} aria-label={m.pickConcept}>{found.concepts.map(c => <li key={c.id}><button type="button" lang={lang.concept(c.id)} {...stylex.props(graph.chip)} onClick={() => selectConcept(c.id)}>{c.label}</button></li>)}</ul></>}
        <h3 {...stylex.props(graph.groupHeading)}>{nodeUnit}</h3>
        <p role="status" {...stylex.props(graph.note)}>{found.text || search.article ? m.resultCount(found.list.length, nodeUnit) : m.resultHint(nodeUnit)}</p>
        <ul {...stylex.props(graph.rows)} aria-label={m.resultsLabel(nodeUnit)}>{found.list.slice(0, limit).map(n => row(n))}</ul>
        {found.list.length > limit && <button type="button" {...stylex.props(graph.textButton)} onClick={() => setLimit(l => l + 30)}>{m.nextBatch(nodeUnit)}</button>}
      </div>
    </section>}
    {panel === 'help' && <section role="dialog" aria-label={m.helpTitle} data-testid="graph-help" data-label-obstacle="" {...stylex.props(graph.glass, graph.panel)}>
      <div {...stylex.props(graph.panelHead)}><h2 {...stylex.props(graph.panelTitle)}>{m.helpTitle}</h2><button type="button" aria-label={m.close} {...stylex.props(graph.close)} onClick={() => setPanel(undefined)}>×</button></div>
      <div {...stylex.props(graph.panelBody)}>
        <p {...stylex.props(graph.meta)}>{m.helpIntro(nodeUnit)}</p>
        <p {...stylex.props(graph.meta)}>{data.claims ? m.helpClaims : exploration ? m.helpExploration(exploration.queryIds.length) : data.preview ? m.helpPreview : data.retrieval?.version === 2 ? m.helpRetrievalV2 : data.retrieval ? m.helpRetrieval : m.helpLegacy}</p>
        <p {...stylex.props(graph.meta)}>{m.helpColors}</p>
        <p {...stylex.props(graph.note)}>{m.helpLayout}</p>
      </div>
    </section>}
    {nearby.length>0 && <section ref={nearbyPanel} role="dialog" aria-label={m.nearbyTitle} data-testid="graph-nearby" data-label-obstacle="" {...stylex.props(graph.glass,graph.panel)} onKeyDown={event=>{if(event.key==='Escape'){event.stopPropagation();closeNearby();}}}>
      <div {...stylex.props(graph.panelHead)}><h2 {...stylex.props(graph.panelTitle)}>{m.nearbyHeading(nearby.length)}</h2><button type="button" aria-label={m.close} {...stylex.props(graph.close)} onClick={closeNearby}>×</button></div>
      <div {...stylex.props(graph.panelBody)}><ul {...stylex.props(graph.rows)}>{nearby.map(hit=><li key={`${hit.kind}:${hit.id}`}><button type="button" data-nearby-choice={`${hit.kind}:${hit.id}`} {...stylex.props(graph.rowButton,graph.touchChoice)} onClick={()=>activate(hit)}>
        <span {...stylex.props(graph.meta)}>{hit.kind==='article'?m.articles:hit.kind==='node'?m.levelUnit(nodeUnit):m.concepts}</span><br />
        {hit.kind==='article'?title(hit.id):hit.kind==='node'?(()=>{const n=nodes.get(hit.id);const tr=translated.nodes.has(hit.id);return n?<LangText lang={tr||!claimSummaries(data)?.[hit.id]?.label?lang.node(hit.id):lang.fixed}>{claimLabel(data,n,tr)}</LangText>:null;})():conceptLabel(hit.id)}
      </button></li>)}</ul></div>
    </section>}
    {sheet && !nearby.length && <aside aria-label={sheet.title} data-testid="graph-sheet" data-label-obstacle="" {...stylex.props(graph.glass, graph.sheet)}>
      <div {...stylex.props(graph.panelHead)}><h2 ref={sheetTitle} tabIndex={-1} {...stylex.props(graph.panelTitle)}>{sheet.title}</h2><button type="button" aria-label={m.close} {...stylex.props(graph.close)} onClick={closeSheet}>×</button></div>
      <div {...stylex.props(graph.panelBody)}>{sheet.body}</div>
    </aside>}
  </div>;
}
