// Getallenkennis tot 1000, getallenlijn en breuken.
import { asciiLine, check, fixed, inp, int, line, mc, numDis, ord, pick, sample, shuffle, signOf, T, woord, yesNo, nw, type Rand } from '../util';
import type { Level, Template, Topic } from '../types';

const MAX: Record<Level, number> = { 1: 100, 2: 200, 3: 500, 4: 1000, 5: 1000 };
/** Getal binnen het bereik van het niveau, standaard met 3 cijfers vanaf niveau 2. */
function getal(r: Rand, L: Level, min = L === 1 ? 11 : 101): number {
  return int(r, min, MAX[L] === 1000 ? 999 : MAX[L]);
}
const H = (n: number) => Math.floor(n / 100) % 10;
const Tt = (n: number) => Math.floor(n / 10) % 10;
const E = (n: number) => n % 10;
const distinct = (r: Rand, L: Level, k: number) => { const s = new Set<number>(); while (s.size < k) s.add(getal(r, L)); return [...s]; };
const H_HTE = 'H = honderdtallen, T = tientallen, E = eenheden.';

const KENNIS: Template[] = [
  T('cijfer-h', (r, L) => { const n = getal(r, Math.max(2, L) as Level); return { q: inp(`Hoeveel honderdtallen (H) heeft ${n}?`, H(n), { hint: H_HTE, explain: `${n} = ${H(n)} H, ${Tt(n)} T en ${E(n)} E.` }), check: check(`(${n}-${n}%100)/100`) }; }),
  T('cijfer-t', (r, L) => { const n = getal(r, L); return { q: inp(`Welk cijfer staat op de plaats van de tientallen (T) in ${n}?`, Tt(n), { hint: H_HTE, explain: `In ${n} staat ${Tt(n)} bij de T.` }), check: check(`(${n}%100-${n}%10)/10`) }; }),
  T('cijfer-e', (r, L) => { const n = getal(r, L); return { q: inp(`Welk cijfer staat bij de eenheden (E) in ${n}?`, E(n), { hint: H_HTE, explain: `In ${n} staat ${E(n)} bij de E.` }), check: check(`${n}%10`) }; }),
  T('samenstellen', (r, L) => { const n = getal(r, Math.max(2, L) as Level); return { q: inp(`${H(n)} H + ${Tt(n)} T + ${E(n)} E = ?`, n, { hint: 'Schrijf de cijfers in de volgorde H, T, E.', explain: `${H(n)} H ${Tt(n)} T ${E(n)} E = ${n}.` }), check: check(`${H(n)}*100+${Tt(n)}*10+${E(n)}`) }; }),
  T('samenstellen-door-elkaar', (r, L) => { const n = getal(r, Math.max(2, L) as Level); const parts = shuffle(r, [`${E(n)} E`, `${H(n)} H`, `${Tt(n)} T`]); return { q: inp(`Welk getal is ${parts.join(' + ')}?`, n, { hint: 'Let op de letters, niet op de volgorde.', explain: `${H(n)} H, ${Tt(n)} T en ${E(n)} E = ${n}.` }), check: check(`${H(n)}*100+${Tt(n)}*10+${E(n)}`) }; }),
  T('mab', (r, L) => { const n = getal(r, Math.max(2, L) as Level); return { q: inp(`Met MAB leg je ${nw(H(n), 'plaat', 'platen')}, ${nw(Tt(n), 'staaf', 'staven')} en ${nw(E(n), 'blokje', 'blokjes')}. Welk getal is dat?`, n, { hint: 'Een plaat = 100, een staaf = 10, een blokje = 1.', explain: `${H(n)} × 100 + ${Tt(n)} × 10 + ${E(n)} = ${n}.`, visual: '🟧🟦🟩' }), check: check(`${H(n)}*100+${Tt(n)}*10+${E(n)}`) }; }),
  T('splitsen-e', (r, L) => { const n = getal(r, Math.max(2, L) as Level); return { q: inp(`${n} = ${H(n) * 100} + ${Tt(n) * 10} + ?`, E(n), { hint: 'Wat ontbreekt nog?', explain: `${H(n) * 100} + ${Tt(n) * 10} + ${E(n)} = ${n}.` }), check: check(`${n}-${H(n) * 100}-${Tt(n) * 10}`) }; }),
  T('splitsen-t', (r, L) => { const n = getal(r, Math.max(2, L) as Level); return { q: inp(`${n} = ${H(n) * 100} + ? + ${E(n)}`, Tt(n) * 10, { hint: 'Hoeveel is het tiental waard?', explain: `${H(n) * 100} + ${Tt(n) * 10} + ${E(n)} = ${n}.` }), check: check(`${n}-${H(n) * 100}-${E(n)}`) }; }),
  T('vergelijk', (r, L) => { const a = getal(r, L); const b = r() < 0.3 ? a : r() < 0.5 ? Number(String(a).split('').reverse().join('')) || a + 1 : getal(r, L); return { q: fixed(`Welk teken past? ${a} … ${b}`, signOf(a - b), ['<', '=', '>'], { hint: 'Vergelijk eerst de honderdtallen, dan de tientallen.', explain: `${a} ${signOf(a - b)} ${b}.` }), check: check(`${a}-${b}`, 'cmp') }; }),
  T('grootste', (r, L) => { const xs = distinct(r, L, 4); return { q: mc(r, 'Welk getal is het grootst?', Math.max(...xs), xs, { hint: 'Kijk eerst naar het eerste cijfer.', explain: `${Math.max(...xs)} is het grootst.` }), check: { fmt: 'maxopt' } }; }),
  T('kleinste', (r, L) => { const xs = distinct(r, L, 4); return { q: mc(r, 'Welk getal is het kleinst?', Math.min(...xs), xs, { hint: 'Vergelijk H, dan T, dan E.', explain: `${Math.min(...xs)} is het kleinst.` }), check: { fmt: 'minopt' } }; }),
  T('ordenen-op', (r, L) => { const xs = distinct(r, L, 4).sort((a, b) => a - b); return { q: ord(r, 'Leg van klein naar groot.', xs.map(String), { hint: 'Zoek eerst het kleinste getal.', explain: xs.join(' < ') + '.' }), check: { fmt: 'order', unit: 'asc' } }; }),
  T('ordenen-af', (r, L) => { const xs = distinct(r, L, 4).sort((a, b) => b - a); return { q: ord(r, 'Leg van groot naar klein.', xs.map(String), { hint: 'Zoek eerst het grootste getal.', explain: xs.join(' > ') + '.' }), check: { fmt: 'order', unit: 'desc' } }; }),
  T('net-na', (r, L) => { const n = getal(r, L); return { q: inp(`Welk getal komt net na ${n}?`, n + 1, { hint: 'Tel er 1 bij.', explain: `${n} + 1 = ${n + 1}.` }), check: check(`${n}+1`) }; }),
  T('net-voor', (r, L) => { const n = getal(r, L); return { q: inp(`Welk getal komt net voor ${n}?`, n - 1, { hint: 'Tel 1 terug.', explain: `${n} − 1 = ${n - 1}.` }), check: check(`${n}-1`) }; }),
  T('buurtiental', (r, L) => { let n = getal(r, L); if (n % 10 === 0) n++; return { q: inp(`${n} ligt tussen twee tientallen. Wat is het kleinste van de twee?`, n - (n % 10), { hint: 'Vervang de eenheden door 0.', explain: `${n} ligt tussen ${n - (n % 10)} en ${n - (n % 10) + 10}.` }), check: check(`${n}-${n}%10`) }; }),
  T('buurhonderdtal', (r, L) => { let n = getal(r, Math.max(2, L) as Level); if (n % 100 === 0) n += 7; if (n >= 1000) n = 987; return { q: inp(`${n} ligt tussen ${n - (n % 100)} en …?`, n - (n % 100) + 100, { hint: 'Het volgende honderdtal.', explain: `${n} ligt tussen ${n - (n % 100)} en ${n - (n % 100) + 100}.` }), check: check(`${n}-${n}%100+100`) }; }),
  T('afronden-tiental', (r, L) => { let n = getal(r, L); if (n % 10 === 0) n += 3; if (n > 994) n = 873; const a = Math.round(n / 10) * 10 + (n % 10 === 5 ? 0 : 0); return { q: mc(r, `Rond ${n} af op het dichtste tiental.`, a, numDis(r, a, [n - (n % 10), n - (n % 10) + 10, a + 100]), { hint: 'Kijk naar de eenheden: 5 of meer → naar boven.', explain: `${n} wordt ${a}.` }), check: check(`(${n}+5)-(${n}+5)%10`) }; }),
  T('afronden-honderdtal', (r, L) => { let n = getal(r, Math.max(2, L) as Level); if (n % 100 === 0) n += 30; if (n > 949) n = 912; const a = Math.floor((n + 50) / 100) * 100; return { q: mc(r, `Rond ${n} af op het dichtste honderdtal.`, a, numDis(r, a, [n - (n % 100), n - (n % 100) + 100, a + 10]), { hint: 'Kijk naar de tientallen: 5 of meer → naar boven.', explain: `${n} wordt ${a}.` }), check: check(`(${n}+50)-(${n}+50)%100`) }; }),
  T('woord-naar-cijfers', (r, L) => { const n = getal(r, L); return { q: inp(`Schrijf in cijfers: ${woord(n)}`, n, { hint: 'Luister naar de honderdtallen, dan de eenheden, dan de tientallen.', explain: `${woord(n)} = ${n}.` }), check: { fmt: 'woord', expr: String(n), unit: woord(n) } }; }),
  T('cijfers-naar-woord', (r, L) => { const n = getal(r, L); const sw = H(n) * 100 + E(n) * 10 + Tt(n); const ds = [sw, n + 10, n + 1, n - 1].filter((x) => x !== n && x > 0 && x <= 1000).map(woord); return { q: mc(r, `Hoe schrijf je ${n} in woorden?`, woord(n), ds, { hint: 'In het Nederlands zeg je de eenheden vóór de tientallen.', explain: `${n} = ${woord(n)}.` }), check: { fmt: 'woord', expr: String(n) } }; }),
  T('honderd-meer', (r, L) => { const n = int(r, 1, Math.max(MAX[L] - 100, 50)); return { q: inp(`Welk getal is 100 meer dan ${n}?`, n + 100, { hint: 'Enkel het honderdtal verandert.', explain: `${n} + 100 = ${n + 100}.` }), check: check(`${n}+100`) }; }),
  T('tien-minder', (r, L) => { const n = getal(r, L, 20); return { q: inp(`Welk getal is 10 minder dan ${n}?`, n - 10, { hint: 'Het tiental wordt 1 kleiner.', explain: `${n} − 10 = ${n - 10}.` }), check: check(`${n}-10`) }; }),
  T('tellen-per-tien', (r, L) => { const n = int(r, 1, MAX[L] - 40); return { q: inp(`Tel verder per 10: ${n}, ${n + 10}, ${n + 20}, …`, n + 30, { hint: 'Telkens 10 erbij.', explain: `${n + 20} + 10 = ${n + 30}.` }), check: check(`${n}+30`) }; }),
  T('terugtellen-honderd', (r, L) => { const n = int(r, 300, Math.max(MAX[L], 400)); return { q: inp(`Tel terug per 100: ${n}, ${n - 100}, ${n - 200}, …`, n - 300, { hint: 'Telkens 100 eraf.', explain: `${n - 200} − 100 = ${n - 300}.` }), check: check(`${n}-300`) }; }),
  T('even', (r, L) => { const n = getal(r, L); return { q: yesNo(`Is ${n} een even getal?`, n % 2 === 0, { hint: 'Kijk naar het laatste cijfer: 0, 2, 4, 6, 8 is even.', explain: `${n} eindigt op ${E(n)}.` }), check: check(`${n}%2==0`, 'bool') }; }),
  T('tussen', (r, L) => { const lo = getal(r, L, 20) - 10; const hi = lo + int(r, 10, 60); const n = lo + int(r, -10, hi - lo + 10); return { q: yesNo(`Ligt ${n} tussen ${lo} en ${hi}?`, n > lo && n < hi, { hint: 'Is het groter dan het eerste en kleiner dan het tweede?', explain: `${lo} … ${hi}: ${n} ${n > lo && n < hi ? 'ligt ertussen' : 'ligt er niet tussen'}.` }), check: check(`((${n}>${lo})+(${n}<${hi}))==2`, 'bool') }; }),
  T('waarde-cijfer', (r, L) => { const n = getal(r, Math.max(2, L) as Level); const pos = pick(r, [0, 1, 2]); const d = Math.floor(n / 10 ** pos) % 10; if (d === 0) return { q: inp(`Hoeveel is het cijfer ${H(n)} waard in ${n}?`, H(n) * 100, { hint: 'Waar staat het cijfer: H, T of E?', explain: `${H(n)} staat bij de honderdtallen: ${H(n) * 100}.` }), check: check(`(${n}-${n}%100)`) }; return { q: inp(`Hoeveel is het cijfer op de plaats van de ${['eenheden', 'tientallen', 'honderdtallen'][pos]} waard in ${n}?`, d * 10 ** pos, { hint: 'Een cijfer bij de T is tien keer zoveel waard.', explain: `${d} × ${10 ** pos} = ${d * 10 ** pos}.` }), check: check(`(${n}%${10 ** (pos + 1)})-(${n}%${10 ** pos})`) }; }),
  T('grootste-maken', (r) => { const ds = sample(r, [1, 2, 3, 4, 5, 6, 7, 8, 9], 3); const s = [...ds].sort((a, b) => b - a); return { q: inp(`Maak het grootste getal met de cijfers ${ds.join(', ')} (elk één keer).`, Number(s.join('')), { hint: 'Zet het grootste cijfer bij de honderdtallen.', explain: `${s.join('')} is het grootste.` }), check: check(`${s[0]}*100+${s[1]}*10+${s[2]}`) }; }),
  T('kleinste-maken', (r) => { const ds = sample(r, [1, 2, 3, 4, 5, 6, 7, 8, 9], 3); const s = [...ds].sort((a, b) => a - b); return { q: inp(`Maak het kleinste getal met de cijfers ${ds.join(', ')} (elk één keer).`, Number(s.join('')), { hint: 'Zet het kleinste cijfer vooraan.', explain: `${s.join('')} is het kleinste.` }), check: check(`${s[0]}*100+${s[1]}*10+${s[2]}`) }; }),
  T('aantal-tientallen', (r, L) => { const n = 10 * int(r, 2, Math.floor(MAX[L] / 10) - 1); return { q: inp(`Hoeveel tientallen zitten er in ${n}?`, n / 10, { hint: '1 honderdtal = 10 tientallen.', explain: `${n} : 10 = ${n / 10} tientallen.` }), check: check(`${n}/10`) }; }),
  T('huisnummers', (r, L) => { const n = 2 * int(r, 5, Math.floor(MAX[L] / 2) - 2); return { q: inp(`In de straat staan de even huisnummers aan één kant. Welk huisnummer komt na ${n}?`, n + 2, { hint: 'Even nummers: telkens 2 verder.', explain: `${n} + 2 = ${n + 2}.`, visual: '🏠🏠🏠' }), check: check(`${n}+2`) }; }),
  T('bladzijde', (r, L) => { const n = getal(r, L); return { q: mc(r, `Een boek heeft ${n} bladzijden. Ongeveer hoeveel is dat, afgerond op een tiental?`, Math.floor((n + 5) / 10) * 10, numDis(r, Math.floor((n + 5) / 10) * 10, [n - (n % 10) === Math.floor((n + 5) / 10) * 10 ? n - (n % 10) + 10 : n - (n % 10), Math.floor((n + 5) / 10) * 10 + 100]), { hint: '5 of meer eenheden → naar boven.', explain: `${n} ≈ ${Math.floor((n + 5) / 10) * 10}.`, visual: '📖' }), check: check(`(${n}+5)-(${n}+5)%10`) }; })
];

