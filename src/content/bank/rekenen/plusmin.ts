// Optellen en aftrekken tot 1000: hoofdrekenen en cijferen.
import { check, inp, int, mc, name, numDis, ord, T, yesNo, fixed, signOf, type Rand } from '../util';
import type { Level, Template, Topic } from '../types';

export interface Pair { a: number; b: number }

const units = (n: number) => n % 10;
const tens = (n: number) => Math.floor(n / 10) % 10;

/** Optelpaar per niveau. L1 zonder brug tot 100, L2 met brug tot 100, L3 H/T zonder brug, L4 HTE+TE met brug, L5 HTE+HTE. */
export function addPair(r: Rand, L: Level): Pair {
  for (let i = 0; i < 200; i++) {
    let a = 0, b = 0;
    if (L === 1) { a = int(r, 11, 88); b = int(r, 1, 9); if (units(a) + b >= 10) continue; }
    else if (L === 2) { a = int(r, 12, 89); b = r() < 0.5 ? int(r, 3, 9) : int(r, 11, 49); if (units(a) + units(b) < 10 || a + b > 100) continue; }
    else if (L === 3) { a = 10 * int(r, 10, 89); b = 10 * int(r, 1, 9); if (tens(a) + tens(b) >= 10 && r() < 0.6) continue; }
    else if (L === 4) { a = int(r, 101, 899); b = int(r, 12, 98); if (units(a) + units(b) < 10) continue; }
    else { a = int(r, 101, 799); b = int(r, 101, 899); }
    if (a + b <= 1000 && b > 0) return { a, b };
  }
  return { a: 40, b: 5 };
}

/** Aftrekpaar per niveau, zelfde opbouw (L2/L4: met brug = lenen). */
export function subPair(r: Rand, L: Level): Pair {
  for (let i = 0; i < 200; i++) {
    let a = 0, b = 0;
    if (L === 1) { a = int(r, 11, 99); b = int(r, 1, 9); if (units(a) < b) continue; }
    else if (L === 2) { a = int(r, 21, 99); b = r() < 0.5 ? int(r, 3, 9) : int(r, 11, 59); if (units(a) >= units(b)) continue; }
    else if (L === 3) { a = 10 * int(r, 11, 99); b = 10 * int(r, 1, 9); }
    else if (L === 4) { a = int(r, 120, 999); b = int(r, 12, 98); if (units(a) >= units(b)) continue; }
    else { a = int(r, 300, 1000); b = int(r, 101, 899); }
    if (a - b >= 0 && b > 0 && a <= 1000) return { a, b };
  }
  return { a: 45, b: 3 };
}

const H_ADD = 'Tel eerst de tientallen erbij, dan de eenheden.';
const H_SUB = 'Trek eerst de tientallen af, dan de eenheden.';
const typAdd = (s: number) => [s - 10, s + 10, s + 1, s - 1, s + 100];
const typSub = (d: number) => [d + 10, d - 10, d + 1, d - 1, d + 100];

type Story = (a: number, b: number, who: string) => string;

function story(id: string, op: '+' | '-', text: Story, visual?: string): Template {
  return T(`verhaal-${id}`, (r, L) => {
    // Geen 1 als tweede getal: "1 jongens", "er stappen er 1 af" klinkt fout.
    let { a, b } = op === '+' ? addPair(r, L) : subPair(r, L);
    for (let i = 0; i < 20 && b === 1; i++) ({ a, b } = op === '+' ? addPair(r, L) : subPair(r, L));
    if (b === 1) { b = 2; if (op === '-' && a < 2) a = 2; }
    const v = op === '+' ? a + b : a - b;
    const who = name(r);
    return {
      q: inp(text(a, b, who), v, { hint: op === '+' ? 'Komt er iets bij? Dan tel je op.' : 'Gaat er iets af of zoek je het verschil? Dan trek je af.', explain: `${a} ${op === '+' ? '+' : '−'} ${b} = ${v}.`, ...(visual ? { visual } : {}) }),
      check: check(`${a}${op}${b}`)
    };
  });
}

