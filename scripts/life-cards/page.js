// The /life-cards/ page script. scripts/build-life-cards.ts inlines it after reading.js, inside one IIFE, with the
// deck for one language in #deck-data. Everything the reader writes stays in this browser (localStorage); nothing
// is sent anywhere. /fx/cards.js only decorates what this script renders.
const data = JSON.parse(document.getElementById('deck-data').textContent);
const { deck, ui, lang, glyphs } = data, cards = deck.cards;
const byId = new Map(cards.map((c, i) => [c.id, i]));
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const t = (text, values = {}) => String(text).replace(/\{(\w+)\}/g, (whole, key) => (key in values ? values[key] : whole));
const $ = id => document.getElementById(id);
const L = value => (value && typeof value === 'object' ? value[lang] : value);
const params = new URLSearchParams(location.search);

// --- Storage: per browser only, and the page works without it. ---
const store = {
  get(key) { try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } },
  remove(key) { try { localStorage.removeItem(key); } catch { /* unavailable */ } },
};
const SEED = 'life-cards-seed', DAYS = 'life-cards-days', LAST = 'life-cards-card', KEEP_DAYS = 400;
function deviceSeed() {
  let seed = store.get(SEED);
  if (typeof seed === 'string' && seed) return { seed, saved: true };
  const bytes = new Uint32Array(4);
  (globalThis.crypto?.getRandomValues ? crypto.getRandomValues(bytes) : bytes.forEach((_, i) => { bytes[i] = Math.random() * 2 ** 32; }));
  seed = Array.from(bytes, n => n.toString(36)).join('');
  // Without storage the day alone decides: still the same three all day, only not personal.
  return store.set(SEED, seed) ? { seed, saved: true } : { seed: 'shared', saved: false };
}
// When the browser refuses storage, today's spread lives in memory for this visit (it is still the day's spread).
let unsaved = null;
const days = () => { if (unsaved) return unsaved; const v = store.get(DAYS); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };
function saveDay(day, entry) {
  const all = days(); all[day] = entry;
  const keep = Object.keys(all).sort().slice(-KEEP_DAYS), trimmed = Object.fromEntries(keep.map(k => [k, all[k]]));
  if (unsaved) { unsaved = trimmed; return; }
  if (!store.set(DAYS, trimmed)) unsaved = trimmed;
}

// --- Card faces ---
const suitOf = Object.fromEntries(deck.suits.map(s => [s.id, s])), rankOf = Object.fromEntries(deck.ranks.map(r => [r.id, r])), arcOf = Object.fromEntries(deck.arcs.map(a => [a.id, a]));
function label(c) {
  if (c.arcana === 'major') return `${c.numeral} · ${L(arcOf[c.arc]?.name)}`;
  return `${L(suitOf[c.suit].name)} · ${L(rankOf[c.rank].name)}`;
}
function glyph(c) {
  if (c.legacyId && glyphs.legacy[c.legacyId]) return glyphs.legacy[c.legacyId];
  if (c.arcana === 'major') return glyphs.major[c.id] ?? '';
  const emblem = glyphs.emblem[c.suit];
  if (/^\d+$/.test(c.rank)) {
    const p = glyphs.pips[c.rank], prop = glyphs.props?.[c.id];
    return (prop ? `<g transform="translate(${glyphs.propAt[0]} ${glyphs.propAt[1]})" stroke-width="1.2">${prop}</g>` : '') + p.at.map(([x, y]) => `<g transform="translate(${x} ${y}) scale(${p.scale})" stroke-width="${(1.5 / p.scale).toFixed(2)}">${emblem}</g>`).join('');
  }
  return `<g transform="translate(100 112) scale(2.6)" stroke-width="0.6">${emblem}</g>${glyphs.court[c.rank] ?? ''}`;
}
const art = c => `<svg viewBox="0 0 200 230" role="img" aria-label="${e(t(ui.artLabel, { name: L(c.name) }))}"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${glyphs.frame}${glyph(c)}<path opacity=".7" d="M36 57L39 49L42 57L39 65ZM158 57L161 49L164 57L161 65Z"/></g></svg>`;
const face = (c, heading = 'h2') => `<div class="tarot" data-arcana="${c.arcana}"${c.suit ? ` data-suit="${c.suit}"` : ''}><div class="roman">${e(label(c))}</div>${art(c)}<${heading} class="name">${e(L(c.name))}</${heading}><p class="essence">${e(L(c.essence))}</p></div>`;
const postUrl = slug => `${lang === 'en' ? '/en' : ''}/knowdes/${encodeURIComponent(slug)}`;
const sources = c => `<details><summary>${e(ui.sources)}</summary><ul>${c.sources.map(s => `<li><a href="${postUrl(s.slug)}">${e(L(s.title) || s.slug)}</a><p>${e(L(s.learning))}</p></li>`).join('')}</ul></details>`;
const actions = c => `<ul class="actions">${c.today.map(a => `<li><span class="mode">${e(ui.mode[a.mode] ?? a.mode)} · ${e(t(ui.minutes, { n: a.minutes }))}</span>${e(L(a))}</li>`).join('')}</ul>`;

