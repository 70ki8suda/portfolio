import { test, expect } from '@playwright/test';

test('all passages survive no WebGL, with keyboard exploration and abbreviation expansions', async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...args: unknown[]) {
      if (kind.startsWith('webgl') || kind === 'experimental-webgl') return null;
      return Reflect.apply(getContext, this, [kind, ...args]);
    } as typeof getContext;
  });
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/heart-sutra');
  await expect(page.locator('.heart-sutra')).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('.hs-folio')).toHaveCount(10);
  await expect(page.locator('canvas')).toHaveCount(0);
  const original = await page.locator('.hs-original-section').evaluateAll(elements => elements.map(el => {
    const copy = el.cloneNode(true) as Element;
    copy.querySelectorAll('rt').forEach(rt => rt.remove());
    return copy.textContent;
  }).join(''));
  expect(original).toHaveLength(262);
  const first = page.locator('#s01 .hs-phrase').first();
  await first.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#notes-s01')).toHaveAttribute('open', '');
  await expect(page.locator('#notes-s01 summary')).toBeFocused();
  await expect(page.locator('#notes-s01')).toContainText('本サイトの説明');
  await page.locator('#s04 .hs-expansion summary').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.hs-sense-row')).toHaveCount(6);
  await expect(page.locator('.hs-sense-row').last()).toContainText('意識');
  await page.locator('#s05 .hs-expansion summary').click();
  await expect(page.locator('.hs-links li')).toHaveCount(12);
  await page.getByRole('button', { name: '滅尽を読む', exact: true }).click();
  await expect(page.locator('.hs-links li').first()).toContainText('無明尽');
  await expect(page.locator('.hs-links li').last()).toContainText('老死尽');
  await page.getByRole('button', { name: '次の句へ', exact: false }).click();
  await expect(page.locator('.hs-mantra-phrases button').nth(1)).toHaveAttribute('aria-pressed', 'true');
  while (await page.locator('.hs-notes:not([open]) > summary').count()) await page.locator('.hs-notes:not([open]) > summary').first().click();
  await expect(page.locator('[data-section]')).toHaveCount(12);
  for (const section of await page.locator('[data-section]').all()) await expect(section).toBeVisible();
  expect(errors).toEqual([]);
});

test('mobile English content, language switch, reduced motion and search', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/heart-sutra');
  await expect(page.locator('.heart-sutra')).toHaveAttribute('lang', 'en');
  await expect(page.locator('.heart-sutra')).toHaveAttribute('data-quiet', 'true');
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://70ki8suda.com/en/heart-sutra');
  await page.locator('.hs-settings summary').click();
  await page.getByLabel('Show Japanese readings').check();
  for (const width of [390, 320, 768, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(await page.locator('.hs-original').evaluateAll(els => els.every(el => el.scrollWidth <= el.clientWidth))).toBe(true);
  }
  await page.getByLabel('Search text, words, and explanations').fill('non-attainment');
  await expect(page.locator('.hs-search')).toContainText('Non-Attainment as the Turning Point');
  await page.getByRole('button', { name: 'Kūkai’s five divisions', exact: true }).click();
  await expect(page.locator('.hs-character-group')).toHaveCount(5);
  await expect(page.locator('.hs-character-section button')).toHaveCount(262);
  await page.getByRole('button', { name: 'No attainment / attainment', exact: true }).click();
  await expect(page.locator('.hs-relation-detail')).toContainText('mind without obstruction');
  for (const choice of await page.locator('.hs-relation-choices button').all()) {
    await choice.click();
    for (const link of await page.locator('.hs-relation-passages a').all()) {
      const target = await link.getAttribute('href');
      const phrase = (await link.innerText()).replace(/[\s↗]/g, '');
      const original = await page.locator(`${target} .hs-original`).evaluate(el => {
        const copy = el.cloneNode(true) as Element;
        copy.querySelectorAll('rt').forEach(rt => rt.remove());
        return copy.textContent!.replace(/\s/g, '');
      });
      expect(original).toContain(phrase);
    }
  }
  await page.getByRole('link', { name: '日本語', exact: true }).click();
  await expect(page.locator('.heart-sutra')).toHaveAttribute('lang', 'ja');
  await expect(page).toHaveURL(/\/heart-sutra(?:\?|$)/);
});

test('server-rendered content remains readable without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, extraHTTPHeaders: { 'X-Site-QA': '1' } });
  const page = await context.newPage();
  await page.goto(`${baseURL}/heart-sutra`);
  await expect(page.locator('.hs-folio')).toHaveCount(10);
  await page.locator('#notes-s10 > summary').click();
  await expect(page.locator('[data-section="12"]')).toBeVisible();
  await expect(page.locator('[data-section="12"]')).toContainText('gate gate pāragate');
  await page.locator('#s04 .hs-expansion summary').click();
  await expect(page.locator('.hs-sense-row').last()).toBeVisible();
  await context.close();
});

test('WebGL is optional and releases the canvas when motion is reduced', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/heart-sutra');
  await expect(page.locator('.heart-sutra')).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('canvas')).toHaveCount(1);
  const presence = () => page.locator('canvas').evaluate(canvas => {
    const gl = (canvas as HTMLCanvasElement).getContext('webgl2')!;
    const program = gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram | null;
    const location = program && gl.getUniformLocation(program, 'uPresence');
    return program && location ? gl.getUniform(program, location) : null;
  });
  await expect.poll(presence).toBe(1);
  await page.getByRole('link', { name: '四 空の中には', exact: true }).click();
  await expect(page.locator('.heart-sutra')).toHaveAttribute('data-active', 's04');
  await expect.poll(presence).toBe(0);
  await page.getByRole('button', { name: '五蘊をほどく', exact: true }).click();
  await expect(page.locator('.hs-aggregates')).toHaveAttribute('data-unbound', 'true');
  await page.getByRole('button', { name: '関係に焦点', exact: true }).click();
  await expect(page.locator('#s02 .hs-thread-drawing')).toHaveAttribute('data-focus', 'true');
  await page.locator('.hs-settings summary').click();
  await page.getByLabel('動きを抑える').check();
  await expect(page.locator('canvas')).toHaveCount(0);
  await page.getByLabel('動きを抑える').uncheck();
  await expect(page.locator('canvas')).toHaveCount(1);
  await page.locator('canvas').evaluate(canvas => canvas.dispatchEvent(new Event('webglcontextlost')));
  await expect(page.locator('canvas')).toHaveCount(0);
  await page.getByLabel('光の描画').uncheck();
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect(page.locator('.hs-original-section')).toHaveCount(12);
  expect(errors).toEqual([]);
});
