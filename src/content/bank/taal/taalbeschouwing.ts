// Taalbeschouwing en woordenschat: woordsoorten, zinnen en woordenschat.
// Databank met de hand samengesteld; woordsoorten zoals ze in het 3de leerjaar
// aangebracht worden (zelfstandig naamwoord, werkwoord, bijvoeglijk naamwoord, lidwoord).
import { fixed, inp, ord, pick, sample, shuffle, T, yesNo, type Rand } from '../util';
import type { Draft, Level, Template, Topic } from '../types';
import { choose, grid, ref, type Form } from './frame';
import { deal, SENTENCES } from './vormen';
import { factTemplates, type Theme } from '../facts';

// ───────────────────────── Woordsoorten ─────────────────────────
export type WS = 'zelfstandig naamwoord' | 'werkwoord' | 'bijvoeglijk naamwoord' | 'lidwoord';
export const SOORTEN: WS[] = ['zelfstandig naamwoord', 'werkwoord', 'bijvoeglijk naamwoord', 'lidwoord'];
const ZN: [string, 'de' | 'het'][] = [
  ['hond', 'de'], ['boek', 'het'], ['tafel', 'de'], ['huis', 'het'], ['fiets', 'de'], ['paard', 'het'], ['appel', 'de'], ['raam', 'het'],
  ['juf', 'de'], ['kind', 'het'], ['bal', 'de'], ['konijn', 'het'], ['school', 'de'], ['meisje', 'het'], ['boom', 'de'], ['bed', 'het'],
  ['auto', 'de'], ['brood', 'het'], ['stoel', 'de'], ['schrift', 'het'], ['deur', 'de'], ['potlood', 'het'], ['kast', 'de'], ['varken', 'het'],
  ['bloem', 'de'], ['ei', 'het'], ['trein', 'de'], ['water', 'het'], ['maan', 'de'], ['zwembad', 'het']
];
const WW = ['lopen', 'springen', 'lezen', 'schrijven', 'zwemmen', 'slapen', 'zingen', 'koken', 'lachen', 'roepen', 'bouwen', 'rennen', 'drinken', 'kijken', 'luisteren', 'poetsen', 'helpen', 'zoeken', 'klimmen', 'praten', 'wandelen'];
const BN = ['groot', 'klein', 'mooi', 'snel', 'zacht', 'warm', 'blij', 'lief', 'hoog', 'nat', 'droog', 'vrolijk', 'sterk', 'dik', 'dun', 'zwaar', 'vies', 'lekker', 'stil', 'boos', 'moe', 'nieuw', 'koud'];
const LW = ['de', 'het', 'een'];
interface Wd { w: string; s: WS }
export const WORDS: Wd[] = [
  ...ZN.map(([w]) => ({ w, s: 'zelfstandig naamwoord' as WS })),
  ...WW.map((w) => ({ w, s: 'werkwoord' as WS })),
  ...BN.map((w) => ({ w, s: 'bijvoeglijk naamwoord' as WS })),
  ...LW.map((w) => ({ w, s: 'lidwoord' as WS }))
];
export const ARTICLES = new Map(ZN);
/** Zinnen met per woord de soort: l = lidwoord, b = bijvoeglijk nw, z = zelfstandig nw, w = werkwoord, x = ander woord. */
export const TAGGED: string[] = [
  'De/l kleine/b kat/z slaapt/w', 'Een/l grote/b hond/z blaft/w', 'Het/l rode/b boek/z ligt/w op/x de/l tafel/z', 'De/l juf/z leest/w een/l mooi/b verhaal/z',
  'Lotte/z eet/w een/l lekkere/b appel/z', 'Het/l kind/z zwemt/w in/x het/l koude/b water/z', 'De/l snelle/b trein/z rijdt/w naar/x Gent/z', 'Noah/z bouwt/w een/l hoge/b toren/z',
  'De/l vrolijke/b vogel/z zingt/w een/l lied/z', 'Het/l zieke/b konijn/z drinkt/w water/z', 'Mama/z bakt/w zachte/b wafels/z', 'De/l bruine/b paarden/z lopen/w in/x de/l wei/z',
  'Wout/z schrijft/w een/l lange/b brief/z', 'Het/l kleine/b meisje/z lacht/w', 'De/l oude/b boer/z melkt/w de/l koe/z', 'Een/l dikke/b spin/z maakt/w een/l web/z',
  'Amira/z draagt/w een/l warme/b jas/z', 'De/l blije/b kinderen/z spelen/w buiten/x', 'Papa/z koopt/w vers/b brood/z', 'De/l natte/b hond/z schudt/w',
  'Het/l gele/b vogeltje/z fluit/w', 'Fien/z tekent/w een/l groene/b boom/z', 'De/l sterke/b man/z tilt/w de/l zware/b kist/z', 'Een/l stille/b muis/z kruipt/w onder/x de/l kast/z'
];
const TAG: Record<string, WS | 'ander'> = { l: 'lidwoord', b: 'bijvoeglijk naamwoord', z: 'zelfstandig naamwoord', w: 'werkwoord', x: 'ander' };
export const parseTagged = (t: string) => t.split(' ').map((p) => { const [w, k] = p.split('/'); return { w, s: TAG[k] }; });
export const taggedSentence = (t: string) => `${parseTagged(t).map((x) => x.w).join(' ')}.`;
const SHORT: Record<WS, string> = { 'zelfstandig naamwoord': 'zelfstandig naamwoord', werkwoord: 'werkwoord', 'bijvoeglijk naamwoord': 'bijvoeglijk naamwoord', lidwoord: 'lidwoord' };
const H_WS = 'Zelfstandig naamwoord: je kunt er de, het of een voor zetten. Werkwoord: wat je doet. Bijvoeglijk naamwoord: zegt hoe iets is. Lidwoord: de, het, een.';