export const GETALLEN: Topic = {
  id: 'rek-getallenkennis',
  subject: 'rekenen',
  title: 'Getallen tot 1000',
  goal: 'bank-rek-getallen',
  grades: [2, 4],
  periods: [1, 3],
  intro: 'Getallen tot 1000: H, T en E, getallen vergelijken, ordenen en afronden.',
  levels: { 1: 'tot 100', 2: 'tot 200', 3: 'tot 500', 4: 'tot 1000', 5: 'tot 1000, ook afronden en woorden' },
  maxNumber: 1000,
  needsReview: false,
  templates: KENNIS
};

// ───────────────────────── Getallenlijn ─────────────────────────
/** Lijnstuk met 10 gelijke sprongen dat bij het niveau past. */
function seg(r: Rand, L: Level): { min: number; max: number; step: number } {
  if (L === 1) { const step = pick(r, [1, 10]); const min = step === 1 ? 10 * int(r, 0, 9) : 0; return { min, max: min + 10 * step, step }; }
  if (L === 2) { const step = pick(r, [2, 5, 10]); const min = step === 10 ? 100 * int(r, 0, 1) : 10 * int(r, 0, 10); return { min, max: min + 10 * step, step }; }
  if (L === 3) { const step = 10; const min = 100 * int(r, 0, 9); return { min, max: min + 100, step }; }
  if (L === 4) { const step = pick(r, [10, 50, 100]); const min = step === 100 ? 0 : step === 50 ? 500 * int(r, 0, 1) : 100 * int(r, 0, 9); return { min, max: min + 10 * step, step }; }
  const step = pick(r, [5, 20, 25]); const min = step === 5 ? 50 * int(r, 0, 19) : step === 20 ? 200 * int(r, 0, 4) : 250 * int(r, 0, 3); return { min, max: min + 10 * step, step };
}
const onSeg = (r: Rand, s: { min: number; step: number }) => s.min + s.step * int(r, 1, 9);
const H_LINE = 'Hoe groot is één sprong? Tel vanaf het begin.';

