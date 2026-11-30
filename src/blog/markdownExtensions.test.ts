import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ReactMarkdown from 'react-markdown';
import { describe, it, expect } from 'vitest';
import { markdownOptions } from './markdownOptions';
import { parseMarkdownVideo } from './markdownExtensions';
import { legacyGarysChapter } from './legacyPosts';
import { extractParagraphs } from './paragraphs';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';

const render = (source: string) => renderToStaticMarkup(createElement(ReactMarkdown, markdownOptions, source));

describe('long-form Markdown', () => {
  it('creates chapter anchors without displaying the authoring suffix', () => {
    const html = render('## 富とは何か {#wealth}\n\n[目次](#wealth)');
    expect(html).toContain('<h2 id="wealth">富とは何か</h2>');
    expect(html).toContain('href="#wealth"');
    expect(html).not.toContain('{#wealth}');
  });
  it('keeps duplicate IDs out and rejects unsafe anchor text', () => {
    const html = render('## A {#wealth}\n\n## B {#wealth}\n\n## C {#<script>}');
    expect(html.match(/id="wealth"/g)).toHaveLength(1);
    expect(html).not.toContain('<script>');
  });
  it('recognizes only a validated two-line YouTube block', () => {
    expect(parseMarkdownVideo('bReS9FLpgT4\nWhat is wealth?\n')).toEqual({ youtubeId: 'bReS9FLpgT4', title: 'What is wealth?' });
    for (const value of ['https://evil.test/embed\nBad', 'bReS9FLpgT4', 'bReS9FLpgT4\nTitle\nExtra']) {
      expect(parseMarkdownVideo(value)).toBeUndefined();
    }
    const html = render('```youtube\nbReS9FLpgT4\nWhat is wealth?\n```');
    expect(html).toContain('data-youtube-id="bReS9FLpgT4"');
    expect(html).not.toContain('<pre>');
  });
  it('reserves the licensed local image ratio and supplies a smaller mobile source', () => {
    const html = render('![住宅](/images/solarpunk/berlin-utopia.webp)');
    expect(html).toContain('width="1280" height="959"');
    expect(html).toContain('berlin-utopia-640.webp 640w');
    expect(html).toContain('berlin-utopia.webp 1280w');
    expect(render('![別の画像](/other.webp)')).not.toContain('width=');
  });
  it('continues dropping arbitrary HTML and unsafe links', () => {
    const html = render('<iframe src="https://evil.test"></iframe>\n\n[x](javascript:alert(1))\n\n```youtube\nhttps://evil.test\nBad\n```');
    expect(html).not.toContain('<iframe');
    expect(html).not.toContain('href="javascript:');
    expect(html).not.toContain('data-youtube-id');
    expect(html).toContain('<pre>');
  });
  it('renders only the explicit ==author marker== as <mark>, leaving standard emphasis, code and HTML rules alone', () => {
    const html = render('彼は、==相手が大切にするなら、目的になりうる==と答えました。***太字斜体***と**太字**と*斜体*、`a==b==c` はそのまま。<mark>raw</mark>');
    expect(html).toContain('彼は、<mark>相手が大切にするなら、目的になりうる</mark>と答えました。');
    expect(html.match(/<mark>/g)).toHaveLength(1);
    expect(html).toContain('<em><strong>太字斜体</strong></em>');
    expect(html).toContain('<strong>太字</strong>');
    expect(html).toContain('<em>斜体</em>');
    expect(html).toContain('<code>a==b==c</code>');
    expect(render('a == b と c == d、====、== 空白 ==')).not.toContain('<mark>');
    expect(render('```\n==x==\n```')).toContain('==x==');
  });
  it('keeps the marker out of paragraph text and anchors so annotations match the rendered text', () => {
    const parse = (source: string) => extractParagraphs(unified().use(remarkParse).use(remarkGfm).parse(source));
    const [marked] = parse('彼は、==目的になりうる==と答えました。');
    const [plain] = parse('彼は、目的になりうると答えました。');
    expect(marked.text).toBe('彼は、目的になりうると答えました。');
    expect(marked.anchor).toBe(plain.anchor);
    expect(render('彼は、==目的になりうる==と答えました。')).toContain(`id="${plain.anchor}"`);
  });
  it('only redirects exact legacy slugs', () => {
    expect(legacyGarysChapter('garys-understand-economy-1-what-is-wealth')).toBe('wealth');
    expect(legacyGarysChapter('toString')).toBeUndefined();
    expect(legacyGarysChapter('unknown')).toBeUndefined();
  });
});
