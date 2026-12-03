/**
 * Generates public/life-cards/index.html and public/en/life-cards/index.html from content/life-cards/:
 * deck.json (Fable's 78 cards and relations, bilingual), glyphs.json, legacy-glyphs.json and roadmap.json.
 * Each page carries only its own language and needs no request after it loads (printing works offline).
 *
 *   npm run life-cards:build          write both pages
 *   npm run life-cards:build -- --check   fail if either page is out of date
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

type Lang = 'ja' | 'en';
const root = fileURLToPath(new URL('..', import.meta.url));
const read = (path: string) => readFileSync(`${root}/${path}`, 'utf8');
const json = (path: string) => JSON.parse(read(path));

export const PAGES: Record<Lang, string> = { ja: 'public/life-cards/index.html', en: 'public/en/life-cards/index.html' };

const UI = {
  ja: {
    pageTitle: '暮らしのアルカナ', eyebrow: ['A field guide to a gentler life', 'KNo(w)des · Personal deck'], other: { href: '/en/life-cards/?lang=en', lang: 'en', text: 'English' },
    views: { today: '今日の三枚', reading: '一枚を読む', all: 'すべてのカード', year: '月と年の道すじ' }, viewsLabel: 'デッキの表示',
    rulesTitle: '使い方と境界', drawToday: '今日の三枚を引く', beforeLead: '引く前に、できれば三行だけ。書かなくても引けます。書いたことはこの端末の中にだけ残ります。',
    beforeFields: [{ id: 'option', label: 'いま選ぼうとしている案' }, { id: 'doubt', label: '迷っている理由' }, { id: 'avoid', label: 'いちばん避けたいこと' }],
    beforeTitle: '引く前の三行', dateLine: '{date}', spreadTitle: '今日の三枚', together: '三枚を合わせて読む', move: '今日の一手', tiltSign: 'やりすぎの合図（影のカードから）',
    journal: '書きとめる', journalNote: 'メモはこの端末の中にだけ保存されます。', history: 'これまでの三枚', historyEmpty: 'まだ記録はありません。明日から、ここに日ごとの三枚が並びます。', clear: 'この端末の記録を消す', clearConfirm: 'この端末に保存した三枚とメモをすべて消します。よろしいですか。', cleared: '記録を消しました。',
    storageNote: 'このブラウザでは記録を保存できないため、今日の三枚は日付だけから決まり、メモは残りません。', drawn: '今日の三枚: {names}',
    readCard: '{position}: {name}を詳しく読む', readOne: '{name}を読む', opened: '{name}のカードを開きました', artLabel: '{name}を表す象徴画',
    drawOne: '一枚を引く ↗', previous: '前のカード', next: '次のカード', todayAction: '今日、試すこと', month: '今月、試すこと', year: '一年かけて育てること', shadow: '偏りに気づいたら', sources: 'このカードにつながる記事',
    mode: { solo: 'ひとりで', with: '誰かと' }, minutes: '{n}分', allLabel: 'すべてのカード', majorGroup: '大アルカナ', footer: '構想・カード文：Claude Fable<br>記事の学びから生まれた、暮らしへの応用です。', print: '全カードを印刷する', printLabel: '印刷用カード',
  },
  en: {
    pageTitle: 'Arcana of Living', eyebrow: ['A field guide to a gentler life', 'KNo(w)des · Personal deck'], other: { href: '/life-cards/?lang=ja', lang: 'ja', text: '日本語' },
    views: { today: "Today's three", reading: 'Read one card', all: 'All cards', year: 'The path through months and years' }, viewsLabel: 'Deck views',
    rulesTitle: 'How to use it, and its limits', drawToday: "Draw today's three", beforeLead: 'Before drawing, three lines if you can. You can draw without them. Whatever you write stays on this device.',
    beforeFields: [{ id: 'option', label: 'The option you are leaning toward' }, { id: 'doubt', label: 'Why you hesitate' }, { id: 'avoid', label: 'What you most want to avoid' }],
    beforeTitle: 'Your three lines before drawing', dateLine: '{date}', spreadTitle: "Today's three", together: 'Reading the three together', move: "Today's move", tiltSign: 'Sign of leaning too far (from the shade card)',
    journal: 'Write it down', journalNote: 'Notes are saved on this device only.', history: 'Earlier draws', historyEmpty: 'Nothing yet. From tomorrow, each day’s three will be listed here.', clear: 'Clear what this device saved', clearConfirm: 'This removes every spread and note saved on this device. Continue?', cleared: 'Cleared.',
    storageNote: "This browser cannot save, so today's three come from the date alone and notes are not kept.", drawn: "Today's three: {names}",
    readCard: '{position}: read {name}', readOne: 'Read {name}', opened: 'Opened {name}', artLabel: 'Symbolic image for {name}',
    drawOne: 'Draw one card ↗', previous: 'Previous card', next: 'Next card', todayAction: 'To try today', month: 'To try this month', year: 'To grow over a year', shadow: 'Noticing the tilt', sources: 'Articles behind this card',
    mode: { solo: 'Alone', with: 'With someone' }, minutes: '{n} min', allLabel: 'All cards', majorGroup: 'Major arcana', footer: 'Concept &amp; card text: Claude Fable<br>An everyday application born from the learnings in these articles.', print: 'Print all cards', printLabel: 'Cards for printing',
  },
} as const;

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/** Drops the other language from every `{ja, en}` pair, keeping the shape the reading code indexes by `[lang]`. */
export function forLanguage(value: unknown, lang: Lang): unknown {
  const other = lang === 'ja' ? 'en' : 'ja';
  if (Array.isArray(value)) return value.map(v => forLanguage(v, lang));
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    const bilingual = 'ja' in (value as object) && 'en' in (value as object);
    return Object.fromEntries(entries.filter(([k]) => !(bilingual && k === other)).map(([k, v]) => [k, forLanguage(v, lang)]));
  }
  return value;
}

