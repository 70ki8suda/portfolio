import { expect, test, type Page } from '@playwright/test';

const open = async (page: Page, reduced = false) => {
  await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
  await page.goto('/');
  const link = page.getByRole('link', { name: '生命を育む植物工場（画像を大きく表示）' });
  // Before hydration the link is an ordinary link to the picture; these tests are about the enhanced behaviour.
  await expect(page.getByTestId('fluid-canvas')).toHaveAttribute('data-ready', 'true');
  // Scrolled only after hydration (which may restore the page to its top), then left to come to rest: the page
  // scrolls smoothly, and the tests measure scroll.
  await link.scrollIntoViewIfNeeded();
  await expect(link.locator('img')).toHaveJSProperty('complete', true);
  await expect.poll(async () => { const a = await page.evaluate(() => scrollY); await page.waitForTimeout(150); return a === await page.evaluate(() => scrollY); }).toBe(true);
  return link;
};
const shown = (page: Page) => page.getByRole('dialog', { name: '生命を育む植物工場' });
const settled = async (page: Page) => {
  const picture = shown(page).getByRole('img');
  await expect(picture).toBeVisible();
  await expect(shown(page)).toHaveAttribute('data-rest', '', { timeout: 15_000 });
  await expect.poll(() => picture.evaluate((i: HTMLImageElement) => getComputedStyle(i).opacity)).toBe('1');
  await expect(shown(page).locator('canvas')).toHaveCount(0);
  return picture;
};

