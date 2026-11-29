import { useEffect, useRef, useState, type MouseEvent } from 'react';
import * as stylex from '@stylexjs/stylex';
import { page } from '../styles/page.stylex';
import { shared } from '../styles/shared.stylex';
import './futureGallery.css';

const GALLERY = [
  { file: 'plant-factory', title: '生命を育む植物工場', alt: '白く明るい植物工場の内部。天井の搬送レールから苗の棚が吊られ、ロボットアームが水耕栽培の野菜を世話している。通路の脇には花の咲く木々と小さな滝のある流れがあり、鹿が歩き、鳥が飛んでいる。端末を操作する人と、通路を歩く人がいる。' },
  { file: 'garden-city', title: '緑と暮らす田園都市', alt: '山並みを望む緑の田園都市。手前の橋の上で二人が景色を眺め、小川の両側に花畑と野菜畑が広がる。左にはロボットが働く開放的な食堂と栽培施設、奥には太陽光パネルを載せた工房と高架を走る乗り物、点在する家々が見える。木陰で鹿が休み、枝に鳥がとまっている。' },
];
type Item = (typeof GALLERY)[number];
const small = (file: string) => `/images/future/${file}-960.webp`;
const large = (file: string) => `/images/future/${file}.webp`;

interface Effects { reveal(canvas: HTMLCanvasElement, image: HTMLImageElement, options: { origin: [number, number]; duration: number; signal: AbortSignal }): Promise<boolean> }
// A plain module in /public shared with the static card pages; loaded only when a picture is first opened.
// It is fetched as a file and imported from a blob, because the dev server refuses to import anything under /public.
let effects: Promise<Effects> | undefined;
const loadEffects = () => effects ??= fetch('/fx/organic.js', { signal: AbortSignal.timeout(4000) }).then(async response => {
  if (!response.ok) throw Error('effects unavailable');
  const url = URL.createObjectURL(new Blob([await response.text()], { type: 'text/javascript' }));
  try { return await (import(/* @vite-ignore */ url) as Promise<Effects>); } finally { URL.revokeObjectURL(url); }
}).catch(error => { effects = undefined; throw error; });
/** The picture never waits longer than this for the effect code; it is then shown plainly. */
const EFFECT_WAIT_MS = 1200;
const motionAllowed = () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const towards = (from: DOMRect, to: DOMRect) => `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})`;

interface Opened { item: Item; link: HTMLAnchorElement; origin: [number, number] }

/**
 * The picture grows from its place in the page into a modal that Escape, the button or the backdrop closes.
 * The shader only decorates the opening: without it, or without motion, the same picture is simply there.
 */