const STORIES: Template[] = [
  story('stickers', '+', (a, b, w) => `${w} heeft ${a} stickers. Oma geeft er nog ${b}. Hoeveel stickers heeft ${w} nu?`, '⭐'),
  story('bladzijden', '-', (a, b, w) => `Een boek heeft ${a} bladzijden. ${w} las er al ${b}. Hoeveel bladzijden moet ${w} nog lezen?`, '📖'),
  story('fietsen', '+', (a, b, w) => `Langs de fietsroute van ${w} staan ${a} bomen links en ${b} bomen rechts. Hoeveel bomen zijn dat samen?`, '🚲'),
  story('knikkers', '-', (a, b, w) => `${w} heeft ${a} knikkers en verliest er ${b}. Hoeveel knikkers blijven er over?`, '🔵'),
  story('schoolfeest', '+', (a, b) => `Op het schoolfeest zijn ${a} kaartjes verkocht op zaterdag en ${b} op zondag. Hoeveel kaartjes zijn er verkocht?`, '🎟️'),
  story('kastanjes', '+', (a, b, w) => `${w} raapt ${a} kastanjes in het park. Een vriendje raapt er ${b}. Hoeveel kastanjes zijn het samen?`, '🌰'),
  story('trein', '-', (a, b) => `Op de trein zitten ${a} reizigers. In Gent stappen er ${b} af. Hoeveel reizigers zitten er nog op de trein?`, '🚆'),
  story('punten', '+', (a, b, w) => `${w} heeft ${a} punten in een spel en wint er nog ${b} bij. Hoeveel punten heeft ${w} nu?`, '🎲'),
  story('leerlingen', '+', (a, b) => `In een school zitten ${a} meisjes en ${b} jongens. Hoeveel leerlingen zijn er?`, '🏫'),
  story('bib', '-', (a, b) => `De bib heeft ${a} kinderboeken. Er worden er ${b} uitgeleend. Hoeveel staan er nog in de rekken?`, '📚'),
  story('stappen', '+', (a, b, w) => `${w} zet ${a} stappen naar school en ${b} stappen naar de bakker. Hoeveel stappen zijn dat samen?`, '👟'),
  story('kralen', '-', (a, b, w) => `${w} heeft ${a} kralen. ${w} gebruikt er ${b} voor een armband. Hoeveel kralen zijn er nog?`, '📿'),
  story('match', '+', (a, b) => `Bij een voetbalmatch zitten ${a} supporters links en ${b} supporters rechts. Hoeveel supporters zijn er?`, '⚽'),
  story('lego', '-', (a, b, w) => `In de doos van ${w} zitten ${a} blokjes. ${w} bouwt een toren met ${b} blokjes. Hoeveel blokjes liggen nog in de doos?`, '🧱'),
  story('schelpen', '+', (a, b, w) => `Aan zee zoekt ${w} ${a} schelpen op maandag en ${b} op dinsdag. Hoeveel schelpen zijn dat?`, '🐚'),
  story('ballonnen', '-', (a, b) => `Op een feest hangen ${a} ballonnen. Er knallen er ${b}. Hoeveel ballonnen hangen er nog?`, '🎈'),
  story('verschil-hoogte', '-', (a, b) => `Een toren is ${a} cm hoog, een andere toren ${b} cm. Hoeveel cm is de eerste toren hoger?`, '🗼'),
  story('spaarpot', '+', (a, b, w) => `${w} heeft ${a} euro in de spaarpot en krijgt ${b} euro voor de verjaardag. Hoeveel euro is dat?`, '🐷')
];

function opPair(r: Rand, L: Level): { a: number; b: number; op: '+' | '-'; v: number } {
  const op = r() < 0.5 ? '+' : '-';
  const { a, b } = op === '+' ? addPair(r, L) : subPair(r, L);
  return { a, b, op, v: op === '+' ? a + b : a - b };
}
const sym = (op: '+' | '-') => (op === '+' ? '+' : '−');

