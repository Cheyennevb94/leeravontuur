// Tabellen en grafieken, en vraagstukken (meerdere stappen).
import { check, digital, euro, inp, int, mc, name, numDis, pick, T, twoNames, yesNo, nw, type Rand } from '../util';
import type { Level, Template, Topic } from '../types';

// ───────────────────────── Tabellen en grafieken ─────────────────────────
type Chart = 'tabel' | 'staaf' | 'picto';
interface Ctx { id: string; title: string; cats: string[]; unit: string; chart: Chart; icon: string }
const CONTEXTS: Ctx[] = [
  { id: 'fruit', title: 'Lievelingsfruit in de klas', cats: ['appel', 'banaan', 'peer', 'kiwi'], unit: 'kinderen', chart: 'staaf', icon: '🍎' },
  { id: 'huisdieren', title: 'Huisdieren van de kinderen', cats: ['hond', 'kat', 'konijn', 'vis'], unit: 'kinderen', chart: 'tabel', icon: '🐶' },
  { id: 'weer', title: 'Het weer in maart', cats: ['zon', 'regen', 'wolken', 'wind'], unit: 'dagen', chart: 'picto', icon: '🔵' },
  { id: 'boeken', title: 'Gelezen boeken deze maand', cats: ['Lotte', 'Noah', 'Amira', 'Jules'], unit: 'boeken', chart: 'staaf', icon: '📚' },
  { id: 'doelpunten', title: 'Doelpunten van de spelers', cats: ['Finn', 'Mila', 'Rayan', 'Fien'], unit: 'doelpunten', chart: 'tabel', icon: '⚽' },
  { id: 'vervoer', title: 'Zo komen we naar school', cats: ['fiets', 'te voet', 'auto', 'bus'], unit: 'kinderen', chart: 'picto', icon: '🧒' },
  { id: 'kleur', title: 'Lievelingskleur', cats: ['rood', 'blauw', 'groen', 'geel'], unit: 'kinderen', chart: 'staaf', icon: '🎨' },
  { id: 'wafels', title: 'Verkochte wafels op het schoolfeest', cats: ['vrijdag', 'zaterdag', 'zondag'], unit: 'wafels', chart: 'tabel', icon: '🧇' },
  { id: 'vogels', title: 'Vogels geteld in de tuin', cats: ['merel', 'mus', 'mees', 'duif'], unit: 'vogels', chart: 'picto', icon: '🐦' },
  { id: 'sport', title: 'Lievelingssport', cats: ['zwemmen', 'voetbal', 'dansen', 'turnen'], unit: 'kinderen', chart: 'staaf', icon: '🏅' },
  { id: 'seizoen', title: 'Verjaardagen per seizoen', cats: ['lente', 'zomer', 'herfst', 'winter'], unit: 'kinderen', chart: 'tabel', icon: '🎂' },
  { id: 'ijs', title: 'Verkochte ijsjes per smaak', cats: ['vanille', 'chocolade', 'aardbei', 'citroen'], unit: 'ijsjes', chart: 'picto', icon: '🍦' }
];
/** Waarden per niveau; bij een pictogram een veelvoud van de schaal. */
function values(r: Rand, L: Level, n: number, chart: Chart): { vals: number[]; scale: number } {
  const scale = chart === 'picto' ? (L <= 2 ? 1 : L <= 4 ? 2 : 5) : 1;
  const max = chart === 'staaf' ? (L <= 2 ? 10 : 15) : L <= 1 ? 10 : L <= 3 ? 30 : 100;
  const out = new Set<number>();
  while (out.size < n) out.add(scale * int(r, 1, Math.floor(max / scale)));
  return { vals: [...out], scale };
}
function draw(c: Ctx, vals: number[], scale: number): string {
  const w = Math.max(...c.cats.map((x) => x.length));
  if (c.chart === 'tabel') return `${c.title}\n${c.cats.map((x, i) => `${x.padEnd(w)} │ ${vals[i]}`).join('\n')}`;
  if (c.chart === 'staaf') return `${c.title}\n${c.cats.map((x, i) => `${x.padEnd(w)} ${'■'.repeat(vals[i])}`).join('\n')}`;
  return `${c.title}  (${c.icon} = ${scale})\n${c.cats.map((x, i) => `${x.padEnd(w)} ${c.icon.repeat(vals[i] / scale)}`).join('\n')}`;
}
type QT = 'hoeveel' | 'meeste' | 'minste' | 'verschil' | 'totaal' | 'meer-dan' | 'klopt';
const QTS: QT[] = ['hoeveel', 'meeste', 'minste', 'verschil', 'totaal', 'meer-dan', 'klopt'];
const H_CHART = 'Lees goed: bij een pictogram is één prentje soms meer dan 1 waard.';

