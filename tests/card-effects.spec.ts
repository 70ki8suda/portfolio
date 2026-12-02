import { expect, test, type Cookie, type Page } from '@playwright/test';

const pages = [{ path: '/dream-cards/', deck: 'deck-dream', draw: '行動カードを引く ↗', list: '12枚の一覧' }, { path: '/life-cards/', deck: 'deck-life', draw: '今月の一枚を引く ↗', list: '' }];
// The dream deck is owner-only. Its cases sign in first with the local fixture admin (a dev server started with
// INTERACTIONS_FIXTURE_ADMIN=1) and are skipped without it.
let session: Cookie | undefined;
async function open(page: Page, path: string) {
  if (path.includes('/dream-cards')) {
    test.skip(process.env.INTERACTIONS_FIXTURE_ADMIN !== '1', 'owner-only: needs INTERACTIONS_FIXTURE_ADMIN=1');
    // Signs in once per worker (login is rate-limited) through the request API, which shares the page's cookie
    // jar and renders nothing, then hands the same session to every later context.
    if (!session) {
      const r = await page.request.get('/auth/admin/login?next=/knowdes', { maxRedirects: 0 });
      expect(r.status()).toBe(303);
      session = (await page.context().cookies()).find(c => c.name === '__Host-kn_editor');
      expect(session).toBeTruthy();
    } else await page.context().addCookies([session]);
  }
  return page.goto(path);
}
/** Records every effect canvas and opening class the page ever shows. */
const watch = (page: Page) => page.addInitScript(() => {
  const seen = { canvases: 0, opening: 0 }; Object.assign(window, { fxSeen: seen });
  new MutationObserver(list => list.forEach(m => {
    m.addedNodes.forEach(n => { if (n instanceof HTMLCanvasElement && n.classList.contains('fx-sweep')) seen.canvases++; });
    if (m.type === 'attributes' && (m.target as HTMLElement).classList.contains('is-opening')) seen.opening++;
  })).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
});
const seen = (page: Page) => page.evaluate(() => (window as unknown as { fxSeen: { canvases: number; opening: number } }).fxSeen);

for (const { path, deck, draw } of pages) {
  test(`${path}: drawing a card still works, with a short rise and one pass of light that cleans up after itself`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' }); await watch(page); const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
    await open(page, path);
    const counter = page.locator('#counter'), before = await counter.textContent();
    await expect(page.locator('#card-front')).toHaveAttribute('data-deck', deck);
    await page.getByRole('button', { name: draw }).click();
    await expect(counter).not.toHaveText(before!);
    await expect.poll(async () => (await seen(page)).canvases).toBe(1);
    expect((await seen(page)).opening).toBeGreaterThan(0);
    // The light is temporary: no canvas and no animation class are left on the card.
    await expect(page.locator('canvas.fx-sweep')).toHaveCount(0, { timeout: 15_000 });
    await expect(page.locator('.is-opening')).toHaveCount(0, { timeout: 15_000 });
    // Drawing again while the light is still running replaces it instead of stacking another.
    await page.getByRole('button', { name: draw }).click(); await page.getByRole('button', { name: draw }).click();
    expect(await page.locator('canvas.fx-sweep').count()).toBeLessThanOrEqual(1);
    await expect(page.locator('canvas.fx-sweep')).toHaveCount(0, { timeout: 15_000 });
    expect(errors).toEqual([]);
  });

  test(`${path}: reduced motion and missing WebGL leave the cards exactly as they were`, async ({ browser }) => {
    for (const mode of ['reduced', 'no-webgl'] as const) {
      const context = await browser.newContext({ reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference' }), page = await context.newPage();
      await watch(page);
      if (mode === 'no-webgl') await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = (() => null) as never; });
      await open(page, path);
      const counter = page.locator('#counter'), before = await counter.textContent();
      await page.getByRole('button', { name: draw }).click();
      await expect(counter).not.toHaveText(before!);
      await expect(page.locator('canvas.fx-sweep')).toHaveCount(0, { timeout: 15_000 });
      if (mode === 'reduced') { expect(await seen(page)).toEqual({ canvases: 0, opening: 0 }); expect(await page.locator('#card-front .tarot').evaluate(el => getComputedStyle(el).transform)).toBe('none'); }
      await expect(page.locator('#card-front .tarot')).toBeVisible();
      await context.close();
    }
  });

  test(`${path}: a mouse tips the card and lights it; touch does not need it`, async ({ browser }) => {
    const desktop = await browser.newContext({ reducedMotion: 'no-preference' }), page = await desktop.newPage();
    await open(page, path);
    const card = page.locator('#card-front .tarot'), box = (await card.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.3);
    await expect.poll(() => card.evaluate(el => [el.style.getPropertyValue('--tilt-y') !== '', el.style.getPropertyValue('--glow')])).toEqual([true, '1']);
    expect(Math.abs(parseFloat(await card.evaluate(el => el.style.getPropertyValue('--tilt-y'))))).toBeLessThanOrEqual(4.5);
    await page.mouse.move(2, 2);
    await expect.poll(() => card.evaluate(el => el.style.getPropertyValue('--tilt-y'))).toBe('');
    await desktop.close();
    const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'no-preference' }), touch = await phone.newPage();
    await open(touch, path);
    const counter = touch.locator('#counter'), before = await counter.textContent();
    await touch.getByRole('button', { name: draw }).tap();
    await expect(counter).not.toHaveText(before!);
    expect(await touch.locator('#card-front .tarot').evaluate(el => el.style.getPropertyValue('--tilt-y'))).toBe('');
    expect(await touch.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await phone.close();
  });
}

