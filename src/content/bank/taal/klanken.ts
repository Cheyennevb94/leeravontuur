// Spelling van klanken die hetzelfde klinken: ei/ij, au/ou, g/ch achteraan, d/t achteraan.
//
// Databank: alle woorden zijn met de hand gekozen en nagekeken (Groene Boekje).
// De foute schrijfwijze ontstaat door de twee klanken te wisselen; woorden waarbij
// dat een ANDER bestaand woord geeft (eis/ijs, rouw/rauw, paart/paard, voed/voet,
// boot/bood, lach/lag, licht/ligt, …) zijn bewust weggelaten.
import { fixed, inp, pick, sample, shuffle, type Rand } from '../util';
import type { Draft, Level, Topic } from '../types';
import { choose, grid, nOpts, ref, type Form, type Group } from './frame';

export interface SW {
  w: string;
  /** Prentje of korte omschrijving. */
  e: string;
  /** Verlengd woord (meervoud of met -e), als dat bestaat. */
  v?: string;
}
const w = (word: string, e: string, v?: string): SW => (v ? { w: word, e, v } : { w: word, e });

// ───── ei / ij ─────
const EIIJ: Group<SW>[] = [
  { id: 'natuur', items: [w('geit', '🐐'), w('bij', '🐝'), w('tijger', '🐯'), w('eiland', '🏝️'), w('ijsbeer', '🐻‍❄️'), w('vijver', '🦆 water in de tuin'), w('reiger', '🪶 vogel met lange poten'), w('dijk', '🌊 wal langs de zee'), w('eikel', '🌰'), w('twijg', '🌿 klein takje'), w('klei', '🏺 zachte aarde om te boetseren'), w('heide', '🟣 paarse plantjes')] },
  { id: 'klas', items: [w('krijt', '🖍️'), w('meisje', '👧'), w('lijm', '🧴 om te plakken'), w('kijken', '👀'), w('schrijven', '✏️'), w('pleister', '🩹'), w('lijst', '📋'), w('geheim', '🤫'), w('ontbijt', '🍳'), w('beitel', '🔨 gereedschap van de houtbewerker'), w('spijker', '📌 nagel'), w('ijzer', '🧲')] },
  { id: 'spelen', items: [w('trein', '🚆'), w('blij', '😊'), w('plein', '🏫 speelplaats'), w('ijsje', '🍦'), w('zeil', '⛵'), w('pijn', '🤕'), w('fijn', '👍'), w('vrij', '🕊️'), w('rijden', '🚲'), w('veilig', '🦺'), w('prijs', '🏆'), w('eind', '🏁')] },
  { id: 'tijd', items: [w('klein', '🐭'), w('tijd', '⏰'), w('vijf', '5️⃣'), w('eitje', '🥚'), w('grijs', '🩶'), w('bijna', '⏳'), w('weinig', '🤏'), w('gelijk', '🟰'), w('seizoen', '🍂'), w('wijzer', '🕐 pijltje van de klok')] }
];

// ───── au / ou ─────
const AUOU: Group<SW>[] = [
  { id: 'natuur', items: [w('pauw', '🦚'), w('hout', '🪵'), w('oud', '👴'), w('klauw', '🐾'), w('koud', '🥶'), w('touw', '🪢'), w('kauwen', '😋'), w('kabouter', '🧙 klein mannetje met muts')] },
  { id: 'kleren', items: [w('kous', '🧦'), w('blauw', '🔵'), w('vrouw', '👩'), w('mouw', '👕'), w('fout', '❌'), w('schouder', '💪'), w('vouwen', '📄'), w('flauw', '😐'), w('ouders', '👨‍👩‍👧')] },
  { id: 'eten', items: [w('auto', '🚗'), w('zout', '🧂'), w('saus', '🍝'), w('goud', '🥇'), w('pauze', '⏸️'), w('kauwgom', '🫧'), w('houten', '🪵'), w('autobus', '🚌'), w('gouden', '🏅'), w('lauw', '🌡️ niet warm en niet koud'), w('restaurant', '🍽️')] },
  { id: 'mensen', items: [w('bouwen', '🏗️'), w('augustus', '📅'), w('houden', '🤲'), w('stout', '😈'), w('astronaut', '🧑‍🚀'), w('oudste', '🥇 de oudste van allemaal'), w('automaat', '🎰'), w('nauw', '↔️ smal')] }
];

