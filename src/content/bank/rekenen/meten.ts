// Lengtematen, gewichtsmaten en inhoudsmaten (generieke sjablonen + eigen verhalen per maat).
import { check, fixed, inp, int, mc, name, ord, pick, signOf, T, yesNo, type Rand } from '../util';
import type { Level, Template, Topic } from '../types';

interface Unit { u: string; f: number }
interface System {
  id: string;
  units: Unit[];
  pairs: Record<Level, [string, string][]>;
  /** Voorwerpen met een realistische maat (handmatig nagekeken) voor "kies de eenheid". */
  objects: { obj: string; v: number; u: string }[];
  verb: string;
  /** Grootste getal (in de kleine maat) per niveau; standaard 10 000. Het 3de leerjaar rekent tot 1000. */
  cap?: Partial<Record<Level, number>>;
}
const factor = (S: System, u: string) => S.units.find((x) => x.u === u)!.f;

function pair(r: Rand, S: System, L: Level) {
  const [big, small] = pick(r, S.pairs[L]);
  const ratio = factor(S, big) / factor(S, small);
  return { big, small, ratio };
}
/** Aantal grote eenheden zodat het resultaat in kleine eenheden ≤ cap blijft. */
const bigCount = (r: Rand, ratio: number, cap = 10000) => int(r, 1, Math.max(1, Math.min(9, Math.floor(cap / ratio))));
/** Hoeveel grote eenheden kunnen er nog bij, met `rest` kleine eenheden erbij, zonder boven cap te gaan (0 = geen enkele). */
const roomFor = (ratio: number, cap: number, rest: number) => Math.min(9, Math.floor((cap - rest) / ratio));
/** Een "ronde" hoeveelheid onder `max` (veelvoud van 10 als dat kan), minstens 1. */
const roundBelow = (r: Rand, max: number) => (max >= 20 ? 10 * int(r, 1, Math.floor((max - 1) / 10)) : int(r, 1, Math.max(1, max - 1)));
const mix = (a: number, big: string, b: number, small: string) => (b ? `${a} ${big} ${b} ${small}` : `${a} ${big}`);

