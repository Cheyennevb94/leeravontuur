// Woordvormen en schrijfregels: verkleinwoorden, meervoud, open/gesloten
// klankgroepen, hoofdletters en leestekens. Databank met de hand nagekeken
// (Groene Boekje); de tests rekenen verkleinwoorden en klankgroepen na met
// eigen regels.
import { fixed, inp, ord, pick, sample, shuffle, yesNo } from '../util';
import type { Topic } from '../types';
import { choose, grid, nOpts, ref, type Form, type Group } from './frame';

/** Verdeel om de beurt over de groepen (zo zit elke soort in elke groep). */
export const deal = <E,>(ids: string[], list: readonly E[]): Group<E>[] => ids.map((id, i) => ({ id, items: list.filter((_, k) => k % ids.length === i) }));
/** Verdeel in blokjes van `b` (lijsten waarin de soorten elkaar per `b` afwisselen). */
const dealBlocks = <E,>(ids: string[], list: readonly E[], b: number): Group<E>[] => ids.map((id, i) => ({ id, items: list.filter((_, k) => Math.floor(k / b) % ids.length === i) }));

// ───────────────────────── Verkleinwoorden ─────────────────────────
interface Dim { w: string; d: string; e: string }
const D = (w: string, d: string, e: string): Dim => ({ w, d, e });
export const DIMS: Dim[] = [
  D('boek', 'boekje', '📕'), D('stoel', 'stoeltje', '🪑'), D('boom', 'boompje', '🌳'), D('bal', 'balletje', '⚽'),
  D('huis', 'huisje', '🏠'), D('schoen', 'schoentje', '👟'), D('bloem', 'bloempje', '🌷'), D('pen', 'pennetje', '🖊️'),
  D('hond', 'hondje', '🐕'), D('auto', 'autootje', '🚗'), D('raam', 'raampje', '🪟'), D('ring', 'ringetje', '💍'),
  D('kat', 'katje', '🐈'), D('tafel', 'tafeltje', '🍽️'), D('duim', 'duimpje', '👍'), D('ster', 'sterretje', '⭐'),
  D('vis', 'visje', '🐟'), D('deur', 'deurtje', '🚪'), D('arm', 'armpje', '💪'), D('kam', 'kammetje', '🪮'),
  D('pet', 'petje', '🧢'), D('trui', 'truitje', '🧶'), D('film', 'filmpje', '🎬'), D('bel', 'belletje', '🔔'),
  D('kip', 'kipje', '🐔'), D('zee', 'zeetje', '🌊'), D('helm', 'helmpje', '⛑️'), D('kar', 'karretje', '🛒'),
  D('brood', 'broodje', '🥖'), D('knie', 'knietje', '🦵'), D('bezem', 'bezempje', '🧹'), D('man', 'mannetje', '👨'),
  D('bus', 'busje', '🚌'), D('ei', 'eitje', '🥚'), D('riem', 'riempje', '🪢'), D('pan', 'pannetje', '🍳'),
  D('dak', 'dakje', '🏠'), D('vrouw', 'vrouwtje', '👩'), D('worm', 'wormpje', '🪱'), D('slang', 'slangetje', '🐍'),
  D('sok', 'sokje', '🧦'), D('lepel', 'lepeltje', '🥄'), D('zon', 'zonnetje', '☀️'), D('fles', 'flesje', '🍼'),
  D('emmer', 'emmertje', '🪣'), D('kom', 'kommetje', '🥣'), D('tas', 'tasje', '👜'), D('vogel', 'vogeltje', '🐦'),
  D('spin', 'spinnetje', '🕷️'), D('vork', 'vorkje', '🍴'), D('koe', 'koetje', '🐄'), D('bril', 'brilletje', '👓'),
  D('muis', 'muisje', '🐭'), D('tuin', 'tuintje', '🌻'), D('wang', 'wangetje', '😊'), D('lamp', 'lampje', '💡'),
  D('trein', 'treintje', '🚆'), D('mol', 'molletje', '🐾'), D('taart', 'taartje', '🎂'), D('uil', 'uiltje', '🦉')
];
type Suf = '-je' | '-tje' | '-pje' | '-etje';
const SUFS: Suf[] = ['-je', '-tje', '-pje', '-etje'];
function sufOf(x: Dim): Suf {
  const rest = x.d.slice(x.w.length);
  return rest.endsWith('etje') && rest.length >= 4 ? '-etje' : rest.endsWith('pje') ? '-pje' : rest.endsWith('tje') ? '-tje' : '-je';
}
const wrongDims = (x: Dim) => [`${x.w}je`, `${x.w}tje`, `${x.w}pje`, `${x.w}${x.w.slice(-1)}etje`, `${x.w}etje`].filter((v) => v !== x.d && !/([aeiou])\1\1|[aeiou]e(e|tje)/.test(v.slice(x.w.length - 1)));
const H_DIM = 'Zeg het kleine woord hardop. Hoor je -je, -tje, -pje of -etje?';
const dimX = (x: Dim) => ({ hint: H_DIM, explain: `Eén ${x.w}, een klein ${x.d}. Hier komt ${sufOf(x)} achter.`, visual: x.e });

