import { isLocale, localeFromPath, localizePath, type Locale } from './locale';

/** Set only by the language switcher. Its value always wins over the visitor's country. */
export const LOCALE_COOKIE = 'lang';
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

// Paths owned by APIs, auth, admin, server functions and the legacy /blog 301 are never language-routed.
const EXCLUDED = /^\/(?:api|auth|admin|_serverFn|assets|blog)(?:\/|$)/;
// Any final segment with a file extension is an asset (`.js`, `.json`, `.webp`, `.txt`, …).
const FILE = /\/[^/]*\.[A-Za-z0-9]+$/;
// Search crawlers find English pages through hreflang; redirecting them by IP would hide the Japanese originals.
const CRAWLER = /bot\b|crawler|spider|slurp|facebookexternalhit|embedly|preview/i;

export const localeCookie = (locale: Locale) => `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax; Secure`;

export function cookieLocale(header: string | null): Locale | undefined {
  for (const part of (header ?? '').split(';')) {
    const [name, ...value] = part.trim().split('=');
    if (name === LOCALE_COOKIE) {
      const v = value.join('=');
      return isLocale(v) ? v : undefined;
    }
  }
  return undefined;
}

/** Whether `request` is a top-level page load this module may redirect. */
export function isDocumentRequest(request: Request, pathname: string) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return false;
  if (EXCLUDED.test(pathname) || FILE.test(pathname)) return false;
  const dest = request.headers.get('Sec-Fetch-Dest');
  if (dest && dest !== 'document') return false;
  return true;
}

/**
 * Only ever moves a Japanese URL to its English twin; an `/en` URL is never redirected, so no loop is possible.
 * Order: `?lang=` query → explicit `/en` path → `lang` cookie → first visit from the US → Japanese.
 */
export function localeRedirect(request: Request, country: string | undefined, verifiedBot?: boolean): Response | null {
  const url = new URL(request.url);
  if (!isDocumentRequest(request, url.pathname)) return null;
  // `?lang=` is an explicit choice (switcher without JS, shared links): remember it and drop it from the URL.
  const asked = url.searchParams.getAll('lang');
  if (asked.length) {
    const choice = asked.at(-1);
    url.searchParams.delete('lang');
    const headers = new Headers({ Location: localizePath(url.pathname, isLocale(choice) ? choice : localeFromPath(url.pathname)) + url.search, 'Cache-Control': 'no-store', Vary: 'Cookie' });
    if (isLocale(choice)) headers.append('Set-Cookie', localeCookie(choice));
    return new Response(null, { status: 302, headers });
  }
  if (localeFromPath(url.pathname) === 'en') return null;
  // Cloudflare's verified-bot signal wins; the User-Agent fallback only tunes language, never grants anything.
  if (verifiedBot ?? CRAWLER.test(request.headers.get('User-Agent') ?? '')) return null;
  const chosen = cookieLocale(request.headers.get('Cookie'));
  const target = chosen ?? (country === 'US' ? 'en' : undefined);
  if (target !== 'en') return null;
  return new Response(null, {
    status: 302,
    headers: {
      Location: localizePath(url.pathname, 'en') + url.search,
      'Cache-Control': 'no-store',
      Vary: 'Cookie',
    },
  });
}
