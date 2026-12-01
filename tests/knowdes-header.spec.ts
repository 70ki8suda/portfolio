import { expect, test } from '@playwright/test';

test.use({ reducedMotion: 'reduce' });

for (const width of [1280, 390]) {
  test(`Knowdes header and 記事/音楽 tabs stay unified and accessible at ${width}px`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.route(/\/api\/music(\?|$)/, (route) => route.fulfill({ json: { version: 1, status: 'empty' } }));

    await page.setViewportSize({ width, height: 850 });
    await page.goto('/knowdes');

    await expect(page.locator('header')).toHaveCount(1);
    const main = page.getByRole('main');
    const heading = main.getByRole('heading', { level: 1, name: 'KNo(w)des', exact: true });
    await expect(heading).toBeVisible();
    await expect(main.getByText('04 / KNo(w)des')).toBeVisible();
    await expect(main.getByText('04 / Blog')).toHaveCount(0);
    await expect(main.getByText('KNo(w)des = Knowledge + Nodes', { exact: true })).toHaveCount(1);

    // Compact top spacing between the site header rule and the Knowdes header block.
    const siteHeader = (await page.locator('header').boundingBox())!;
    const indexLabel = (await main.getByText('04 / KNo(w)des').boundingBox())!;
    const topGap = indexLabel.y - (siteHeader.y + siteHeader.height);
    expect(topGap).toBeGreaterThanOrEqual(12);
    expect(topGap).toBeLessThanOrEqual(width >= 900 ? 48 : 32);

    // Segmented 記事 / 音楽 tabs: >= 44px touch targets and clear active visual state.
    const tabNav = main.getByRole('navigation', { name: 'KNo(w)desの内容' });
    const articleTab = tabNav.getByRole('link', { name: '記事', exact: true });
    const musicTab = tabNav.getByRole('link', { name: '音楽', exact: true });
    await expect(articleTab).toHaveAttribute('aria-current', 'page');
    await expect(musicTab).not.toHaveAttribute('aria-current', 'page');

    for (const tab of [articleTab, musicTab]) {
      const box = (await tab.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.width).toBeGreaterThanOrEqual(44);
    }
    const [articleBg, musicBg] = await Promise.all([
      articleTab.evaluate((el) => getComputedStyle(el).backgroundColor),
      musicTab.evaluate((el) => getComputedStyle(el).backgroundColor),
    ]);
    expect(articleBg).not.toBe(musicBg);
    expect(articleBg).not.toBe('rgba(0, 0, 0, 0)');

    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `/tmp/knowdes-header-qa/list-${width}.png` });

    // Switching to 音楽 preserves the unified KNo(w)des header and single <h1>.
    await musicTab.click();
    await expect(page).toHaveURL(/\/knowdes\?media=music$/);
    await expect(main.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(heading).toBeVisible();
    await expect(main.getByText('KNo(w)des = Knowledge + Nodes', { exact: true })).toHaveCount(1);
    await expect(musicTab).toHaveAttribute('aria-current', 'page');
    await expect(articleTab).not.toHaveAttribute('aria-current', 'page');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

    // Keyboard activation returns to 記事 cleanly.
    await articleTab.focus();
    await page.keyboard.press('Enter');
    await expect(page).not.toHaveURL(/media=music/);
    await expect(articleTab).toHaveAttribute('aria-current', 'page');

    // Graph view keeps a single compact bar with 04 / KNo(w)des, formula, and >=44px tabs.
    await page.goto('/knowdes?view=graph');
    await expect(page.locator('header')).toHaveCount(1);
    await expect(main.getByText('04 / KNo(w)des')).toBeVisible();
    await expect(main.getByText('KNo(w)des = Knowledge + Nodes', { exact: true })).toHaveCount(1);
    await expect(articleTab).toHaveAttribute('aria-current', 'page');
    await expect(musicTab).not.toHaveAttribute('aria-current', 'page');
    for (const tab of [articleTab, musicTab]) {
      const box = (await tab.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

    expect(errors).toEqual([]);
  });
}
