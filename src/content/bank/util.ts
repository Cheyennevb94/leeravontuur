// Hulpfuncties voor de oefenbank: vraagbouwers, afleiders en opmaak.
import { int, pick, sample, shuffle, type Rand } from '../../domain/rng';
import type { Check, Draft, Level, QuestionDraft, Template } from './types';

export { int, pick, sample, shuffle };
export type { Rand };

interface Extra {
  hint: string;
  explain: string;
  visual?: string;
  speak?: string;
}

const lc = (s: string) => s.toLowerCase();

/** Meerkeuze: antwoord + tot 3 unieke afleiders (hoofdletterongevoelig ontdubbeld). */
export function mc(r: Rand, prompt: string, answer: string | number, distractors: (string | number)[], x: Extra, max = 4): QuestionDraft {
  const a = String(answer);
  const seen = new Set([lc(a)]);
  const ds: string[] = [];
  for (const d of distractors.map(String)) {
    if (!d.trim() || seen.has(lc(d))) continue;
    seen.add(lc(d));
    ds.push(d);
    if (ds.length === max - 1) break;
  }
  return { kind: x.speak ? 'listen' : 'choice', prompt, answer: a, options: shuffle(r, [a, ...ds]), ...x };
}

/** Twee vaste keuzes in vaste volgorde (Ja/Nee, <,=,>), niet geschud. */
export function fixed(prompt: string, answer: string, options: string[], x: Extra): QuestionDraft {
  return { kind: 'choice', prompt, answer, options, ...x };
}

export function yesNo(prompt: string, yes: boolean, x: Extra): QuestionDraft {
  return fixed(prompt, yes ? 'Ja' : 'Nee', ['Ja', 'Nee'], x);
}

export function inp(prompt: string, answer: string | number, x: Extra, mode: 'numeric' | 'text' = 'numeric', accept?: string[]): QuestionDraft {
  return { kind: 'input', prompt, answer: String(answer), inputMode: mode, ...(accept ? { accept } : {}), ...x };
}

export function ord(r: Rand, prompt: string, answer: string[], x: Extra): QuestionDraft {
  let tokens = shuffle(r, answer);
  for (let i = 0; i < 6 && tokens.join('|') === answer.join('|'); i++) tokens = shuffle(r, answer);
  if (tokens.join('|') === answer.join('|')) tokens = [...answer].reverse();
  if (tokens.join('|') === answer.join('|')) tokens = [...answer.slice(1), answer[0]];
  return { kind: 'order', prompt, tokens, answer, ...x };
}

export function line(prompt: string, min: number, max: number, step: number, answer: number, x: Extra): QuestionDraft {
  return { kind: 'numberline', prompt, min, max, step, answer, ...x };
}

export function clockQ(prompt: string, hours: number, minutes: number, x: Extra): QuestionDraft {
  return { kind: 'clock', prompt, hours, minutes, ...x };
}

/** Numerieke afleiders: eerst de typische fouten, dan ±1/±10/±100. Nooit negatief of gelijk aan het antwoord. */
export function numDis(r: Rand, answer: number, typical: number[] = [], min = 0): number[] {
  const out: number[] = [];
  const add = (n: number) => {
    if (Number.isInteger(n) && n >= min && n !== answer && !out.includes(n)) out.push(n);
  };
  typical.forEach(add);
  for (const d of shuffle(r, [1, -1, 10, -10, 2, -2, 100, -100, 5, -5, 20, -20, 3, -3])) add(answer + d);
  return out.slice(0, 3);
}

export const N = (n: number) => String(n);

/** Getal met het juiste woord: nw(1, 'munt', 'munten') → "1 munt", nw(3, …) → "3 munten". */
export const nw = (n: number, enkel: string, meer: string) => `${n} ${n === 1 ? enkel : meer}`;

/** Bedrag in cent → "€ 3,50" of "€ 12" (Vlaamse schrijfwijze met komma). */
export function euro(cents: number): string {
  const e = Math.floor(cents / 100);
  const c = cents % 100;
  return c === 0 ? `€ ${e}` : `€ ${e},${String(c).padStart(2, '0')}`;
}

export const HOUR_WORDS = ['twaalf', 'één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf'];