const FORMATS: Template[] = [
  T('kaal-plus', (r, L) => { const { a, b } = addPair(r, L); return { q: inp(`${a} + ${b} = ?`, a + b, { hint: H_ADD, explain: `${a} + ${b} = ${a + b}.` }), check: check(`${a}+${b}`) }; }),
  T('kaal-min', (r, L) => { const { a, b } = subPair(r, L); return { q: inp(`${a} − ${b} = ?`, a - b, { hint: H_SUB, explain: `${a} − ${b} = ${a - b}.` }), check: check(`${a}-${b}`) }; }),
  T('keuze-plus', (r, L) => { const { a, b } = addPair(r, L); const s = a + b; return { q: mc(r, `Hoeveel is ${a} + ${b}?`, s, numDis(r, s, typAdd(s)), { hint: H_ADD, explain: `${a} + ${b} = ${s}.` }), check: check(`${a}+${b}`) }; }),
  T('keuze-min', (r, L) => { const { a, b } = subPair(r, L); const d = a - b; return { q: mc(r, `Hoeveel is ${a} − ${b}?`, d, numDis(r, d, typSub(d)), { hint: H_SUB, explain: `${a} − ${b} = ${d}.` }), check: check(`${a}-${b}`) }; }),
  T('ontbrekend-plus', (r, L) => { const { a, b } = addPair(r, L); return { q: inp(`${a} + ? = ${a + b}`, b, { hint: `Hoeveel moet er bij ${a} om ${a + b} te krijgen?`, explain: `${a + b} − ${a} = ${b}, dus ${a} + ${b} = ${a + b}.` }), check: check(`${a + b}-${a}`) }; }),
  T('ontbrekend-min', (r, L) => { const { a, b } = subPair(r, L); return { q: inp(`${a} − ? = ${a - b}`, b, { hint: `Hoeveel neem je weg van ${a} om ${a - b} te krijgen?`, explain: `${a} − ${a - b} = ${b}.` }), check: check(`${a}-${a - b}`) }; }),
  T('ontbrekend-eerste', (r, L) => { const { a, b } = addPair(r, L); return { q: inp(`? + ${b} = ${a + b}`, a, { hint: 'Reken terug met een minsom.', explain: `${a + b} − ${b} = ${a}.` }), check: check(`${a + b}-${b}`) }; }),
  T('klopt-het', (r, L) => { const { a, b, op, v } = opPair(r, L); const shown = r() < 0.5 ? v : v + (r() < 0.5 ? 10 : -10); const ok = shown === v; return { q: yesNo(`Klopt dit? ${a} ${sym(op)} ${b} = ${shown}`, ok, { hint: 'Reken het zelf uit en vergelijk.', explain: `${a} ${sym(op)} ${b} = ${v}.` }), check: check(`(${a}${op}${b})==${shown}`, 'bool') }; }),
  T('vergelijk', (r, L) => { const p = addPair(r, L); const q2 = subPair(r, L); const x = p.a + p.b; const y = q2.a - q2.b; return { q: fixed(`Welk teken past? ${p.a} + ${p.b} … ${q2.a} − ${q2.b}`, signOf(x - y), ['<', '=', '>'], { hint: 'Reken beide kanten uit.', explain: `${x} ${signOf(x - y)} ${y}.` }), check: check(`(${p.a}+${p.b})-(${q2.a}-${q2.b})`, 'cmp') }; }),
  T('omgekeerd', (r, L) => { const { a, b } = addPair(r, L); const s = a + b; return { q: inp(`Je weet: ${a} + ${b} = ${s}. Hoeveel is ${s} − ${b}?`, a, { hint: 'Plus en min horen bij elkaar.', explain: `${s} − ${b} = ${a}: dat is de omgekeerde som.` }), check: check(`${s}-${b}`) }; }),
  T('sprong-vooruit', (r, L) => { const { a, b } = addPair(r, L); return { q: inp(`Je start op ${a} op de getallenlijn en springt ${b} vooruit. Waar kom je?`, a + b, { hint: 'Vooruit springen is optellen.', explain: `${a} + ${b} = ${a + b}.`, visual: '➡️' }), check: check(`${a}+${b}`) }; }),
  T('sprong-terug', (r, L) => { const { a, b } = subPair(r, L); return { q: inp(`Je start op ${a} en springt ${b} terug. Waar kom je?`, a - b, { hint: 'Terug springen is aftrekken.', explain: `${a} − ${b} = ${a - b}.`, visual: '⬅️' }), check: check(`${a}-${b}`) }; }),
  T('tussenstap', (r, L) => { const { a, b } = addPair(r, L); const t = b - (b % 10); const tt = t === 0 ? b : t; return { q: inp(`Reken ${a} + ${b} in stapjes. Eerst: ${a} + ${tt} = ?`, a + tt, { hint: 'Tel eerst de tientallen erbij.', explain: `${a} + ${tt} = ${a + tt}. Daarna nog + ${b - tt}.` }), check: check(`${a}+${tt}`) }; }),
  T('verschil', (r, L) => { const { a, b } = subPair(r, L); return { q: inp(`Wat is het verschil tussen ${a} en ${b}?`, a - b, { hint: 'Verschil zoeken = het kleinste getal van het grootste aftrekken.', explain: `${a} − ${b} = ${a - b}.` }), check: check(`${a}-${b}`) }; }),
  T('meer-dan', (r, L) => { const { a, b } = addPair(r, L); return { q: mc(r, `Welk getal is ${b} meer dan ${a}?`, a + b, numDis(r, a + b, [a - b, ...typAdd(a + b)]), { hint: 'Meer dan = erbij tellen.', explain: `${a} + ${b} = ${a + b}.` }), check: check(`${a}+${b}`) }; }),
  T('minder-dan', (r, L) => { const { a, b } = subPair(r, L); return { q: mc(r, `Welk getal is ${b} minder dan ${a}?`, a - b, numDis(r, a - b, [a + b, ...typSub(a - b)]), { hint: 'Minder dan = aftrekken.', explain: `${a} − ${b} = ${a - b}.` }), check: check(`${a}-${b}`) }; }),
  T('drie-getallen', (r, L) => { const m = L <= 2 ? 30 : 300; const a = int(r, 1, m), b = int(r, 1, m), c = int(r, 1, m); return { q: inp(`${a} + ${b} + ${c} = ?`, a + b + c, { hint: 'Zoek eerst twee getallen die makkelijk samen gaan.', explain: `${a} + ${b} + ${c} = ${a + b + c}.` }), check: check(`${a}+${b}+${c}`) }; }),
  T('rij', (r, L) => { const step = L <= 2 ? int(r, 2, 9) : 10 * int(r, 2, 9) + (L >= 4 ? int(r, 1, 9) : 0); const s = int(r, 1, L <= 2 ? 40 : 300); const xs = [s, s + step, s + 2 * step]; return { q: inp(`Vul de rij aan: ${xs.join(', ')}, …`, s + 3 * step, { hint: 'Hoeveel komt er telkens bij?', explain: `Telkens + ${step}: ${s + 2 * step} + ${step} = ${s + 3 * step}.` }), check: check(`${s}+3*${step}`) }; }),
  T('ordenen-uitkomsten', (r, L) => { const ps = [addPair(r, L), addPair(r, L), addPair(r, L)]; const vals = ps.map((p) => p.a + p.b); if (new Set(vals).size < 3) { ps[2] = { a: ps[2].a, b: ps[2].b + 1 }; vals[2]++; } if (new Set(vals).size < 3) { ps[1] = { a: ps[1].a + 2, b: ps[1].b }; vals[1] += 2; } const lbl = ps.map((p) => `${p.a} + ${p.b}`); const sorted = lbl.map((l, i) => ({ l, v: vals[i] })).sort((x, y) => x.v - y.v).map((x) => x.l); return { q: ord(r, 'Leg de sommen van kleinste naar grootste uitkomst.', sorted, { hint: 'Reken elke som eerst uit.', explain: `De uitkomsten: ${vals.slice().sort((x, y) => x - y).join(' < ')}.` }), check: { fmt: 'order', unit: 'asc' } }; })
];