const CSS = read('scripts/life-cards/page.css');

export function buildPage(lang: Lang): string {
  const deck = json('content/life-cards/deck.json'), glyphs = json('content/life-cards/glyphs.json');
  const legacy = json('content/life-cards/legacy-glyphs.json').glyphs, roadmap = json('content/life-cards/roadmap.json').html[lang];
  const ui = UI[lang];
  const groups = [{ name: ui.majorGroup, cards: [] as number[] }, ...deck.suits.map((s: { name: Record<Lang, string> }) => ({ name: s.name[lang], cards: [] as number[] }))];
  deck.cards.forEach((c: { arcana: string; suit?: string }, i: number) => groups[c.arcana === 'major' ? 0 : 1 + deck.suits.findIndex((s: { id: string }) => s.id === c.suit)].cards.push(i));
  const payload = {
    lang, ui: { ...ui, views: undefined, footer: undefined, eyebrow: undefined, other: undefined },
    deck: { ...(forLanguage(deck, lang) as object), groups },
    glyphs: { frame: glyphs.frame, major: glyphs.major, emblem: glyphs.emblem, pips: glyphs.pips, court: glyphs.court, props: glyphs.props, propAt: glyphs.propAt, legacy },
  };
  const data = JSON.stringify(payload).replace(/</g, '\\u003c');
  const script = read('scripts/life-cards/reading.js').replace(/^export /gm, '') + '\n' + read('scripts/life-cards/page.js');
  const url = `https://70ki8suda.com${lang === 'en' ? '/en' : ''}/life-cards/`;
  const v = ui.views;
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="alternate" hreflang="ja" href="https://70ki8suda.com/life-cards/">
<link rel="alternate" hreflang="en" href="https://70ki8suda.com/en/life-cards/">
<link rel="alternate" hreflang="x-default" href="https://70ki8suda.com/life-cards/">
<link rel="canonical" href="${url}">
<title>${esc(ui.pageTitle)}</title>
<!-- Generated by scripts/build-life-cards.ts from content/life-cards/. Edit those, then npm run life-cards:build. -->
<style>
${CSS}</style><link rel="stylesheet" href="/fx/cards.css">
</head>
<body>
<header><div class="brand"><span class="eyebrow">${ui.eyebrow[0]}</span><span class="eyebrow">${ui.eyebrow[1]}</span><a href="${ui.other.href}" hreflang="${ui.other.lang}" lang="${ui.other.lang}" class="eyebrow">${ui.other.text}</a></div><h1 id="deck-title">${esc(ui.pageTitle)}</h1><p id="intro"></p><nav class="nav" aria-label="${esc(ui.viewsLabel)}"><button type="button" data-view="today" aria-pressed="true">${esc(v.today)}</button><button type="button" data-view="reading" aria-pressed="false">${esc(v.reading)}</button><button type="button" data-view="all" aria-pressed="false">${esc(v.all)}</button><button type="button" data-view="year" aria-pressed="false">${esc(v.year)}</button></nav></header>
<main><section id="today" class="today" aria-labelledby="today-title"><div class="today-head"><h2 id="today-title" class="sr-only">${esc(v.today)}</h2><p id="today-date" class="kicker"></p><details class="rules"><summary>${esc(ui.rulesTitle)}</summary><ol id="rules"></ol></details></div>`
    + `<div id="before" class="before"><p class="lead">${esc(ui.beforeLead)}</p>${ui.beforeFields.map(f => `<label for="before-${f.id}">${esc(f.label)}</label><input id="before-${f.id}" type="text" maxlength="500" autocomplete="off">`).join('')}<button class="draw" id="draw-today" type="button">${esc(ui.drawToday)}</button></div>`
    + `<div id="spread" class="spread" hidden><h2 id="spread-title" tabindex="-1">${esc(ui.spreadTitle)}</h2><ol id="spread-cards" class="seats"></ol><div id="before-shown" class="before-shown" hidden></div>`
    + `<section class="together"><h3>${esc(ui.together)}</h3><div id="together"></div></section><section class="practice"><h3>${esc(ui.move)} <span>TODAY</span></h3><div id="move-actions"></div><div id="tilt" class="shadow"></div></section>`
    + `<section class="journal"><h3>${esc(ui.journal)}</h3><p class="note">${esc(ui.journalNote)}</p><div id="journal-fields"></div></section></div>`
    + `<p id="storage-note" class="note" hidden>${esc(ui.storageNote)}</p><section id="history" class="history"><h3>${esc(ui.history)}</h3><ul id="history-list"></ul><button class="small-button" id="history-clear" type="button" hidden>${esc(ui.clear)}</button></section></section>`
    + `<section id="reading" class="reading" hidden><div class="card-wrap"><button class="draw" id="draw" type="button">${esc(ui.drawOne)}</button><div id="card-front" data-deck="deck-life"></div><div class="card-arrows"><button type="button" id="previous" aria-label="${esc(ui.previous)}">←</button><span id="counter"></span><button type="button" id="next" aria-label="${esc(ui.next)}">→</button></div></div><div class="details" id="card-detail" aria-live="polite"></div></section>`
    + `<section id="all" hidden aria-label="${esc(ui.allLabel)}"><div id="grid"></div></section><section id="year" class="plan" hidden>${roadmap}</section></main>
<footer><p>${ui.footer}</p><button class="small-button" id="print" type="button">${esc(ui.print)}</button></footer><div id="status" role="status" class="sr-only"></div><section class="print-deck" id="print-deck" aria-label="${esc(ui.printLabel)}"></section>
<script id="deck-data" type="application/json">${data}</script>
<script>
(()=>{'use strict';
${script}
})();
</script><script type="module" src="/fx/cards.js"></script></body></html>
`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const check = process.argv.includes('--check');
  let stale = 0;
  for (const lang of ['ja', 'en'] as const) {
    const html = buildPage(lang), path = `${root}/${PAGES[lang]}`;
    if (check) { if (readFileSync(path, 'utf8') !== html) { console.error(`${PAGES[lang]} is out of date: npm run life-cards:build`); stale++; } }
    else { writeFileSync(path, html); console.log(`wrote ${PAGES[lang]} (${html.length} bytes)`); }
  }
  process.exit(stale ? 1 : 0);
}
