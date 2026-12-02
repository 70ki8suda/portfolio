import { expect, test, type Page } from '@playwright/test';

// The dev server pins the visitor's country from X-Dev-Country (dev-only; production reads request.cf.country).
const us = { 'X-Dev-Country': 'US' };
const jp = { 'X-Dev-Country': 'JP' };
const noRedirect = { maxRedirects: 0 };

function watchHydration(page: Page) {
  const errors: string[] = [];
  page.on('console', m => { if (m.type() === 'error' && /hydrat|did not match|server rendered/i.test(m.text())) errors.push(m.text()); });
  page.on('pageerror', e => errors.push(e.message));
  return errors;
}

test.describe('first-visit language routing', () => {
  test('a first US visit goes to English with the query intact, uncached', async ({ request }) => {
    const r = await request.get('/knowdes?tag=fixture&category=engineering', { headers: us, ...noRedirect });
    expect(r.status()).toBe(302);
    expect(r.headers().location).toBe('/en/knowdes?tag=fixture&category=engineering');
    expect(r.headers()['cache-control']).toBe('no-store');
    expect((await request.get('/', { headers: us, ...noRedirect })).headers().location).toBe('/en');
  });
  test('non-US, unknown country and English URLs are served as they are', async ({ request }) => {
    expect((await request.get('/knowdes', { headers: jp, ...noRedirect })).status()).toBe(200);
    expect((await request.get('/knowdes', noRedirect)).status()).toBe(200);
    for (const headers of [us, jp, {}]) expect((await request.get('/en/knowdes', { headers, ...noRedirect })).status()).toBe(200);
  });
  test('APIs, auth, server functions and assets are never redirected', async ({ request }) => {
    for (const path of ['/api/music', '/auth/admin/login', '/paragraph-graph.json', '/graph-view.json'])
      expect((await request.get(path, { headers: us, ...noRedirect })).status(), path).not.toBe(302);
  });
  test('?lang= remembers the choice, and the choice beats the country', async ({ request }) => {
    const ja = await request.get('/en/knowdes?lang=ja&tag=x', { headers: us, ...noRedirect });
    expect(ja.status()).toBe(302);
    expect(ja.headers().location).toBe('/knowdes?tag=x');
    expect(ja.headers()['set-cookie']).toMatch(/^lang=ja;/);
    expect((await request.get('/knowdes', { headers: { ...us, Cookie: 'lang=ja' }, ...noRedirect })).status()).toBe(200);
    const en = await request.get('/knowdes', { headers: { ...jp, Cookie: 'lang=en' }, ...noRedirect });
    expect(en.headers().location).toBe('/en/knowdes');
  });
  test('legacy /en/blog URLs keep their language', async ({ request }) => {
    const r = await request.get('/en/blog/fixture-video-part-1?x=1', noRedirect);
    expect(r.status()).toBe(301);
    expect(r.headers().location).toBe('/en/knowdes/fixture-video-part-1?x=1');
  });
});

