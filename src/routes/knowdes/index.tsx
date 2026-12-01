import { canonicalPostUrl } from '../../blog/postPaths';
import { claimPreviewMode } from '../../blog/claimPreview';
import { lazy, Suspense } from 'react';
import * as stylex from '@stylexjs/stylex';
import { createFileRoute, Link } from '@tanstack/react-router';
import { fetchPostSummaries } from '../../blog/api';
import { BLOG_CATEGORIES, type PostListGroup, listGroupFromSearch, collectTags, filterByTag, filterByListGroup, isLegacyTag, formatPostDate } from '../../blog/posts';
import { blog } from '../../styles/blog.stylex';
import { shared } from '../../styles/shared.stylex';
import type { GraphSearch } from '../../blog/ParagraphGraph';
import { graph } from '../../styles/graph.stylex';
import { color, space, type } from '../../styles/tokens.stylex';
import { pageTitle } from '../../site';

const knowdes = stylex.create({
  header: {
    alignItems: 'start',
    rowGap: { default: 16, '@media (max-width: 900px)': 10 },
    paddingBottom: { default: 24, '@media (max-width: 680px)': 18 },
    marginBottom: { default: 28, '@media (max-width: 680px)': 20 },
    borderBottomWidth: 1,
    borderBottomStyle: 'solid',
    borderBottomColor: color.border,
  },
  index: {
    margin: 0,
    color: color.textMuted,
    textTransform: 'none',
  },
  indexOffset: {
    paddingTop: { default: 10, '@media (max-width: 900px)': 0 },
  },
  headerMain: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: '16px 24px',
  },
  identity: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
    minWidth: 0,
  },
  title: {
    margin: 0,
    fontFamily: type.sans,
    fontWeight: 400,
    fontSize: { default: 'clamp(1.75rem, 2.8vw, 2.35rem)', '@media (max-width: 680px)': '1.65rem' },
    lineHeight: 1.15,
    letterSpacing: '-0.035em',
    color: color.text,
  },
  formula: {
    margin: 0,
    fontFamily: type.mono,
    fontSize: 12,
    letterSpacing: '0.03em',
    lineHeight: 1.5,
  },
  tabs: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    padding: 3,
    backgroundColor: color.surface,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.border,
    borderRadius: 3,
    flexShrink: 0,
  },
  tab: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    minWidth: 72,
    paddingInline: 18,
    boxSizing: 'border-box',
    fontFamily: type.reading,
    fontSize: 13,
    fontWeight: 400,
    letterSpacing: '0.04em',
    color: { default: color.textMuted, ':hover': color.cyan },
    backgroundColor: 'transparent',
    borderRadius: 2,
    textDecorationLine: 'none',
    outlineWidth: { default: 0, ':focus-visible': 2 },
    outlineStyle: 'solid',
    outlineColor: color.cyan,
    outlineOffset: 2,
    transitionProperty: 'color, background-color',
    transitionDuration: '160ms',
  },
  tabActive: {
    color: { default: color.inverse, ':hover': color.inverse },
    backgroundColor: color.cyan,
    fontWeight: 500,
  },
  canvasHeader: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px 20px',
    paddingBlock: { default: 8, '@media (max-height: 500px)': 4 },
    paddingInline: space.gutter,
    borderBottomWidth: 1,
    borderBottomStyle: 'solid',
    borderBottomColor: color.border,
    flexShrink: 0,
  },
  canvasMeta: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    gap: '4px 16px',
    minWidth: 0,
  },
  spacer: {
    display: { default: 'block', '@media (max-width: 900px)': 'none' },
  },
  firstSwitch: {
    marginTop: 0,
  },
  filters: {
    marginTop: { default: 32, '@media (max-width: 680px)': 24 },
  },
});
const MusicGraph = lazy(() => import('../../music/MusicGraph'));
const ParagraphGraph = lazy(() => import('../../blog/ParagraphGraph'));

interface BlogSearch extends GraphSearch {
  view?: 'graph';
  media?: 'music';
  tag?: string;
  category?: PostListGroup;
}

const description = 'Notes by 70ki8suda on technology, economics, and the systems that shape our lives.';