/** Vlaamse kloktaal: "kwart over drie", "5 voor half vier", "half vier". */
export function clockWords(totalMinutes: number): string {
  const h24 = Math.floor(totalMinutes / 60) % 24;
  const m = totalMinutes % 60;
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  const next = (h % 12) + 1;
  const H = HOUR_WORDS[h];
  const NX = HOUR_WORDS[next];
  if (m === 0) return `${H} uur`;
  if (m === 30) return `half ${NX}`;
  if (m === 15) return `kwart over ${H}`;
  if (m === 45) return `kwart voor ${NX}`;
  if (m < 15) return `${m} over ${H}`;
  if (m < 30) return `${30 - m} voor half ${NX}`;
  if (m < 45) return `${m - 30} over half ${NX}`;
  return `${60 - m} voor ${NX}`;
}

export function digital(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60) % 24;
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Niveau → moeilijkheid van het bestaande Question-type (1-3). */
export const difficultyOf = (l: Level): 1 | 2 | 3 => (l <= 1 ? 1 : l <= 3 ? 2 : 3);

export const check = (expr: string, fmt: Check['fmt'] = 'n', unit?: string): Check => (unit ? { fmt, expr, unit } : { fmt, expr });
export const dataCheck = (ref: string): Check => ({ fmt: 'data', ref });

/** Sjabloon-fabriek. */
export function T(id: string, make: (r: Rand, level: Level) => Draft, minLevel?: Level, maxLevel?: Level): Template {
  return { id, make, ...(minLevel ? { minLevel } : {}), ...(maxLevel ? { maxLevel } : {}) };
}

/** Kies een getal dat deelbaar is door `step` binnen [min, max]. */
export function multiple(r: Rand, min: number, max: number, step: number): number {
  return step * int(r, Math.ceil(min / step), Math.floor(max / step));
}

/** Een naam voor een kind in een vraagstuk (gevarieerd, geen stereotypen). */
export const NAMES = ['Lotte', 'Noah', 'Amira', 'Jules', 'Mila', 'Finn', 'Yasmina', 'Lars', 'Elif', 'Wout', 'Nora', 'Milan', 'Ines', 'Seppe', 'Zoë', 'Adam', 'Fien', 'Rayan', 'Lina', 'Bram'];
export const name = (r: Rand) => pick(r, NAMES);
export function twoNames(r: Rand): [string, string] {
  const [a, b] = shuffle(r, NAMES);
  return [a, b];
}

export const signOf = (n: number) => (n < 0 ? '<' : n > 0 ? '>' : '=');

const W_UNITS = ['nul', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf', 'dertien', 'veertien', 'vijftien', 'zestien', 'zeventien', 'achttien', 'negentien'];
const W_TENS = ['', '', 'twintig', 'dertig', 'veertig', 'vijftig', 'zestig', 'zeventig', 'tachtig', 'negentig'];
/** Getal in woorden (0–1000) met correcte trema's: tweeëntwintig, drieënveertig. */
export function woord(n: number): string {
  if (n === 1000) return 'duizend';
  if (n < 20) return W_UNITS[n];
  if (n < 100) {
    const t = Math.floor(n / 10), u = n % 10;
    if (!u) return W_TENS[t];
    const unit = W_UNITS[u];
    return `${unit}${unit.endsWith('e') ? 'ën' : 'en'}${W_TENS[t]}`;
  }
  const h = Math.floor(n / 100), rest = n % 100;
  return `${h === 1 ? '' : W_UNITS[h]}honderd${rest ? woord(rest) : ''}`;
}

/** ASCII-getallenlijn met 10 sprongen, labels aan de uiteinden en een pijl onder streep `idx`. */
export function asciiLine(min: number, max: number, idx: number): string {
  const ticks = '|' + '—|'.repeat(10);
  const lo = String(min), hi = String(max);
  const off = Math.floor(lo.length / 2);
  const labels = lo + ' '.repeat(Math.max(1, off + 20 - Math.floor(hi.length / 2) - lo.length)) + hi;
  return `${labels}\n${' '.repeat(off)}${ticks}\n${' '.repeat(off + idx * 2)}▲`;
}
