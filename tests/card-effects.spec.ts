import { expect, test, type Cookie, type Page } from '@playwright/test';

const pages = [{ path: '/dream-cards/', deck: 'deck-dream', draw: '行動カードを引く ↗', list: '12枚の一覧' }, { path: '/life-cards/', deck: 'deck-life', draw: '一枚を引く ↗', list: '' }];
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
  const response = await page.goto(path);
  // The life deck opens on today's three; these cases are about the one-card reader, a tab away.
  if (path.includes('/life-cards')) await page.locator('[data-view=reading]').click();
  return response;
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
  await expect(page.locator('a[href="/life-cards/?draw=1"]')).toBeVisible();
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
  await page.addInitScript(() => {
    if (location.search === '?draw=1') Math.random = () => 0.5;
  });
  await open(page, '/dream-cards/');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await homeReady(page, '/');
  const link = page.locator('a[href="/dream-cards/?draw=1"]');
  expect(await link.evaluate(el => getComputedStyle(el).viewTransitionName)).toBe('deck-dream');
  expect(await page.locator('a[href="/life-cards/?draw=1"]').evaluate(el => getComputedStyle(el).viewTransitionName)).toBe('deck-life');
  await link.click(); await expect(page).toHaveURL(/\/dream-cards\/\?draw=1$/);
  await expect(page.locator('#counter')).toContainText('7 / 12');
  expect(await page.locator('#card-front .tarot').evaluate(el => getComputedStyle(el).viewTransitionName)).toBe('deck-dream');
  await page.goBack(); await expect(page).toHaveURL(/\/$/); await expect(link).toBeVisible();
  await page.goForward(); await expect(page).toHaveURL(/\/dream-cards\/\?draw=1$/); await expect(page.locator('#card-front .tarot')).toBeVisible();
  // A direct visit works without having come from the home page: the life deck opens on today's three.
  await page.goto('/life-cards/'); await expect(page.getByRole('button', { name: '今日の三枚を引く' })).toBeVisible();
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

// --- Leaving the home page for a deck: the site's VFX-JS shader dissolves the page around the card, then the card page loads. ---
/** Logs page-transition phases into sessionStorage, which survives the document change within the tab. */
const logTransitions = (page: Page) => page.addInitScript(() => {
  addEventListener('pagetransition', e => {
    const log = JSON.parse(sessionStorage.getItem('fx-log') ?? '[]'); const d = (e as CustomEvent<{ phase: string; reason?: string }>).detail; log.push(d.phase); if (d.reason) sessionStorage.setItem('fx-reason', d.reason);
    sessionStorage.setItem('fx-log', JSON.stringify(log));
  });
});
const transitionLog = (page: Page) => page.evaluate(() => JSON.parse(sessionStorage.getItem('fx-log') ?? '[]') as string[]);
async function homeReady(page: Page, path: string) {
  // The test GPU is software (SwiftShader): the home page's live WebGL art starves every frame, and the deck link rightly
  // goes without the effect on a page that busy. Those two decorative canvases get no WebGL here (they have plain
  // fallbacks), which leaves the page about as light as on a real GPU; VFX-JS keeps its context.
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      return /webgl/.test(kind) && (this.dataset.testid === 'fluid-canvas' || this.hasAttribute('data-flower-field')) ? null : (real as (...a: unknown[]) => unknown).call(this, kind, ...rest);
    } as typeof real;
  });
  const hydrated = page.waitForResponse(r => r.url().endsWith('/auth/admin/status'));
  await page.goto(path);
  await hydrated;
  // The renderer is fetched while idle after load; give it that moment so the test sees the effect, not the fallback.
  await page.waitForTimeout(2500);
  const tile = page.locator(`a[href="${path === '/' ? '' : path}/life-cards/?draw=1"]`);
  await tile.scrollIntoViewIfNeeded();
  await expect.poll(async () => { const a = await page.evaluate(() => scrollY); await page.waitForTimeout(150); return a === await page.evaluate(() => scrollY); }).toBe(true);
  return tile;
}