export const PLUSMIN: Topic = {
  id: 'rek-plusmin',
  subject: 'rekenen',
  title: 'Optellen en aftrekken tot 1000',
  goal: 'bank-rek-plusmin',
  grades: [2, 4],
  periods: [1, 3],
  intro: 'Optellen en aftrekken in je hoofd. Werk met stapjes: eerst de honderdtallen, dan de tientallen, dan de eenheden.',
  levels: { 1: 'tot 100 zonder brug', 2: 'tot 100 met brug', 3: 'H en T tot 1000', 4: 'HTE ± TE met brug', 5: 'HTE ± HTE tot 1000' },
  maxNumber: 1000,
  needsReview: false,
  templates: [...FORMATS, ...STORIES]
};

// ───────────────────────── Cijferen ─────────────────────────

/** Cijferpaar: L1-2 zonder overdracht, L3 één overdracht, L4-5 meer overdrachten. */
function cijferPair(r: Rand, L: Level, op: '+' | '-'): Pair {
  for (let i = 0; i < 300; i++) {
    const a = L <= 1 ? int(r, 21, 98) : int(r, 120, 989);
    const b = L <= 1 ? int(r, 11, a - 1) : int(r, 101, L <= 2 ? 499 : 899);
    if (op === '+' && a + b > 1000) continue;
    if (op === '-' && b >= a) continue;
    const carries = op === '+'
      ? Number(units(a) + units(b) >= 10) + Number(tens(a) + tens(b) + Number(units(a) + units(b) >= 10) >= 10)
      : Number(units(a) < units(b)) + Number(tens(a) - Number(units(a) < units(b)) < tens(b));
    if (L <= 2 && carries !== 0) continue;
    if (L === 3 && carries !== 1) continue;
    if (L >= 4 && carries < 1) continue;
    if (L === 5 && carries < 2 && r() < 0.7) continue;
    return { a, b };
  }
  return op === '+' ? { a: 234, b: 145 } : { a: 568, b: 243 };
}