function placeT(id: string, prompt: (n: number, r: Rand, step: number) => { text: string; expr: string; visual?: string }): Template {
  return T(id, (r, L) => {
    const s = seg(r, L);
    const n = onSeg(r, s);
    const p = prompt(n, r, s.step);
    return { q: line(p.text, s.min, s.max, s.step, n, { hint: H_LINE, explain: `${n} staat ${nw((n - s.min) / s.step, 'sprong', 'sprongen')} van ${s.step} na ${s.min}.`, ...(p.visual ? { visual: p.visual } : {}) }), check: check(p.expr) };
  });
}

const LIJN: Template[] = [
  placeT('plaats-getal', (n) => ({ text: `Waar staat ${n} op de getallenlijn?`, expr: String(n) })),
  placeT('plaats-som', (n, r) => { const a = int(r, 0, n); return { text: `Zet de uitkomst van ${a} + ${n - a} op de getallenlijn.`, expr: `${a}+${n - a}` }; }),
  placeT('plaats-verschil', (n, r) => { const b = int(r, 1, 50); return { text: `Zet de uitkomst van ${n + b} − ${b} op de getallenlijn.`, expr: `${n + b}-${b}` }; }),
  placeT('plaats-buur', (n, _r, step) => ({ text: `Tik op het getal dat één sprong vóór ${n + step} staat.`, expr: `${n + step}-${step}` })),
  placeT('plaats-meetlat', (n) => ({ text: `Waar staat ${n} op de meetlat?`, expr: String(n), visual: '📏' })),
  placeT('plaats-bladzijde', (n) => ({ text: `Je boek is een lange lijn van bladzijden. Je bent op bladzijde ${n}. Tik erop.`, expr: String(n), visual: '📖' })),
  placeT('plaats-fietstocht', (n) => ({ text: `Op weg naar de vakantie heeft de auto al ${n} km gereden. Waar staat de auto op de lijn?`, expr: String(n), visual: '🚗' })),
  placeT('plaats-woord', (n) => ({ text: `Tik op ${woord(n)}.`, expr: String(n) })),
  T('pijl-keuze', (r, L) => { const s = seg(r, L); const i = int(r, 1, 9); const n = s.min + i * s.step; return { q: mc(r, 'Welk getal staat bij de pijl?', n, numDis(r, n, [n + s.step, n - s.step, s.min + i]), { hint: H_LINE, explain: `${nw(i, 'sprong', 'sprongen')} van ${s.step} na ${s.min}: ${n}.`, visual: asciiLine(s.min, s.max, i) }), check: check(`${s.min}+${i}*${s.step}`) }; }),
  T('pijl-typ', (r, L) => { const s = seg(r, L); const i = int(r, 1, 9); const n = s.min + i * s.step; return { q: inp('Welk getal staat bij de pijl? Er zijn 10 gelijke sprongen.', n, { hint: H_LINE, explain: `${s.min} + ${i} × ${s.step} = ${n}.`, visual: asciiLine(s.min, s.max, i) }), check: check(`${s.min}+${i}*${s.step}`) }; }),
  T('sprong-grootte', (r, L) => { const s = seg(r, L); return { q: inp(`Van ${s.min} tot ${s.max} zijn er 10 gelijke sprongen. Hoe groot is één sprong?`, s.step, { hint: 'Hoeveel is het verschil? Deel door 10.', explain: `(${s.max} − ${s.min}) : 10 = ${s.step}.`, visual: asciiLine(s.min, s.max, 0).split('\n').slice(0, 2).join('\n') }), check: check(`(${s.max}-${s.min})/10`) }; }),
  T('midden', (r, L) => { const s = seg(r, L); const mid = (s.min + s.max) / 2; return { q: inp(`Welk getal ligt precies in het midden tussen ${s.min} en ${s.max}?`, mid, { hint: 'Het midden is de 5de streep.', explain: `${s.min} + 5 × ${s.step} = ${mid}.` }), check: check(`(${s.min}+${s.max})/2`) }; }),
  T('aantal-sprongen', (r, L) => { const s = seg(r, L); const a = onSeg(r, s); const b = a + s.step * int(r, 1, Math.max(1, (s.max - a) / s.step)); return { q: inp(`Hoeveel sprongen van ${s.step} maak je van ${a} naar ${b}?`, (b - a) / s.step, { hint: 'Tel de sprongen of deel het verschil.', explain: `(${b} − ${a}) : ${s.step} = ${(b - a) / s.step}.` }), check: check(`(${b}-${a})/${s.step}`) }; }),
  T('dichtst-bij', (r, L) => { let n = getal(r, Math.max(2, L) as Level); if (n % 100 === 50) n += 3; const lo = n - (n % 100); const ans = n % 100 < 50 ? lo : lo + 100; return { q: fixed(`Ligt ${n} dichter bij ${lo} of bij ${lo + 100}?`, String(ans), [String(lo), String(lo + 100)], { hint: 'Waar ligt het midden?', explain: `Het midden is ${lo + 50}. ${n} ligt dichter bij ${ans}.` }), check: check(`(${n}+50)-(${n}+50)%100`) }; }),
  T('ontbrekend-rij', (r, L) => { const s = seg(r, L); const i = int(r, 2, 7); const xs = [0, 1, 2, 3].map((k) => s.min + (i + k - 2) * s.step); return { q: inp(`Op de getallenlijn staan: ${xs[0]}, ${xs[1]}, ?, ${xs[3]}. Welk getal ontbreekt?`, xs[2], { hint: 'Hoeveel komt er telkens bij?', explain: `Telkens + ${s.step}: ${xs[2]}.` }), check: check(`${xs[1]}+${s.step}`) }; }),
  T('vooruit', (r, L) => { const s = seg(r, L); const k = int(r, 2, 5); const a = s.min + s.step * int(r, 0, 10 - k); return { q: inp(`Start op ${a}. Maak ${k} sprongen van ${s.step} vooruit. Waar kom je?`, a + k * s.step, { hint: 'Vooruit = erbij.', explain: `${a} + ${k} × ${s.step} = ${a + k * s.step}.` }), check: check(`${a}+${k}*${s.step}`) }; }),
  T('terug', (r, L) => { const s = seg(r, L); const k = int(r, 2, 5); const a = s.min + s.step * int(r, k, 10); return { q: inp(`Start op ${a}. Maak ${k} sprongen van ${s.step} terug. Waar kom je?`, a - k * s.step, { hint: 'Terug = eraf.', explain: `${a} − ${k} × ${s.step} = ${a - k * s.step}.` }), check: check(`${a}-${k}*${s.step}`) }; }),
  T('ligt-tussen', (r, L) => { const s = seg(r, L); const n = s.min + int(r, -3, 13) * s.step; const ok = n > s.min && n < s.max; return { q: yesNo(`Ligt ${Math.max(0, n)} tussen ${s.min} en ${s.max}?`, Math.max(0, n) > s.min && Math.max(0, n) < s.max, { hint: 'Groter dan het begin en kleiner dan het einde?', explain: ok ? 'Ja, het ligt ertussen.' : 'Nee, het ligt erbuiten (of op een uiteinde).' }), check: check(`((${Math.max(0, n)}>${s.min})+(${Math.max(0, n)}<${s.max}))==2`, 'bool') }; }),
  T('meest-rechts', (r, L) => { const s = seg(r, L); const xs = sample(r, [1, 2, 3, 4, 5, 6, 7, 8, 9], 4).map((i) => s.min + i * s.step); return { q: mc(r, 'Welk getal staat het meest naar rechts op de getallenlijn?', Math.max(...xs), xs, { hint: 'Rechts staan de grotere getallen.', explain: `${Math.max(...xs)} is het grootst.` }), check: { fmt: 'maxopt' } }; }),
  T('meest-links', (r, L) => { const s = seg(r, L); const xs = sample(r, [1, 2, 3, 4, 5, 6, 7, 8, 9], 4).map((i) => s.min + i * s.step); return { q: mc(r, 'Welk getal staat het meest naar links?', Math.min(...xs), xs, { hint: 'Links staan de kleinere getallen.', explain: `${Math.min(...xs)} is het kleinst.` }), check: { fmt: 'minopt' } }; }),
  T('streep-nummer', (r, L) => { const s = seg(r, L); const i = int(r, 1, 9); return { q: inp(`De lijn gaat van ${s.min} tot ${s.max} in 10 gelijke sprongen. Welk getal staat bij de ${i}de streep na ${s.min}?`, s.min + i * s.step, { hint: 'Eén sprong is ' + s.step + '.', explain: `${s.min} + ${i} × ${s.step} = ${s.min + i * s.step}.` }), check: check(`${s.min}+${i}*${s.step}`) }; }),
  T('welke-streep', (r, L) => { const s = seg(r, L); const i = int(r, 1, 9); const n = s.min + i * s.step; return { q: inp(`Bij de hoeveelste streep na ${s.min} staat ${n}? (Sprongen van ${s.step})`, i, { hint: 'Hoeveel sprongen maak je?', explain: `(${n} − ${s.min}) : ${s.step} = ${i}.` }), check: check(`(${n}-${s.min})/${s.step}`) }; }),
  T('afstand-tot-einde', (r, L) => { const s = seg(r, L); const n = onSeg(r, s); return { q: inp(`Je staat op ${n}. Hoeveel moet je nog verder om op ${s.max} te komen?`, s.max - n, { hint: 'Zoek het verschil.', explain: `${s.max} − ${n} = ${s.max - n}.` }), check: check(`${s.max}-${n}`) }; }),
  T('verhaal-trein', (r, L) => { const s = seg(r, L); return { q: inp(`Een trein rijdt van station A (${s.min} km) naar station B (${s.max} km). Hij is halverwege. Bij welk getal is hij?`, (s.min + s.max) / 2, { hint: 'Halverwege = in het midden.', explain: `Het midden van ${s.min} en ${s.max} is ${(s.min + s.max) / 2}.`, visual: '🚆' }), check: check(`(${s.min}+${s.max})/2`) }; }),
  T('dubbel-plaatsen', (r, L) => { const s = seg(r, L); const i = 2 * int(r, 1, 4); const n = s.min === 0 ? i * s.step : s.min + i * s.step; const half = s.min === 0 ? n / 2 : null; if (half === null) return { q: line(`Zet ${n} op de getallenlijn.`, s.min, s.max, s.step, n, { hint: H_LINE, explain: `${n} staat bij streep ${i}.` }), check: check(String(n)) }; return { q: line(`Zet het dubbel van ${half} op de getallenlijn.`, s.min, s.max, s.step, n, { hint: 'Dubbel = 2 keer.', explain: `2 × ${half} = ${n}.` }), check: check(`2*${half}`) }; }),
  T('ordenen-lijn', (r, L) => { const s = seg(r, L); const xs = sample(r, [1, 2, 3, 4, 5, 6, 7, 8, 9], 3).map((i) => s.min + i * s.step).sort((a, b) => a - b); return { q: ord(r, 'Leg de getallen zoals ze van links naar rechts op de getallenlijn staan.', xs.map(String), { hint: 'Links = klein, rechts = groot.', explain: xs.join(', ') + '.' }), check: { fmt: 'order', unit: 'asc' } }; }),
  T('verschil-twee-punten', (r, L) => { const s = seg(r, L); const [i, j] = sample(r, [1, 2, 3, 4, 5, 6, 7, 8, 9], 2).sort((a, b) => a - b); const a = s.min + i * s.step, b = s.min + j * s.step; return { q: inp(`Hoe ver liggen ${a} en ${b} uit elkaar op de getallenlijn?`, b - a, { hint: 'Trek het kleinste van het grootste af.', explain: `${b} − ${a} = ${b - a}.` }), check: check(`${b}-${a}`) }; }),
  T('kikker', (r, L) => { const s = seg(r, L); const k = int(r, 2, 6); return { q: inp(`Een kikker springt vanaf ${s.min} telkens ${s.step} ver. Waar landt hij na ${k} sprongen?`, s.min + k * s.step, { hint: 'Tel de sprongen.', explain: `${s.min} + ${k} × ${s.step} = ${s.min + k * s.step}.`, visual: '🐸' }), check: check(`${s.min}+${k}*${s.step}`) }; }),
  T('klopt-pijl', (r, L) => { const s = seg(r, L); const i = int(r, 1, 9); const n = s.min + i * s.step; const shown = r() < 0.5 ? n : n + s.step; return { q: yesNo(`Staat ${shown} bij de pijl?`, shown === n, { hint: H_LINE, explain: `Bij de pijl staat ${n}.`, visual: asciiLine(s.min, s.max, i) }), check: check(`(${s.min}+${i}*${s.step})==${shown}`, 'bool') }; }),
  T('lift', (r) => { const n = int(r, 1, 9); return { q: line(`Je woont op verdieping ${n}. Tik op jouw verdieping.`, 0, 10, 1, n, { hint: 'Het gelijkvloers is 0.', explain: `Verdieping ${n}.`, visual: '🛗' }), check: check(String(n)) }; })
];

