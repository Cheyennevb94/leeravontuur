// Maaltafels, deeltafels en vermenigvuldigen/delen (ook met rest).
import { check, fixed, inp, int, mc, name, numDis, ord, pick, shuffle, signOf, T, yesNo, nw, type Rand } from '../util';
import type { Level, Template, Topic } from '../types';

const TABLES: Record<Level, number[]> = { 1: [2, 5, 10], 2: [2, 3, 4, 5, 10], 3: [2, 3, 4, 5, 6, 10], 4: [6, 7, 8, 9], 5: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] };

export function tafel(r: Rand, L: Level): { t: number; k: number; p: number } {
  const t = pick(r, TABLES[L]);
  const k = int(r, L <= 1 ? 1 : 0, 10) || 1;
  return { t, k, p: t * k };
}
const typMul = (t: number, k: number) => [t * (k + 1), t * (k - 1), t + k, (t + 1) * k, (t - 1) * k];
const H_MUL = 'Ken je een buursom? Bv. 5 keer is de helft van 10 keer.';

/** Vaste-tafel-verhaal: de tafel ligt vast door de context (8 poten, 7 dagen …). */
function fixedStory(id: string, t: number, text: (k: number, w: string) => string, visual: string, unit?: string): Template {
  return T(`verhaal-${id}`, (r) => {
    const k = int(r, 2, 10);
    return { q: inp(text(k, name(r)), t * k, { hint: `Hoeveel keer ${t}?`, explain: `${k} × ${t} = ${t * k}${unit ? ` ${unit}` : ''}.`, visual }), check: check(`${k}*${t}`) };
  });
}
function tableStory(id: string, text: (k: number, t: number, w: string) => string, visual: string): Template {
  return T(`verhaal-${id}`, (r, L) => {
    const t = pick(r, TABLES[L].filter((x) => x > 1));
    const k = int(r, 2, 10);
    const p = t * k;
    return { q: inp(text(k, t, name(r)), p, { hint: 'Zelfde groepjes? Dan reken je met maal.', explain: `${k} × ${t} = ${p}.`, visual }), check: check(`${k}*${t}`) };
  });
}

