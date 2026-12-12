import { stripLocale } from './locale';

/**
 * Hand-written public HTML pages in `public/` (Japanese) and `public/en/` (English). Keep in step with wrangler
 * `run_worker_first`. The owner-only dream deck is not one of them: see `src/dream/dream.server.ts`.
 */
export const STATIC_PAGES = ['/mizuniwa/', '/life-cards/', '/analytics-preferences/'] as const;

export function staticPage(pathname: string): boolean {
  const base = stripLocale(pathname);
  return STATIC_PAGES.some(page => base === page || base === page.slice(0, -1) || base === `${page}index.html`);
}