test('a gallery picture opens in place as a closable enlargement and gives focus and scroll back', async ({ page }) => {
  const link = await open(page);
  const before = await page.evaluate(() => scrollY);
  await link.click();
  const picture = await settled(page);
  await expect(page).toHaveURL('/');
  // The whole picture, uncropped, inside the viewport; the page behind does not scroll.
  await expect.poll(() => picture.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(1672);
  const box = await picture.evaluate((i: HTMLImageElement) => { const r = i.getBoundingClientRect(); return { ratio: r.width / r.height, inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, wide: r.width }; });
  expect(box.ratio).toBeCloseTo(1672 / 941, 1); expect(box.inside).toBe(true); expect(box.wide).toBeGreaterThan(700);
  await page.mouse.wheel(0, 600);
  expect(await page.evaluate(() => scrollY)).toBe(before);
  const close = shown(page).getByRole('button', { name: '拡大表示を閉じる' });
  const size = (await close.boundingBox())!; expect(Math.min(size.width, size.height)).toBeGreaterThanOrEqual(44);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(link).toBeFocused({ timeout: 15_000 });
  expect(await page.evaluate(() => [scrollY, document.documentElement.style.overflow])).toEqual([before, '']);
  await expect(link).toBeVisible();
});

test('the enlargement closes from its button and from the backdrop, and survives impatient clicks', async ({ page }) => {
  const link = await open(page);
  await link.click(); await shown(page).getByRole('button', { name: '拡大表示を閉じる' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await link.click(); await settled(page); await page.mouse.click(4, 4);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  // Open and close before the effect can finish, twice, then once more for real.
  for (let i = 0; i < 2; i++) { await link.click(); await page.keyboard.press('Escape'); }
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await link.click(); await settled(page);
  expect(await page.locator('canvas[data-gallery-effect]').count()).toBe(0);
  await page.keyboard.press('Escape'); await expect(link).toBeFocused({ timeout: 15_000 });
});

test('modified clicks keep the plain image link', async ({ page }) => {
  const link = await open(page);
  await expect(link).toHaveAttribute('href', '/images/future/plant-factory.webp');
  const prevented = await link.evaluate(a => { const e = new MouseEvent('click', { bubbles: true, cancelable: true, metaKey: true }); a.addEventListener('click', x => x.preventDefault(), { once: true }); const before = e.defaultPrevented; a.dispatchEvent(e); return before; });
  expect(prevented).toBe(false);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('with reduced motion the enlargement appears at once without any effect canvas', async ({ page }) => {
  const link = await open(page, true);
  const made: string[] = [];
  await page.exposeFunction('noteCanvas', (v: string) => made.push(v));
  await page.evaluate(() => new MutationObserver(list => list.forEach(m => m.addedNodes.forEach(n => n instanceof HTMLCanvasElement && n.dataset.galleryEffect !== undefined && (window as unknown as { noteCanvas(v: string): void }).noteCanvas('canvas')))).observe(document.body, { childList: true, subtree: true }));
  await link.click(); await settled(page);
  expect(made).toEqual([]);
  await page.keyboard.press('Escape'); await expect(link).toBeFocused({ timeout: 15_000 });
});

test('without WebGL the picture is still shown', async ({ page }) => {
  const link = await open(page);
  // From here on no new WebGL context can be made (the running backdrop keeps its own), as on a device without it.
  await page.evaluate(() => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) { return /webgl/.test(kind) ? null : (real as (...a: unknown[]) => unknown).call(this, kind, ...rest); } as typeof real; });
  await link.click(); await settled(page);
  expect(await page.locator('canvas[data-gallery-effect]').count()).toBe(0);
  await page.keyboard.press('Escape'); await expect(link).toBeFocused({ timeout: 15_000 });
});

test('the enlargement plays the VFX-JS shader inside the dialog and leaves nothing behind', async ({ page }) => {
  const link = await open(page);
  // The first opening may show the picture plainly while VFX-JS is still loading (dev server); the second must play.
  await link.click(); await settled(page); await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.evaluate(() => new MutationObserver(list => list.forEach(m => m.addedNodes.forEach(n => { if (n instanceof HTMLCanvasElement && n.hasAttribute('data-gallery-effect')) (window as unknown as { effectIn: string }).effectIn = n.parentElement?.tagName ?? ''; }))).observe(document.body, { childList: true, subtree: true }));
  await link.click(); await settled(page);
  expect(await page.evaluate(() => (window as unknown as { effectIn?: string }).effectIn)).toBe('DIALOG');
  await expect(page.locator('[data-gallery-effect]')).toHaveCount(0);
  await page.keyboard.press('Escape'); await expect(link).toBeFocused({ timeout: 15_000 });
});

test('on a tall phone screen the enlargement can fill the height and be panned sideways', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' }), page = await context.newPage();
  await page.goto('/');
  const link = page.getByRole('link', { name: '生命を育む植物工場（画像を大きく表示）' });
  await link.scrollIntoViewIfNeeded(); await expect(page.getByTestId('fluid-canvas')).toHaveAttribute('data-ready', 'true');
  await link.tap(); const picture = await settled(page);
  const fitted = (await picture.boundingBox())!; expect(fitted.width).toBeLessThanOrEqual(390);
  // Fitted, the picture keeps the same margin on both sides.
  expect(Math.abs(fitted.x - (390 - fitted.x - fitted.width))).toBeLessThanOrEqual(1); expect(fitted.x).toBeGreaterThanOrEqual(12);
  const zoom = shown(page).getByRole('button', { name: '高さいっぱいに拡大して横に動かす' });
  await zoom.tap(); await expect(zoom).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => (await picture.boundingBox())!.height).toBeGreaterThan(fitted.height * 2.5);
  await expect.poll(() => picture.evaluate((i: HTMLImageElement) => i.closest('.gallery-scroll')!.scrollLeft)).toBeGreaterThan(0);
  const big = await picture.evaluate((i: HTMLImageElement) => { const r = i.getBoundingClientRect(), s = i.closest('.gallery-scroll')!; return { height: r.height, ratio: r.width / r.height, pans: s.scrollWidth > s.clientWidth, centred: s.scrollLeft > 0, page: document.documentElement.scrollWidth <= innerWidth }; });
  expect(big.height).toBeGreaterThan(fitted.height * 2.5); expect(big.ratio).toBeCloseTo(1672 / 941, 1); expect(big).toMatchObject({ pans: true, centred: true, page: true });
  await zoom.tap(); await expect(zoom).toHaveAttribute('aria-pressed', 'false'); await expect.poll(async () => (await picture.boundingBox())!.width).toBeLessThanOrEqual(390);
  await shown(page).getByRole('button', { name: '拡大表示を閉じる' }).tap(); await expect(page.getByRole('dialog')).toHaveCount(0);
  await context.close();
});

test('the opening starts exactly over the thumbnail and the closing ends there: one picture, moving', async ({ page }) => {
  const link = await open(page);
  const thumb = (await link.locator('img').boundingBox())!;
  // Every animation is held at its first frame the moment it starts, so the starting position can be measured.
  await page.evaluate(() => { const real = Element.prototype.animate; Element.prototype.animate = function (this: Element, ...a: Parameters<Element['animate']>) { const anim = real.apply(this, a); anim.pause(); (window as unknown as { held: Animation[] }).held = [...((window as unknown as { held?: Animation[] }).held ?? []), anim]; return anim; }; });
  await link.click();
  const frame = shown(page).locator('.gallery-frame');
  const start = (await frame.boundingBox())!;
  for (const [a, b] of [[start.x, thumb.x], [start.y, thumb.y], [start.width, thumb.width]]) expect(Math.abs(a - b)).toBeLessThanOrEqual(2);
  // The first frame of the dialog already shows the thumbnail's own (decoded) picture: no blank frame.
  expect(await shown(page).getByRole('img').evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0 && getComputedStyle(i).opacity)).toBe('1');
  await page.evaluate(() => (window as unknown as { held: Animation[] }).held.forEach(a => a.finish()));
  await settled(page);
  await page.keyboard.press('Escape');
  await expect.poll(() => page.evaluate(() => (window as unknown as { held: Animation[] }).held.length)).toBeGreaterThan(1);
  const end = (await frame.evaluate(e => { const h = (window as unknown as { held: Animation[] }).held.at(-1)!; h.currentTime = (h.effect!.getComputedTiming().duration as number); return e.getBoundingClientRect().toJSON(); })) as DOMRect;
  for (const [a, b] of [[end.x, thumb.x], [end.y, thumb.y], [end.width, thumb.width]]) expect(Math.abs(a - b)).toBeLessThanOrEqual(2);
  await page.evaluate(() => (window as unknown as { held: Animation[] }).held.at(-1)!.play());
  await expect(page.getByRole('dialog')).toHaveCount(0); await expect(link).toBeFocused();
});

test('opening and closing in quick succession always ends with the page as it was', async ({ page }) => {
  const link = await open(page);
  const before = await page.evaluate(() => scrollY);
  for (let i = 0; i < 4; i++) { await link.click(); await page.waitForTimeout(80 + i * 90); await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0); }
  await expect(link).toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBe(before);
  await expect(page.locator('[data-gallery-effect]')).toHaveCount(0);
  expect(await link.evaluate(a => (a as HTMLElement).style.visibility)).toBe('');
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('');
});
