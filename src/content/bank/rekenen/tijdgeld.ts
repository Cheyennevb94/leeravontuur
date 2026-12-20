// Kloklezen, kalender en tijdsduur, geldrekenen.
import { check, clockQ, clockWords, digital, euro, fixed, inp, int, mc, name, numDis, ord, pick, sample, signOf, T, yesNo, nw, type Rand } from '../util';
import type { Check, Level, Template, Topic } from '../types';

// ───────────────────────── Klok ─────────────────────────
const STEP: Record<Level, number[]> = { 1: [0, 30], 2: [0, 15, 30, 45], 3: [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55], 4: [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55], 5: [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55] };
/** Tijd in minuten na middernacht, 12-uursklok (60..779 = 1:00..12:59). */
function tijd(r: Rand, L: Level): number {
  return int(r, 1, 12) * 60 + pick(r, STEP[L]);
}
/** Tijd op een 24-uursklok, overdag (7:00 tot 21:55). */
function tijd24(r: Rand, L: Level): number {
  return int(r, 7, 21) * 60 + pick(r, STEP[L]);
}
const hh = (t: number) => Math.floor(t / 60) % 12 || 12;
const mm = (t: number) => t % 60;
const W = clockWords;
const H_KLOK = 'De grote wijzer toont de minuten, de kleine wijzer het uur.';
/** Afleiders voor kloktaal. */
function klokDis(t: number): string[] {
  return [t + 60, t - 60, t + 30, t - 30, t + 15, t + 120].map((x) => W(((x % 720) + 720) % 720 || 720));
}
const delta = (L: Level) => (L <= 2 ? 30 : L === 3 ? 15 : 5);
const norm = (t: number) => ((t % 720) + 720) % 720;
const kChk = (expr: string): Check => ({ fmt: 'klok', expr: `((${expr})%720+720)%720` });

