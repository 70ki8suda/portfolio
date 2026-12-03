import { useEffect, useRef, useState, type MouseEvent } from 'react';
import * as stylex from '@stylexjs/stylex';
import { Link } from '@tanstack/react-router';
import { CAMERA_REST, type CameraTurn } from './scene/fluid/grass';
import { attachCameraDrag } from './scene/fluid/cameraDrag';
import { ArrowIcon, SignalMark } from './components/Icons';
import { FluidBackdrop } from './components/FluidBackdrop';
import { useReducedMotion } from './components/useReducedMotion';
import { page } from './styles/page.stylex';
import { shared } from './styles/shared.stylex';
import { githubProfile } from './site';
import { HomeParagraphGraph } from './blog/HomeParagraphGraph';
import { HomeMusic } from './music/HomeMusic';
import { FutureGallery } from './components/FutureGallery';
import { AdminLogin } from './components/AdminLogin';
import { FlowerField } from './components/FlowerField';
import { LanguageSwitch } from './i18n/LanguageSwitch';
import { localizePath } from './i18n/locale';
import { useLocale, useMessages } from './i18n/messages';
import { appMessages } from './app.messages';
import { useOwner } from './dream/useOwner';
import { leavePage } from './transitions/pageTransition';

export default function App() {
  const t = useMessages(appMessages);
  const locale = useLocale();
  const owner = useOwner();
  // A plain left click on a deck dissolves the page around the card with the site's VFX-JS shader, then loads the
  // card page, whose own view transition grows the card. Anything else (new tab, keyboard modifiers) is a plain link.
  const toDeck = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (leavePage(event.currentTarget.href, event.currentTarget)) event.preventDefault();
  };
  const [camera, setCamera] = useState<CameraTurn>(CAMERA_REST);
  const artworkRef = useRef<HTMLElement>(null);
  const cameraRef = useRef(camera);
  cameraRef.current = camera;
  // Dragging the artwork turns the camera; so do the arrow keys while it has focus. No panel, no animation.
  useEffect(() => {
    if (!artworkRef.current) return;
    return attachCameraDrag(artworkRef.current, { get: () => cameraRef.current, set: setCamera });
  }, []);
  const reducedMotion = useReducedMotion();

  return (
    <div {...stylex.props(page.root)}>
      <a href="#main" {...stylex.props(page.skip)}>{t.skip}</a>
      <header {...stylex.props(page.header)}>
        <a href="#top" aria-label={t.backToTop} {...stylex.props(page.identity)}>
          <span>70ki8suda<span {...stylex.props(page.identityDot)}>.</span></span>
        </a>
        <span {...stylex.props(shared.label, page.headerDescriptor)} lang="ja">寂静 / <span lang="en">A future in harmony.</span></span>
        <nav aria-label={t.mainNav} {...stylex.props(page.nav)}>
          <Link to="/knowdes" {...stylex.props(page.navLink)}>KNo(w)des</Link>
          <a href="#contact" {...stylex.props(page.navLink)}>{t.contact}<span {...stylex.props(page.navArrow)}><ArrowIcon /></span></a>
          <LanguageSwitch {...stylex.props(page.navLink)} />
        </nav>
      </header>

      <main id="main" tabIndex={-1}>
        <section id="top" aria-label={t.heroLabel} {...stylex.props(page.hero)}>
          {/* The whole picture is one canvas: racks, water and rice. */}
          <figure ref={artworkRef} tabIndex={0} {...stylex.props(page.artwork)} aria-labelledby="artwork-caption" aria-describedby="artwork-instructions">
            <FluidBackdrop paused={reducedMotion} reducedMotion={reducedMotion} mode="interference" intensity={0.65} camera={camera} />
            <figcaption id="artwork-caption" {...stylex.props(shared.screenReaderOnly)}>{t.artworkCaption}</figcaption>
            <p id="artwork-instructions" {...stylex.props(shared.screenReaderOnly)}>{t.artworkInstructions}</p>
          </figure>
          <a href="#home-graph-section" {...stylex.props(page.heroNext)}>KNo(w)des <span aria-hidden="true">↓</span></a>
        </section>

        <div lang={locale} data-decks={owner ? 3 : 2} {...stylex.props(page.deckEntry, owner && page.deckEntryThree)}>
          <a href={localizePath('/life-cards/', locale) + '?draw=1'} onClick={toDeck} {...stylex.props(page.deckLink, page.deckLife)}>
            <span aria-hidden="true" {...stylex.props(page.deckFrame, page.deckAccent)} />
            {/* Garden, net, ring, breath: a sprout inside a ring, over a woven ground. */}
            <svg aria-hidden="true" viewBox="0 0 96 96" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" {...stylex.props(page.deckEmblem)}>
              <circle cx="48" cy="44" r="30" />
              <path d="M48 66V36M48 50c-9 0-14-5-14-13 9 0 14 5 14 13ZM48 42c0-8 5-13 13-13 0 8-5 13-13 13Z" />
              <path d="M26 80l8 8 8-8 6 6 6-6 8 8 8-8M30 88h36" opacity=".55" />
            </svg>
            <span {...stylex.props(page.deckText)}><span {...stylex.props(shared.label, shared.muted)}>{t.lifeDeckLabel}</span><span {...stylex.props(page.deckTitle)}>{t.lifeDeckTitle}</span></span>
            <span aria-hidden="true" {...stylex.props(page.deckArrow)}><ArrowIcon /></span>
          </a>
          <Link to="/heart-sutra" {...stylex.props(page.deckLink, page.deckSutra)}>
            <span aria-hidden="true" {...stylex.props(page.deckFrame, page.deckAccent)} />
            {/* 照見: a small flame whose light falls on an open folding sutra book. */}
            <svg aria-hidden="true" viewBox="0 0 96 96" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" {...stylex.props(page.deckEmblem)}>
              <path d="M48 10c-5 6-7 10-7 14a7 7 0 0 0 14 0c0-4-2-8-7-14Z" />
              <path d="M38 38l-10 8M58 38l10 8M48 36v8" opacity=".55" />
              <path d="M16 58l16-6 16 6 16-6 16 6v26l-16-6-16 6-16-6-16 6Z" />
              <path d="M32 52v26M48 58v26M64 52v26" opacity=".55" />
            </svg>
            <span {...stylex.props(page.deckText)}><span {...stylex.props(shared.label, shared.muted)}>{t.heartSutraLabel}</span><span {...stylex.props(page.deckTitle)}>{t.heartSutraTitle}</span></span>
            <span aria-hidden="true" {...stylex.props(page.deckArrow)}><ArrowIcon /></span>
          </Link>
          {/* The dream deck is the owner's own; its link appears only once the server confirms the session. */}
          {owner && <a href={localizePath('/dream-cards/', locale) + '?draw=1'} onClick={toDeck} {...stylex.props(page.deckLink, page.deckDream)}>
            <span aria-hidden="true" {...stylex.props(page.deckFrame, page.deckAccent)} />
            {/* From our home: a house under a crescent moon and a few stars. */}
            <svg aria-hidden="true" viewBox="0 0 96 96" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" {...stylex.props(page.deckEmblem)}>
              <path d="M66 12a15 15 0 1 0 12 24 12 12 0 0 1-12-24Z" />
              <path d="M22 20v6M19 23h6M40 10v4M38 12h4" opacity=".55" />
              <path d="M22 58l26-20 26 20M28 54v28h40V54M43 82V66h10v16" />
              <path d="M14 86h68" opacity=".55" />
            </svg>
            <span {...stylex.props(page.deckText)}><span {...stylex.props(shared.label, shared.muted)}>{t.dreamDeckLabel}</span><span {...stylex.props(page.deckTitle)}>{t.dreamDeckTitle}</span></span>
            <span aria-hidden="true" {...stylex.props(page.deckArrow)}><ArrowIcon /></span>
          </a>}
        </div>

        <FlowerField disabled={reducedMotion} />
        <FutureGallery />

        <HomeParagraphGraph />

        <HomeMusic />

        <section id="contact" aria-labelledby="contact-title" {...stylex.props(shared.section, page.contact)}>
          <a href={githubProfile} target="_blank" rel="noreferrer" {...stylex.props(page.contactLink)}>
            <h2 id="contact-title" {...stylex.props(page.contactTitle)}><span lang="ja">{t.contactArt}</span><span lang="en" style={{ fontSize: 'inherit', letterSpacing: 'inherit' }}>{t.contactSub}</span></h2>
            <span {...stylex.props(page.contactArrow)}><ArrowIcon /></span>
            <span {...stylex.props(shared.screenReaderOnly)}>{t.contactSr}</span>
          </a>
          <div {...stylex.props(page.contactBottom)}>
            <p {...stylex.props(page.contactBody)}>{t.contactBody}</p>
            <a href="https://x.com/70ki8suda" target="_blank" rel="noreferrer" {...stylex.props(shared.textLink)}>X (Twitter) / @70ki8suda <ArrowIcon /></a>
            <a href={githubProfile} target="_blank" rel="noreferrer" {...stylex.props(shared.textLink)}>GitHub / 70ki8suda <ArrowIcon /></a>
          </div>
        </section>
      </main>

      <footer {...stylex.props(page.footer)}>
        <a href="#top" {...stylex.props(page.footerIdentity)}><SignalMark /><span>70ki8suda</span></a>
        <span {...stylex.props(shared.label, page.footerNote)}>{t.footerNote}</span>
        <AdminLogin />
        <a href="#top" {...stylex.props(shared.textLink, page.backTop)}>{t.backTop} <span aria-hidden="true">↑</span></a>
      </footer>
    </div>
  );
}
