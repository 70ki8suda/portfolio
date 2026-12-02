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