const KLOK: Template[] = [
  T('lees-klok', (r, L) => { const t = tijd(r, L); return { q: mc(r, 'Hoe laat is het?', W(t), klokDis(t), { hint: H_KLOK, explain: `De klok toont ${W(t)}.`, visual: `clock:${hh(t)}:${mm(t)}` }), check: kChk(String(t)) }; }),
  T('zet-klok', (r, L) => { const t = tijd(r, L); return { q: clockQ(`Zet de klok op ${W(t)}.`, hh(t), mm(t), { hint: H_KLOK, explain: `${W(t)}: grote wijzer op ${mm(t) === 0 ? 12 : mm(t) / 5}, kleine wijzer bij ${hh(t)}.` }), check: { fmt: 'clock', expr: String(t) } }; }),
  T('zet-klok-digitaal', (r, L) => { const t = tijd24(r, L); return { q: clockQ(`Zet de klok op ${digital(t)}.`, hh(t), mm(t), { hint: 'Na 12 uur: trek 12 af voor de wijzerklok.', explain: `${digital(t)} is ${W(t)}.` }), check: { fmt: 'clock', expr: String(t) } }; }),
  T('digi-naar-woord', (r, L) => { const t = tijd24(r, L); return { q: mc(r, `Hoe zeg je ${digital(t)}?`, W(t), klokDis(t), { hint: 'Na 12 uur: 13 = 1, 14 = 2 …', explain: `${digital(t)} = ${W(t)}.` }), check: kChk(String(t)) }; }),
  T('woord-naar-digi', (r, L) => { const t = tijd24(r, Math.max(2, L) as Level); const part = t < 12 * 60 ? '’s morgens' : t < 18 * 60 ? '’s namiddags' : '’s avonds'; return { q: mc(r, `Het is ${W(t)} ${part}. Wat toont een digitale klok?`, digital(t), [t + 60, t - 60, t >= 720 ? t - 720 : t + 720, t + 30].filter((x) => x >= 0 && x < 1440).map(digital), { hint: 'In de namiddag en de avond tel je 12 bij het uur.', explain: `${W(t)} ${part} = ${digital(t)}.` }), check: { fmt: 'digi', expr: String(t) } }; }),
  T('lees-klok-digi', (r, L) => { const pm = r() < 0.5; const t = (pm ? int(r, 12, 21) : int(r, 7, 11)) * 60 + pick(r, STEP[L]); return { q: mc(r, `Het is ${pm ? 'namiddag of avond' : 'voormiddag'}. Welke digitale tijd toont de klok?`, digital(t), [t + 60, t - 60, pm ? t - 720 : t + 720, t + 5].filter((x) => x >= 0 && x < 1440).map(digital), { hint: pm ? 'Na de middag: tel 12 bij het uur.' : 'In de voormiddag blijft het uur.', explain: `Dat is ${digital(t)}.`, visual: `clock:${hh(t)}:${mm(t)}` }), check: { fmt: 'digi', expr: String(t) } }; }),
  T('later', (r, L) => { const t = tijd(r, L); const d = delta(L) * int(r, 1, 4); return { q: mc(r, `Het is ${W(t)}. Hoe laat is het ${d} minuten later?`, W(norm(t + d) || 720), klokDis(t + d), { hint: 'Draai de grote wijzer verder.', explain: `${W(t)} + ${d} minuten = ${W(norm(t + d) || 720)}.` }), check: kChk(`${t}+${d}`) }; }),
  T('vroeger', (r, L) => { const t = tijd(r, L); const d = delta(L) * int(r, 1, 4); return { q: mc(r, `Het is ${W(t)}. Hoe laat was het ${d} minuten geleden?`, W(norm(t - d) || 720), klokDis(t - d), { hint: 'Draai de grote wijzer terug.', explain: `${W(t)} − ${d} minuten = ${W(norm(t - d) || 720)}.` }), check: kChk(`${t}-${d}`) }; }),
  T('duur', (r, L) => { const t = tijd24(r, L); const d = delta(L) * int(r, 1, 6); return { q: inp(`Van ${digital(t)} tot ${digital(t + d)}: hoeveel minuten is dat?`, d, { hint: 'Tel per 5 of per kwartier verder.', explain: `Van ${digital(t)} tot ${digital(t + d)} is ${d} minuten.` }), check: check(`${t + d}-${t}`) }; }),
  T('tot-heel-uur', (r, L) => { let t = tijd(r, L); if (mm(t) === 0) t += 30; return { q: inp(`Het is ${W(t)}. Hoeveel minuten is het nog tot het volgende hele uur?`, 60 - mm(t), { hint: 'Een uur heeft 60 minuten.', explain: `60 − ${mm(t)} = ${60 - mm(t)} minuten.`, visual: `clock:${hh(t)}:${mm(t)}` }), check: check(`60-${mm(t)}`) }; }),
  T('grote-wijzer', (r, L) => { let t = tijd(r, L); if (mm(t) === 0) t += pick(r, STEP[L].filter((x) => x > 0)); return { q: inp(`Om ${W(t)} staat de grote wijzer op het getal …`, mm(t) / 5, { hint: 'Elk getal op de klok is 5 minuten verder.', explain: `${mm(t)} minuten : 5 = ${mm(t) / 5}.` }), check: check(`${mm(t)}/5`) }; }),
  T('kleine-wijzer-half', (r) => { const h = int(r, 1, 11); return { q: inp(`Om half ${['', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf'][h]} staat de kleine wijzer tussen ${h} en …`, h + 1, { hint: 'Half vier is een half uur vóór vier uur.', explain: `Tussen ${h} en ${h + 1}.` }), check: check(`${h}+1`) }; }),
  T('klopt-klok', (r, L) => { const t = tijd(r, L); const shown = r() < 0.5 ? t : norm(t + pick(r, [30, 60, -60, 15])) || 720; return { q: yesNo(`Is het ${W(shown)}?`, shown === t, { hint: H_KLOK, explain: `De klok toont ${W(t)}.`, visual: `clock:${hh(t)}:${mm(t)}` }), check: check(`${t}==${shown}`, 'bool') }; }),
  T('ordenen', (r, L) => { const ts = sample(r, Array.from({ length: 60 }, (_, i) => 420 + i * 15), 4).map((x) => (L >= 3 ? x + pick(r, [0, 5, 10]) : x)).sort((a, b) => a - b); return { q: ord(r, 'Leg de tijden van vroeg naar laat.', ts.map(digital), { hint: 'Kijk eerst naar het uur.', explain: ts.map(digital).join(' → ') + '.' }), check: { fmt: 'order', unit: 'time' } }; }),
  T('verhaal-film', (r, L) => { const t = tijd24(r, L); const d = pick(r, [30, 45, 60, 75, 90]); return { q: mc(r, `De film begint om ${digital(t)} en duurt ${d} minuten. Hoe laat is hij gedaan?`, digital(t + d), [t + d + 30, t + d - 15, t + 60, t + d + 60].filter((x) => x !== t + d && x < 1440).map(digital), { hint: '60 minuten = 1 uur.', explain: `${digital(t)} + ${d} min = ${digital(t + d)}.`, visual: '🎬' }), check: { fmt: 'digi', expr: `${t}+${d}` } }; }),
  T('verhaal-bus', (r, L) => { const t = tijd(r, Math.max(2, L) as Level); const d = pick(r, [5, 10, 15]); return { q: mc(r, `De bus komt om ${W(t)}. ${name(r)} is ${d} minuten te vroeg aan de halte. Hoe laat is het dan?`, W(norm(t - d) || 720), klokDis(t - d), { hint: 'Te vroeg = vóór die tijd.', explain: `${W(t)} − ${d} min = ${W(norm(t - d) || 720)}.`, visual: '🚌' }), check: kChk(`${t}-${d}`) }; }),
  T('verhaal-zwemles', (r, L) => { const t = tijd24(r, L); const d = pick(r, [30, 40, 45, 50, 60]); return { q: inp(`De zwemles begint om ${digital(t)} en eindigt om ${digital(t + d)}. Hoeveel minuten duurt de les?`, d, { hint: 'Tel van het begin tot het einde.', explain: `${d} minuten.`, visual: '🏊' }), check: check(`${t + d}-${t}`) }; }),
  T('verhaal-slapen', (r) => { const bed = int(r, 19, 21); const up = int(r, 6, 8); const w = name(r); return { q: inp(`${w} gaat slapen om ${bed}:00 en staat op om ${up}:00. Hoeveel uur slaapt ${w}?`, 24 - bed + up, { hint: 'Tel eerst tot middernacht (24 uur), dan verder.', explain: `${24 - bed} uur tot middernacht + ${up} uur = ${24 - bed + up} uur.`, visual: '😴' }), check: check(`24-${bed}+${up}`) }; }),
  T('kwartieren', (r) => { const n = int(r, 1, 8); return { q: inp(n === 1 ? 'Hoeveel minuten is één kwartier?' : `Hoeveel minuten zijn ${n} kwartieren?`, 15 * n, { hint: 'Een kwartier = 15 minuten.', explain: `${n} × 15 = ${15 * n} minuten.` }), check: check(`15*${n}`) }; }),
  T('uren-minuten', (r) => { const n = int(r, 2, 10); return { q: inp(`Hoeveel minuten zijn ${n} uur?`, 60 * n, { hint: '1 uur = 60 minuten.', explain: `${n} × 60 = ${60 * n}.` }), check: check(`60*${n}`) }; }),
  T('minuten-uren', (r) => { const n = int(r, 2, 10); return { q: inp(`${60 * n} minuten = ? uur`, n, { hint: 'Hoeveel keer 60?', explain: `${60 * n} : 60 = ${n} uur.` }), check: check(`${60 * n}/60`) }; }),
  T('twee-uur-later', (r, L) => { const t = tijd(r, L); const d = int(r, 2, 5); return { q: mc(r, `Het is ${W(t)}. Hoe laat is het ${d} uur later?`, W(norm(t + 60 * d) || 720), klokDis(t + 60 * d), { hint: 'Enkel de kleine wijzer schuift op.', explain: `${W(t)} + ${d} uur = ${W(norm(t + 60 * d) || 720)}.` }), check: kChk(`${t}+${60 * d}`) }; }),
  T('digitaal-later', (r, L) => { const t = tijd24(r, Math.max(3, L) as Level); const d = 5 * int(r, 2, 9); return { q: inp(`Het is ${digital(t)}. Hoe laat is het ${d} minuten later? Typ zoals 14:05.`, digital(t + d), { hint: 'Kom je over 60 minuten? Dan komt er een uur bij.', explain: `${digital(t)} + ${d} min = ${digital(t + d)}.` }, 'text'), check: { fmt: 'digi', expr: `${t}+${d}` } }; }),
  T('namiddag-24u', (r, L) => { const t = int(r, 13, 21) * 60 + pick(r, STEP[L]); return { q: inp(`Welk uur is ${digital(t)} op een wijzerklok? (Enkel het uur)`, Math.floor(t / 60) - 12, { hint: 'Trek 12 af van het uur.', explain: `${Math.floor(t / 60)} − 12 = ${Math.floor(t / 60) - 12}.` }), check: check(`(${t}-${t}%60)/60-12`) }; }),
  T('halve-uren', (r) => { const n = int(r, 1, 6); return { q: inp(`Hoeveel halve uren zitten er in ${n} uur?`, 2 * n, { hint: 'In 1 uur zitten 2 halve uren.', explain: `${n} × 2 = ${2 * n}.` }), check: check(`2*${n}`) }; }),
  T('seconden', (r) => { const n = int(r, 1, 10); return { q: inp(n === 1 ? 'Hoeveel seconden is 1 minuut?' : `Hoeveel seconden zijn ${n} minuten?`, 60 * n, { hint: '1 minuut = 60 seconden.', explain: `${n} × 60 = ${60 * n}.` }), check: check(`60*${n}`) }; }),
  T('wekker-voor', (r, L) => { const t = tijd(r, Math.max(3, L) as Level); const d = pick(r, [5, 10]); return { q: mc(r, `Deze wekker loopt ${d} minuten voor. Hoe laat is het echt?`, W(norm(t - d) || 720), klokDis(t - d), { hint: 'Voorlopen = de klok toont te laat. Trek af.', explain: `${W(t)} − ${d} min = ${W(norm(t - d) || 720)}.`, visual: `clock:${hh(t)}:${mm(t)}` }), check: kChk(`${t}-${d}`) }; }),
  T('van-klok-tot', (r, L) => { const t = tijd(r, L); const d = delta(L) * int(r, 1, 4); const t2 = norm(t + d) || 720; return { q: inp(`Hoeveel minuten duurt het van deze tijd tot ${W(t2)}?`, d, { hint: 'Tel per 5 minuten verder.', explain: `Van ${W(t)} tot ${W(t2)} is ${d} minuten.`, visual: `clock:${hh(t)}:${mm(t)}` }), check: check(`(${t2}-${t}+720)%720`) }; }),
  T('verhaal-school', (r, L) => { const t = 8 * 60 + pick(r, [15, 25, 30]); const d = delta(L) * int(r, 2, 6); return { q: mc(r, `De school begint om ${W(t)}. De eerste speeltijd begint ${d} minuten later. Hoe laat is dat?`, W(t + d), klokDis(t + d), { hint: 'Tel de minuten erbij.', explain: `${W(t)} + ${d} min = ${W(t + d)}.`, visual: '🏫' }), check: kChk(`${t}+${d}`) }; }),
  T('verhaal-oven', (r, L) => { const t = tijd24(r, L); const d = pick(r, [20, 25, 35, 40]); return { q: inp(`De taart gaat om ${digital(t)} in de oven en moet ${d} minuten bakken. Hoe laat haal je ze eruit? Typ zoals 15:40.`, digital(t + d), { hint: 'Tel de minuten erbij.', explain: `${digital(t)} + ${d} = ${digital(t + d)}.`, visual: '🎂' }, 'text'), check: { fmt: 'digi', expr: `${t}+${d}` } }; }),
  T('vergelijk-duur', (r) => { const a = pick(r, [15, 30, 45, 60, 90]); const b = pick(r, [1, 2]); return { q: fixed(`Welk teken past? ${a} minuten … ${b} uur`, signOf(a - 60 * b), ['<', '=', '>'], { hint: '1 uur = 60 minuten.', explain: `${b} uur = ${60 * b} minuten.` }), check: check(`${a}-60*${b}`, 'cmp') }; })
];