// ───── g / ch achteraan ─────
const GCH: Group<SW>[] = [
  { id: 'buiten', items: [w('dag', '☀️', 'dagen'), w('nacht', '🌙', 'nachten'), w('berg', '⛰️', 'bergen'), w('weg', '🛣️', 'wegen'), w('vlag', '🚩', 'vlaggen'), w('lucht', '☁️', 'luchten'), w('brug', '🌉', 'bruggen'), w('bocht', '↪️', 'bochten'), w('acht', '8️⃣'), w('rug', '🧍', 'ruggen'), w('zacht', '🧸', 'zachte'), w('echt', '✅', 'echte')] },
  { id: 'vragen', items: [w('oog', '👁️', 'ogen'), w('vraag', '❓', 'vragen'), w('kracht', '💪', 'krachten'), w('hoog', '🗼', 'hoge'), w('gracht', '🛶', 'grachten'), w('zaag', '🪚', 'zagen'), w('vrucht', '🍎', 'vruchten'), w('laag', '⬇️', 'lage'), w('gezicht', '🙂', 'gezichten'), w('kraag', '👔', 'kragen'), w('slecht', '👎', 'slechte'), w('terug', '🔙')] },
  { id: 'thuis', items: [w('big', '🐷', 'biggen'), w('wieg', '👶', 'wiegen'), w('dicht', '🚪', 'dichte'), w('deeg', '🥖'), w('tocht', '🥾', 'tochten'), w('leeg', '🫙', 'lege'), w('vlieg', '🪰', 'vliegen'), w('recht', '📏', 'rechte'), w('ploeg', '⚽', 'ploegen'), w('pech', '😕'), w('vlug', '💨', 'vlugge'), w('toch', '🤔')] },
  { id: 'verhaal', items: [w('dwerg', '🧔', 'dwergen'), w('burcht', '🏰', 'burchten'), w('zorg', '🤗', 'zorgen'), w('zucht', '😮‍💨', 'zuchten'), w('droog', '🏜️', 'droge'), w('vracht', '🚚', 'vrachten'), w('wacht', '💂', 'wachten'), w('berg', '⛰️', 'bergen'), w('dag', '☀️', 'dagen'), w('nacht', '🌙', 'nachten')] }
];

// ───── d / t achteraan ─────
const DT: Group<SW>[] = [
  { id: 'dieren', items: [w('hond', '🐕', 'honden'), w('kat', '🐈', 'katten'), w('eend', '🦆', 'eenden'), w('geit', '🐐', 'geiten'), w('hert', '🦌', 'herten'), w('rund', '🐄', 'runderen'), w('olifant', '🐘', 'olifanten'), w('veld', '🌾', 'velden'), w('staart', '🐒', 'staarten'), w('nest', '🪺', 'nesten')] },
  { id: 'huis', items: [w('bed', '🛏️', 'bedden'), w('pot', '🍯', 'potten'), w('bord', '🍽️', 'borden'), w('kast', '🗄️', 'kasten'), w('brood', '🍞', 'broden'), w('mat', '🟫', 'matten'), w('mand', '🧺', 'manden'), w('taart', '🎂', 'taarten'), w('kleed', '🟥', 'kleden'), w('pet', '🧢', 'petten'), w('tent', '⛺', 'tenten')] },
  { id: 'lichaam', items: [w('hand', '✋', 'handen'), w('groot', '🦒', 'grote'), w('mond', '👄', 'monden'), w('vest', '🧥', 'vesten'), w('tand', '🦷', 'tanden'), w('wit', '⚪', 'witte'), w('kind', '🧒', 'kinderen'), w('heet', '🔥', 'hete'), w('hoofd', '🙂', 'hoofden'), w('vriend', '🤝', 'vrienden'), w('hoed', '🎩', 'hoeden'), w('gezond', '🍏', 'gezonde')] },
  { id: 'buiten', items: [w('land', '🗺️', 'landen'), w('plant', '🪴', 'planten'), w('strand', '🏖️', 'stranden'), w('kaart', '🗺️', 'kaarten'), w('bad', '🛁', 'baden'), w('nacht', '🌙', 'nachten'), w('grond', '🟤', 'gronden'), w('zoet', '🍬', 'zoete'), w('avond', '🌆', 'avonden'), w('sloot', '💧', 'sloten'), w('rond', '⭕', 'ronde'), w('kant', '📐', 'kanten'), w('woord', '🔤', 'woorden')] }
];

