import { describe, expect, it } from 'vitest';
import { alternatePaths, localeFromPath, localizePath, stripLocale } from './locale';
import { localeRedirect, LOCALE_COOKIE } from './redirect.server';

describe('locale paths', () => {
  it('reads the locale only from an /en path segment', () => {
    expect(localeFromPath('/')).toBe('ja');
    expect(localeFromPath('/knowdes/plurality')).toBe('ja');
    expect(localeFromPath('/en')).toBe('en');
    expect(localeFromPath('/en/')).toBe('en');
    expect(localeFromPath('/en/knowdes')).toBe('en');
    expect(localeFromPath('/english')).toBe('ja');
    expect(localeFromPath('/enx/knowdes')).toBe('ja');
  });
  it('strips and adds the prefix symmetrically', () => {
    expect(stripLocale('/en')).toBe('/');
    expect(stripLocale('/en/')).toBe('/');
    expect(stripLocale('/en/knowdes/x')).toBe('/knowdes/x');
    expect(stripLocale('/knowdes')).toBe('/knowdes');
    expect(localizePath('/', 'en')).toBe('/en');
    expect(localizePath('/knowdes/x', 'en')).toBe('/en/knowdes/x');
    expect(localizePath('/en/knowdes/x', 'en')).toBe('/en/knowdes/x');
    expect(localizePath('/en/knowdes/x', 'ja')).toBe('/knowdes/x');
    expect(localizePath('/life-cards/', 'en')).toBe('/en/life-cards/');
  });
  it('keeps query and hash when localizing a full href', () => {
    expect(localizePath('/knowdes?tag=%E4%BB%8F%E6%95%99&view=graph#p-1', 'en')).toBe('/en/knowdes?tag=%E4%BB%8F%E6%95%99&view=graph#p-1');
    expect(localizePath('/en?x=1', 'ja')).toBe('/?x=1');
  });
  it('lists both alternates', () => {
    expect(alternatePaths('/en/knowdes/x')).toEqual({ ja: '/knowdes/x', en: '/en/knowdes/x' });
  });
});

const origin = 'https://70ki8suda.com';
const req = (path: string, init: { country?: string; cookie?: string; method?: string; dest?: string; ua?: string } = {}) => {
  const headers = new Headers();
  if (init.cookie) headers.set('Cookie', init.cookie);
  if (init.dest) headers.set('Sec-Fetch-Dest', init.dest);
  if (init.ua) headers.set('User-Agent', init.ua);
  const request = new Request(origin + path, { method: init.method ?? 'GET', headers });
  return { request, country: init.country };
};
const redirect = (path: string, init: Parameters<typeof req>[1] & { verifiedBot?: boolean } = {}) => {
  const { request, country } = req(path, init);
  return localeRedirect(request, country, init.verifiedBot);
};

