import { describe, expect, it } from 'vitest';
import { handleAdminStatus, handleDream } from './dream.server';
import { issueSession } from '../interactions/session.server';
import type { InteractionsEnv } from '../interactions/http.server';

const origin = 'https://70ki8suda.com';
const env: InteractionsEnv = { INTERACTIONS_SESSION_KEY: 'k'.repeat(40), ADMIN_GITHUB_ID: '42' };
const get = (path: string, cookie?: string, method = 'GET') => new Request(origin + path, { method, headers: cookie ? { Cookie: cookie } : {} });
const owner = async () => `__Host-kn_editor=${await issueSession(env.INTERACTIONS_SESSION_KEY!, 'github:42', Date.now())}`;

describe('dream deck', () => {
  it('is invisible without the owner session: every page and image is the same uncached 404', async () => {
    const stranger = `__Host-kn_editor=${await issueSession(env.INTERACTIONS_SESSION_KEY!, 'github:7', Date.now())}`;
    for (const path of ['/dream-cards/', '/dream-cards', '/dream-cards/index.html', '/en/dream-cards/', '/images/dream/future-room.webp', '/images/dream/nothing.webp']) {
      for (const cookie of [undefined, stranger, '__Host-kn_editor=v1.1.forged', 'lang=en']) {
        const r = (await handleDream(get(path, cookie), env))!;
        expect(r.status, `${path} ${cookie}`).toBe(404);
        expect(r.headers.get('cache-control')).toBe('private, no-store');
        expect(await r.text()).toBe('Not found');
      }
    }
    // Misconfiguration fails closed.
    expect((await handleDream(get('/dream-cards/', await owner()), {}))!.status).toBe(404);
  });

  it('serves both languages and the illustration to the owner, privately', async () => {
    const cookie = await owner();
    const ja = (await handleDream(get('/dream-cards/', cookie), env))!;
    expect(ja.status).toBe(200);
    expect(ja.headers.get('cache-control')).toBe('private, no-store');
    expect(ja.headers.get('vary')).toBe('Cookie');
    expect(await ja.text()).toContain('<html lang="ja"');
    expect(await (await handleDream(get('/en/dream-cards/', cookie), env))!.text()).toContain('<html lang="en"');
    const img = (await handleDream(get('/images/dream/future-room-960.webp', cookie), env))!;
    expect(img.headers.get('content-type')).toBe('image/webp');
    const bytes = new Uint8Array(await img.arrayBuffer());
    expect(String.fromCharCode(...bytes.slice(8, 12))).toBe('WEBP');
    const moved = (await handleDream(get('/en/dream-cards?x=1', cookie), env))!;
    expect(moved.status).toBe(308);
    expect(moved.headers.get('location')).toBe('/en/dream-cards/?x=1');
  });

  it('leaves other paths alone and refuses writes', async () => {
    for (const path of ['/life-cards/', '/images/future/garden-city.webp', '/dream', '/en/life-cards/']) expect(await handleDream(get(path), env)).toBeNull();
    expect((await handleDream(get('/dream-cards/', await owner(), 'POST'), env))!.status).toBe(404);
  });

  it('reports admin status without caching', async () => {
    expect(await handleAdminStatus(get('/auth/admin/statusx'), env)).toBeNull();
    const out = (await handleAdminStatus(get('/auth/admin/status'), env))!;
    expect(await out.json()).toEqual({ admin: false });
    expect(out.headers.get('cache-control')).toBe('private, no-store');
    expect(await (await handleAdminStatus(get('/auth/admin/status', await owner()), env))!.json()).toEqual({ admin: true });
  });
});