interface Spec {
  id: string;
  title: string;
  /** Klasse A en B: label + regex. */
  a: { label: string; re: string };
  b: { label: string; re: string };
  groups: Group<SW>[];
  hint: string;
  why: (x: SW, label: string) => string;
  /** Fout schrijven door de klanken te wisselen. */
  mis: (word: string) => string;
  /** Lettergroep vervangen door _ (voor invuloefeningen). */
  blank: (word: string) => string;
}

const clsOf = (s: Spec, word: string) => (new RegExp(s.a.re).test(word) ? s.a : s.b);
const other = (s: Spec, c: Spec['a']) => (c === s.a ? s.b : s.a);

function forms(s: Spec): Form<SW>[] {
  const x = (e: SW, extra = '') => ({ hint: s.hint, explain: `${s.why(e, clsOf(s, e.w).label)}${extra}` });
  const sameClass = (pool: readonly SW[], c: Spec['a']) => pool.filter((p) => clsOf(s, p.w) === c);
  const f: Form<SW>[] = [
    { id: 'kies', make: (r, e) => ({ q: fixed('Welk woord is juist geschreven?', e.w, shuffle(r, [e.w, s.mis(e.w)]), { ...x(e), visual: e.e }), check: ref('known') }) },
    { id: 'invul', make: (_r, e) => { const c = clsOf(s, e.w); return { q: fixed(`Welke letters passen? ${s.blank(e.w)}`, c.label, [s.a.label, s.b.label], { ...x(e), visual: e.e }), check: ref(`fill:${s.blank(e.w)}`) }; } },
    { id: 'fout', make: (r, e, pool, L) => { const good = sample(r, pool.filter((p) => p.w !== e.w), nOpts(L) - 1).map((p) => p.w); const bad = s.mis(e.w); return { q: choose(r, L, 'Welk woord is FOUT geschreven?', bad, good, { hint: s.hint, explain: `${bad} is fout. Je schrijft ${e.w}.` }), check: ref('unknown') }; } },
    { id: 'zelfde', make: (r, e, pool, L) => { const c = clsOf(s, e.w); const ds = shuffle(r, sameClass(pool, other(s, c))).map((p) => p.w); return { q: choose(r, L, `Welk woord schrijf je met ${c.label}?`, e.w, ds, x(e)), check: ref(`re:${c.re}`) }; } },
    { id: 'tel', make: (r, e, pool, L) => { const c = clsOf(s, e.w); const n = Math.min(pool.length, 3 + Math.min(L, 3)); const words = shuffle(r, [e, ...sample(r, pool.filter((p) => p.w !== e.w), n - 1)]).map((p) => p.w); const k = words.filter((t) => new RegExp(c.re).test(t)).length; return { q: inp(`Hoeveel woorden schrijf je met ${c.label}?`, k, { hint: s.hint, explain: `Met ${c.label}: ${words.filter((t) => new RegExp(c.re).test(t)).join(', ')}.`, visual: words.join(' · ') }), check: ref(`cnt:${c.re}`) }; } },
    { id: 'dictee', make: (r, e, _p, L) => (L <= 2 ? { q: fixed('Luister naar het woord. Hoe schrijf je het?', e.w, shuffle(r, [e.w, s.mis(e.w)]), { ...x(e), speak: e.w, visual: '🔊' }), check: ref('known') } : { q: inp('Luister en schrijf het woord.', e.w, { ...x(e), speak: e.w, visual: `🔊 ${e.e}` }, 'text'), check: ref('known') }) },
    { id: 'verbeter', make: (r, e, _p, L) => (L <= 1 ? { q: fixed(`Oei, ${s.mis(e.w)} is fout. Wat is juist?`, e.w, shuffle(r, [e.w, s.mis(e.w)]), { ...x(e), visual: e.e }), check: ref('known') } : { q: inp(`Oei, dit woord is fout geschreven: ${s.mis(e.w)}. Schrijf het juist.`, e.w, { ...x(e), visual: e.e }, 'text'), check: ref('known') }) },
    { id: 'paar', make: (r, e0, pool, L) => { const c0 = clsOf(s, e0.w); const c = sameClass(pool, c0).length >= 2 ? c0 : other(s, c0); const e = sameClass(pool, c0).length >= 2 ? e0 : pick(r, sameClass(pool, c)); const same = shuffle(r, sameClass(pool, c).filter((p) => p.w !== e.w)); const diff = shuffle(r, sameClass(pool, other(s, c))); const ans = `${e.w} en ${same[0].w}`; const ds = diff.slice(0, 3).map((d, i) => (i % 2 ? `${d.w} en ${e.w}` : `${same[(i + 1) % same.length].w} en ${d.w}`)); return { q: choose(r, L, `Welke twee woorden schrijf je allebei met ${c.label}?`, ans, ds, x(e)), check: ref(`pair:${c.re}`) }; } }
  ];
  return f;
}

