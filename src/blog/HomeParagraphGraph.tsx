import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import * as stylex from '@stylexjs/stylex';
import type { GraphSearch } from './ParagraphGraph';
import { graph } from '../styles/graph.stylex';
import { shared } from '../styles/shared.stylex';
import { useLocale, useMessages } from '../i18n/messages';
import { graphMessages } from './graph.messages';
const ParagraphGraph = lazy(() => import('./ParagraphGraph'));

/** A bounded, opt-in interaction surface: the page keeps scrolling until the reader enters the map. */
export function HomeParagraphGraph() {
  const m = useMessages(graphMessages);
  const locale = useLocale();
  const host = useRef<HTMLDivElement>(null);
  const activateButton = useRef<HTMLButtonElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [active, setActive] = useState(false);
  const [search, setSearch] = useState<GraphSearch>({});
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    // A mobile keyboard/viewport resize can briefly move the host outside the
    // viewport. Do not destroy the focused search field and its query mid-entry.
    let frame = 0;
    const sync = () => {
      // Measured now, not remembered from the last observer callback: that report can be a frame behind a scroll
      // that has already brought the host back, and acting on it would unmount or leave a map just entered.
      const box = element.getBoundingClientRect();
      const intersecting = box.bottom > 0 && box.top < window.innerHeight && box.right > 0 && box.left < window.innerWidth;
      const focused = document.activeElement;
      if (!intersecting && focused && element.contains(focused) && focused.matches('input, textarea, [contenteditable="true"]')) return;
      setVisible(intersecting);
      if (!intersecting) setActive(false);
    };
    const observer = new IntersectionObserver(sync);
    const onBlur = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(sync); };
    element.addEventListener('focusout', onBlur);
    observer.observe(element);
    return () => { observer.disconnect(); element.removeEventListener('focusout', onBlur); cancelAnimationFrame(frame); };
  }, []);
  useEffect(() => {
    if (!active || !surface.current) return;
    const element = surface.current;
    // Keep the viewport still while entering the map, including after a lazy load.
    element.focus({ preventScroll: true });
    const focusCanvas = () => {
      const canvas = element.querySelector<HTMLElement>('[data-testid=graph-canvas]');
      if (!canvas) return false;
      if (document.activeElement === element) canvas.focus({ preventScroll: true });
      return true;
    };
    if (focusCanvas()) return;
    const observer = new MutationObserver(() => { if (focusCanvas()) observer.disconnect(); });
    observer.observe(element, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [active]);
  return <section id="home-graph-section" aria-labelledby="home-graph-heading" lang={locale} {...stylex.props(graph.homeSection)}>
    <h2 id="home-graph-heading" lang="ja" {...stylex.props(shared.homeTitle, graph.homeHead)}>声字実相{' '}<span lang="en" {...stylex.props(shared.homeTitleSub)}>— KNo(w)des</span></h2>
    <div ref={host} data-testid="home-graph" {...stylex.props(graph.homeMap)}>
      <div ref={surface} tabIndex={-1} inert={!active} style={{ height: '100%' }}>{visible && <Suspense fallback={<p role="status" {...stylex.props(graph.status)}>{m.homeLoading}</p>}>
        <ParagraphGraph embedded search={search} onChange={setSearch} />
      </Suspense>}</div>
      {!active ? <div {...stylex.props(graph.activation)}>
        <button ref={activateButton} type="button" {...stylex.props(graph.glass, graph.control)} onClick={() => setActive(true)}>{m.homeEnter}</button>
      </div> : <button data-label-obstacle="" type="button" {...stylex.props(graph.glass, graph.control, graph.leaveEmbedded)} onClick={() => { setActive(false); requestAnimationFrame(() => activateButton.current?.focus({ preventScroll: true })); }}>{m.homeLeave}</button>}
    </div>
    <Link to="/knowdes" data-testid="home-blog-link" {...stylex.props(graph.homeBlogLink)}><span>{m.homeBlogLink}</span><span aria-hidden="true" {...stylex.props(graph.homeBlogArrow)}>→</span></Link>
  </section>;
}