export const GETALLENLIJN: Topic = {
  id: 'rek-getallenlijn',
  subject: 'rekenen',
  title: 'De getallenlijn',
  goal: 'bank-rek-getallenlijn',
  grades: [2, 4],
  periods: [1, 3],
  intro: 'Op de getallenlijn staan kleine getallen links en grote rechts. Zoek eerst hoe groot één sprong is.',
  levels: { 1: 'tot 100, sprongen van 1 of 10', 2: 'tot 200, sprongen van 2, 5, 10', 3: 'stukjes van 100 tot 1000', 4: 'tot 1000, sprongen van 10, 50, 100', 5: 'sprongen van 5, 20, 25' },
  maxNumber: 1000,
  needsReview: false,
  templates: LIJN
};

// ───────────────────────── Breuken ─────────────────────────
interface Fr { a: number; b: number }
const FRACS: Record<Level, Fr[]> = {
  1: [{ a: 1, b: 2 }, { a: 1, b: 4 }],
  2: [{ a: 1, b: 2 }, { a: 1, b: 4 }, { a: 1, b: 3 }],
  3: [{ a: 1, b: 2 }, { a: 1, b: 4 }, { a: 1, b: 3 }, { a: 3, b: 4 }, { a: 2, b: 3 }],
  4: [{ a: 1, b: 3 }, { a: 3, b: 4 }, { a: 2, b: 3 }, { a: 1, b: 5 }, { a: 1, b: 10 }],
  5: [{ a: 1, b: 2 }, { a: 1, b: 4 }, { a: 1, b: 3 }, { a: 3, b: 4 }, { a: 2, b: 3 }, { a: 1, b: 5 }, { a: 1, b: 10 }, { a: 2, b: 5 }]
};
const FS = (f: Fr) => `${f.a}/${f.b}`;
const NAMEF: Record<string, string> = { '1/2': 'een half', '1/4': 'een kwart', '3/4': 'drie kwart', '1/3': 'een derde', '2/3': 'twee derde', '1/5': 'een vijfde', '1/10': 'een tiende', '2/5': 'twee vijfde' };
const ALL_FR = ['1/2', '1/3', '1/4', '1/5', '1/10', '2/3', '3/4', '2/5'];
const val = (s: string) => { const [a, b] = s.split('/').map(Number); return a / b; };
/** Afleiders met een andere waarde. */
const frDis = (ans: string) => ALL_FR.filter((x) => Math.abs(val(x) - val(ans)) > 1e-9);
/** Hoeveelheid die deelbaar is door de noemer. */
const qty = (r: Rand, f: Fr, L: Level) => f.b * int(r, 1, L <= 2 ? 5 : 10);
const H_DEEL = 'Deel eerst door de noemer (het getal onder de streep). Neem dan zoveel delen als het getal boven de streep.';