/** Extra vorm voor eindletters: verlengen (dag → dagen, hond → honden). */
function verlengForm(mode: 'gch' | 'dt'): Form<SW> {
  return {
    id: 'verleng',
    make: (r: Rand, e0: SW, pool: readonly SW[], L: Level): Draft => {
      const withV = pool.filter((p) => p.v);
      const e = e0.v ? e0 : pick(r, withV);
      const v = e.v!;
      const stem = v.replace(/(eren|en|e)$/, '');
      const suf = v.slice(stem.length);
      const misStem = mode === 'dt'
        ? stem.replace(/(d+|t+)$/, (m) => (m[0] === 'd' ? 't' : 'd').repeat(m.length))
        : stem.replace(/(g+|ch)(t?)$/, (_m, k: string, t: string) => (k.startsWith('g') ? 'ch' : 'g') + t);
      const bad = misStem + suf;
      const prompt = L <= 2 ? `Verleng het woord: ${e.w}. Wat hoor je dan?` : `Verleng het woord ${e.w}. Welk woord is juist?`;
      const why = mode === 'dt' ? `Verlengen helpt: ${v}. Je hoort een ${e.w.slice(-1)}, dus ${e.w}.` : `Verlengen helpt: ${v}. Dus ${e.w}.`;
      return { q: fixed(prompt, v, shuffle(r, [v, bad]), { hint: 'Maak het woord langer (meervoud of met -e). Dan hoor je de klank.', explain: why, visual: e.e }), check: ref(mode === 'dt' ? `dt:${e.w}|${v}` : 'known') };
    }
  };
}

function swapMid(a: string, b: string) {
  return (word: string) => (word.includes(a) ? word.replace(a, b) : word.replace(b, a));
}

const SPEC_EIIJ: Spec = {
  id: 'nl-eiij', title: 'ei of ij', a: { label: 'ei', re: 'ei' }, b: { label: 'ij', re: 'ij' }, groups: EIIJ,
  hint: 'Ei en ij klinken hetzelfde. Denk aan hoe het woord eruitziet in je woordenlijst.',
  why: (x, l) => `${x.w} schrijf je met ${l}.`, mis: swapMid('ei', 'ij'), blank: (t) => (t.includes('ei') ? t.replace('ei', '_') : t.replace('ij', '_'))
};
const SPEC_AUOU: Spec = {
  id: 'nl-auou', title: 'au of ou', a: { label: 'au', re: 'au' }, b: { label: 'ou', re: 'ou' }, groups: AUOU,
  hint: 'Au en ou klinken hetzelfde. Kijk goed hoe je het woord al eens gelezen hebt.',
  why: (x, l) => `${x.w} schrijf je met ${l}.`, mis: swapMid('au', 'ou'), blank: (t) => (t.includes('au') ? t.replace('au', '_') : t.replace('ou', '_'))
};
const SPEC_GCH: Spec = {
  id: 'nl-gch', title: 'g of ch achteraan', a: { label: 'g', re: 'g$' }, b: { label: 'ch', re: 'cht?$' }, groups: GCH,
  hint: 'Hoor je achteraan een g of een ch? Verleng het woord: dagen → dag. Na een korte klank + t schrijf je vaak cht.',
  why: (x, l) => `${x.w} schrijf je met ${l}${x.v ? ` (${x.v})` : ''}.`,
  mis: (t) => (/g$/.test(t) ? t.replace(/g$/, 'ch') : /cht$/.test(t) ? t.replace(/cht$/, 'gt') : t.replace(/ch$/, 'g')),
  blank: (t) => (/g$/.test(t) ? t.replace(/g$/, '_') : t.replace(/ch(t?)$/, '_$1'))
};
const SPEC_DT: Spec = {
  id: 'nl-dt', title: 'd of t achteraan', a: { label: 'd', re: 'd$' }, b: { label: 't', re: 't$' }, groups: DT,
  hint: 'Achteraan hoor je altijd een t. Verleng het woord: honden → hond, katten → kat.',
  why: (x, l) => `${x.w} schrijf je met ${l}${x.v ? `, want je zegt ${x.v}` : ''}.`,
  mis: (t) => (t.endsWith('d') ? `${t.slice(0, -1)}t` : `${t.slice(0, -1)}d`), blank: (t) => `${t.slice(0, -1)}_`
};