export const Route = createFileRoute('/knowdes/')({
  validateSearch: (search: Record<string, unknown>): BlogSearch => {
    const tag = typeof search.tag === 'string' ? search.tag.trim() : '';
    const result: BlogSearch = tag ? { tag } : {};
    if(search.media==='music')result.media='music';
    const category = listGroupFromSearch(search.category);
    if (category) result.category = category;
    if (search.view === 'graph') {
      result.view = 'graph';
      const preview = claimPreviewMode(search.preview, process.env.GRAPH_CLAIM_PREVIEW === '1');
      if (preview) result.preview = preview;
      for (const key of ['article', 'concept', 'q', 'node'] as const) {
        if (typeof search[key] === 'string' && search[key]) result[key] = search[key].slice(0, 500);
      }
    }
    return result;
  },
  loader: () => fetchPostSummaries(),
  head: ({ match }) => {
    const title = match.search.view === 'graph' ? pageTitle('graph view — Blog')
      : match.search.tag ? pageTitle(`Posts tagged “${match.search.tag}” — Blog`) : pageTitle('Blog');
    return {
      links: [{ rel: 'canonical', href: canonicalPostUrl() }],
      meta: [
        { title },
        { name: 'description', content: description },
        { property: 'og:title', content: title },
        { property: 'og:description', content: description },
        { property: 'og:type', content: 'website' },
        { property: 'og:url', content: canonicalPostUrl() },
      ],
    };
  },
  component: KnowdesIndex,
});

function KnowdesTabs({ search, isMusic }: { search: BlogSearch; isMusic: boolean }) {
  const articleSearch: BlogSearch = { ...search, media: undefined };
  const musicSearch: BlogSearch = { media: 'music' };
  return (
    <nav aria-label="KNo(w)desの内容" lang="ja" {...stylex.props(knowdes.tabs)}>
      <Link
        to="/knowdes"
        search={articleSearch}
        activeOptions={{ exact: true }}
        aria-current={!isMusic ? 'page' : undefined}
        {...stylex.props(knowdes.tab, !isMusic && knowdes.tabActive)}
      >
        記事
      </Link>
      <Link
        to="/knowdes"
        search={musicSearch}
        activeOptions={{ exact: true }}
        aria-current={isMusic ? 'page' : undefined}
        {...stylex.props(knowdes.tab, isMusic && knowdes.tabActive)}
      >
        音楽
      </Link>
    </nav>
  );
}

function KnowdesHeader({ search, isMusic, compact }: { search: BlogSearch; isMusic: boolean; compact: boolean }) {
  if (compact) {
    return (
      <div {...stylex.props(knowdes.canvasHeader)}>
        <div {...stylex.props(knowdes.canvasMeta)}>
          <p {...stylex.props(shared.label, knowdes.index)}>
            <span {...stylex.props(shared.amber)}>04</span> / KNo(w)des
          </p>
          <p {...stylex.props(shared.muted, knowdes.formula)}>KNo(w)des = Knowledge + Nodes</p>
        </div>
        <KnowdesTabs search={search} isMusic={isMusic} />
      </div>
    );
  }

  return (
    <div {...stylex.props(blog.grid, knowdes.header)}>
      <p {...stylex.props(shared.label, knowdes.index, knowdes.indexOffset)}>
        <span {...stylex.props(shared.amber)}>04</span> / KNo(w)des
      </p>
      <div {...stylex.props(knowdes.headerMain)}>
        <div {...stylex.props(knowdes.identity)}>
          <h1 {...stylex.props(knowdes.title)}>KNo(w)des</h1>
          <p {...stylex.props(shared.muted, knowdes.formula)}>KNo(w)des = Knowledge + Nodes</p>
        </div>
        <KnowdesTabs search={search} isMusic={isMusic} />
      </div>
    </div>
  );
}

