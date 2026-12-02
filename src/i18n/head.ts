import { SITE_ORIGIN } from '../blog/postPaths';
import { localizePath, ogLocale, type Locale } from './locale';

/**
 * canonical, hreflang alternates and og:locale/og:url for a page at `path` (unprefixed, no query).
 * `hasEnglish: false` (an untranslated article) points English readers to the Japanese original as canonical
 * and does not advertise an English alternate.
 */
export function localeHead(path: string, locale: Locale, { hasEnglish = true }: { hasEnglish?: boolean } = {}) {
  const ja = SITE_ORIGIN + localizePath(path, 'ja');
  const en = SITE_ORIGIN + localizePath(path, 'en');
  const self = locale === 'en' && hasEnglish ? en : ja;
  return {
    links: [
      { rel: 'canonical', href: self },
      { rel: 'alternate', hrefLang: 'ja', href: ja },
      ...(hasEnglish ? [{ rel: 'alternate', hrefLang: 'en', href: en }] : []),
      { rel: 'alternate', hrefLang: 'x-default', href: ja },
    ],
    meta: [
      { property: 'og:url', content: self },
      { property: 'og:locale', content: ogLocale(locale === 'en' && hasEnglish ? 'en' : 'ja') },
      ...(hasEnglish ? [{ property: 'og:locale:alternate', content: ogLocale(locale === 'en' ? 'ja' : 'en') }] : []),
    ],
  };
}