for (const { home, card, width } of [{ home: '/', card: '/life-cards/', width: 1280 }, { home: '/en', card: '/en/life-cards/', width: 1280 }, { home: '/', card: '/life-cards/', width: 390 }])
  test(`${home} → ${card}: the page dissolves with the VFX-JS shader, the card page loads, and back returns cleanly (${width})`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 800 }, hasTouch: width === 390, isMobile: width === 390, reducedMotion: 'no-preference' });
    const page = await context.newPage(), errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
    await logTransitions(page);
    await page.addInitScript(() => {
      if (location.search === '?draw=1') Math.random = () => 0.5;
    });
    const tile = await homeReady(page, home);
    // As a reader does: the pointer arrives on the card a moment before the click (the page's frame rate is sampled then).
    if (width === 390) await tile.tap(); else { await tile.hover(); await page.waitForTimeout(300); await tile.click(); }
    await expect(page).toHaveURL(card + '?draw=1');
    // Arriving from the home card draws today's three.
    await expect(page.locator('#spread-cards .tarot')).toHaveCount(3);
    await expect(page.locator('#spread-cards .tarot').first()).toBeVisible();
    expect(await transitionLog(page), await page.evaluate(() => sessionStorage.getItem('fx-reason') ?? '')).toEqual(['start', 'end']);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.goBack();
    await expect(page).toHaveURL(new RegExp((home === '/' ? '' : home) + '\\/?$'));
    await expect(tile).toBeVisible();
    // Nothing of the effect is left over the returned page, and the page can scroll and be used.
    await expect(page.locator('[data-page-transition="stage"]')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.hasAttribute('data-page-transition-state'))).toBe(false);
    expect(errors).toEqual([]);
    await context.close();
  });

test('with reduced motion or without WebGL a deck link is an ordinary navigation', async ({ browser }) => {
  for (const mode of ['reduced', 'no-webgl'] as const) {
    const context = await browser.newContext({ reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference' }), page = await context.newPage();
    await logTransitions(page);
    if (mode === 'no-webgl') await page.addInitScript(() => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) { return /webgl/.test(kind) ? null : (real as (...a: unknown[]) => unknown).call(this, kind, ...rest); } as typeof real; });
    await page.goto('/');
    const tile = page.locator('a[href="/life-cards/?draw=1"]');
    await tile.scrollIntoViewIfNeeded(); await page.waitForTimeout(1500);
    await tile.click();
    await expect(page).toHaveURL(/\/life-cards\/\?draw=1$/);
    await expect(page.locator('#spread-cards .tarot')).toHaveCount(3);
    expect(await transitionLog(page), mode).not.toContain('end');
    await context.close();
  }
});

test('a page that cannot hold its frame rate goes to the deck plainly, at once', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'no-preference' }), page = await context.newPage();
  await logTransitions(page);
  const tile = await homeReady(page, '/');
  // From here every frame reports itself 120ms after the last: a page under about 8 frames a second.
  await page.evaluate(() => { const real = window.requestAnimationFrame.bind(window); let k = 0; const base = performance.now(); window.requestAnimationFrame = cb => real(() => cb(base + 120 * k++)); });
  await tile.hover(); await page.waitForTimeout(400);
  const t = Date.now(); await tile.click();
  await expect(page).toHaveURL(/\/life-cards\/\?draw=1$/);
  expect(Date.now() - t).toBeLessThan(5000);
  expect(await transitionLog(page)).toEqual(['skip']);
  expect(await page.evaluate(() => sessionStorage.getItem('fx-reason'))).toBe('page not smooth enough');
  await context.close();
});

test('a modified click on a deck keeps the plain link', async ({ page }) => {
  await page.goto('/'); await expect(page.getByTestId('fluid-canvas')).toHaveAttribute('data-ready', 'true');
  const tile = page.locator('a[href="/life-cards/?draw=1"]');
  const prevented = await tile.evaluate(a => { const e = new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true }); a.addEventListener('click', x => x.preventDefault(), { once: true }); const before = e.defaultPrevented; a.dispatchEvent(e); return before; });
  expect(prevented).toBe(false);
  await expect(page.locator('[data-page-transition="stage"]')).toHaveCount(0);
});
