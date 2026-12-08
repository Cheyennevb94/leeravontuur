// Rekengeneratoren. Elk antwoord wordt berekend, nooit met de hand ingetypt,
// en src/content/content.test.ts controleert alle vragen opnieuw.
import type { ClockQuestion, Grade, NumberLineQuestion, Question } from '../domain/types';
import { int, pick, sample, type Rand } from '../domain/rng';
import { choice, input, nearby, order } from './helpers';

/** Onderwerpen van het 2de en 3de leerjaar (bevroren inhoud, zie snapshot.test.ts). */
export type CoreMathTopic =
  | 'getallen'
  | 'plusmin'
  | 'tafels'
  | 'deeltafels'
  | 'hoofdrekenen'
  | 'cijferen'
  | 'breuken'
  | 'geld'
  | 'klok'
  | 'kalender'
  | 'meten'
  | 'wegen'
  | 'meetkunde'
  | 'vraagstukken'
  | 'logisch';

/** Fase 8: extra onderwerpen voor het 1ste, 4de, 5de en 6de leerjaar (src/content/mathGrades.ts). */
export type ExtraMathTopic = 'splitsen' | 'kommagetallen' | 'procenten' | 'oppervlakte' | 'inhoud' | 'schaal' | 'gemiddelde' | 'delers';
export type MathTopic = CoreMathTopic | ExtraMathTopic;

export const MATH_TOPIC_NAMES: Record<MathTopic, string> = {
  getallen: 'Getallenkennis',
  plusmin: 'Optellen en aftrekken',
  tafels: 'Maaltafels',
  deeltafels: 'Deeltafels',
  hoofdrekenen: 'Hoofdrekenen',
  cijferen: 'Cijferen',
  breuken: 'Breuken',
  geld: 'Geld',
  klok: 'Kloklezen',
  kalender: 'Kalender',
  meten: 'Meten',
  wegen: 'Wegen',
  meetkunde: 'Meetkunde',
  vraagstukken: 'Vraagstukken',
  logisch: 'Logisch denken',
  splitsen: 'Splitsen',
  kommagetallen: 'Kommagetallen',
  procenten: 'Procenten',
  oppervlakte: 'Oppervlakte',
  inhoud: 'Inhoud en volume',
  schaal: 'Schaal en verhoudingen',
  gemiddelde: 'Gemiddelde en tabellen',
  delers: 'Delers en veelvouden'
};

export type Gen = (r: Rand, g: Grade, id: string, d: 1 | 2 | 3) => Question;
const S = 'rekenen' as const;

const maxFor = (g: Grade, d: number) => (g === 2 ? [20, 50, 100][d - 1] : [100, 500, 1000][d - 1]);

const getallen: Gen = (r, g, id, d) => {
  const max = maxFor(g, d);
  const goal = `g${g}-rek-getallen`;
  const v = int(r, 0, 4);
  if (v === 0) {
    const n = int(r, 1, max - 1);
    return choice(r, { id, subject: S, goal, difficulty: d, hint: 'Tel één verder.', explain: `Na ${n} komt ${n + 1}.` }, `Welk getal komt na ${n}?`, n + 1, nearby(r, n + 1));
  }
  if (v === 1) {
    const a = int(r, 0, max);
    let b = int(r, 0, max);
    if (b === a) b = a === max ? a - 1 : a + 1;
    const ans = a > b ? '>' : '<';
    return choice(r, { id, subject: S, goal, difficulty: d, hint: 'De bek van de krokodil eet het grootste getal.', explain: `${a} ${ans} ${b}, want ${Math.max(a, b)} is groter.` }, `Welk teken past? ${a} … ${b}`, ans, ['<', '>', '='].filter((x) => x !== ans));
  }
  if (v === 2) {
    const n = int(r, 11, max);
    const t = Math.floor(n / 10);
    const e = n % 10;
    if (g === 3 && n >= 100) {
      const h = Math.floor(n / 100);
      return input({ id, subject: S, goal, difficulty: d, hint: 'Kijk naar het eerste cijfer.', explain: `${n} = ${h} H + ${Math.floor((n % 100) / 10)} T + ${e} E.` }, `Hoeveel honderdtallen (H) heeft ${n}?`, h);
    }
    return input({ id, subject: S, goal, difficulty: d, hint: 'Tientallen staan links, eenheden rechts.', explain: `${n} = ${t} T + ${e} E.` }, `Hoeveel tientallen (T) heeft ${n}?`, t);
  }
  if (v === 3) {
    const step = g === 2 ? pick(r, [1, 2, 5, 10]) : pick(r, [2, 5, 10, 50, 100]);
    const min = 0;
    const max2 = step * 10;
    const ans = step * int(r, 1, 9);
    const q: NumberLineQuestion = {
      id, subject: S, goal, difficulty: d, kind: 'numberline', prompt: `Waar staat ${ans} op de getallenlijn?`, min, max: max2, step, answer: ans,
      hint: `Elke streep is ${step} verder.`, explain: `Tel per ${step}: ${ans} staat op streep ${ans / step}.`
    };
    return q;
  }
  const nums = sample(r, Array.from({ length: max }, (_, i) => i + 1), 4);
  const sorted = [...nums].sort((a, b) => a - b).map(String);
  return order(r, { id, subject: S, goal, difficulty: d, hint: 'Zoek eerst het kleinste getal.', explain: `Van klein naar groot: ${sorted.join(', ')}.` }, 'Zet van klein naar groot.', sorted);
};