const layout = (a: number, b: number, op: '+' | '-') => {
  const w = Math.max(String(a).length, String(b).length) + 2;
  return `${String(a).padStart(w)}\n${op === '+' ? '+' : '−'}${String(b).padStart(w - 1)}\n${'─'.repeat(w)}`;
};
const H_CIJ = 'Begin rechts bij de eenheden. Onthoud wat je overdraagt.';

function cijStory(id: string, op: '+' | '-', text: Story): Template {
  return T(`verhaal-${id}`, (r, L) => {
    const { a, b } = cijferPair(r, L, op);
    const v = op === '+' ? a + b : a - b;
    return { q: inp(`${text(a, b, name(r))} Cijfer onder elkaar.`, v, { hint: H_CIJ, explain: `${a} ${op === '+' ? '+' : '−'} ${b} = ${v}.` }), check: check(`${a}${op}${b}`) };
  });
}

const digitAt = (n: number, pos: 0 | 1 | 2) => Math.floor(n / 10 ** pos) % 10;
const POS = ['eenheden', 'tientallen', 'honderdtallen'] as const;

const CIJ_FORMATS: Template[] = [
  T('onder-elkaar-plus', (r, L) => { const { a, b } = cijferPair(r, L, '+'); return { q: inp('Cijfer: reken uit.', a + b, { hint: H_CIJ, explain: `${a} + ${b} = ${a + b}.`, visual: layout(a, b, '+') }), check: check(`${a}+${b}`) }; }),
  T('onder-elkaar-min', (r, L) => { const { a, b } = cijferPair(r, L, '-'); return { q: inp('Cijfer: reken uit.', a - b, { hint: H_CIJ, explain: `${a} − ${b} = ${a - b}.`, visual: layout(a, b, '-') }), check: check(`${a}-${b}`) }; }),
  T('keuze-plus', (r, L) => { const { a, b } = cijferPair(r, L, '+'); const s = a + b; return { q: mc(r, 'Welke uitkomst is juist?', s, numDis(r, s, [s - 10, s - 100, s + 10]), { hint: 'Vergeet je overdracht niet.', explain: `${a} + ${b} = ${s}.`, visual: layout(a, b, '+') }), check: check(`${a}+${b}`) }; }),
  T('keuze-min', (r, L) => { const { a, b } = cijferPair(r, L, '-'); const d = a - b; return { q: mc(r, 'Welke uitkomst is juist?', d, numDis(r, d, [d + 10, d + 100, d - 10]), { hint: 'Moet je ontlenen? Kijk kolom per kolom.', explain: `${a} − ${b} = ${d}.`, visual: layout(a, b, '-') }), check: check(`${a}-${b}`) }; }),
  T('cijfer-eenheden', (r, L) => { const { a, b } = cijferPair(r, L, '+'); const s = a + b; return { q: inp('Welk cijfer schrijf je bij de eenheden van de uitkomst?', digitAt(s, 0), { hint: 'Tel enkel de eenheden op. Is het 10 of meer? Schrijf het laatste cijfer.', explain: `${units(a)} + ${units(b)} = ${units(a) + units(b)}, je schrijft ${digitAt(s, 0)}.`, visual: layout(a, b, '+') }), check: check(`(${a}+${b})%10`) }; }),
  T('cijfer-tientallen', (r, L) => { const { a, b } = cijferPair(r, L, '+'); const s = a + b; return { q: inp('Welk cijfer komt bij de tientallen van de uitkomst?', digitAt(s, 1), { hint: 'Tel de tientallen op, met wat je onthield.', explain: `De uitkomst is ${s}, dus bij de tientallen staat ${digitAt(s, 1)}.`, visual: layout(a, b, '+') }), check: check(`((${a}+${b})-(${a}+${b})%10)/10%10`) }; }),
  T('overdracht', (r, L) => { const { a, b } = cijferPair(r, L, '+'); const c = Number(units(a) + units(b) >= 10); return { q: yesNo(`Moet je bij ${a} + ${b} iets onthouden als je de eenheden optelt?`, c === 1, { hint: 'Is de som van de eenheden 10 of meer?', explain: `${units(a)} + ${units(b)} = ${units(a) + units(b)}.`, visual: layout(a, b, '+') }), check: check(`(${a}%10+${b}%10)>9`, 'bool') }; }),
  T('ontlenen', (r, L) => { const { a, b } = cijferPair(r, L, '-'); return { q: yesNo(`Moet je bij ${a} − ${b} ontlenen bij de eenheden?`, units(a) < units(b), { hint: 'Is het bovenste cijfer kleiner dan het onderste?', explain: `Bovenaan ${units(a)}, onderaan ${units(b)}.`, visual: layout(a, b, '-') }), check: check(`(${a}%10)<(${b}%10)`, 'bool') }; }),
  T('fout-zoeken', (r, L) => { const op = r() < 0.5 ? '+' : '-'; const { a, b } = cijferPair(r, L, op); const v = op === '+' ? a + b : a - b; const shown = r() < 0.5 ? v : op === '+' ? v - 10 : v + 10; return { q: yesNo(`Fien cijferde ${a} ${op === '+' ? '+' : '−'} ${b} = ${shown}. Klopt dat?`, shown === v, { hint: 'Reken zelf na, kolom per kolom.', explain: `${a} ${op === '+' ? '+' : '−'} ${b} = ${v}.`, visual: layout(a, b, op) }), check: check(`(${a}${op}${b})==${shown}`, 'bool') }; }),
  T('controle', (r, L) => { const { a, b } = cijferPair(r, L, '-'); const d = a - b; return { q: inp(`Je cijferde ${a} − ${b} = ${d}. Controleer met een plussom: ${d} + ${b} = ?`, a, { hint: 'Tel de uitkomst en het getal dat je aftrok op.', explain: `${d} + ${b} = ${a}. Het klopt!` }), check: check(`${d}+${b}`) }; }),
  T('schatten', (r, L) => { const { a, b } = cijferPair(r, L, '+'); const ra = Math.round(a / 100) * 100, rb = Math.round(b / 100) * 100; const s = ra + rb; return { q: mc(r, `Schat eerst: rond af op honderdtallen. ${a} + ${b} is ongeveer …`, s, numDis(r, s, [s + 100, s - 100, s + 200]), { hint: 'Rond elk getal af op het dichtste honderdtal.', explain: `${a} ≈ ${ra} en ${b} ≈ ${rb}. Samen ongeveer ${s}.` }), check: check(`${ra}+${rb}`) }; }),
  T('ontbrekend-cijfer', (r, L) => { const { a, b } = cijferPair(r, L, '+'); const s = a + b; const pos = (r() < 0.5 ? 0 : 1) as 0 | 1; const d = digitAt(a, pos); const shown = String(a).split(''); shown[shown.length - 1 - pos] = '?'; return { q: inp(`Welk cijfer hoort op de plaats van het vraagteken? ${shown.join('')} + ${b} = ${s}`, d, { hint: `Reken ${s} − ${b}.`, explain: `${s} − ${b} = ${a}, dus het cijfer is ${d}.` }), check: check(`((${s}-${b})-(${s}-${b})%${10 ** pos})/${10 ** pos}%10`) }; }),
  T('plaatswaarde', (r, L) => { const { a, b } = cijferPair(r, L, '+'); const pos = int(r, 0, 2) as 0 | 1 | 2; const s = a + b; return { q: inp(`${a} + ${b} = ${s}. Hoeveel ${POS[pos]} heeft de uitkomst (welk cijfer)?`, digitAt(s, pos), { hint: 'E = eenheden, T = tientallen, H = honderdtallen.', explain: `In ${s} staat bij de ${POS[pos]} het cijfer ${digitAt(s, pos)}.` }), check: check(`((${s})-(${s})%${10 ** pos})/${10 ** pos}%10`) }; })
];

