import { notFound } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { englishTagLabels, findLocalizedPost, findVisiblePost, getLocalizedPosts, getVisiblePosts, visiblePostSourceHash } from './content.server';
import { isPostSlug, seriesPosts, toSummary, listedPosts, articleFamily } from './posts';
import { isLocale, type Locale } from '../i18n/locale';

const readLocale = (value: unknown): Locale => {
  if (!isLocale(value)) throw new Error('Expected a locale');
  return value;
};

export const fetchPostSummaries = createServerFn({ method: 'GET' })
  .validator(readLocale)
  .handler(async ({ data: locale }) => {
    const localized = await getLocalizedPosts(locale);
    const status = new Map(localized.map(l => [l.post.slug, l.status]));
    return {
      posts: listedPosts(localized.map(l => l.post)).map(post => ({ ...toSummary(post), translation: status.get(post.slug)! })),
      tagLabels: locale === 'en' ? englishTagLabels() : {},
    };
  });

export const fetchPost = createServerFn({ method: 'GET' })
  .validator((input: { slug: string; locale: Locale }) => {
    if (!input || typeof input.slug !== 'string') throw new Error('Expected a post slug');
    return { slug: input.slug, locale: readLocale(input.locale) };
  })
  .handler(async ({ data: { slug, locale } }) => {
    const found = isPostSlug(slug) ? await findLocalizedPost(slug, locale) : undefined;
    if (!found) throw notFound();
    const { post, status, sourceAnchors } = found;
    const all = (await getLocalizedPosts(locale)).map(l => l.post);
    const shown = new Map(all.map(p => [p.slug, p]));
    return {
      post,
      translation: status,
      sourceAnchors,
      ...articleFamily(all, post),
      // Identity of the Japanese source: graph, comments and markers stay keyed to it in every language.
      sourceHash: await visiblePostSourceHash(slug),
      // GitHub discussions are stored records: they are always described with the source title.
      sourceTitle: findVisiblePost(slug)!.title,
      tagLabels: locale === 'en' ? englishTagLabels() : {},
      // Series membership is the source's: a translated series name must not split a partly translated series.
      series: seriesPosts(getVisiblePosts(), findVisiblePost(slug)!).map(({ slug, series }) => {
        const part = shown.get(slug)!;
        return { slug, title: part.title, lang: part.lang, order: series!.order };
      }),
    };
  });