const plusmin: Gen = (r, g, id, d) => {
  const goal = `g${g}-rek-plusmin`;
  const max = g === 2 ? [10, 20, 100][d - 1] : [100, 100, 1000][d - 1];
  const plus = r() < 0.5;
  let a: number, b: number;
  if (g === 2 && d === 3) {
    a = int(r, 2, 9) * 10 + int(r, 0, 9);
    b = pick(r, [int(r, 1, 9), int(r, 1, 5) * 10]);
  } else if (g === 3 && d === 3) {
    a = int(r, 1, 8) * 100 + int(r, 1, 9) * 10;
    b = pick(r, [int(r, 1, 9) * 10, int(r, 1, 9) * 100]);
  } else {
    a = int(r, 1, max - 1);
    b = int(r, 1, max - 1);
  }
  if (plus) {
    while (a + b > max) b = Math.max(1, Math.floor(b / 2));
    const ans = a + b;
    const m = { id, subject: S, goal, difficulty: d, hint: 'Splits het tweede getal als dat helpt.', explain: `${a} + ${b} = ${ans}.` };
    return r() < 0.5 ? input(m, `${a} + ${b} = ?`, ans) : choice(r, m, `${a} + ${b} = ?`, ans, nearby(r, ans));
  }
  if (b > a) [a, b] = [b, a];
  const ans = a - b;
  const m = { id, subject: S, goal, difficulty: d, hint: 'Tel terug of denk aan de plus-som.', explain: `${a} - ${b} = ${ans}, want ${ans} + ${b} = ${a}.` };
  return r() < 0.5 ? input(m, `${a} - ${b} = ?`, ans) : choice(r, m, `${a} - ${b} = ?`, ans, nearby(r, ans));
};

const tableSet = (g: Grade, d: number) => (g === 2 ? [[2, 10], [2, 5, 10], [2, 3, 4, 5, 10]][d - 1] : [[2, 3, 4, 5, 10], [6, 7, 8, 9], [2, 3, 4, 5, 6, 7, 8, 9]][d - 1]);

const tafels: Gen = (r, g, id, d) => {
  const t = pick(r, tableSet(g, d));
  const n = int(r, 1, 10);
  const ans = t * n;
  const goal = `g${g}-rek-tafels`;
  const m = { id, subject: S, goal, difficulty: d, hint: `Tel telkens ${t} verder.`, explain: `${n} × ${t} = ${ans}. Dat is ${n} keer ${t}.`, visual: n <= 5 ? Array(n).fill('●'.repeat(Math.min(t, 10))).join(' ') : undefined };
  const v = int(r, 0, 2);
  if (v === 0) return input(m, `${n} × ${t} = ?`, ans);
  if (v === 1) return choice(r, m, `${n} × ${t} = ?`, ans, [ans + t, Math.max(0, ans - t), ans + 1].filter((x) => x !== ans));
  return input({ ...m, hint: 'Welke tafel is het? Tel door.', explain: `${n} × ${t} = ${ans}, dus het ontbrekende getal is ${n}.` }, `… × ${t} = ${ans}`, n);
};

const deeltafels: Gen = (r, g, id, d) => {
  const t = pick(r, tableSet(g, d));
  const n = int(r, 1, 10);
  const total = t * n;
  const goal = `g${g}-rek-deeltafels`;
  const m = { id, subject: S, goal, difficulty: d, hint: `Denk aan de maaltafel van ${t}.`, explain: `${total} : ${t} = ${n}, want ${n} × ${t} = ${total}.` };
  if (r() < 0.5) return input(m, `${total} : ${t} = ?`, n);
  return choice(r, { ...m, visual: '🍪' }, `${total} koekjes eerlijk verdelen over ${t} kinderen. Hoeveel krijgt elk kind?`, n, nearby(r, n, 2, 1));
};