function Enlarged({ item, link, origin, onClosed }: Opened & { onClosed(): void }) {
  const dialog = useRef<HTMLDialogElement>(null), frame = useRef<HTMLDivElement>(null), picture = useRef<HTMLImageElement>(null), scroller = useRef<HTMLDivElement>(null);
  const [zoomed, setZoomed] = useState(false);
  // Zoomed in, start in the middle of the picture rather than at its left edge.
  useEffect(() => {
    const box = scroller.current, stage = frame.current; if (!box || !stage) return;
    // Centred whenever the picture's size settles or changes (zooming, rotating the phone), not only at the click.
    const centre = () => { box.scrollLeft = zoomed ? (box.scrollWidth - box.clientWidth) / 2 : 0; };
    const sized = new ResizeObserver(centre); sized.observe(stage); centre();
    return () => sized.disconnect();
  }, [zoomed]);
  useEffect(() => {
    const box = dialog.current!, stage = frame.current!, image = picture.current!, thumb = link.querySelector('img')!;
    const root = document.documentElement, before = { overflow: root.style.overflow, padding: root.style.paddingRight }, gutter = window.innerWidth - root.clientWidth;
    const cancelled = new AbortController();
    let closing = false, restored = false;
    const restore = () => {
      if (restored) return; restored = true; cancelled.abort();
      root.style.overflow = before.overflow; root.style.paddingRight = before.padding; link.style.visibility = '';
      stage.querySelectorAll('canvas').forEach(canvas => canvas.remove());
    };
    const from = thumb.getBoundingClientRect();
    root.style.overflow = 'hidden'; if (gutter > 0) root.style.paddingRight = `${gutter}px`;
    box.showModal(); link.style.visibility = 'hidden';
    if (motionAllowed()) {
      stage.animate([{ transform: towards(from, stage.getBoundingClientRect()) }, { transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.2,.8,.2,1)' });
      const canvas = document.createElement('canvas'); canvas.dataset.galleryEffect = ''; canvas.setAttribute('aria-hidden', 'true');
      image.style.opacity = '0'; stage.append(canvas);
      // Whatever happens to the effect, the picture itself ends up visible.
      const show = () => { canvas.remove(); image.style.opacity = '1'; };
      const waited = setTimeout(show, EFFECT_WAIT_MS);
      cancelled.signal.addEventListener('abort', () => { clearTimeout(waited); show(); });
      void loadEffects().then(fx => { clearTimeout(waited); return canvas.isConnected ? fx.reveal(canvas, thumb, { origin, duration: 720, signal: cancelled.signal }) : false; }).catch(() => false).then(show);
    }
    const full = new Image(); full.src = large(item.file);
    void full.decode().then(() => { if (!cancelled.signal.aborted) image.src = full.src; }).catch(() => { /* the smaller picture stays */ });
    const close = () => {
      if (closing) return; closing = true; cancelled.abort();
      if (!motionAllowed()) return box.close();
      const back = stage.animate([{ transform: 'none', opacity: 1 }, { transform: towards(thumb.getBoundingClientRect(), stage.getBoundingClientRect()), opacity: 0.5 }], { duration: 240, easing: 'ease-in', fill: 'forwards' });
      void back.finished.catch(() => undefined).then(() => box.open && box.close());
    };
    const onCancel = (event: Event) => { event.preventDefault(); close(); };
    const onClick = (event: Event) => { if (event.target === box || (event.target as HTMLElement).closest('.gallery-close')) close(); };
    const onClose = () => { if (box.dataset.remount !== undefined) { delete box.dataset.remount; return; } restore(); link.focus({ preventScroll: true }); onClosed(); };
    box.addEventListener('cancel', onCancel); box.addEventListener('click', onClick); box.addEventListener('close', onClose);
    return () => { box.removeEventListener('cancel', onCancel); box.removeEventListener('click', onClick); box.removeEventListener('close', onClose); restore(); if (box.open) { box.dataset.remount = ''; box.close(); } };
  }, [item, link, origin, onClosed]);
  return (
    <dialog ref={dialog} className={zoomed ? 'gallery-box is-zoomed' : 'gallery-box'} aria-label={item.title} lang="ja">
      <button type="button" className="gallery-close" aria-label="拡大表示を閉じる">×</button>
      <button type="button" className="gallery-zoom" aria-pressed={zoomed} aria-label="高さいっぱいに拡大して横に動かす" onClick={() => setZoomed(value => !value)}>{zoomed ? '全体' : '拡大'}</button>
      <figure>
        <div ref={scroller} className="gallery-scroll"><div ref={frame} className="gallery-frame"><img ref={picture} src={small(item.file)} width={1672} height={941} alt={item.alt} /></div></div>
        <figcaption>{item.title}</figcaption>
      </figure>
    </dialog>
  );
}

export function FutureGallery() {
  const [opened, setOpened] = useState<Opened | null>(null);
  const [closed] = useState(() => () => setOpened(null));
  const open = (event: MouseEvent<HTMLAnchorElement>, item: Item) => {
    // New tab, new window, download and context-menu gestures keep the plain link to the full picture.
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || typeof HTMLDialogElement === 'undefined') return;
    event.preventDefault();
    const box = event.currentTarget.querySelector('img')!.getBoundingClientRect(), within = (value: number) => Math.min(1, Math.max(0, value));
    // A keyboard activation has no pointer position: the picture then appears from its centre.
    const origin: [number, number] = event.detail === 0 ? [0.5, 0.5] : [within((event.clientX - box.left) / box.width), within((event.clientY - box.top) / box.height)];
    setOpened({ item, link: event.currentTarget, origin });
  };
  return (
    <section aria-labelledby="gallery-heading" lang="ja" {...stylex.props(page.gallery)}>
      <h2 id="gallery-heading" {...stylex.props(shared.homeTitle)}>済生利民{' '}<span lang="en" {...stylex.props(shared.homeTitleSub)}>— Blueprints for a Shared Future</span></h2>
      <div {...stylex.props(page.galleryGrid)}>
        {GALLERY.map(item => (
          <figure key={item.file} {...stylex.props(page.galleryItem)}>
            <a href={large(item.file)} aria-label={`${item.title}（画像を大きく表示）`} onClick={event => open(event, item)} {...stylex.props(page.galleryLink)}>
              <img src={small(item.file)} srcSet={`${small(item.file)} 960w, ${large(item.file)} 1672w`} sizes="(max-width: 680px) calc(100vw - 32px), calc(50vw - 44px)" width={1672} height={941} loading="lazy" decoding="async" alt={item.alt} {...stylex.props(page.galleryImage)} />
            </a>
            <figcaption {...stylex.props(page.galleryCaption)}>{item.title}</figcaption>
          </figure>
        ))}
      </div>
      {opened && <Enlarged key={opened.item.file} {...opened} onClosed={closed} />}
    </section>
  );
}