const MUL_FORMATS: Template[] = [
  T('kaal', (r, L) => { const { t, k, p } = tafel(r, L); return { q: inp(`${k} × ${t} = ?`, p, { hint: H_MUL, explain: `${k} × ${t} = ${p}.` }), check: check(`${k}*${t}`) }; }),
  T('kaal-omgekeerd', (r, L) => { const { t, k, p } = tafel(r, L); return { q: inp(`${t} × ${k} = ?`, p, { hint: 'Wissel om als dat makkelijker is: 3 × 8 = 8 × 3.', explain: `${t} × ${k} = ${p}.` }), check: check(`${t}*${k}`) }; }),
  T('keuze', (r, L) => { const { t, k, p } = tafel(r, L); return { q: mc(r, `Hoeveel is ${k} × ${t}?`, p, numDis(r, p, typMul(t, k)), { hint: H_MUL, explain: `${k} × ${t} = ${p}.` }), check: check(`${k}*${t}`) }; }),
  T('ontbrekend', (r, L) => { const { t, k, p } = tafel(r, L); return { q: inp(`? × ${t} = ${p}`, k, { hint: `Hoeveel keer ${t} is ${p}?`, explain: `${k} × ${t} = ${p}.` }), check: check(`${p}/${t}`) }; }),
  T('ontbrekend-tweede', (r, L) => { const { t, k, p } = tafel(r, L); return { q: inp(`${k} × ? = ${p}`, t, { hint: `${k} keer welk getal is ${p}?`, explain: `${k} × ${t} = ${p}.` }), check: check(`${p}/${k}`) }; }),
  T('klopt-het', (r, L) => { const { t, k, p } = tafel(r, L); const shown = r() < 0.5 ? p : p + (r() < 0.5 ? t : -t); return { q: yesNo(`Klopt dit? ${k} × ${t} = ${shown}`, shown === p, { hint: 'Zeg de tafel op tot je bij die som komt.', explain: `${k} × ${t} = ${p}.` }), check: check(`(${k}*${t})==${shown}`, 'bool') }; }),
  T('vergelijk', (r, L) => { const a = tafel(r, L), b = tafel(r, L); return { q: fixed(`Welk teken past? ${a.k} × ${a.t} … ${b.k} × ${b.t}`, signOf(a.p - b.p), ['<', '=', '>'], { hint: 'Reken beide sommen uit.', explain: `${a.p} ${signOf(a.p - b.p)} ${b.p}.` }), check: check(`${a.k}*${a.t}-${b.k}*${b.t}`, 'cmp') }; }),
  T('herhaald-optellen', (r, L) => { const t = pick(r, TABLES[L]); const k = int(r, 2, 6); return { q: inp(`${Array(k).fill(t).join(' + ')} = ? (Tip: hoeveel keer ${t}?)`, t * k, { hint: `Dat is ${k} × ${t}.`, explain: `${k} × ${t} = ${t * k}.` }), check: check(`${k}*${t}`) }; }),
  T('tafelrij', (r, L) => { const t = pick(r, TABLES[L]); const s = int(r, 1, 6); return { q: inp(`Tel verder met sprongen van ${t}: ${s * t}, ${(s + 1) * t}, ${(s + 2) * t}, …`, (s + 3) * t, { hint: `Telkens + ${t}.`, explain: `${(s + 2) * t} + ${t} = ${(s + 3) * t}.` }), check: check(`(${s}+3)*${t}`) }; }),
  T('groepjes-beeld', (r, L) => { const t = pick(r, TABLES[Math.min(L, 2) as Level].filter((x) => x <= 5)); const k = int(r, 2, 5); const em = pick(r, ['🍎', '⭐', '🌸', '🐟', '🍓']); return { q: inp(`Hoeveel ${em} zie je? Reken met maal.`, t * k, { hint: `Hoeveel rijen? Hoeveel in elke rij?`, explain: `${k} rijen van ${t}: ${k} × ${t} = ${t * k}.`, visual: Array(k).fill(em.repeat(t)).join('\n') }), check: check(`${k}*${t}`) }; }),
  T('dubbel', (r, L) => { const { p } = tafel(r, L); return { q: inp(`Het dubbel van ${p} is …`, 2 * p, { hint: `Dubbel = 2 keer. Tel ${p} + ${p}.`, explain: `2 × ${p} = ${2 * p}.` }), check: check(`2*${p}`) }; }),
  T('even-oneven', (r, L) => { const { t, k, p } = tafel(r, L); return { q: yesNo(`Is de uitkomst van ${k} × ${t} een even getal?`, p % 2 === 0, { hint: 'Even getallen eindigen op 0, 2, 4, 6 of 8.', explain: `${k} × ${t} = ${p}.` }), check: check(`(${k}*${t})%2==0`, 'bool') }; }),
  T('welke-som', (r, L) => { const { t, k, p } = tafel(r, L); const ds = [`${k + 1} × ${t}`, `${k} × ${t + 1}`, `${Math.max(1, k - 1)} × ${t}`, `${k} + ${t}`].filter((d) => d !== `${k} × ${t}`); return { q: mc(r, `Welke som geeft ${p}?`, `${k} × ${t}`, ds.filter((d) => { const [x, op, y] = d.split(' '); return (op === '×' ? Number(x) * Number(y) : Number(x) + Number(y)) !== p; }), { hint: 'Reken elke som uit.', explain: `${k} × ${t} = ${p}.` }), check: check(`${k}*${t}`, 'expr') }; }),
  T('ordenen', (r, L) => { const xs: { l: string; v: number }[] = []; for (let i = 0; i < 20 && xs.length < 3; i++) { const a = tafel(r, L); if (!xs.some((x) => x.v === a.p)) xs.push({ l: `${a.k} × ${a.t}`, v: a.p }); } while (xs.length < 3) xs.push({ l: `${xs.length + 10} × 10`, v: (xs.length + 10) * 10 }); return { q: ord(r, 'Leg van kleinste naar grootste uitkomst.', xs.sort((a, b) => a.v - b.v).map((x) => x.l), { hint: 'Reken eerst elke som uit.', explain: xs.map((x) => `${x.l} = ${x.v}`).join(', ') + '.' }), check: { fmt: 'order', unit: 'asc' } }; }),
  T('via-tien', (r, L) => { const t = pick(r, [9, ...TABLES[L].filter((x) => x === 9)]); const k = int(r, 2, 10); return { q: inp(`${k} × ${t}: reken eerst ${k} × 10 = ${k * 10}, dan − ${k}. Wat krijg je?`, k * t, { hint: '9 keer = 10 keer min 1 keer.', explain: `${k * 10} − ${k} = ${k * 9}.` }), check: check(`${k}*10-${k}`) }; }),
  T('via-vijf', (r, L) => { const t = pick(r, TABLES[L]); return { q: inp(`5 × ${t} = ${5 * t}. Hoeveel is dan 6 × ${t}?`, 6 * t, { hint: `Eén keer ${t} meer.`, explain: `${5 * t} + ${t} = ${6 * t}.` }), check: check(`5*${t}+${t}`) }; }),
  T('ruil', (r, L) => { const { t, k } = tafel(r, L); return { q: mc(r, `${k} × ${t} is evenveel als …`, `${t} × ${k}`, [`${t} + ${k}`, `${k} × ${k}`, `${t} × ${t}`, `${k + t} × 1`, `${k} × ${t + 1}`].filter((d) => { const [x, op, y] = d.split(' '); return (op === '×' ? Number(x) * Number(y) : Number(x) + Number(y)) !== t * k; }), { hint: 'Bij maal mag je de getallen wisselen.', explain: `${k} × ${t} = ${t} × ${k}.` }), check: check(`${t}*${k}`, 'expr') }; })
];
// 'welke-som' en 'ruil' antwoorden zijn sommen; de test rekent ze na via check (waarde) — zie bank.test (tekst-som).

