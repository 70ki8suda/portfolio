/** Japanese keeps every existing URL; English lives under `/en`. The path is the only source of a page's language. */
export type Locale = 'ja' | 'en';
export const LOCALES: readonly Locale[] = ['ja', 'en'];
export const DEFAULT_LOCALE: Locale = 'ja';

const EN = /^\/en(?=\/|$)/;

export const isLocale = (value: unknown): value is Locale => value === 'ja' || value === 'en';

export const localeFromPath = (pathname: string): Locale => (EN.test(pathname) ? 'en' : 'ja');

/** `/en/knowdes` → `/knowdes`, `/en` → `/`. Japanese paths are returned unchanged. */
export function stripLocale(pathname: string): string {
  if (!EN.test(pathname)) return pathname;
  const rest = pathname.replace(EN, '');
  return rest === '' || rest === '/' ? '/' : rest;
}

/** Moves a path, or an href with query and hash, to `locale`. Query bytes and hash are kept verbatim. */
export function localizePath(href: string, locale: Locale): string {
  const cut = href.search(/[?#]/);
  const pathname = cut < 0 ? href : href.slice(0, cut);
  const rest = cut < 0 ? '' : href.slice(cut);
  const base = stripLocale(pathname);
  if (locale === 'ja') return base + rest;
  return (base === '/' ? '/en' : `/en${base}`) + rest;
}

export function alternatePaths(pathname: string): Record<Locale, string> {
  return { ja: localizePath(pathname, 'ja'), en: localizePath(pathname, 'en') };
}

/** BCP 47 tag for `og:locale`. */
export const ogLocale = (locale: Locale) => (locale === 'ja' ? 'ja_JP' : 'en_US');

/** Link for the language switcher: the same page in `target`, with `?lang=` so the server remembers the choice. */
export function switchHref(publicHref: string, target: Locale): string {
  const hashAt = publicHref.indexOf('#');
  const hash = hashAt < 0 ? '' : publicHref.slice(hashAt);
  const noHash = hashAt < 0 ? publicHref : publicHref.slice(0, hashAt);
  const queryAt = noHash.indexOf('?');
  const path = queryAt < 0 ? noHash : noHash.slice(0, queryAt);
  const params = new URLSearchParams(queryAt < 0 ? '' : noHash.slice(queryAt + 1));
  params.delete('lang');
  params.append('lang', target);
  return `${localizePath(path, target)}?${params.toString()}${hash}`;
}

const SITE = /^https:\/\/70ki8suda\.com(?=\/|$)/;
/**
 * Moves a link that points into this site to `locale`; anything else (other sites, `//host`, `#hash`, mailto) is
 * returned unchanged. Same-origin absolute links stay absolute.
 */
export function localizeSiteHref(href: string, locale: Locale): string {
  if (locale === 'ja') return href;
  if (SITE.test(href)) return 'https://70ki8suda.com' + localizePath(href.replace(SITE, '') || '/', locale);
  if (!href.startsWith('/') || href.startsWith('//')) return href;
  return localizePath(href, locale);
}

const JAPANESE_SCRIPT = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
/** `lang` for a label whose language is its script (tags, original video titles): Japanese script → 'ja'. */
export const scriptLang = (text: string): 'ja' | undefined => (JAPANESE_SCRIPT.test(text) ? 'ja' : undefined);
