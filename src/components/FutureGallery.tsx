import { useEffect, useRef, useState, type MouseEvent } from 'react';
import * as stylex from '@stylexjs/stylex';
import { page } from '../styles/page.stylex';
import { shared } from '../styles/shared.stylex';
import { useLocale, useMessages } from '../i18n/messages';
import { galleryMessages } from './gallery.messages';
import { playSettle } from '../transitions/elementTransition';
import './futureGallery.css';

const GALLERY = [{ file: 'plant-factory' }, { file: 'garden-city' }];
type Item = (typeof GALLERY)[number];
const small = (file: string) => `/images/future/${file}-960.webp`;
const large = (file: string) => `/images/future/${file}.webp`;

/** Opening: the picture travels from its place in the page to where it rests. */
const OPEN_MS = 480;
/** Closing: back to its place, a little quicker. */
const CLOSE_MS = 380;
/** The sharper file may replace the shown one before the light passes, if it is ready by then. */
const SHARPEN_WAIT_MS = 400;
const motionAllowed = () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// From the stage's top left corner (the animations set that origin), so the picture lands exactly on `from`.
const towards = (from: DOMRect, to: DOMRect) => `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})`;
/** Measured without any of our own motion still applied to it (a remount can arrive mid-animation). */
const still = (stage: HTMLElement) => { stage.getAnimations().forEach(a => a.cancel()); return stage.getBoundingClientRect(); };

interface Opened { item: Item; link: HTMLAnchorElement }

/**
 * The picture grows from its place in the page into a modal that Escape, the button or the backdrop closes, and
 * shrinks back to the same place. The thumbnail's own (already decoded) picture is on screen from the first frame,
 * so there is no empty frame and no second picture. Once it rests, VFX-JS passes one soft light over it; the effect
 * starts and ends invisible, so neither hand-off can be seen. Without motion, the picture is simply there.
 */
