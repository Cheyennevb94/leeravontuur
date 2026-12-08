// Fase 8: rekengeneratoren voor het 1ste, 4de, 5de en 6de leerjaar.
// Het 2de en 3de leerjaar blijven de bevroren generatoren in math.ts gebruiken
// (zie mathQuestion onderaan en snapshot.test.ts).
// Elk antwoord wordt berekend, nooit ingetypt; content.test.ts rekent opnieuw na.
import type { ClockQuestion, Grade, NumberLineQuestion, Question } from '../domain/types';
import { int, pick, sample, shuffle, type Rand } from '../domain/rng';
import { choice, input, nearby, order } from './helpers';
import { clockLabel, DAYS, euro, MATH_GENERATORS, MONTH_DAYS, MONTHS, NAMES, SHAPES, type CoreMathTopic, type Gen, type MathTopic } from './math';

const S = 'rekenen' as const;
type D = 1 | 2 | 3;
type Lvl = 1 | 4 | 5 | 6;

/** Niveau van de generator: 1ste lj. → 1, 4de → 4, 5de → 5, 6de → 6. (2 → 1 en 3 → 4 enkel als vangnet voor nieuwe onderwerpen.) */
const lvl = (g: Grade): Lvl => (g <= 2 ? 1 : g <= 4 ? 4 : (g as 5 | 6));

// ---------- hulpfuncties ----------

/** Getal met spaties per duizendtal vanaf 10 000 (Vlaamse schrijfwijze: 12 500). */
export function nf(n: number): string {
  const s = String(Math.abs(n));
  const out = Math.abs(n) >= 10000 ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : s;
  return (n < 0 ? '-' : '') + out;
}

/** Kommagetal uit een geheel aantal eenheden van 10^-places: dec(125, 2) = "1,25". Nullen achteraan vallen weg. */
export function dec(units: number, places: number): string {
  const neg = units < 0;
  const s = String(Math.abs(units)).padStart(places + 1, '0');
  const whole = Number(s.slice(0, s.length - places));
  const frac = places ? s.slice(s.length - places).replace(/0+$/, '') : '';
  return (neg ? '-' : '') + nf(whole) + (frac ? ',' + frac : '');
}

export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;
/** Vereenvoudigde breuk als tekst; een geheel getal als n/1. */
export function fracStr(n: number, d: number): string {
  const g = gcd(n, d);
  const nn = n / g;
  const dd = d / g;
  return dd === 1 ? String(nn) : `${nn}/${dd}`;
}
const sameValue = (a: [number, number], b: [number, number]) => a[0] * b[1] === b[0] * a[1];

/** Numerieke invoer; grote getallen mogen ook met spaties of punten getypt worden. */
function numIn(m: Meta, prompt: string, n: number) {
  const acc = n >= 10000 ? [nf(n), nf(n).replace(/ /g, '.')] : undefined;
  return input(m, prompt, n, 'numeric', acc);
}
/** Tekstinvoer voor kommagetallen (komma of punt mag). */
const decIn = (m: Meta, prompt: string, ans: string) => input(m, prompt, ans, 'text');

type Meta = { id: string; subject: typeof S; goal: string; difficulty: D; hint: string; explain: string; visual?: string };
const meta = (id: string, g: Grade, topic: MathTopic, d: D, hint: string, explain: string, visual?: string): Meta => ({ id, subject: S, goal: `g${g}-rek-${topic}`, difficulty: d, hint, explain, visual });

const cmpSign = (a: number, b: number) => (a > b ? '>' : a < b ? '<' : '=');
const ordinal = (n: number) => `${n}${n === 1 || n === 8 || n >= 20 ? 'ste' : 'de'}`;
const roundTo = (n: number, step: number) => Math.floor((n + step / 2) / step) * step;
const PLACE = [
  { n: 'eenheden', v: 1 },
  { n: 'tientallen', v: 10 },
  { n: 'honderdtallen', v: 100 },
  { n: 'duizendtallen', v: 1000 },
  { n: 'tienduizendtallen', v: 10000 },
  { n: 'honderdduizendtallen', v: 100000 },
  { n: 'miljoenen', v: 1000000 }
];
const digitAt = (n: number, v: number) => Math.floor(n / v) % 10;

// ---------- getallen ----------

const getallen: Gen = (r, g, id, d) => {
  const L = lvl(g);
  const M = (h: string, x: string, vis?: string) => meta(id, g, 'getallen', d, h, x, vis);
  if (L === 1) {
    const max = d === 1 ? 10 : 20;
    const v = int(r, 0, 5);
    if (v === 0) {
      const n = int(r, 2, 10);
      return choice(r, M('Tel de bolletjes één voor één. Wijs ze aan.', `Er zijn ${n} bolletjes.`, '🔴'.repeat(n)), 'Hoeveel bolletjes zie je?', n, nearby(r, n, 2, 1));
    }
    if (v === 1) {
      const n = int(r, 0, max - 1);
      return choice(r, M('Tel één verder.', `Na ${n} komt ${n + 1}.`), `Welk getal komt na ${n}?`, n + 1, nearby(r, n + 1, 2));
    }
    if (v === 2) {
      const n = int(r, 1, max);
      return choice(r, M('Tel één terug.', `Voor ${n} komt ${n - 1}.`), `Welk getal komt voor ${n}?`, n - 1, nearby(r, n - 1, 2));
    }
    if (v === 3) {
      const a = int(r, 0, max);
      const b = r() < 0.2 ? a : int(r, 0, max);
      const s = cmpSign(a, b);
      return choice(r, M('Welk getal is het grootst? Of zijn ze even groot?', a === b ? `${a} en ${b} zijn even groot: ${a} = ${b}.` : `${a} ${s} ${b}, want ${Math.max(a, b)} is groter.`), `Welk teken past? ${a} … ${b}`, s, ['<', '>', '='].filter((x) => x !== s));
    }
    if (v === 4) {
      const ans = int(r, 1, max - 1);
      const q: NumberLineQuestion = { ...M('Elke streep is 1 verder. Tel vanaf 0.', `Tel vanaf 0: ${ans} staat op streep ${ans}.`), kind: 'numberline', prompt: `Waar staat ${ans} op de getallenlijn?`, min: 0, max, step: 1, answer: ans };
      return q;
    }
    const nums = sample(r, Array.from({ length: max + 1 }, (_, i) => i), 4);
    const sorted = [...nums].sort((a, b) => a - b).map(String);
    return order(r, M('Zoek eerst het kleinste getal.', `Van klein naar groot: ${sorted.join(', ')}.`), 'Zet van klein naar groot.', sorted);
  }
  if (L === 4) {
    const v = int(r, 0, 6);
    const n = int(r, 1000, 9999);
    if (v === 0) {
      const p = pick(r, PLACE.slice(0, 4));
      const dg = digitAt(n, p.v);
      return numIn(M('E, T, H, D: van rechts naar links.', `${n} = ${digitAt(n, 1000)} D + ${digitAt(n, 100)} H + ${digitAt(n, 10)} T + ${digitAt(n, 1)} E. Bij de ${p.n} staat ${dg}.`), `Welk cijfer staat bij de ${p.n} in ${n}?`, dg);
    }
    if (v === 1) {
      const [a, b, c, e] = [int(r, 1, 9), int(r, 0, 9), int(r, 0, 9), int(r, 0, 9)];
      const ans = a * 1000 + b * 100 + c * 10 + e;
      return numIn(M('Schrijf de cijfers naast elkaar: D H T E. Een 0 mag je niet vergeten.', `${a} D + ${b} H + ${c} T + ${e} E = ${ans}.`), `Welk getal is ${a} D + ${b} H + ${c} T + ${e} E?`, ans);
    }
    if (v === 2) {
      const step = d === 1 ? 10 : d === 2 ? 100 : pick(r, [100, 1000]);
      const ans = roundTo(n, step);
      return numIn(M(`Kijk naar het cijfer rechts van de ${step === 10 ? 'tientallen' : step === 100 ? 'honderdtallen' : 'duizendtallen'}. 5 of meer: naar boven.`, `${n} afgerond op ${step} is ${ans}.`), `Rond ${n} af op ${step}.`, ans);
    }
    if (v === 3) {
      const step = pick(r, [100, 500, 1000]);
      const ans = step * int(r, 1, 9);
      const q: NumberLineQuestion = { ...M(`Elke streep is ${step} verder.`, `Tel per ${step}: ${ans} staat op streep ${ans / step}.`), kind: 'numberline', prompt: `Waar staat ${ans} op de getallenlijn?`, min: 0, max: step * 10, step, answer: ans };
      return q;
    }
    if (v === 4) {
      const a = n;
      const b = Math.floor(a / 1000) * 1000 + int(r, 0, 999);
      const s = cmpSign(a, b);
      return choice(r, M('Vergelijk cijfer per cijfer, van links naar rechts.', `${a} ${s} ${b}.`), `Welk teken past? ${a} … ${b}`, s, ['<', '>', '='].filter((x) => x !== s));
    }
    if (v === 5) {
      const add = pick(r, [10, 100, 1000]);
      const b = Math.min(n, 8999);
      return choice(r, M(`Welk cijfer verandert als je er ${add} bijdoet?`, `${b} + ${add} = ${b + add}.`), `Welk getal is ${add} meer dan ${b}?`, b + add, [b + 1, b + (add === 10 ? 100 : 10), b + (add === 1000 ? 100 : 1000), b - add].filter((x) => x !== b + add));
    }
    const nums = sample(r, Array.from({ length: 90 }, (_, i) => 1000 + i * 97), 4).map((x) => x + int(r, 0, 9));
    const sorted = [...new Set(nums)].sort((a, b) => a - b).map(String);
    return order(r, M('Vergelijk eerst de duizendtallen.', `Van klein naar groot: ${sorted.join(', ')}.`), 'Zet van klein naar groot.', sorted);
  }
  if (L === 5) {
    const v = int(r, 0, 6);
    const n = int(r, 100000, 999999);
    if (v === 0) {
      const p = pick(r, PLACE.slice(2, 6));
      const dg = digitAt(n, p.v);
      return numIn(M('Lees van rechts naar links: E, T, H, D, TD, HD.', `In ${nf(n)} staat ${dg} bij de ${p.n}.`), `Welk cijfer staat bij de ${p.n} in ${nf(n)}?`, dg);
    }
    if (v === 1) {
      const [a, b, c] = [int(r, 1, 9), int(r, 0, 9), int(r, 1, 9)];
      const ans = a * 100000 + b * 10000 + c * 1000;
      return numIn(M('HD = 100 000, TD = 10 000, D = 1 000.', `${a} HD + ${b} TD + ${c} D = ${nf(ans)}.`), `Welk getal is ${a} HD + ${b} TD + ${c} D?`, ans);
    }
    if (v === 2) {
      const step = d === 1 ? 1000 : pick(r, [1000, 10000, 100000]);
      const ans = roundTo(n, step);
      return numIn(M('Kijk naar het cijfer rechts van de plaats waarop je afrondt. 5 of meer: naar boven.', `${nf(n)} afgerond op ${nf(step)} is ${nf(ans)}.`), `Rond ${nf(n)} af op ${nf(step)}.`, ans);
    }
    if (v === 3) {
      const step = pick(r, [10000, 100000]);
      const ans = step * int(r, 1, 9);
      const q: NumberLineQuestion = { ...M(`Elke streep is ${nf(step)} verder.`, `Tel per ${nf(step)}: ${nf(ans)} staat op streep ${ans / step}.`), kind: 'numberline', prompt: `Waar staat ${nf(ans)} op de getallenlijn?`, min: 0, max: step * 10, step, answer: ans };
      return q;
    }
    if (v === 4) {
      const f = pick(r, [
        { p: 'Hoeveel nullen heeft één miljoen (1 000 000)?', a: 6, w: [5, 7, 9], x: 'Eén miljoen = 1 000 000: zes nullen.' },
        { p: 'Hoeveel nullen heeft één miljard?', a: 9, w: [6, 8, 12], x: 'Eén miljard = 1 000 000 000: negen nullen.' },
        { p: 'Eén miljoen is hoeveel keer duizend?', a: 1000, w: [100, 10, 10000], x: '1 000 × 1 000 = 1 000 000.' },
        { p: 'Eén miljard is hoeveel miljoen?', a: 1000, w: [100, 10, 1000000], x: '1 000 miljoen = 1 miljard.' }
      ]);
      return choice(r, M('Schrijf het getal op en tel de nullen.', f.x), f.p, nf(f.a), f.w.map(nf));
    }
    if (v === 5) {
      const b = Math.floor(n / 10000) * 10000 + int(r, 0, 9999);
      const s = cmpSign(n, b);
      return choice(r, M('Vergelijk van links naar rechts.', `${nf(n)} ${s} ${nf(b)}.`), `Welk teken past? ${nf(n)} … ${nf(b)}`, s, ['<', '>', '='].filter((x) => x !== s));
    }
    const add = pick(r, [1000, 10000, 100000]);
    const b = Math.min(n, 899999);
    return choice(r, M('Welk cijfer verandert?', `${nf(b)} + ${nf(add)} = ${nf(b + add)}.`), `Welk getal is ${nf(add)} meer dan ${nf(b)}?`, nf(b + add), [b + add / 10, b + add * 10, b - add].filter((x) => x > 0 && x !== b + add).map(nf));
  }
  // 6de leerjaar
  const v = int(r, 0, 5);
  const n = int(r, 1000000, 99999999);
  if (v === 0) {
    const p = pick(r, PLACE.slice(3, 7));
    const dg = digitAt(n, p.v);
    return numIn(M('Zet het getal in een tabel: M, HD, TD, D, H, T, E.', `In ${nf(n)} staat ${dg} bij de ${p.n}.`), `Welk cijfer staat bij de ${p.n} in ${nf(n)}?`, dg);
  }
  if (v === 1) {
    const step = pick(r, [100000, 1000000]);
    const ans = roundTo(n, step);
    return numIn(M('Kijk naar het cijfer rechts van de plaats waarop je afrondt.', `${nf(n)} afgerond op ${nf(step)} is ${nf(ans)}.`), `Rond ${nf(n)} af op ${nf(step)}.`, ans);
  }
  if (v === 2) {
    const t = int(r, -8, 4);
    const up = int(r, 2, 10);
    const ans = t + up;
    return choice(r, M('Tel op de thermometer naar boven. Onder 0 staan de min-getallen.', `${t} °C en ${up} graden warmer is ${ans} °C.`, '🌡️'), `Het is ${t} °C. Het wordt ${up} graden warmer. Hoe warm is het dan?`, `${ans} °C`, [`${ans + 2} °C`, `${t - up} °C`, `${-ans === ans ? ans + 1 : -ans} °C`, `${ans - 1} °C`]);
  }
  if (v === 3) {
    const a = int(r, 1, 40) * 1000;
    const b = a + int(r, 1, 30) * 2000;
    const ans = (a + b) / 2;
    return numIn(M('Het midden ligt even ver van beide getallen. Tel ze op en deel door 2.', `(${nf(a)} + ${nf(b)}) : 2 = ${nf(ans)}.`), `Welk getal ligt precies in het midden tussen ${nf(a)} en ${nf(b)}?`, ans);
  }
  if (v === 4) {
    const b = Math.floor(n / 100000) * 100000 + int(r, 0, 99999);
    const s = cmpSign(n, b);
    return choice(r, M('Vergelijk van links naar rechts.', `${nf(n)} ${s} ${nf(b)}.`), `Welk teken past? ${nf(n)} … ${nf(b)}`, s, ['<', '>', '='].filter((x) => x !== s));
  }
  const step = pick(r, [1000000, 10000000]);
  const ans = step * int(r, 1, 9);
  const q: NumberLineQuestion = { ...M(`Elke streep is ${nf(step)} verder.`, `Tel per ${nf(step)}: ${nf(ans)} staat op streep ${ans / step}.`), kind: 'numberline', prompt: `Waar staat ${nf(ans)} op de getallenlijn?`, min: 0, max: step * 10, step, answer: ans };
  return q;
};