const hoofdrekenen: Gen = (r, g, id, d) => {
  const goal = `g${g}-rek-hoofdrekenen`;
  if (g === 2) {
    const a = int(r, 1, 9) * 10;
    const b = int(r, 1, 10 - a / 10) * 10;
    const ans = a + b;
    return input({ id, subject: S, goal, difficulty: d, hint: 'Reken met tientallen: 3 T + 4 T = 7 T.', explain: `${a} + ${b} = ${ans}.` }, `${a} + ${b} = ?`, ans);
  }
  const v = int(r, 0, 2);
  if (v === 0) {
    const a = int(r, 1, 9) * 100;
    const b = int(r, 1, 9) * 10;
    return input({ id, subject: S, goal, difficulty: d, hint: 'Honderdtallen en tientallen apart.', explain: `${a} + ${b} = ${a + b}.` }, `${a} + ${b} = ?`, a + b);
  }
  if (v === 1) {
    const a = int(r, 2, 9) * 100;
    const b = int(r, 1, a / 100 - 1) * 100;
    return input({ id, subject: S, goal, difficulty: d, hint: 'Denk: 7 H - 3 H.', explain: `${a} - ${b} = ${a - b}.` }, `${a} - ${b} = ?`, a - b);
  }
  const a = int(r, 2, 9);
  const b = pick(r, [10, 100]);
  return input({ id, subject: S, goal, difficulty: d, hint: `Bij × ${b} schuift elk cijfer een plaats naar links.`, explain: `${a} × ${b} = ${a * b}.` }, `${a} × ${b} = ?`, a * b);
};

const cijferen: Gen = (r, g, id, d) => {
  const goal = `g${g}-rek-cijferen`;
  const lim = g === 2 ? 99 : 999;
  let a = int(r, g === 2 ? 20 : 120, lim - 10);
  let b = int(r, 11, g === 2 ? 60 : 450);
  const plus = r() < 0.5;
  if (plus) {
    while (a + b > lim) a = Math.floor(a / 2);
    return input({ id, subject: S, goal, difficulty: d, hint: 'Schrijf onder elkaar. Begin bij de eenheden.', explain: `${a} + ${b} = ${a + b}. Eerst E, dan T${g === 3 ? ', dan H' : ''}.`, visual: `  ${String(a).padStart(4)}\n+ ${String(b).padStart(4)}` }, `Cijfer: ${a} + ${b}`, a + b);
  }
  if (b > a) [a, b] = [b, a];
  return input({ id, subject: S, goal, difficulty: d, hint: 'Schrijf onder elkaar. Lenen mag!', explain: `${a} - ${b} = ${a - b}.`, visual: `  ${String(a).padStart(4)}\n- ${String(b).padStart(4)}` }, `Cijfer: ${a} - ${b}`, a - b);
};

const breuken: Gen = (r, g, id, d) => {
  const goal = `g${g}-rek-breuken`;
  const parts = g === 2 ? [2, 4] : [2, 3, 4, 5, 10];
  const n = pick(r, parts);
  const name: Record<number, string> = { 2: 'de helft', 3: 'een derde', 4: 'een kwart', 5: 'een vijfde', 10: 'een tiende' };
  if (r() < 0.5 || d === 1) {
    const total = n * int(r, 1, g === 2 ? 5 : 10);
    const ans = total / n;
    return choice(r, { id, subject: S, goal, difficulty: d, hint: `Verdeel in ${n} gelijke delen.`, explain: `${name[n]} van ${total} is ${ans}, want ${total} : ${n} = ${ans}.`, visual: '🍓'.repeat(Math.min(total, 20)) }, `Hoeveel is ${name[n]} van ${total}?`, ans, nearby(r, ans, 2, 1));
  }
  const filled = int(r, 1, n - 1);
  const pie = '🟦'.repeat(filled) + '⬜'.repeat(n - filled);
  return choice(r, { id, subject: S, goal, difficulty: d, hint: 'Teller: gekleurde delen. Noemer: alle delen.', explain: `${filled} van de ${n} delen zijn gekleurd: ${filled}/${n}.`, visual: pie }, 'Welke breuk is gekleurd?', `${filled}/${n}`, [`${n - filled}/${n}`, `${filled}/${n + 1}`, `${n}/${filled}`]);
};

