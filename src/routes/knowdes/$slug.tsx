import * as stylex from '@stylexjs/stylex';
import { createFileRoute, Link, redirect } from '@tanstack/react-router';
import { legacyRouteRedirect, SITE_ORIGIN } from '../../blog/postPaths';
import { ArticleInteractions } from '../../interactions/ArticleInteractions';
import { fetchPost } from '../../blog/api';
import { CommentProvider, ArticleComments } from '../../blog/ArticleCommentPanel';
import { ArticleGraphRelated } from '../../blog/ArticleGraphRelated';
import { Markdown } from '../../blog/Markdown';
import { formatPostDate } from '../../blog/posts';
import { YouTubeEmbed } from '../../blog/YouTubeEmbed';
import { NotFoundMessage } from '../../components/NotFoundPage';
import { blog, seriesNav } from '../../styles/blog.stylex';
import { shared } from '../../styles/shared.stylex';
import { pageTitle } from '../../site';
import { knowdesMessages } from './-knowdes.messages';
import { useLocale, useMessages } from '../../i18n/messages';
import { localeHead } from '../../i18n/head';
import { localizePath, scriptLang, switchHref } from '../../i18n/locale';

const subarticle = stylex.create({ item: { gridTemplateColumns: 'minmax(0, 1fr)' } });

export const Route = createFileRoute('/knowdes/$slug')({
  beforeLoad: ({ location }) => {
    const href = legacyRouteRedirect(location);
    if (href) throw redirect({ href, statusCode: 301, reloadDocument: true });
  },
  loader: ({ params, context }) => fetchPost({ data: { slug: params.slug, locale: context.locale } }),
  head: ({ loaderData, match }) => {
    const locale = match.context.locale;
    if (!loaderData) return { meta: [{ title: pageTitle(knowdesMessages[locale].postNotFound) }] };
    const { post, translation } = loaderData;
    const title = pageTitle(post.title);
    // A Japanese-only article is still reachable at /en, but it is not an English page: canonical stays Japanese.
    const alternates = localeHead(`/knowdes/${encodeURIComponent(post.slug)}`, locale, { hasEnglish: translation === 'translated' || translation === 'original' });
    return {
      links: alternates.links,
      meta: [
        { title },
        { name: 'description', content: post.description },
        { property: 'og:title', content: title },
        { property: 'og:description', content: post.description },
        { property: 'og:type', content: 'article' },
        ...alternates.meta,
        { property: 'article:published_time', content: post.date },
        ...(post.updatedAt ? [{ property: 'article:modified_time', content: post.updatedAt }] : []),
      ],
    };
  },
  notFoundComponent: PostNotFound,
  component: PostPage,
});

function PostNotFound() {
  const t = useMessages(knowdesMessages);
  return <NotFoundMessage title={t.postNotFoundTitle} body={t.postNotFoundBody} />;
}