function swapTopic(s: Spec, extra: Partial<Topic> & Pick<Topic, 'intro' | 'levels' | 'grades' | 'periods'>, verleng?: 'gch' | 'dt'): Topic {
  const f = forms(s);
  if (verleng) f.push(verlengForm(verleng));
  return { id: s.id, subject: 'nederlands', title: s.title, goal: `bank-${s.id}`, needsReview: true, templates: grid(s.groups, f), ...extra };
}

const LEVELS_SPELL = { 1: 'twee keuzes, gekende woorden', 2: 'drie keuzes, luisteren', 3: 'vier keuzes, zelf schrijven', 4: 'meer en langere woorden', 5: 'alle woorden, zelf schrijven' } as const;

export const EI_IJ = swapTopic(SPEC_EIIJ, { grades: [2, 4], periods: [1, 3], intro: 'Ei en ij klinken hetzelfde. Je moet de woorden leren: kijk, zeg en schrijf ze.', levels: LEVELS_SPELL });
export const AU_OU = swapTopic(SPEC_AUOU, { grades: [2, 4], periods: [1, 3], intro: 'Au en ou klinken hetzelfde. Leer de woorden: kijk, zeg en schrijf ze.', levels: LEVELS_SPELL });
export const G_CH = swapTopic(SPEC_GCH, { grades: [3, 4], periods: [1, 2], intro: 'Achteraan klinken g en ch hetzelfde. Verleng het woord: dag → dagen.', levels: LEVELS_SPELL }, 'gch');
export const D_T = swapTopic(SPEC_DT, { grades: [2, 4], periods: [1, 2], intro: 'Achteraan hoor je altijd een t. Verleng het woord: hond → honden. Dan hoor je de d.', levels: LEVELS_SPELL }, 'dt');

/** Dicteelijsten: per klankregel alle woorden met hun foute schrijfwijze. */
export const KLANK_DICTEE: Group<{ w: string; f: string; e: string }>[] = [SPEC_EIIJ, SPEC_AUOU, SPEC_GCH, SPEC_DT].map((s) => {
  const seen = new Set<string>();
  const items = s.groups.flatMap((g) => g.items).filter((i) => (seen.has(i.w) ? false : (seen.add(i.w), true)));
  // om de beurt uit elke groep, zodat de makkelijke woorden vooraan staan
  const byGroup = s.groups.map((g) => g.items.filter((i) => items.includes(i)));
  const mixed: SW[] = [];
  for (let k = 0; mixed.length < items.length; k++) for (const g of byGroup) if (g[k] && !mixed.includes(g[k])) mixed.push(g[k]);
  return { id: s.id.replace('nl-', ''), items: mixed.map((i) => ({ w: i.w, f: s.mis(i.w), e: i.e })) };
});

/** Alle juist geschreven woorden (en verlengde vormen) van dit bestand. */
export const KLANK_WORDS: string[] = [EIIJ, AUOU, GCH, DT].flatMap((gs) => gs.flatMap((g) => g.items.flatMap((i) => (i.v ? [i.w, i.v] : [i.w]))));