test('choosing from the dream list opens that card in the reader, as before', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' }); await open(page, '/dream-cards/');
  await page.getByRole('button', { name: '12枚の一覧' }).click();
  await page.locator('.mini').nth(3).click();
  await expect(page.locator('#reading')).toBeVisible(); await expect(page.locator('#all')).toBeHidden();
  await expect(page.locator('#counter')).toContainText('4 / 12');
  await expect(page.locator('#card-detail')).toBeFocused();
  expect(await page.locator('.mini .tarot').nth(3).evaluate((el: HTMLElement) => el.style.viewTransitionName)).toBe('');
  // The dream card's own illustration and text are untouched.
  await page.getByRole('button', { name: '夢を読む' }).click();
  await expect(page.locator('.dream-art img')).toBeVisible(); await expect(page.locator('#card-detail .approved-text')).toHaveCount(9);
});

test('a visitor who is not the owner sees no dream deck anywhere', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.locator('a[href="/life-cards/"]')).toBeVisible();
  await page.waitForResponse(r => r.url().endsWith('/auth/admin/status')).catch(() => {});
  await expect(page.locator('a[href*="dream-cards"]')).toHaveCount(0);
  for (const path of ['/dream-cards/', '/dream-cards', '/dream-cards/index.html', '/en/dream-cards/', '/images/dream/future-room.webp', '/images/dream/future-room-960.webp']) {
    const r = await request.get(path, { maxRedirects: 0 });
    expect(r.status(), path).toBe(404);
    expect(r.headers()['cache-control'], path).toBe('private, no-store');
    expect(await r.text(), path).toBe('Not found');
  }
  const html = await (await request.get('/')).text();
  expect(html).not.toContain('dream-cards');
});

test('the home card links lead to the card pages and back, each paired with its large card', async ({ page }) => {
  await open(page, '/dream-cards/');
  await page.emulateMedia({ reducedMotion: 'no-preference' }); await page.goto('/');
  const link = page.locator('a[href="/dream-cards/"]');
  expect(await link.evaluate(el => getComputedStyle(el).viewTransitionName)).toBe('deck-dream');
  expect(await page.locator('a[href="/life-cards/"]').evaluate(el => getComputedStyle(el).viewTransitionName)).toBe('deck-life');
  await link.click(); await expect(page).toHaveURL(/\/dream-cards\/$/);
  expect(await page.locator('#card-front .tarot').evaluate(el => getComputedStyle(el).viewTransitionName)).toBe('deck-dream');
  await page.goBack(); await expect(page).toHaveURL(/\/$/); await expect(page.locator('a[href="/dream-cards/"]')).toBeVisible();
  await page.goForward(); await expect(page).toHaveURL(/\/dream-cards\/$/); await expect(page.locator('#card-front .tarot')).toBeVisible();
  // A direct visit works without having come from the home page.
  await page.goto('/life-cards/'); await expect(page.locator('#card-front .tarot')).toBeVisible();
});