const DIM_FORMS: Form<Dim>[] = [
  { id: 'kies', make: (r, x, _p, L) => ({ q: choose(r, L, `Maak het klein: één ${x.w} → een klein …`, x.d, shuffle(r, wrongDims(x)), dimX(x)), check: ref(`dim:${x.w}`) }) },
  { id: 'schrijf', make: (r, x, _p, L) => (L <= 2 ? { q: choose(r, L, `Hoe schrijf je het verkleinwoord van ${x.w}?`, x.d, shuffle(r, wrongDims(x)), dimX(x)), check: ref(`dim:${x.w}`) } : { q: inp(`Schrijf het verkleinwoord van ${x.w}.`, x.d, dimX(x), 'text'), check: ref(`dim:${x.w}`) }) },
  { id: 'terug', make: (r, x, pool, L) => { const ds = [x.d, ...sample(r, pool.filter((p) => p.w !== x.w), 2).map((p) => p.w), `${x.w}en`]; return { q: choose(r, L, `${x.d} is klein. Hoe heet het grote woord?`, x.w, ds, { ...dimX(x), explain: `${x.d} komt van ${x.w}.` }), check: ref(`undim:${x.d}`) }; } },
  { id: 'stukje', make: (_r, x) => ({ q: fixed(`Welk stukje komt achter ${x.w}?`, sufOf(x), SUFS, dimX(x)), check: ref(`dimsuf:${x.w}`) }) },
  { id: 'zelfde', make: (r, x, pool, L) => { const s = sufOf(x); const ds = shuffle(r, pool.filter((p) => sufOf(p) !== s)).map((p) => p.w); return { q: choose(r, L, `Welk woord krijgt ook ${s}?`, x.w, ds, { ...dimX(x), visual: (() => { const ex = pool.find((p) => p.w !== x.w && sufOf(p) === s); return ex ? `${ex.w} → ${ex.d}` : x.e; })() }), check: ref(`dimsel:${s}`) }; } },
  { id: 'klopt', make: (r, x) => { const ok = r() < 0.5; const c = ok ? x.d : pick(r, wrongDims(x)); return { q: yesNo(`Klopt het? één ${x.w} → een klein ${c}`, ok, dimX(x)), check: ref(`dimklopt:${x.w}|${c}`) }; } },
  { id: 'fout', make: (r, x, pool, L) => { const good = sample(r, pool.filter((p) => p.w !== x.w), nOpts(L) - 1).map((p) => `${p.w} → ${p.d}`); const bad = `${x.w} → ${pick(r, wrongDims(x))}`; return { q: choose(r, L, 'Welk verkleinwoord is FOUT?', bad, good, { hint: H_DIM, explain: `Juist is: ${x.w} → ${x.d}.` }), check: ref('dimpairs') }; } },
  { id: 'zin', make: (r, x, _p, L) => ({ q: choose(r, L, `Kies het juiste woord. Kijk, daar is een heel klein …  (${x.w})`, x.d, shuffle(r, wrongDims(x)), dimX(x)), check: ref(`dim:${x.w}`) }) }
];