const MUL_STORIES: Template[] = [
  fixedStory('spinnen', 8, (k) => `Een spin heeft 8 poten. Hoeveel poten hebben ${k} spinnen?`, '🕷️'),
  fixedStory('week', 7, (k) => `Een week heeft 7 dagen. Hoeveel dagen zijn ${k} weken?`, '📅'),
  fixedStory('fietsen', 2, (k) => `Aan het fietsenrek staan ${k} fietsen. Hoeveel wielen zijn dat?`, '🚲'),
  fixedStory('driewielers', 3, (k) => `In de kleuterklas staan ${k} driewielers. Hoeveel wielen tel je?`, '🛺'),
  fixedStory('autos', 4, (k) => `Op de parking staan ${k} auto’s. Hoeveel wielen zijn dat?`, '🚗'),
  fixedStory('handen', 5, (k) => `${k} kinderen steken één hand op. Hoeveel vingers zie je?`, '✋'),
  fixedStory('potloden', 10, (k) => `In een doos zitten 10 potloden. Hoeveel potloden zitten in ${k} dozen?`, '✏️'),
  fixedStory('eieren', 6, (k) => `In een eierdoos zitten 6 eieren. Hoeveel eieren zitten in ${k} dozen?`, '🥚'),
  fixedStory('honden', 4, (k) => `In het park lopen ${k} honden. Hoeveel poten zijn dat?`, '🐕'),
  fixedStory('octopus', 8, (k) => `Een octopus heeft 8 armen. Hoeveel armen hebben ${k} octopussen?`, '🐙'),
  fixedStory('sokken', 2, (k) => `${k} kinderen hangen hun sokken te drogen. Elk kind heeft 2 sokken. Hoeveel sokken hangen er?`, '🧦'),
  fixedStory('klaver', 3, (k) => `Een klaver heeft 3 blaadjes. Hoeveel blaadjes hebben ${k} klavers?`, '☘️'),
  fixedStory('muntstukken', 5, (k, w) => `${w} heeft ${k} muntstukken van 5 cent. Hoeveel cent is dat?`, '🪙', 'cent'),
  fixedStory('kever', 6, (k) => `Een kever heeft 6 poten. Hoeveel poten hebben ${k} kevers?`, '🐞'),
  tableStory('stoelen', (k, t) => `In de turnzaal staan ${k} rijen met elk ${t} stoelen. Hoeveel stoelen zijn dat?`, '🪑'),
  tableStory('koekjes', (k, t, w) => `${w} maakt ${k} zakjes met elk ${t} koekjes. Hoeveel koekjes zijn dat?`, '🍪'),
  tableStory('bloemen', (k, t) => `De bloemist maakt ${k} boeketten van ${t} bloemen. Hoeveel bloemen zijn dat?`, '💐'),
  tableStory('bladzijden', (k, t, w) => `${w} leest ${k} dagen lang elke dag ${t} bladzijden. Hoeveel bladzijden zijn dat?`, '📖')
];

export const TAFELS: Topic = {
  id: 'rek-tafels',
  subject: 'rekenen',
  title: 'Maaltafels 1 tot 10',
  goal: 'bank-rek-tafels',
  grades: [2, 4],
  periods: [1, 3],
  intro: 'Maaltafels: zelfde groepjes tellen. 4 × 3 betekent 4 groepjes van 3.',
  levels: { 1: 'tafels van 2, 5 en 10', 2: '+ tafels van 3 en 4', 3: '+ tafel van 6', 4: 'tafels van 6, 7, 8 en 9', 5: 'alle tafels 1-10 door elkaar' },
  maxNumber: 200,
  needsReview: false,
  templates: [...MUL_FORMATS, ...MUL_STORIES]
};

// ───────────────────────── Deeltafels ─────────────────────────
const H_DIV = 'Denk aan de maaltafel: hoeveel keer past het erin?';

function divStory(id: string, text: (p: number, t: number, w: string) => string, visual: string, fixedT?: number): Template {
  return T(`verhaal-${id}`, (r, L) => {
    // Delen door 1 past niet in een verhaal ("elke gast 1 stukken").
    const t = fixedT ?? pick(r, TABLES[L].filter((x) => x > 1));
    const k = int(r, 2, 10);
    const p = t * k;
    return { q: inp(text(p, t, name(r)), k, { hint: H_DIV, explain: `${p} : ${t} = ${k}, want ${k} × ${t} = ${p}.`, visual }), check: check(`${p}/${t}`) };
  });
}
function divT(r: Rand, L: Level) { const { t, k, p } = tafel(r, L); return { t, k, p }; }