// ---------- splitsen ----------

const splitsen: Gen = (r, g, id, d) => {
  const L = lvl(g);
  const M = (h: string, x: string, vis?: string) => meta(id, g, 'splitsen', d, h, x, vis);
  if (L === 1) {
    const v = int(r, 0, 3);
    if (v === 3 && d >= 2) {
      const n = int(r, 11, 19);
      return numIn(M('Een getal tussen 10 en 20 is 10 en nog wat.', `${n} = 10 + ${n - 10}.`), `${n} = 10 + …`, n - 10);
    }
    const T = d === 1 ? int(r, 3, 6) : int(r, 5, 10);
    const a = int(r, 1, T - 1);
    if (v === 0) return numIn(M('Hoeveel moet er nog bij om samen het getal te krijgen?', `${a} + ${T - a} = ${T}.`, '🟡'.repeat(a) + '⚪'.repeat(T - a)), `Splits ${T}: ${a} en …`, T - a);
    if (v === 1) {
      const ans = `${a} en ${T - a}`;
      return choice(r, M(`Tel de twee getallen samen. Krijg je ${T}?`, `${a} + ${T - a} = ${T}.`), `Welke twee getallen zijn samen ${T}?`, ans, [`${a} en ${T - a + 1}`, `${a + 1} en ${T - a + 1}`, `${a} en ${Math.abs(T - a - 1) === T - a ? T - a + 2 : Math.abs(T - a - 1)}`]);
    }
    const b = int(r, 1, 9);
    return numIn(M('Verliefde harten: samen zijn ze 10.', `${b} + ${10 - b} = 10.`), `10 = ${b} + …`, 10 - b);
  }
  const big = L === 4 ? int(r, 1000, 9999) : int(r, 10000, 999999);
  const parts = PLACE.filter((p) => p.v <= big).map((p) => digitAt(big, p.v) * p.v).filter((x) => x > 0).reverse();
  const hide = int(r, 0, parts.length - 1);
  const shown = parts.map((p, i) => (i === hide ? '…' : nf(p)));
  return numIn(M('Splits in D, H, T en E (of nog grotere delen).', `${nf(big)} = ${parts.map(nf).join(' + ')}.`), `${nf(big)} = ${shown.join(' + ')}`, parts[hide]);
};

// ---------- optellen en aftrekken ----------

const plusmin: Gen = (r, g, id, d) => {
  const L = lvl(g);
  let a: number, b: number;
  const plus = r() < 0.5;
  if (L === 1) {
    if (d === 1) {
      a = int(r, 0, 10);
      b = plus ? int(r, 0, 10 - a) : int(r, 0, a);
    } else if (d === 2) {
      // tot 20 zonder brug over 10
      const e = int(r, 0, 8);
      a = plus ? 10 + e : 10 + int(r, 1, 9);
      b = plus ? int(r, 0, 9 - e) : int(r, 0, a - 10);
    } else {
      // met brug over 10
      if (plus) {
        a = int(r, 5, 9);
        b = int(r, 11 - a, 9);
      } else {
        a = int(r, 11, 18);
        b = int(r, a - 9, 9);
      }
    }
  } else if (L === 4) {
    const unit = d === 1 ? 10 : d === 2 ? 100 : 50;
    a = int(r, 10, 90) * unit;
    b = int(r, 1, 40) * unit;
    if (plus) while (a + b > 9999) b = Math.floor(b / 2 / unit) * unit || unit;
  } else if (L === 5) {
    const unit = d === 1 ? 1000 : d === 2 ? 500 : 100;
    a = int(r, 10, 600) * unit;
    b = int(r, 1, 300) * unit;
  } else {
    const unit = d === 1 ? 10000 : d === 2 ? 5000 : 1000;
    a = int(r, 20, 900) * unit;
    b = int(r, 1, 400) * unit;
  }
  if (!plus && b > a) [a, b] = [b, a];
  const ans = plus ? a + b : a - b;
  const p = `${nf(a)} ${plus ? '+' : '-'} ${nf(b)} = ?`;
  const M = meta(id, g, 'plusmin', d, plus ? (L === 1 ? 'Tel verder. Over de 10? Maak eerst 10 vol.' : 'Tel eerst de grootste delen op, dan de rest.') : L === 1 ? 'Tel terug. Onder de 10? Ga eerst naar 10.' : 'Trek eerst de grootste delen af, dan de rest.', plus ? `${nf(a)} + ${nf(b)} = ${nf(ans)}.` : `${nf(a)} - ${nf(b)} = ${nf(ans)}, want ${nf(ans)} + ${nf(b)} = ${nf(a)}.`);
  if (L === 1 && r() < 0.2 && plus) return numIn({ ...M, hint: 'Hoeveel moet er nog bij?', explain: `${a} + ${b} = ${ans}, dus het ontbrekende getal is ${b}.` }, `${a} + … = ${ans}`, b);
  return r() < 0.5 ? numIn(M, p, ans) : choice(r, M, p, nf(ans), nearby(r, ans, L === 1 ? 2 : L === 4 ? 100 : 1000).map(nf));
};

// ---------- tafels ----------

const tafels: Gen = (r, g, id, d) => {
  const L = lvl(g);
  if (L === 1) {
    const n = int(r, 1, d === 1 ? 5 : 10);
    return numIn(meta(id, g, 'tafels', d, 'Het dubbel: twee keer hetzelfde getal.', `Het dubbel van ${n} is ${n} + ${n} = ${2 * n}.`, '🟢'.repeat(n) + ' ' + '🟢'.repeat(n)), `Wat is het dubbel van ${n}?`, 2 * n);
  }
  if (L === 4) {
    const t = pick(r, d === 1 ? [2, 3, 4, 5, 10] : d === 2 ? [6, 7, 8, 9] : [2, 3, 4, 5, 6, 7, 8, 9]);
    const n = int(r, 1, 10);
    const ans = t * n;
    const M = meta(id, g, 'tafels', d, `Ken je een buur? ${n === 10 ? `10 × ${t} = ${10 * t}` : `5 × ${t} = ${5 * t}`} helpt.`, `${n} × ${t} = ${ans}.`);
    const v = int(r, 0, 2);
    if (v === 0) return numIn(M, `${n} × ${t} = ?`, ans);
    if (v === 1) return choice(r, M, `${n} × ${t} = ?`, ans, [ans + t, ans - t, ans + 1].filter((x) => x >= 0 && x !== ans));
    return numIn({ ...M, explain: `${n} × ${t} = ${ans}, dus het ontbrekende getal is ${n}.` }, `… × ${t} = ${ans}`, n);
  }
  // 5de en 6de: tafels met tientallen en honderdtallen
  const t = int(r, 2, 9);
  const n = int(r, 2, 9);
  const f1 = pick(r, L === 5 ? [1, 10] : [10, 100]);
  const f2 = pick(r, d === 1 ? [1] : [1, 10]);
  const a = t * f1;
  const b = n * f2;
  const ans = a * b;
  const M = meta(id, g, 'tafels', d, `Reken eerst ${t} × ${n} en zet de nullen erachter.`, `${t} × ${n} = ${t * n}, dus ${nf(a)} × ${nf(b)} = ${nf(ans)}.`);
  if (r() < 0.3) return numIn({ ...M, explain: `${nf(a)} × ${nf(b)} = ${nf(ans)}, dus het ontbrekende getal is ${nf(b)}.` }, `${nf(a)} × … = ${nf(ans)}`, b);
  return numIn(M, `${nf(a)} × ${nf(b)} = ?`, ans);
};

// ---------- delen ----------

const deeltafels: Gen = (r, g, id, d) => {
  const L = lvl(g);
  if (L === 1) {
    const per = int(r, 1, 5);
    const k = int(r, 2, 3);
    return choice(r, meta(id, g, 'deeltafels', d, 'Geef om de beurt aan elk kind één koekje.', `${per * k} koekjes eerlijk verdelen over ${k} kinderen: elk kind krijgt ${per}.`, '🍪'.repeat(per * k)), `${per * k} koekjes eerlijk verdelen over ${k} kinderen. Hoeveel krijgt elk kind?`, per, nearby(r, per, 2, 1));
  }
  if (L === 4) {
    const b = int(r, 2, 9);
    const q = int(r, 2, 10);
    const rest = d === 1 ? 0 : int(r, d === 2 ? 0 : 1, b - 1);
    const n = b * q + rest;
    const M = meta(id, g, 'deeltafels', d, `Zoek in de tafel van ${b} het grootste getal dat niet groter is dan ${n}.`, rest ? `${q} × ${b} = ${q * b}. ${n} - ${q * b} = ${rest}. Dus ${n} : ${b} = ${q} rest ${rest}.` : `${n} : ${b} = ${q}, want ${q} × ${b} = ${n}.`);
    if (rest === 0) return numIn(M, `${n} : ${b} = ?`, q);
    if (r() < 0.5) return numIn(M, `Hoeveel blijft er over (de rest) bij ${n} : ${b}?`, rest);
    const opt = (qq: number, rr: number) => `${qq} rest ${rr}`;
    const wrong = [opt(q + 1, rest), opt(q, rest + 1 < b ? rest + 1 : rest - 1), opt(q - 1, rest)].filter((x) => x !== opt(q, rest));
    return choice(r, M, `${n} : ${b} = ?`, opt(q, rest), wrong);
  }
  // 5de en 6de: delen door een getal van twee cijfers of door tientallen
  if (r() < 0.5) {
    const b = int(r, 11, L === 5 ? 19 : 25);
    const q = int(r, 2, L === 5 ? 12 : 30);
    return numIn(meta(id, g, 'deeltafels', d, `Schat eerst: hoeveel keer past ${b} in ${b * q}?`, `${b * q} : ${b} = ${q}, want ${q} × ${b} = ${b * q}.`), `${b * q} : ${b} = ?`, q);
  }
  const t = int(r, 2, 9);
  const q = int(r, 2, 9) * (L === 6 ? pick(r, [1, 10]) : 1);
  const b = t * 10;
  const n = b * q;
  return numIn(meta(id, g, 'deeltafels', d, 'Schrap aan beide kanten een nul, dan wordt het een deeltafel.', `${nf(n)} : ${b} = ${q}, want ${q} × ${b} = ${nf(n)}.`), `${nf(n)} : ${b} = ?`, q);
};

// ---------- hoofdrekenen ----------

const hoofdrekenen: Gen = (r, g, id, d) => {
  const L = lvl(g);
  const M = (h: string, x: string) => meta(id, g, 'hoofdrekenen', d, h, x);
  if (L === 1) {
    if (r() < 0.5) {
      const n = int(r, 1, 10) * 2;
      return numIn(M('De helft: verdeel in twee gelijke stukken.', `De helft van ${n} is ${n / 2}, want ${n / 2} + ${n / 2} = ${n}.`), `Wat is de helft van ${n}?`, n / 2);
    }
    const n = int(r, 1, 10);
    return numIn(M('Het dubbel: twee keer hetzelfde.', `Het dubbel van ${n} is ${2 * n}.`), `Wat is het dubbel van ${n}?`, 2 * n);
  }
  const pool: { a: number; op: '+' | '-' | '×' | ':'; b: number; h: string }[] =
    L === 4
      ? [
          { a: int(r, 2, 9) * 1000 + int(r, 1, 9) * 100, op: '+', b: int(r, 1, 9) * 100, h: 'Tel de honderdtallen samen.' },
          { a: int(r, 2, 9) * 1000 + int(r, 1, 9) * 100, op: '-', b: int(r, 1, 9) * 100, h: 'Trek eerst af tot het duizendtal.' },
          { a: int(r, 2, 99), op: '×', b: pick(r, [10, 100]), h: 'Bij × 10 of × 100 komen er nullen bij.' },
          { a: int(r, 2, 99) * 100, op: ':', b: pick(r, [10, 100]), h: 'Bij : 10 of : 100 vallen er nullen weg.' },
          { a: pick(r, [25, 50]), op: '×', b: int(r, 2, 8), h: '25 × 4 = 100: dat helpt.' },
          { a: int(r, 11, 19), op: '×', b: 5, h: '× 5 is hetzelfde als × 10 en dan de helft.' }
        ]
      : L === 5
        ? [
            { a: pick(r, [125, 250, 25]), op: '×', b: pick(r, [4, 8, 12, 16]), h: '125 × 8 = 1 000 en 25 × 4 = 100: dat helpt.' },
            { a: int(r, 12, 48), op: '×', b: 25, h: '× 25 is × 100 en dan : 4.' },
            { a: int(r, 2, 9) * 1000 - 1, op: '+', b: int(r, 1, 5) * 1000 + 1, h: 'Maak er eerst ronde getallen van.' },
            { a: int(r, 2, 9) * 40 * 10, op: ':', b: 40, h: 'Schrap een nul en deel dan door 4.' },
            { a: int(r, 11, 99), op: '×', b: 11, h: '× 11 is × 10 en er nog eens één keer bij.' }
          ]
        : [
            { a: int(r, 2, 9) * 120, op: ':', b: 120, h: 'Hoeveel keer past 120 erin?' },
            { a: int(r, 11, 49), op: '×', b: 12, h: '× 12 = × 10 en × 2 samen.' },
            { a: 250, op: '×', b: int(r, 2, 16), h: '250 × 4 = 1 000.' },
            { a: int(r, 2, 9) * 900, op: ':', b: 900, h: 'Schrap aan beide kanten twee nullen.' },
            { a: int(r, 21, 99), op: '×', b: 99, h: '× 99 is × 100 min één keer.' },
            { a: int(r, 101, 999), op: '-', b: 99, h: 'Trek 100 af en tel er 1 bij.' }
          ];
  const t = pick(r, pool);
  const ans = t.op === '+' ? t.a + t.b : t.op === '-' ? t.a - t.b : t.op === '×' ? t.a * t.b : t.a / t.b;
  return numIn(M(t.h, `${nf(t.a)} ${t.op} ${nf(t.b)} = ${nf(ans)}.`), `${nf(t.a)} ${t.op} ${nf(t.b)} = ?`, ans);
};

