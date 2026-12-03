import { expect, test, type Page } from '@playwright/test';

const spread = (page: Page) => page.locator('#spread-cards [data-card]').evaluateAll(els => els.map(e => (e as HTMLElement).dataset.card));

test.describe('life cards: today\'s three', () => {
  test('one spread a day: three different cards, kept with the notes across reloads, a new spread the next day', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-03T09:00:00') });
    await page.goto('/life-cards/');
    await expect(page.locator('[data-view=today]')).toHaveAttribute('aria-pressed', 'true');
    await page.getByLabel('いま選ぼうとしている案').fill('転職の話を受ける');
    await page.getByRole('button', { name: '今日の三枚を引く' }).press('Enter');
    const first = await spread(page);
    expect(new Set(first).size).toBe(3);
    await expect(page.locator('#spread-title')).toBeFocused();
    await expect(page.getByRole('status')).toContainText('今日の三枚');
    // Positions, the integrated reading, today's move, the tilt sign and the three questions are all shown.
    await expect(page.locator('.seat .kicker')).toHaveText([/足場/, /影/, /一手/]);
    await expect(page.locator('#together p').first()).toContainText('今日は「');
    await expect(page.locator('#move-actions li')).toHaveCount(2);
    await expect(page.locator('#tilt')).toContainText('やりすぎの合図');
    await expect(page.locator('#before-shown')).toContainText('転職の話を受ける');
    await page.locator('#journal-fields textarea').nth(2).fill('昼に一度だけ聞いてみる');

    await page.reload();
    expect(await spread(page)).toEqual(first);
    await expect(page.locator('#journal-fields textarea').nth(2)).toHaveValue('昼に一度だけ聞いてみる');
    await expect(page.getByRole('button', { name: '今日の三枚を引く' })).toBeHidden();

    await page.clock.setSystemTime(new Date('2026-12-04T07:00:00'));
    await page.reload();
    await expect(page.getByRole('button', { name: '今日の三枚を引く' })).toBeVisible();
    await expect(page.locator('#history-list li')).toHaveCount(1);
    await expect(page.locator('#history-list time')).toHaveText('2026-12-03');
    await expect(page.locator('#history-list')).toContainText('昼に一度だけ聞いてみる');
    await page.getByRole('button', { name: '今日の三枚を引く' }).click();
    expect(await spread(page)).not.toEqual(first);

    // A card of the spread opens in the one-card reader.
    await page.locator('#spread-cards .mini').first().click();
    await expect(page.locator('#reading')).toBeVisible();
    await expect(page.locator('#counter')).toHaveText(/ \/ 78$/);

    // Clearing removes everything this device kept.
    await page.locator('[data-view=today]').click();
    page.once('dialog', d => d.accept());
    await page.getByRole('button', { name: 'この端末の記録を消す' }).click();
    expect(await page.evaluate(() => [localStorage.getItem('life-cards-days'), localStorage.getItem('life-cards-card')])).toEqual([null, null]);
    await expect(page.getByRole('button', { name: '今日の三枚を引く' })).toBeVisible();
  });

  test('without storage the day still decides the same three, and nothing is claimed to be saved', async ({ browser }) => {
    const draws: string[][] = [];
    for (let visit = 0; visit < 2; visit++) {
      const context = await browser.newContext(), page = await context.newPage();
      await page.clock.install({ time: new Date('2026-12-03T21:00:00') });
      await page.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } }); });
      const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
      await page.goto('/life-cards/?draw=1');
      await expect(page.locator('#storage-note')).toBeVisible();
      await expect(page.locator('#history')).toBeHidden();
      draws.push(await spread(page) as string[]);
      expect(errors).toEqual([]);
      await context.close();
    }
    expect(draws[0]).toEqual(draws[1]);
  });

  for (const width of [390, 1280])
    test(`English page at ${width}px: today's three, all 78 cards, no sideways scroll, links to English articles`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width, height: 860 }, isMobile: width === 390, hasTouch: width === 390, reducedMotion: 'reduce' });
      const page = await context.newPage(), errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
      await page.goto('/en/life-cards/?draw=1');
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      await expect(page.locator('.seat .kicker')).toHaveText([/Ground/, /Shade/, /Move/]);
      await expect(page.locator('#together p').first()).toContainText('Today you stand on');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      await page.locator('[data-view=all]').click();
      await expect(page.locator('#grid .mini')).toHaveCount(78);
      await expect(page.locator('#grid h2')).toHaveText(['Major arcana', 'Earth and Hands', 'Net and Preparedness', /Ring/, /Breath/]);
      await page.locator('#grid .mini').first().click();
      await expect(page.locator('#card-detail a').first()).toHaveAttribute('href', /^\/en\/knowdes\/[a-z0-9-]+$/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      // Reduced motion: no effect canvas is ever added.
      await expect(page.locator('canvas')).toHaveCount(0);
      expect(errors).toEqual([]);
      await context.close();
    });

  test('the year path still opens the original cards by name', async ({ page }) => {
    await page.goto('/life-cards/');
    await page.locator('[data-view=year]').click();
    await page.getByRole('button', { name: '春の夜の夢 ↗' }).click();
    await expect(page.locator('#card-front .name')).toHaveText('春の夜の夢');
    await expect(page.locator('#card-detail')).toContainText('一年かけて育てること');
  });
});
