import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { useLocale, useMessages } from '../i18n/messages';
import { localizePath, switchHref, type Locale } from '../i18n/locale';
import { useReducedMotion } from '../components/useReducedMotion';
import rawSections from './content.json';
import { aggregates, folios, links, mantra, senseRows, senseNotes, sources, truths, type SutraSection } from './model';
import { heartMessages } from './heart.messages';
import { Relations } from './Relations';
import './heart-sutra.css';

const sections: SutraSection[] = rawSections;
const PaperScene = lazy(() => import('./PaperScene'));
type Texts = (typeof heartMessages)['ja'];

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}

function InteractivePaper({ spread, focus, presence, onFailure }: { spread: boolean; focus: boolean; presence: boolean; onFailure: () => void }) {
  const [pointer, setPointer] = useState<[number, number]>([.27, .5]);
  useEffect(() => {
    let frame = 0;
    let last = 0;
    const move = (event: PointerEvent) => {
      if (frame || performance.now() - last < 33) return;
      const point: [number, number] = [event.clientX / innerWidth, 1 - (event.clientY - (event.pointerType === 'touch' ? 56 : 0)) / innerHeight];
      frame = requestAnimationFrame(() => { setPointer(point); last = performance.now(); frame = 0; });
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => { window.removeEventListener('pointermove', move); cancelAnimationFrame(frame); };
  }, []);
  return <PaperScene spread={spread} focus={focus} presence={presence} pointer={pointer} onFailure={onFailure} />;
}

function SourceLinks({ ids, locale }: { ids: string[]; locale: Locale }) {
  return <ul className="hs-source-links">{sources.filter(s => ids.includes(s.id)).map(s =>
    <li key={s.id}><a href={s.url} target="_blank" rel="noreferrer">{s.name} ↗</a><small>{s.note[locale]}</small></li>)}</ul>;
}

function SectionNotes({ section, locale, t }: { section: SutraSection; locale: Locale; t: Texts }) {
  return <section className="hs-note-section" data-section={section.id}>
    <h4>{section.title[locale]}</h4>
    <p className="hs-label">{t.original}</p><p className="hs-note-original" lang="ja">{section.original}</p>
    <p className="hs-label">{t.pronunciation}</p><p lang="ja">{section.reading}</p>
    <p className="hs-label">{locale === 'ja' ? '書き下し' : 'Japanese prose reading'}</p><p lang="ja">{section.kundoku}</p>
    <h5>{t.explanation}</h5><p>{section.explanation[locale]}</p>
    <h5>{t.glossary}</h5><dl>{section.terms.map(term => <div key={term.word} id={`term-${section.id}-${term.word}`}>
      <dt lang="ja"><ruby>{term.word}<rt>{term.reading}</rt></ruby></dt><dd>{term.meaning[locale]}</dd>
    </div>)}</dl>
    {section.kukai[locale] && <><h5>{t.interpretation}</h5><p>{section.kukai[locale]}</p></>}
    <h5>{t.sources}</h5><SourceLinks ids={section.sourceIds} locale={locale} />
  </section>;
}

function ThreadDrawing({ spread, focus }: { spread: boolean; focus: boolean }) {
  return <svg className="hs-thread-drawing" viewBox="0 0 500 360" aria-hidden="true" data-spread={spread} data-focus={focus}>
    {aggregates.map(([word], i) => {
      const x = spread ? 100 + i * 75 : 235 + i * 8;
      return <g key={word}><path d={`M${x} 20 C${x - 90} 115 ${x + 90} 225 ${x} 340`} />
        {spread && <text x={x} y="182">{word}</text>}</g>;
    })}
    {focus && [0, 1, 2, 3].map(i => <path key={i} className="hs-thread-relation" d={`M${100 + i * 75} ${75 + i * 60} q38 25 75 0`} />)}
  </svg>;
}

function Senses({ locale, t }: { locale: Locale; t: Texts }) {
  const [selected, setSelected] = useState(0);
  return <details className="hs-expansion"><summary>{t.expandSenses}</summary>
    <p className="hs-label">{t.supplied}</p>
    <div className="hs-sense-table" role="group" aria-label={t.expandSenses}>
      <div className="hs-sense-head"><span>{t.faculties}</span><span>{t.objects}</span><span>{t.consciousness}</span></div>
      {senseRows.map((row, i) => <button key={row[0]} className="hs-sense-row" aria-pressed={selected === i} onClick={() => setSelected(i)}>
        {row.slice(0, 3).map((word, j) => <span key={word}><span lang="ja">{word}</span><small>{locale === 'en' ? row[j + 3] : senseNotes[i][j]}</small></span>)}
      </button>)}
    </div><p>{t.sensesNote}</p>
  </details>;
}

function DependentLinks({ locale, t }: { locale: Locale; t: Texts }) {
  const [ceasing, setCeasing] = useState(false);
  const [active, setActive] = useState(0);
  return <details className="hs-expansion"><summary>{t.expandLinks}</summary>
    <p className="hs-label">{t.supplied}</p>
    <div className="hs-actions"><button aria-pressed={!ceasing} onClick={() => setCeasing(false)}>{t.arising}</button><button aria-pressed={ceasing} onClick={() => setCeasing(true)}>{t.ceasing}</button></div>
    <ol className="hs-links">{links.map((link, i) => <li key={link[0]} data-related={Math.abs(active - i) === 1}>
      <button aria-pressed={active === i} onClick={() => setActive(i)}><span lang="ja">{link[0]}{ceasing ? '尽' : ''}</span>
        {locale === 'en' && <small>{link[1]}{ceasing ? ' ceases' : ''}</small>}</button>
    </li>)}</ol>
    <p className="hs-selected" aria-live="polite"><span lang="ja">{links[active][0]}</span> — {links[active][locale === 'ja' ? 2 : 3]}</p>
    <p>{t.linksNote}</p>
  </details>;
}

function Mantra({ t }: { t: Texts }) {
  const [phrase, setPhrase] = useState(0);
  return <div className="hs-mantra">
    <div className="hs-mantra-phrases" role="group" aria-label="gate gate pāragate pārasaṃgate bodhi svāhā">
      {mantra.map(([text, reading, roman], i) => <button key={i} aria-pressed={phrase === i} onClick={() => setPhrase(i)}>
        <ruby lang="ja">{text}<rt>{reading}</rt></ruby><small lang="sa-Latn">{roman}</small>
      </button>)}
    </div><div className="hs-actions"><button onClick={() => setPhrase(p => (p + 4) % 5)}>{t.mantraPrev}</button><button onClick={() => setPhrase(p => (p + 1) % 5)}>{t.mantraNext} →</button></div>
    <p className="hs-hint">{t.mantraNote}</p>
  </div>;
}

const divisions = [
  { ja: '人法総通分', en: 'Person and Dharma', ids: [1] },
  { ja: '分別諸乗分 · 建・絶・相・二・一', en: 'Distinguishing the vehicles', ids: [2, 3, 4, 5, 6, 7] },
  { ja: '行人得益分', en: 'Benefits of practice', ids: [8, 9] },
  { ja: '総帰持明分', en: 'Returning to mantra', ids: [10] },
  { ja: '秘蔵真言分', en: 'The secret mantra', ids: [11, 12] },
];

function Overview({ locale, t }: { locale: Locale; t: Texts }) {
  const [character, setCharacter] = useState('空');
  const [kukai, setKukai] = useState(false);
  const [query, setQuery] = useState('');
  const full = sections.map(s => s.original.replaceAll(' ', '')).join('');
  const groups = kukai ? divisions.map(d => ({ title: d[locale], ids: d.ids })) : folios.map(f => ({ title: f.title[locale], ids: f.sections as readonly number[] }));
  const found = query.trim() ? sections.filter(s => [s.original, s.reading, s.title[locale], s.explanation[locale], ...s.terms.map(term => `${term.word} ${term.reading} ${term.meaning[locale]}`)].join(' ').toLowerCase().includes(query.trim().toLowerCase())) : [];
  return <section id="atlas" className="hs-atlas" aria-labelledby="atlas-title">
    <header><p className="hs-label">262 / {t.overview}</p><h2 id="atlas-title">{locale === 'ja' ? '字のあいだに。' : 'Between the characters.'}</h2><p>{t.overviewNote}</p></header>
    <Relations locale={locale} />
    <div className="hs-actions" role="group" aria-label={t.grouping}>
      <button aria-pressed={!kukai} onClick={() => setKukai(false)}>{t.editorial}</button><button aria-pressed={kukai} onClick={() => setKukai(true)}>{t.kukai}</button>
    </div>
    <p className="hs-character-count" aria-live="polite"><span lang="ja">{character}</span> / {[...full].filter(c => c === character).length} {t.occurrence}</p>
    <div className="hs-character-map">{groups.map((group, i) => <div className="hs-character-group" key={i}>
      <h3>{group.title}</h3><div>{sections.filter(s => group.ids.includes(s.id)).map(s => <span className="hs-character-section" key={s.id}>
        {[...s.original.replaceAll(' ', '')].map((char, j) => <button key={j} lang="ja" aria-label={`${char} · ${s.title[locale]} · ${j + 1}`} aria-pressed={character === char} onClick={() => setCharacter(char)}>{char}</button>)}
        <a className="hs-character-jump" href={`#${folios.find(f => (f.sections as readonly number[]).includes(s.id))!.id}`} aria-label={`${t.returnText}: ${s.title[locale]}`}>↗</a>
      </span>)}</div>
    </div>)}</div>
    <div className="hs-search"><label htmlFor="sutra-search">{t.search}</label><input id="sutra-search" type="search" value={query} onChange={event => setQuery(event.target.value)} />
      {query.trim() && <div aria-live="polite"><h3>{t.results} · {found.length}</h3>{found.length ? <ul>{found.map(s => <li key={s.id}><a href={`#${folios.find(f => (f.sections as readonly number[]).includes(s.id))!.id}`}>{s.title[locale]} ↗</a><p>{s.explanation[locale]}</p></li>)}</ul> : <p>{t.noResults}</p>}</div>}
    </div>
  </section>;
}

export function HeartSutra() {
  const locale = useLocale();
  const t = useMessages(heartMessages);
  const osReduced = useReducedMotion();
  const [quiet, setQuiet] = useState(false);
  const [graphics, setGraphics] = useState(true);
  const [webgl, setWebgl] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [reading, setReading] = useState(false);
  const [spread, setSpread] = useState(false);
  const [focus, setFocus] = useState(false);
  const [active, setActive] = useState('opening');
  const reduced = osReduced || quiet;
  useEffect(() => {
    setHydrated(true);
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2');
    setWebgl(Boolean(context));
    context?.getExtension('WEBGL_lose_context')?.loseContext();
    let observer: IntersectionObserver;
    const observe = () => {
      observer?.disconnect();
      // IntersectionObserver percentage margins resolve against width, even vertically.
      // Pixel margins keep the reading band nonempty on wide, short screens.
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting) setActive(entry.target.id);
      }, { rootMargin: `-${Math.round(innerHeight * .15)}px 0px -${Math.round(innerHeight * .55)}px 0px` });
      document.querySelectorAll('.hs-folio, #opening, #atlas, #sources').forEach(el => observer.observe(el));
    };
    observe();
    window.addEventListener('resize', observe);
    return () => { observer.disconnect(); window.removeEventListener('resize', observe); };
  }, []);
  return <div className="heart-sutra" lang={locale} data-quiet={reduced} data-reading={reading} data-ready={hydrated} data-active={active}>
    <a className="hs-skip" href="#s01">{t.skip}</a>
    <div className="hs-backdrop" aria-hidden="true">
      {webgl && graphics && !reduced && <SceneBoundary><Suspense fallback={null}><InteractivePaper spread={spread} focus={focus} presence={active === 'opening'} onFailure={() => setWebgl(false)} /></Suspense></SceneBoundary>}
    </div>
    <header className="hs-topbar"><a className="hs-brand" href="#opening"><span lang="ja">照見</span><small>SHŌKEN</small></a>
      <nav aria-label={t.read}><a href="#atlas">{t.overview}</a><a href="#sources">{t.sources}</a><a href={switchHref('/heart-sutra', locale === 'ja' ? 'en' : 'ja')}>{locale === 'ja' ? 'EN' : '日本語'}</a></nav>
      <details className="hs-settings"><summary>{t.settings}</summary><div>
        <label><input type="checkbox" checked={reading} onChange={e => setReading(e.target.checked)} />{t.reading}</label>
        <label><input type="checkbox" checked={reduced} disabled={osReduced} onChange={e => setQuiet(e.target.checked)} />{t.motion}</label>
        <label><input type="checkbox" checked={graphics} onChange={e => setGraphics(e.target.checked)} />{t.graphics}</label>
      </div></details>
    </header>
    <nav className="hs-folio-nav" aria-label={t.editorial}>{folios.map(f => <a key={f.id} href={`#${f.id}`} aria-label={`${f.number} ${f.title[locale]}`} aria-current={active === f.id ? 'location' : undefined}><span lang="ja">{f.number}</span></a>)}</nav>
    <main>
      <section id="opening" className="hs-opening">
        <div className="hs-opening-mark" aria-hidden="true">{(!webgl || !graphics || reduced) && <ThreadDrawing spread={spread} focus={focus} />}</div>
        <div className="hs-opening-title"><p className="hs-label">{t.eyebrow}</p><h1 lang="ja">般若心経</h1><p className="hs-subtitle">{t.subtitle}</p><p className="hs-introduction">{t.introduction}</p>
          <div className="hs-actions"><a className="hs-primary" href="#s01">{t.enter} <span>↓</span></a><a href="#atlas">{t.overview} ↗</a></div>
        </div><p className="hs-opening-foot">{t.appearance}<span>01 — 10</span></p>
      </section>
      <section className="hs-preface"><p>{t.note}</p><details><summary>{t.titleMeaning}</summary><p>{t.titleNote}</p><SourceLinks ids={['text', 'kukai']} locale={locale} /></details><details><summary>{t.about}</summary><p>{t.aboutText}</p><p>{t.framing}</p></details></section>
      {folios.map((folio, index) => <section className="hs-folio" id={folio.id} key={folio.id} aria-labelledby={`${folio.id}-title`}>
        <header className="hs-folio-heading"><span lang="ja">{folio.number}</span><h2 id={`${folio.id}-title`}>{folio.title[locale]}</h2><small>{String(index + 1).padStart(2, '0')} / 10</small></header>
        <div className="hs-folio-body">
          {index < 2 ? <div className="hs-art" aria-hidden="true"><ThreadDrawing spread={spread} focus={focus} /></div> :
            <div className="hs-kundoku"><span className="hs-label">{locale === 'ja' ? '書き下し' : 'In brief'}</span>{sections.filter(s => (folio.sections as readonly number[]).includes(s.id)).map(s => <p key={s.id}>{s.glimpse[locale]}</p>)}</div>}
          <div className="hs-original" lang="ja" aria-label={t.original}>
            {sections.filter(s => (folio.sections as readonly number[]).includes(s.id)).map(s => <div className="hs-original-section" key={s.id}>
              {s.original.split(' ').map((phrase, i) => <button className="hs-phrase" key={i} aria-label={`${phrase} — ${t.unfold}`} onClick={() => {
                const notes = document.getElementById(`notes-${folio.id}`) as HTMLDetailsElement | null;
                if (notes) { notes.open = true; notes.querySelector('summary')?.focus(); notes.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'start' }); }
              }}><ruby>{phrase}<rt>{s.reading.split(' ')[i]}</rt></ruby></button>)}
            </div>)}
          </div>
        </div>
        <div className="hs-folio-content">
          {index === 0 && <><div className="hs-actions"><button aria-pressed={spread} onClick={() => setSpread(s => !s)}>{spread ? t.bundle : t.split}</button></div>
            <div className="hs-aggregates" data-unbound={spread}>{aggregates.map(([word, reading, ja, en]) => <div key={word}><ruby lang="ja">{word}<rt>{reading}</rt></ruby><span>{locale === 'ja' ? ja : en}</span></div>)}</div><p className="hs-hint">{t.threads}</p></>}
          {index === 1 && <><div className="hs-actions"><button aria-pressed={!focus} onClick={() => setFocus(false)}>{t.form}</button><button aria-pressed={focus} onClick={() => { setFocus(true); setSpread(true); }}>{t.relation}</button></div><p className="hs-hint">{t.focusNote}</p></>}
          {index === 2 && <><div className="hs-pairs" lang="ja">{['不生 ↔ 不滅', '不垢 ↔ 不浄', '不増 ↔ 不減'].map(pair => <span key={pair}>{pair}</span>)}</div><p className="hs-hint">{t.pairNote}</p></>}
          {index === 3 && <Senses locale={locale} t={t} />}
          {index === 4 && <DependentLinks locale={locale} t={t} />}
          {index === 5 && <><div className="hs-truths">{truths.map(([word, en, jaNote, enNote]) => <div key={word}><span lang="ja">{word}</span>{locale === 'en' && <h3>{en}</h3>}<p>{locale === 'ja' ? jaNote : enNote}</p></div>)}</div><p className="hs-hint">{t.truthsNote}</p><a className="hs-hinge" href="#s07"><span lang="ja">{t.hinge}</span><small>{t.hingeNote}</small>↓</a></>}
          {index === 7 && <a className="hs-return" href="#s06">← {t.noGain}</a>}
          {index === 9 && <Mantra t={t} />}
          <details className="hs-notes" id={`notes-${folio.id}`}><summary>{t.unfold} <span>＋</span></summary><div className="hs-notes-inner"><p className="hs-hint">{t.framing}</p>{sections.filter(s => (folio.sections as readonly number[]).includes(s.id)).map(s => <SectionNotes key={s.id} section={s} locale={locale} t={t} />)}</div></details>
          {index < 9 && <a className="hs-next" href={`#${folios[index + 1].id}`}>{folios[index + 1].title[locale]} ↓</a>}
        </div>
      </section>)}
      <Overview locale={locale} t={t} />
      <section id="sources" className="hs-sources"><p className="hs-label">TEXT / CONTEXT</p><h2>{t.sources}</h2><p>{t.sourceNote}</p><h3>{t.variants}</h3><p>{t.variantsNote}</p><SourceLinks ids={sources.map(s => s.id)} locale={locale} /><p>{t.guardrail}</p></section>
      <footer className="hs-ending"><p lang="ja">般若心経</p><h2>{t.end}</h2><div className="hs-actions"><a href="#opening">{t.back} ↑</a><a href={localizePath('/', locale)}>{t.home} ↗</a></div></footer>
    </main>
  </div>;
}