// --- Views ---
function show(view) {
  document.querySelectorAll('main>section').forEach(el => { el.hidden = el.id !== view; });
  document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
}
let selected = 0;
{ const last = byId.get(store.get(LAST)); if (last !== undefined) selected = last; }
function render(i, announce = false) {
  selected = i; const c = cards[i];
  $('card-front').innerHTML = face(c);
  $('counter').textContent = `${i + 1} / ${cards.length}`;
  const practice = (title, tag, text) => (text ? `<section class="practice"><h3>${e(title)} <span>${e(tag)}</span></h3><p>${e(text)}</p></section>` : '');
  $('card-detail').innerHTML = `<div class="kicker">${e(label(c))} · ${e(L(c.name))}</div><h2 class="question">${e(L(c.question))}</h2>`
    + `<p class="light">${e(L(c.light))}</p>`
    + `<section class="practice"><h3>${e(ui.todayAction)} <span>TODAY</span></h3>${actions(c)}</section>`
    + practice(ui.month, 'THIS MONTH', L(c.month)) + practice(ui.year, 'OVER A YEAR', L(c.year))
    + `<div class="shadow"><strong>${e(ui.shadow)}</strong>${e(L(c.shadow))}</div>` + sources(c);
  store.set(LAST, c.id);
  if (announce) { $('status').textContent = t(ui.opened, { name: L(c.name) }); window.scrollTo({ top: 0, behavior: 'instant' }); }
}
const open = i => { render(i, true); show('reading'); $('draw').focus({ preventScroll: true }); window.scrollTo({ top: 0, behavior: 'instant' }); };

// --- Today's three ---
let today = '', seed = { seed: 'shared', saved: false };
function spreadFor(entry) {
  const ids = Array.isArray(entry?.cards) ? entry.cards.map(id => byId.get(id)) : [];
  return ids.length === 3 && ids.every(i => i !== undefined) && new Set(ids).size === 3 ? ids : null;
}
function renderToday(announce = false) {
  today = dayKey(new Date());
  $('today-date').textContent = t(ui.dateLine, { date: new Intl.DateTimeFormat(lang, { dateStyle: 'full' }).format(new Date()) });
  const entry = days()[today], spread = spreadFor(entry);
  $('before').hidden = Boolean(spread); $('spread').hidden = !spread;
  $('storage-note').hidden = !unsaved;
  if (!spread) { $('draw-today').disabled = false; renderHistory(); return; }
  const trio = spread.map(i => cards[i]);
  $('spread-cards').innerHTML = deck.positions.map((p, k) => `<li class="seat"><div class="seat-head"><span class="kicker">${k + 1} · ${e(L(p.name))}</span><p>${e(L(p.prompt))}</p></div>`
    + `<button class="mini" type="button" data-card="${spread[k]}" aria-label="${e(t(ui.readCard, { position: L(p.name), name: L(trio[k].name) }))}">${face(trio[k], 'div')}</button>`
    + `<p class="seat-text">${e(L(trio[k].positions[p.id]))}</p></li>`).join('');
  $('together').innerHTML = compose(deck, trio, lang).map(s => `<p>${e(s)}</p>`).join('');
  $('move-actions').innerHTML = actions(trio[2]);
  $('tilt').innerHTML = `<strong>${e(ui.tiltSign)}</strong>${e(L(trio[1].shadow))}`;
  const before = entry.before && Object.values(entry.before).some(Boolean) ? entry.before : null;
  $('before-shown').hidden = !before;
  if (before) $('before-shown').innerHTML = `<h3>${e(ui.beforeTitle)}</h3><dl>${ui.beforeFields.map(f => (before[f.id] ? `<dt>${e(f.label)}</dt><dd>${e(before[f.id])}</dd>` : '')).join('')}</dl>`;
  $('journal-fields').innerHTML = deck.journal.map((q, k) => `<label><span>${e(L(q))}</span><textarea rows="2" data-note="${k}">${e(entry.notes?.[k] ?? '')}</textarea></label>`).join('');
  renderHistory();
  if (announce) $('status').textContent = t(ui.drawn, { names: trio.map(c => L(c.name)).join(lang === 'ja' ? '、' : ', ') });
}
function draw(arrived = false) {
  if (spreadFor(days()[today])) return renderToday();
  const before = Object.fromEntries(ui.beforeFields.map(f => [f.id, ($(`before-${f.id}`).value || '').trim().slice(0, 500)]));
  const spread = drawThree(cards.length, seed.seed, today);
  saveDay(today, { cards: spread.map(i => cards[i].id), before, notes: ['', '', ''] });
  renderToday(true);
  const reveal = () => { $('spread').scrollIntoView({ block: 'start', behavior: 'instant' }); $('spread-title').focus({ preventScroll: true }); };
  if (!arrived) return reveal();
  // Arriving from the home card, the page may still be in its cross-document view transition: scrolling now would
  // abort it. Move to the spread once that transition has finished (or at once where there is none).
  if (!('onpagereveal' in window)) return reveal();
  addEventListener('pagereveal', event => {
    const vt = event.viewTransition;
    if (!vt) return reveal();
    // An aborted transition rejects `ready`; that is not an error of the page, so it is handled here.
    vt.ready.catch(() => undefined);
    vt.finished.catch(() => undefined).then(reveal);
  }, { once: true });
}
function renderHistory() {
  const all = days(), list = Object.keys(all).filter(d => d !== today && spreadFor(all[d])).sort().reverse();
  $('history').hidden = Boolean(unsaved);
  $('history-list').innerHTML = list.length
    ? list.map(d => `<li><time datetime="${e(d)}">${e(d)}</time> <span>${spreadFor(all[d]).map((i, k) => `${e(L(deck.positions[k].name))}: <button type="button" class="link" data-card="${i}">${e(L(cards[i].name))}</button>`).join(' / ')}</span>${all[d].notes?.some(Boolean) ? `<p>${all[d].notes.filter(Boolean).map(e).join(' · ')}</p>` : ''}</li>`).join('')
    : `<li class="empty">${e(ui.historyEmpty)}</li>`;
  $('history-clear').hidden = !list.length && !spreadFor(all[today]);
}

