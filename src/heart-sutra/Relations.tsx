import { useState } from 'react';
import type { Locale } from '../i18n/locale';

const relations = [
  {
    name: { ja: '五蘊と空', en: 'Aggregates & emptiness' }, from: '五蘊皆空', to: '色即是空 空即是色', targets: ['s01', 's02'],
    text: { ja: '冒頭で五蘊すべてを「空」と見る。続く節は色を取り上げ、受・想・行・識も「亦復如是」と続ける。五つのうち一つだけが空なのではない。', en: 'The opening sees all five aggregates as empty. The next passage takes form as its example, then extends the same insight to feeling, perception, formations, and consciousness.' },
  },
  {
    name: { ja: '三つの分類', en: 'Three ways to analyse' }, from: '無色 無受想行識', to: '無眼界乃至無意識界', targets: ['s01', 's04'],
    text: { ja: '五蘊は経験を五つの面から、十二処は認識の入口と対象から、十八界はそこに認識作用を加えて数える。部品を積み足す図ではなく、異なる分類の仕方。「是故空中」はそのいずれも実体視しないという限定を置く。', en: 'Five aggregates analyse experience; twelve bases pair faculties and objects; eighteen elements include their consciousnesses. These are different classifications, not parts added to a machine. “In emptiness” frames the negation of their supposed intrinsic reality.' },
  },
  {
    name: { ja: '縁起と四諦', en: 'Conditions & truths' }, from: '無無明 亦無無明尽', to: '無苦集滅道', targets: ['s05', 's06'],
    text: { ja: '十二縁起は苦が生じ、また滅する条件を辿る。四諦は苦・その原因・滅・実践道を示す。中観系の読みでは、経験の分類だけでなく、苦から離れるための教えも固定した実体にはしない。', en: 'The twelve links trace conditions of suffering and its cessation. The four truths articulate suffering, origin, cessation, and path. A Madhyamaka reading treats neither analytical categories nor the teachings of liberation as fixed essences.' },
  },
  {
    name: { ja: '無得から得へ', en: 'No attainment / attainment' }, from: '無智亦無得 以無所得故', to: '得阿耨多羅三藐三菩提', targets: ['s06', 's08'],
    text: { ja: '「得ることもない」と言った経が、後に「悟りを得る」と述べる。本作品では、悟りを所有物として握りしめないことと、実践の帰結を語ることを分けて読む。その間に「心無罣礙」が置かれている。', en: 'After saying “no attainment,” the text speaks of attaining awakening. This work distinguishes grasping awakening as a possession from describing the fruit of practice. Between the two stands the mind without obstruction.' },
  },
  {
    name: { ja: '智慧から真言へ', en: 'Wisdom & mantra' }, from: '依般若波羅蜜多故', to: '故説般若波羅蜜多呪', targets: ['s07', 's10'],
    text: { ja: '菩薩も三世の仏も「般若波羅蜜多に依る」。その智慧が四種の呪として讃えられ、結びの音写へ続く。空海『秘鍵』は真言を全体の帰着点として読む。効能は経と解釈の言葉として扱う。', en: 'Both bodhisattvas and Buddhas rely on prajñāpāramitā. That wisdom is praised as mantra and leads into the final transliteration. Kūkai’s Secret Key reads mantra as the culmination of the whole. Claims of efficacy belong to the text and its interpreters.' },
  },
];

export function Relations({ locale }: { locale: Locale }) {
  const [selected, setSelected] = useState(0);
  const relation = relations[selected];
  return <section className="hs-relations" aria-labelledby="relations-title">
    <h3 id="relations-title">{locale === 'ja' ? '思想の関係を辿る' : 'Follow the ideas'}</h3>
    <div className="hs-relation-choices" role="group" aria-label={locale === 'ja' ? '読み比べる関係' : 'Passages to read together'}>
      {relations.map((r, i) => <button key={i} aria-pressed={selected === i} onClick={() => setSelected(i)}>{r.name[locale]}</button>)}
    </div>
    <div className="hs-relation-detail" aria-live="polite"><div className="hs-relation-passages">
      <a href={`#${relation.targets[0]}`} lang="ja">{relation.from} <span>↗</span></a><span aria-hidden="true">↔</span><a href={`#${relation.targets[1]}`} lang="ja">{relation.to} <span>↗</span></a>
    </div><p>{relation.text[locale]}</p><a className="hs-relation-source" href="#sources">{locale === 'ja' ? '本サイトの説明 · 典拠へ' : 'Our reading · sources'} ↗</a></div>
  </section>;
}
