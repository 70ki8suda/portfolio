import { expect, test } from '@playwright/test';

for (const { home, href, title } of [{ home: '/', href: '/heart-sutra', title: '般若心経' }, { home: '/en', href: '/en/heart-sutra', title: 'Heart Sutra' }])
  for (const width of [320, 1280])
    test(`${home} at ${width}px: the Heart Sutra sits beside the card deck and opens its page`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width, height: 900 }, isMobile: width < 500, hasTouch: width < 500, reducedMotion: 'reduce' });
      const page = await context.newPage(), errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
      await page.goto(home);
      const entry = page.locator('[data-decks]');
      await entry.scrollIntoViewIfNeeded();
      const links = entry.locator('a');
      // Visitors who are not the owner see two: the life deck, then the Heart Sutra (the dream deck stays owner-only).
      await expect(links).toHaveCount(2);
      const sutra = links.nth(1);
      await expect(sutra).toHaveAttribute('href', href);
      await expect(sutra).toContainText(title);
      // Same row, same size as the deck beside it, nothing spilling out of the tile.
      const [deck, card] = await links.evaluateAll(as => as.map(a => { const r = a.getBoundingClientRect(); return { top: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height), inside: [...a.children].every(c => c.getBoundingClientRect().bottom <= r.bottom + 0.5) }; }));
      expect(card).toEqual({ ...deck, inside: true });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      await sutra.click();
      await expect(page).toHaveURL(new RegExp(`${href}$`));
      await expect(page.locator('h1').first()).toBeVisible();
      expect(errors).toEqual([]);
      await context.close();
    });