function generic(S: System): Template[] {
  const H = (big: string, small: string, ratio: number) => `1 ${big} = ${ratio} ${small}.`;
  const capOf = (L: Level) => S.cap?.[L] ?? 10000;
  return [
    T('groot-naar-klein', (r, L) => { const { big, small, ratio } = pair(r, S, L); const a = bigCount(r, ratio, capOf(L)); return { q: inp(`${a} ${big} = ? ${small}`, a * ratio, { hint: H(big, small, ratio), explain: `${a} × ${ratio} = ${a * ratio} ${small}.` }), check: check(`${a}*${ratio}`) }; }),
    T('klein-naar-groot', (r, L) => { const { big, small, ratio } = pair(r, S, L); const a = bigCount(r, ratio, capOf(L)); return { q: inp(`${a * ratio} ${small} = ? ${big}`, a, { hint: H(big, small, ratio), explain: `${a * ratio} : ${ratio} = ${a} ${big}.` }), check: check(`${a * ratio}/${ratio}`) }; }),
    T('samengesteld-naar-klein', (r, L) => { const { big, small, ratio } = pair(r, S, L); if (roomFor(ratio, capOf(L), ratio - 1) < 1) { const h = ratio / 2; const b = roundBelow(r, h); return { q: inp(`Een halve ${big} en ${b} ${small} = ? ${small}`, h + b, { hint: `Een halve ${big} = ${h} ${small}.`, explain: `${h} + ${b} = ${h + b} ${small}.` }), check: check(`${ratio}/2+${b}`) }; } const a = int(r, 1, roomFor(ratio, capOf(L), ratio - 1)); const b = int(r, 1, ratio - 1); return { q: inp(`${mix(a, big, b, small)} = ? ${small}`, a * ratio + b, { hint: H(big, small, ratio), explain: `${a * ratio} + ${b} = ${a * ratio + b} ${small}.` }), check: check(`${a}*${ratio}+${b}`) }; }),
    T('klein-naar-samengesteld', (r, L) => { const { big, small, ratio } = pair(r, S, L); if (roomFor(ratio, capOf(L), ratio - 1) < 1) { const h = ratio / 2; const b = roundBelow(r, h); return { q: inp(`${h + b} ${small} = een halve ${big} en ? ${small}`, b, { hint: `Een halve ${big} = ${h} ${small}.`, explain: `${h + b} − ${h} = ${b} ${small}.` }), check: check(`${h + b}-${ratio}/2`) }; } const a = int(r, 1, roomFor(ratio, capOf(L), ratio - 1)); const b = int(r, 1, ratio - 1); return { q: inp(`${a * ratio + b} ${small} = ${a} ${big} en ? ${small}`, b, { hint: H(big, small, ratio), explain: `${a * ratio + b} ${small} = ${a} ${big} ${b} ${small}.` }), check: check(`${a * ratio + b}-${a}*${ratio}`) }; }),
    T('vergelijk', (r, L) => { const { big, small, ratio } = pair(r, S, L); const a = bigCount(r, ratio, capOf(L)); const c = Math.min(capOf(L), a * ratio + pick(r, [-1, 0, 1]) * int(r, 0, ratio - 1)); return { q: fixed(`Welk teken past? ${a} ${big} … ${c} ${small}`, signOf(a * ratio - c), ['<', '=', '>'], { hint: 'Zet alles eerst in dezelfde maat.', explain: `${a} ${big} = ${a * ratio} ${small}.` }), check: check(`${a}*${ratio}-${c}`, 'cmp') }; }),
    T('grootste', (r, L) => { const { big, small, ratio } = pair(r, S, L); const vals = new Set<number>(); while (vals.size < 4) vals.add(int(r, 1, Math.min(9 * ratio, capOf(L)))); const xs = [...vals]; const lbl = xs.map((v, i) => (i % 2 === 0 && v % ratio === 0 ? `${v / ratio} ${big}` : v >= ratio && i % 2 === 1 ? mix(Math.floor(v / ratio), big, v % ratio, small) : `${v} ${small}`)); const best = lbl[xs.indexOf(Math.max(...xs))]; return { q: mc(r, 'Wat is het meest?', best, lbl, { hint: 'Zet alles in dezelfde maat.', explain: `${best} is het meest.` }), check: { fmt: 'maxopt' } }; }),
    T('kleinste', (r, L) => { const { big, small, ratio } = pair(r, S, L); const vals = new Set<number>(); while (vals.size < 4) vals.add(int(r, 1, Math.min(9 * ratio, capOf(L)))); const xs = [...vals]; const lbl = xs.map((v, i) => (v >= ratio && i % 2 === 0 ? mix(Math.floor(v / ratio), big, v % ratio, small) : `${v} ${small}`)); const best = lbl[xs.indexOf(Math.min(...xs))]; return { q: mc(r, 'Wat is het minst?', best, lbl, { hint: 'Zet alles in dezelfde maat.', explain: `${best} is het minst.` }), check: { fmt: 'minopt' } }; }),
    T('ordenen', (r, L) => { const { big, small, ratio } = pair(r, S, L); const vals = new Set<number>(); while (vals.size < 3) vals.add(int(r, 1, Math.min(5 * ratio, capOf(L)))); const xs = [...vals].sort((a, b) => a - b); const lbl = xs.map((v, i) => (v >= ratio && i !== 1 ? mix(Math.floor(v / ratio), big, v % ratio, small) : `${v} ${small}`)); return { q: ord(r, 'Leg van klein naar groot.', lbl, { hint: 'Zet alles in dezelfde maat.', explain: lbl.join(' < ') + '.' }), check: { fmt: 'order', unit: 'asc' } }; }),
    T('optellen', (r, L) => { const { big, small, ratio } = pair(r, S, L); if (roomFor(ratio, capOf(L), 2 * ratio - 1) < 1) { const h = ratio / 2; const c = roundBelow(r, h); return { q: inp(`Een halve ${big} + ${c} ${small} = ? ${small}`, h + c, { hint: `Een halve ${big} = ${h} ${small}.`, explain: `${h} + ${c} = ${h + c} ${small}.` }), check: check(`${ratio}/2+${c}`) }; } const a = int(r, 1, roomFor(ratio, capOf(L), 2 * ratio - 1)); const b = int(r, 0, ratio - 1); const c = int(r, 1, ratio); return { q: inp(`${mix(a, big, b, small)} + ${c} ${small} = ? ${small}`, a * ratio + b + c, { hint: 'Zet eerst alles in ' + small + '.', explain: `${a * ratio + b} + ${c} = ${a * ratio + b + c} ${small}.` }), check: check(`${a}*${ratio}+${b}+${c}`) }; }),
    T('aftrekken', (r, L) => { const { big, small, ratio } = pair(r, S, L); const a = bigCount(r, ratio, capOf(L)); const c = int(r, 1, ratio - 1); return { q: inp(`${a} ${big} − ${c} ${small} = ? ${small}`, a * ratio - c, { hint: 'Zet eerst alles in ' + small + '.', explain: `${a * ratio} − ${c} = ${a * ratio - c} ${small}.` }), check: check(`${a}*${ratio}-${c}`) }; }),
    T('klopt-het', (r, L) => { const { big, small, ratio } = pair(r, S, L); const a = bigCount(r, ratio, capOf(L)); const shown = r() < 0.5 ? a * ratio : a * (ratio === 10 ? 100 : 10); return { q: yesNo(`Is ${a} ${big} evenveel als ${shown} ${small}?`, shown === a * ratio, { hint: H(big, small, ratio), explain: `${a} ${big} = ${a * ratio} ${small}.` }), check: check(`(${a}*${ratio})==${shown}`, 'bool') }; }),
    T('helft', (r, L) => { const { big, small, ratio } = pair(r, S, L); const a = bigCount(r, ratio, capOf(L)); const v = a * ratio; return { q: inp(`Wat is de helft van ${a} ${big}? Antwoord in ${small}.`, v / 2, { hint: 'Zet om en deel door 2.', explain: `${a} ${big} = ${v} ${small}. De helft is ${v / 2} ${small}.` }), check: check(`${a}*${ratio}/2`) }; }),
    T('dubbel', (r, L) => { const { big, small, ratio } = pair(r, S, L); if (roomFor(ratio, capOf(L) / 2, ratio - 1) < 1) { const b = roundBelow(r, Math.floor(capOf(L) / 2)); return { q: inp(`Wat is het dubbel van ${b} ${small}?`, 2 * b, { hint: 'Dubbel = 2 keer.', explain: `2 × ${b} = ${2 * b} ${small}.` }), check: check(`2*${b}`) }; } const a = int(r, 1, Math.min(4, roomFor(ratio, capOf(L) / 2, ratio - 1))); const b = int(r, 1, ratio - 1); return { q: inp(`Wat is het dubbel van ${mix(a, big, b, small)}? Antwoord in ${small}.`, 2 * (a * ratio + b), { hint: 'Zet om en neem 2 keer.', explain: `2 × ${a * ratio + b} = ${2 * (a * ratio + b)} ${small}.` }), check: check(`2*(${a}*${ratio}+${b})`) }; }),
    T('verschil', (r, L) => { const { big, small, ratio } = pair(r, S, L); const a = bigCount(r, ratio, capOf(L)); const c = int(r, 1, a * ratio - 1); return { q: inp(`Hoeveel ${small} verschil is er tussen ${a} ${big} en ${c} ${small}?`, a * ratio - c, { hint: 'Zet om, dan aftrekken.', explain: `${a * ratio} − ${c} = ${a * ratio - c} ${small}.` }), check: check(`${a}*${ratio}-${c}`) }; }),
    T('hoeveel-keer', (r, L) => { const { big, small, ratio } = pair(r, S, L); const k = pick(r, [2, 4, 5, 10].filter((x) => ratio % x === 0)); const c = ratio / k; return { q: inp(`Hoeveel keer ${c} ${small} is 1 ${big}?`, k, { hint: H(big, small, ratio), explain: `${ratio} : ${c} = ${k}.` }), check: check(`${ratio}/${c}`) }; }),
    T('aanvullen', (r, L) => { const { big, small, ratio } = pair(r, S, L); const b = int(r, 1, ratio - 1); return { q: inp(`${b} ${small} + ? ${small} = 1 ${big}`, ratio - b, { hint: H(big, small, ratio), explain: `${ratio} − ${b} = ${ratio - b} ${small}.` }), check: check(`${ratio}-${b}`) }; }),
    T('omrekenen-keuze', (r, L) => { const { big, small, ratio } = pair(r, S, L); const a = bigCount(r, ratio, capOf(L)); const v = a * ratio; return { q: mc(r, `${a} ${big} = ?`, `${v} ${small}`, [v * 10, v / 10, v + ratio, a].filter((x) => Number.isInteger(x) && x !== v).map((x) => `${x} ${small}`), { hint: H(big, small, ratio), explain: `${a} ${big} = ${v} ${small}.` }), check: check(`${a}*${ratio}`, 'n', small) }; }),
    T('eenheid-kiezen', (r) => { const o = pick(r, S.objects); return { q: mc(r, `${o.obj} ${S.verb} ongeveer ${o.v} …`, o.u, S.units.map((x) => x.u), { hint: 'Denk aan iets dat je kent.', explain: `${o.obj} ${S.verb} ongeveer ${o.v} ${o.u}.` }), check: { fmt: 'data', ref: `${S.id}:${o.obj}` } }; })
  ];
}