// --- Wiring ---
$('deck-title').textContent = L(deck.title).split(' — ')[0];
document.title = L(deck.title);
$('intro').textContent = L(deck.intro);
$('rules').innerHTML = deck.rules.map(r => `<li>${e(L(r))}</li>`).join('');
document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => show(b.dataset.view)));
$('draw').addEventListener('click', () => { const n = cards.length; render((selected + 1 + Math.floor(Math.random() * (n - 1))) % n, true); });
$('previous').addEventListener('click', () => render((selected + cards.length - 1) % cards.length, true));
$('next').addEventListener('click', () => render((selected + 1) % cards.length, true));
$('draw-today').addEventListener('click', () => draw());
$('journal-fields').addEventListener('input', event => {
  const k = Number(event.target.dataset?.note); if (!Number.isInteger(k)) return;
  const all = days(), entry = all[today]; if (!entry) return;
  entry.notes = [0, 1, 2].map(i => (i === k ? event.target.value.slice(0, 2000) : entry.notes?.[i] ?? ''));
  saveDay(today, entry);
});
$('history-clear').addEventListener('click', () => {
  if (!window.confirm(ui.clearConfirm)) return;
  store.remove(DAYS); store.remove(LAST); $('status').textContent = ui.cleared; renderToday();
});
document.addEventListener('click', event => {
  const button = event.target.closest?.('[data-card]'); if (!button) return;
  open(Number(button.dataset.card));
});
document.querySelectorAll('[data-legacy]').forEach(b => b.dataset.card = String(cards.findIndex(c => c.legacyId === b.dataset.legacy)));
$('grid').innerHTML = deck.groups.map(g => `<h2 class="group">${e(g.name)}</h2><div class="grid">${g.cards.map(i => `<button class="mini" type="button" data-card="${i}" aria-label="${e(t(ui.readOne, { name: L(cards[i].name) }))}">${face(cards[i], 'div')}<div class="caption">${e(L(cards[i].question))}</div></button>`).join('')}</div>`).join('');
$('print').addEventListener('click', () => window.print());
window.addEventListener('beforeprint', () => {
  if ($('print-deck').childElementCount) return;
  $('print-deck').innerHTML = cards.map(c => `<article class="print-card"><div>${art(c)}<p class="print-essence">${e(L(c.essence))}</p></div><div><h2>${e(label(c))} ${e(L(c.name))}</h2><p>${e(L(c.question))}</p><h3>${e(ui.todayAction)}</h3>${c.today.map(a => `<p>${e(L(a))}</p>`).join('')}<h3>${e(ui.shadow)}</h3><p>${e(L(c.shadow))}</p><p class="print-sources">${c.sources.map(s => `70ki8suda.com${postUrl(s.slug)}`).join('<br>')}</p></div></article>`).join('');
});
// A new day while the page stays open: tomorrow's form, not yesterday's three.
const refresh = () => { if (dayKey(new Date()) !== today) renderToday(); };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh(); });
window.addEventListener('focus', refresh);

seed = deviceSeed();
if (!seed.saved) unsaved = {};
render(selected);
renderToday();
if (params.get('draw') === '1') draw(true);
show(params.get('view') === 'all' || params.get('view') === 'year' || params.get('view') === 'reading' ? params.get('view') : 'today');
