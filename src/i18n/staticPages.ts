import { stripLocale } from './locale';

/** Hand-written HTML pages in `public/` (Japanese) and `public/en/` (English). Keep in step with wrangler `run_worker_first`. */
export const STATIC_PAGES = ['/life-cards/', '/dream-cards/', '/analytics-preferences/'] as const;

export function staticPage(pathname: string): boolean {
  const base = stripLocale(pathname);
  return STATIC_PAGES.some(page => base === page || base === page.slice(0, -1) || base === `${page}index.html`);
}
