import ja from '../../private/dream-cards/ja.html?raw';
import en from '../../private/dream-cards/en.html?raw';
import room from '../../private/dream-cards/images/future-room.webp?inline';
import room960 from '../../private/dream-cards/images/future-room-960.webp?inline';
import { isAdminRequest, type InteractionsEnv } from '../interactions/http.server';

/**
 * The dream deck is personal: only the signed-in owner may see it. Its pages and illustration are not static
 * assets at all (they live outside public/ and are bundled into the Worker), so no asset route, direct URL,
 * translated file or cache can serve them without this check.
 */
const PAGES: Record<string, string> = { '/dream-cards/': ja, '/en/dream-cards/': en };
const IMAGES: Record<string, string> = { '/images/dream/future-room.webp': room, '/images/dream/future-room-960.webp': room960 };

// Shared caches must never keep a copy, and the answer depends on the session cookie.
const PRIVATE = { 'Cache-Control': 'private, no-store', Vary: 'Cookie', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin' };
// One indistinguishable answer for "not signed in" and "no such page".
const notFound = () => new Response('Not found', { status: 404, headers: { ...PRIVATE, 'Content-Type': 'text/plain; charset=utf-8' } });

function pagePath(pathname: string) {
  const m = /^(\/en)?\/dream-cards(\/|\/index\.html)?$/.exec(pathname);
  return m ? `${m[1] ?? ''}/dream-cards/` : undefined;
}

function decodeDataUrl(url: string) {
  const comma = url.indexOf(',');
  const bytes = Uint8Array.from(atob(url.slice(comma + 1)), c => c.charCodeAt(0));
  return { type: url.slice(5, url.indexOf(';')), bytes };
}

/** Null for every path it does not own. */
export async function handleDream(request: Request, env: InteractionsEnv, isAdmin = isAdminRequest): Promise<Response | null> {
  const url = new URL(request.url);
  const page = pagePath(url.pathname);
  const image = IMAGES[url.pathname];
  if (!page && !image && !url.pathname.startsWith('/images/dream/')) return null;
  if (request.method !== 'GET' && request.method !== 'HEAD') return notFound();
  if (!await isAdmin(request, env)) return notFound();
  if (page) {
    // `/dream-cards` and `/dream-cards/index.html` resolve to the canonical slash form, as the asset server did.
    if (url.pathname !== page) return new Response(null, { status: 308, headers: { ...PRIVATE, Location: page + url.search } });
    return new Response(request.method === 'HEAD' ? null : PAGES[page], { headers: { ...PRIVATE, 'Content-Type': 'text/html; charset=utf-8' } });
  }
  if (!image) return notFound();
  const { type, bytes } = decodeDataUrl(image);
  return new Response(request.method === 'HEAD' ? null : bytes, { headers: { ...PRIVATE, 'Content-Type': type } });
}

/** `{admin}` for the page chrome (the home deck link). Never cached; reveals nothing but the caller's own state. */
export async function handleAdminStatus(request: Request, env: InteractionsEnv, isAdmin = isAdminRequest): Promise<Response | null> {
  if (new URL(request.url).pathname !== '/auth/admin/status') return null;
  const admin = request.method === 'GET' && await isAdmin(request, env);
  return new Response(JSON.stringify({ admin }), { headers: { ...PRIVATE, 'Content-Type': 'application/json; charset=utf-8' } });
}