const DIV_FORMATS: Template[] = [
  T('kaal', (r, L) => { const { t, k, p } = divT(r, L); return { q: inp(`${p} : ${t} = ?`, k, { hint: H_DIV, explain: `${p} : ${t} = ${k}.` }), check: check(`${p}/${t}`) }; }),
  T('keuze', (r, L) => { const { t, k, p } = divT(r, L); return { q: mc(r, `Hoeveel is ${p} : ${t}?`, k, numDis(r, k, [k + 1, k - 1, t, k + 2], 1), { hint: H_DIV, explain: `${p} : ${t} = ${k}.` }), check: check(`${p}/${t}`) }; }),
  T('ontbrekende-deler', (r, L) => { const { t, k, p } = divT(r, L); return { q: inp(`${p} : ? = ${k}`, t, { hint: `${k} keer welk getal is ${p}?`, explain: `${p} : ${t} = ${k}.` }), check: check(`${p}/${k}`) }; }),
  T('ontbrekend-deeltal', (r, L) => { const { t, k, p } = divT(r, L); return { q: inp(`? : ${t} = ${k}`, p, { hint: 'Reken met maal: deler × uitkomst.', explain: `${k} × ${t} = ${p}, dus ${p} : ${t} = ${k}.` }), check: check(`${k}*${t}`) }; }),
  T('via-maal', (r, L) => { const { t, k, p } = divT(r, L); return { q: inp(`${k} × ${t} = ${p}. Hoeveel is dan ${p} : ${t}?`, k, { hint: 'Delen is het omgekeerde van maal.', explain: `${p} : ${t} = ${k}.` }), check: check(`${p}/${t}`) }; }),
  T('hoeveel-keer', (r, L) => { const { t, k, p } = divT(r, L); return { q: inp(`Hoeveel keer gaat ${t} in ${p}?`, k, { hint: H_DIV, explain: `${k} × ${t} = ${p}.` }), check: check(`${p}/${t}`) }; }),
  T('klopt-het', (r, L) => { const { t, k, p } = divT(r, L); const shown = r() < 0.5 ? k : k + 1; return { q: yesNo(`Klopt dit? ${p} : ${t} = ${shown}`, shown === k, { hint: 'Controleer met een maalsom.', explain: `${p} : ${t} = ${k}.` }), check: check(`(${p}/${t})==${shown}`, 'bool') }; }),
  T('vergelijk', (r, L) => { const a = divT(r, L), b = divT(r, L); return { q: fixed(`Welk teken past? ${a.p} : ${a.t} … ${b.p} : ${b.t}`, signOf(a.k - b.k), ['<', '=', '>'], { hint: 'Reken beide delingen uit.', explain: `${a.k} ${signOf(a.k - b.k)} ${b.k}.` }), check: check(`${a.p}/${a.t}-${b.p}/${b.t}`, 'cmp') }; }),
  T('helft', (r) => { const k = int(r, 1, 10); const p = 2 * k; return { q: inp(`Wat is de helft van ${p}?`, k, { hint: 'De helft = delen door 2.', explain: `${p} : 2 = ${k}.` }), check: check(`${p}/2`) }; }),
  T('terugtellen', (r, L) => { const t = pick(r, TABLES[L]); const k = int(r, 4, 10); const p = t * k; return { q: inp(`Spring terug met ${t} vanaf ${p}: ${p}, ${p - t}, ${p - 2 * t}, … Hoeveel sprongen tot 0?`, k, { hint: `Hoeveel keer ${t} is ${p}?`, explain: `${p} : ${t} = ${k} sprongen.` }), check: check(`${p}/${t}`) }; }),
  T('ordenen', (r, L) => { const xs: { l: string; v: number }[] = []; for (let i = 0; i < 30 && xs.length < 3; i++) { const a = divT(r, L); if (!xs.some((x) => x.v === a.k)) xs.push({ l: `${a.p} : ${a.t}`, v: a.k }); } while (xs.length < 3) xs.push({ l: `${(xs.length + 10) * 10} : 10`, v: xs.length + 10 }); return { q: ord(r, 'Leg van kleinste naar grootste uitkomst.', xs.sort((a, b) => a.v - b.v).map((x) => x.l), { hint: 'Reken eerst elke deling uit.', explain: xs.map((x) => `${x.l} = ${x.v}`).join(', ') + '.' }), check: { fmt: 'order', unit: 'asc' } }; }),
  T('verdeel-beeld', (r) => { const t = int(r, 2, 4); const k = int(r, 2, 5); const em = pick(r, ['🍬', '🍒', '🥕', '🧁']); return { q: inp(`Verdeel deze ${t * k} ${em} eerlijk over ${t} kinderen. Hoeveel krijgt elk kind?`, k, { hint: 'Deel één voor één uit.', explain: `${t * k} : ${t} = ${k}.`, visual: em.repeat(t * k) }), check: check(`${t * k}/${t}`) }; }),
  T('welke-deling', (r, L) => { const { t, k, p } = divT(r, L); const cands = [`${p} : ${t}`, `${p + t} : ${t}`, `${p} : ${t + 1}`, `${Math.max(t, p - t)} : ${t}`]; const ok = cands.filter((c, i) => i === 0 || (() => { const [x, , y] = c.split(' '); return Number(x) % Number(y) === 0 && Number(x) / Number(y) !== k; })()); return { q: mc(r, `Welke deling heeft als uitkomst ${k}?`, ok[0], ok.slice(1), { hint: 'Reken elke deling uit.', explain: `${p} : ${t} = ${k}.` }), check: check(`${p}/${t}`, 'expr') }; }),
  T('deelbaar', (r, L) => { const t = pick(r, TABLES[L].filter((x) => x > 1)); const n = int(r, 2, 10 * t); return { q: yesNo(`Zit ${n} in de tafel van ${t}?`, n % t === 0, { hint: `Zeg de tafel van ${t} op.`, explain: n % t === 0 ? `Ja: ${n / t} × ${t} = ${n}.` : `Nee: ${n} zit niet in de tafel van ${t}.` }), check: check(`${n}%${t}==0`, 'bool') }; })
];