export const KLOKLEZEN: Topic = {
  id: 'rek-klok',
  subject: 'rekenen',
  title: 'Kloklezen',
  goal: 'bank-rek-klok',
  grades: [2, 4],
  periods: [1, 3],
  intro: 'Kloklezen: de grote wijzer toont de minuten, de kleine wijzer het uur. Kwart over, half, kwart voor!',
  levels: { 1: 'uur en half uur', 2: '+ kwart over en kwart voor', 3: 'per 5 minuten', 4: '+ digitaal (24 uur)', 5: 'tijdsduur en rekenen met tijd' },
  maxNumber: 1440,
  needsReview: false,
  templates: KLOK
};

// ───────────────────────── Kalender ─────────────────────────
export const DAGEN = ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'];
export const MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
/** Dagen per maand in een gewoon jaar (geen schrikkeljaar). Getest tegen Date. */
export const MAANDDAGEN = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const dagNa = (d: number, n: number) => DAGEN[(((d + n) % 7) + 7) % 7];
const H_CAL = 'Zeg de dagen van de week of de maanden op.';
/** Datum (dag, maand-index) en het aantal dagen dat erbij mag zonder de maand te verlaten (niveau ≤ 3). */
function datum(r: Rand, L: Level): { d: number; m: number } {
  const m = int(r, 0, 11);
  return { d: int(r, 1, L <= 3 ? Math.min(20, MAANDDAGEN[m]) : MAANDDAGEN[m]), m };
}
const dstr = (x: { d: number; m: number }) => `${x.d} ${MAANDEN[x.m]}`;
function addDays(x: { d: number; m: number }, n: number): { d: number; m: number } {
  let d = x.d + n, m = x.m;
  while (d > MAANDDAGEN[m]) { d -= MAANDDAGEN[m]; m = (m + 1) % 12; }
  while (d < 1) { m = (m + 11) % 12; d += MAANDDAGEN[m]; }
  return { d, m };
}
const SEIZOEN: Record<number, string> = { 0: 'winter', 1: 'winter', 3: 'lente', 4: 'lente', 6: 'zomer', 7: 'zomer', 9: 'herfst', 10: 'herfst' };