type StoryFn = (r: Rand, L: Level) => { text: string; v: number; expr: string; unit: string; visual: string; explain: string };
const story = (id: string, f: StoryFn, minLevel?: Level): Template => T(`verhaal-${id}`, (r, L) => { const s = f(r, L); return { q: inp(s.text, s.v, { hint: 'Zet alles in dezelfde maat. Wat moet je doen: erbij, eraf, keer of delen?', explain: s.explain, visual: s.visual }), check: check(s.expr) }; }, minLevel);

// ───── Lengte ─────
const LENGTE_S: System = {
  id: 'lengte',
  units: [{ u: 'km', f: 1000000 }, { u: 'm', f: 1000 }, { u: 'dm', f: 100 }, { u: 'cm', f: 10 }, { u: 'mm', f: 1 }],
  pairs: { 1: [['m', 'cm']], 2: [['m', 'cm'], ['dm', 'cm'], ['m', 'dm']], 3: [['cm', 'mm'], ['m', 'cm'], ['dm', 'cm']], 4: [['km', 'm'], ['m', 'cm'], ['cm', 'mm']], 5: [['km', 'm'], ['m', 'cm'], ['cm', 'mm'], ['m', 'dm'], ['dm', 'mm']] },
  verb: 'is',
  cap: { 1: 1000, 2: 1000, 3: 1000 },
  objects: [
    { obj: 'Een nieuw potlood', v: 18, u: 'cm' }, { obj: 'Een deur', v: 2, u: 'm' }, { obj: 'Een voetbalveld', v: 100, u: 'm' }, { obj: 'De afstand van Gent naar Brugge', v: 50, u: 'km' },
    { obj: 'Een mier', v: 4, u: 'mm' }, { obj: 'Een lieveheersbeestje', v: 7, u: 'mm' }, { obj: 'Een giraf', v: 5, u: 'm' }, { obj: 'Een tandenborstel', v: 18, u: 'cm' },
    { obj: 'Een bus', v: 12, u: 'm' }, { obj: 'Een zwembad', v: 25, u: 'm' }, { obj: 'Een rijstkorrel', v: 6, u: 'mm' }, { obj: 'Een fietstocht', v: 20, u: 'km' },
    { obj: 'Een gom', v: 4, u: 'cm' }, { obj: 'Een lepel', v: 15, u: 'cm' }, { obj: 'Een wandeling in het bos', v: 5, u: 'km' }, { obj: 'Een klaslokaal', v: 8, u: 'm' }
  ]
};
const LENGTE_STORIES: Template[] = [
  story('verspringen', (r) => { const a = int(r, 150, 250), b = int(r, 100, a - 1); return { text: `${name(r)} springt ${a} cm ver, een vriendje ${b} cm. Hoeveel cm verder is de eerste sprong?`, v: a - b, expr: `${a}-${b}`, unit: 'cm', visual: '🏃', explain: `${a} − ${b} = ${a - b} cm.` }; }),
  story('plank', (r) => { const m = int(r, 1, 3), c = 10 * int(r, 2, 9); return { text: `Papa zaagt ${c} cm van een plank van ${m} m. Hoeveel cm blijft er over?`, v: m * 100 - c, expr: `${m}*100-${c}`, unit: 'cm', visual: '🪚', explain: `${m * 100} − ${c} = ${m * 100 - c} cm.` }; }),
  story('lint', (r) => { const n = int(r, 2, 8), c = 5 * int(r, 2, 10); return { text: `Je knipt ${n} stukjes lint van ${c} cm. Hoeveel cm lint gebruik je?`, v: n * c, expr: `${n}*${c}`, unit: 'cm', visual: '🎀', explain: `${n} × ${c} = ${n * c} cm.` }; }),
  story('wandelen', (r) => { const k = int(r, 1, 4), m = 100 * int(r, 1, 9); return { text: `Je wandelt ${k} km en nog ${m} m. Hoeveel meter is dat?`, v: k * 1000 + m, expr: `${k}*1000+${m}`, unit: 'm', visual: '🥾', explain: `${k * 1000} + ${m} = ${k * 1000 + m} m.` }; }, 4),
  story('zwembad', (r) => { const n = int(r, 2, 16); return { text: `Een zwembad is 25 m lang. Je zwemt ${n} lengtes. Hoeveel meter zwem je?`, v: 25 * n, expr: `25*${n}`, unit: 'm', visual: '🏊', explain: `${n} × 25 = ${25 * n} m.` }; }),
  story('groeien', (r) => { const a = int(r, 120, 135), g = int(r, 3, 8); const w = name(r); return { text: `${w} was vorig jaar ${a} cm groot en is ${g} cm gegroeid. Hoe groot is ${w} nu?`, v: a + g, expr: `${a}+${g}`, unit: 'cm', visual: '📏', explain: `${a} + ${g} = ${a + g} cm.` }; }),
  story('boom', (r) => { const m = int(r, 2, 6), c = 10 * int(r, 1, 9); return { text: `Een boompje is ${m} m ${c} cm hoog. Hoeveel cm is dat?`, v: m * 100 + c, expr: `${m}*100+${c}`, unit: 'cm', visual: '🌳', explain: `${m * 100} + ${c} = ${m * 100 + c} cm.` }; }),
  story('fietspad', (r) => { const k = int(r, 2, 9); return { text: `Het fietspad naar school is ${k} km lang. Hoeveel meter is dat?`, v: k * 1000, expr: `${k}*1000`, unit: 'm', visual: '🚲', explain: `${k} × 1000 = ${k * 1000} m.` }; }, 4),
  story('touw', (r) => { const m = int(r, 2, 9), n = pick(r, [2, 4, 5]); return { text: `Een touw van ${m} m wordt in ${n} gelijke stukken geknipt. Hoeveel cm is elk stuk?`, v: (m * 100) / n, expr: `${m}*100/${n}`, unit: 'cm', visual: '🪢', explain: `${m * 100} : ${n} = ${(m * 100) / n} cm.` }; }),
  story('trap', (r) => { const n = int(r, 8, 16), h = pick(r, [15, 16, 17, 18, 20]); return { text: `Een trap heeft ${n} treden van ${h} cm hoog. Hoeveel cm klim je?`, v: n * h, expr: `${n}*${h}`, unit: 'cm', visual: '🪜', explain: `${n} × ${h} = ${n * h} cm.` }; }),
  story('sjaal', (r) => { const a = 10 * int(r, 3, 9), b = 10 * int(r, 1, 9); return { text: `Oma breit al ${a} cm sjaal. Ze breit er nog ${b} cm bij. Hoe lang is de sjaal?`, v: a + b, expr: `${a}+${b}`, unit: 'cm', visual: '🧣', explain: `${a} + ${b} = ${a + b} cm.` }; }),
  story('slinger', (r) => { const n = int(r, 3, 9), d = 10 * int(r, 1, 5); return { text: `Aan een slinger hangen ${n} vlaggetjes, telkens ${d} cm uit elkaar. Hoeveel cm van het eerste tot het laatste vlaggetje?`, v: (n - 1) * d, expr: `(${n}-1)*${d}`, unit: 'cm', visual: '🎏', explain: `Er zijn ${n - 1} tussenstukjes: ${n - 1} × ${d} = ${(n - 1) * d} cm.` }; }),
  story('mm-lat', (r) => { const c = int(r, 2, 15), mm = int(r, 1, 9); return { text: `Een rups is ${c} cm ${mm} mm lang. Hoeveel mm is dat?`, v: c * 10 + mm, expr: `${c}*10+${mm}`, unit: 'mm', visual: '🐛', explain: `${c * 10} + ${mm} = ${c * 10 + mm} mm.` }; })
];
const LENGTE_EXTRA: Template[] = [
  T('meetlat', (r) => { const n = int(r, 2, 11); return { q: inp('Hoeveel cm is de blauwe lijn? Kijk naar de meetlat.', n, { hint: 'Begin te meten bij 0.', explain: `De lijn gaat van 0 tot ${n}: ${n} cm.`, visual: `ruler:${n}` }), check: check(String(n)) }; })
];

