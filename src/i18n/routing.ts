import { createIsomorphicFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import type { LocationRewrite } from '@tanstack/react-router';
import { localeFromPath, localizePath, stripLocale, type Locale } from './locale';

/** Read once per router: the request URL on the server, the address bar in the browser. Both see the same public path. */
export const documentLocale = createIsomorphicFn()
  .server((): Locale => localeFromPath(new URL(getRequest().url).pathname))
  .client((): Locale => localeFromPath(window.location.pathname));

/**
 * Routes are defined once, without a prefix. `/en/...` is read as the unprefixed route, and every link the router
 * writes gets the document's prefix back, so in-app navigation never leaves the current language.
 */
export function localeRewrite(locale: Locale): LocationRewrite {
  return {
    input: ({ url }) => {
      const pathname = stripLocale(url.pathname);
      if (pathname === url.pathname) return undefined;
      url.pathname = pathname;
      return url;
    },
    output: ({ url }) => {
      if (locale === 'ja') return undefined;
      url.pathname = localizePath(url.pathname, 'en');
      return url;
    },
  };
}