const CIJ_STORIES: Template[] = [
  cijStory('bestelling', '+', (a, b) => `De school bestelt ${a} schriften en ${b} mappen. Hoeveel stuks zijn dat?`),
  cijStory('zwembad', '+', (a, b) => `Op zaterdag zwemmen ${a} mensen in het zwembad, op zondag ${b}. Hoeveel zwemmers zijn er?`),
  cijStory('vakantie', '+', (a, b, w) => `De familie van ${w} rijdt ${a} km naar de Ardennen en daarna nog ${b} km verder. Hoeveel km rijden ze?`),
  cijStory('kippen', '-', (a, b) => `Een boer heeft ${a} eieren. Hij verkoopt er ${b}. Hoeveel eieren houdt hij over?`),
  cijStory('concert', '-', (a, b) => `In de zaal zijn ${a} stoelen. Er zitten al ${b} mensen. Hoeveel stoelen zijn nog vrij?`),
  cijStory('puzzel', '-', (a, b, w) => `Een puzzel heeft ${a} stukjes. ${w} legde er al ${b}. Hoeveel stukjes moeten er nog?`),
  cijStory('bomen', '+', (a, b) => `In een bos staan ${a} eiken en ${b} beuken. Hoeveel bomen zijn dat?`),
  cijStory('bakker', '-', (a, b) => `De bakker bakt ${a} broodjes. Tegen de middag zijn er ${b} verkocht. Hoeveel broodjes liggen er nog?`),
  cijStory('verzameling', '+', (a, b, w) => `${w} heeft ${a} postzegels en krijgt een album met ${b} postzegels. Hoeveel postzegels heeft ${w} nu?`),
  cijStory('pretpark', '+', (a, b) => `In de voormiddag komen ${a} bezoekers naar het pretpark, in de namiddag ${b}. Hoeveel bezoekers zijn er?`),
  cijStory('autorit', '-', (a, b) => `De autorit naar de vakantieplaats is ${a} km lang. We hebben al ${b} km gereden. Hoeveel km nog?`),
  cijStory('boekenbeurs', '-', (a, b) => `Op de boekenbeurs liggen ${a} strips. Er worden er ${b} verkocht. Hoeveel strips blijven er liggen?`),
  cijStory('stemmen', '+', (a, b) => `Bij de verkiezing van de klasmascotte krijgt de uil ${a} stemmen en de vos ${b}. Hoeveel stemmen zijn er in totaal?`),
  cijStory('waterflessen', '-', (a, b) => `Voor de sportdag zijn er ${a} flesjes water. Er worden er ${b} gedronken. Hoeveel flesjes zijn er nog?`),
  cijStory('tuin', '+', (a, b) => `Mama plant ${a} bloembollen en papa ${b}. Hoeveel bloembollen planten ze?`),
  cijStory('hoogte', '-', (a, b) => `Een vliegertje vliegt ${a} m hoog. Een ander ${b} m. Hoeveel meter hoger vliegt het eerste?`),
  cijStory('mosselen', '+', (a, b) => `Op het mosselfeest eten ze ${a} porties op vrijdag en ${b} op zaterdag. Hoeveel porties zijn dat?`),
  cijStory('carnaval', '-', (a, b) => `Op de carnavalswagen liggen ${a} zakjes snoep. Er worden er ${b} uitgedeeld. Hoeveel zakjes zijn er nog?`)
];

export const CIJFEREN: Topic = {
  id: 'rek-cijferen',
  subject: 'rekenen',
  title: 'Cijferend optellen en aftrekken',
  goal: 'bank-rek-cijferen',
  grades: [3, 4],
  periods: [2, 3],
  intro: 'Cijferen: je zet de getallen onder elkaar, E onder E, T onder T, H onder H. Je begint rechts.',
  levels: { 1: 'TE ± TE zonder overdracht', 2: 'HTE ± HTE zonder overdracht', 3: 'één overdracht/ontlening', 4: 'met overdracht', 5: 'meerdere overdrachten' },
  maxNumber: 1000,
  needsReview: false,
  templates: [...CIJ_FORMATS, ...CIJ_STORIES]
};