export const LENGTE: Topic = {
  id: 'rek-lengte', subject: 'rekenen', title: 'Lengtematen', goal: 'bank-rek-lengte', grades: [2, 4], periods: [1, 3],
  intro: 'Lengte meet je in km, m, dm, cm en mm. 1 m = 100 cm, 1 cm = 10 mm, 1 km = 1000 m.',
  levels: { 1: 'm en cm', 2: '+ dm', 3: '+ mm', 4: '+ km', 5: 'alles door elkaar' },
  maxNumber: 10000, maxNumberByLevel: { 1: 1000, 2: 1000, 3: 1000 }, needsReview: false,
  templates: [...generic(LENGTE_S), ...LENGTE_EXTRA, ...LENGTE_STORIES]
};

// ───── Gewicht ─────
const GEWICHT_S: System = {
  id: 'gewicht',
  units: [{ u: 'kg', f: 1000 }, { u: 'g', f: 1 }],
  pairs: { 1: [['kg', 'g']], 2: [['kg', 'g']], 3: [['kg', 'g']], 4: [['kg', 'g']], 5: [['kg', 'g']] },
  verb: 'weegt',
  cap: { 1: 1000, 2: 1000, 3: 1000 },
  objects: [
    { obj: 'Een appel', v: 150, u: 'g' }, { obj: 'Een fiets', v: 15, u: 'kg' }, { obj: 'Een zak aardappelen', v: 5, u: 'kg' }, { obj: 'Een potlood', v: 5, u: 'g' },
    { obj: 'Een kind van 8 jaar', v: 25, u: 'kg' }, { obj: 'Een brood', v: 800, u: 'g' }, { obj: 'Een pakje boter', v: 250, u: 'g' }, { obj: 'Een grote hond', v: 30, u: 'kg' },
    { obj: 'Een blad papier', v: 5, u: 'g' }, { obj: 'Een banaan', v: 120, u: 'g' }, { obj: 'Een volle schooltas', v: 4, u: 'kg' }, { obj: 'Een muis', v: 20, u: 'g' }
  ]
};
const GEWICHT_STORIES: Template[] = [
  story('boodschappen', (r, L) => { if (L <= 3) { const a = 100 * int(r, 2, 6), b = 50 * int(r, 1, 8); return { text: `In de tas zit ${a} g kaas en ${b} g ham. Hoeveel gram is dat samen?`, v: a + b, expr: `${a}+${b}`, unit: 'g', visual: '🛍️', explain: `${a} + ${b} = ${a + b} g.` }; } const a = int(r, 1, 4), b = 100 * int(r, 1, 9); return { text: `In de tas zit ${a} kg aardappelen en ${b} g kaas. Hoeveel gram is dat samen?`, v: a * 1000 + b, expr: `${a}*1000+${b}`, unit: 'g', visual: '🛍️', explain: `${a * 1000} + ${b} = ${a * 1000 + b} g.` }; }),
  story('koffer', (r) => { const k = int(r, 12, 19); return { text: `Een koffer mag 20 kg wegen. De koffer weegt nu ${k} kg. Hoeveel kg mag er nog bij?`, v: 20 - k, expr: `20-${k}`, unit: 'kg', visual: '🧳', explain: `20 − ${k} = ${20 - k} kg.` }; }),
  story('puppy', (r, L) => { if (L <= 3) { const a = 100 * int(r, 1, 3), g = 100 * int(r, 2, 4); return { text: `Een jong katje weegt ${a} g. Na een maand is het ${g} g zwaarder. Hoeveel gram weegt het nu?`, v: a + g, expr: `${a}+${g}`, unit: 'g', visual: '🐱', explain: `${a} + ${g} = ${a + g} g.` }; } const a = int(r, 2, 6), g = 100 * int(r, 2, 9); return { text: `Een puppy weegt ${a} kg. Na een maand is hij ${g} g zwaarder. Hoeveel gram weegt hij nu?`, v: a * 1000 + g, expr: `${a}*1000+${g}`, unit: 'g', visual: '🐶', explain: `${a * 1000} + ${g} = ${a * 1000 + g} g.` }; }),
  story('bakken', (r) => { const a = 50 * int(r, 4, 10), b = 50 * int(r, 2, 6); return { text: `Voor een cake gebruik je ${a} g bloem en ${b} g suiker. Hoeveel gram is dat samen?`, v: a + b, expr: `${a}+${b}`, unit: 'g', visual: '🧁', explain: `${a} + ${b} = ${a + b} g.` }; }),
  story('pakjes', (r, L) => { const n = int(r, 2, 6), g = 50 * int(r, 2, L <= 3 ? Math.floor(20 / n) : 10); return { text: `De postbode heeft ${n} pakjes van ${g} g. Hoeveel gram samen?`, v: n * g, expr: `${n}*${g}`, unit: 'g', visual: '📦', explain: `${n} × ${g} = ${n * g} g.` }; }),
  story('snoep-verdelen', (r) => { const n = pick(r, [2, 4, 5]), g = n * 10 * int(r, 2, 10); return { text: `${g} g snoep wordt eerlijk verdeeld over ${n} zakjes. Hoeveel gram in elk zakje?`, v: g / n, expr: `${g}/${n}`, unit: 'g', visual: '🍬', explain: `${g} : ${n} = ${g / n} g.` }; }),
  story('weegschaal', (r) => { const a = 100 * int(r, 3, 9), b = 100 * int(r, 1, a / 100 - 1); return { text: `Links op de weegschaal ligt ${a} g, rechts ${b} g. Hoeveel gram moet er rechts bij voor evenwicht?`, v: a - b, expr: `${a}-${b}`, unit: 'g', visual: '⚖️', explain: `${a} − ${b} = ${a - b} g.` }; }),
  story('appels-kg', (r) => { const n = int(r, 4, 8); return { text: `Een appel weegt ongeveer 125 g. Hoeveel gram wegen ${n} appels?`, v: 125 * n, expr: `125*${n}`, unit: 'g', visual: '🍎', explain: `${n} × 125 = ${125 * n} g.` }; }),
  story('kaas', (r) => { const a = 50 * int(r, 6, 19), b = 50 * int(r, 1, 5); return { text: `Een stuk kaas weegt ${a} g. Je snijdt er ${b} g af. Hoeveel gram blijft er?`, v: a - b, expr: `${a}-${b}`, unit: 'g', visual: '🧀', explain: `${a} − ${b} = ${a - b} g.` }; }),
  story('rugzak', (r, L) => { const a = L <= 3 ? 1 : int(r, 2, 4), b = L <= 3 ? 0 : 100 * int(r, 1, 9), c = 100 * int(r, 1, 9); return { text: `Je rugzak weegt ${mix(a, 'kg', b, 'g')}. Je neemt er een boek van ${c} g uit. Hoeveel gram weegt de rugzak nu?`, v: a * 1000 + b - c, expr: `${a}*1000+${b}-${c}`, unit: 'g', visual: '🎒', explain: `${a * 1000 + b} − ${c} = ${a * 1000 + b - c} g.` }; }),
  story('bloem-zakken', (r, L) => { if (L <= 3) { const w = pick(r, [100, 200, 250]); const n = int(r, 2, 1000 / w - (w === 100 ? 1 : 0)); return { text: `Een zakje bloem weegt ${w} g. Hoeveel gram wegen ${n} zakjes?`, v: w * n, expr: `${w}*${n}`, unit: 'g', visual: '🌾', explain: `${n} × ${w} = ${w * n} g.` }; } const n = int(r, 2, 9); return { text: `Een zak bloem weegt 1 kg. Hoeveel gram wegen ${n} zakken?`, v: 1000 * n, expr: `1000*${n}`, unit: 'g', visual: '🌾', explain: `${n} × 1000 = ${1000 * n} g.` }; }),
  story('halve-kilo', (r) => { const n = int(r, 2, 8); return { text: `Hoeveel pakjes van een halve kilogram wegen samen ${n} kg?`, v: 2 * n, expr: `2*${n}`, unit: '', visual: '📦', explain: `In 1 kg zitten 2 halve kg: ${n} × 2 = ${2 * n}.` }; }),
  story('kip', (r) => { const a = int(r, 1, 3), b = 100 * int(r, 1, 9); return { text: `De kip weegt ${a} kg ${b} g. Hoeveel gram is dat?`, v: a * 1000 + b, expr: `${a}*1000+${b}`, unit: 'g', visual: '🐔', explain: `${a * 1000} + ${b} = ${a * 1000 + b} g.` }; }, 4),
  story('kilo-optellen', (r) => { const a = int(r, 2, 30), b = int(r, 2, 30); return { text: `Mama weegt een zak appels van ${a} kg en een zak peren van ${b} kg. Hoeveel kg samen?`, v: a + b, expr: `${a}+${b}`, unit: 'kg', visual: '🍐', explain: `${a} + ${b} = ${a + b} kg.` }; })
];
export const GEWICHT: Topic = {
  id: 'rek-gewicht', subject: 'rekenen', title: 'Gewichtsmaten', goal: 'bank-rek-gewicht', grades: [2, 4], periods: [2, 3],
  intro: 'Gewicht meet je in kilogram (kg) en gram (g). 1 kg = 1000 g. Een halve kg = 500 g.',
  levels: { 1: 'kg en g, tot 1000 g', 2: 'kg ↔ g, halve kg', 3: 'rekenen met g tot 1000', 4: 'kg en g samen, ook boven 1000 g', 5: 'verhalen in meerdere stappen' },
  maxNumber: 10000, maxNumberByLevel: { 1: 1000, 2: 1000, 3: 1000 }, needsReview: false,
  templates: [...generic(GEWICHT_S), ...GEWICHT_STORIES]
};