const KALENDER: Template[] = [
  T('dagen-in-maand', (r) => { const m = int(r, 0, 11); return { q: inp(`Hoeveel dagen heeft ${MAANDEN[m]} (in een gewoon jaar)?`, MAANDDAGEN[m], { hint: 'Tel op je knokkels: een knokkel = 31 dagen.', explain: `${MAANDEN[m]} heeft ${MAANDDAGEN[m]} dagen.` }), check: { fmt: 'n', expr: String(MAANDDAGEN[m]), ref: `maanddagen:${m}` } }; }),
  T('maand-na', (r) => { const m = int(r, 0, 11); return { q: mc(r, `Welke maand komt na ${MAANDEN[m]}?`, MAANDEN[(m + 1) % 12], [MAANDEN[(m + 11) % 12], MAANDEN[(m + 2) % 12], MAANDEN[(m + 6) % 12]], { hint: H_CAL, explain: `Na ${MAANDEN[m]} komt ${MAANDEN[(m + 1) % 12]}.` }), check: { fmt: 'maand', expr: `${m + 1}+1` } }; }),
  T('maand-voor', (r) => { const m = int(r, 0, 11); return { q: mc(r, `Welke maand komt vóór ${MAANDEN[m]}?`, MAANDEN[(m + 11) % 12], [MAANDEN[(m + 1) % 12], MAANDEN[(m + 10) % 12], MAANDEN[(m + 5) % 12]], { hint: H_CAL, explain: `Vóór ${MAANDEN[m]} komt ${MAANDEN[(m + 11) % 12]}.` }), check: { fmt: 'maand', expr: `${m + 1}-1` } }; }),
  T('hoeveelste-maand', (r) => { const m = int(r, 0, 11); return { q: inp(`De hoeveelste maand van het jaar is ${MAANDEN[m]}?`, m + 1, { hint: 'Januari is de eerste.', explain: `${MAANDEN[m]} is maand ${m + 1}.` }), check: { fmt: 'n', expr: String(m + 1), ref: `maand:${MAANDEN[m]}` } }; }),
  T('dag-na', (r) => { const d = int(r, 0, 6); return { q: mc(r, `Welke dag komt na ${DAGEN[d]}?`, dagNa(d, 1), [dagNa(d, -1), dagNa(d, 2), dagNa(d, 3)], { hint: H_CAL, explain: `Na ${DAGEN[d]} komt ${dagNa(d, 1)}.` }), check: { fmt: 'dag', expr: `${d}+1` } }; }),
  T('dag-voor', (r) => { const d = int(r, 0, 6); return { q: mc(r, `Welke dag komt vóór ${DAGEN[d]}?`, dagNa(d, -1), [dagNa(d, 1), dagNa(d, -2), dagNa(d, 3)], { hint: H_CAL, explain: `Vóór ${DAGEN[d]} komt ${dagNa(d, -1)}.` }), check: { fmt: 'dag', expr: `${d}-1` } }; }),
  T('overmorgen', (r) => { const d = int(r, 0, 6); return { q: mc(r, `Vandaag is het ${DAGEN[d]}. Welke dag is het overmorgen?`, dagNa(d, 2), [dagNa(d, 1), dagNa(d, -2), dagNa(d, 3)], { hint: 'Overmorgen = 2 dagen later.', explain: `${DAGEN[d]} + 2 dagen = ${dagNa(d, 2)}.` }), check: { fmt: 'dag', expr: `${d}+2` } }; }),
  T('eergisteren', (r) => { const d = int(r, 0, 6); return { q: mc(r, `Vandaag is het ${DAGEN[d]}. Welke dag was het eergisteren?`, dagNa(d, -2), [dagNa(d, -1), dagNa(d, 2), dagNa(d, -3)], { hint: 'Eergisteren = 2 dagen geleden.', explain: `${DAGEN[d]} − 2 dagen = ${dagNa(d, -2)}.` }), check: { fmt: 'dag', expr: `${d}-2` } }; }),
  T('over-n-dagen', (r, L) => { const d = int(r, 0, 6); const n = int(r, 3, L <= 2 ? 7 : 20); return { q: mc(r, `Vandaag is het ${DAGEN[d]}. Welke dag is het over ${n} dagen?`, dagNa(d, n), [dagNa(d, n + 1), dagNa(d, n - 1), dagNa(d, n + 3)], { hint: 'Na 7 dagen is het weer dezelfde dag.', explain: `${n} dagen later is het ${dagNa(d, n)}.` }), check: { fmt: 'dag', expr: `${d}+${n}` } }; }),
  T('weken-dagen', (r) => { const n = int(r, 2, 10); return { q: inp(`Hoeveel dagen zijn ${n} weken?`, 7 * n, { hint: 'Een week = 7 dagen.', explain: `${n} × 7 = ${7 * n}.` }), check: check(`7*${n}`) }; }),
  T('dagen-weken', (r) => { const n = int(r, 2, 10); return { q: inp(`${7 * n} dagen = ? weken`, n, { hint: 'Deel door 7.', explain: `${7 * n} : 7 = ${n}.` }), check: check(`${7 * n}/7`) }; }),
  T('maanden-jaren', (r) => { const n = int(r, 2, 5); return { q: inp(`Hoeveel maanden zijn ${n} jaar?`, 12 * n, { hint: 'Een jaar = 12 maanden.', explain: `${n} × 12 = ${12 * n}.` }), check: check(`12*${n}`) }; }),
  T('seizoen', (r) => { const m = pick(r, [0, 1, 3, 4, 6, 7, 9, 10]); return { q: mc(r, `In welk seizoen valt ${MAANDEN[m]} bij ons?`, SEIZOEN[m], ['winter', 'lente', 'zomer', 'herfst'], { hint: 'Denk aan het weer en de natuur in die maand.', explain: `${MAANDEN[m]} hoort bij de ${SEIZOEN[m]}.` }), check: { fmt: 'data', ref: `seizoen:${m}` } }; }),
  T('datum-later', (r, L) => { const x = datum(r, L); const n = int(r, 2, L <= 3 ? 9 : 20); const y = addDays(x, n); return { q: mc(r, `Vandaag is het ${dstr(x)}. Welke datum is het over ${n} dagen?`, dstr(y), [addDays(x, n + 1), addDays(x, n - 1), addDays(x, n + 7)].map(dstr), { hint: 'Tel verder op de kalender. Let op het einde van de maand.', explain: `${dstr(x)} + ${n} dagen = ${dstr(y)}.` }), check: { fmt: 'datum', expr: String(n), unit: dstr(x) } }; }),
  T('datum-eerder', (r, L) => { const x = datum(r, L); const n = int(r, 2, L <= 3 ? Math.max(2, x.d - 1) : 15); const y = addDays(x, -n); return { q: mc(r, `Vandaag is het ${dstr(x)}. Welke datum was het ${n} dagen geleden?`, dstr(y), [addDays(x, -n + 1), addDays(x, -n - 1), addDays(x, -n - 7)].map(dstr), { hint: 'Tel terug op de kalender.', explain: `${dstr(x)} − ${n} dagen = ${dstr(y)}.` }), check: { fmt: 'datum', expr: String(-n), unit: dstr(x) } }; }),
  T('dagen-tussen', (r) => { const m = int(r, 0, 11); const a = int(r, 1, 14); const b = int(r, a + 2, MAANDDAGEN[m]); return { q: inp(`Hoeveel dagen is het van ${a} ${MAANDEN[m]} tot ${b} ${MAANDEN[m]}?`, b - a, { hint: 'Trek de dagen van elkaar af.', explain: `${b} − ${a} = ${b - a} dagen.` }), check: check(`${b}-${a}`) }; }),
  T('verjaardag', (r) => { const m = int(r, 0, 11); const a = int(r, 1, 10); const b = int(r, a + 2, Math.min(MAANDDAGEN[m], a + 20)); return { q: inp(`${name(r)} verjaart op ${b} ${MAANDEN[m]}. Vandaag is het ${a} ${MAANDEN[m]}. Over hoeveel dagen is het feest?`, b - a, { hint: 'Tel de dagen tot de verjaardag.', explain: `${b} − ${a} = ${b - a} dagen.`, visual: '🎂' }), check: check(`${b}-${a}`) }; }),
  T('kalenderblad', (r) => { const first = int(r, 0, 6); const day = int(r, 2, 28); return { q: mc(r, `De 1ste van de maand is een ${DAGEN[first]}. Welke dag is de ${day}de?`, dagNa(first, day - 1), [dagNa(first, day), dagNa(first, day - 2), dagNa(first, day + 2)], { hint: 'De 8ste, 15de, 22ste en 29ste zijn dezelfde dag als de 1ste.', explain: `De ${day}de is ${nw(day - 1, 'dag', 'dagen')} na de 1ste: ${dagNa(first, day - 1)}.` }), check: { fmt: 'dag', expr: `${first}+${day}-1` } }; }),
  T('jaar-dagen', (r) => { const sch = r() < 0.5; return { q: inp(sch ? 'Hoeveel dagen heeft februari in een schrikkeljaar?' : 'Hoeveel dagen heeft een gewoon jaar?', sch ? 29 : 365, { hint: sch ? 'Eén dag meer dan gewoonlijk.' : 'Iets meer dan 52 weken.', explain: sch ? 'In een schrikkeljaar heeft februari 29 dagen.' : 'Een gewoon jaar heeft 365 dagen.' }), check: { fmt: 'n', expr: sch ? '28+1' : '31*7+30*4+28', ref: 'jaar' } }; }),
  T('duur-uren', (r) => { const a = int(r, 8, 12); const b = int(r, a + 2, 18); return { q: inp(`Een schooluitstap duurt van ${a} uur tot ${b} uur. Hoeveel uur is dat?`, b - a, { hint: 'Tel de uren.', explain: `${b} − ${a} = ${b - a} uur.`, visual: '🚌' }), check: check(`${b}-${a}`) }; }),
  T('leeftijd', (r) => { const y = 2027; const by = int(r, 1950, 1975); return { q: inp(`Opa is geboren in ${by}. Hoe oud wordt hij in ${y}?`, y - by, { hint: 'Trek het geboortejaar af van het jaar.', explain: `${y} − ${by} = ${y - by} jaar.`, visual: '👴' }), check: check(`${y}-${by}`) }; }),
  T('ordenen-dagen', (r) => { const ds = sample(r, [0, 1, 2, 3, 4, 5, 6], 4).sort((a, b) => a - b).map((d) => DAGEN[d]); return { q: ord(r, 'Leg de dagen in de juiste volgorde (vanaf maandag).', ds, { hint: H_CAL, explain: ds.join(', ') + '.' }), check: { fmt: 'order', unit: 'dag' } }; }),
  T('ordenen-maanden', (r) => { const ms = sample(r, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], 4).sort((a, b) => a - b).map((m) => MAANDEN[m]); return { q: ord(r, 'Leg de maanden in de juiste volgorde (vanaf januari).', ms, { hint: H_CAL, explain: ms.join(', ') + '.' }), check: { fmt: 'order', unit: 'maand' } }; }),
  T('weekend', (r) => { const d = int(r, 0, 6); return { q: yesNo(`Is ${DAGEN[d]} een weekenddag?`, d >= 5, { hint: 'Het weekend is zaterdag en zondag.', explain: d >= 5 ? `Ja, ${DAGEN[d]} is weekend.` : `Nee, ${DAGEN[d]} is een weekdag.` }), check: check(`${d}>4`, 'bool') }; }),
  T('schooldagen', (r) => { const n = int(r, 1, 6); return { q: inp(`Hoeveel schooldagen (maandag tot vrijdag) zijn er in ${n} gewone weken?`.replace('1 gewone weken', '1 gewone week'), 5 * n, { hint: 'Elke week heeft 5 schooldagen.', explain: `${n} × 5 = ${5 * n}.` }), check: check(`5*${n}`) }; }),
  T('vakantie-weken', (r) => { const n = pick(r, [1, 2]); const naam = n === 1 ? pick(r, ['herfstvakantie', 'krokusvakantie']) : pick(r, ['kerstvakantie', 'paasvakantie']); return { q: inp(`De ${naam} duurt ${n === 1 ? 'één week' : 'twee weken'}. Hoeveel dagen is dat?`, 7 * n, { hint: 'Een week = 7 dagen.', explain: `${n} × 7 = ${7 * n} dagen.`, visual: '🏖️' }), check: check(`7*${n}`) }; }),
  T('n-maanden-later', (r) => { const m = int(r, 0, 11); const n = int(r, 2, 6); return { q: mc(r, `Welke maand is het ${n} maanden na ${MAANDEN[m]}?`, MAANDEN[(m + n) % 12], [MAANDEN[(m + n + 1) % 12], MAANDEN[(m + n + 11) % 12], MAANDEN[(m + 1) % 12]], { hint: 'Tel de maanden verder. Na december komt januari.', explain: `${n} maanden na ${MAANDEN[m]} is ${MAANDEN[(m + n) % 12]}.` }), check: { fmt: 'maand', expr: `${m + 1}+${n}` } }; }),
  T('na-laatste-dag', (r) => { const m = int(r, 0, 11); const x = { d: MAANDDAGEN[m], m }; const y = addDays(x, 1); return { q: mc(r, `Welke datum komt na ${dstr(x)}?`, dstr(y), [`1 ${MAANDEN[(m + 2) % 12]}`, `2 ${MAANDEN[(m + 1) % 12]}`, `1 ${MAANDEN[m]}`], { hint: `${MAANDEN[m]} heeft ${MAANDDAGEN[m]} dagen.`, explain: `Na ${dstr(x)} komt ${dstr(y)}.` }), check: { fmt: 'datum', expr: '1', unit: dstr(x) } }; }),
  T('vergelijk-duur', (r) => { const a = int(r, 6, 40); const b = int(r, 1, 6); return { q: fixed(`Welk teken past? ${a} dagen … ${nw(b, 'week', 'weken')}`, signOf(a - 7 * b), ['<', '=', '>'], { hint: '1 week = 7 dagen.', explain: `${nw(b, 'week', 'weken')} = ${7 * b} dagen.` }), check: check(`${a}-7*${b}`, 'cmp') }; }),
  T('dagen-tot-weekend', (r) => { const d = int(r, 0, 4); return { q: inp(`Vandaag is het ${DAGEN[d]}. Hoeveel nachtjes slapen nog tot zaterdag?`, 5 - d, { hint: 'Tel de dagen tot zaterdag.', explain: `Van ${DAGEN[d]} tot zaterdag: ${5 - d}.` }), check: check(`5-${d}`) }; })
];