function chartT(c: Ctx, qt: QT): Template {
  return T(`${c.id}-${qt}`, (r, L) => {
    const { vals, scale } = values(r, L, c.cats.length, c.chart);
    const visual = draw(c, vals, scale);
    const i = int(r, 0, c.cats.length - 1);
    let j = int(r, 0, c.cats.length - 2); if (j >= i) j++;
    const x = { hint: H_CHART, visual };
    switch (qt) {
      case 'hoeveel': return { q: inp(`Hoeveel ${c.unit}: ${c.cats[i]}?`, vals[i], { ...x, explain: `Bij ${c.cats[i]} staat ${vals[i]}.` }), check: check(c.chart === 'picto' ? `${vals[i] / scale}*${scale}` : String(vals[i])) };
      case 'meeste': { const k = vals.indexOf(Math.max(...vals)); return { q: mc(r, 'Wat komt het meest voor?', c.cats[k], c.cats, { ...x, explain: `${c.cats[k]}: ${vals[k]}.` }), check: { fmt: 'data', ref: `gmax:${JSON.stringify({ cats: c.cats, vals })}` } }; }
      case 'minste': { const k = vals.indexOf(Math.min(...vals)); return { q: mc(r, 'Wat komt het minst voor?', c.cats[k], c.cats, { ...x, explain: `${c.cats[k]}: ${vals[k]}.` }), check: { fmt: 'data', ref: `gmin:${JSON.stringify({ cats: c.cats, vals })}` } }; }
      case 'verschil': { const [a, b] = vals[i] > vals[j] ? [i, j] : [j, i]; return { q: inp(`Hoeveel ${c.unit} meer bij ${c.cats[a]} dan bij ${c.cats[b]}?`, vals[a] - vals[b], { ...x, explain: `${vals[a]} − ${vals[b]} = ${vals[a] - vals[b]}.` }), check: check(`${vals[a]}-${vals[b]}`) }; }
      case 'totaal': return { q: inp(`Hoeveel ${c.unit} zijn er in totaal?`, vals.reduce((p, q) => p + q, 0), { ...x, explain: `${vals.join(' + ')} = ${vals.reduce((p, q) => p + q, 0)}.` }), check: check(vals.join('+')) };
      case 'meer-dan': { const lim = vals[i]; const n = vals.filter((v) => v > lim).length; return { q: inp(`Bij hoeveel ${c.chart === 'staaf' ? 'staven' : 'rijen'} is het meer dan ${lim}?`, n, { ...x, explain: `${n} keer meer dan ${lim}.` }), check: check(vals.map((v) => `(${v}>${lim})`).join('+')) }; }
      case 'klopt': return { q: yesNo(`Klopt het? Bij ${c.cats[i]} is het meer dan bij ${c.cats[j]}.`, vals[i] > vals[j], { ...x, explain: `${c.cats[i]}: ${vals[i]}, ${c.cats[j]}: ${vals[j]}.` }), check: check(`${vals[i]}>${vals[j]}`, 'bool') };
    }
  });
}
const CHART_TEMPLATES: Template[] = CONTEXTS.flatMap((c, ci) => [0, 1, 2].map((k) => chartT(c, QTS[(ci * 3 + k) % QTS.length])));

export const GRAFIEKEN: Topic = {
  id: 'rek-grafieken', subject: 'rekenen', title: 'Tabellen en grafieken', goal: 'bank-rek-grafieken', grades: [2, 4], periods: [2, 3],
  intro: 'In een tabel of grafiek lees je gegevens af. Kijk goed naar de titel en naar wat één prentje waard is.',
  levels: { 1: 'tot 10, één prentje = 1', 2: 'tot 10', 3: 'tot 30, prentje = 2', 4: 'tot 100', 5: 'tot 100, prentje = 5' },
  maxNumber: 1000, needsReview: false,
  templates: CHART_TEMPLATES
};