// ---------- cijferen ----------

const cijferen: Gen = (r, g, id, d) => {
  const L = lvl(g);
  if (L === 1) return plusmin(r, g, id, d);
  const v = int(r, 0, 3);
  let a: number, b: number, op: '+' | '-' | '×' | ':';
  if (v === 0) {
    op = '+';
    a = L === 4 ? int(r, 1000, 6000) : L === 5 ? int(r, 10000, 60000) : int(r, 100000, 600000);
    b = L === 4 ? int(r, 100, 3999) : L === 5 ? int(r, 1000, 39999) : int(r, 10000, 399999);
  } else if (v === 1) {
    op = '-';
    a = L === 4 ? int(r, 3000, 9999) : L === 5 ? int(r, 30000, 99999) : int(r, 300000, 999999);
    b = int(r, Math.floor(a / 10), a - 1);
  } else if (v === 2) {
    op = '×';
    a = L === 4 ? int(r, 102, 999) : L === 5 ? int(r, 102, 999) : int(r, 1002, 9999);
    b = L === 4 ? int(r, 2, 9) : int(r, 12, 99);
  } else {
    op = ':';
    b = L === 4 ? int(r, 2, 9) : L === 5 ? int(r, 3, 9) : int(r, 12, 48);
    const q = L === 4 ? int(r, 21, Math.floor(9999 / b)) : L === 5 ? int(r, 1001, Math.floor(99999 / b)) : int(r, 101, 999);
    a = b * q;
  }
  const ans = op === '+' ? a + b : op === '-' ? a - b : op === '×' ? a * b : a / b;
  const hint = op === '+' ? 'Schrijf onder elkaar. Begin bij de eenheden. Vergeet de onthouden niet.' : op === '-' ? 'Schrijf onder elkaar. Begin bij de eenheden. Lenen mag.' : op === '×' ? 'Vermenigvuldig cijfer per cijfer en tel de deelproducten op.' : 'Deel van links naar rechts. Schat telkens hoeveel keer het past.';
  return numIn(meta(id, g, 'cijferen', d, hint, `${nf(a)} ${op} ${nf(b)} = ${nf(ans)}.`, `  ${String(a).padStart(7)}\n${op} ${String(b).padStart(7)}`), `Cijfer: ${nf(a)} ${op} ${nf(b)}`, ans);
};

// ---------- breuken ----------

