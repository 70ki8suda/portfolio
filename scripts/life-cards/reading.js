// The daily three-card reading of /life-cards/, with no dependencies: inlined into the page by
// scripts/build-life-cards.ts and imported as is by the unit tests. `compose` follows the reference
// implementation `compose()` in Fable's build_deck.py; keep the two in step.

/** The reader's own calendar day, `YYYY-MM-DD`. */
export function dayKey(date) {
  const pad = n => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** 32-bit hash of a string (FNV-1a, then a final avalanche). */
export function hash(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  h ^= h >>> 16; h = Math.imul(h, 0x7feb352d); h ^= h >>> 15; h = Math.imul(h, 0x846ca68b); h ^= h >>> 16;
  return h >>> 0;
}

/** Deterministic numbers in [0, 1) from a 32-bit seed (mulberry32). */
export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Three different card indices out of `count`, the same for the same device seed and day: ground, blind, move.
 * A partial Fisher–Yates shuffle, so every ordered triple is equally likely.
 */
export function drawThree(count, seed, day) {
  if (count < 3) throw new Error('a deck needs at least three cards');
  const next = random(hash(`${seed}|${day}`)), order = Array.from({ length: count }, (_, i) => i);
  for (let i = 0; i < 3; i++) {
    const j = i + Math.floor(next() * (count - i));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order.slice(0, 3);
}

const fill = (template, values) => template.replace(/\{(\w+)\}/g, (whole, key) => (key in values ? values[key] : whole));

/**
 * The integrated reading of a spread `[ground, blind, move]`: the linking sentence, then at most three relation
 * sentences in Fable's order (a hand-written pair, the number of majors, the suits, the flow of ranks).
 */
export function compose(deck, trio, lang) {
  const rel = deck.relations, [g, b, m] = trio;
  const suitName = Object.fromEntries(deck.suits.map(s => [s.id, s.name[lang]]));
  const rank = Object.fromEntries(deck.ranks.map(r => [r.id, r]));
  const out = [fill(rel.template[lang], { ground: g.threads.ground[lang], blind: b.threads.blind[lang], move: m.threads.move[lang] })];
  const ids = new Set(trio.map(c => c.id)), extra = [];
  const pair = rel.pairs.find(p => ids.has(p.a) && ids.has(p.b));
  if (pair) extra.push(pair[lang]);
  const majors = trio.filter(c => c.arcana === 'major').length;
  extra.push(rel.majorCount[String(majors)][lang]);
  const minors = trio.filter(c => c.arcana === 'minor'), suits = minors.map(c => c.suit);
  if (minors.length === 3) {
    const distinct = [...new Set(suits)];
    if (distinct.length === 1) extra.push(rel.suitPattern.all_same[suits[0]][lang]);
    else if (distinct.length === 2) {
      // Python's max(set(...), key=count): the suit that appears twice.
      const dominant = distinct.find(s => suits.filter(x => x === s).length === 2);
      extra.push(fill(rel.suitPattern.pair[lang], { suit: suitName[dominant] }));
    } else {
      const absent = Object.keys(suitName).find(s => !suits.includes(s));
      extra.push(rel.suitAbsent[absent][lang]);
    }
  }
  const isNumber = c => /^\d+$/.test(c.rank);
  const courts = minors.filter(c => !isNumber(c)), numbers = minors.filter(isNumber);
  if (courts.length >= 2) extra.push(rel.rankFlow.court_two[lang]);
  else if (courts.length === 1) extra.push(fill(rel.rankFlow.court_present[lang], { role: rank[courts[0].rank].name[lang] }));
  else if (numbers.length >= 2) {
    const ranks = numbers.map(c => Number(c.rank));
    const duplicate = [...new Set(ranks)].find(r => ranks.filter(x => x === r).length > 1);
    const ascending = ranks.every((r, i) => i === 0 || ranks[i - 1] <= r), descending = ranks.every((r, i) => i === 0 || ranks[i - 1] >= r);
    if (duplicate !== undefined) extra.push(fill(rel.rankFlow.same_rank[lang], { stage: rank[String(duplicate)].stage[lang] }));
    else if (numbers.length === 3 && ascending) extra.push(rel.rankFlow.ascending[lang]);
    else if (numbers.length === 3 && descending) extra.push(rel.rankFlow.descending[lang]);
  }
  return [...out, ...extra.slice(0, 3)];
}