describe('locale redirect', () => {
  it('sends a first US visit to English with query intact and uncached', () => {
    const r = redirect('/knowdes/plurality?tag=a&tag=b', { country: 'US', dest: 'document' })!;
    expect(r.status).toBe(302);
    expect(r.headers.get('Location')).toBe('/en/knowdes/plurality?tag=a&tag=b');
    expect(r.headers.get('Cache-Control')).toBe('no-store');
    expect(r.headers.get('Vary')).toContain('Cookie');
    expect(redirect('/', { country: 'US' })!.headers.get('Location')).toBe('/en');
    expect(redirect('/life-cards/', { country: 'US' })!.headers.get('Location')).toBe('/en/life-cards/');
  });
  it('leaves non-US, unknown country and English URLs alone', () => {
    expect(redirect('/knowdes', { country: 'JP' })).toBeNull();
    expect(redirect('/knowdes', {})).toBeNull();
    expect(redirect('/knowdes', { country: 'XX' })).toBeNull();
    for (const country of ['US', 'JP', undefined]) {
      for (const cookie of [undefined, `${LOCALE_COOKIE}=ja`, `${LOCALE_COOKIE}=en`]) {
        expect(redirect('/en/knowdes', { country, cookie })).toBeNull();
        expect(redirect('/en', { country, cookie })).toBeNull();
      }
    }
  });
  it('honours a manual choice over the country', () => {
    expect(redirect('/knowdes', { country: 'US', cookie: `a=1; ${LOCALE_COOKIE}=ja` })).toBeNull();
    const r = redirect('/knowdes?x=1', { country: 'JP', cookie: `${LOCALE_COOKIE}=en` })!;
    expect(r.status).toBe(302);
    expect(r.headers.get('Location')).toBe('/en/knowdes?x=1');
    // An unknown value is no choice at all.
    expect(redirect('/knowdes', { country: 'JP', cookie: `${LOCALE_COOKIE}=fr` })).toBeNull();
    expect(redirect('/knowdes', { country: 'US', cookie: `${LOCALE_COOKIE}=fr` })!.status).toBe(302);
  });
  it('never redirects APIs, auth, admin, assets, server functions, non-documents or writes', () => {
    for (const path of ['/api/music', '/api/article/x/like', '/auth/admin/callback?code=1&state=2', '/admin/music', '/admin/music/callback',
      '/_serverFn/abc', '/assets/index-abc.js', '/paragraph-graph.json', '/og/first-visual.jpg', '/fx/cards.css', '/images/dream/future-room.webp',
      '/blog/old', '/music-privacy.txt', '/favicon.ico', '/robots.txt', '/sitemap.xml']) {
      expect(redirect(path, { country: 'US' }), path).toBeNull();
    }
    expect(redirect('/knowdes', { country: 'US', method: 'POST' })).toBeNull();
    expect(redirect('/knowdes', { country: 'US', dest: 'empty' })).toBeNull();
    expect(redirect('/knowdes', { country: 'US', dest: 'iframe' })).toBeNull();
    expect(redirect('/knowdes', { country: 'US', method: 'HEAD' })!.status).toBe(302);
  });
  it('lets crawlers index both languages through hreflang', () => {
    expect(redirect('/knowdes', { country: 'US', ua: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' })).toBeNull();
    expect(redirect('/knowdes', { country: 'US', ua: 'Mozilla/5.0 (compatible; bingbot/2.0)' })).toBeNull();
  });
  it('prefers Cloudflare verified-bot status over the User-Agent', () => {
    expect(redirect('/knowdes', { country: 'US', verifiedBot: true })).toBeNull();
    expect(redirect('/knowdes', { country: 'US', verifiedBot: false, ua: 'fakebot' })!.status).toBe(302);
  });
  it('treats ?lang= as an explicit choice: remembers it and drops it from the URL', () => {
    const ja = redirect('/en/knowdes/x?lang=ja&tag=a', { country: 'US' })!;
    expect(ja.headers.get('Location')).toBe('/knowdes/x?tag=a');
    expect(ja.headers.get('Set-Cookie')).toMatch(/^lang=ja; Path=\/; Max-Age=\d+; SameSite=Lax; Secure$/);
    expect(ja.headers.get('Cache-Control')).toBe('no-store');
    expect(redirect('/knowdes?lang=en', { country: 'JP' })!.headers.get('Location')).toBe('/en/knowdes');
    expect(redirect('/?lang=en')!.headers.get('Location')).toBe('/en');
    const bad = redirect('/en/knowdes?lang=fr', { country: 'JP' })!;
    expect(bad.headers.get('Location')).toBe('/en/knowdes');
    expect(bad.headers.get('Set-Cookie')).toBeNull();
    // After the choice the clean URL is stable: no further redirect for either language.
    expect(redirect('/knowdes/x?tag=a', { country: 'US', cookie: 'lang=ja' })).toBeNull();
    expect(redirect('/en/knowdes', { country: 'JP', cookie: 'lang=en' })).toBeNull();
  });
});

import { staticPage } from './staticPages';
describe('static pages', () => {
  it('recognises both languages and nothing else', () => {
    for (const p of ['/life-cards/', '/life-cards', '/en/life-cards/', '/en/dream-cards/index.html', '/analytics-preferences/']) expect(staticPage(p), p).toBe(true);
    for (const p of ['/', '/en', '/knowdes', '/life-cards/x', '/en/knowdes/life-cards']) expect(staticPage(p), p).toBe(false);
  });
});

import { switchHref } from './locale';
describe('switchHref', () => {
  it('targets the other language, keeps query and hash, and replaces any lang', () => {
    expect(switchHref('/knowdes/x?tag=a#p-1', 'en')).toBe('/en/knowdes/x?tag=a&lang=en#p-1');
    expect(switchHref('/en?lang=en', 'ja')).toBe('/?lang=ja');
    expect(switchHref('/en/knowdes', 'ja')).toBe('/knowdes?lang=ja');
  });
});