const DIV_STORIES: Template[] = [
  divStory('snoep', (p, t) => `${p} snoepjes worden eerlijk verdeeld over ${t} kinderen. Hoeveel krijgt elk kind?`, '🍬'),
  divStory('ploegen', (p, t) => `${p} kinderen maken ploegen van ${t}. Hoeveel ploegen zijn er?`, '⚽'),
  divStory('tafels', (p, t) => `In de refter zitten ${p} kinderen, ${t} aan elke tafel. Hoeveel tafels zijn bezet?`, '🍽️'),
  divStory('potten', (p, t) => `De juf heeft ${p} stiften. Ze steekt er ${t} in elk potje. Hoeveel potjes heeft ze nodig?`, '🖍️'),
  divStory('spinnen', (p) => `Je telt ${p} spinnenpoten. Hoeveel spinnen zijn er?`, '🕷️', 8),
  divStory('weken', (p) => `Over ${p} dagen begint de vakantie. Hoeveel weken is dat?`, '📅', 7),
  divStory('autos', (p) => `Op de parking tel je ${p} wielen. Hoeveel auto’s staan er?`, '🚗', 4),
  divStory('eierdozen', (p) => `De boer heeft ${p} eieren en doet er 6 in elke doos. Hoeveel dozen vult hij?`, '🥚', 6),
  divStory('fietsen', (p) => `Je telt ${p} fietswielen. Hoeveel fietsen zijn er?`, '🚲', 2),
  divStory('pizza', (p, t, w) => `${w} snijdt ${p} stukken pizza en geeft elke gast ${t} stukken. Hoeveel gasten krijgen pizza?`, '🍕'),
  divStory('busjes', (p, t) => `${p} kinderen gaan op uitstap. In elk busje passen ${t} kinderen. Hoeveel busjes zijn nodig?`, '🚌'),
  divStory('kaartjes', (p, t, w) => `${w} deelt ${p} kaartjes uit aan ${t} vrienden. Hoeveel kaartjes krijgt elke vriend?`, '🃏'),
  divStory('bloemen', (p, t) => `De bloemist heeft ${p} tulpen. Ze maakt boeketten van ${t}. Hoeveel boeketten worden het?`, '🌷'),
  divStory('muntjes', (p, _t, w) => `${w} heeft ${p} cent in muntjes van 5 cent. Hoeveel muntjes zijn dat?`, '🪙', 5),
  divStory('octopus', (p) => `In het aquarium tel je ${p} armen. Hoeveel octopussen zwemmen er?`, '🐙', 8),
  divStory('koekjes', (p, t) => `Mama bakt ${p} koekjes en legt er ${t} op elk bordje. Hoeveel bordjes?`, '🍪'),
  divStory('rijen', (p, t) => `${p} kinderen staan in ${t} gelijke rijen. Hoeveel kinderen staan in elke rij?`, '🧍')
];

export const DEELTAFELS: Topic = {
  id: 'rek-deeltafels',
  subject: 'rekenen',
  title: 'Deeltafels',
  goal: 'bank-rek-deeltafels',
  grades: [2, 4],
  periods: [1, 3],
  intro: 'Deeltafels: eerlijk verdelen of zoeken hoeveel keer iets past. Je maaltafels helpen je!',
  levels: { 1: 'deeltafels van 2, 5 en 10', 2: '+ 3 en 4', 3: '+ 6', 4: 'deeltafels van 6, 7, 8 en 9', 5: 'alle deeltafels door elkaar' },
  maxNumber: 100,
  needsReview: false,
  templates: [...DIV_FORMATS, ...DIV_STORIES]
};

// ───────────────────────── Vermenigvuldigen en delen (breder) ─────────────────────────
/** L1 ×10/:10, L2 ×100 en T×E, L3 TE×E en TE:E, L4 deling met rest, L5 groter. */
function mulPair(r: Rand, L: Level): { a: number; b: number } {
  if (L === 1) return { a: int(r, 2, 99), b: 10 };
  if (L === 2) return r() < 0.5 ? { a: int(r, 2, 9), b: 100 } : { a: 10 * int(r, 2, 9), b: int(r, 2, 9) };
  if (L === 3) return { a: int(r, 11, 25), b: int(r, 2, 5) };
  if (L === 4) return { a: int(r, 12, 49), b: int(r, 2, 9) };
  for (;;) { const a = int(r, 21, 199), b = int(r, 2, 9); if (a * b <= 1000) return { a, b }; }
}
function divExact(r: Rand, L: Level): { p: number; d: number; q: number } {
  if (L === 1) { const q = int(r, 2, 99); return { p: q * 10, d: 10, q }; }
  if (L === 2) { const q = 10 * int(r, 1, 9); const d = int(r, 2, 9); return { p: q * d, d, q }; }
  const d = int(r, 2, L === 3 ? 5 : 9); const q = int(r, 11, L === 5 ? 99 : 30); return { p: d * q, d, q };
}
function divRest(r: Rand, L: Level): { p: number; d: number; q: number; rest: number } {
  const d = int(r, 2, L <= 4 ? 9 : 9);
  const q = int(r, 2, L <= 4 ? 9 : 30);
  const rest = int(r, 1, d - 1);
  return { p: d * q + rest, d, q, rest };
}
const MD = (a: number, b: number) => `${a} × ${b}`;