function KnowdesIndex() {
  const search = Route.useSearch();
  const isMusic = search.media === 'music';
  const isCanvas = !isMusic && search.view === 'graph';
  return (
    <>
      <KnowdesHeader search={search} isMusic={isMusic} compact={isCanvas} />
      {isMusic ? (
        <Suspense fallback={<p role="status" lang="ja" {...stylex.props(graph.status)}>音楽を準備しています…</p>}>
          <MusicGraph />
        </Suspense>
      ) : (
        <BlogIndex />
      )}
    </>
  );
}
function BlogIndex() {
  const posts = Route.useLoaderData();
  const search = Route.useSearch();
  const { tag, view, category } = search;
  const navigate = Route.useNavigate();
  const tags = collectTags(posts);
  const tagged = filterByTag(posts, tag);
  const visible = filterByListGroup(tagged, category);
  const categoryKey = category ?? 'future-research';
  const categoryLabel = BLOG_CATEGORIES.find(c => c.key === categoryKey)!.label;
  const otherCategories = BLOG_CATEGORIES.filter(c => c.key !== categoryKey).map(c => ({ ...c,
    group: c.key === 'future-research' ? undefined : c.key,
    count: filterByListGroup(tagged, c.key === 'future-research' ? undefined : c.key).length,
  })).filter(c => c.count > 0);
  const otherCount = otherCategories.reduce((n,c) => n+c.count,0);
  const economy = category === 'current-economy';
  const listSearch = { ...(category ? { category } : {}), ...(tag ? { tag } : {}) };

  if (view === 'graph') return <Suspense fallback={<p role="status" lang="ja" {...stylex.props(graph.status)}>graph viewを準備しています…</p>}>
    <ParagraphGraph key={search.preview ?? 'production'} search={search} onChange={next => { void navigate({ search: { view: 'graph', ...listSearch, ...next }, replace: next.article === search.article && next.node === search.node, resetScroll: false }); }} />
  </Suspense>;

  return (
    <div {...stylex.props(blog.grid)}>
      <div aria-hidden="true" {...stylex.props(knowdes.spacer)} />
      <div>
        <nav aria-label="ブログの表示" lang="ja" {...stylex.props(graph.viewSwitch, knowdes.firstSwitch)}>
          <Link to="/knowdes" search={listSearch} aria-current={!view ? 'page' : undefined} {...stylex.props(graph.button, !view && graph.buttonActive)}>一覧</Link>
          <Link to="/knowdes" search={{ view: 'graph', ...listSearch }} aria-current={view === 'graph' ? 'page' : undefined} {...stylex.props(graph.button, view === 'graph' && graph.buttonActive)}>graph view</Link>
        </nav>
        <nav aria-label="記事の区分" lang="ja" {...stylex.props(graph.viewSwitch)}>
          {BLOG_CATEGORIES.map(c => <Link key={c.key} to="/knowdes" activeOptions={{ exact: true }} search={{ ...(c.key === 'future-research' ? {} : { category: c.key }), ...(tag ? { tag } : {}) }} aria-current={categoryKey === c.key ? 'page' : undefined} {...stylex.props(graph.button, categoryKey === c.key && graph.buttonActive)}>{c.label}</Link>)}
        </nav>
        {tags.length > 0 && (
          <nav aria-label="Filter posts by tag" {...stylex.props(blog.filters, knowdes.filters)}>
            <span {...stylex.props(shared.label, blog.filtersLabel)}>Tags</span>
            <Link to="/knowdes" search={category ? { category } : {}} activeOptions={{ exact: true }} {...stylex.props(shared.label, blog.filter, !tag && blog.filterActive)}>All</Link>
            {tags.map((name) => (
              <Link key={name} to="/knowdes" search={{ ...(category ? { category } : {}), tag: name }} activeOptions={{ exact: true }} {...stylex.props(shared.label, blog.filter, tag === name && blog.filterActive)}>
                {name}
              </Link>
            ))}
          </nav>
        )}

        {isLegacyTag(tag) && <p lang="ja" {...stylex.props(blog.empty)}>以前のタグ「{tag}」が付いていた記事を表示しています。</p>}
        <p {...stylex.props(shared.label, blog.listMeta)} aria-live="polite">
          <span>{tag ? `Tagged “${tag}”` : categoryLabel}</span>
          <span>{visible.length} {visible.length === 1 ? 'post' : 'posts'}</span>
        </p>

        {tag && otherCategories.map(c => <p key={c.key} lang="ja" {...stylex.props(blog.empty)}><Link to="/knowdes" search={{ tag, ...(c.group ? { category: c.group } : {}) }} {...stylex.props(shared.textLink)}>{c.label}にも{c.count}件</Link></p>)}
        {visible.length > 0 ? (
          <ul {...stylex.props(blog.list)}>
            {visible.map((post) => (
              <li key={post.slug} {...stylex.props(blog.item, !economy && blog.itemWithoutDate)}>
                {(economy || post.draft) && <p {...stylex.props(shared.label, blog.itemDate)}>
                  {economy && <time dateTime={post.date}>{formatPostDate(post.date)}</time>}
                  {post.draft && <span {...stylex.props(blog.draftBadge)}>Draft</span>}
                </p>}
                <article lang={post.lang} aria-labelledby={`post-${post.slug}`}>
                  <h2 id={`post-${post.slug}`} {...stylex.props(blog.itemTitle)}>
                    <Link to="/knowdes/$slug" params={{ slug: post.slug }} {...stylex.props(blog.itemLink)}>{post.title}</Link>
                  </h2>
                  <p {...stylex.props(blog.itemDescription)}>{post.description}</p>
                  {post.tags.length > 0 && (
                    <ul aria-label="Tags" {...stylex.props(blog.tags)}>
                      {post.tags.map((name) => (
                        <li key={name}><Link to="/knowdes" search={{ ...(category ? { category } : {}), tag: name }} {...stylex.props(blog.tagLink)}>#{name}</Link></li>
                      ))}
                    </ul>
                  )}
                </article>
              </li>
            ))}
          </ul>
        ) : (
          <div {...stylex.props(blog.list)}>
            <p {...stylex.props(blog.empty)}>
              {tag ? otherCount > 0 ? `この区分には「${tag}」の記事がありません。 ` : `No posts are tagged “${tag}”. ` : 'No posts yet. '}
              {tag && <Link to="/knowdes" search={category ? { category } : {}} {...stylex.props(shared.textLink)}>Show all posts <span aria-hidden="true">→</span></Link>}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