function partStory(id: string, text: (n: number, f: string) => string, visual: string, unit = ''): Template {
  return T(`verhaal-${id}`, (r, L) => {
    const f = pick(r, FRACS[L]);
    const n = qty(r, f, L);
    const v = (n / f.b) * f.a;
    return { q: inp(text(n, FS(f)), v, { hint: H_DEEL, explain: `${n} : ${f.b} = ${n / f.b}${f.a > 1 ? `, × ${f.a} = ${v}` : ''}${unit}.`, visual }), check: check(`${n}/${f.b}*${f.a}`) };
  });
}

const tiles = (k: number, n: number) => '🟦'.repeat(k) + '⬜'.repeat(n - k);

const BREUK: Template[] = [
  T('deel-van-kaal', (r, L) => { const f = pick(r, FRACS[L]); const n = qty(r, f, L); const v = (n / f.b) * f.a; return { q: inp(`${FS(f)} van ${n} = ?`, v, { hint: H_DEEL, explain: `${n} : ${f.b} × ${f.a} = ${v}.` }), check: check(`${n}/${f.b}*${f.a}`) }; }),
  T('deel-van-keuze', (r, L) => { const f = pick(r, FRACS[L]); const n = qty(r, f, L); const v = (n / f.b) * f.a; return { q: mc(r, `Hoeveel is ${FS(f) === '1/2' ? 'de helft' : NAMEF[FS(f)]} van ${n}?`, v, [...new Set([n / f.b, n - v, n * f.a, v + 1, v - 1, n, 2 * v])].filter((d) => d > 0 && d !== v && d <= 2 * n), { hint: H_DEEL, explain: `${FS(f)} van ${n} = ${v}.` }), check: check(`${n}/${f.b}*${f.a}`) }; }),
  T('gekleurd', (r, L) => { const f = pick(r, FRACS[L]); return { q: mc(r, 'Welk deel is blauw?', FS(f), frDis(FS(f)), { hint: 'Tel alle vakjes (noemer) en de blauwe vakjes (teller).', explain: `${f.a} van de ${f.b} vakjes: ${FS(f)}.`, visual: tiles(f.a, f.b) }), check: check(`${f.a}/${f.b}`, 'frac') }; }),
  T('niet-gekleurd', (r, L) => { const f = pick(r, FRACS[L]); const rest = `${f.b - f.a}/${f.b}`; return { q: mc(r, 'Welk deel is wit?', rest, frDis(rest).concat([`${f.a}/${f.b}`]).filter((x) => Math.abs(val(x) - val(rest)) > 1e-9), { hint: 'Tel de witte vakjes.', explain: `${f.b - f.a} van de ${f.b} vakjes zijn wit: ${rest}.`, visual: tiles(f.a, f.b) }), check: check(`(${f.b}-${f.a})/${f.b}`, 'frac') }; }),
  T('vergelijk', (r, L) => { const [x, y] = sample(r, FRACS[Math.max(3, L) as Level], 2); return { q: fixed(`Welk teken past? ${FS(x)} … ${FS(y)}`, signOf(val(FS(x)) - val(FS(y))), ['<', '=', '>'], { hint: 'Hoe meer stukken, hoe kleiner elk stuk.', explain: `${FS(x)} ${signOf(val(FS(x)) - val(FS(y)))} ${FS(y)}.` }), check: check(`${x.a}/${x.b}-${y.a}/${y.b}`, 'cmp') }; }),
  T('stukken-geheel', (r, L) => { const f = pick(r, FRACS[L]); return { q: inp(`Een taart is in ${f.b} gelijke stukken gesneden. Je neemt één stuk. Dat is 1/… Welk getal hoort op de puntjes?`, f.b, { hint: 'In hoeveel stukken?', explain: `Eén stuk is 1/${f.b}.`, visual: '🎂' }), check: check(String(f.b)) }; }),
  T('eerlijk-delen', (r, L) => { const b = pick(r, FRACS[L].map((f) => f.b)); const ans = `1/${b}`; return { q: mc(r, `${b} kinderen delen een pizza eerlijk. Welk deel krijgt elk kind?`, ans, frDis(ans), { hint: 'Eén van de gelijke stukken.', explain: `Elk kind krijgt 1/${b}.`, visual: '🍕' }), check: check(`1/${b}`, 'frac') }; }),
  T('hoeveel-delen-geheel', (r, L) => { const b = pick(r, FRACS[L].map((f) => f.b)); return { q: inp(`Hoeveel stukken van 1/${b} heb je nodig voor één geheel?`, b, { hint: 'Het getal onder de streep.', explain: `${b} keer 1/${b} = 1 geheel.` }), check: check(String(b)) }; }),
  T('helften-in-gehelen', (r) => { const n = int(r, 2, 9); return { q: inp(`Hoeveel halve appels heb je als je ${n} appels doormidden snijdt?`, 2 * n, { hint: 'Elke appel geeft 2 helften.', explain: `${n} × 2 = ${2 * n}.`, visual: '🍏' }), check: check(`${n}*2`) }; }),
  T('ordenen', (r, L) => { const xs = sample(r, FRACS[Math.max(3, L) as Level].map(FS).filter((x, i, a) => a.findIndex((y) => val(y) === val(x)) === i), 3).sort((a, b) => val(a) - val(b)); return { q: ord(r, 'Leg van klein naar groot.', xs, { hint: 'Teken de breuken als stukken van een taart.', explain: xs.join(' < ') + '.' }), check: { fmt: 'order', unit: 'asc' } }; }),
  T('klopt-het', (r, L) => { const f = pick(r, FRACS[L]); const n = qty(r, f, L); const v = (n / f.b) * f.a; const shown = r() < 0.5 ? v : v + f.a; return { q: yesNo(`Klopt het? ${FS(f)} van ${n} is ${shown}.`, shown === v, { hint: H_DEEL, explain: `${FS(f)} van ${n} = ${v}.` }), check: check(`(${n}/${f.b}*${f.a})==${shown}`, 'bool') }; }),
  T('helft-van-helft', (r) => { const ans = pick(r, ['1/4', '1/8']); const from = ans === '1/4' ? '1/2' : '1/4'; return { q: mc(r, `Wat is de helft van ${from}?`, ans, ['1/2', '1/3', '1/4', '1/8', '2/4'].filter((x) => Math.abs(val(x) - val(ans)) > 1e-9), { hint: 'Snij het stuk nog eens doormidden.', explain: `De helft van ${from} is ${ans}.` }), check: check(`${from}/2`, 'frac') }; }),
  T('woord-naar-breuk', (r, L) => { const f = FS(pick(r, FRACS[L])); return { q: mc(r, `Hoe schrijf je "${NAMEF[f]}" als breuk?`, f, frDis(f), { hint: 'Bovenaan hoeveel stukken je neemt, onderaan in hoeveel stukken het geheel verdeeld is.', explain: `${NAMEF[f]} = ${f}.` }), check: check(f, 'frac') }; }),
  T('kwartier', (r, L) => { const f = pick(r, FRACS[L].filter((x) => 60 % x.b === 0)); const v = (60 / f.b) * f.a; return { q: inp(`Hoeveel minuten is ${({ '1/2': 'een half uur', '1/4': 'een kwartier', '3/4': 'drie kwartier' } as Record<string, string>)[FS(f)] ?? `${NAMEF[FS(f)]} van een uur`}?`, v, { hint: 'Een uur heeft 60 minuten.', explain: `60 : ${f.b} × ${f.a} = ${v} minuten.`, visual: '⏰' }), check: check(`60/${f.b}*${f.a}`) }; }),
  T('euro', (r, L) => { const f = pick(r, FRACS[L].filter((x) => 100 % x.b === 0)); const v = (100 / f.b) * f.a; return { q: inp(`Hoeveel cent is ${FS(f)} euro?`, v, { hint: '1 euro = 100 cent.', explain: `100 : ${f.b} × ${f.a} = ${v} cent.`, visual: '💶' }), check: check(`100/${f.b}*${f.a}`) }; }),
  T('meter', (r, L) => { const f = pick(r, FRACS[L].filter((x) => 100 % x.b === 0)); const v = (100 / f.b) * f.a; return { q: inp(`Hoeveel cm is ${FS(f)} meter?`, v, { hint: '1 m = 100 cm.', explain: `100 : ${f.b} × ${f.a} = ${v} cm.`, visual: '📏' }), check: check(`100/${f.b}*${f.a}`) }; }),
  T('kilogram', (r, L) => { const f = pick(r, FRACS[L].filter((x) => 1000 % x.b === 0)); const v = (1000 / f.b) * f.a; return { q: inp(`Hoeveel gram is ${FS(f)} kilogram?`, v, { hint: '1 kg = 1000 g.', explain: `1000 : ${f.b} × ${f.a} = ${v} g.`, visual: '⚖️' }), check: check(`1000/${f.b}*${f.a}`) }; }),
  T('wat-blijft-over', (r, L) => { const f = pick(r, FRACS[L]); const rest = `${f.b - f.a}/${f.b}`; return { q: mc(r, `Je eet ${FS(f)} van een reep chocolade. Welk deel blijft over?`, rest, frDis(rest).concat([FS(f)]).filter((x) => Math.abs(val(x) - val(rest)) > 1e-9), { hint: 'Het geheel is ' + `${f.b}/${f.b}.`, explain: `${f.b}/${f.b} − ${FS(f)} = ${rest}.`, visual: '🍫' }), check: check(`1-${f.a}/${f.b}`, 'frac') }; }),
  T('geheel-uit-deel', (r, L) => { const b = pick(r, [2, 3, 4, 5, 10].filter((x) => L >= 4 || x <= 4)); const part = int(r, 2, 9); return { q: inp(`1/${b} van de klas is ${part} kinderen. Hoeveel kinderen zitten er in de hele klas?`, part * b, { hint: `Het geheel is ${b} keer zo groot.`, explain: `${part} × ${b} = ${part * b}.`, visual: '🏫' }), check: check(`${part}*${b}`) }; }),
  T('meer-of-minder', (r, L) => { const [x, y] = sample(r, FRACS[Math.max(2, L) as Level], 2); const n = x.b * y.b * int(r, 1, 3); const vx = (n / x.b) * x.a, vy = (n / y.b) * y.a; return { q: fixed(`Welk teken past? ${FS(x)} van ${n} … ${FS(y)} van ${n}`, signOf(vx - vy), ['<', '=', '>'], { hint: 'Reken allebei uit.', explain: `${vx} ${signOf(vx - vy)} ${vy}.` }), check: check(`${n}/${x.b}*${x.a}-${n}/${y.b}*${y.a}`, 'cmp') }; }),
  T('halve-liters', (r) => { const n = int(r, 1, 9); return { q: inp(`Hoeveel flesjes van een halve liter vullen samen ${n} liter?`, 2 * n, { hint: 'In 1 liter passen 2 halve liters.', explain: `${n} × 2 = ${2 * n}.`, visual: '🧴' }), check: check(`${n}*2`) }; }),
  partStory('snoep', (n, f) => `In een zak zitten ${n} snoepjes. ${f} is rood. Hoeveel snoepjes zijn rood?`, '🍬'),
  partStory('klas', (n, f) => `In de klas zitten ${n} kinderen. ${f} draagt een bril. Hoeveel kinderen dragen een bril?`, '👓'),
  partStory('knikkers', (n, f) => `Seppe heeft ${n} knikkers. Hij geeft ${f} weg. Hoeveel knikkers geeft hij weg?`, '🔵'),
  partStory('appels', (n, f) => `Aan de boom hangen ${n} appels. ${f} is al rijp. Hoeveel appels zijn rijp?`, '🍎'),
  partStory('boek', (n, f) => `Een boek heeft ${n} bladzijden. Mila las al ${f} van het boek. Hoeveel bladzijden is dat?`, '📖'),
  partStory('spaarpot', (n, f) => `Er zit ${n} euro in de spaarpot. Je mag ${f} gebruiken. Hoeveel euro is dat?`, '🐷', ' euro'),
  partStory('wandeling', (n, f) => `Een wandeling is ${n} km. Na de picknick heb je ${f} gewandeld. Hoeveel km is dat?`, '🥾', ' km'),
  partStory('stickers', (n, f) => `Op een vel staan ${n} stickers. ${f} zijn sterren. Hoeveel sterren zijn er?`, '⭐'),
  partStory('kippen', (n, f) => `Een boer heeft ${n} kippen. ${f} is bruin. Hoeveel kippen zijn bruin?`, '🐔'),
  partStory('tulpen', (n, f) => `In de tuin bloeien ${n} tulpen. ${f} is geel. Hoeveel gele tulpen zijn er?`, '🌷')
];

export const BREUKEN: Topic = {
  id: 'rek-breuken',
  subject: 'rekenen',
  title: 'Breuken',
  goal: 'bank-rek-breuken',
  grades: [2, 4],
  periods: [2, 3],
  intro: 'Een breuk is een deel van een geheel. 1/4 = één van de vier gelijke stukken.',
  levels: { 1: '1/2 en 1/4', 2: '+ 1/3', 3: '+ 3/4 en 2/3', 4: '+ 1/5 en 1/10', 5: 'alles, ook het geheel zoeken' },
  maxNumber: 1000,
  needsReview: false,
  templates: BREUK
};