const breuken: Gen = (r, g, id, d) => {
  const L = lvl(g);
  const M = (h: string, x: string, vis?: string) => meta(id, g, 'breuken', d, h, x, vis);
  if (L === 1) {
    if (r() < 0.6) {
      const n = int(r, 1, 10) * 2;
      return choice(r, M('Verdeel in twee gelijke groepjes.', `De helft van ${n} is ${n / 2}.`, '🍓'.repeat(n)), `Hoeveel is de helft van ${n}?`, n / 2, nearby(r, n / 2, 2, 1));
    }
    const parts = pick(r, [2, 4]);
    const half = r() < 0.5;
    const filled = half ? parts / 2 : parts === 2 ? pick(r, [0, 2]) : pick(r, [1, 3]);
    return choice(r, M('De helft: evenveel gekleurd als niet gekleurd.', half ? `${filled} van de ${parts} stukken zijn gekleurd: dat is de helft.` : `${filled} van de ${parts} stukken zijn gekleurd: dat is niet de helft.`, '🟦'.repeat(filled) + '⬜'.repeat(parts - filled)), 'Is de helft gekleurd?', half ? 'ja' : 'nee', [half ? 'nee' : 'ja']);
  }
  if (L === 4) {
    const v = int(r, 0, 3);
    if (v === 0) {
      const den = pick(r, [2, 3, 4, 5, 10]);
      const num = d === 1 ? 1 : int(r, 1, den - 1);
      const k = int(r, 2, 10);
      const total = den * k;
      return numIn(M(`Deel eerst door ${den}, neem dan ${num} ${num === 1 ? 'deel' : 'delen'}.`, `${total} : ${den} = ${k}, en ${k} × ${num} = ${k * num}.`), `Hoeveel is ${num}/${den} van ${total}?`, k * num);
    }
    if (v === 1) {
      const den = int(r, 5, 12);
      const a = int(r, 1, den - 2);
      const b = int(r, 1, den - 1 - a);
      const plus = r() < 0.5 || a === b;
      const [x, y] = plus ? [a, b] : [Math.max(a, b), Math.min(a, b)];
      const ans = plus ? x + y : x - y;
      return choice(r, M('Gelijke noemers: tel of trek enkel de tellers af. De noemer blijft.', `${x}/${den} ${plus ? '+' : '-'} ${y}/${den} = ${ans}/${den}.`), `${x}/${den} ${plus ? '+' : '-'} ${y}/${den} = ?`, `${ans}/${den}`, [`${ans}/${den * 2}`, `${ans + 1}/${den}`, `${plus ? x - y || ans + 2 : x + y}/${den}`]);
    }
    if (v === 2) {
      const den = int(r, 3, 12);
      const nums = sample(r, Array.from({ length: den - 1 }, (_, i) => i + 1), 3);
      const best = Math.max(...nums);
      return choice(r, M('Zelfde noemer: de grootste teller is de grootste breuk.', `${best}/${den} is het grootst.`), 'Welke breuk is het grootst?', `${best}/${den}`, nums.filter((x) => x !== best).map((x) => `${x}/${den}`));
    }
    const n = pick(r, [3, 4, 5, 6, 8]);
    const filled = int(r, 1, n - 1);
    return choice(r, M('Teller: gekleurde delen. Noemer: alle delen.', `${filled} van de ${n} delen zijn gekleurd: ${filled}/${n}.`, '🟦'.repeat(filled) + '⬜'.repeat(n - filled)), 'Welke breuk is gekleurd?', `${filled}/${n}`, [`${n - filled}/${n}`, `${filled}/${n + 1}`, `${n}/${filled}`]);
  }
  if (L === 5) {
    const v = int(r, 0, 3);
    if (v === 0) {
      const den = pick(r, [2, 3, 4, 5]);
      const num = int(r, 1, den - 1);
      const k = int(r, 2, 5);
      return numIn(M(`De noemer werd ${k} keer zo groot. Dan ook de teller.`, `${num}/${den} = ${num * k}/${den * k}, want ${num} × ${k} = ${num * k}.`), `${num}/${den} = …/${den * k}`, num * k);
    }
    if (v === 1) {
      const den = pick(r, [3, 4, 5, 6, 8]);
      let num = int(r, 1, den - 1);
      while (gcd(num, den) !== 1) num = int(r, 1, den - 1);
      const k = int(r, 2, 4);
      const ans = `${num}/${den}`;
      const cands: [number, number][] = [[num * k, den], [num, den * k], [num + 1, den], [Math.max(1, num - 1), den + 1]];
      const wrong = cands.filter((c) => !sameValue(c, [num, den])).map(([a, b]) => `${a}/${b}`);
      return choice(r, M('Deel teller en noemer door hetzelfde getal.', `${num * k}/${den * k}: deel teller en noemer door ${k}. Dat geeft ${ans}.`), `Vereenvoudig ${num * k}/${den * k}.`, ans, wrong);
    }
    if (v === 2) {
      const f = pick(r, [[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [1, 10], [3, 10], [7, 10], [4, 5]] as [number, number][]);
      const hund = (f[0] * 100) / f[1];
      const ans = dec(hund, 2);
      return choice(r, M('Maak de noemer 10 of 100.', `${f[0]}/${f[1]} = ${hund}/100 = ${ans}.`), `Welk kommagetal is gelijk aan ${f[0]}/${f[1]}?`, ans, [dec(f[0] * 10 + f[1], 1), `${f[0]},${f[1]}`, dec(hund + 5, 2), dec(hund * 10, 3).replace(/^0,/, '0,0')]);
    }
    const den = int(r, 6, 12);
    const a = int(r, 1, den - 2);
    const b = int(r, 1, den - 1 - a);
    return choice(r, M('Gelijke noemers: tel de tellers op.', `${a}/${den} + ${b}/${den} = ${a + b}/${den}.`), `${a}/${den} + ${b}/${den} = ?`, `${a + b}/${den}`, [`${a + b}/${2 * den}`, `${a + b + 1}/${den}`, `${a * b}/${den}`]);
  }
  // 6de leerjaar
  const v = int(r, 0, 3);
  if (v === 0) {
    let b = pick(r, [2, 3, 4, 5, 6, 8]);
    let c = pick(r, [2, 3, 4, 5, 6, 8]);
    if (b === c) c = b === 2 ? 3 : 2;
    const a = int(r, 1, b - 1);
    const e = int(r, 1, c - 1);
    const plus = a / b + e / c < 1 && r() < 0.6;
    const [p1, q1, p2, q2] = plus || a / b >= e / c ? [a, b, e, c] : [e, c, a, b];
    if (!plus && p1 / q1 === p2 / q2) return breuken(r, g, id, d);
    const L2 = lcm(q1, q2);
    const n = plus ? p1 * (L2 / q1) + p2 * (L2 / q2) : p1 * (L2 / q1) - p2 * (L2 / q2);
    const ans = fracStr(n, L2);
    const val: [number, number] = [n, L2];
    const cands: [number, number][] = [[plus ? p1 + p2 : Math.abs(p1 - p2), q1 + q2], [n + 1, L2], [Math.max(1, n - 1), L2], [plus ? p1 + p2 : Math.abs(p1 - p2) || 1, L2]];
    const wrong = cands.filter((x) => x[0] > 0 && !sameValue(x, val)).map(([x, y]) => `${x}/${y}`);
    return choice(r, M(`Maak de noemers gelijk. ${L2} past bij allebei.`, `${p1}/${q1} = ${p1 * (L2 / q1)}/${L2} en ${p2}/${q2} = ${p2 * (L2 / q2)}/${L2}. Samen: ${n}/${L2}${ans !== `${n}/${L2}` ? ` = ${ans}` : ''}.`), `${p1}/${q1} ${plus ? '+' : '-'} ${p2}/${q2} = ?`, ans, wrong);
  }
  if (v === 1) {
    const den = pick(r, [3, 4, 5, 6, 8, 10]);
    const num = int(r, 1, den - 1);
    const k = int(r, 3, 15);
    const total = den * k;
    return numIn(M(`Deel door ${den}, vermenigvuldig met ${num}.`, `${total} : ${den} = ${k}, en ${k} × ${num} = ${k * num}.`), `Hoeveel is ${num}/${den} van ${total}?`, k * num);
  }
  if (v === 2) {
    const fr = shuffle(r, [[1, 2], [2, 3], [3, 4], [3, 5], [5, 6], [3, 8], [2, 5], [4, 5], [5, 8], [7, 10]] as [number, number][]).slice(0, 3);
    const best = fr.reduce((m, x) => (x[0] / x[1] > m[0] / m[1] ? x : m));
    if (fr.filter((x) => sameValue(x, best)).length > 1) return breuken(r, g, id, d);
    return choice(r, M('Maak de noemers gelijk, of vergelijk met 1/2.', `${best[0]}/${best[1]} is het grootst. Als kommagetal: ${fr.map((x) => `${x[0]}/${x[1]} ≈ ${dec(Math.round((x[0] * 100) / x[1]), 2)}`).join(', ')}.`), 'Welke breuk is het grootst?', `${best[0]}/${best[1]}`, fr.filter((x) => x !== best).map((x) => `${x[0]}/${x[1]}`));
  }
  const den = pick(r, [2, 3, 4, 5, 6]);
  const num = int(r, 1, den - 1);
  const k = int(r, 2, 9);
  const n = num * k;
  const ans = fracStr(n, den);
  const wrong = ([[n, den * k], [num * k, den + k], [n + 1, den]] as [number, number][]).filter((x) => !sameValue(x, [n, den])).map(([x, y]) => fracStr(x, y));
  return choice(r, M('Vermenigvuldig enkel de teller met het getal.', `${k} × ${num}/${den} = ${n}/${den}${ans !== `${n}/${den}` ? ` = ${ans}` : ''}.`), `${k} × ${num}/${den} = ?`, ans, wrong);
};

// ---------- kommagetallen ----------

const kommagetallen: Gen = (r, g, id, d) => {
  const L = lvl(g);
  const M = (h: string, x: string) => meta(id, g, 'kommagetallen', d, h, x);
  if (L <= 4) {
    const v = int(r, 0, 4);
    if (v === 0) {
      const a = int(r, 0, 9) * 10 + int(r, 1, 9);
      const dg = a % 10;
      return numIn(M('Het eerste cijfer na de komma zijn de tienden.', `In ${dec(a, 1)} staat ${dg} bij de tienden.`), `Welk cijfer staat bij de tienden in ${dec(a, 1)}?`, dg);
    }
    if (v === 1) {
      const e = int(r, 0, 9);
      const t = int(r, 1, 9);
      return choice(r, M('Eerst de eenheden, dan een komma, dan de tienden.', `${e} E en ${t} t = ${e},${t}.`), `Welk kommagetal is ${e} eenheden en ${t} tienden?`, `${e},${t}`, [`${t},${e}`, `${e}${t}`, `${e},0${t}`]);
    }
    if (v === 2) {
      const a = int(r, 1, 99);
      const b = r() < 0.15 ? a : int(r, 1, 99);
      const s = cmpSign(a, b);
      return choice(r, M('Vergelijk eerst de eenheden, dan de tienden.', `${dec(a, 1)} ${s} ${dec(b, 1)}.`), `Welk teken past? ${dec(a, 1)} … ${dec(b, 1)}`, s, ['<', '>', '='].filter((x) => x !== s));
    }
    if (v === 3) {
      const a = int(r, 11, 59);
      const b = int(r, 1, 40);
      const plus = r() < 0.5;
      const [x, y] = plus ? [a, b] : [Math.max(a, b), Math.min(a, b)];
      const ans = plus ? x + y : x - y;
      return decIn(M('Tel of trek eerst de eenheden, dan de tienden. 10 tienden = 1 eenheid.', `${dec(x, 1)} ${plus ? '+' : '-'} ${dec(y, 1)} = ${dec(ans, 1)}.`), `${dec(x, 1)} ${plus ? '+' : '-'} ${dec(y, 1)} = ?`, dec(ans, 1));
    }
    const t = int(r, 1, 9);
    return choice(r, M('Tienden staan net na de komma.', `${t}/10 = ${dec(t, 1)}.`), `Welk kommagetal is gelijk aan ${t}/10?`, dec(t, 1), [`${t},10`, dec(t, 2), `${t},0`]);
  }
  if (L === 5) {
    const v = int(r, 0, 4);
    if (v === 0) {
      const n = int(r, 1001, 9999);
      const p = pick(r, [{ n: 'tienden', v: 100 }, { n: 'honderdsten', v: 10 }, { n: 'duizendsten', v: 1 }]);
      const dg = Math.floor(n / p.v) % 10;
      const shown = `${Math.floor(n / 1000)},${String(n % 1000).padStart(3, '0')}`;
      return numIn(M('Na de komma: tienden, honderdsten, duizendsten.', `In ${shown} staat ${dg} bij de ${p.n}.`), `Welk cijfer staat bij de ${p.n} in ${shown}?`, dg);
    }
    if (v === 1) {
      const t = int(r, 1, 9);
      const h = int(r, 11, 99);
      const a = t * 10;
      const s = cmpSign(a, h);
      if (s === '=') return kommagetallen(r, g, id, d);
      return choice(r, M('Maak evenveel cijfers na de komma: 0,5 = 0,50.', `${dec(a, 2)} = 0,${String(a).padStart(2, '0')}. Dus ${dec(a, 2)} ${s} ${dec(h, 2)}.`), `Welk teken past? ${dec(a, 2)} … ${dec(h, 2)}`, s, ['<', '>', '='].filter((x) => x !== s));
    }
    if (v === 2) {
      const a = int(r, 101, 999);
      const b = int(r, 1, 99) * pick(r, [1, 10]);
      const plus = r() < 0.5 || b > a;
      const ans = plus ? a + b : a - b;
      return decIn(M('Zet de komma’s onder elkaar. Vul aan met nullen.', `${dec(a, 2)} ${plus ? '+' : '-'} ${dec(b, 2)} = ${dec(ans, 2)}.`), `${dec(a, 2)} ${plus ? '+' : '-'} ${dec(b, 2)} = ?`, dec(ans, 2));
    }
    if (v === 3) {
      const a = int(r, 101, 999);
      const f = pick(r, [10, 100]);
      const ans = dec(a * f, 2);
      return decIn(M(`Bij × ${f} schuift de komma ${f === 10 ? 'één' : 'twee'} plaats${f === 10 ? '' : 'en'} naar rechts.`, `${dec(a, 2)} × ${f} = ${ans}.`), `${dec(a, 2)} × ${f} = ?`, ans);
    }
    const a = int(r, 101, 999);
    const ans = roundTo(a, 10);
    return decIn(M('Kijk naar het honderdste. 5 of meer: naar boven.', `${dec(a, 2)} afgerond op een tiende is ${dec(ans, 2)}.`), `Rond ${dec(a, 2)} af op een tiende.`, dec(ans, 2));
  }
  // 6de leerjaar: vermenigvuldigen en delen met kommagetallen
  const v = int(r, 0, 4);
  if (v === 0) {
    const a = int(r, 0, 9) * 10 + int(r, 1, 9);
    const b = int(r, 2, 9);
    const ans = dec(a * b, 1);
    return decIn(M('Reken zonder komma en zet daarna de komma terug.', `${a} × ${b} = ${a * b}, dus ${dec(a, 1)} × ${b} = ${ans}.`), `${dec(a, 1)} × ${b} = ?`, ans);
  }
  if (v === 1) {
    const b = int(r, 2, 9);
    const q = int(r, 0, 9) * 10 + int(r, 1, 9);
    const a = b * q;
    const ans = dec(q, 1);
    return decIn(M('Deel zoals gewoon; de komma blijft op dezelfde plaats.', `${a} : ${b} = ${q}, dus ${dec(a, 1)} : ${b} = ${ans}.`), `${dec(a, 1)} : ${b} = ?`, ans);
  }
  if (v === 2) {
    const a = int(r, 11, 999);
    const f = pick(r, [10, 100, 1000]);
    const mul = r() < 0.5;
    const ans = mul ? dec(a * f, 2) : dec(a, 2 + Math.log10(f));
    return decIn(M(`Bij ${mul ? '×' : ':'} ${f} schuift de komma ${Math.log10(f)} plaats${f === 10 ? '' : 'en'} naar ${mul ? 'rechts' : 'links'}.`, `${dec(a, 2)} ${mul ? '×' : ':'} ${nf(f)} = ${ans}.`), `${dec(a, 2)} ${mul ? '×' : ':'} ${nf(f)} = ?`, ans);
  }
  if (v === 3) {
    const vals = new Set<number>();
    while (vals.size < 4) vals.add(int(r, 1, 300) * pick(r, [1, 10, 100]));
    const sorted = [...vals].sort((a, b) => a - b).map((x) => dec(x, 3));
    if (new Set(sorted).size < 4) return kommagetallen(r, g, id, d);
    return order(r, M('Maak evenveel cijfers na de komma en vergelijk dan.', `Van klein naar groot: ${sorted.join('; ')}.`), 'Zet van klein naar groot.', sorted);
  }
  const a = int(r, 11, 99);
  const ans = dec(a * 5, 2);
  return decIn(M('× 0,5 is hetzelfde als de helft nemen.', `De helft van ${dec(a, 1)} is ${ans}.`), `${dec(a, 1)} × 0,5 = ?`, ans);
};

// ---------- procenten ----------

const PCT_FRAC: Record<number, string> = { 10: '1/10', 20: '1/5', 25: '1/4', 50: '1/2', 75: '3/4', 100: '1 (het geheel)' };

const procenten: Gen = (r, g, id, d) => {
  const L = lvl(g);
  const M = (h: string, x: string, vis?: string) => meta(id, g, 'procenten', d, h, x, vis);
  if (L <= 5) {
    const v = int(r, 0, 3);
    if (v === 0) {
      const p = pick(r, d === 1 ? [50, 10] : [10, 25, 50, 20]);
      const base = int(r, 1, 12) * (100 / gcd(p, 100)) * (p === 10 ? 1 : 1);
      const ans = (base * p) / 100;
      return numIn(M(`${p}% is ${PCT_FRAC[p]}.`, `${p}% van ${base} = ${PCT_FRAC[p]} van ${base} = ${ans}.`), `Hoeveel is ${p}% van ${base}?`, ans);
    }
    if (v === 1) {
      const p = pick(r, [10, 20, 25, 50, 75, 100]);
      return choice(r, M('Procent betekent "per honderd". 50% is de helft.', `${p}% = ${p}/100 = ${PCT_FRAC[p]}.`), `Welke breuk hoort bij ${p}%?`, PCT_FRAC[p], Object.values(PCT_FRAC).filter((x) => x !== PCT_FRAC[p]));
    }
    if (v === 2) {
      const k = int(r, 1, 9);
      return numIn(M('Eén hokje van de tien is 10%.', `${k} van de 10 hokjes zijn gekleurd: ${k} × 10% = ${k * 10}%.`, '🟦'.repeat(k) + '⬜'.repeat(10 - k)), 'Hoeveel procent van de hokjes is gekleurd?', k * 10);
    }
    const p = pick(r, [10, 25, 50]);
    const label = p === 50 ? 'de helft' : p === 25 ? 'een kwart' : 'een tiende';
    return numIn(M('Het geheel is 100%.', `${label} van 100% is ${p}%.`), `${label[0].toUpperCase() + label.slice(1)} is hoeveel procent?`, p);
  }
  const v = int(r, 0, 3);
  if (v === 0) {
    const p = pick(r, [5, 10, 15, 20, 25, 30, 40, 60, 75]);
    const base = int(r, 1, 20) * (100 / gcd(p, 100));
    const ans = (base * p) / 100;
    return numIn(M('Zoek eerst 1% of 10%, en reken dan verder.', `${base} : 100 × ${p} = ${ans}. Dus ${p}% van ${base} is ${ans}.`), `Hoeveel is ${p}% van ${base}?`, ans);
  }
  if (v === 1) {
    const p = pick(r, [10, 20, 25, 30, 50]);
    const price = int(r, 2, 20) * (100 / gcd(p, 100)) * (p === 10 ? 1 : 1);
    const off = (price * p) / 100;
    return numIn(M('Reken eerst de korting uit. Trek die af van de prijs.', `Korting: ${p}% van ${price} = ${off} euro. Nieuwe prijs: ${price} - ${off} = ${price - off} euro.`, '🏷️'), `Een jas kost ${price} euro. Je krijgt ${p}% korting. Hoeveel euro betaal je?`, price - off);
  }
  if (v === 2) {
    const b = pick(r, [20, 25, 50, 200, 40]);
    const p = pick(r, [10, 20, 25, 50, 75].filter((x) => (b * x) % 100 === 0));
    const a = (b * p) / 100;
    return numIn(M('Welk deel van het geheel is het? Maak er honderdsten van.', `${a} van ${b} = ${a}/${b} = ${p}/100 = ${p}%.`), `Hoeveel procent is ${a} van ${b}?`, p);
  }
  const h = int(r, 1, 99);
  return numIn(M('Honderdsten zijn procenten: 0,01 = 1%.', `${dec(h, 2)} = ${h}/100 = ${h}%.`), `${dec(h, 2)} is hoeveel procent?`, h);
};

// ---------- oppervlakte ----------

const AREA_SITUATIONS = [
  { t: 'Je zet een hek rond de tuin.', a: 'omtrek' },
  { t: 'Je legt tapijt op de vloer van je kamer.', a: 'oppervlakte' },
  { t: 'Je plakt een lint rond een fotokader.', a: 'omtrek' },
  { t: 'Je verft een muur.', a: 'oppervlakte' },
  { t: 'Je loopt één keer rond het voetbalveld.', a: 'omtrek' },
  { t: 'Je zaait gras op een veld.', a: 'oppervlakte' },
  { t: 'Je legt tegels op het terras.', a: 'oppervlakte' },
  { t: 'Je zet een rij bloempotten langs de rand van de speelplaats.', a: 'omtrek' }
];

const oppervlakte: Gen = (r, g, id, d) => {
  const L = lvl(g);
  const M = (h: string, x: string, vis?: string) => meta(id, g, 'oppervlakte', d, h, x, vis);
  if (L <= 4) {
    const v = int(r, 0, 2);
    if (v === 0) {
      const a = int(r, 2, 9);
      const b = int(r, 2, 6);
      return numIn(M('Tel de hokjes van één rij en neem dat zoveel keer als er rijen zijn.', `${b} rijen van ${a} hokjes: ${b} × ${a} = ${a * b} cm².`, Array(b).fill('🟩'.repeat(a)).join(' ')), `Een rechthoek is ${a} hokjes lang en ${b} hokjes breed. Elk hokje is 1 cm². Hoe groot is de oppervlakte in cm²?`, a * b);
    }
    if (v === 1) {
      const s = pick(r, AREA_SITUATIONS);
      return choice(r, M('Omtrek = de rand. Oppervlakte = alles binnenin.', `${s.t} Dan heb je de ${s.a} nodig.`), `${s.t} Heb je de omtrek of de oppervlakte nodig?`, s.a, [s.a === 'omtrek' ? 'oppervlakte' : 'omtrek']);
    }
    const s = int(r, 2, 10);
    return numIn(M('Een vierkant: lengte en breedte zijn even lang.', `${s} × ${s} = ${s * s} cm².`), `Een vierkant heeft zijden van ${s} cm. Hoe groot is de oppervlakte in cm²?`, s * s);
  }
  if (L === 5) {
    const v = int(r, 0, 3);
    if (v === 0) {
      const a = int(r, 3, 25);
      const b = int(r, 2, 15);
      return numIn(M('Oppervlakte rechthoek = lengte × breedte.', `${a} × ${b} = ${a * b} m².`), `Een tuin is ${a} m lang en ${b} m breed. Hoe groot is de oppervlakte in m²?`, a * b);
    }
    if (v === 1) {
      const c = pick(r, [{ f: 'm²', t: 'dm²', x: 100 }, { f: 'dm²', t: 'cm²', x: 100 }, { f: 'm²', t: 'cm²', x: 10000 }]);
      const n = int(r, 2, 9);
      return numIn(M(`1 ${c.f} = ${nf(c.x)} ${c.t}.`, `${n} × ${nf(c.x)} = ${nf(n * c.x)}, dus ${n} ${c.f} = ${nf(n * c.x)} ${c.t}.`), `${n} ${c.f} = … ${c.t}`, n * c.x);
    }
    if (v === 2) {
      const s = int(r, 2, 12);
      return numIn(M('Welk getal keer zichzelf geeft de oppervlakte?', `${s} × ${s} = ${s * s}, dus een zijde is ${s} cm.`), `Een vierkant heeft een oppervlakte van ${s * s} cm². Hoe lang is één zijde in cm?`, s);
    }
    const a = int(r, 3, 12);
    const b = int(r, 2, 12);
    return numIn(M('Oppervlakte : lengte = breedte.', `${a * b} : ${a} = ${b}.`), `Een rechthoek heeft een oppervlakte van ${a * b} cm² en is ${a} cm lang. Hoe breed is hij in cm?`, b);
  }
  const v = int(r, 0, 3);
  if (v === 0) {
    const b = int(r, 2, 12);
    const h = int(r, 1, 6) * 2;
    return numIn(M('Oppervlakte driehoek = basis × hoogte : 2.', `${b} × ${h} = ${b * h}, en ${b * h} : 2 = ${(b * h) / 2} cm².`), `Een driehoek heeft een basis van ${b} cm en een hoogte van ${h} cm. Hoe groot is de oppervlakte in cm²?`, (b * h) / 2);
  }
  if (v === 1) {
    const a = int(r, 6, 12);
    const b = int(r, 4, 8);
    const c = int(r, 2, a - 2);
    const e = int(r, 2, 6);
    return numIn(M('Verdeel de figuur in twee rechthoeken en tel de oppervlaktes samen.', `${a} × ${b} = ${a * b} en ${c} × ${e} = ${c * e}. Samen: ${a * b} + ${c * e} = ${a * b + c * e} m².`), `Een L-vormig terras bestaat uit een rechthoek van ${a} m bij ${b} m en een rechthoek van ${c} m bij ${e} m. Hoe groot is het terras in m²?`, a * b + c * e);
  }
  if (v === 2) {
    const c = pick(r, [{ f: 'ha', t: 'm²', x: 10000 }, { f: 'a', t: 'm²', x: 100 }, { f: 'ha', t: 'a', x: 100 }]);
    const n = int(r, 2, 9);
    return numIn(M(`1 ${c.f} = ${nf(c.x)} ${c.t}.`, `${n} × ${nf(c.x)} = ${nf(n * c.x)}, dus ${n} ${c.f} = ${nf(n * c.x)} ${c.t}.`), `${n} ${c.f} = … ${c.t}`, n * c.x);
  }
  const s = int(r, 2, 9);
  return numIn(M('Een kubus heeft 6 even grote vierkante vlakken.', `Eén vlak: ${s} × ${s} = ${s * s}. Zes vlakken: 6 × ${s * s} = ${6 * s * s} cm².`), `Een kubus heeft ribben van ${s} cm. Hoeveel cm² karton heb je nodig voor alle zes vlakken?`, 6 * s * s);
};

// ---------- inhoud en volume ----------

const inhoud: Gen = (r, g, id, d) => {
  const L = lvl(g);
  const M = (h: string, x: string, vis?: string) => meta(id, g, 'inhoud', d, h, x, vis);
  if (L === 1) {
    const set = pick(r, [
      { p: 'Waar past het meeste water in?', a: 'een emmer', w: ['een glas', 'een lepel', 'een eierdopje'] },
      { p: 'Waar past het minste water in?', a: 'een lepel', w: ['een emmer', 'een bad', 'een fles'] },
      { p: 'Waar past het meeste water in?', a: 'een bad', w: ['een kopje', 'een fles', 'een glas'] }
    ]);
    return choice(r, M('Denk aan hoe groot het is.', `Het antwoord is: ${set.a}.`, '🪣'), set.p, set.a, set.w);
  }
  if (L === 4) {
    const c = pick(r, [{ f: 'l', t: 'dl', x: 10 }, { f: 'l', t: 'cl', x: 100 }, { f: 'dl', t: 'cl', x: 10 }]);
    const n = int(r, 2, 9);
    if (r() < 0.5) return numIn(M(`1 ${c.f} = ${c.x} ${c.t}.`, `${n} × ${c.x} = ${n * c.x}, dus ${n} ${c.f} = ${n * c.x} ${c.t}.`), `${n} ${c.f} = … ${c.t}`, n * c.x);
    return numIn(M(`${c.x} ${c.t} = 1 ${c.f}.`, `${n * c.x} : ${c.x} = ${n}, dus ${n * c.x} ${c.t} = ${n} ${c.f}.`), `${n * c.x} ${c.t} = … ${c.f}`, n);
  }
  if (L === 5) {
    const v = int(r, 0, 2);
    if (v === 0) {
      const n = int(r, 2, 9);
      return numIn(M('1 l = 1 000 ml.', `${n} × 1000 = ${n * 1000}, dus ${n} l = ${n * 1000} ml.`), `${n} l = … ml`, n * 1000);
    }
    if (v === 1) {
      const ml = int(r, 11, 95) * 100;
      return decIn(M('1 000 ml = 1 l. Deel door 1 000: de komma schuift drie plaatsen.', `${ml} ml = ${dec(ml, 3)} l.`), `${ml} ml = … l`, dec(ml, 3));
    }
    const glass = pick(r, [20, 25, 50]);
    const bottle = pick(r, [1, 2]) * 100;
    return numIn(M('Hoeveel keer past het glas in de fles? Reken in cl.', `${bottle / 100} l = ${bottle} cl. ${bottle} : ${glass} = ${bottle / glass}.`, '🥤'), `Hoeveel glazen van ${glass} cl giet je uit een fles van ${bottle / 100} l?`, bottle / glass);
  }
  const v = int(r, 0, 3);
  if (v === 0) {
    const [a, b, c] = [int(r, 2, 12), int(r, 2, 10), int(r, 2, 8)];
    return numIn(M('Volume balk = lengte × breedte × hoogte.', `${a} × ${b} = ${a * b}, en ${a * b} × ${c} = ${a * b * c} cm³.`), `Een doos is ${a} cm lang, ${b} cm breed en ${c} cm hoog. Wat is het volume in cm³?`, a * b * c);
  }
  if (v === 1) {
    const s = int(r, 2, 10);
    return numIn(M('Volume kubus = ribbe × ribbe × ribbe.', `${s} × ${s} = ${s * s}, en ${s * s} × ${s} = ${s ** 3} cm³.`), `Een kubus heeft ribben van ${s} cm. Wat is het volume in cm³?`, s ** 3);
  }
  if (v === 2) {
    const n = int(r, 2, 9);
    const c = pick(r, [{ f: 'dm³', t: 'cm³', x: 1000 }, { f: 'm³', t: 'dm³', x: 1000 }, { f: 'dm³', t: 'l', x: 1 }, { f: 'm³', t: 'l', x: 1000 }]);
    return numIn(M(`1 ${c.f} = ${nf(c.x)} ${c.t}.`, `${n} ${c.f} = ${nf(n * c.x)} ${c.t}.`), `${n} ${c.f} = … ${c.t}`, n * c.x);
  }
  const [a, b, h] = [pick(r, [40, 50, 60, 80]), pick(r, [20, 25, 30]), pick(r, [20, 30, 40])];
  const cm3 = a * b * h;
  return numIn(M('Reken het volume in cm³. 1 000 cm³ = 1 dm³ = 1 liter.', `${a} × ${b} = ${a * b}, ${a * b} × ${h} = ${cm3} cm³. ${cm3} : 1000 = ${cm3 / 1000} liter.`, '🐠'), `Een aquarium is ${a} cm lang, ${b} cm breed en ${h} cm hoog. Hoeveel liter water past erin?`, cm3 / 1000);
};

// ---------- schaal en verhoudingen ----------

const RATIO_TEMPLATES = [
  { a: 4, ua: 'pannenkoeken', b: 2, ub: 'eieren', q: (x: number) => `Voor 4 pannenkoeken heb je 2 eieren nodig. Hoeveel eieren heb je nodig voor ${x} pannenkoeken?`, e: '🥞' },
  { a: 3, ua: 'schriften', b: 6, ub: 'euro', q: (x: number) => `3 schriften kosten samen 6 euro. Hoeveel euro kosten ${x} schriften?`, e: '📓' },
  { a: 2, ua: 'kilometer', b: 10, ub: 'minuten', q: (x: number) => `Lina fietst 2 km in 10 minuten. Hoeveel minuten doet ze over ${x} km, aan hetzelfde tempo?`, e: '🚲' },
  { a: 5, ua: 'bloembollen', b: 2, ub: 'euro', q: (x: number) => `5 bloembollen kosten 2 euro. Hoeveel euro kosten ${x} bloembollen?`, e: '🌷' }
];
const SCALES = [
  { s: 100, cmTo: (cm: number) => cm, unit: 'm', label: '1 : 100', per: '1 cm op de tekening is 1 m in het echt' },
  { s: 1000, cmTo: (cm: number) => cm * 10, unit: 'm', label: '1 : 1 000', per: '1 cm op de kaart is 10 m in het echt' },
  { s: 25000, cmTo: (cm: number) => cm * 250, unit: 'm', label: '1 : 25 000', per: '1 cm op de kaart is 250 m in het echt' },
  { s: 50000, cmTo: (cm: number) => cm * 500, unit: 'm', label: '1 : 50 000', per: '1 cm op de kaart is 500 m in het echt' },
  { s: 100000, cmTo: (cm: number) => cm, unit: 'km', label: '1 : 100 000', per: '1 cm op de kaart is 1 km in het echt' }
];

const schaal: Gen = (r, g, id, d) => {
  const L = lvl(g);
  const M = (h: string, x: string, vis?: string) => meta(id, g, 'schaal', d, h, x, vis);
  if (L <= 5 || r() < 0.3) {
    const t = pick(r, RATIO_TEMPLATES);
    const k = int(r, 2, L <= 4 ? 5 : 8);
    const x = t.a * k;
    return numIn(M(`Hoeveel keer zoveel ${t.ua} is het? Doe dan ook de ${t.ub} zoveel keer.`, `${x} : ${t.a} = ${k}. ${k} × ${t.b} = ${k * t.b} ${t.ub}.`, t.e), t.q(x), k * t.b);
  }
  const sc = pick(r, SCALES);
  const v = int(r, 0, 2);
  if (v === 0) {
    const cm = int(r, 2, 12);
    const ans = sc.cmTo(cm);
    return numIn(M(`Schaal ${sc.label}: ${sc.per}.`, `${sc.per}. ${cm} cm is dus ${nf(ans)} ${sc.unit}.`, '🗺️'), `Op een kaart met schaal ${sc.label} meet je ${cm} cm. Hoeveel ${sc.unit} is dat in het echt?`, ans);
  }
  if (v === 1) {
    const cm = int(r, 2, 12);
    const real = sc.cmTo(cm);
    return numIn(M(`Schaal ${sc.label}: ${sc.per}.`, `${sc.per}. ${nf(real)} ${sc.unit} is dus ${cm} cm op de kaart.`, '🗺️'), `In het echt is een afstand ${nf(real)} ${sc.unit}. Hoeveel cm is dat op een kaart met schaal ${sc.label}?`, cm);
  }
  return choice(r, M('Schaal 1 : 100 000 betekent: alles is 100 000 keer kleiner. 100 000 cm = 1 km.', `Bij schaal ${sc.label} geldt: ${sc.per}.`), `Wat betekent schaal ${sc.label}?`, sc.per, SCALES.filter((x) => x !== sc).map((x) => x.per));
};

// ---------- gemiddelde en tabellen ----------

const gemiddelde: Gen = (r, g, id, d) => {
  const M = (h: string, x: string, vis?: string) => meta(id, g, 'gemiddelde', d, h, x, vis);
  const v = int(r, 0, 3);
  const n = int(r, 3, d === 1 ? 3 : 5);
  if (v === 0) {
    const mean = int(r, 5, 18);
    const devs = Array.from({ length: n - 1 }, () => int(r, -4, 4));
    const last = -devs.reduce((a, b) => a + b, 0);
    if (Math.abs(last) > 6) return gemiddelde(r, g, id, d);
    const vals = [...devs, last].map((x) => mean + x);
    const sum = vals.reduce((a, b) => a + b, 0);
    const who = pick(r, NAMES);
    return numIn(M('Tel alles op en deel door het aantal getallen.', `${vals.join(' + ')} = ${sum}. ${sum} : ${n} = ${mean}.`, '📊'), `${who} haalde deze punten: ${vals.join(', ')}. Wat is het gemiddelde?`, mean);
  }
  const days = DAYS.slice(0, 5).map((dd) => dd.slice(0, 2));
  const temps = days.map(() => int(r, 4, 22));
  const max = Math.max(...temps);
  const min = Math.min(...temps);
  const table = days.map((dd, i) => `${dd} ${temps[i]}°`).join(' · ');
  if (v === 1) {
    if (temps.filter((t) => t === max).length > 1) return gemiddelde(r, g, id, d);
    const ans = DAYS[temps.indexOf(max)];
    return choice(r, M('Zoek het grootste getal in de tabel.', `Op ${ans} was het ${max}°: het warmst.`, '🌡️'), `Temperatuur deze week: ${table}. Op welke dag was het het warmst?`, ans, DAYS.slice(0, 5).filter((x) => x !== ans));
  }
  if (v === 2) return numIn(M('Zoek de hoogste en de laagste temperatuur. Trek af.', `${max} - ${min} = ${max - min} graden.`, '🌡️'), `Temperatuur deze week: ${table}. Hoeveel graden verschil is er tussen de warmste en de koudste dag?`, max - min);
  const mean = int(r, 6, 15);
  const a = int(r, mean - 4, mean + 4);
  const b = int(r, mean - 4, mean + 4);
  const c = 3 * mean - a - b;
  if (c < 0) return gemiddelde(r, g, id, d);
  return numIn(M('Gemiddelde × aantal = totaal. Trek de bekende getallen af.', `3 × ${mean} = ${3 * mean}. ${3 * mean} - ${a} - ${b} = ${c}.`), `Het gemiddelde van drie getallen is ${mean}. Twee getallen zijn ${a} en ${b}. Wat is het derde getal?`, c);
};

// ---------- delers en veelvouden ----------

export const isPrime = (n: number) => {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
  return true;
};
const divisors = (n: number) => Array.from({ length: n }, (_, i) => i + 1).filter((x) => n % x === 0);

const delers: Gen = (r, g, id, d) => {
  const L = lvl(g);
  const M = (h: string, x: string) => meta(id, g, 'delers', d, h, x);
  const RULE: Record<number, string> = { 2: 'het laatste cijfer is even', 3: 'de som van de cijfers is deelbaar door 3', 4: 'de laatste twee cijfers vormen een getal deelbaar door 4', 5: 'het laatste cijfer is 0 of 5', 9: 'de som van de cijfers is deelbaar door 9', 10: 'het laatste cijfer is 0' };
  const v = int(r, 0, L <= 4 ? 2 : 3);
  if (v === 0) {
    const k = pick(r, L <= 4 ? [2, 5, 10] : [3, 4, 9]);
    const n = r() < 0.5 ? k * int(r, 11, 199) : k * int(r, 11, 199) + int(r, 1, k - 1);
    const yes = n % k === 0;
    return choice(r, M(`Deelbaar door ${k}: ${RULE[k]}.`, yes ? `${n} is deelbaar door ${k}: ${n} : ${k} = ${n / k}.` : `${n} is niet deelbaar door ${k}. De regel: deelbaar door ${k} als ${RULE[k]}.`), `Is ${n} deelbaar door ${k}?`, yes ? 'ja' : 'nee', [yes ? 'nee' : 'ja']);
  }
  if (v === 1) {
    const k = int(r, 3, 9);
    const m = k * int(r, 2, 12);
    const wrong = [m + 1, m - 1, m + Math.ceil(k / 2)].filter((x) => x % k !== 0);
    return choice(r, M(`Een veelvoud van ${k} zit in de tafel van ${k}.`, `${m} = ${m / k} × ${k}, dus ${m} is een veelvoud van ${k}.`), `Welk getal is een veelvoud van ${k}?`, m, wrong);
  }
  if (v === 2) {
    const n = pick(r, [12, 16, 18, 20, 24, 28, 30, 36, 40, 42, 48]);
    if (L <= 4) {
      const k = int(r, 2, 9);
      const yes = n % k === 0;
      return choice(r, M(`Zit ${n} in de tafel van ${k}?`, yes ? `${n} : ${k} = ${n / k}, dus ${k} is een deler van ${n}.` : `${n} zit niet in de tafel van ${k}, dus ${k} is geen deler van ${n}.`), `Is ${k} een deler van ${n}?`, yes ? 'ja' : 'nee', [yes ? 'nee' : 'ja']);
    }
    const ds = divisors(n);
    return numIn(M('Zoek de delers in paren: 1 en het getal zelf, 2 en …', `De delers van ${n} zijn ${ds.join(', ')}: dat zijn er ${ds.length}.`), `Hoeveel delers heeft ${n}?`, ds.length);
  }
  if (L === 5 || r() < 0.3) {
    const p = pick(r, [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97]);
    const comp = sample(r, [21, 27, 33, 39, 49, 51, 57, 63, 69, 77, 81, 87, 91, 93], 3);
    return choice(r, M('Een priemgetal heeft precies twee delers: 1 en zichzelf.', `${p} kun je enkel delen door 1 en ${p}. ${comp.map((c) => `${c} = ${divisors(c)[1]} × ${c / divisors(c)[1]}`).join(', ')}.`), 'Welk getal is een priemgetal?', p, comp);
  }
  const a = int(r, 2, 12) * pick(r, [2, 3, 4]);
  const b = int(r, 2, 12) * pick(r, [2, 3, 5]);
  if (a === b) return delers(r, g, id, d);
  if (r() < 0.5) return numIn(M('Zoek het grootste getal dat in allebei past.', `De grootste gemeenschappelijke deler van ${a} en ${b} is ${gcd(a, b)}.`), `Wat is de grootste gemeenschappelijke deler (ggd) van ${a} en ${b}?`, gcd(a, b));
  return numIn(M('Schrijf de veelvouden van het grootste getal op tot je een veelvoud van het andere vindt.', `Het kleinste gemeenschappelijke veelvoud van ${a} en ${b} is ${lcm(a, b)}.`), `Wat is het kleinste gemeenschappelijke veelvoud (kgv) van ${a} en ${b}?`, lcm(a, b));
};

// ---------- geld ----------

const geld: Gen = (r, g, id, d) => {
  const L = lvl(g);
  const M = (h: string, x: string, vis?: string) => meta(id, g, 'geld', d, h, x, vis);
  if (L === 1) {
    if (r() < 0.5) {
      const coins: number[] = [];
      for (let k = 0; coins.length < d + 1 && k < 50; k++) {
        const c = pick(r, [1, 2, 5, 10]);
        if (coins.reduce((a, b) => a + b, 0) + c <= 20) coins.push(c);
      }
      const sum = coins.reduce((a, b) => a + b, 0);
      return choice(r, M('Begin bij het grootste bedrag en tel verder.', `${coins.map((c) => `€ ${c}`).join(' + ')} = € ${sum}.`, '🪙'.repeat(coins.length)), `Hoeveel geld is ${coins.map((c) => `€ ${c}`).join(' + ')}?`, `€ ${sum}`, nearby(r, sum, 2, 1).map((x) => `€ ${x}`));
    }
    const have = pick(r, [5, 10, 20].filter((x) => d > 1 || x <= 10));
    const price = int(r, 1, have - 1);
    return numIn(M(`Tel verder van ${price} tot ${have}.`, `€ ${have} - € ${price} = € ${have - price}. Dus ${have} - ${price} = ${have - price}.`, '🛒'), `Je hebt € ${have}. Een speelgoedauto kost € ${price}. Hoeveel euro hou je over?`, have - price);
  }
  if (L === 4) {
    const v = int(r, 0, 2);
    if (v === 0) {
      const a = int(r, 20, 400) * 5;
      const b = int(r, 20, 400) * 5;
      return choice(r, M('Tel eerst de euro’s, dan de centen. 100 cent = 1 euro.', `${euro(a)} + ${euro(b)} = ${euro(a + b)}.`), `${euro(a)} + ${euro(b)} = ?`, euro(a + b), [a + b + 100, a + b - 10, a + b + 10].filter((x) => x > 0).map(euro));
    }
    if (v === 1) {
      const price = int(r, 21, 190) * 10;
      const paid = price < 500 ? 500 : price < 1000 ? 1000 : 2000;
      return choice(r, M(`Tel verder van ${euro(price)} tot ${euro(paid)}.`, `${euro(paid)} - ${euro(price)} = ${euro(paid - price)}.`, '🧾'), `Je koopt iets van ${euro(price)} en betaalt met ${euro(paid)}. Hoeveel krijg je terug?`, euro(paid - price), [paid - price + 100, paid - price - 10, paid - price + 10].filter((x) => x > 0).map(euro));
    }
    const p = int(r, 11, 60) * 10;
    const k = int(r, 2, 6);
    return choice(r, M('Telkens hetzelfde bedrag: vermenigvuldigen.', `${k} × ${euro(p)} = ${euro(k * p)}.`, '📓'), `Een schrift kost ${euro(p)}. Hoeveel kosten ${k} schriften?`, euro(k * p), [k * p + 10, k * p - p, k * p + 100].filter((x) => x > 0).map(euro));
  }
  const v = int(r, 0, 2);
  if (v === 0) {
    const perKg = int(r, 12, 60) * 10;
    const grams = pick(r, [100, 200, 250, 500]);
    const cost = (perKg * grams) / 1000;
    if (!Number.isInteger(cost)) return geld(r, g, id, d);
    return choice(r, M(`${grams} g is ${grams === 500 ? 'de helft' : grams === 250 ? 'een kwart' : `${1000 / grams} keer minder dan`} van 1 kg.`, `${euro(perKg)} : ${1000 / grams} = ${euro(cost)}.`, '🍎'), `1 kg appels kost ${euro(perKg)}. Hoeveel kost ${grams} g?`, euro(cost), [cost * 2, cost + 10, Math.max(5, cost - 10)].filter((x) => x !== cost).map(euro));
  }
  if (v === 1) {
    const a = int(r, 3, 6);
    let b = int(r, 3, 8);
    if (b === a) b++;
    const pa = int(r, 50, 120) * 1;
    const pb = pa + pick(r, [-10, -5, 5, 10]);
    const ta = a * pa;
    const tb = b * pb;
    const ans = pa < pb ? 'pak A' : 'pak B';
    return choice(r, M('Reken uit hoeveel één stuk kost in elk pak.', `Pak A: ${euro(ta)} : ${a} = ${euro(pa)} per stuk. Pak B: ${euro(tb)} : ${b} = ${euro(pb)} per stuk. ${ans === 'pak A' ? 'Pak A' : 'Pak B'} is goedkoper per stuk.`, '🧃'), `Pak A: ${a} drankjes voor ${euro(ta)}. Pak B: ${b} drankjes voor ${euro(tb)}. Welk pak is goedkoper per drankje?`, ans, [ans === 'pak A' ? 'pak B' : 'pak A']);
  }
  const price = int(r, 2, 30) * 100;
  const p = pick(r, [10, 20, 25, 50]);
  const off = (price * p) / 100;
  return choice(r, M('Reken eerst de korting uit.', `${p}% van ${euro(price)} = ${euro(off)}. ${euro(price)} - ${euro(off)} = ${euro(price - off)}.`, '🏷️'), `Een spel kost ${euro(price)}. Je krijgt ${p}% korting. Hoeveel betaal je?`, euro(price - off), [price - p, off, price - off + 100].filter((x) => x > 0 && x !== price - off).map(euro));
};

// ---------- klok en tijd ----------

const hhmm = (min: number) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

const klok: Gen = (r, g, id, d) => {
  const L = lvl(g);
  const M = (h: string, x: string, vis?: string) => meta(id, g, 'klok', d, h, x, vis);
  const mins = L === 1 ? (d === 1 ? [0] : [0, 30]) : L === 4 && d === 1 ? [0, 15, 30, 45] : [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
  const h = int(r, 1, 12);
  const m = pick(r, mins);
  const label = clockLabel(h, m);
  const v = int(r, 0, L === 1 ? 1 : 3);
  if (v === 0) {
    const q: ClockQuestion = { ...M('De kleine wijzer toont het uur, de grote wijzer de minuten.', `${label}: grote wijzer op ${m === 0 ? 12 : m / 5}, kleine wijzer bij ${h}.`), kind: 'clock', prompt: `Zet de klok op ${label}.`, hours: h, minutes: m };
    return q;
  }
  if (v === 1) {
    const others = new Set<string>();
    for (let k = 0; others.size < 3 && k < 50; k++) {
      const l = clockLabel(int(r, 1, 12), pick(r, mins.length > 1 ? mins : [0, 30]));
      if (l !== label) others.add(l);
    }
    return choice(r, M('Kijk eerst naar de kleine wijzer: welk uur? Dan naar de grote.', `De klok toont ${label}.`, `clock:${h}:${m}`), 'Hoe laat is het?', label, [...others]);
  }
  if (v === 2) {
    const start = int(r, 7, 20) * 60 + pick(r, [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
    const dur = L === 4 ? int(r, 3, 18) * 5 : int(r, 7, 40) * 5;
    const end = start + dur;
    if (L >= 5 && r() < 0.5) return numIn(M('Tel eerst tot het volgende hele uur, dan verder.', `Van ${hhmm(start)} tot ${hhmm(end)} is ${dur} minuten.`, '⏱️'), `Hoeveel minuten zitten er tussen ${hhmm(start)} en ${hhmm(end)}?`, dur);
    return choice(r, M('Tel eerst tot het volgende hele uur, dan verder.', `${hhmm(start)} + ${dur} minuten = ${hhmm(end)}.`, '⏱️'), `De les begint om ${hhmm(start)} en duurt ${dur} minuten. Hoe laat is ze gedaan?`, hhmm(end), [hhmm(end + 5), hhmm(end - 10), hhmm(end + 60), hhmm(start + dur - 60)].filter((x) => x !== hhmm(end)));
  }
  if (L === 4) {
    const hh = h + 12 === 24 ? 12 : h + 12;
    return choice(r, M('Na 12 uur tel je verder: 13 uur is 1 uur in de namiddag.', `${hhmm(hh * 60 + m)} is ${label} in de namiddag of avond.`), `De digitale klok toont ${hhmm(hh * 60 + m)}. Hoe zeg je dat?`, label, [clockLabel(h % 12 + 1, m), clockLabel(h, (m + 30) % 60), clockLabel(h === 1 ? 12 : h - 1, m)].filter((x) => x !== label));
  }
  const c = pick(r, [
    () => { const u = int(r, 1, 4); const mm = int(r, 1, 11) * 5; return { p: `${u} uur en ${mm} minuten = … minuten`, a: u * 60 + mm, x: `${u} × 60 = ${u * 60}, en ${u * 60} + ${mm} = ${u * 60 + mm} minuten.`, h: '1 uur = 60 minuten.' }; },
    () => { const mm = int(r, 2, 9); return { p: `${mm} minuten = … seconden`, a: mm * 60, x: `${mm} × 60 = ${mm * 60} seconden.`, h: '1 minuut = 60 seconden.' }; },
    () => { const dd = int(r, 2, 7); return { p: `${dd} dagen = … uren`, a: dd * 24, x: `${dd} × 24 = ${dd * 24} uren.`, h: '1 dag = 24 uren.' }; }
  ])();
  return numIn(M(c.h, c.x), c.p, c.a);
};

// ---------- kalender ----------

const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

const kalender: Gen = (r, g, id, d) => {
  const L = lvl(g);
  const M = (h: string, x: string) => meta(id, g, 'kalender', d, h, x);
  if (L === 1) {
    const i = int(r, 0, 6);
    const v = int(r, 0, 2);
    if (v === 0) return choice(r, M('Zeg de dagen van de week op.', `Na ${DAYS[i]} komt ${DAYS[(i + 1) % 7]}.`), `Welke dag komt na ${DAYS[i]}?`, DAYS[(i + 1) % 7], sample(r, DAYS.filter((x) => x !== DAYS[(i + 1) % 7]), 3));
    if (v === 1) return choice(r, M('Gisteren is de dag ervoor.', `Als het vandaag ${DAYS[i]} is, was het gisteren ${DAYS[(i + 6) % 7]}.`), `Vandaag is het ${DAYS[i]}. Welke dag was het gisteren?`, DAYS[(i + 6) % 7], sample(r, DAYS.filter((x) => x !== DAYS[(i + 6) % 7]), 3));
    return choice(r, M('Tel de dagen op je vingers.', 'Een week heeft 7 dagen: maandag tot en met zondag.'), 'Hoeveel dagen heeft een week?', 7, [5, 10, 12]);
  }
  if (L === 4) {
    const v = int(r, 0, 3);
    if (v === 0) {
      const w = int(r, 2, 9);
      return numIn(M('Een week heeft 7 dagen.', `${w} × 7 = ${w * 7} dagen.`), `Hoeveel dagen zijn ${w} weken?`, w * 7);
    }
    if (v === 1) {
      const y = int(r, 2001, 2040);
      const yes = isLeap(y);
      return choice(r, M('Een schrikkeljaar kun je delen door 4 (bij jaren van 2001 tot 2099).', `${y} is ${yes ? '' : 'geen '}schrikkeljaar: ${y} : 4 ${yes ? 'gaat precies' : 'gaat niet precies'}.`), `Is ${y} een schrikkeljaar?`, yes ? 'ja' : 'nee', [yes ? 'nee' : 'ja']);
    }
    if (v === 2) {
      const i = int(r, 0, 11);
      const ans = MONTH_DAYS[i];
      return choice(r, M('Tel op je knokkels: een knokkel is 31 dagen.', `${MONTHS[i]} heeft ${ans} dagen${i === 1 ? ' (29 in een schrikkeljaar)' : ''}.`), `Hoeveel dagen heeft ${MONTHS[i]}${i === 1 ? ' in een gewoon jaar' : ''}?`, ans, [28, 30, 31, 29].filter((x) => x !== ans));
    }
    const j = int(r, 2, 6);
    return numIn(M('Een jaar heeft 12 maanden.', `${j} × 12 = ${j * 12} maanden.`), `Hoeveel maanden zijn ${j} jaar?`, j * 12);
  }
  const v = int(r, 0, 2);
  if (v === 0) {
    const y = int(r, 1401, 2099);
    const c = Math.floor((y - 1) / 100) + 1;
    return choice(r, M('De 1ste eeuw is het jaar 1 tot 100. Het jaar 1830 ligt in de 19de eeuw.', `${y} ligt in de ${ordinal(c)} eeuw (${(c - 1) * 100 + 1} tot ${c * 100}).`), `In welke eeuw ligt het jaar ${y}?`, `${ordinal(c)} eeuw`, [c - 1, c + 1, Math.floor(y / 100) === c ? c + 2 : Math.floor(y / 100)].filter((x) => x !== c && x > 0).map((x) => `${ordinal(x)} eeuw`));
  }
  if (v === 1) {
    const a = int(r, 1500, 1990);
    const b = a + int(r, 3, 120);
    return numIn(M('Trek het vroegste jaar af van het latere.', `${b} - ${a} = ${b - a} jaar.`, ), `Hoeveel jaar zit er tussen ${a} en ${b}?`, b - a);
  }
  const f = pick(r, [
    { p: 'Hoeveel jaar is een eeuw?', a: 100, w: [10, 1000, 50] },
    { p: 'Hoeveel jaar is een millennium?', a: 1000, w: [100, 10000, 10] },
    { p: 'Hoeveel jaar is een decennium?', a: 10, w: [100, 12, 1000] },
    { p: 'Hoeveel dagen heeft een schrikkeljaar?', a: 366, w: [365, 364, 360] },
    { p: 'Hoeveel dagen heeft een gewoon jaar?', a: 365, w: [366, 360, 356] }
  ]);
  return choice(r, M('Denk aan de tijdlijn in de klas.', `${f.p.replace('Hoeveel ', '').replace('?', '')}: ${nf(f.a)}.`), f.p, f.a, f.w);
};

// ---------- meten ----------

const meten: Gen = (r, g, id, d) => {
  const L = lvl(g);
  const M = (h: string, x: string, vis?: string) => meta(id, g, 'meten', d, h, x, vis);
  if (L === 1) {
    if (r() < 0.5) {
      const a = int(r, 2, 10);
      return choice(r, M('Tel de streepjes van de lat, vanaf 0.', `De lijn is ${a} cm lang.`, `ruler:${a}`), 'Hoe lang is de lijn?', `${a} cm`, [`${a + 1} cm`, `${a - 1} cm`, `${a + 2} cm`]);
    }
    const s = pick(r, [
      { p: 'Wat is het langst?', a: 'een giraf', w: ['een muis', 'een kat', 'een kip'] },
      { p: 'Wat is het kortst?', a: 'een mier', w: ['een hond', 'een paard', 'een koe'] },
      { p: 'Wat is het hoogst?', a: 'een flatgebouw', w: ['een huis', 'een stoel', 'een tafel'] },
      { p: 'Wat is het langst?', a: 'een trein', w: ['een fiets', 'een step', 'een auto'] }
    ]);
    return choice(r, M('Vergelijk: wat is groter in het echt?', `Het antwoord is: ${s.a}.`), s.p, s.a, s.w);
  }
  const conv = L === 4
    ? [{ f: 'm', t: 'cm', x: 100 }, { f: 'm', t: 'dm', x: 10 }, { f: 'cm', t: 'mm', x: 10 }, { f: 'km', t: 'm', x: 1000 }, { f: 'dm', t: 'cm', x: 10 }]
    : [{ f: 'm', t: 'cm', x: 100 }, { f: 'km', t: 'm', x: 1000 }, { f: 'm', t: 'mm', x: 1000 }, { f: 'cm', t: 'mm', x: 10 }];
  const c = pick(r, conv);
  const v = int(r, 0, L === 4 ? 1 : 3);
  if (v === 0) {
    const n = int(r, 2, 9);
    return numIn(M(`1 ${c.f} = ${c.x} ${c.t}.`, `${n} × ${c.x} = ${n * c.x}, dus ${n} ${c.f} = ${n * c.x} ${c.t}.`), `${n} ${c.f} = … ${c.t}`, n * c.x);
  }
  if (v === 1) {
    const n = int(r, 2, 9) * c.x;
    return numIn(M(`${c.x} ${c.t} = 1 ${c.f}.`, `${n} : ${c.x} = ${n / c.x}, dus ${n} ${c.t} = ${n / c.x} ${c.f}.`), `${n} ${c.t} = … ${c.f}`, n / c.x);
  }
  const places = Math.log10(c.x);
  if (v === 2) {
    const u = int(r, 11, c.x * 9);
    const val = dec(u, places);
    if (!val.includes(',')) return meten(r, g, id, d);
    return numIn(M(`1 ${c.f} = ${c.x} ${c.t}. Schuif de komma ${places} plaats${places === 1 ? '' : 'en'} naar rechts.`, `${val} ${c.f} = ${u} ${c.t}.`), `${val} ${c.f} = … ${c.t}`, u);
  }
  if (L === 6 && r() < 0.5) {
    const sp = int(r, 4, 12) * 10;
    const hrs = int(r, 2, 5);
    return numIn(M('Elk uur rijdt de auto evenveel kilometer.', `${sp} × ${hrs} = ${sp * hrs} km.`, '🚗'), `Een auto rijdt ${sp} km per uur. Hoeveel km rijdt hij in ${hrs} uur?`, sp * hrs);
  }
  const u = int(r, 11, c.x * 9);
  const val = dec(u, places);
  if (!val.includes(',')) return meten(r, g, id, d);
  return decIn(M(`${c.x} ${c.t} = 1 ${c.f}. Deel door ${c.x}.`, `${u} ${c.t} = ${val} ${c.f}.`), `${u} ${c.t} = … ${c.f}`, val);
};

// ---------- wegen ----------

const wegen: Gen = (r, g, id, d) => {
  const L = lvl(g);
  const M = (h: string, x: string, vis?: string) => meta(id, g, 'wegen', d, h, x, vis);
  if (L === 1) {
    const s = pick(r, [
      { p: 'Wat is het zwaarst?', a: 'een olifant', w: ['een kat', 'een muis', 'een vogel'] },
      { p: 'Wat is het lichtst?', a: 'een veer', w: ['een steen', 'een boek', 'een fiets'] },
      { p: 'Wat is het zwaarst?', a: 'een auto', w: ['een fiets', 'een bal', 'een appel'] },
      { p: 'Wat is het lichtst?', a: 'een blad papier', w: ['een stoel', 'een tas vol boeken', 'een pompoen'] }
    ]);
    return choice(r, M('Denk: kun je het makkelijk optillen?', `Het antwoord is: ${s.a}.`, '⚖️'), s.p, s.a, s.w);
  }
  if (L === 4) {
    const v = int(r, 0, 2);
    if (v === 0) {
      const n = int(r, 2, 9);
      return numIn(M('1 kg = 1 000 g.', `${n} × 1000 = ${n * 1000}, dus ${n} kg = ${n * 1000} g.`), `${n} kg = … g`, n * 1000);
    }
    if (v === 1) {
      const n = int(r, 2, 9);
      return numIn(M('1 ton = 1 000 kg.', `${n} ton = ${n * 1000} kg.`, '🚛'), `${n} ton = … kg`, n * 1000);
    }
    const gr = pick(r, [100, 250, 500, 750]);
    return numIn(M('1 kg = 1 000 g. Trek af in gram.', `1000 - ${gr} = ${1000 - gr} g.`), `1 kg - ${gr} g = … g`, 1000 - gr);
  }
  if (r() < 0.5) {
    const u = int(r, 11, 95) * pick(r, [10, 100]);
    const val = dec(u, 3);
    if (!val.includes(',')) return wegen(r, g, id, d);
    return numIn(M('1 kg = 1 000 g. Schuif de komma drie plaatsen naar rechts.', `${val} kg = ${u} g.`), `${val} kg = … g`, u);
  }
  const u = int(r, 11, 95) * 100;
  const val = dec(u, 3);
  const unit = pick(r, [{ f: 'g', t: 'kg' }, { f: 'kg', t: 'ton' }]);
  if (!val.includes(',')) return wegen(r, g, id, d);
  return decIn(M(`1 000 ${unit.f} = 1 ${unit.t}. Deel door 1 000.`, `${u} ${unit.f} = ${val} ${unit.t}.`), `${u} ${unit.f} = … ${unit.t}`, val);
};

// ---------- meetkunde ----------

const meetkunde: Gen = (r, g, id, d) => {
  const L = lvl(g);
  const M = (h: string, x: string, vis?: string) => meta(id, g, 'meetkunde', d, h, x, vis);
  if (L === 1) {
    if (r() < 0.5) {
      const s = pick(r, SHAPES.slice(0, 3));
      return choice(r, M('Tel de hoeken één voor één.', `Een ${s.n} heeft ${s.c} hoeken.`, s.e), `Hoeveel hoeken heeft een ${s.n}?`, s.c, [3, 4, 5, 0].filter((x) => x !== s.c));
    }
    const q = pick(r, [
      { p: 'Welke vorm is rond?', a: 'cirkel', w: ['vierkant', 'driehoek', 'rechthoek'] },
      { p: 'Welke vorm heeft 3 hoeken?', a: 'driehoek', w: ['cirkel', 'vierkant', 'rechthoek'] },
      { p: 'Een wiel heeft de vorm van een …', a: 'cirkel', w: ['vierkant', 'driehoek', 'rechthoek'] }
    ]);
    return choice(r, M('Denk aan voorwerpen rondom jou.', `Het antwoord is: ${q.a}.`), q.p, q.a, q.w);
  }
  if (L === 4) {
    const v = int(r, 0, 2);
    if (v === 0) {
      const deg = pick(r, [30, 45, 60, 80, 90, 100, 120, 135, 150, 170]);
      const ans = deg < 90 ? 'scherpe hoek' : deg === 90 ? 'rechte hoek' : 'stompe hoek';
      return choice(r, M('Recht = 90°. Kleiner is scherp, groter (tot 180°) is stomp.', `${deg}° is ${deg < 90 ? 'kleiner dan' : deg === 90 ? 'precies' : 'groter dan'} 90°: een ${ans}.`, '📐'), `Een hoek van ${deg}° is een …`, ans, ['scherpe hoek', 'rechte hoek', 'stompe hoek'].filter((x) => x !== ans));
    }
    if (v === 1) {
      const q = pick(r, [
        { p: 'Hoe heet een vierhoek met 4 even lange zijden en 4 rechte hoeken?', a: 'vierkant', w: ['ruit', 'trapezium', 'rechthoek'] },
        { p: 'Hoe heet een vierhoek met 4 rechte hoeken waarvan niet alle zijden even lang zijn?', a: 'rechthoek', w: ['vierkant', 'ruit', 'trapezium'] },
        { p: 'Hoe heet een vierhoek met 4 even lange zijden maar zonder rechte hoeken?', a: 'ruit', w: ['vierkant', 'rechthoek', 'trapezium'] },
        { p: 'Hoe heet een vierhoek met precies één paar evenwijdige zijden?', a: 'trapezium', w: ['vierkant', 'rechthoek', 'ruit'] },
        { p: 'Twee rechten die elkaar nooit snijden, noem je …', a: 'evenwijdig', w: ['loodrecht', 'schuin', 'gebogen'] },
        { p: 'Twee rechten die elkaar snijden in een rechte hoek, noem je …', a: 'loodrecht', w: ['evenwijdig', 'gebogen', 'stomp'] }
      ]);
      return choice(r, M('Kijk naar de zijden en de hoeken.', `Het antwoord is: ${q.a}.`), q.p, q.a, q.w);
    }
    const s = pick(r, [{ n: 'een vierkant', a: 4 }, { n: 'een rechthoek (geen vierkant)', a: 2 }, { n: 'een gelijkzijdige driehoek', a: 3 }]);
    return choice(r, M('Een symmetrieas verdeelt de figuur in twee spiegelbeelden.', `${s.n[0].toUpperCase() + s.n.slice(1)} heeft ${s.a} symmetrieassen.`), `Hoeveel symmetrieassen heeft ${s.n}?`, s.a, [1, 2, 3, 4, 0].filter((x) => x !== s.a));
  }
  if (L === 5) {
    const v = int(r, 0, 2);
    if (v === 0) {
      const a = int(r, 3, 12) * 5;
      const b = int(r, 3, 20) * 5;
      if (a + b >= 175) return meetkunde(r, g, id, d);
      return numIn(M('De drie hoeken van een driehoek zijn samen 180°.', `${a} + ${b} = ${a + b}, en 180 - ${a + b} = ${180 - a - b}°.`), `Twee hoeken van een driehoek zijn ${a}° en ${b}°. Hoe groot is de derde hoek in graden?`, 180 - a - b);
    }
    if (v === 1) {
      const q = pick(r, [
        { p: 'Een driehoek met drie even lange zijden is …', a: 'gelijkzijdig', w: ['rechthoekig', 'stomphoekig', 'ongelijkzijdig'] },
        { p: 'Een driehoek met één rechte hoek is …', a: 'rechthoekig', w: ['gelijkzijdig', 'stomphoekig', 'scherphoekig'] },
        { p: 'Een driehoek met één hoek groter dan 90° is …', a: 'stomphoekig', w: ['rechthoekig', 'gelijkzijdig', 'scherphoekig'] },
        { p: 'Een driehoek met precies twee even lange zijden is …', a: 'gelijkbenig', w: ['gelijkzijdig', 'ongelijkzijdig', 'stomphoekig'] }
      ]);
      return choice(r, M('Kijk naar de zijden of naar de hoeken.', `Het antwoord is: ${q.a}.`, '🔺'), q.p, q.a, q.w);
    }
    const a = int(r, 12, 30) * 5;
    const b = int(r, 12, 24) * 5;
    const c = int(r, 12, 24) * 5;
    const rest = 360 - a - b - c;
    if (rest <= 0 || rest >= 180) return meetkunde(r, g, id, d);
    return numIn(M('De vier hoeken van een vierhoek zijn samen 360°.', `${a} + ${b} = ${a + b}, ${a + b} + ${c} = ${a + b + c}, en 360 - ${a + b + c} = ${rest}°.`), `Drie hoeken van een vierhoek zijn ${a}°, ${b}° en ${c}°. Hoe groot is de vierde hoek in graden?`, rest);
  }
  const v = int(r, 0, 2);
  if (v === 0) {
    const rad = int(r, 2, 20);
    if (r() < 0.5) return numIn(M('De diameter is twee keer de straal.', `2 × ${rad} = ${2 * rad} cm.`, '⭕'), `Een cirkel heeft een straal van ${rad} cm. Hoe groot is de diameter in cm?`, 2 * rad);
    return numIn(M('De straal is de helft van de diameter.', `${2 * rad} : 2 = ${rad} cm.`, '⭕'), `Een cirkel heeft een diameter van ${2 * rad} cm. Hoe groot is de straal in cm?`, rad);
  }
  if (v === 1) {
    const f = pick(r, [
      { n: 'een kubus', vl: 6, ri: 12, hp: 8 },
      { n: 'een balk', vl: 6, ri: 12, hp: 8 },
      { n: 'een piramide met een vierkant grondvlak', vl: 5, ri: 8, hp: 5 },
      { n: 'een driezijdig prisma', vl: 5, ri: 9, hp: 6 }
    ]);
    const what = pick(r, [{ k: 'vlakken', a: f.vl }, { k: 'ribben', a: f.ri }, { k: 'hoekpunten', a: f.hp }]);
    return numIn(M('Vlakken zijn de zijkanten, ribben de randen, hoekpunten de punten.', `${f.n[0].toUpperCase() + f.n.slice(1)} heeft ${f.vl} vlakken, ${f.ri} ribben en ${f.hp} hoekpunten.`, '🧊'), `Hoeveel ${what.k} heeft ${f.n}?`, what.a);
  }
  const dia = int(r, 2, 20);
  const ans = dec(dia * 314, 2);
  return choice(r, M('Omtrek cirkel ≈ 3,14 × diameter.', `3,14 × ${dia} = ${ans} cm.`, '⭕'), `Een cirkel heeft een diameter van ${dia} cm. Hoe groot is de omtrek ongeveer?`, `${ans} cm`, [`${dec(dia * 628, 2)} cm`, `${dec(dia * 157, 2)} cm`, `${dia * 3 + 1} cm`]);
};

// ---------- vraagstukken ----------
// Elke uitleg toont rekenstappen "a op b = c" met gehele getallen; de laatste stap is het antwoord.

const vraagstukken: Gen = (r, g, id, d) => {
  const L = lvl(g);
  const n = pick(r, NAMES);
  const M = (h: string, x: string, vis?: string) => meta(id, g, 'vraagstukken', d, h, x, vis);
  if (L === 1) {
    const t = int(r, 0, 5);
    if (t === 0) {
      const a = int(r, 2, 12);
      const b = int(r, 2, Math.min(8, 20 - a));
      return numIn(M('Er komen erbij: optellen.', `${a} + ${b} = ${a + b} vogels.`, '🐦'), `Op het dak zitten ${a} vogels. Er komen er ${b} bij. Hoeveel vogels zitten er nu?`, a + b);
    }
    if (t === 1) {
      const a = int(r, 5, 20);
      const b = int(r, 2, a - 1);
      return numIn(M('Er gaan weg: aftrekken.', `${a} - ${b} = ${a - b} ballonnen.`, '🎈'), `${n} heeft ${a} ballonnen. Er vliegen er ${b} weg. Hoeveel ballonnen heeft ${n} nog?`, a - b);
    }
    if (t === 2) {
      const a = int(r, 6, 18);
      const b = int(r, 2, a - 1);
      const m = pick(r, NAMES.filter((x) => x !== n));
      return numIn(M('Hoeveel meer? Trek het kleinste af van het grootste.', `${a} - ${b} = ${a - b}.`, '🔵'), `${n} heeft ${a} knikkers. ${m} heeft er ${b}. Hoeveel knikkers heeft ${n} meer?`, a - b);
    }
    if (t === 3) {
      const k = int(r, 2, 4);
      const per = int(r, 1, 5);
      return numIn(M('Eerlijk verdelen: geef er telkens één aan elk.', `${k * per} : ${k} = ${per} appels.`, '🍎'), `${k * per} appels gaan eerlijk in ${k} mandjes. Hoeveel appels in elk mandje?`, per);
    }
    if (t === 4) {
      const a = int(r, 5, 12);
      const b = int(r, 2, 5);
      const c = int(r, 2, a + b - 1);
      return numIn(M('Twee stappen: eerst erbij, dan eraf.', `${a} + ${b} = ${a + b}, en ${a + b} - ${c} = ${a + b - c}.`, '🚌'), `Op de bus zitten ${a} kinderen. Er stappen ${b} kinderen op en ${c} kinderen af. Hoeveel kinderen zitten er nu op de bus?`, a + b - c);
    }
    const have = pick(r, [10, 20]);
    const price = int(r, 2, have - 1);
    return numIn(M('Wat je overhoudt = wat je hebt min wat je betaalt.', `${have} - ${price} = ${have - price} euro.`, '💶'), `${n} heeft ${have} euro en koopt een boek van ${price} euro. Hoeveel euro houdt ${n} over?`, have - price);
  }
  const T = int(r, 0, 7);
  const big = L === 4 ? 1 : L === 5 ? 3 : 10;
  if (T === 0) {
    const per = int(r, 12, 48);
    const k = int(r, 3, L === 4 ? 9 : 25);
    return numIn(M('Telkens evenveel: vermenigvuldigen.', `${k} × ${per} = ${k * per} potloden.`, '✏️'), `In een doos zitten ${per} potloden. Hoeveel potloden zitten er in ${k} dozen?`, k * per);
  }
  if (T === 1) {
    const per = int(r, 4, 12);
    const full = int(r, 3, 20);
    const rest = int(r, 1, per - 1);
    const tot = per * full + rest;
    return numIn(M('Hoeveel keer past het erin? De rest telt niet als een volle doos.', `${tot} : ${per} = ${full} rest ${rest}. Er zijn ${full} volle dozen.`, '📦'), `${tot} eieren gaan in dozen van ${per}. Hoeveel dozen worden helemaal vol?`, full);
  }
  if (T === 2) {
    const k = int(r, 2, 6);
    const p = int(r, 3, 12 * big);
    const paid = Math.ceil((k * p + 1) / 10) * 10 + pick(r, [0, 10, 20]);
    return numIn(M('Twee stappen: eerst wat het samen kost, dan wat je terugkrijgt.', `${k} × ${p} = ${k * p}, en ${paid} - ${k * p} = ${paid - k * p} euro.`, '🛍️'), `${n} koopt ${k} spelletjes van ${p} euro en betaalt met ${paid} euro. Hoeveel euro krijgt ${n} terug?`, paid - k * p);
  }
  if (T === 3) {
    const den = pick(r, [2, 3, 4, 5]);
    const num = int(r, 1, den - 1);
    const per = int(r, 3, 9);
    const tot = den * per;
    return numIn(M(`Zoek eerst 1/${den}, dan ${num}/${den}.`, `${tot} : ${den} = ${per}, en ${per} × ${num} = ${per * num} leerlingen.`, '🎒'), `In de klas zitten ${tot} leerlingen. ${num}/${den} van hen komt met de fiets. Hoeveel leerlingen komen met de fiets?`, per * num);
  }
  if (T === 4) {
    const a = int(r, 6, 30);
    const b = int(r, 4, 20);
    return numIn(M('Rond de tuin: tel lengte en breedte samen, en neem dat twee keer.', `${a} + ${b} = ${a + b}, en 2 × ${a + b} = ${2 * (a + b)} meter.`, '🌳'), `Een tuin is ${a} m lang en ${b} m breed. Hoeveel meter hek heb je nodig om helemaal rond de tuin te gaan?`, 2 * (a + b));
  }
  if (T === 5 && L >= 5) {
    const p = pick(r, [10, 20, 25, 50]);
    const price = int(r, 1, 9) * 100 + pick(r, [0, 100]);
    const x = price * p;
    const off = x / 100;
    return numIn(M('Zoek eerst hoeveel euro korting. Trek dat af van de prijs.', `${price} × ${p} = ${x}, ${x} : 100 = ${off}, en ${price} - ${off} = ${price - off} euro.`, '🚲'), `Een fiets kost ${price} euro. Je krijgt ${p}% korting. Hoeveel euro betaal je?`, price - off);
  }
  if (T === 6 && L >= 5) {
    const seats = pick(r, [40, 50, 60]);
    const full = int(r, 2, 6);
    const rest = int(r, 1, seats - 1);
    const kids = seats * full + rest;
    return numIn(M('Ook voor de kinderen die overblijven heb je nog een bus nodig.', `${kids} : ${seats} = ${full} rest ${rest}, dus ${full} + 1 = ${full + 1} bussen.`, '🚌'), `${kids} leerlingen gaan op uitstap. In een bus passen ${seats} leerlingen. Hoeveel bussen zijn er minstens nodig?`, full + 1);
  }
  if (T === 7 && L === 6) {
    const sc = pick(r, [25000, 50000]);
    const cm = int(r, 2, 9);
    const x = cm * sc;
    return numIn(M('Op schaal 1 : … is alles in het echt zoveel keer groter. 100 cm = 1 m.', `${cm} × ${sc} = ${x}, en ${x} : 100 = ${x / 100} meter.`, '🗺️'), `Op een wandelkaart met schaal 1 : ${nf(sc)} meet je ${cm} cm. Hoeveel meter is dat in het echt?`, x / 100);
  }
  if (T >= 5 && L >= 5) {
    // gemiddelde in stappen
    const m = int(r, 6, 15);
    const a = m + int(r, -3, 3);
    const b = m + int(r, -3, 3);
    const c = 3 * m - a - b;
    if (c < 0) return vraagstukken(r, g, id, d);
    return numIn(M('Tel de drie getallen op en deel door 3.', `${a} + ${b} = ${a + b}, ${a + b} + ${c} = ${3 * m}, en ${3 * m} : 3 = ${m}.`, '📊'), `${n} liep op drie dagen ${a} km, ${b} km en ${c} km. Hoeveel km liep ${n} gemiddeld per dag?`, m);
  }
  // tijd: elke dag evenveel minuten
  const min = pick(r, [10, 15, 20, 25, 30]);
  const weeks = int(r, 2, 4);
  return numIn(M('Reken eerst het aantal dagen uit.', `${weeks} × 7 = ${weeks * 7}, en ${weeks * 7} × ${min} = ${weeks * 7 * min} minuten.`, '⏰'), `${n} oefent elke dag ${min} minuten op de piano. Hoeveel minuten oefent ${n} in ${weeks} weken?`, weeks * 7 * min);
};

// ---------- logisch denken ----------

const logisch: Gen = (r, g, id, d) => {
  const L = lvl(g);
  const M = (h: string, x: string) => meta(id, g, 'logisch', d, h, x);
  if (L === 1) {
    if (r() < 0.5) {
      const pat = pick(r, [['🔴', '🔵'], ['⭐', '⭐', '🌙'], ['🟢', '🟡', '🔴'], ['🐱', '🐶']]);
      const len = 6;
      const seq = Array.from({ length: len }, (_, i) => pat[i % pat.length]);
      const ans = pat[len % pat.length];
      return choice(r, M('Zoek het stukje dat steeds terugkomt.', `Het patroon is ${pat.join(' ')}. Daarna komt ${ans}.`), `Wat komt er hierna? ${seq.join(' ')} …`, ans, ['🔴', '🔵', '⭐', '🌙', '🟢', '🟡', '🐱', '🐶'].filter((x) => x !== ans));
    }
    const step = pick(r, [1, 2]);
    const start = int(r, 0, 10);
    const seq = Array.from({ length: 4 }, (_, i) => start + i * step);
    return numIn(M('Hoeveel komt er telkens bij?', `Er komt telkens ${step} bij: ${start + 4 * step}.`), `Welk getal komt hierna? ${seq.join(', ')}, …`, start + 4 * step);
  }
  const v = int(r, 0, L === 4 ? 2 : 3);
  if (v === 0) {
    const step = pick(r, L === 4 ? [25, 50, 125, 250] : [125, 250, 1500, 2500]);
    const start = int(r, 1, 20) * step;
    const seq = Array.from({ length: 4 }, (_, i) => start + i * step);
    return numIn(M('Hoeveel komt er telkens bij?', `Er komt telkens ${step} bij: ${nf(start + 4 * step)}.`), `Welk getal komt hierna? ${seq.map(nf).join('; ')}; …`, start + 4 * step);
  }
  if (v === 1) {
    const f = pick(r, L === 4 ? [2] : [2, 3]);
    const start = int(r, 1, 6);
    const seq = Array.from({ length: 4 }, (_, i) => start * f ** i);
    return numIn(M('Wordt het telkens evenveel meer, of telkens een aantal keer zoveel?', `Telkens × ${f}: ${start * f ** 4}.`), `Welk getal komt hierna? ${seq.join(', ')}, …`, start * f ** 4);
  }
  if (v === 2) {
    const step = int(r, 3, 9);
    const start = int(r, 60, 120);
    const seq = Array.from({ length: 4 }, (_, i) => start - i * step);
    return numIn(M('Gaat het naar boven of naar beneden?', `Er gaat telkens ${step} af: ${start - 4 * step}.`), `Welk getal komt hierna? ${seq.join(', ')}, …`, start - 4 * step);
  }
  if (r() < 0.5) {
    const k = int(r, 1, 6);
    const seq = Array.from({ length: 4 }, (_, i) => (k + i) ** 2);
    return numIn(M('Kijk naar de kwadraten: 1 × 1, 2 × 2, 3 × 3 …', `${k + 4} × ${k + 4} = ${(k + 4) ** 2}.`), `Welk getal komt hierna? ${seq.join(', ')}, …`, (k + 4) ** 2);
  }
  const a = int(r, 1, 3);
  const b = int(r, 1, 3);
  const seq = [a, b];
  while (seq.length < 6) seq.push(seq[seq.length - 1] + seq[seq.length - 2]);
  return numIn(M('Tel telkens de twee vorige getallen op.', `${seq[4]} + ${seq[5]} = ${seq[4] + seq[5]}.`), `Welk getal komt hierna? ${seq.join(', ')}, …`, seq[4] + seq[5]);
};

/** Generatoren voor het 1ste, 4de, 5de en 6de leerjaar (en nieuwe onderwerpen in elk leerjaar). */
export const MATH_GENERATORS_GRADES: Record<MathTopic, Gen> = {
  getallen, splitsen, plusmin, tafels, deeltafels, hoofdrekenen, cijferen, breuken, kommagetallen, procenten, oppervlakte, inhoud, schaal, gemiddelde, delers, geld, klok, kalender, meten, wegen, meetkunde, vraagstukken, logisch
};

/**
 * Eén rekenvraag. Het 2de en 3de leerjaar gebruiken de bevroren generatoren
 * (inhoud onveranderd, zie snapshot.test.ts); andere leerjaren en nieuwe
 * onderwerpen de generatoren hierboven.
 */
export function mathQuestion(topic: MathTopic, r: Rand, g: Grade, id: string, d: D): Question {
  if ((g === 2 || g === 3) && topic in MATH_GENERATORS) return MATH_GENERATORS[topic as CoreMathTopic](r, g, id, d);
  return MATH_GENERATORS_GRADES[topic](r, g, id, d);
}
