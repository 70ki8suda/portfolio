import { createRouter } from '@tanstack/react-router';
import { initializeCommentSession } from './blog/githubComments';
import { routeTree } from './routeTree.gen';
import { documentLocale, localeRewrite } from './i18n/routing';

export function getRouter() {
  initializeCommentSession();
  const locale = documentLocale();
  return createRouter({
    routeTree,
    context: { locale },
    // Japanese documents keep the router's raw-URL path untouched (duplicate query keys, encodings); only /en is rewritten.
    rewrite: locale === 'en' ? localeRewrite(locale) : undefined,
    scrollRestoration: true,
    defaultPreload: 'intent',
  });
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