export const KALENDERTOPIC: Topic = {
  id: 'rek-kalender',
  subject: 'rekenen',
  title: 'Kalender en tijdsduur',
  goal: 'bank-rek-kalender',
  grades: [2, 4],
  periods: [1, 3],
  intro: 'Dagen, weken, maanden en jaren. Met de kalender reken je uit hoe lang iets duurt.',
  levels: { 1: 'dagen en maanden', 2: 'weken en dagen', 3: 'datums binnen een maand', 4: 'datums over de maand heen', 5: 'alles door elkaar' },
  maxNumber: 3000,
  needsReview: false,
  templates: KALENDER
};

// ───────────────────────── Geld ─────────────────────────
/** Bedrag in cent per niveau. */
function bedrag(r: Rand, L: Level, max?: number): number {
  if (L === 1) return 100 * int(r, 1, Math.min(20, max ? Math.floor(max / 100) : 20));
  if (L === 2) return 100 * int(r, 1, max ? Math.floor(max / 100) : 100);
  if (L === 3) return 100 * int(r, 0, Math.min(19, max ? Math.floor(max / 100) - 1 : 19)) + pick(r, [10, 20, 50, 70, 80]);
  return int(r, 10, (max ?? 10000) - 1);
}
const H_GELD = 'Reken eerst de euro’s, dan de centen. 100 cent = 1 euro.';
const eDis = (r: Rand, c: number) => numDis(r, c, [c + 100, c - 100, c + 10, c - 10, c + 50]).map(euro);
const eChk = (expr: string): Check => ({ fmt: 'euro', expr });
const payWith = (c: number) => [500, 1000, 2000, 5000, 10000].find((n) => n > c) ?? 10000;