// ───── Inhoud ─────
const INHOUD_S: System = {
  id: 'inhoud',
  units: [{ u: 'l', f: 1000 }, { u: 'dl', f: 100 }, { u: 'cl', f: 10 }, { u: 'ml', f: 1 }],
  pairs: { 1: [['l', 'dl']], 2: [['l', 'dl']], 3: [['l', 'dl'], ['dl', 'cl']], 4: [['l', 'cl'], ['l', 'dl'], ['dl', 'cl']], 5: [['l', 'cl'], ['l', 'dl'], ['dl', 'cl'], ['l', 'ml']] },
  verb: 'bevat',
  objects: [
    { obj: 'Een emmer', v: 10, u: 'l' }, { obj: 'Een glas', v: 2, u: 'dl' }, { obj: 'Een badkuip', v: 150, u: 'l' }, { obj: 'Een theelepel', v: 5, u: 'ml' },
    { obj: 'Een grote fles water', v: 1, u: 'l' }, { obj: 'Een blikje frisdrank', v: 33, u: 'cl' }, { obj: 'Een gieter', v: 5, u: 'l' }, { obj: 'Een aquarium', v: 60, u: 'l' },
    { obj: 'Een klein flesje', v: 25, u: 'cl' }, { obj: 'Een brik melk', v: 1, u: 'l' }, { obj: 'Een tas thee', v: 2, u: 'dl' }, { obj: 'Een soeplepel', v: 15, u: 'ml' }
  ]
};
const INHOUD_STORIES: Template[] = [
  story('limonade', (r) => { const l = int(r, 1, 3), g = pick(r, [1, 2]); return { text: `Uit een fles van ${l} l schenk je glazen van ${g} dl. Hoeveel glazen kan je vullen?`, v: (l * 10) / g, expr: `${l}*10/${g}`, unit: '', visual: '🥤', explain: `${l} l = ${l * 10} dl. ${l * 10} : ${g} = ${(l * 10) / g} glazen.` }; }),
  story('gieter', (r) => { const n = int(r, 2, 8), l = int(r, 3, 8); return { text: `Een gieter bevat ${l} l. Je vult hem ${n} keer. Hoeveel liter water gebruik je?`, v: n * l, expr: `${n}*${l}`, unit: 'l', visual: '🪴', explain: `${n} × ${l} = ${n * l} l.` }; }),
  story('bad', (r) => { const a = 10 * int(r, 8, 14), b = 10 * int(r, 1, 5); return { text: `In het bad zit ${a} l water. Er loopt ${b} l weg. Hoeveel liter blijft er?`, v: a - b, expr: `${a}-${b}`, unit: 'l', visual: '🛁', explain: `${a} − ${b} = ${a - b} l.` }; }),
  story('soep', (r) => { const l = int(r, 2, 5); return { text: `Oma maakt ${l} l soep en schept kommen van 2 dl. Hoeveel kommen worden het?`, v: l * 5, expr: `${l}*10/2`, unit: '', visual: '🍲', explain: `${l} l = ${l * 10} dl. ${l * 10} : 2 = ${l * 5}.` }; }),
  story('melk', (r) => { const n = int(r, 2, 7), d = pick(r, [2, 3, 5]); return { text: `${name(r)} drinkt elke dag ${d} dl melk. Hoeveel dl is dat in ${n} dagen?`, v: n * d, expr: `${n}*${d}`, unit: 'dl', visual: '🥛', explain: `${n} × ${d} = ${n * d} dl.` }; }),
  story('aquarium', (r) => { const a = 10 * int(r, 4, 9), e = pick(r, [5, 10]); return { text: `Een aquarium van ${a} l vul je met emmers van ${e} l. Hoeveel emmers heb je nodig?`, v: a / e, expr: `${a}/${e}`, unit: '', visual: '🐠', explain: `${a} : ${e} = ${a / e}.` }; }),
  story('regenton', (r) => { const a = 10 * int(r, 5, 20), b = 10 * int(r, 1, 4); return { text: `In de regenton zit ${a} l. Na een bui komt er ${b} l bij. Hoeveel liter nu?`, v: a + b, expr: `${a}+${b}`, unit: 'l', visual: '🌧️', explain: `${a} + ${b} = ${a + b} l.` }; }),
  story('flesjes', (r) => { const l = int(r, 1, 5); return { text: `Hoeveel flesjes van 25 cl heb je nodig voor ${l} l?`, v: l * 4, expr: `${l}*100/25`, unit: '', visual: '🍼', explain: `${l} l = ${l * 100} cl. ${l * 100} : 25 = ${l * 4}.` }; }),
  story('siroop', (r) => { const s = pick(r, [1, 2]), w = int(r, 3, 9); return { text: `Je mengt ${s} dl siroop met ${w} dl water. Hoeveel dl drank heb je?`, v: s + w, expr: `${s}+${w}`, unit: 'dl', visual: '🧃', explain: `${s} + ${w} = ${s + w} dl.` }; }),
  story('thermos', (r) => { const n = int(r, 2, 5); return { text: `In een thermos zit 1 l thee. Je schenkt ${n} tassen van 2 dl uit. Hoeveel dl blijft er?`, v: 10 - 2 * n, expr: `10-2*${n}`, unit: 'dl', visual: '🫖', explain: `1 l = 10 dl. 10 − ${2 * n} = ${10 - 2 * n} dl.` }; }),
  story('drinkbus', (r) => { const a = int(r, 3, 7), b = int(r, 1, a - 1); return { text: `Je drinkbus bevat ${a} dl. Je drinkt ${b} dl. Hoeveel dl zit er nog in?`, v: a - b, expr: `${a}-${b}`, unit: 'dl', visual: '🧴', explain: `${a} − ${b} = ${a - b} dl.` }; }),
  story('vijver', (r) => { const a = 100 * int(r, 2, 9); return { text: `Een kleine vijver bevat ${a} l. De helft verdampt in de zomer. Hoeveel liter blijft er?`, v: a / 2, expr: `${a}/2`, unit: 'l', visual: '🐸', explain: `${a} : 2 = ${a / 2} l.` }; }),
  story('liter-cl', (r) => { const l = int(r, 1, 4), c = 10 * int(r, 1, 9); return { text: `Er zit ${l} l ${c} cl sap in de kan. Hoeveel cl is dat?`, v: l * 100 + c, expr: `${l}*100+${c}`, unit: 'cl', visual: '🍊', explain: `${l * 100} + ${c} = ${l * 100 + c} cl.` }; })
];
export const INHOUD: Topic = {
  id: 'rek-inhoud', subject: 'rekenen', title: 'Inhoudsmaten', goal: 'bank-rek-inhoud', grades: [2, 4], periods: [2, 3],
  intro: 'Inhoud meet je in liter (l), deciliter (dl) en centiliter (cl). 1 l = 10 dl = 100 cl.',
  levels: { 1: 'l en dl', 2: 'l ↔ dl', 3: '+ cl', 4: 'l, dl en cl', 5: '+ ml' },
  maxNumber: 10000, needsReview: false,
  templates: [...generic(INHOUD_S), ...INHOUD_STORIES]
};

export const MEASURE_OBJECTS = { lengte: LENGTE_S.objects, gewicht: GEWICHT_S.objects, inhoud: INHOUD_S.objects };
