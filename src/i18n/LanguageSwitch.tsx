import type { CSSProperties } from 'react';
import { useRouterState } from '@tanstack/react-router';
import { switchHref } from './locale';
import { useLocale } from './messages';

/**
 * A plain link, so it works without scripts. The server stores the choice from `?lang=` and redirects to the
 * clean URL; the page then loads fresh in the other language, so nothing has to re-render in place.
 */
export function LanguageSwitch({ className, style }: { className?: string; style?: CSSProperties }) {
  const locale = useLocale();
  const publicHref = useRouterState({ select: state => state.location.publicHref });
  const target = locale === 'ja' ? 'en' : 'ja';
  return (
    <a href={switchHref(publicHref, target)} hrefLang={target} lang={target} className={className} style={style} data-language-switch>
      {target === 'en' ? 'English' : '日本語'}
    </a>
  );
}