test('the switcher moves between languages, keeps the page and sticks', async ({ page, context }) => {
  const errors = watchHydration(page);
  await page.goto('/knowdes?tag=fixture');
  await expect(page.getByRole('link', { name: '記事', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'English', exact: true }).first().click();
  await expect(page).toHaveURL(/\/en\/knowdes\?tag=fixture$/);
  await expect(page.getByRole('link', { name: 'Articles', exact: true })).toBeVisible();
  expect((await context.cookies()).find(c => c.name === 'lang')?.value).toBe('en');
  // In-app navigation stays in English.
  await page.getByRole('link', { name: 'List', exact: true }).click();
  await expect(page).toHaveURL(/\/en\/knowdes/);
  // The remembered choice now sends a Japanese URL to English…
  await page.goto('/knowdes');
  await expect(page).toHaveURL(/\/en\/knowdes$/);
  // …until the reader picks Japanese, which then holds even for a US visitor.
  await page.getByRole('link', { name: '日本語', exact: true }).first().click();
  await expect(page).toHaveURL(/\/knowdes$/);
  await page.setExtraHTTPHeaders({ ...us, 'X-Site-QA': '1' });
  await page.goto('/knowdes');
  await expect(page).toHaveURL(/127\.0\.0\.1:\d+\/knowdes$/);
  await expect(page.getByRole('link', { name: '記事', exact: true })).toBeVisible();
  expect(errors, errors.join('\n---\n').slice(0, 3000)).toEqual([]);
});

test('a translated article keeps the Japanese paragraph identities', async ({ page, request }) => {
  const errors = watchHydration(page);
  const jaHtml = await (await request.get('/knowdes/fixture-video-part-1')).text();
  const jaIds = [...jaHtml.matchAll(/<p id="(p-[0-9a-f]{16}[^"]*)"/g)].map(m => m[1]);
  expect(jaIds.length).toBeGreaterThan(0);
  await page.goto('/en/knowdes/fixture-video-part-1');
  await expect(page.getByRole('heading', { level: 1, name: 'Test: Video explainer part 1' })).toBeVisible();
  await expect(page.locator('article[lang="en"]')).toBeVisible();
  expect(await page.locator('article p[id^="p-"]').evaluateAll(ps => ps.map(p => p.id))).toEqual(jaIds);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://70ki8suda.com/en/knowdes/fixture-video-part-1');
  await expect(page.locator('link[rel="alternate"][hreflang="ja"]')).toHaveAttribute('href', 'https://70ki8suda.com/knowdes/fixture-video-part-1');
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'en_US');
  await expect(page.getByText('Series / ')).toContainText('Test series');
  // Japanese offsets are never applied to English text; the way to mark or quote is the original.
  await expect(page.getByRole('link', { name: 'Comment or mark on the Japanese original' })).toHaveAttribute('href', '/knowdes/fixture-video-part-1?lang=ja');
  expect(errors, errors.join('\n---\n').slice(0, 3000)).toEqual([]);
});

test('an untranslated or stale article shows the original, says so, and stays canonical in Japanese', async ({ page }) => {
  await page.goto('/en/knowdes/fixture-video-part-2');
  await expect(page.getByRole('note')).toContainText('not yet available in English');
  await expect(page.locator('article[lang="ja"]')).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://70ki8suda.com/knowdes/fixture-video-part-2');
  await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveCount(0);
  await page.goto('/en/knowdes');
  await expect(page.locator('article[lang="ja"]', { hasText: 'テスト用：動画解説 第2回' }).getByText('Japanese only')).toBeVisible();
});

test('English 404 and the Japanese page around it', async ({ request }) => {
  const en = await request.get('/en/nowhere');
  expect(en.status()).toBe(404);
  const html = await en.text();
  expect(html).toContain('href="/en/knowdes"');
  expect(html).toContain('Browse KNo(w)des');
  const ja = await request.get('/nowhere');
  expect(await ja.text()).toContain('href="/knowdes"');
});

test('music privacy has an English page with alternates', async ({ request }) => {
  const html = await (await request.get('/en/music-privacy')).text();
  expect(html).toContain('<html lang="en"');
  expect(html).toMatch(/hreflang="ja"[^>]*href="https:\/\/70ki8suda\.com\/music-privacy"|href="https:\/\/70ki8suda\.com\/music-privacy"[^>]*hreflang="ja"/);
});

test('admin login from an English page returns to it, and the editor is sent to the original to mark', async ({ page }) => {
  test.skip(process.env.INTERACTIONS_FIXTURE_ADMIN !== '1', 'needs INTERACTIONS_FIXTURE_ADMIN=1');
  const path = '/en/knowdes/fixture-video-part-1';
  await page.goto(path);
  const link = page.locator('footer [data-admin-login]');
  await expect(link).toHaveText('Admin login');
  await link.click();
  await expect(page).toHaveURL(new RegExp(path + '$'));
  await expect(page.locator('[data-editor-mode]')).toBeVisible();
  // Markers are never placed on English text; the editor is pointed at the Japanese page.
  await expect(page.locator('[data-marker-action]')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Mark on the Japanese original', exact: true })).toHaveAttribute('href', '/knowdes/fixture-video-part-1?lang=ja');
  // An off-site or unknown next is refused back to the default.
  await page.goto('/auth/admin/login?next=%2F%2Fevil.test%2Fx');
  await expect(page).toHaveURL(/127\.0\.0\.1:\d+\/knowdes$/);
});
