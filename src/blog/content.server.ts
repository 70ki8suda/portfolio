import editorial from '../../content/graph-editorial.json';
import { slugFromPath, collectPosts } from './parsePost';
import { postListGroup, type Post } from './posts';
import { localizePost, parseTranslation, type LocalizedPost, type PostTranslation } from '../i18n/translations';
import type { Locale } from '../i18n/locale';

// Bundled into the server build only. Import protection fails the build if this
// module ever reaches the client, so draft text cannot ship to browsers.
const posts = import.meta.glob<string>('/content/posts/*.md', { eager: true, query: '?raw', import: 'default' });

// Playwright starts the dev server with BLOG_FIXTURES=1 to add test-only posts
// (Markdown features, a draft, video series, Japanese text). Dead code in production builds.
const fixtures = import.meta.env.DEV && process.env.BLOG_FIXTURES === '1'
  ? import.meta.glob<string>('/tests/fixtures/posts/*.md', { eager: true, query: '?raw', import: 'default' })
  : {};
const files = { ...posts, ...fixtures };

/**
 * Drafts are always hidden, except in the local dev server when explicitly
 * requested with `BLOG_DRAFTS=1 npm run dev`. Production builds ignore the flag.
 */
const includeDrafts = import.meta.env.DEV && process.env.BLOG_DRAFTS === '1';

let visible: Post[] | undefined;

/** Visible posts, newest first. Invalid frontmatter throws with the offending file name. */
export function getVisiblePosts() {
  visible ??= collectPosts(files, { includeDrafts }).map(post => ({ ...post,
    listGroup: postListGroup(post, (editorial.articles as Record<string, { category: string }>)[post.slug]?.category),
  }));
  return visible;
}

export function findVisiblePost(slug: string) {
  return getVisiblePosts().find((post) => post.slug === slug);
}

/** Hash the exact source, including frontmatter, used to render this visible post. */
export async function visiblePostSourceHash(slug: string) {
  if (!findVisiblePost(slug)) return undefined;
  const sources = Object.entries(files).filter(([path]) => slugFromPath(path) === slug);
  if (sources.length !== 1) return undefined;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sources[0][1]));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

// English translations (contract §3). Fixture translations join only with BLOG_FIXTURES in the dev server.
const translationFiles = {
  ...import.meta.glob<string>('/content/i18n/en/posts/*.md', { eager: true, query: '?raw', import: 'default' }),
  ...(import.meta.env.DEV && process.env.BLOG_FIXTURES === '1'
    ? import.meta.glob<string>('/tests/fixtures/i18n/en/posts/*.md', { eager: true, query: '?raw', import: 'default' })
    : {}),
};
const graphOverlay = Object.values(import.meta.glob<{ tags?: Record<string, string>; categories?: Record<string, string> }>(
  '/content/i18n/en/graph.json', { eager: true, import: 'default' }))[0];

let translations: Map<string, PostTranslation> | undefined;
function getTranslations() {
  translations ??= new Map(Object.entries(translationFiles).map(([file, source]) => {
    const t = parseTranslation(file, source);
    return [t.slug, t];
  }));
  return translations;
}

const localized = new Map<string, Promise<LocalizedPost | undefined>>();
/** A visible post in `locale`. English falls back to the original with a status when the translation is not usable. */
export function findLocalizedPost(slug: string, locale: Locale): Promise<LocalizedPost | undefined> {
  const post = findVisiblePost(slug);
  if (!post) return Promise.resolve(undefined);
  if (locale === 'ja') return Promise.resolve({ post, status: 'original' });
  let result = localized.get(slug);
  if (!result) {
    result = visiblePostSourceHash(slug).then(hash => localizePost(post, hash, getTranslations().get(slug)));
    localized.set(slug, result);
  }
  return result;
}

export async function getLocalizedPosts(locale: Locale): Promise<LocalizedPost[]> {
  return (await Promise.all(getVisiblePosts().map(post => findLocalizedPost(post.slug, locale)))).filter(p => p !== undefined);
}

/** English display labels for Japanese tags; the tag string itself stays the URL value. */
export const englishTagLabels = (): Record<string, string> => graphOverlay?.tags ?? {};