function PostPage() {
  const t = useMessages(knowdesMessages);
  const locale = useLocale();
  const { post, series, sourceHash, sourceTitle, parent, children, translation, sourceAnchors, tagLabels } = Route.useLoaderData();
  const tagText = (tag: string) => tagLabels[tag] ?? tag;
  const fallback = locale === 'en' && post.lang !== 'en';
  const canonical = SITE_ORIGIN + localizePath(`/knowdes/${encodeURIComponent(post.slug)}`, fallback ? 'ja' : locale);
  const economy = post.listGroup === 'current-economy';
  const displayDate = economy ? post.date : post.updatedAt;

  return (
    <div {...stylex.props(blog.grid)}>
      <aside aria-label={t.postDetails} {...stylex.props(blog.sticky, blog.articleMeta)}>
        <Link to="/knowdes" search={post.listGroup ? { category: post.listGroup } : {}} {...stylex.props(shared.textLink, blog.back)}><span aria-hidden="true">←</span> {t.allPosts}</Link>
        {parent && <p><Link to="/knowdes/$slug" params={{slug:parent.slug}} {...stylex.props(shared.textLink)}>{t.parentLink(parent.title)}</Link></p>}
        <p {...stylex.props(shared.label, blog.sideLabel)}>
          {displayDate && <time dateTime={displayDate}>{!economy && <span lang={locale}>{t.updated}</span>}{formatPostDate(displayDate)}</time>}
          {post.draft && <span {...stylex.props(blog.draftBadge)}>{t.draft}</span>}
        </p>
        {post.series && series.length > 1 && (
          <p {...stylex.props(shared.label, shared.soft)}>{t.part(post.series.order, series.length)}</p>
        )}
        {post.tags.length > 0 && (
          <ul aria-label={t.tagsLabel} {...stylex.props(blog.tags)}>
            {post.tags.map((tag) => (
              <li key={tag}><Link to="/knowdes" search={{ tag, ...(post.listGroup ? { category: post.listGroup } : {}) }} {...stylex.props(blog.tagLink)}>#<span lang={scriptLang(tagText(tag))}>{tagText(tag)}</span></Link></li>
            ))}
          </ul>
        )}
      </aside>

      <div>
        {fallback && <p role="note" lang="en" {...stylex.props(blog.intro)} data-translation={translation}>
          {t.notTranslated} <a href={switchHref(`/knowdes/${encodeURIComponent(post.slug)}`, 'ja')} hrefLang="ja" {...stylex.props(shared.textLink)}>{t.readOriginal}</a>
        </p>}
        <article lang={post.lang} aria-labelledby="post-title">
          <header {...stylex.props(blog.articleHeader)}>
            <h1 id="post-title" {...stylex.props(blog.articleTitle)}>{post.title}</h1>
            {!post.hideDescription && <p {...stylex.props(blog.articleLead)}>{post.description}</p>}
          </header>
          {post.video && <YouTubeEmbed video={post.video} />}
          <ArticleGraphRelated key={`${post.slug}:${sourceHash}`} slug={post.slug} sourceHash={sourceHash} enabled={post.graph === true}>
            <CommentProvider key={post.slug} post={{ ...post, title: sourceTitle }}><Markdown source={post.body} sourceAnchors={sourceAnchors} /><ArticleComments /></CommentProvider>
          </ArticleGraphRelated>
          <ArticleInteractions key={post.slug} slug={post.slug} title={post.title} canonical={canonical} />
        </article>

        {children.length > 0 && <nav aria-label={t.deeper} {...stylex.props(seriesNav.root)}>
          <h2 {...stylex.props(shared.label, seriesNav.heading)}>{t.deeper}</h2>
          <ul {...stylex.props(seriesNav.list)}>{children.map(child => <li key={child.slug} {...stylex.props(seriesNav.item, subarticle.item)}>
            <Link to="/knowdes/$slug" params={{slug:child.slug}} {...stylex.props(seriesNav.link)}>{child.title}</Link>
          </li>)}</ul>
        </nav>}

        {post.series && series.length > 1 && (
          <nav aria-labelledby="series-heading" {...stylex.props(seriesNav.root)}>
            <h2 id="series-heading" {...stylex.props(shared.label, seriesNav.heading)}>
              {t.series} / <span lang={post.lang}>{post.series.name}</span>
            </h2>
            <ol {...stylex.props(seriesNav.list)}>
              {series.map((part) => (
                <li key={part.slug} {...stylex.props(seriesNav.item)}>
                  <span {...stylex.props(seriesNav.order)}>{String(part.order).padStart(2, '0')}</span>
                  {part.slug === post.slug
                    ? <span aria-current="page" lang={part.lang} {...stylex.props(seriesNav.current)}>{part.title}</span>
                    : <Link to="/knowdes/$slug" params={{ slug: part.slug }} lang={part.lang} {...stylex.props(seriesNav.link)}>{part.title}</Link>}
                </li>
              ))}
            </ol>
          </nav>
        )}

        <footer {...stylex.props(blog.articleFooter)}>
          <Link to="/knowdes" search={post.listGroup ? { category: post.listGroup } : {}} {...stylex.props(shared.textLink, blog.back)}><span aria-hidden="true">←</span> {t.allPosts}</Link>
          {displayDate && <span {...stylex.props(shared.label, shared.soft)}>{!economy && <span lang={locale}>{t.updated}</span>}<time dateTime={displayDate}>{formatPostDate(displayDate)}</time></span>}
        </footer>
      </div>
    </div>
  );
}