export const euro = (c: number) => (c % 100 === 0 ? `€ ${c / 100}` : `€ ${(c / 100).toFixed(2).replace('.', ',')}`);

const geld: Gen = (r, g, id, d) => {
  const goal = `g${g}-rek-geld`;
  const v = int(r, 0, 2);
  if (v === 0) {
    const coins = g === 2 ? [100, 200, 50, 20, 10] : [200, 100, 50, 20, 10, 5, 500, 1000];
    const chosen = Array.from({ length: d + 1 }, () => pick(r, coins));
    const sum = chosen.reduce((a, b) => a + b, 0);
    const opts = [sum + 10, sum - 10, sum + 100].filter((x) => x > 0 && x !== sum).map(euro);
    return choice(r, { id, subject: S, goal, difficulty: d, hint: 'Begin met het grootste bedrag.', explain: `${chosen.map(euro).join(' + ')} = ${euro(sum)}.`, visual: '🪙'.repeat(chosen.length) }, `Hoeveel geld is ${chosen.map(euro).join(' + ')}?`, euro(sum), opts);
  }
  if (v === 1) {
    const price = g === 2 ? int(r, 1, 9) * 100 : int(r, 2, 18) * 50;
    const paid = price < 500 ? 500 : price < 1000 ? 1000 : 2000;
    const back = paid - price;
    return choice(r, { id, subject: S, goal, difficulty: d, hint: `Tel verder van ${euro(price)} tot ${euro(paid)}.`, explain: `${euro(paid)} - ${euro(price)} = ${euro(back)}.`, visual: '🛒' }, `Je koopt iets van ${euro(price)} en betaalt met ${euro(paid)}. Hoeveel krijg je terug?`, euro(back), [back + 100, back + 50, Math.abs(back - 100) || 50].filter((x) => x !== back).map(euro));
  }
  const a = int(r, 1, 9);
  const b = int(r, 1, 9);
  const ans = (a + b) * 100;
  return choice(r, { id, subject: S, goal, difficulty: d, hint: 'Tel de euro’s samen.', explain: `€ ${a} + € ${b} = ${euro(ans)}.`, visual: '🍎🍌' }, `Een appel kost € ${a} en een banaan € ${b}. Hoeveel betaal je samen?`, euro(ans), [ans + 100, ans - 100, ans + 200].filter((x) => x > 0).map(euro));
};

export function clockLabel(h: number, m: number): string {
  const next = (h % 12) + 1;
  if (m === 0) return `${h} uur`;
  if (m === 30) return `half ${next}`;
  if (m === 15) return `kwart na ${h}`;
  if (m === 45) return `kwart voor ${next}`;
  if (m < 15) return `${m} over ${h}`;
  if (m < 30) return `${30 - m} voor half ${next}`;
  if (m < 45) return `${m - 30} over half ${next}`;
  return `${60 - m} voor ${next}`;
}

const klok: Gen = (r, g, id, d) => {
  const goal = `g${g}-rek-klok`;
  const mins = g === 2 ? [[0], [0, 30], [0, 15, 30, 45]][d - 1] : [[0, 15, 30, 45], [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55], [5, 10, 20, 25, 35, 40, 50, 55]][d - 1];
  const h = int(r, 1, 12);
  const m = pick(r, mins);
  const label = clockLabel(h, m);
  const v = int(r, 0, 2);
  if (v === 0) {
    const q: ClockQuestion = { id, subject: S, goal, difficulty: d, kind: 'clock', prompt: `Zet de klok op ${label}.`, hours: h, minutes: m, hint: 'De kleine wijzer toont het uur, de grote wijzer de minuten.', explain: `${label}: grote wijzer op ${m === 0 ? 12 : m / 5}, kleine wijzer bij ${h}.` };
    return q;
  }
  if (v === 1) {
    const others = new Set<string>();
    while (others.size < 3) {
      const oh = int(r, 1, 12);
      const om = pick(r, mins.length > 1 ? mins : [0, 30]);
      const l = clockLabel(oh, om);
      if (l !== label) others.add(l);
    }
    return choice(r, { id, subject: S, goal, difficulty: d, hint: 'Kijk eerst naar de grote wijzer.', explain: `De klok toont ${label}.`, visual: `clock:${h}:${m}` }, 'Hoe laat is het?', label, [...others]);
  }
  const dig = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  const others = [clockLabel(h % 12 + 1, m), clockLabel(h, (m + 30) % 60), clockLabel(h === 1 ? 12 : h - 1, m)].filter((x) => x !== label);
  return choice(r, { id, subject: S, goal, difficulty: d, hint: 'Het getal voor de dubbele punt is het uur.', explain: `${dig} is ${label}.` }, `De digitale klok toont ${dig}. Hoe zeg je dat?`, label, others);
};