// Choosing the last card of a list far down the page must land at the top of the page, on that card.
for (const path of ['/dream-cards/', '/life-cards/'])
  for (const mode of ['morph', 'no-view-transition', 'reduced'] as const)
    for (const width of [390, 1280])
      test(`${path}: the last card chosen from the list opens at the top of the page (${mode}, ${width})`, async ({ browser }) => {
        const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 800 }, hasTouch: width === 390, isMobile: width === 390, reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference' }), page = await context.newPage();
        if (mode === 'no-view-transition') await page.addInitScript(() => { delete (Document.prototype as { startViewTransition?: unknown }).startViewTransition; });
        await open(page, path);
        await page.locator('[data-view=all]').click();
        const last = page.locator('.mini').last(), label = (await last.getAttribute('aria-label'))!.replace(/を読む$/, '');
        await last.scrollIntoViewIfNeeded();
        expect(await page.evaluate(() => scrollY)).toBeGreaterThan(200);
        width === 390 ? await last.tap() : await last.click();
        await expect(page.locator('#card-front .tarot')).toBeVisible();
        await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
        // It stays there once any transition has finished, and the reader shows the chosen card.
        await page.waitForTimeout(900); expect(await page.evaluate(() => scrollY)).toBe(0);
        const total = await page.locator('.mini').count();
        await expect(page.locator('#counter')).toHaveText(new RegExp(`/ ${total}$`));
        await expect(page.locator('#card-detail')).toContainText(label.slice(0, 6));
        await context.close();
      });

// Every way of opening a card ends at the top of the page, with or without motion.
const openers: { path: string; name: string; control: string; prepare?: string }[] = [
  { path: '/dream-cards/', name: 'draw', control: '#draw' },
  { path: '/dream-cards/', name: 'next', control: '#next' },
  { path: '/dream-cards/', name: 'previous', control: '#previous' },
  { path: '/dream-cards/', name: 'read the dream', control: '#dream', prepare: '#next' },
  { path: '/life-cards/', name: 'draw', control: '#draw' },
  { path: '/life-cards/', name: 'next', control: '#next' },
  { path: '/life-cards/', name: 'previous', control: '#previous' },
  { path: '/life-cards/', name: 'path choice', control: '#year .choice button >> nth=1', prepare: '[data-view=year]' },
];
for (const { path, name, control, prepare } of openers)
  for (const reduced of [false, true])
    for (const width of [390, 1280])
      test(`${path}: "${name}" opens the card at the top of the page (${reduced ? 'reduced' : 'motion'}, ${width})`, async ({ browser }) => {
        const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 600 }, hasTouch: width === 390, isMobile: width === 390, reducedMotion: reduced ? 'reduce' : 'no-preference' }), page = await context.newPage();
        await open(page, path);
        // A first visit is left where the browser put it.
        expect(await page.evaluate(() => scrollY)).toBe(0);
        if (prepare) { await page.locator(prepare).click(); await page.waitForTimeout(700); }
        const button = page.locator(control), shownBefore = await page.locator('#counter').textContent();
        // Put the control somewhere down the page: at the bottom edge of the screen if it is far down, else scrolled a little.
        await button.evaluate(el => { el.scrollIntoView({ block: 'end', behavior: 'instant' }); if (scrollY === 0) scrollTo({ top: Math.max(40, el.getBoundingClientRect().top - 80), behavior: 'instant' }); });
        const before = await page.evaluate(() => scrollY); expect(before).toBeGreaterThan(0);
        await expect(button).toBeInViewport();
        width === 390 ? await button.tap() : await button.click();
        await expect(page.locator('#reading')).toBeVisible();
        if (name !== 'path choice') await expect(page.locator('#counter')).not.toHaveText(shownBefore!);
        await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
        await page.waitForTimeout(900); expect(await page.evaluate(() => scrollY)).toBe(0);
        await context.close();
      });

test('revisiting a card page is not scrolled by the page itself', async ({ page }) => {
  for (const path of ['/dream-cards/', '/life-cards/']) {
    const moved: number[] = [];
    await page.exposeFunction(`noteScroll${path.length}`, (y: number) => moved.push(y)).catch(() => undefined);
    await page.addInitScript(name => { const real = window.scrollTo; window.scrollTo = function (...a: unknown[]) { (window as unknown as Record<string, (y: number) => void>)[name]?.(1); return (real as (...x: unknown[]) => void).apply(window, a); } as typeof window.scrollTo; }, `noteScroll${path.length}`);
    await open(page, path); await page.waitForTimeout(400);
    expect(moved).toEqual([]);
  }
});