// ───────────────────────── Vraagstukken ─────────────────────────
const S = (L: Level, small: number, big: number) => (L <= 2 ? small : L <= 3 ? Math.round((small + big) / 2) : big);
const H_VS = 'Lees twee keer. Wat weet je? Wat zoek je? Reken in stapjes.';
type VS = (r: Rand, L: Level) => { text: string; v: number | string; expr: string; explain: string; visual: string; fmt?: 'euro' | 'digi'; choices?: string[] };
function vs(id: string, f: VS): Template {
  return T(id, (r, L) => {
    const s = f(r, L);
    if (s.fmt === 'euro' || s.fmt === 'digi') return { q: mc(r, s.text, String(s.v), s.choices ?? [], { hint: H_VS, explain: s.explain, visual: s.visual }), check: { fmt: s.fmt, expr: s.expr } };
    return { q: inp(s.text, s.v, { hint: H_VS, explain: s.explain, visual: s.visual }), check: check(s.expr) };
  });
}
const euroDis = (r: Rand, c: number) => numDis(r, c, [c + 100, c - 100, c + 10, c - 50]).map(euro);
const ceilDiv = (a: number, b: number) => Math.floor((a + b - 1) / b);

const VRAAG: Template[] = [
  vs('boodschappen', (r, L) => { const a = L <= 2 ? 100 * int(r, 1, 5) : 10 * int(r, 15, 60), b = L <= 2 ? 100 * int(r, 1, 4) : 10 * int(r, 10, 40); const pay = a + b < 1000 ? 1000 : 2000; return { text: `${name(r)} koopt een brood van ${euro(a)} en kaas van ${euro(b)}. Er wordt betaald met ${euro(pay)}. Hoeveel krijg je terug?`, v: euro(pay - a - b), expr: `${pay}-${a}-${b}`, explain: `${euro(a)} + ${euro(b)} = ${euro(a + b)}. ${euro(pay)} − ${euro(a + b)} = ${euro(pay - a - b)}.`, visual: '🛒', fmt: 'euro', choices: euroDis(r, pay - a - b) }; }),
  vs('bus', (r, L) => { const k = int(r, 20, S(L, 40, 90)), j = int(r, 2, 4), p = pick(r, [20, 25, 30]); return { text: `${k} kinderen en ${j} juffen gaan op uitstap. In een busje passen ${p} mensen. Hoeveel busjes zijn er nodig?`, v: ceilDiv(k + j, p), expr: `(${k + j}+${p - 1}-(${k + j}+${p - 1})%${p})/${p}`, explain: `${k} + ${j} = ${k + j} mensen. ${k + j} : ${p} → ${nw(ceilDiv(k + j, p), 'busje', 'busjes')} (ook voor wie overblijft).`, visual: '🚌' }; }),
  vs('koekjes', (r, L) => { const n = int(r, 3, 8), k = int(r, 4, S(L, 6, 12)), e = int(r, 1, n * k - 1); return { text: `Oma maakt ${n} zakjes met ${k} koekjes. We eten er ${e} op. Hoeveel koekjes blijven er over?`, v: n * k - e, expr: `${n}*${k}-${e}`, explain: `${n} × ${k} = ${n * k}. ${n * k} − ${e} = ${n * k - e}.`, visual: '🍪' }; }),
  vs('trein', (r, L) => { const a = int(r, 50, S(L, 99, 600)), b = int(r, 5, Math.floor(a / 2)), c = int(r, 5, S(L, 40, 200)); return { text: `Op de trein zitten ${a} reizigers. In Mechelen stappen er ${b} af en ${c} op. Hoeveel reizigers zitten er nu op de trein?`, v: a - b + c, expr: `${a}-${b}+${c}`, explain: `${a} − ${b} = ${a - b}. ${a - b} + ${c} = ${a - b + c}.`, visual: '🚆' }; }),
  vs('boek-lezen', (r, L) => { const p = int(r, 60, S(L, 100, 300)), x = int(r, 5, 15), d = int(r, 2, Math.floor(p / x) - 1); return { text: `Een boek heeft ${p} bladzijden. ${name(r)} leest elke dag ${x} bladzijden. Hoeveel bladzijden zijn er nog te lezen na ${d} dagen?`, v: p - x * d, expr: `${p}-${x}*${d}`, explain: `${d} × ${x} = ${x * d}. ${p} − ${x * d} = ${p - x * d}.`, visual: '📖' }; }),
  vs('sparen-weken', (r) => { const have = int(r, 2, 10), w = int(r, 2, 5), p = have + w * int(r, 2, 9) + int(r, 0, w - 1); return { text: `Je hebt ${have} euro en spaart elke week ${w} euro. Een spel kost ${p} euro. Na hoeveel weken heb je genoeg?`, v: ceilDiv(p - have, w), expr: `(${p - have}+${w - 1}-(${p - have}+${w - 1})%${w})/${w}`, explain: `Nog ${p - have} euro nodig. ${p - have} : ${w} → ${ceilDiv(p - have, w)} weken.`, visual: '🐷' }; }),
  vs('drie-keer', (r, L) => { const [a, b] = twoNames(r); const x = int(r, 5, S(L, 20, 150)); return { text: `${a} heeft ${x} stickers. ${b} heeft er 3 keer zoveel. Hoeveel stickers hebben ze samen?`, v: 4 * x, expr: `${x}+3*${x}`, explain: `${b}: 3 × ${x} = ${3 * x}. Samen ${x} + ${3 * x} = ${4 * x}.`, visual: '⭐' }; }),
  vs('leeftijd', (r) => { const n = int(r, 6, 10), d = int(r, 2, 5), m = int(r, 26, 40); return { text: `Noah is ${n} jaar. Zijn zus is ${d} jaar ouder. Mama is ${m} jaar. Hoe oud zijn ze samen?`, v: n + n + d + m, expr: `${n}+${n}+${d}+${m}`, explain: `Zus: ${n + d}. Samen: ${n} + ${n + d} + ${m} = ${2 * n + d + m}.`, visual: '👨‍👩‍👧' }; }),
  vs('film-pauze', (r) => { const t = int(r, 13, 18) * 60 + pick(r, [0, 15, 30, 45]), a = pick(r, [40, 45, 50]), p = pick(r, [10, 15, 20]), b = pick(r, [35, 40, 45]); const e = t + a + p + b; return { text: `Een toneel begint om ${digital(t)}. Het eerste deel duurt ${a} minuten, dan ${p} minuten pauze, dan nog ${b} minuten. Hoe laat is het gedaan?`, v: digital(e), expr: `${t}+${a}+${p}+${b}`, explain: `${a} + ${p} + ${b} = ${a + p + b} minuten. ${digital(t)} + ${a + p + b} min = ${digital(e)}.`, visual: '🎭', fmt: 'digi', choices: [e + 15, e - 15, e + 60, t + a + b].filter((x) => x !== e).map(digital) }; }),
  vs('moestuin', (r, L) => { const rij = int(r, 3, 9), per = int(r, 4, S(L, 9, 20)), s = int(r, 1, rij * per - 1); return { text: `In de moestuin staan ${rij} rijen met ${per} slaplantjes. De slakken eten ${nw(s, 'plantje', 'plantjes')} op. Hoeveel plantjes blijven er?`, v: rij * per - s, expr: `${rij}*${per}-${s}`, explain: `${rij} × ${per} = ${rij * per}. ${rij * per} − ${s} = ${rij * per - s}.`, visual: '🥬' }; }),
  vs('voetbalpunten', (r) => { const w = int(r, 2, 9), g = int(r, 1, 6); return { text: `Een ploeg krijgt 3 punten voor winst en 1 punt voor een gelijkspel. Ze winnen ${w} keer en spelen ${g} keer gelijk. Hoeveel punten hebben ze?`, v: 3 * w + g, expr: `3*${w}+${g}`, explain: `${w} × 3 = ${3 * w}. ${3 * w} + ${g} = ${3 * w + g}.`, visual: '⚽' }; }),
  vs('pizza', (r) => { const n = int(r, 5, 20), k = int(r, 2, 3); return { text: `${n} kinderen eten elk ${k} stukken pizza. Een pizza heeft 8 stukken. Hoeveel pizza’s moet je minstens bestellen?`, v: ceilDiv(n * k, 8), expr: `(${n * k}+7-(${n * k}+7)%8)/8`, explain: `${n} × ${k} = ${n * k} stukken. ${n * k} : 8 → ${ceilDiv(n * k, 8)} pizza’s.`, visual: '🍕' }; }),
  vs('eierdozen', (r) => { const kip = int(r, 3, 8), d = int(r, 2, 7); const e = kip * d; return { text: `${kip} kippen leggen elk 1 ei per dag. Hoeveel volle doosjes van 6 eieren heb je na ${d} dagen?`, v: Math.floor(e / 6), expr: `(${e}-${e}%6)/6`, explain: `${kip} × ${d} = ${e} eieren. ${e} : 6 = ${Math.floor(e / 6)} rest ${e % 6}.`, visual: '🥚' }; }),
  vs('snoep-rest', (r, L) => { const n = int(r, 3, 6), each = int(r, 3, S(L, 6, 15)), rest = int(r, 1, n - 1); const tot = n * each + rest; return { text: `${tot} snoepjes worden eerlijk verdeeld over ${n} kinderen. Iedereen krijgt evenveel. Hoeveel snoepjes blijven er over?`, v: rest, expr: `${tot}%${n}`, explain: `${tot} : ${n} = ${each} rest ${rest}.`, visual: '🍬' }; }),
  vs('kassa', (r, L) => { const b = L <= 2 ? 200 : 10 * int(r, 18, 35), m = L <= 2 ? 100 : 10 * int(r, 8, 15), nb = int(r, 2, 3), nm = int(r, 2, 4); const s = nb * b + nm * m; return { text: `Je koopt ${nb} broden van ${euro(b)} en ${nm} flessen melk van ${euro(m)}. Hoeveel betaal je?`, v: euro(s), expr: `${nb}*${b}+${nm}*${m}`, explain: `${nb} × ${euro(b)} + ${nm} × ${euro(m)} = ${euro(s)}.`, visual: '🧾', fmt: 'euro', choices: euroDis(r, s) }; }),
  vs('heen-terug', (r, L) => { const a = int(r, 2, S(L, 5, 15)), d = int(r, 2, 5); return { text: `${name(r)} fietst elke dag ${a} km naar school en terug naar huis. Hoeveel km is dat in ${d} dagen?`, v: 2 * a * d, expr: `2*${a}*${d}`, explain: `Per dag 2 × ${a} = ${2 * a} km. ${d} × ${2 * a} = ${2 * a * d} km.`, visual: '🚲' }; }),
  vs('zwemmen', (r) => { const doel = pick(r, [300, 400, 500, 600]), al = 25 * int(r, 2, doel / 25 - 2); return { text: `Een zwembad is 25 m lang. ${name(r)} wil ${doel} m zwemmen en zwom al ${al} m. Hoeveel lengtes nog?`, v: (doel - al) / 25, expr: `(${doel}-${al})/25`, explain: `${doel} − ${al} = ${doel - al} m. ${doel - al} : 25 = ${(doel - al) / 25} lengtes.`, visual: '🏊' }; }),
  vs('uitnodigingen', (r) => { const n = int(r, 9, 30); return { text: `Uitnodigingen zitten per 8 in een pakje. Je nodigt ${n} kinderen uit. Hoeveel pakjes moet je kopen?`, v: ceilDiv(n, 8), expr: `(${n}+7-(${n}+7)%8)/8`, explain: `${n} : 8 → ${ceilDiv(n, 8)} pakjes.`, visual: '💌' }; }),
  vs('boekenkast', (r, L) => { const pl = int(r, 3, 6), per = int(r, 8, S(L, 15, 40)), los = int(r, 2, 9); return { text: `Een boekenkast heeft ${pl} planken met elk ${per} boeken. Op tafel liggen nog ${los} boeken. Hoeveel boeken zijn er?`, v: pl * per + los, expr: `${pl}*${per}+${los}`, explain: `${pl} × ${per} = ${pl * per}. + ${los} = ${pl * per + los}.`, visual: '📚' }; }),
  vs('wandeling', (r, L) => { const a = int(r, 2, S(L, 5, 9)), b = int(r, 2, S(L, 5, 9)), c = int(r, 1, a + b - 1); return { text: `De wandeling heeft drie stukken. Het eerste is ${a} km, het tweede ${b} km. In totaal wandel je ${a + b + c} km. Hoe lang is het derde stuk?`, v: c, expr: `${a + b + c}-${a}-${b}`, explain: `${a} + ${b} = ${a + b}. ${a + b + c} − ${a + b} = ${c} km.`, visual: '🥾' }; }),
  vs('halve-prijs', (r) => { const p = 200 * int(r, 3, 15), v = 100 * int(r, 2, 5); return { text: `Een spel kost ${euro(p)}. Vandaag is het de helft van de prijs. De verzending kost ${euro(v)}. Hoeveel betaal je?`, v: euro(p / 2 + v), expr: `${p}/2+${v}`, explain: `${euro(p)} : 2 = ${euro(p / 2)}. + ${euro(v)} = ${euro(p / 2 + v)}.`, visual: '🎲', fmt: 'euro', choices: euroDis(r, p / 2 + v) }; }),
  vs('bril', (r) => { const n = 4 * int(r, 4, 7); return { text: `In de klas zitten ${n} kinderen. Een kwart draagt een bril. Hoeveel kinderen dragen geen bril?`, v: n - n / 4, expr: `${n}-${n}/4`, explain: `${n} : 4 = ${n / 4} met bril. ${n} − ${n / 4} = ${n - n / 4} zonder.`, visual: '👓' }; }),
  vs('meer-dan', (r, L) => { const [a, b] = twoNames(r); const x = int(r, 10, S(L, 40, 300)), d = int(r, 5, S(L, 25, 150)); return { text: `${b} heeft ${x} knikkers. ${a} heeft er ${d} meer. Hoeveel knikkers hebben ze samen?`, v: 2 * x + d, expr: `${x}+${x}+${d}`, explain: `${a}: ${x} + ${d} = ${x + d}. Samen ${x} + ${x + d} = ${2 * x + d}.`, visual: '🔵' }; }),
  vs('groepjes', (r) => { const k = int(r, 3, 5), g = int(r, 3, 8), rest = int(r, 1, k - 1); const n = k * g + rest; return { text: `${n} kinderen maken groepjes van ${k}. Hoeveel volledige groepjes zijn er?`, v: g, expr: `(${n}-${n}%${k})/${k}`, explain: `${n} : ${k} = ${g} rest ${rest}.`, visual: '🧒' }; }),
  vs('schoolreis', (r, L) => { const p = int(r, 5, S(L, 9, 25)), n = int(r, 18, 28); return { text: `De schoolreis kost ${p} euro per kind. Er gaan ${n} kinderen mee. Hoeveel euro is dat samen?`, v: p * n, expr: `${p}*${n}`, explain: `${n} × ${p} = ${p * n} euro.`, visual: '🎒' }; }),
  vs('stoelen', (r) => { const t = int(r, 4, 8), s = pick(r, [4, 6]), k = int(r, t * s - s * 2, t * s - 1); return { text: `In de refter staan ${t} tafels met elk ${s} stoelen. Er komen ${k} kinderen eten. Hoeveel stoelen blijven leeg?`, v: t * s - k, expr: `${t}*${s}-${k}`, explain: `${t} × ${s} = ${t * s} stoelen. ${t * s} − ${k} = ${t * s - k}.`, visual: '🪑' }; }),
  vs('pakket', (r) => { const d = 50 * int(r, 2, 6), n = int(r, 2, 3), b = 50 * int(r, 2, 4); return { text: `Een doos weegt ${d} g. Je stopt er ${n} boeken in van ${b} g. Hoeveel gram weegt het pakket?`, v: d + n * b, expr: `${d}+${n}*${b}`, explain: `${n} × ${b} = ${n * b}. ${d} + ${n * b} = ${d + n * b} g.`, visual: '📦' }; }),
  vs('water-drinken', (r) => { const g = 2, x = int(r, 3, 6), d = int(r, 2, 7); return { text: `${name(r)} drinkt elke dag ${x} glazen water van ${g} dl. Hoeveel dl is dat in ${d} dagen?`, v: g * x * d, expr: `${g}*${x}*${d}`, explain: `Per dag ${x} × ${g} = ${g * x} dl. ${d} × ${g * x} = ${g * x * d} dl.`, visual: '💧' }; }),
  vs('vakantie', (r) => { const w = int(r, 1, 6), d = int(r, 1, 6); return { text: `De vakantie begint over ${nw(w, 'week', 'weken')} en ${nw(d, 'dag', 'dagen')}. Over hoeveel dagen is dat?`, v: 7 * w + d, expr: `7*${w}+${d}`, explain: `${w} × 7 = ${7 * w}. + ${d} = ${7 * w + d} dagen.`, visual: '🏖️' }; }),
  vs('hek-poort', (r, L) => { const a = int(r, 5, S(L, 12, 40)), b = int(r, 3, a), p = int(r, 1, 3); return { text: `Een tuin is ${a} m lang en ${b} m breed. Er komt een hek rondom, maar ${p} m blijft open voor de poort. Hoeveel meter hek is nodig?`, v: 2 * (a + b) - p, expr: `2*(${a}+${b})-${p}`, explain: `Omtrek ${2 * (a + b)} m. ${2 * (a + b)} − ${p} = ${2 * (a + b) - p} m.`, visual: '🏡' }; }),
  vs('ruilen', (r) => { const s = 2 * int(r, 4, 15), have = int(r, 1, 10); return { text: `Je mag 2 kleine stickers ruilen voor 1 grote. Je hebt ${s} kleine en al ${have} grote stickers. Hoeveel grote heb je na het ruilen?`, v: have + s / 2, expr: `${have}+${s}/2`, explain: `${s} : 2 = ${s / 2} grote erbij. ${have} + ${s / 2} = ${have + s / 2}.`, visual: '⭐' }; }),
  vs('appelmoes', (r) => { const kg = int(r, 2, 6), per = pick(r, [4, 5, 8]); return { text: `Voor één pot appelmoes heb je ${per} appels nodig. In 1 kg zitten ongeveer 8 appels. Hoeveel potten maak je met ${kg} kg appels?`, v: Math.floor((kg * 8) / per), expr: `(${kg * 8}-${kg * 8}%${per})/${per}`, explain: `${kg} × 8 = ${kg * 8} appels. ${kg * 8} : ${per} = ${Math.floor((kg * 8) / per)} potten${(kg * 8) % per ? ` (rest ${(kg * 8) % per})` : ''}.`, visual: '🍏' }; }),
  vs('dubbel-stap', (r, L) => { const a = int(r, 5, S(L, 20, 200)); let b = int(r, 2, 9); if ((a + b) % 2) b++; const w = name(r); return { text: `${w} heeft ${a} kaartjes en krijgt er ${b} bij. Daarna geeft ${w} de helft weg. Hoeveel kaartjes blijven er over?`, v: (a + b) / 2, expr: `(${a}+${b})/2`, explain: `${a} + ${b} = ${a + b}. De helft is ${(a + b) / 2}.`, visual: '🃏' }; }),
  vs('kaartjes-verkoop', (r, L) => { const a = int(r, 20, S(L, 50, 300)), b = int(r, 20, S(L, 50, 300)), c = int(r, 10, Math.min(a, b)); return { text: `Op vrijdag worden ${a} kaartjes verkocht, op zaterdag ${b}. Op zondag ${c} minder dan op zaterdag. Hoeveel kaartjes in totaal?`, v: a + b + b - c, expr: `${a}+${b}+${b}-${c}`, explain: `Zondag: ${b} − ${c} = ${b - c}. Samen: ${a} + ${b} + ${b - c} = ${a + 2 * b - c}.`, visual: '🎟️' }; })
];

export const VRAAGSTUKKEN: Topic = {
  id: 'rek-vraagstukken', subject: 'rekenen', title: 'Vraagstukken', goal: 'bank-rek-vraagstukken', grades: [3, 4], periods: [1, 3],
  intro: 'Een vraagstuk los je op in stappen: lees, zoek wat je weet en wat je zoekt, reken, en controleer of je antwoord kan kloppen.',
  levels: { 1: 'kleine getallen, twee stappen', 2: 'tot 100', 3: 'tot 500', 4: 'tot 1000', 5: 'tot 1000, ook met rest en geld' },
  maxNumber: 1000, needsReview: false,
  templates: VRAAG
};

