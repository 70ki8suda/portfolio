import { expect, test } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';

// Every article in the lists: published (not a draft) and not a sub-article. The dev server's test fixtures are extra.
// (src/blog/categoryReach.test.ts checks the same through the app's own parser.)
const listed = readdirSync('content/posts').filter(f => f.endsWith('.md')).flatMap(f => {
  const front = /^---\n([\s\S]*?)\n---/.exec(readFileSync(`content/posts/${f}`, 'utf8'))?.[1] ?? '';
  return /^draft:\s*true\s*$/m.test(front) || /^parentArticle:/m.test(front) ? [] : [f.replace(/\.md$/, '')];
});

for (const { prefix, nav, width } of [{ prefix: '', nav: '記事の区分', width: 1280 }, { prefix: '/en', nav: 'Article categories', width: 390 }])
  test(`${prefix || '/'}knowdes: following the six category tabs reaches every article once (${width}px)`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height: 900 }, isMobile: width < 500, hasTouch: width < 500 });
    const page = await context.newPage();
    await page.goto(`${prefix}/knowdes`);
    const tabs = page.locator('#main').getByRole('navigation', { name: nav }).getByRole('link');
    await expect(tabs).toHaveCount(6);
    const seen = new Map<string, number>();
    for (let i = 0; i < 6; i++) {
      const tab = tabs.nth(i);
      width < 500 ? await tab.tap() : await tab.click();
      await expect(tab).toHaveAttribute('aria-current', 'page');
      const slugs = await page.locator('#main h2 a[href*="/knowdes/"]').evaluateAll(as => as.map(a => a.getAttribute('href')!));
      for (const href of slugs) {
        expect(href.startsWith(`${prefix}/knowdes/`), href).toBe(true);
        const slug = href.slice(`${prefix}/knowdes/`.length);
        seen.set(slug, (seen.get(slug) ?? 0) + 1);
      }
    }
    for (const slug of listed) expect(seen.get(slug), slug).toBe(1);
    await context.close();
  });
