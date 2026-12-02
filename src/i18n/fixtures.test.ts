import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parsePost } from '../blog/parsePost';
import { localizePost, parseTranslation, sha256Hex } from './translations';

// Guards the Playwright fixtures: one fresh translation and one deliberately stale one.
it('fixture translations have the intended status', async () => {
  for (const [slug, status] of [['fixture-video-part-1', 'translated'], ['fixture-video-part-2', 'stale']] as const) {
    const source = readFileSync(`tests/fixtures/posts/${slug}.md`, 'utf8');
    const t = parseTranslation(`${slug}.md`, readFileSync(`tests/fixtures/i18n/en/posts/${slug}.md`, 'utf8'));
    expect(localizePost(parsePost(`${slug}.md`, source), await sha256Hex(source), t).status, slug).toBe(status);
  }
});
