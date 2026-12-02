import type { ReactNode } from 'react';
import { AdminLogin } from './AdminLogin';
import * as stylex from '@stylexjs/stylex';
import { Link } from '@tanstack/react-router';
import { ArrowIcon, SignalMark } from './Icons';
import { page } from '../styles/page.stylex';
import { shared } from '../styles/shared.stylex';
import { shell } from '../styles/blog.stylex';
import { siteName } from '../site';
import { LanguageSwitch } from '../i18n/LanguageSwitch';
import { useMessages } from '../i18n/messages';
import { shellMessages } from './shell.messages';

interface PageShellProps {
  /** Highlights the matching navigation item. */
  section?: 'blog';
  immersive?: boolean;
  compactTop?: boolean;
  children: ReactNode;
}

/** Header, main landmark, and footer for pages other than the full-bleed homepage. */
export function PageShell({ section, immersive = false, compactTop = false, children }: PageShellProps) {
  const t = useMessages(shellMessages);
  return (
    <div {...stylex.props(shell.root, immersive && shell.canvasRoot)}>
      <a href="#main" {...stylex.props(page.skip)}>{t.skip}</a>
      <header {...stylex.props(shell.header, immersive && shell.canvasHeader)}>
        <Link to="/" activeOptions={{ exact: true }} aria-label={t.home(siteName)} {...stylex.props(page.identity)}>
          <span>{siteName}<span {...stylex.props(page.identityDot)}>.</span></span>
        </Link>
        <nav aria-label={t.mainNav} {...stylex.props(page.nav)}>
          <Link to="/knowdes" activeOptions={{ exact: true, includeSearch: false }} {...stylex.props(page.navLink, section === 'blog' && shell.navCurrent)}>KNo(w)des</Link>
          <Link to="/" hash="contact" activeOptions={{ exact: true, includeHash: true }} {...stylex.props(page.navLink)}>{t.contact}<span {...stylex.props(page.navArrow)}><ArrowIcon /></span></Link>
          <LanguageSwitch {...stylex.props(page.navLink)} />
        </nav>
      </header>
      <main id="main" tabIndex={-1} {...stylex.props(shell.main, compactTop && !immersive && shell.compactMain, immersive && shell.canvasMain)}>{children}</main>
      {!immersive && <footer {...stylex.props(page.footer)}>
        <Link to="/" activeOptions={{ exact: true }} {...stylex.props(page.footerIdentity)}><SignalMark /><span>{siteName}</span></Link>
        <span {...stylex.props(shared.label, page.footerNote)}>{t.footerNote}</span>
        <AdminLogin />
        <a href="#main" {...stylex.props(shared.textLink, page.backTop)}>{t.backTop} <span aria-hidden="true">↑</span></a>
      </footer>}
    </div>
  );
}