type WsItem = { kind: 'w'; d: Wd } | { kind: 't'; t: string };
const WS_FORMS: Form<WsItem>[] = [
  { id: 'soort', make: (r, it) => { const d = it.kind === 'w' ? it.d : pick(r, WORDS); return { q: fixed(`Wat voor woord is "${d.w}"?`, d.s, SOORTEN, { hint: H_WS, explain: `"${d.w}" is een ${SHORT[d.s]}.` }), check: ref(`db:ws:${d.w}`) }; } },
  ...(['zelfstandig naamwoord', 'werkwoord', 'bijvoeglijk naamwoord'] as WS[]).map((s): Form<WsItem> => ({
    id: `zoek-${s.split(' ')[0]}`,
    make: (r, _it, _p, L) => { const a = pick(r, WORDS.filter((x) => x.s === s)); const ds = sample(r, WORDS.filter((x) => x.s !== s && x.s !== 'lidwoord'), 3).map((x) => x.w); return { q: choose(r, L, `Welk woord is een ${s}?`, a.w, ds, { hint: H_WS, explain: `"${a.w}" is een ${s}.` }), check: ref(`wsel:${s}`) }; }
  })),
  { id: 'dehet', make: (r) => { const [w, a] = pick(r, ZN); return { q: fixed(`De of het?  … ${w}`, a, ['de', 'het'], { hint: 'Zeg het hardop: de … of het …? Wat klinkt juist?', explain: `Je zegt: ${a} ${w}.` }), check: ref(`db:art:${w}`) }; } },
  { id: 'inzin', make: (r, it, _p, L) => { const t = it.kind === 't' ? it.t : pick(r, TAGGED); const ws = parseTagged(t); const s = pick(r, (['zelfstandig naamwoord', 'werkwoord', 'bijvoeglijk naamwoord', 'lidwoord'] as WS[]).filter((k) => ws.some((x) => x.s === k))); const a = pick(r, ws.filter((x) => x.s === s)).w; const ds = shuffle(r, ws.filter((x) => x.s !== s).map((x) => x.w)); return { q: choose(r, L, `Welk woord in de zin is een ${s}?`, a, ds, { hint: H_WS, explain: `"${a}" is een ${s}.`, visual: taggedSentence(t) }), check: ref(`db:zws:${TAGGED.indexOf(t)}:${s}`) }; } },
  { id: 'tel', make: (r, it) => { const t = it.kind === 't' ? it.t : pick(r, TAGGED); const ws = parseTagged(t); const s = pick(r, ['zelfstandig naamwoord', 'lidwoord'] as WS[]); const n = ws.filter((x) => x.s === s).length; return { q: inp(`Hoeveel ${s === 'lidwoord' ? 'lidwoorden' : 'zelfstandige naamwoorden'} staan er in de zin?`, n, { hint: H_WS, explain: `${ws.filter((x) => x.s === s).map((x) => x.w).join(', ') || 'geen'}: ${n}.`, visual: taggedSentence(t) }), check: ref(`db:zwsn:${TAGGED.indexOf(t)}:${s}`) }; } },
  { id: 'klopt', make: (r, it) => { const d = it.kind === 'w' ? it.d : pick(r, WORDS); const s = r() < 0.5 ? d.s : pick(r, SOORTEN.filter((x) => x !== d.s)); return { q: yesNo(`Is "${d.w}" een ${s}?`, s === d.s, { hint: H_WS, explain: `"${d.w}" is een ${d.s}.` }), check: ref(`wsja:${d.w}|${s}`) }; } }
];
const WS_ITEMS: WsItem[] = [...WORDS.map((d): WsItem => ({ kind: 'w', d })), ...TAGGED.map((t): WsItem => ({ kind: 't', t }))];
export const WOORDSOORTEN: Topic = {
  id: 'nl-woordsoorten', subject: 'nederlands', title: 'Woordsoorten', goal: 'bank-nl-woordsoorten', grades: [3, 4], periods: [1, 3], needsReview: true,
  intro: 'Woorden hebben een soort. Een zelfstandig naamwoord (de hond), een werkwoord (lopen), een bijvoeglijk naamwoord (groot) en een lidwoord (de, het, een).',
  levels: { 1: 'twee keuzes', 2: 'drie keuzes', 3: 'vier keuzes', 4: 'woorden in een zin', 5: 'alle vormen' },
  templates: grid(deal(['a', 'b', 'c', 'd', 'e'], shuffle(seeded(7), WS_ITEMS)), WS_FORMS)
};
function seeded(seed: number): Rand {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ───────────────────────── Zinnen ─────────────────────────
export const ZINNEN: string[] = [...SENTENCES, ...TAGGED.map(taggedSentence)];
export const VERBIND: { a: string; c: string; b: string; bad: string[] }[] = [
  { a: 'Ik eet een boterham', c: 'want', b: 'ik heb honger.', bad: ['maar', 'of'] },
  { a: 'Lotte wil buiten spelen', c: 'maar', b: 'het regent.', bad: ['want', 'of', 'dus'] },
  { a: 'Noah neemt een jas mee', c: 'want', b: 'het is koud.', bad: ['maar', 'of'] },
  { a: 'Wil je appelsap', c: 'of', b: 'wil je water?', bad: ['want', 'dus', 'maar'] },
  { a: 'Mila leest een boek', c: 'en', b: 'Finn tekent een kasteel.', bad: ['want', 'of', 'dus'] },
  { a: 'De bal is lek', c: 'dus', b: 'we kunnen niet voetballen.', bad: ['want', 'of', 'maar'] },
  { a: 'Ik wil een ijsje', c: 'maar', b: 'mijn spaarpot is leeg.', bad: ['want', 'of', 'dus'] },
  { a: 'Papa kookt', c: 'en', b: 'mama dekt de tafel.', bad: ['want', 'of', 'dus'] },
  { a: 'We blijven binnen', c: 'want', b: 'het stormt.', bad: ['maar', 'of', 'dus'] },
  { a: 'Neem je de fiets', c: 'of', b: 'ga je te voet?', bad: ['want', 'dus', 'maar'] },
  { a: 'Jules is moe', c: 'dus', b: 'hij gaat vroeg slapen.', bad: ['want', 'of', 'maar'] },
  { a: 'De zon schijnt', c: 'maar', b: 'het is toch koud.', bad: ['want', 'of', 'dus'] },
  { a: 'Ines lacht', c: 'want', b: 'de clown is grappig.', bad: ['maar', 'of', 'dus'] },
  { a: 'Het is woensdagnamiddag', c: 'dus', b: 'we hebben vrij.', bad: ['want', 'of', 'maar'] },
  { a: 'Wil je de rode ballon', c: 'of', b: 'wil je de blauwe?', bad: ['want', 'dus', 'maar'] },
  { a: 'Seppe ruimt de klas op', c: 'en', b: 'Nora veegt de vloer.', bad: ['want', 'of', 'dus'] }
];
export const VRAAGZIN: string[] = ['Lotte fietst naar school.', 'Noah eet een appel.', 'Mila speelt piano.', 'Finn leest een strip.', 'Amira woont in Gent.', 'Jules zwemt graag.', 'Elif heeft een hond.', 'Wout komt morgen.', 'Nora bakt een taart.', 'Milan tekent een draak.', 'Ines zingt een lied.', 'Seppe gaat naar de bib.'];
export const AANVUL: { s: string; a: string; bad: string[] }[] = [
  { s: 'De kat drinkt …', a: 'melk', bad: ['een fiets', 'het dak', 'een potlood'] },
  { s: 'Ik poets elke avond mijn …', a: 'tanden', bad: ['wolken', 'zon', 'dak'] },
  { s: 'De vogel bouwt een …', a: 'nest', bad: ['auto', 'trein', 'computer'] },
  { s: 'Met een schaar kun je …', a: 'knippen', bad: ['zwemmen', 'zingen', 'slapen'] },
  { s: 'In de winter draag ik een warme …', a: 'muts', bad: ['zonnebril', 'zwembroek', 'ijslolly'] },
  { s: 'De bakker bakt vers …', a: 'brood', bad: ['ijzer', 'zand', 'glas'] },
  { s: 'Als het donker is, doe ik het … aan.', a: 'licht', bad: ['water', 'gras', 'brood'] },
  { s: 'Ik slaap in mijn …', a: 'bed', bad: ['boekentas', 'brooddoos', 'pennenzak'] },
  { s: 'De brandweer blust het …', a: 'vuur', bad: ['ijs', 'lied', 'boek'] },
  { s: 'In de bib leen ik een …', a: 'boek', bad: ['fiets', 'koe', 'taart'] },
  { s: 'De koe staat in de …', a: 'wei', bad: ['koelkast', 'boekentas', 'brievenbus'] },
  { s: 'Met mijn oren kan ik …', a: 'horen', bad: ['ruiken', 'proeven', 'zien'] }
];
const zinSoort = (s: string) => (s.endsWith('?') ? 'vraagzin' : s.endsWith('!') ? 'uitroepzin' : 'mededelende zin');
const H_Z = 'Lees de zin hardop. Klopt hij?';
type ZForm = { id: string; make: (r: Rand, g: number, L: Level) => Draft };
const part = <E,>(list: readonly E[], g: number, n: number) => list.filter((_, k) => k % n === g);
const NG = 5;
const Z_FORMS: ZForm[] = [
  { id: 'bouw', make: (r, g) => { const s = pick(r, part(ZINNEN.filter((z) => z.split(' ').length <= 7 && new Set(z.split(' ')).size === z.split(' ').length), g, NG)); return { q: ord(r, 'Maak een goede zin met deze woorden.', s.split(' '), { hint: 'Zoek eerst het woord met de hoofdletter. Het leesteken staat achteraan.', explain: s }), check: ref('zinlist') }; } },
  { id: 'soort', make: (r, g) => { const s = pick(r, part(ZINNEN, g, NG)); return { q: fixed(`Wat voor zin is dit?  ${s}`, zinSoort(s), ['mededelende zin', 'vraagzin', 'uitroepzin'], { hint: 'Kijk naar het leesteken achteraan.', explain: `${s.slice(-1)} → ${zinSoort(s)}.` }), check: ref(`zinsoort:${s}`) }; } },
  { id: 'tel', make: (r, g) => { const s = pick(r, part(ZINNEN, g, NG)); return { q: inp(`Hoeveel woorden telt deze zin?  ${s}`, s.split(' ').length, { hint: 'Wijs elk woord aan en tel.', explain: `${s.split(' ').length} woorden.` }), check: ref(`nwoorden:${s}`) }; } },
  { id: 'verbind', make: (r, g, L) => { const v = pick(r, part(VERBIND, g, NG)); return { q: choose(r, L, `Welk woord past?  ${v.a} … ${v.b}`, v.c, shuffle(r, v.bad), { hint: 'Lees de zin met elk woord. Welke klinkt logisch?', explain: `${v.a} ${v.c} ${v.b}` }), check: ref(`db:verbind:${v.a}`) }; } },
  { id: 'klopt', make: (r, g) => { const s = pick(r, part(ZINNEN, g, NG)); const ok = r() < 0.5; const w = s.split(' '); let shown = s; if (!ok) { for (let i = 0; i < 8 && shown === s; i++) { const t = shuffle(r, w); shown = t.join(' '); } } const good = shown === s; return { q: yesNo('Is dit een goede zin?', good, { hint: H_Z, explain: `De goede zin is: ${s}`, visual: shown }), check: ref('zinok') }; } },
  { id: 'vraag', make: (r, g) => { const s = pick(r, part(VRAAGZIN, g, NG)); const w = s.slice(0, -1).split(' '); const ans = [w[1][0].toUpperCase() + w[1].slice(1), w[0], ...w.slice(2)]; ans[ans.length - 1] += '?'; return { q: ord(r, `Maak er een vraag van:  ${s}`, ans, { hint: 'Zet het werkwoord vooraan. Achteraan komt een vraagteken.', explain: ans.join(' ') }), check: ref(`vraag:${s}`) }; } },
  { id: 'aanvul', make: (r, g, L) => { const v = pick(r, part(AANVUL, g, NG)); return { q: choose(r, L, `Welk woord maakt de zin af?  ${v.s}`, v.a, shuffle(r, v.bad), { hint: H_Z, explain: v.s.replace('…', v.a) }), check: ref(`db:aanvul:${v.s}`) }; } }
];
export const ZINNEN_TOPIC: Topic = {
  id: 'nl-zinnen', subject: 'nederlands', title: 'Zinnen', goal: 'bank-nl-zinnen', grades: [2, 4], periods: [1, 3], needsReview: true,
  intro: 'Een zin is een groepje woorden dat iets vertelt of vraagt. Hij begint met een hoofdletter en eindigt met een leesteken.',
  levels: { 1: 'twee keuzes', 2: 'drie keuzes', 3: 'vier keuzes', 4: 'langere zinnen', 5: 'alle vormen' },
  templates: Z_FORMS.flatMap((f): Template[] => Array.from({ length: NG }, (_, g) => T(`${f.id}-${g}`, (r, L) => f.make(r, g, L))))
};

// ───────────────────────── Woordenschat ─────────────────────────
const WS_THEMES: Theme[] = [
  {
    id: 'synoniemen', hint: 'Zoek een woord dat (bijna) hetzelfde betekent.',
    pairs: [{ a: 'blij', b: 'vrolijk' }, { a: 'snel', b: 'vlug' }, { a: 'boos', b: 'kwaad' }, { a: 'bang', b: 'angstig' }, { a: 'beginnen', b: 'starten' }, { a: 'praten', b: 'spreken' }, { a: 'gooien', b: 'werpen' }, { a: 'mooi', b: 'prachtig' }, { a: 'kapot', b: 'stuk' }],
    ask: 'Welk woord betekent hetzelfde als {a}?', rev: 'Welk woord betekent hetzelfde als {b}?', say: '{a} betekent hetzelfde als {b}.'
  },
  {
    id: 'tegengestelden', hint: 'Zoek het woord dat juist het omgekeerde zegt.',
    pairs: [{ a: 'groot', b: 'klein' }, { a: 'warm', b: 'koud' }, { a: 'snel', b: 'traag' }, { a: 'hoog', b: 'laag' }, { a: 'nat', b: 'droog' }, { a: 'dik', b: 'dun' }, { a: 'open', b: 'dicht' }, { a: 'vol', b: 'leeg' }, { a: 'vroeg', b: 'laat' }, { a: 'sterk', b: 'zwak' }, { a: 'duur', b: 'goedkoop' }],
    ask: 'Wat is het tegenovergestelde van {a}?', rev: 'Wat is het tegenovergestelde van {b}?', say: 'Het tegenovergestelde van {a} is {b}.'
  },
  {
    id: 'school', hint: 'Denk aan je eigen school.',
    mc: [
      { q: 'Wat betekent "plooien"?', a: 'vouwen', w: ['knippen', 'plakken', 'kleuren'] },
      { q: 'Wat is een "frigo"?', a: 'een koelkast', w: ['een fornuis', 'een kleerkast', 'een wasmachine'] },
      { q: 'Wat is een "schuif"?', a: 'een lade', w: ['een stoel', 'een raam', 'een deur'] },
      { q: 'Wat is "een gsm"?', a: 'een mobiele telefoon', w: ['een fiets', 'een rekenmachine', 'een radio'] }
    ],
    pairs: [{ a: 'de refter', b: 'de eetzaal van de school' }, { a: 'de speelplaats', b: 'de plek waar je buiten speelt tijdens de speeltijd' }, { a: 'de boekentas', b: 'de tas voor je schoolspullen' }, { a: 'de brooddoos', b: 'het doosje voor je boterhammen' }, { a: 'de turnzaal', b: 'de zaal waar je sport op school' }, { a: 'de bib', b: 'de plek waar je boeken leent' }],
    ask: 'Wat is {a}?', rev: 'Hoe heet {b}?', say: '{a} is {b}.'
  },
  {
    id: 'beroepen', hint: 'Wat doet iemand met dat beroep de hele dag?',
    pairs: [{ a: 'bakker', b: 'bakt brood' }, { a: 'postbode', b: 'brengt brieven en pakjes' }, { a: 'kapper', b: 'knipt haar' }, { a: 'leerkracht', b: 'geeft les' }, { a: 'boer', b: 'zorgt voor dieren en akkers' }, { a: 'loodgieter', b: 'herstelt waterleidingen' }, { a: 'kok', b: 'maakt eten in een restaurant' }],
    ask: 'Wat doet een {a}?', rev: 'Wie {b}?', say: 'Een {a} {b}.'
  },
  {
    id: 'geluiden', hint: 'Doe het geluid van het dier zacht na.',
    pairs: [{ a: 'koe', b: 'loeit' }, { a: 'hond', b: 'blaft' }, { a: 'kat', b: 'miauwt' }, { a: 'paard', b: 'hinnikt' }, { a: 'schaap', b: 'blaat' }, { a: 'kikker', b: 'kwaakt' }, { a: 'varken', b: 'knort' }, { a: 'leeuw', b: 'brult' }, { a: 'haan', b: 'kraait' }],
    ask: 'Een {a} …', rev: 'Welk dier {b}?', say: 'Een {a} {b}.'
  },
  {
    id: 'uitdrukkingen', hint: 'Een uitdrukking betekent iets anders dan de woorden apart.',
    pairs: [{ a: 'het regent pijpenstelen', b: 'het regent heel hard' }, { a: 'een kat in de zak kopen', b: 'iets kopen dat tegenvalt' }, { a: 'twee vliegen in één klap', b: 'twee dingen tegelijk oplossen' }, { a: 'als een vis in het water', b: 'je helemaal thuis voelen' }, { a: 'met je hoofd in de wolken', b: 'dromen en niet opletten' }, { a: 'de koe bij de horens vatten', b: 'een moeilijk probleem meteen aanpakken' }],
    ask: 'Wat betekent: "{a}"?', rev: 'Welke uitdrukking betekent: {b}?', say: '"{a}" betekent: {b}.'
  },
  {
    id: 'verzamel1', hint: 'Een verzamelnaam is een woord voor een hele groep.',
    mc: [
      { q: 'Hoe noem je tafel, stoel en kast samen?', a: 'meubels', w: ['kleren', 'gereedschap', 'speelgoed'] },
      { q: 'Hoe noem je broek, trui en jas samen?', a: 'kleren', w: ['meubels', 'gereedschap', 'groenten'] },
      { q: 'Hoe noem je hamer, zaag en tang samen?', a: 'gereedschap', w: ['meubels', 'kleren', 'fruit'] }
    ],
    cats: [
      { name: 'een meubel', items: ['tafel', 'stoel', 'kast', 'bed', 'zetel'] },
      { name: 'een kledingstuk', items: ['broek', 'trui', 'jas', 'rok', 'sok'] },
      { name: 'gereedschap', items: ['hamer', 'zaag', 'schroevendraaier', 'tang', 'boor'] }
    ],
    catAsk: 'Welk woord is {cat}?'
  },
  {
    id: 'verzamel2', hint: 'Een verzamelnaam is een woord voor een hele groep.',
    mc: [
      { q: 'Hoe noem je pop, bal en blokken samen?', a: 'speelgoed', w: ['keukengerei', 'vervoermiddelen', 'meubels'] },
      { q: 'Hoe noem je fiets, bus en trein samen?', a: 'vervoermiddelen', w: ['speelgoed', 'keukengerei', 'kleren'] },
      { q: 'Hoe noem je gitaar, piano en trommel samen?', a: 'muziekinstrumenten', w: ['gereedschap', 'meubels', 'speelgoed'] }
    ],
    cats: [
      { name: 'speelgoed', items: ['pop', 'blokken', 'knikkers', 'puzzel', 'tol'] },
      { name: 'keukengerei', items: ['pan', 'pollepel', 'garde', 'vergiet', 'kookpot'] },
      { name: 'een vervoermiddel', items: ['fiets', 'bus', 'trein', 'boot', 'vliegtuig'] },
      { name: 'een muziekinstrument', items: ['gitaar', 'piano', 'trommel', 'viool', 'fluit'] }
    ],
    catAsk: 'Welk woord is {cat}?'
  }
];
export const COMPOUNDS: [string, string][] = [
  ['voet', 'bal'], ['fiets', 'bel'], ['boom', 'hut'], ['sneeuw', 'man'], ['regen', 'boog'], ['school', 'tas'], ['tanden', 'borstel'], ['speel', 'tuin'],
  ['vuur', 'toren'], ['zand', 'kasteel'], ['appel', 'taart'], ['brieven', 'bus'], ['zwem', 'bad'], ['pannen', 'koek'], ['ijs', 'beer'], ['hand', 'schoen'],
  ['boter', 'ham'], ['regen', 'jas'], ['slaap', 'kamer'], ['speel', 'goed'], ['water', 'val'], ['dak', 'goot'], ['bloem', 'pot'], ['vis', 'kom']
];
const H_C = 'Een samengesteld woord maak je door twee woorden aan elkaar te plakken.';
const COMP_FORMS: ZForm[] = [
  { id: 'samen', make: (r, g, L) => { const [a, b] = pick(r, part(COMPOUNDS, g, 2)); return { q: choose(r, L, `Welk woord maak je van ${a} + ${b}?`, a + b, [b + a, `${a}e${b}`, `${a}s${b}`, `${a} ${b}`], { hint: H_C, explain: `${a} + ${b} = ${a + b}.` }), check: ref(`comp:${a}|${b}`) }; } },
  { id: 'splits', make: (r, g, L) => { const [a, b] = pick(r, part(COMPOUNDS, g, 2)); const w = a + b; const cuts = [1, 2, 3, w.length - 2, w.length - 3].filter((k) => k > 0 && k < w.length && k !== a.length); return { q: choose(r, L, `Uit welke twee woorden bestaat ${w}?`, `${a} + ${b}`, [...new Set(cuts)].map((k) => `${w.slice(0, k)} + ${w.slice(k)}`), { hint: H_C, explain: `${w} = ${a} + ${b}.` }), check: ref(`compsplit:${a}|${b}`) }; } },
  { id: 'mist', make: (r, g, L) => { const [a, b] = pick(r, part(COMPOUNDS, g, 2)); const ds = shuffle(r, COMPOUNDS.map((c) => c[1]).filter((x) => x !== b)); return { q: choose(r, L, `Welk woord ontbreekt?  ${a} + … = ${a + b}`, b, ds, { hint: H_C, explain: `${a} + ${b} = ${a + b}.` }), check: ref(`compmiss:${a}|${a + b}`) }; } }
];
export const WOORDENSCHAT: Topic = {
  id: 'nl-woordenschat', subject: 'nederlands', title: 'Woordenschat', goal: 'bank-nl-woordenschat', grades: [2, 4], periods: [1, 3], needsReview: true,
  intro: 'Woorden met dezelfde of de omgekeerde betekenis, verzamelnamen, samengestelde woorden, beroepen en uitdrukkingen.',
  levels: { 1: 'twee keuzes', 2: 'drie keuzes', 3: 'vier keuzes', 4: 'ook uitdrukkingen', 5: 'alle vormen' },
  templates: [...factTemplates('nl-woordenschat', WS_THEMES), ...COMP_FORMS.flatMap((f) => [0, 1].map((g) => T(`${f.id}-${g}`, (r, L) => f.make(r, g, L))))]
};