const MD_TEMPLATES: Template[] = [
  T('maal-kaal', (r, L) => { const { a, b } = mulPair(r, L); return { q: inp(`${MD(a, b)} = ?`, a * b, { hint: 'Splits het grote getal in T en E.', explain: `${MD(a, b)} = ${a * b}.` }), check: check(`${a}*${b}`) }; }),
  T('maal-keuze', (r, L) => { const { a, b } = mulPair(r, L); const p = a * b; return { q: mc(r, `Hoeveel is ${MD(a, b)}?`, p, numDis(r, p, [p + b, p - b, p + 10, a + b]), { hint: 'Splits: tientallen keer, eenheden keer, samen.', explain: `${MD(a, b)} = ${p}.` }), check: check(`${a}*${b}`) }; }),
  T('maal-splitsen', (r, L) => { const { a, b } = mulPair(r, Math.max(3, L) as Level); const t = a - (a % 10); return { q: inp(`${MD(a, b)}: eerst ${MD(t, b)} = ${t * b}. Dan ${MD(a % 10, b)} = ${(a % 10) * b}. Samen?`, a * b, { hint: 'Tel de twee stukjes op.', explain: `${t * b} + ${(a % 10) * b} = ${a * b}.` }), check: check(`${t}*${b}+${a % 10}*${b}`) }; }),
  T('maal-tien', (r) => { const a = int(r, 2, 99); return { q: inp(`${a} × 10 = ?`, a * 10, { hint: 'Keer 10: er komt een nul achter.', explain: `${a} × 10 = ${a * 10}.` }), check: check(`${a}*10`) }; }),
  T('maal-honderd', (r) => { const a = int(r, 1, 9); return { q: inp(`${a} × 100 = ?`, a * 100, { hint: 'Keer 100: twee nullen erachter.', explain: `${a} × 100 = ${a * 100}.` }), check: check(`${a}*100`) }; }),
  T('deel-tien', (r) => { const q = int(r, 2, 99); return { q: inp(`${q * 10} : 10 = ?`, q, { hint: 'Gedeeld door 10: de nul valt weg.', explain: `${q * 10} : 10 = ${q}.` }), check: check(`${q * 10}/10`) }; }),
  T('deel-kaal', (r, L) => { const { p, d, q } = divExact(r, L); return { q: inp(`${p} : ${d} = ?`, q, { hint: 'Splits het deeltal in stukken die je makkelijk deelt.', explain: `${p} : ${d} = ${q}, want ${q} × ${d} = ${p}.` }), check: check(`${p}/${d}`) }; }),
  T('deel-keuze', (r, L) => { const { p, d, q } = divExact(r, L); return { q: mc(r, `Hoeveel is ${p} : ${d}?`, q, numDis(r, q, [q + 1, q - 1, q + 10], 1), { hint: 'Controleer met maal.', explain: `${p} : ${d} = ${q}.` }), check: check(`${p}/${d}`) }; }),
  T('deel-splitsen', (r, L) => { const d = int(r, 2, 5); const a1 = 10 * d * int(r, 1, L >= 4 ? 4 : 2); const a2 = d * int(r, 1, 9); const p = a1 + a2; return { q: inp(`${p} : ${d}: splits in ${a1} en ${a2}. ${a1} : ${d} = ${a1 / d}, ${a2} : ${d} = ${a2 / d}. Samen?`, p / d, { hint: 'Tel de twee uitkomsten op.', explain: `${a1 / d} + ${a2 / d} = ${p / d}.` }), check: check(`${a1}/${d}+${a2}/${d}`) }; }),
  T('rest-hoeveel', (r, L) => { const { p, d, q } = divRest(r, L); return { q: inp(`${p} : ${d}. Hoeveel keer past ${d} er volledig in?`, q, { hint: `Zoek de grootste uitkomst uit de tafel van ${d} die niet groter is dan ${p}.`, explain: `${q} × ${d} = ${q * d}, dan blijft er ${p - q * d} over.` }), check: check(`(${p}-${p}%${d})/${d}`) }; }, 4),
  T('rest-over', (r, L) => { const { p, d, rest } = divRest(r, L); return { q: inp(`${p} : ${d}. Hoeveel blijft er over (de rest)?`, rest, { hint: 'De rest is altijd kleiner dan de deler.', explain: `${p} = ${(p - rest) / d} × ${d} + ${rest}. De rest is ${rest}.` }), check: check(`${p}%${d}`) }; }, 4),
  T('rest-keuze', (r, L) => { const { p, d, q, rest } = divRest(r, L); const ans = `${q} rest ${rest}`; return { q: mc(r, `${p} : ${d} = ?`, ans, [`${q + 1} rest ${rest}`, `${q} rest ${rest + d}`, `${q - 1} rest ${rest + d}`, `${q} rest ${Math.max(0, rest - 1)}`], { hint: 'De rest moet kleiner zijn dan de deler.', explain: `${q} × ${d} = ${q * d}. ${p} − ${q * d} = ${rest}.` }), check: { fmt: 'rest', expr: String(p), unit: String(d) } }; }, 4),
  T('rest-verhaal-dozen', (r, L) => { const { p, d, q } = divRest(r, L); return { q: inp(`${p} appels gaan in kistjes van ${d}. Hoeveel kistjes worden helemaal vol?`, q, { hint: 'Wat over blijft, vult geen kistje.', explain: `${q} kistjes van ${d} = ${q * d}, er ${p - q * d === 1 ? 'blijft' : 'blijven'} ${nw(p - q * d, 'appel', 'appels')} over.`, visual: '🍎' }), check: check(`(${p}-${p}%${d})/${d}`) }; }, 4),
  T('rest-verhaal-over', (r, L) => { const { p, d, rest } = divRest(r, L); return { q: inp(`${p} kinderen maken groepjes van ${d}. Hoeveel kinderen hebben geen volledig groepje?`, rest, { hint: 'Zoek de rest.', explain: `${p} : ${d} = ${(p - rest) / d} rest ${rest}.`, visual: '🧒' }), check: check(`${p}%${d}`) }; }, 4),
  T('rest-verhaal-extra', (r, L) => { const { p, d, q } = divRest(r, L); return { q: inp(`${p} kinderen gaan met de auto op uitstap. In elke auto passen ${d} kinderen. Hoeveel auto’s zijn nodig zodat iedereen mee kan?`, q + 1, { hint: 'Ook voor de kinderen die overblijven heb je een auto nodig.', explain: `${p} : ${d} = ${q} rest ${p - q * d}, dus ${q} + 1 = ${q + 1} auto’s.`, visual: '🚗' }), check: check(`(${p}-${p}%${d})/${d}+1`) }; }, 4),
  T('verhaal-flessen', (r, L) => { const { a, b } = mulPair(r, L); return { q: inp(`Een bak bevat ${a} flesjes. Hoeveel flesjes zitten in ${b} bakken?`, a * b, { hint: 'Hoeveel keer?', explain: `${a} × ${b} = ${a * b}.`, visual: '🧃' }), check: check(`${a}*${b}`) }; }),
  T('verhaal-trein', (r, L) => { const { a, b } = mulPair(r, L); return { q: inp(`Een treinwagon heeft ${a} plaatsen. De trein heeft ${b} wagons. Hoeveel plaatsen zijn er?`, a * b, { hint: 'Zelfde aantal per wagon: maal.', explain: `${a} × ${b} = ${a * b}.`, visual: '🚆' }), check: check(`${a}*${b}`) }; }),
  T('verhaal-prijs', (r, L) => { const { a, b } = mulPair(r, L); return { q: inp(`Een ticket voor het museum kost ${a} euro. Hoeveel betalen ${b} mensen?`, a * b, { hint: 'Prijs keer aantal.', explain: `${a} × ${b} = ${a * b} euro.`, visual: '🎫' }), check: check(`${a}*${b}`) }; }),
  T('verhaal-stappen', (r, L) => { const { a, b } = mulPair(r, L); return { q: inp(`Een kangoeroe springt telkens ${a} dm ver. Hoeveel dm is dat na ${b} sprongen?`, a * b, { hint: 'Zelfde sprong, meerdere keren.', explain: `${a} × ${b} = ${a * b} dm.`, visual: '🦘' }), check: check(`${a}*${b}`) }; }),
  T('verhaal-verdelen', (r, L) => { const { p, d, q } = divExact(r, L); return { q: inp(`${p} knikkers worden eerlijk verdeeld over ${d} zakjes. Hoeveel knikkers in elk zakje?`, q, { hint: 'Eerlijk verdelen = delen.', explain: `${p} : ${d} = ${q}.`, visual: '🔵' }), check: check(`${p}/${d}`) }; }),
  T('verhaal-plank', (r, L) => { const { p, d, q } = divExact(r, L); return { q: inp(`Een lint van ${p} cm wordt in ${d} gelijke stukken geknipt. Hoe lang is elk stuk?`, q, { hint: 'In gelijke stukken: delen.', explain: `${p} : ${d} = ${q} cm.`, visual: '🎀' }), check: check(`${p}/${d}`) }; }),
  T('verhaal-week', (r, L) => { const q = int(r, 2, L >= 4 ? 20 : 9); return { q: inp(`Hoeveel dagen zijn ${q} weken?`, q * 7, { hint: 'Een week heeft 7 dagen.', explain: `${q} × 7 = ${q * 7} dagen.`, visual: '📅' }), check: check(`${q}*7`) }; }),
  T('verhaal-euro', (r, L) => { const { p, d, q } = divExact(r, L); return { q: inp(`${d} vrienden kopen samen een spel van ${p} euro. Ze betalen elk evenveel. Hoeveel betaalt elk?`, q, { hint: 'De prijs eerlijk verdelen.', explain: `${p} : ${d} = ${q} euro.`, visual: '🎲' }), check: check(`${p}/${d}`) }; }),
  T('omgekeerd', (r, L) => { const { a, b } = mulPair(r, L); const p = a * b; return { q: inp(`${a} × ${b} = ${p}. Hoeveel is ${p} : ${b}?`, a, { hint: 'Delen is het omgekeerde van vermenigvuldigen.', explain: `${p} : ${b} = ${a}.` }), check: check(`${p}/${b}`) }; }),
  T('klopt-het', (r, L) => { const { a, b } = mulPair(r, L); const p = a * b; const shown = r() < 0.5 ? p : p + 10; return { q: yesNo(`Klopt dit? ${MD(a, b)} = ${shown}`, shown === p, { hint: 'Reken na met splitsen.', explain: `${MD(a, b)} = ${p}.` }), check: check(`(${a}*${b})==${shown}`, 'bool') }; }),
  T('vergelijk', (r, L) => { const x = mulPair(r, L), y = divExact(r, L); return { q: fixed(`Welk teken past? ${MD(x.a, x.b)} … ${y.p} : ${y.d}`, signOf(x.a * x.b - y.q), ['<', '=', '>'], { hint: 'Reken beide uit.', explain: `${x.a * x.b} ${signOf(x.a * x.b - y.q)} ${y.q}.` }), check: check(`${x.a}*${x.b}-${y.p}/${y.d}`, 'cmp') }; }),
  T('ontbrekend-maal', (r, L) => { const { a, b } = mulPair(r, L); return { q: inp(`${a} × ? = ${a * b}`, b, { hint: 'Deel de uitkomst door het getal dat je kent.', explain: `${a * b} : ${a} = ${b}.` }), check: check(`${a * b}/${a}`) }; }),
  T('ontbrekend-deel', (r, L) => { const { p, d, q } = divExact(r, L); return { q: inp(`? : ${d} = ${q}`, p, { hint: 'Vermenigvuldig.', explain: `${q} × ${d} = ${p}.` }), check: check(`${q}*${d}`) }; }),
  T('dubbel-helft', (r, L) => { const { a, b } = mulPair(r, L); const ev = b % 2 === 0 ? b : a * (b + 1) <= 1000 ? b + 1 : b - 1; return { q: inp(`Weet je dat ${a} × ${ev / 2} = ${a * ev / 2}? Hoeveel is dan ${a} × ${ev}?`, a * ev, { hint: 'Dubbel zoveel keer = dubbele uitkomst.', explain: `2 × ${a * ev / 2} = ${a * ev}.` }), check: check(`2*${a}*${ev / 2}`) }; }),
  T('deel-honderd', (r) => { const q = int(r, 1, 9); return { q: inp(`${q * 100} : 100 = ?`, q, { hint: 'Gedeeld door 100: twee nullen vallen weg.', explain: `${q * 100} : 100 = ${q}.` }), check: check(`${q * 100}/100`) }; }),
  T('drie-factoren', (r) => { const a = int(r, 2, 5), b = int(r, 2, 5), c = 10; return { q: inp(`${a} × ${b} × ${c} = ?`, a * b * c, { hint: `Reken eerst ${a} × ${b}.`, explain: `${a} × ${b} = ${a * b}, × ${c} = ${a * b * c}.` }), check: check(`${a}*${b}*${c}`) }; }),
  T('verhaal-snoepzakjes', (r, L) => { const { a, b } = mulPair(r, L); return { q: inp(`In elk zakje zitten ${a} snoepjes. Hoeveel snoepjes zitten in ${b} zakjes?`, a * b, { hint: 'Zelfde aantal per zakje.', explain: `${a} × ${b} = ${a * b}.`, visual: '🍬' }), check: check(`${a}*${b}`) }; }),
  T('verhaal-bladzijden', (r, L) => { const { p, d, q } = divExact(r, L); return { q: inp(`Een boek van ${p} bladzijden lees je in ${d} dagen, elke dag evenveel. Hoeveel bladzijden per dag?`, q, { hint: 'Verdeel de bladzijden over de dagen.', explain: `${p} : ${d} = ${q}.`, visual: '📖' }), check: check(`${p}/${d}`) }; }),
  T('verhaal-tuin', (r, L) => { const { a, b } = mulPair(r, L); return { q: inp(`In de moestuin staan ${b} rijen met elk ${a} plantjes. Hoeveel plantjes zijn dat?`, a * b, { hint: 'Rijen keer plantjes per rij.', explain: `${b} × ${a} = ${a * b}.`, visual: '🌱' }), check: check(`${b}*${a}`) }; }),
  T('verhaal-groepen', (r, L) => { const { p, d, q } = divExact(r, L); return { q: inp(`Op de sportdag doen ${p} kinderen mee. Ze maken ${d} gelijke groepen. Hoeveel kinderen in elke groep?`, q, { hint: 'Eerlijk verdelen.', explain: `${p} : ${d} = ${q}.`, visual: '🏅' }), check: check(`${p}/${d}`) }; }),
  T('ordenen', (r, L) => { const xs: { l: string; v: number }[] = []; for (let i = 0; i < 30 && xs.length < 3; i++) { const m = mulPair(r, L); if (!xs.some((x) => x.v === m.a * m.b)) xs.push({ l: MD(m.a, m.b), v: m.a * m.b }); } while (xs.length < 3) xs.push({ l: MD(xs.length + 1, 1), v: xs.length + 1 }); return { q: ord(r, 'Leg van grootste naar kleinste uitkomst.', xs.sort((a, b) => b.v - a.v).map((x) => x.l), { hint: 'Reken eerst alles uit.', explain: xs.map((x) => `${x.l} = ${x.v}`).join(', ') + '.' }), check: { fmt: 'order', unit: 'desc' } }; }),
  T('schatten', (r, L) => {
    let { a, b } = mulPair(r, Math.max(3, L) as Level);
    // Geen eenheid 5: 15 × 4 ligt even ver van 40 als van 80, dan is er geen eenduidige schatting.
    if (a % 10 === 5) a -= 1;
    while (Math.round(a / 10) * 10 * b > 1000) a -= 10;
    const ra = Math.round(a / 10) * 10;
    const ans = ra * b, exact = a * b;
    // Alleen afleiders die duidelijk verder van de echte uitkomst liggen dan de schatting.
    const ds = [ans + 10 * b, ans - 10 * b, ans + 10, ans - 10, ra + b, ans + 20 * b].filter((d) => d > 0 && d !== ans && Math.abs(d - exact) > Math.abs(ans - exact));
    return { q: mc(r, `Schat: ${MD(a, b)} is ongeveer …`, ans, shuffle(r, ds), { hint: `Rond ${a} af op een tiental.`, explain: `${a} ≈ ${ra}. ${ra} × ${b} = ${ra * b}.` }), check: check(`${ra}*${b}`) }; })
];

export const MAALDEEL: Topic = {
  id: 'rek-maaldeel',
  subject: 'rekenen',
  title: 'Vermenigvuldigen en delen',
  goal: 'bank-rek-maaldeel',
  grades: [3, 4],
  periods: [2, 3],
  intro: 'Grotere maal- en deelsommen: splits het getal in tientallen en eenheden. Soms blijft er iets over: dat is de rest.',
  levels: { 1: '× 10 en : 10', 2: '× 100, T × E', 3: 'TE × E en TE : E', 4: '+ deling met rest', 5: 'grotere getallen tot 1000, met rest' },
  maxNumber: 1000,
  needsReview: false,
  templates: MD_TEMPLATES
};