function Enlarged({ item, link, onClosed }: Opened & { onClosed(): void }) {
  const t = useMessages(galleryMessages);
  const text = t.items[item.file];
  const locale = useLocale();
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
    const box = dialog.current!, stage = frame.current!, image = picture.current!, scroll = scroller.current!, thumb = link.querySelector('img')!;
    const root = document.documentElement, before = { overflow: root.style.overflow, padding: root.style.paddingRight }, gutter = window.innerWidth - root.clientWidth;
    const cancelled = new AbortController();
    let closing = false, restored = false;
    const restore = () => {
      if (restored) return; restored = true; cancelled.abort();
      root.style.overflow = before.overflow; root.style.paddingRight = before.padding; link.style.visibility = '';
      scroll.style.overflow = ''; stage.getAnimations().forEach(a => a.cancel()); delete box.dataset.closing; delete box.dataset.rest;
    };
    // Same file as the thumbnail shows, so the first frame of the dialog is the thumbnail itself, only moved.
    if (thumb.currentSrc) image.src = thumb.currentSrc;
    const from = thumb.getBoundingClientRect();
    root.style.overflow = 'hidden'; if (gutter > 0) root.style.paddingRight = `${gutter}px`;
    box.showModal(); link.style.visibility = 'hidden';
    // The sharper file always replaces the shown one once decoded; only not while the light is passing over it.
    const full = new Image(); full.src = large(item.file);
    const sharp = full.decode().then(() => true, () => false);
    let lit = false;
    const sharpen = () => { if (!cancelled.signal.aborted && !lit) image.src = full.src; };
    void sharp.then(ok => { if (ok) sharpen(); });
    // Marks the dialog once nothing moves any more (for tests and for anyone inspecting the page).
    const rest = () => { if (!cancelled.signal.aborted) box.dataset.rest = ''; };
    const settle = async () => {
      // A moment's wait so the light usually passes over the sharp picture rather than being followed by a swap.
      await Promise.race([sharp, new Promise(done => setTimeout(done, SHARPEN_WAIT_MS))]);
      if (cancelled.signal.aborted || !motionAllowed()) return rest();
      lit = true;
      await playSettle(image, { wrapper: box, duration: 0.9, signal: cancelled.signal, canvasAttribute: 'data-gallery-effect' });
      lit = false;
      void sharp.then(ok => { if (ok) sharpen(); });
      rest();
    };
    if (motionAllowed()) {
      // The scroll box would clip the picture while it is still outside it.
      scroll.style.overflow = 'visible';
      const move = stage.animate([{ transform: towards(from, still(stage)), transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], { duration: OPEN_MS, easing: 'cubic-bezier(.22,.8,.24,1)' });
      void move.finished.then(() => { if (!cancelled.signal.aborted) { scroll.style.overflow = ''; void settle(); } }, () => undefined);
    } else rest();
    const close = () => {
      if (closing) return; closing = true; cancelled.abort();
      if (!motionAllowed()) return box.close();
      scroll.style.overflow = 'visible'; box.dataset.closing = '';
      const back = stage.animate([{ transform: 'none', transformOrigin: '0 0' }, { transform: towards(thumb.getBoundingClientRect(), still(stage)), transformOrigin: '0 0' }], { duration: CLOSE_MS, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
      // The picture lands exactly over the thumbnail: the dialog goes and the thumbnail comes back in the same frame.
      void back.finished.catch(() => undefined).then(() => { link.style.visibility = ''; if (box.open) box.close(); });
    };
    const onCancel = (event: Event) => { event.preventDefault(); close(); };
    const onClick = (event: Event) => { if (event.target === box || (event.target as HTMLElement).closest('.gallery-close')) close(); };
    const onClose = () => { if (box.dataset.remount !== undefined) { delete box.dataset.remount; return; } restore(); link.focus({ preventScroll: true }); onClosed(); };
    box.addEventListener('cancel', onCancel); box.addEventListener('click', onClick); box.addEventListener('close', onClose);
    return () => { box.removeEventListener('cancel', onCancel); box.removeEventListener('click', onClick); box.removeEventListener('close', onClose); restore(); if (box.open) { box.dataset.remount = ''; box.close(); } };
  }, [item, link, onClosed]);
  return (
    <dialog ref={dialog} className={zoomed ? 'gallery-box is-zoomed' : 'gallery-box'} aria-label={text.title} lang={locale}>
      <button type="button" className="gallery-close" aria-label={t.close}>×</button>
      <button type="button" className="gallery-zoom" aria-pressed={zoomed} aria-label={t.zoom} onClick={() => setZoomed(value => !value)}>{zoomed ? t.zoomedLabel : t.zoomLabel}</button>
      <figure>
        <div ref={scroller} className="gallery-scroll"><div ref={frame} className="gallery-frame"><img ref={picture} src={small(item.file)} width={1672} height={941} alt={text.alt} /></div></div>
        <figcaption>{text.title}</figcaption>
      </figure>
    </dialog>
  );
}

export function FutureGallery() {
  const t = useMessages(galleryMessages);
  const locale = useLocale();
  const [opened, setOpened] = useState<Opened | null>(null);
  const [closed] = useState(() => () => setOpened(null));
  const open = (event: MouseEvent<HTMLAnchorElement>, item: Item) => {
    // New tab, new window, download and context-menu gestures keep the plain link to the full picture.
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || typeof HTMLDialogElement === 'undefined') return;
    event.preventDefault();
    setOpened({ item, link: event.currentTarget });
  };
  return (
    <section aria-labelledby="gallery-heading" lang={locale} {...stylex.props(page.gallery)}>
      <h2 id="gallery-heading" {...stylex.props(shared.homeTitle)}><span lang="ja">{t.headingArt}</span>{' '}<span lang="en" {...stylex.props(shared.homeTitleSub)}>{t.headingSub}</span></h2>
      <div {...stylex.props(page.galleryGrid)}>
        {GALLERY.map(item => (
          <figure key={item.file} {...stylex.props(page.galleryItem)}>
            <a href={large(item.file)} aria-label={t.openLarge(t.items[item.file].title)} onClick={event => open(event, item)} {...stylex.props(page.galleryLink)}>
              <img src={small(item.file)} srcSet={`${small(item.file)} 960w, ${large(item.file)} 1672w`} sizes="(max-width: 680px) calc(100vw - 32px), calc(50vw - 44px)" width={1672} height={941} loading="lazy" decoding="async" alt={t.items[item.file].alt} {...stylex.props(page.galleryImage)} />
            </a>
            <figcaption {...stylex.props(page.galleryCaption)}>{t.items[item.file].title}</figcaption>
          </figure>
        ))}
      </div>
      {opened && <Enlarged key={opened.item.file} {...opened} onClosed={closed} />}
    </section>
  );
}