const GELD: Template[] = [
  T('munten-tellen', (r, L) => { const coins = L <= 2 ? [200, 100, 500, 1000] : [200, 100, 50, 20, 10, 5]; const xs = Array.from({ length: int(r, 3, 5) }, () => pick(r, coins)); const s = xs.reduce((a, b) => a + b, 0); return { q: mc(r, `Hoeveel geld is dat? ${xs.map(euroOrCent).join(' + ')}`, euro(s), eDis(r, s), { hint: H_GELD, explain: `Samen ${euro(s)}.` }), check: eChk(xs.join('+')) }; }),
  T('prijs-plus', (r, L) => { const a = bedrag(r, L, 5000), b = bedrag(r, L, 5000); return { q: mc(r, `Een boek kost ${euro(a)} en een pen ${euro(b)}. Hoeveel betaal je samen?`, euro(a + b), eDis(r, a + b), { hint: H_GELD, explain: `${euro(a)} + ${euro(b)} = ${euro(a + b)}.`, visual: '📘🖊️' }), check: eChk(`${a}+${b}`) }; }),
  T('teruggeven', (r, L) => { const c = bedrag(r, L, 5000); const p = payWith(c); return { q: mc(r, `Je betaalt ${euro(c)} met een briefje van ${euro(p)}. Hoeveel krijg je terug?`, euro(p - c), eDis(r, p - c), { hint: 'Tel verder van de prijs tot het briefje.', explain: `${euro(p)} − ${euro(c)} = ${euro(p - c)}.`, visual: '💶' }), check: eChk(`${p}-${c}`) }; }),
  T('vergelijk-prijs', (r, L) => { const a = bedrag(r, L), b = r() < 0.2 ? a : bedrag(r, L); return { q: fixed(`Welk teken past? ${euro(a)} … ${euro(b)}`, signOf(a - b), ['<', '=', '>'], { hint: 'Vergelijk eerst de euro’s.', explain: `${euro(a)} ${signOf(a - b)} ${euro(b)}.` }), check: check(`${a}-${b}`, 'cmp') }; }),
  T('duurste', (r, L) => { const s = new Set<number>(); while (s.size < 4) s.add(bedrag(r, L)); const xs = [...s]; return { q: mc(r, 'Welk speelgoed is het duurst?', euro(Math.max(...xs)), xs.map(euro), { hint: 'Kijk eerst naar de euro’s.', explain: `${euro(Math.max(...xs))} is het meest.`, visual: '🧸' }), check: { fmt: 'maxopt' } }; }),
  T('goedkoopste', (r, L) => { const s = new Set<number>(); while (s.size < 4) s.add(bedrag(r, L, 500)); const xs = [...s]; return { q: mc(r, 'Welk ijsje is het goedkoopst?', euro(Math.min(...xs)), xs.map(euro), { hint: 'Zoek het kleinste bedrag.', explain: `${euro(Math.min(...xs))} is het minst.`, visual: '🍦' }), check: { fmt: 'minopt' } }; }),
  T('cent-naar-euro', (r, L) => { const c = L <= 2 ? 100 * int(r, 1, 9) : int(r, 101, 999); return { q: mc(r, `${c} cent = ?`, euro(c), eDis(r, c), { hint: '100 cent = 1 euro.', explain: `${c} cent = ${euro(c)}.` }), check: eChk(String(c)) }; }),
  T('euro-naar-cent', (r, L) => { const c = L <= 2 ? 100 * int(r, 1, 9) : int(r, 101, 999); return { q: inp(`${euro(c)} = ? cent`, c, { hint: '1 euro = 100 cent.', explain: `${euro(c)} = ${c} cent.` }), check: check(String(c)) }; }),
  T('hoeveel-munten', (r) => { const coin = pick(r, [10, 20, 50, 200]); const n = int(r, 2, 10); return { q: inp(`Hoeveel munten van ${euroOrCent(coin)} heb je nodig voor ${euro(coin * n)}?`, n, { hint: 'Hoeveel keer past de munt in het bedrag?', explain: `${coin * n} : ${coin} = ${n}.`, visual: '🪙' }), check: check(`${coin * n}/${coin}`) }; }),
  T('genoeg', (r, L) => { const a = bedrag(r, L, 500), b = bedrag(r, L, 500); const have = 100 * int(r, Math.max(1, Math.floor((a + b) / 100) - 3), Math.ceil((a + b) / 100) + 3); return { q: yesNo(`Je hebt ${euro(have)}. Kan je een ijsje van ${euro(a)} en een drankje van ${euro(b)} kopen?`, a + b <= have, { hint: 'Tel de prijzen samen en vergelijk.', explain: `Samen ${euro(a + b)}. Je hebt ${euro(have)}.`, visual: '🍦🥤' }), check: check(`${a}+${b}<${have}+1`, 'bool') }; }),
  T('tekort', (r, L) => { const have = bedrag(r, L, 3000); const price = have + bedrag(r, L, 2000); return { q: mc(r, `Je hebt ${euro(have)}. Het spel kost ${euro(price)}. Hoeveel geld kom je tekort?`, euro(price - have), eDis(r, price - have), { hint: 'Zoek het verschil.', explain: `${euro(price)} − ${euro(have)} = ${euro(price - have)}.`, visual: '🎮' }), check: eChk(`${price}-${have}`) }; }),
  T('keer-prijs', (r, L) => { const p = bedrag(r, L, 1000); const n = int(r, 2, 5); return { q: mc(r, `Een strip kost ${euro(p)}. Hoeveel betaal je voor ${n} strips?`, euro(p * n), eDis(r, p * n), { hint: 'Prijs keer aantal.', explain: `${n} × ${euro(p)} = ${euro(p * n)}.`, visual: '📚' }), check: eChk(`${p}*${n}`) }; }),
  T('verdelen', (r, L) => { const n = int(r, 2, 5); const each = L <= 2 ? 100 * int(r, 1, 10) : 10 * int(r, 10, 99); return { q: mc(r, `${n} kinderen delen ${euro(each * n)} eerlijk. Hoeveel krijgt elk kind?`, euro(each), eDis(r, each), { hint: 'Eerlijk verdelen = delen.', explain: `${euro(each * n)} : ${n} = ${euro(each)}.` }), check: eChk(`${each * n}/${n}`) }; }),
  T('sparen', (r, L) => { const w = L <= 2 ? 100 * int(r, 1, 5) : 50 * int(r, 1, 9); const n = int(r, 3, 10); return { q: mc(r, `Je spaart elke week ${euro(w)}. Hoeveel heb je na ${n} weken?`, euro(w * n), eDis(r, w * n), { hint: 'Hoeveel keer spaar je?', explain: `${n} × ${euro(w)} = ${euro(w * n)}.`, visual: '🐷' }), check: eChk(`${w}*${n}`) }; }),
  T('briefjes', (r) => { const xs = sample(r, [500, 1000, 2000, 5000, 10000, 20000], 4); return { q: mc(r, 'Welk briefje is het meest waard?', euro(Math.max(...xs)), xs.map(euro), { hint: 'Kijk naar het getal op het briefje.', explain: `${euro(Math.max(...xs))} is het meest.`, visual: '💶' }), check: { fmt: 'maxopt' } }; }),
  T('bakker', (r, L) => { const p = L <= 2 ? 100 : pick(r, [40, 50, 60, 70, 80]); const n = int(r, 2, 8); return { q: mc(r, `Bij de bakker kost een pistolet ${euro(p)}. Hoeveel betaal je voor ${n} pistolets?`, euro(p * n), eDis(r, p * n), { hint: 'Prijs keer aantal.', explain: `${n} × ${euro(p)} = ${euro(p * n)}.`, visual: '🥖' }), check: eChk(`${p}*${n}`) }; }),
  T('markt', (r, L) => { const p = L <= 2 ? 100 * int(r, 1, 4) : 10 * int(r, 15, 45); const n = int(r, 2, 4); return { q: mc(r, `Op de markt kost 1 kg appels ${euro(p)}. Hoeveel kosten ${n} kg?`, euro(p * n), eDis(r, p * n), { hint: 'Zoveel keer de prijs van 1 kg.', explain: `${n} × ${euro(p)} = ${euro(p * n)}.`, visual: '🍎' }), check: eChk(`${p}*${n}`) }; }),
  T('zakgeld', (r) => { const w = 100 * int(r, 1, 5); return { q: mc(r, `Je krijgt ${euro(w)} zakgeld per week. Hoeveel is dat in 4 weken?`, euro(4 * w), eDis(r, 4 * w), { hint: '4 keer.', explain: `4 × ${euro(w)} = ${euro(4 * w)}.`, visual: '👛' }), check: eChk(`4*${w}`) }; }),
  T('kermis', (r) => { const p = pick(r, [150, 200, 250, 300]); const have = 100 * int(r, 5, 15); return { q: inp(`Een rit op de kermis kost ${euro(p)}. Je hebt ${euro(have)}. Hoeveel ritten kan je maken?`, Math.floor(have / p), { hint: 'Hoeveel keer past de prijs in je geld?', explain: `${Math.floor(have / p)} × ${euro(p)} = ${euro(Math.floor(have / p) * p)}, er blijft ${euro(have % p)} over.`, visual: '🎠' }), check: check(`(${have}-${have}%${p})/${p}`) }; }),
  T('ontbrekend', (r, L) => { const total = 100 * int(r, 2, L <= 2 ? 20 : 50); const a = L <= 2 ? 100 * int(r, 1, total / 100 - 1) : int(r, 10, total - 10); return { q: mc(r, `${euro(a)} + ? = ${euro(total)}`, euro(total - a), eDis(r, total - a), { hint: 'Tel verder tot het grote bedrag.', explain: `${euro(total)} − ${euro(a)} = ${euro(total - a)}.` }), check: eChk(`${total}-${a}`) }; }),
  T('aanvullen-euro', (r) => { const c = 5 * int(r, 1, 19); return { q: inp(`Je hebt ${c} cent. Hoeveel cent heb je nog nodig voor 1 euro?`, 100 - c, { hint: '1 euro = 100 cent.', explain: `100 − ${c} = ${100 - c} cent.` }), check: check(`100-${c}`) }; }),
  T('afronden', (r) => { let c = int(r, 2, 49) * 100 + pick(r, [5, 10, 20, 80, 90, 95, 99, 30, 70]); if (c % 100 === 50) c += 5; const a = Math.floor((c + 50) / 100) * 100; return { q: mc(r, `${euro(c)} is ongeveer …`, euro(a), [a + 100, a - 100, a + 200].filter((x) => x > 0).map(euro), { hint: 'Rond af op een hele euro.', explain: `${euro(c)} ≈ ${euro(a)}.` }), check: eChk(`(${c}+50)-(${c}+50)%100`) }; }),
  T('kassabon', (r, L) => { const items = sample(r, ['melk', 'brood', 'kaas', 'appels', 'yoghurt', 'eieren'], 3).map((n) => ({ n, p: L <= 2 ? 100 * int(r, 1, 5) : 10 * int(r, 5, 60) })); const s = items.reduce((a, b) => a + b.p, 0); return { q: mc(r, 'Hoeveel moet je betalen?', euro(s), eDis(r, s), { hint: 'Tel alle prijzen op.', explain: `Samen ${euro(s)}.`, visual: items.map((x) => `${x.n.padEnd(8)} ${euro(x.p)}`).join('\n') }), check: eChk(items.map((x) => x.p).join('+')) }; }),
  T('kassabon-terug', (r, L) => { const items = sample(r, ['schrift', 'gom', 'potlood', 'lat'], 2).map((n) => ({ n, p: L <= 2 ? 100 * int(r, 1, 4) : 10 * int(r, 5, 40) })); const s = items.reduce((a, b) => a + b.p, 0); const pay = payWith(s); return { q: mc(r, `Je betaalt met ${euro(pay)}. Hoeveel krijg je terug?`, euro(pay - s), eDis(r, pay - s), { hint: 'Eerst optellen, dan het verschil.', explain: `${euro(pay)} − ${euro(s)} = ${euro(pay - s)}.`, visual: items.map((x) => `${x.n.padEnd(8)} ${euro(x.p)}`).join('\n') }), check: eChk(`${pay}-(${items.map((x) => x.p).join('+')})`) }; }),
  T('korting', (r, L) => { const p = 100 * int(r, 10, 50); const k = L <= 2 ? 100 * int(r, 1, 5) : 50 * int(r, 1, 9); return { q: mc(r, `Een bal kost ${euro(p)}. Je krijgt ${euro(k)} korting. Hoeveel betaal je?`, euro(p - k), eDis(r, p - k), { hint: 'Korting = minder betalen.', explain: `${euro(p)} − ${euro(k)} = ${euro(p - k)}.`, visual: '⚽' }), check: eChk(`${p}-${k}`) }; }),
  T('briefjes-tellen', (r) => { const a = int(r, 1, 4), b = int(r, 1, 4); return { q: mc(r, `Je hebt ${a} briefje${a > 1 ? 's' : ''} van € 10 en ${b} briefje${b > 1 ? 's' : ''} van € 5. Hoeveel geld is dat?`, euro(a * 1000 + b * 500), eDis(r, a * 1000 + b * 500), { hint: 'Tel eerst de briefjes van 10.', explain: `${a} × € 10 + ${b} × € 5 = ${euro(a * 1000 + b * 500)}.` }), check: eChk(`${a}*1000+${b}*500`) }; }),
  T('spaarpot-munten', (r) => { const a = int(r, 1, 6), b = int(r, 1, 6); return { q: mc(r, `In je spaarpot zitten ${nw(a, 'munt', 'munten')} van € 2 en ${nw(b, 'munt', 'munten')} van 20 cent. Hoeveel is dat?`, euro(a * 200 + b * 20), eDis(r, a * 200 + b * 20), { hint: 'Reken elke soort apart.', explain: `${euro(a * 200)} + ${euro(b * 20)} = ${euro(a * 200 + b * 20)}.`, visual: '🐷' }), check: eChk(`${a}*200+${b}*20`) }; }),
  T('ticket', (r, L) => { const ad = 100 * int(r, 5, 12), ki = 100 * int(r, 2, 4) + (L >= 3 ? 50 : 0); const na = int(r, 1, 2), nk = int(r, 1, 3); const s = na * ad + nk * ki; return { q: mc(r, `In de zoo kost een volwassene ${euro(ad)} en een kind ${euro(ki)}. Hoeveel betalen ${na} volwassene${na > 1 ? 'n' : ''} en ${nk} kind${nk > 1 ? 'eren' : ''}?`, euro(s), eDis(r, s), { hint: 'Reken eerst de volwassenen, dan de kinderen.', explain: `${na} × ${euro(ad)} + ${nk} × ${euro(ki)} = ${euro(s)}.`, visual: '🦒' }), check: eChk(`${na}*${ad}+${nk}*${ki}`) }; }),
  T('drankjes-terug', (r, L) => { const p = L <= 2 ? 100 * int(r, 1, 3) : 10 * int(r, 8, 30); const n = int(r, 2, 4); const pay = payWith(p * n); return { q: mc(r, `Je koopt ${n} drankjes van ${euro(p)} en betaalt met ${euro(pay)}. Hoeveel krijg je terug?`, euro(pay - p * n), eDis(r, pay - p * n), { hint: 'Eerst de prijs van alle drankjes, dan het wisselgeld.', explain: `${n} × ${euro(p)} = ${euro(p * n)}. ${euro(pay)} − ${euro(p * n)} = ${euro(pay - p * n)}.`, visual: '🥤' }), check: eChk(`${pay}-${p}*${n}`) }; }),
  T('cent-erbij', (r, L) => { const a = bedrag(r, L, 2000); const c = 10 * int(r, 1, 9); return { q: mc(r, `${euro(a)} + ${c} cent = ?`, euro(a + c), eDis(r, a + c), { hint: 'Tel de centen bij de centen.', explain: `${euro(a)} + ${c} cent = ${euro(a + c)}.` }), check: eChk(`${a}+${c}`) }; }),
  T('klopt-wisselgeld', (r, L) => { const c = bedrag(r, L, 2000); const p = payWith(c); const shown = r() < 0.5 ? p - c : p - c + 100; return { q: yesNo(`Je betaalt ${euro(c)} met ${euro(p)}. De verkoper geeft ${euro(shown)} terug. Klopt dat?`, shown === p - c, { hint: 'Reken zelf het wisselgeld uit.', explain: `Je krijgt ${euro(p - c)} terug.` }), check: check(`(${p}-${c})==${shown}`, 'bool') }; })
];
function euroOrCent(c: number): string {
  return c >= 100 ? euro(c) : `${c} cent`;
}

export const GELDTOPIC: Topic = {
  id: 'rek-geld',
  subject: 'rekenen',
  title: 'Rekenen met geld',
  goal: 'bank-rek-geld',
  grades: [2, 4],
  periods: [1, 3],
  intro: 'Rekenen met euro en cent. 1 euro = 100 cent. Bij teruggeven tel je verder vanaf de prijs.',
  levels: { 1: 'hele euro tot € 20', 2: 'hele euro tot € 100', 3: 'euro en ronde centen tot € 20', 4: 'euro en cent tot € 100', 5: 'teruggeven en meerdere stappen' },
  maxNumber: 20000,
  needsReview: false,
  templates: GELD
};