export const DAYS = ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'];
export const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
export const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

const kalender: Gen = (r, g, id, d) => {
  const goal = `g${g}-rek-kalender`;
  const v = int(r, 0, g === 2 ? 2 : 3);
  if (v === 0) {
    const i = int(r, 0, 6);
    const step = d === 1 ? 1 : pick(r, [1, 2, 3]);
    const ans = DAYS[(i + step) % 7];
    return choice(r, { id, subject: S, goal, difficulty: d, hint: 'Zeg de dagen van de week op.', explain: `${step === 1 ? 'Na' : `${step} dagen na`} ${DAYS[i]} komt ${ans}.` }, step === 1 ? `Welke dag komt na ${DAYS[i]}?` : `Vandaag is het ${DAYS[i]}. Welke dag is het over ${step} dagen?`, ans, sample(r, DAYS.filter((x) => x !== ans), 3));
  }
  if (v === 1) {
    const i = int(r, 0, 11);
    const ans = MONTHS[(i + 1) % 12];
    return choice(r, { id, subject: S, goal, difficulty: d, hint: 'Zeg de maanden op, van januari tot december.', explain: `Na ${MONTHS[i]} komt ${ans}.` }, `Welke maand komt na ${MONTHS[i]}?`, ans, sample(r, MONTHS.filter((x) => x !== ans), 3));
  }
  if (v === 2) {
    const q = pick(r, [
      { p: 'Hoeveel dagen heeft een week?', a: 7, w: [5, 10, 12], x: 'Een week heeft 7 dagen.' },
      { p: 'Hoeveel maanden heeft een jaar?', a: 12, w: [10, 7, 52], x: 'Een jaar heeft 12 maanden.' },
      { p: 'Hoeveel uren heeft een dag?', a: 24, w: [12, 60, 7], x: 'Een dag heeft 24 uren.' }
    ]);
    return choice(r, { id, subject: S, goal, difficulty: d, hint: 'Denk aan de kalender thuis.', explain: q.x }, q.p, q.a, q.w);
  }
  const i = pick(r, [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  const ans = MONTH_DAYS[i];
  return choice(r, { id, subject: S, goal, difficulty: d, hint: 'Gebruik je knokkels: een knokkel is 31 dagen.', explain: `${MONTHS[i]} heeft ${ans} dagen.` }, `Hoeveel dagen heeft ${MONTHS[i]}?`, ans, [28, 30, 31].filter((x) => x !== ans).concat([29]));
};

const meten: Gen = (r, g, id, d) => {
  const goal = `g${g}-rek-meten`;
  if (g === 2) {
    const v = int(r, 0, 2);
    if (v === 0) {
      const m = int(r, 1, 5);
      return input({ id, subject: S, goal, difficulty: d, hint: '1 meter is 100 centimeter.', explain: `${m} m = ${m * 100} cm.` }, `${m} m = … cm`, m * 100);
    }
    if (v === 1) {
      const item = pick(r, [
        { t: 'een potlood', a: '15 cm', w: ['15 m', '1 cm', '150 m'] },
        { t: 'een deur', a: '2 m', w: ['2 cm', '20 m', '200 m'] },
        { t: 'een gom', a: '4 cm', w: ['4 m', '40 m', '400 cm'] },
        { t: 'een klaslokaal', a: '8 m', w: ['8 cm', '80 cm', '800 m'] }
      ]);
      return choice(r, { id, subject: S, goal, difficulty: d, hint: 'Denk na: past het in je hand?', explain: `${item.t} is ongeveer ${item.a} lang.` }, `Hoe lang is ${item.t} ongeveer?`, item.a, item.w);
    }
    const a = int(r, 2, 12);
    return choice(r, { id, subject: S, goal, difficulty: d, hint: 'Tel de hokjes van de lat.', explain: `De lijn is ${a} cm lang.`, visual: `ruler:${a}` }, 'Hoe lang is de lijn?', `${a} cm`, [`${a + 1} cm`, `${a - 1} cm`, `${a} m`]);
  }
  const v = int(r, 0, 3);
  if (v === 0) {
    const cm = int(r, 1, 9);
    return input({ id, subject: S, goal, difficulty: d, hint: '1 cm is 10 mm.', explain: `${cm} cm = ${cm * 10} mm.` }, `${cm} cm = … mm`, cm * 10);
  }
  if (v === 1) {
    const km = int(r, 1, 5);
    return input({ id, subject: S, goal, difficulty: d, hint: '1 km is 1000 m.', explain: `${km} km = ${km * 1000} m.` }, `${km} km = … m`, km * 1000);
  }
  if (v === 2) {
    const l = int(r, 1, 5);
    return input({ id, subject: S, goal, difficulty: d, hint: '1 liter is 10 deciliter.', explain: `${l} l = ${l * 10} dl.` }, `${l} l = … dl`, l * 10);
  }
  const item = pick(r, [
    { t: 'een emmer water', a: '10 l', w: ['10 dl', '10 cl', '100 l'] },
    { t: 'een glas melk', a: '2 dl', w: ['2 l', '20 l', '2 cl'] },
    { t: 'een badkuip', a: '150 l', w: ['150 dl', '15 cl', '1 l'] }
  ]);
  return choice(r, { id, subject: S, goal, difficulty: d, hint: 'Is het veel of weinig?', explain: `In ${item.t} gaat ongeveer ${item.a}.` }, `Hoeveel gaat er ongeveer in ${item.t}?`, item.a, item.w);
};

const wegen: Gen = (r, g, id, d) => {
  const goal = `g${g}-rek-wegen`;
  if (g === 3 && r() < 0.5) {
    const kg = int(r, 1, 5);
    return input({ id, subject: S, goal, difficulty: d, hint: '1 kg is 1000 g.', explain: `${kg} kg = ${kg * 1000} g.` }, `${kg} kg = … g`, kg * 1000);
  }
  const item = pick(r, [
    { t: 'Een fiets', a: 'kilogram (kg)', w: ['gram (g)'] },
    { t: 'Een appel', a: 'gram (g)', w: ['kilogram (kg)'] },
    { t: 'Een zak aardappelen', a: 'kilogram (kg)', w: ['gram (g)'] },
    { t: 'Een veer', a: 'gram (g)', w: ['kilogram (kg)'] },
    { t: 'Een hond', a: 'kilogram (kg)', w: ['gram (g)'] },
    { t: 'Een snoepje', a: 'gram (g)', w: ['kilogram (kg)'] }
  ]);
  if (g === 2 || r() < 0.5) {
    const a = int(r, 1, 9);
    const b = int(r, 1, 9);
    if (r() < 0.5) return choice(r, { id, subject: S, goal, difficulty: d, hint: 'Tel de kilo’s samen.', explain: `${a} kg + ${b} kg = ${a + b} kg.`, visual: '⚖️' }, `Op de weegschaal liggen ${a} kg en ${b} kg. Hoeveel is dat samen?`, `${a + b} kg`, nearby(r, a + b, 2, 1).map((x) => `${x} kg`));
  }
  return choice(r, { id, subject: S, goal, difficulty: d, hint: 'Zwaar: kilogram. Licht: gram.', explain: `${item.t} weeg je in ${item.a}.` }, `${item.t} weeg je in …`, item.a, item.w);
};

export const SHAPES = [
  { n: 'driehoek', c: 3, e: '🔺' },
  { n: 'vierkant', c: 4, e: '🟥' },
  { n: 'rechthoek', c: 4, e: '▬' },
  { n: 'vijfhoek', c: 5, e: '⬟' },
  { n: 'zeshoek', c: 6, e: '⬢' }
];

const meetkunde: Gen = (r, g, id, d) => {
  const goal = `g${g}-rek-meetkunde`;
  const v = int(r, 0, g === 2 ? 1 : 2);
  const s = pick(r, SHAPES);
  if (v === 0) return choice(r, { id, subject: S, goal, difficulty: d, hint: 'Tel de hoeken één voor één.', explain: `Een ${s.n} heeft ${s.c} hoeken.`, visual: s.e }, `Hoeveel hoeken heeft een ${s.n}?`, s.c, [3, 4, 5, 6, 0].filter((x) => x !== s.c));
  if (v === 1) {
    const q = pick(r, [
      { p: 'Welke vorm heeft geen hoeken?', a: 'cirkel', w: ['vierkant', 'driehoek', 'rechthoek'] },
      { p: 'Welke vorm heeft 4 even lange zijden?', a: 'vierkant', w: ['rechthoek', 'driehoek', 'cirkel'] },
      { p: 'Een dobbelsteen heeft de vorm van een …', a: 'kubus', w: ['bol', 'cilinder', 'kegel'] },
      { p: 'Een bal heeft de vorm van een …', a: 'bol', w: ['kubus', 'cilinder', 'piramide'] },
      { p: 'Een blik soep heeft de vorm van een …', a: 'cilinder', w: ['bol', 'kubus', 'kegel'] }
    ]);
    return choice(r, { id, subject: S, goal, difficulty: d, hint: 'Denk aan voorwerpen rondom jou.', explain: `Het antwoord is: ${q.a}.` }, q.p, q.a, q.w);
  }
  const a = int(r, 2, 9);
  const b = int(r, 2, 9);
  const per = 2 * (a + b);
  return input({ id, subject: S, goal, difficulty: d, hint: 'Omtrek: tel alle zijden samen.', explain: `${a} + ${b} + ${a} + ${b} = ${per} cm.` }, `Een rechthoek is ${a} cm lang en ${b} cm breed. Hoe groot is de omtrek in cm?`, per);
};

export const NAMES = ['Lina', 'Adam', 'Noor', 'Milan', 'Yasmine', 'Lars', 'Amira', 'Finn', 'Sara', 'Ilias', 'Emma', 'Nora'];

const vraagstukken: Gen = (r, g, id, d) => {
  const goal = `g${g}-rek-vraagstukken`;
  const n = pick(r, NAMES);
  const t = int(r, 0, 9);
  const base = { id, subject: S, goal, difficulty: d } as const;
  if (t === 0) {
    const a = int(r, 3, g === 2 ? 20 : 60);
    const b = int(r, 2, g === 2 ? 15 : 40);
    return input({ ...base, hint: 'Erbij krijgen: optellen.', explain: `${a} + ${b} = ${a + b} knikkers.`, visual: '🔵' }, `${n} heeft ${a} knikkers. ${n} krijgt er nog ${b}. Hoeveel knikkers heeft ${n} nu?`, a + b);
  }
  if (t === 1) {
    const a = int(r, 10, g === 2 ? 30 : 90);
    const b = int(r, 2, a - 1);
    return input({ ...base, hint: 'Weggeven: aftrekken.', explain: `${a} - ${b} = ${a - b} stickers.`, visual: '⭐' }, `${n} heeft ${a} stickers en geeft er ${b} weg. Hoeveel blijven er over?`, a - b);
  }
  if (t === 2) {
    const per = pick(r, tableSet(g, d));
    const k = int(r, 2, 10);
    return input({ ...base, hint: 'Telkens evenveel: vermenigvuldigen.', explain: `${k} × ${per} = ${k * per} eieren.`, visual: '🥚' }, `In elk doosje zitten ${per} eieren. Hoeveel eieren zitten er in ${k} doosjes?`, k * per);
  }
  if (t === 3) {
    const per = pick(r, tableSet(g, d));
    const k = int(r, 2, 10);
    return input({ ...base, hint: 'Eerlijk verdelen: delen.', explain: `${k * per} : ${per} = ${k}.`, visual: '🍬' }, `${k * per} snoepjes worden eerlijk verdeeld over ${per} kinderen. Hoeveel krijgt elk kind?`, k);
  }
  if (t === 4) {
    const start = int(r, 7, 9);
    const dur = int(r, 1, 3);
    return choice(r, { ...base, hint: 'Tel de uren verder.', explain: `${start} uur + ${dur} uur = ${start + dur} uur.`, visual: '🕘' }, `De film begint om ${start} uur en duurt ${dur} uur. Hoe laat is hij gedaan?`, `${start + dur} uur`, [`${start + dur + 1} uur`, `${start + dur - 2} uur`, `${start} uur`]);
  }
  if (t === 5) {
    // wisselgeld
    const price = g === 2 ? int(r, 2, 9) : int(r, 11, 45);
    const paid = g === 2 ? 10 : price <= 20 ? 20 : 50;
    return input({ ...base, hint: 'Wat je terugkrijgt = wat je geeft min de prijs.', explain: `${paid} - ${price} = ${paid - price} euro terug.`, visual: '💶' }, `${n} koopt een boek van ${price} euro en betaalt met ${paid} euro. Hoeveel euro krijgt ${n} terug?`, paid - price);
  }
  if (t === 6) {
    // vergelijken: hoeveel meer
    const a = int(r, 5, g === 2 ? 40 : 300);
    const b = a + int(r, 2, g === 2 ? 25 : 200);
    const m = pick(r, NAMES.filter((x) => x !== n));
    return input({ ...base, hint: 'Hoeveel meer? Trek het kleinste getal af van het grootste.', explain: `${b} - ${a} = ${b - a}.`, visual: '📚' }, `${n} las ${a} bladzijden. ${m} las er ${b}. Hoeveel bladzijden las ${m} meer?`, b - a);
  }
  if (t === 7) {
    // twee stappen
    const a = int(r, 10, g === 2 ? 30 : 80);
    const b = int(r, 2, 9);
    const c = int(r, 2, Math.min(a + b - 1, 20));
    return input({ ...base, hint: 'Twee stappen: eerst erbij, dan eraf.', explain: `${a} + ${b} = ${a + b}, en ${a + b} - ${c} = ${a + b - c}.`, visual: '🚌' }, `Op de bus zitten ${a} mensen. Er stappen ${b} mensen op en ${c} mensen af. Hoeveel mensen zitten er nu op de bus?`, a + b - c);
  }
  if (t === 8) {
    // meten
    const len = g === 2 ? int(r, 2, 9) * 10 : int(r, 12, 60) * 5;
    const k = int(r, 2, g === 2 ? 3 : 5);
    return input({ ...base, hint: 'Leg de stukken achter elkaar: vermenigvuldigen of optellen.', explain: `${k} × ${len} = ${k * len}, dus ${k * len} cm.`, visual: '📏' }, `${n} legt ${k} linten van ${len} cm achter elkaar. Hoe lang is dat samen, in cm?`, k * len);
  }
  // groepjes maken, met rest in het 3de leerjaar
  const per = pick(r, g === 2 ? [2, 5, 10] : [3, 4, 5, 6]);
  const groups = int(r, 2, 9);
  const rest = g === 3 && d >= 2 ? int(r, 1, per - 1) : 0;
  const total = groups * per + rest;
  return input({ ...base, hint: `Hoeveel keer past ${per} in ${total}?`, explain: rest ? `${total} : ${per} = ${groups}, rest ${rest}. Er zijn ${groups} volle groepjes.` : `${total} : ${per} = ${groups} groepjes.`, visual: '👫' }, `${total} kinderen maken groepjes van ${per}. Hoeveel volle groepjes zijn er?`, groups);
};

const logisch: Gen = (r, g, id, d) => {
  const goal = `g${g}-rek-logisch`;
  const v = int(r, 0, 2);
  if (v === 0) {
    const step = pick(r, g === 2 ? [1, 2, 5, 10] : [3, 4, 25, 50, 100]);
    const start = int(r, 0, 20) * (step > 10 ? 1 : 1);
    const seq = Array.from({ length: 4 }, (_, i) => start + i * step);
    const ans = start + 4 * step;
    return input({ id, subject: S, goal, difficulty: d, hint: 'Hoeveel komt er telkens bij?', explain: `Er komt telkens ${step} bij: ${ans}.` }, `Welk getal komt hierna? ${seq.join(', ')}, …`, ans);
  }
  if (v === 1) {
    const pat = pick(r, [['🔴', '🔵'], ['⭐', '⭐', '🌙'], ['🟢', '🟡', '🔴'], ['🐱', '🐶', '🐶']]);
    const len = 7;
    const seq = Array.from({ length: len }, (_, i) => pat[i % pat.length]);
    const ans = pat[len % pat.length];
    return choice(r, { id, subject: S, goal, difficulty: d, hint: 'Zoek het stukje dat steeds terugkomt.', explain: `Het patroon is ${pat.join(' ')}. Daarna komt ${ans}.` }, `Wat komt er hierna? ${seq.join(' ')} …`, ans, [...new Set(['🔴', '🔵', '⭐', '🌙', '🟢', '🟡', '🐱', '🐶'].filter((x) => x !== ans))].slice(0, 3));
  }
  const a = int(r, 2, 9);
  const b = int(r, 2, 9);
  return input({ id, subject: S, goal, difficulty: d, hint: 'Welk getal plus het eerste geeft het totaal?', explain: `${a} + ${b} = ${a + b}, dus het ontbrekende getal is ${b}.` }, `${a} + ? = ${a + b}`, b);
};

/** Generatoren voor het 2de en 3de leerjaar. Andere leerjaren: mathQuestion() in mathGrades.ts. */
export const MATH_GENERATORS: Record<CoreMathTopic, Gen> = {
  getallen, plusmin, tafels, deeltafels, hoofdrekenen, cijferen, breuken, geld, klok, kalender, meten, wegen, meetkunde, vraagstukken, logisch
};
