import type { Locale } from '../i18n/locale';

export type Bilingual = Record<Locale, string>;
export interface SutraSection {
  id: number;
  original: string;
  reading: string;
  kundoku: string;
  glimpse: Bilingual;
  title: Bilingual;
  explanation: Bilingual;
  terms: { word: string; reading: string; meaning: Bilingual }[];
  kukai: Bilingual;
  sourceIds: string[];
}

export const folios = [
  { id: 's01', number: '一', title: { ja: '観照', en: 'Seeing clearly' }, sections: [1] },
  { id: 's02', number: '二', title: { ja: '色と空', en: 'Form and emptiness' }, sections: [2] },
  { id: 's03', number: '三', title: { ja: '六つの不', en: 'Six negations' }, sections: [3] },
  { id: 's04', number: '四', title: { ja: '空の中には', en: 'In emptiness' }, sections: [4] },
  { id: 's05', number: '五', title: { ja: '十二の支', en: 'Twelve links' }, sections: [5] },
  { id: 's06', number: '六', title: { ja: '四諦と無得', en: 'Truths, without possession' }, sections: [6, 7] },
  { id: 's07', number: '七', title: { ja: '菩薩の心', en: 'An unobstructed heart' }, sections: [8] },
  { id: 's08', number: '八', title: { ja: '三世の諸仏', en: 'Buddhas of the three times' }, sections: [9] },
  { id: 's09', number: '九', title: { ja: '呪を讃える', en: 'In praise of mantra' }, sections: [10] },
  { id: 's10', number: '十', title: { ja: '声へ', en: 'Into the voice' }, sections: [11, 12] },
] as const;

export const sources = [
  { id: 'text', name: '玄奘訳『般若波羅蜜多心経』 · T251', url: 'https://cbetaonline.dila.edu.tw/zh/T0251', note: { ja: '古典原文。大正蔵 第8巻、848c。表示本文は新字体の流布読誦本。', en: 'Classical text, Taishō vol. 8, 848c. This work displays a circulating Japanese recitation text in modern character forms.' } },
  { id: 'madhyamaka', name: 'Nāgārjuna · Jan Westerhoff, Stanford Encyclopedia of Philosophy', url: 'https://plato.stanford.edu/entries/nagarjuna/', note: { ja: '空・自性・中観の解釈を参照。', en: 'Reference for emptiness, intrinsic nature, and Madhyamaka interpretation.' } },
  { id: 'kukai', name: '空海『般若心経秘鍵』 · Thomas Eijō Dreitlein 訳注', url: 'https://www.koyasan-u.ac.jp/laboratory/pdf/kiyo24/24_thomas.pdf', note: { ja: '高野山大学密教文化研究所紀要 第24号。古典漢文と注釈を区別して参照。', en: 'Bulletin of the Research Institute of Esoteric Buddhist Culture, Kōyasan University, no. 24. Classical text and modern commentary are distinguished.' } },
  { id: 'dictionary', name: '新纂浄土宗大辞典 · 般若心経', url: 'https://jodoshuzensho.jp/daijiten/index.php/般若心経', note: { ja: '経典の概要・伝承と研究史。', en: 'Overview, transmission, and research history of the sūtra.' } },
  { id: 'nattier', name: 'Jan Nattier · The Heart Sūtra: A Chinese Apocryphal Text? (1992)', url: 'https://journals.ub.uni-heidelberg.de/index.php/jiabs/article/view/8800', note: { ja: '中国撰述・梵文逆翻訳説を提起した論文。成立には異論があり、確定した事実として扱わない。', en: 'Proposes Chinese composition and subsequent Sanskrit translation. The origins remain debated; this is a scholarly hypothesis.' } },
];

export const aggregates = [
  ['色', 'しき', '物質・身体', 'Material form'], ['受', 'じゅ', '快・不快・中立の感受', 'Pleasant, unpleasant, or neutral feeling'],
  ['想', 'そう', '表象・特徴を捉える働き', 'Perception and recognition'], ['行', 'ぎょう', '意志などの形成作用', 'Volitional formations'], ['識', 'しき', '対象を識別する働き', 'Consciousness'],
];
export const senseRows = [
  ['眼', '色', '眼識', 'Eye', 'Visible form', 'Visual consciousness'], ['耳', '声', '耳識', 'Ear', 'Sound', 'Auditory consciousness'],
  ['鼻', '香', '鼻識', 'Nose', 'Odour', 'Olfactory consciousness'], ['舌', '味', '舌識', 'Tongue', 'Taste', 'Gustatory consciousness'],
  ['身', '触', '身識', 'Body', 'Tangible objects', 'Tactile consciousness'], ['意', '法', '意識', 'Mind', 'Mental objects', 'Mental consciousness'],
];
export const senseNotes = [
  ['視覚の根', '見える色・形', '視覚の認識'], ['聴覚の根', '音', '聴覚の認識'],
  ['嗅覚の根', 'におい', '嗅覚の認識'], ['味覚の根', '味', '味覚の認識'],
  ['触覚の根', '触れられるもの', '触覚の認識'], ['心の働き', '心の対象', '心の認識'],
];
export const links = [
  ['無明', 'Ignorance', 'あり方を見誤ること', 'Not seeing things as they are'], ['行', 'Formations', '意志的な形成作用', 'Volitional formations'],
  ['識', 'Consciousness', '識別する働き', 'Discriminative awareness'], ['名色', 'Name and form', '心身のあり方', 'Mental and material factors'],
  ['六処', 'Six sense bases', '六つの認識の入口', 'The six bases of experience'], ['触', 'Contact', '根・境・識の出会い', 'Meeting of faculty, object, and consciousness'],
  ['受', 'Feeling', '快・不快・中立の感受', 'Pleasant, unpleasant, or neutral feeling'], ['愛', 'Craving', '欲する渇き', 'Thirst or craving'],
  ['取', 'Clinging', '握りしめる執着', 'Grasping or appropriation'], ['有', 'Becoming', '次の生を条件づける存在', 'Existence conditioning birth'],
  ['生', 'Birth', '生まれること', 'Coming to birth'], ['老死', 'Ageing and death', '老いと死', 'Ageing and death'],
];
export const truths = [
  ['苦', 'Suffering', '満たされなさを知る', 'Recognising unsatisfactoriness'], ['集', 'Origin', '苦の生起する原因', 'The origin of suffering'],
  ['滅', 'Cessation', '苦の滅', 'The cessation of suffering'], ['道', 'Path', '滅へ至る実践の道', 'The path of practice toward cessation'],
];

export const mantra = [
  ['羯諦', 'ぎゃてい', 'gate'], ['羯諦', 'ぎゃてい', 'gate'], ['波羅羯諦', 'はらぎゃてい', 'pāragate'],
  ['波羅僧羯諦', 'はらそうぎゃてい', 'pārasaṃgate'], ['菩提薩婆訶', 'ぼじそわか', 'bodhi svāhā'],
];

export function sectionText(sections: SutraSection[], ids: readonly number[]) {
  return sections.filter(s => ids.includes(s.id)).map(s => s.original).join(' ');
}