export const VERKLEINWOORD: Topic = {
  id: 'nl-verkleinwoord', subject: 'nederlands', title: 'Verkleinwoorden', goal: 'bank-nl-verkleinwoord', grades: [2, 4], periods: [1, 3], needsReview: true,
  intro: 'Een verkleinwoord maakt iets klein: boek → boekje, stoel → stoeltje, boom → boompje, bal → balletje.',
  levels: { 1: 'twee keuzes', 2: 'drie keuzes', 3: 'vier keuzes, zelf schrijven', 4: 'meer woorden', 5: 'alle woorden en regels' },
  templates: grid(dealBlocks(['a', 'b', 'c', 'd'], DIMS, 4), DIM_FORMS)
};

// ───────────────────────── Meervoud ─────────────────────────
interface Mv { w: string; m: string; e: string }
const M = (w: string, m: string, e: string): Mv => ({ w, m, e });
export const MVS: Mv[] = [
  M('boek', 'boeken', '📚'), M('tafel', 'tafels', '🍽️'), M('auto', "auto's", '🚗'), M('kind', 'kinderen', '🧒'),
  M('boom', 'bomen', '🌳'), M('ezel', 'ezels', '🫏'), M('oma', "oma's", '👵'), M('ei', 'eieren', '🥚'),
  M('bal', 'ballen', '⚽'), M('vogel', 'vogels', '🐦'), M('foto', "foto's", '📷'), M('lied', 'liederen', '🎵'),
  M('hond', 'honden', '🐕'), M('lepel', 'lepels', '🥄'), M('baby', "baby's", '👶'), M('kalf', 'kalveren', '🐄'),
  M('maan', 'manen', '🌙'), M('emmer', 'emmers', '🪣'), M('opa', "opa's", '👴'), M('lam', 'lammeren', '🐑'),
  M('kat', 'katten', '🐈'), M('deken', 'dekens', '🛏️'), M('radio', "radio's", '📻'), M('rund', 'runderen', '🐂'),
  M('peer', 'peren', '🍐'), M('jongen', 'jongens', '👦'), M('kano', "kano's", '🛶'), M('stoel', 'stoelen', '🪑'),
  M('huis', 'huizen', '🏠'), M('meisje', 'meisjes', '👧'), M('pizza', "pizza's", '🍕'), M('deur', 'deuren', '🚪'),
  M('muis', 'muizen', '🐭'), M('sleutel', 'sleutels', '🔑'), M('mama', "mama's", '👩'), M('trein', 'treinen', '🚆'),
  M('brief', 'brieven', '✉️'), M('meester', 'meesters', '🧑‍🏫'), M('papa', "papa's", '👨'), M('boot', 'boten', '⛵'),
  M('duif', 'duiven', '🕊️'), M('kamer', 'kamers', '🚪'), M('menu', "menu's", '📋'), M('raam', 'ramen', '🪟'),
  M('wolf', 'wolven', '🐺'), M('pyjama', "pyjama's", '🩳'), M('pen', 'pennen', '🖊️'), M('neus', 'neuzen', '👃'),
  M('roos', 'rozen', '🌹'), M('oom', 'ooms', '👨'), M('vis', 'vissen', '🐟'), M('bus', 'bussen', '🚌'),
  M('kip', 'kippen', '🐔'), M('pop', 'poppen', '🪆'), M('gans', 'ganzen', '🪿'), M('brood', 'broden', '🍞')
];
type MvSoort = 'met -en' | 'met -s' | "met -'s" | 'met -eren';
const MV_SOORTEN: MvSoort[] = ['met -en', 'met -s', "met -'s", 'met -eren'];
function soortOf(x: Mv): MvSoort {
  if (x.m.endsWith("'s")) return "met -'s";
  if (x.m.endsWith('eren') && !x.w.endsWith('er')) return 'met -eren';
  if (x.m.endsWith('s')) return 'met -s';
  return 'met -en';
}
/** -s en -'s, -en en -eren lijken te veel op elkaar om als afleider samen te staan (baby's eindigt ook op s, kalveren ook op en). */
function lijktOp(a: MvSoort, b: MvSoort): boolean {
  const fam = (x: MvSoort) => (x === 'met -s' || x === "met -'s" ? 's' : 'en');
  return fam(a) === fam(b);
}
function wrongMv(x: Mv): string[] {
  const w = x.w;
  const last = w.slice(-1);
  const mono = (w.match(/[aeiouy]+/g) ?? []).length === 1;
  const cands = /[aeiouy]$/.test(w)
    ? [`${w}s`, `${w}en`, `${w}n`]
    : [`${w}en`, `${w}s`, `${w}'s`, `${w}${last}en`, ...(mono ? [`${w}eren`] : []), w.replace(/([aeiou])\1/, '$1') + 'en'];
  return [...new Set(cands)].filter((v) => v !== x.m);
}
const H_MV = 'Zeg: één …, twee … . Luister hoe het woord eindigt.';
const mvX = (x: Mv) => ({ hint: H_MV, explain: `Eén ${x.w}, twee ${x.m}.`, visual: x.e });
const MV_FORMS: Form<Mv>[] = [
  { id: 'kies', make: (r, x, _p, L) => ({ q: choose(r, L, `Eén ${x.w}, twee …`, x.m, shuffle(r, wrongMv(x)), mvX(x)), check: ref(`mv:${x.w}`) }) },
  { id: 'schrijf', make: (r, x, _p, L) => (L <= 2 ? { q: choose(r, L, `Hoe schrijf je het meervoud van ${x.w}?`, x.m, shuffle(r, wrongMv(x)), mvX(x)), check: ref(`mv:${x.w}`) } : { q: inp(`Schrijf het meervoud: één ${x.w}, veel …`, x.m, mvX(x), 'text'), check: ref(`mv:${x.w}`) }) },
  { id: 'enkelvoud', make: (r, x, _p, L) => { const ds = [x.m.replace(/(eren|en|'s|s)$/, ''), x.m.replace(/en$/, ''), x.m.replace(/n$/, ''), x.m].filter((v) => v !== x.w); return { q: choose(r, L, `Veel ${x.m}, één …`, x.w, ds, mvX(x)), check: ref(`ev:${x.m}`) }; } },
  { id: 'soort', make: (_r, x) => ({ q: fixed(`Hoe maak je het meervoud van ${x.w}?`, soortOf(x), MV_SOORTEN, mvX(x)), check: ref(`mvsoort:${x.w}`) }) },
  { id: 'zelfde', make: (r, x, pool, L) => { const s = soortOf(x); const ds = shuffle(r, pool.filter((p) => !lijktOp(soortOf(p), s))).map((p) => p.w); return { q: choose(r, L, `Welk woord krijgt in het meervoud ook ${s.replace('met ', '')}?`, x.w, ds, mvX(x)), check: ref(`mvsel:${s}`) }; } },
  { id: 'klopt', make: (r, x) => { const ok = r() < 0.5; const c = ok ? x.m : pick(r, wrongMv(x)); return { q: yesNo(`Klopt het? één ${x.w}, twee ${c}`, ok, mvX(x)), check: ref(`mvklopt:${x.w}|${c}`) }; } },
  { id: 'fout', make: (r, x, pool, L) => { const good = sample(r, pool.filter((p) => p.w !== x.w), nOpts(L) - 1).map((p) => `${p.w} → ${p.m}`); return { q: choose(r, L, 'Welk meervoud is FOUT?', `${x.w} → ${pick(r, wrongMv(x))}`, good, { hint: H_MV, explain: `Juist is: ${x.w} → ${x.m}.` }), check: ref('mvpairs') }; } },
  { id: 'zin', make: (r, x, _p, L) => ({ q: choose(r, L, `Kies het juiste woord. Op de prent zie ik drie …  (${x.w})`, x.m, shuffle(r, wrongMv(x)), { ...mvX(x), visual: x.e.repeat(3) }), check: ref(`mv:${x.w}`) }) }
];
export const MEERVOUD: Topic = {
  id: 'nl-meervoud', subject: 'nederlands', title: 'Meervoud', goal: 'bank-nl-meervoud', grades: [2, 4], periods: [1, 3], needsReview: true,
  intro: "Eén boek, twee boeken. Eén tafel, twee tafels. Eén auto, twee auto's. Zeg het hardop en luister.",
  levels: { 1: 'twee keuzes', 2: 'drie keuzes', 3: 'vier keuzes, zelf schrijven', 4: 'meer woorden', 5: 'ook -eren en uitzonderingen' },
  templates: grid(dealBlocks(['a', 'b', 'c', 'd'], MVS, 4), MV_FORMS)
};

// ───────────────────────── Open en gesloten klankgroepen ─────────────────────────
/** Woorden in klankgroepen (zoals in de klas: ta-fel, bal-len). */
export const SPLITS: string[] = [
  'bo-men', 'bal-len', 'ta-fel', 'kat-ten', 'zo-mer', 'win-ter', 'ra-men', 'man-nen',
  'le-pel', 'pot-ten', 'vo-gel', 'kip-pen', 'bo-ter', 'pop-pen', 'ja-ren', 'zus-sen',
  'ka-mer', 'ap-pel', 'po-ten', 'pet-ten', 'ze-ven', 'bus-sen', 'mo-len', 'kus-sen',
  'ma-ken', 'bak-ken', 'lo-pen', 'zon-nen', 'ne-gen', 'tak-ken', 'wa-ter', 'vis-sen',
  'ro-bot', 'pan-nen', 'bo-ten', 'ma-nen', 'ze-bra', 'kin-de-ren', 'ko-nijn', 'ba-naan',
  'o-li-fant', 'li-mo-na-de', 'pa-pier', 'ka-bou-ter', 'ten-ten', 'ka-pot', 'mu-ren', 'ra-ket'
];
const join = (s: string) => s.replace(/-/g, '');
const isOpen = (syl: string) => /[aeiouy]$/.test(syl);
const H_KG = 'Een klankgroep die eindigt op een klinker (a, e, i, o, u) is open. Eindigt ze op een medeklinker, dan is ze gesloten.';
/** Foute schrijfwijze: de klinker van een open eerste klankgroep verdubbelen (bo-men → boomen). */
const doubled = (s: string) => { const [a, ...rest] = s.split('-'); return a + a.slice(-1) + rest.join(''); };
function wrongSplits(s: string): string[] {
  const cut = s.indexOf('-');
  const last = s.lastIndexOf('-');
  const right = (c: number) => s.slice(0, c) + s[c + 1] + '-' + s.slice(c + 2);
  const left = (c: number) => s.slice(0, c - 1) + '-' + s[c - 1] + s.slice(c + 1);
  return [right(cut), left(cut), right(last), left(last), join(s)].filter((v) => v !== s && !/^-|-$|--/.test(v));
}
const KG_FORMS: Form<string>[] = [
  { id: 'eerste', make: (_r, s) => { const a = s.split('-')[0]; return { q: fixed(`${s}: is de eerste klankgroep (${a}) open of gesloten?`, isOpen(a) ? 'open' : 'gesloten', ['open', 'gesloten'], { hint: H_KG, explain: `${a} eindigt op ${a.slice(-1)}: ${isOpen(a) ? 'open' : 'gesloten'}.` }), check: ref(`open:${a}`) }; } },
  { id: 'welkeopen', make: (r, s, pool, L) => { const sy = [...pool, ...SPLITS].flatMap((p) => p.split('-')); const o = s.split('-').find(isOpen) ?? pick(r, sy.filter(isOpen)); const ds = shuffle(r, [...new Set(sy.filter((x) => !isOpen(x)))]); return { q: choose(r, L, 'Welke klankgroep is open?', o, ds, { hint: H_KG, explain: `${o} eindigt op een klinker.` }), check: ref('re:[aeiouy]$') }; } },
  { id: 'welkegesloten', make: (r, s, pool, L) => { const sy = [...pool, ...SPLITS].flatMap((p) => p.split('-')); const c = s.split('-').find((x) => !isOpen(x)) ?? pick(r, sy.filter((x) => !isOpen(x))); const ds = shuffle(r, [...new Set(sy.filter(isOpen))]); return { q: choose(r, L, 'Welke klankgroep is gesloten?', c, ds, { hint: H_KG, explain: `${c} eindigt op een medeklinker.` }), check: ref('re:[^aeiouy]$') }; } },
  { id: 'schrijf', make: (r, s0, pool) => { const okF = (p: string) => /[^aeiou][aeou]$/.test(p.split('-')[0]); const ok = pool.some(okF) ? pool.filter(okF) : SPLITS.filter(okF); const s = ok.includes(s0) ? s0 : pick(r, ok); return { q: fixed('Welk woord is juist geschreven?', join(s), shuffle(r, [join(s), doubled(s)]), { hint: 'In een open klankgroep schrijf je de lange klank met één letter: bo-men.', explain: `${s}: de eerste klankgroep is open, dus één ${s.split('-')[0].slice(-1)}.` }), check: ref('known') }; } },
  { id: 'knip', make: (r, s, _p, L) => ({ q: choose(r, L, `Hoe knip je ${join(s)} in klankgroepen?`, s, wrongSplits(s), { hint: 'Klap het woord. Elke klap is een klankgroep.', explain: `${join(s)} = ${s}.` }), check: ref(`split:${join(s)}`) }) },
  { id: 'tel', make: (_r, s) => ({ q: inp(`Hoeveel klankgroepen heeft ${join(s)}?`, s.split('-').length, { hint: 'Klap het woord en tel de klappen.', explain: `${s}: ${s.split('-').length} klankgroepen.` }), check: ref(`nsplit:${join(s)}`) }) },
  { id: 'klank', make: (r, s0, pool) => { const okF = (p: string) => /^[^aeiou]*[aeiou][^aeiou]*$/.test(p.split('-')[0]); const ok = pool.some(okF) ? pool.filter(okF) : SPLITS.filter(okF); const s = ok.includes(s0) ? s0 : pick(r, ok); const a = s.split('-')[0]; return { q: fixed(`${s}: hoor je in ${a} een lange of een korte klank?`, isOpen(a) ? 'lang' : 'kort', ['lang', 'kort'], { hint: 'Open klankgroep: lange klank. Gesloten klankgroep met één klinker: korte klank.', explain: `${a} is ${isOpen(a) ? 'open, dus lang' : 'gesloten, dus kort'}.` }), check: ref(`klank:${a}`) }; } },
  { id: 'leg', make: (r, s0, pool) => { const okF = (p: string) => new Set(p.split('-')).size === p.split('-').length; const ok = pool.some(okF) ? pool.filter(okF) : SPLITS.filter(okF); const s = ok.includes(s0) ? s0 : pick(r, ok); return { q: ord(r, `Leg de klankgroepen in de juiste volgorde: ${join(s)}`, s.split('-'), { hint: 'Zeg het woord langzaam.', explain: `${join(s)} = ${s}.` }), check: ref(`join:${join(s)}`) }; } }
];
export const KLANKGROEPEN: Topic = {
  id: 'nl-klankgroepen', subject: 'nederlands', title: 'Open en gesloten klankgroepen', goal: 'bank-nl-klankgroepen', grades: [3, 4], periods: [1, 3], needsReview: true,
  intro: 'Bo-men: bo is open, je hoort een lange o en schrijft één o. Bal-len: bal is gesloten, je hoort een korte a.',
  levels: { 1: 'twee keuzes', 2: 'drie keuzes', 3: 'vier keuzes', 4: 'langere woorden', 5: 'woorden met drie of meer klankgroepen' },
  templates: grid(deal(['a', 'b', 'c', 'd'], SPLITS), KG_FORMS)
};

// ───────────────────────── Hoofdletters en leestekens ─────────────────────────
export const SENTENCES: string[] = [
  'Lotte woont in Gent.', 'Juf Ann leest een verhaal voor.', 'We gaan met de trein naar Antwerpen.', 'Morgen is Milan jarig.',
  'Waar is mijn boekentas?', 'Hoe laat begint de turnles?', 'Zie je de boten op de Schelde?', 'Wie komt er naar mijn feestje?',
  'Wat een mooie tekening!', 'Wat een leuke speeltijd!', 'Kijk, een eekhoorn!', 'Hoera, het is vakantie!',
  'Mama bakt pannenkoeken voor Noah.', 'Meester Tom geeft vandaag rekenen.', 'Fien en Wout fietsen naar Leuven.', 'Op woensdag gaat Elif zwemmen.',
  'Mag ik nog een boterham?', 'Wie heeft er een gom voor mij?', 'Hoe ver is het nog naar de zee?', 'Wanneer begint de zomervakantie?',
  'Oma komt zondag uit Brugge.', 'In de klas hangt een kaart van België.', 'In Hasselt eten we een ijsje.', 'Seppe krijgt een fiets van tante Ines.',
  'Ik eet een appel, een peer en een banaan.', 'Ik neem mijn pennenzak, mijn boek en mijn schrift mee.', 'Aan zee zoeken we schelpen, krabben en stenen.', 'We zingen, dansen en lachen op het feest.',
  'Pas op, de soep is heet!', 'Stil, de film begint!', 'Wat waait het hard!', 'Wat een grote taart!',
  'Heb jij mijn sleutels gezien?', 'Gaan we morgen naar de bib?', 'Mogen we de toren beklimmen?', 'Komt Rayan ook naar de fuif?',
  'Onze kat heet Minou.', 'Jules zit naast Amira.', 'De Maas stroomt door Limburg.', 'In december valt er soms sneeuw.'
];
const endOf = (s: string) => s.slice(-1);
const strip = (s: string) => s.slice(0, -1);
const words = (s: string) => s.split(' ');
const bare = (t: string) => t.replace(/[.,?!]/g, '');
/** Woorden met een hoofdletter die NIET vooraan staan (namen). */
const caps = (s: string) => words(s).slice(1).map(bare).filter((t) => /^[A-ZÀ-Ý]/.test(t));
function zinVariants(s: string): string[] {
  const v = new Set<string>();
  v.add(s[0].toLowerCase() + s.slice(1));
  for (const c of caps(s)) v.add(s.replace(c, c.toLowerCase()));
  // Leestekens die zeker fout zijn: een vraag zonder vraagteken, of een vraagteken
  // achter een zin die geen vraag is. Een punt i.p.v. een uitroepteken (of
  // omgekeerd) kan soms ook, dus die wissel gebruiken we nooit als fout.
  for (const m of wrongMarks(s)) v.add(strip(s) + m);
  v.add(strip(s));
  if (s.includes(',')) v.add(s.replace(/,/g, ''));
  v.delete(s);
  return [...v];
}
/** Leestekens die achter deze zin zeker fout zijn. */
const wrongMarks = (s: string): string[] => (endOf(s) === '?' ? ['.', '!'] : ['?']);
const H_ZIN = 'Een zin begint met een hoofdletter. Namen van mensen, steden en landen ook. Achteraan staat een punt, vraagteken of uitroepteken.';
const ZIN_FORMS: Form<string>[] = [
  { id: 'juist', make: (r, s, _p, L) => ({ q: choose(r, L, 'Welke zin is juist geschreven?', s, shuffle(r, zinVariants(s)), { hint: H_ZIN, explain: `Juist: ${s}` }), check: ref('zin') }) },
  { id: 'leesteken', make: (_r, s) => ({ q: fixed(`Welk leesteken hoort achteraan?  ${strip(s)} …`, endOf(s), ['.', '?', '!'].filter((m) => m === endOf(s) || wrongMarks(s).includes(m)), { hint: 'Vraag je iets? Dan een vraagteken. Roep je iets uit? Een uitroepteken. Anders een punt.', explain: `${s}` }), check: ref('endmark') }) },
  { id: 'hoofdletter', make: (r, s0, pool, L) => { const ok = pool.filter((p) => caps(p).length > 0); const s = caps(s0).length ? s0 : pick(r, ok); const c = pick(r, caps(s)); const ds = shuffle(r, words(s).slice(1).map(bare).filter((t) => /^[a-z]/.test(t) && t.length > 2)); return { q: choose(r, L, `Welk woord krijgt een hoofdletter?  ${s.replace(c, c.toLowerCase())}`, c.toLowerCase(), ds, { hint: 'Namen van mensen, steden, rivieren en landen krijgen een hoofdletter.', explain: `${c} is een naam: ${s}` }), check: ref(`cap:${s}`) }; } },
  { id: 'tel', make: (_r, s) => ({ q: inp(`Hoeveel hoofdletters staan er in deze zin?  ${s}`, (s.match(/[A-ZÀ-Ý]/g) ?? []).length, { hint: 'Tel de eerste letter van de zin en de namen.', explain: `${s}` }), check: ref(`ncap:${s}`) }) },
  { id: 'vraag', make: (r, s0, pool, L) => { const q = endOf(s0) === '?' ? s0 : pick(r, pool.filter((p) => endOf(p) === '?')); return { q: choose(r, L, 'Welke zin is een vraag?', q, shuffle(r, pool.filter((p) => endOf(p) !== '?')), { hint: 'Een vraagzin eindigt op een vraagteken.', explain: `${q} Daar vraag je iets.` }), check: ref('re:\\?$') }; } },
  { id: 'uitroep', make: (r, s0, pool, L) => { const q = endOf(s0) === '!' ? s0 : pick(r, pool.filter((p) => endOf(p) === '!')); return { q: choose(r, L, 'Welke zin is een uitroep?', q, shuffle(r, pool.filter((p) => endOf(p) !== '!')), { hint: 'Bij een uitroep schrik je, of je bent blij of boos. Er staat een uitroepteken.', explain: `${q}` }), check: ref('re:!$') }; } },
  { id: 'leg', make: (r, s) => { const t = words(s); return t.length > 7 || new Set(t).size !== t.length ? { q: choose(r, 4, 'Welke zin is juist geschreven?', s, shuffle(r, zinVariants(s)), { hint: H_ZIN, explain: `Juist: ${s}` }), check: ref('zin') } : { q: ord(r, 'Leg de woorden in de juiste volgorde. Let op de hoofdletter en het leesteken.', t, { hint: 'Het woord met de hoofdletter (vooraan) begint. Het leesteken staat achteraan.', explain: s }), check: ref('zinorder') }; } },
  { id: 'fout', make: (r, s, pool, L) => { const bad = pick(r, zinVariants(s)); return { q: choose(r, L, 'In welke zin staat een fout?', bad, sample(r, pool.filter((p) => p !== s), nOpts(L) - 1), { hint: H_ZIN, explain: `Juist is: ${s}` }), check: ref('zinfout') }; } }
];
export const LEESTEKENS: Topic = {
  id: 'nl-hoofdletters', subject: 'nederlands', title: 'Hoofdletters en leestekens', goal: 'bank-nl-hoofdletters', grades: [2, 4], periods: [1, 3], needsReview: true,
  intro: 'Een zin begint met een hoofdletter en eindigt met een punt, een vraagteken of een uitroepteken. Namen krijgen ook een hoofdletter.',
  levels: { 1: 'twee keuzes', 2: 'drie keuzes', 3: 'vier keuzes', 4: 'komma bij een opsomming', 5: 'alle zinnen' },
  templates: grid(deal(['a', 'b', 'c', 'd'], SENTENCES), ZIN_FORMS)
};

export const VORM_WORDS: string[] = [...DIMS.flatMap((d) => [d.w, d.d]), ...MVS.flatMap((m) => [m.w, m.m]), ...SPLITS.map(join)];
