import type { Grade, Question } from '../domain/types';
import { int, pick, sample, shuffle, type Rand } from '../domain/rng';
import { mathQuestion } from '../content/mathGrades';
import { dutchQuestion } from '../content/dutchGrades';
import { READ_WORDS } from '../content/dutchData';
import { G1_WORDS } from '../content/dutchGradesData';
import { arabicQuestion } from '../content/arabic';
import { LETTERS } from '../content/arabicData';
import { choice, order } from '../content/helpers';

export interface GameDef {
  id: string;
  title: string;
  emoji: string;
  description: string;
  kind: 'rounds' | 'memory' | 'shop' | 'sort' | 'connect';
  arabic?: boolean;
  rounds?: (r: Rand, g: Grade, i: number, arabicLevel: number) => Question;
}

const ANIMALS = [
  { n: 'olifant', e: '🐘', f: 'Een olifant heeft een slurf.' }, { n: 'giraf', e: '🦒', f: 'Een giraf heeft een heel lange nek.' },
  { n: 'pinguïn', e: '🐧', f: 'Een pinguïn kan zwemmen maar niet vliegen.' }, { n: 'uil', e: '🦉', f: "Een uil jaagt 's nachts." },
  { n: 'schildpad', e: '🐢', f: 'Een schildpad draagt zijn huis op zijn rug.' }, { n: 'kangoeroe', e: '🦘', f: 'Een kangoeroe draagt zijn jong in een buidel.' },
  { n: 'egel', e: '🦔', f: 'Een egel heeft stekels.' }, { n: 'zebra', e: '🦓', f: 'Een zebra heeft zwarte en witte strepen.' },
  { n: 'krokodil', e: '🐊', f: 'Een krokodil is een reptiel.' }, { n: 'vlinder', e: '🦋', f: 'Een vlinder was eerst een rups.' },
  { n: 'octopus', e: '🐙', f: 'Een octopus heeft acht armen.' }, { n: 'koe', e: '🐄', f: 'Een koe geeft melk.' },
  { n: 'eekhoorn', e: '🐿️', f: 'Een eekhoorn verzamelt nootjes.' }, { n: 'dolfijn', e: '🐬', f: 'Een dolfijn is een zoogdier.' }
];

export const GAMES: GameDef[] = [
  { id: 'memory', title: 'Memory', emoji: '🧠', description: 'Zoek de paren: som en antwoord.', kind: 'memory' },
  { id: 'tafels', title: 'Tafels oefenen', emoji: '✖️', description: 'Zonder klok, op je eigen tempo.', kind: 'rounds', rounds: (r, g, i) => mathQuestion('tafels', r, g, `tafels-${i}`, (Math.min(3, 1 + Math.floor(i / 4)) as 1 | 2 | 3)) },
  { id: 'sorteren', title: 'Sorteren', emoji: '🗂️', description: 'Sleep of tik: even of oneven?', kind: 'sort' },
  { id: 'woorden', title: 'Woorden bouwen', emoji: '🔤', description: 'Zet de letters in de juiste volgorde.', kind: 'rounds', rounds: (r, g, i) => {
    // 1ste leerjaar: korte klankzuivere woorden; vanaf het 2de de leeswoordenlijst.
    const w = g === 1 ? pick(r, G1_WORDS) : pick(r, READ_WORDS.filter((x) => x.grade <= g && x.word.length <= 8));
    return order(r, { id: `woord-${i}`, subject: 'nederlands', goal: `g${g}-ned-spelling`, hint: `Zeg het woord langzaam: ${w.word.split('').join('-')}.`, explain: `Het woord is "${w.word}".`, visual: w.emoji }, 'Bouw het woord bij het plaatje.', w.word.split(''));
  } },
  { id: 'letters', title: 'Letterherkenning', emoji: '🅰️', description: 'Welk woord hoort bij het plaatje?', kind: 'rounds', rounds: (r, g, i) => dutchQuestion('technisch', r, g, `letter-${i}`, 1) },
  { id: 'getallenlijn', title: 'Getallenlijn', emoji: '📏', description: 'Zet de pin op de juiste plek.', kind: 'rounds', rounds: (r, g, i) => {
    let q = mathQuestion('getallen', r, g, `gl-${i}`, 2);
    for (let k = 0; k < 20 && q.kind !== 'numberline'; k++) q = mathQuestion('getallen', r, g, `gl-${i}`, 2);
    return q;
  } },
  { id: 'klok', title: 'Klok instellen', emoji: '🕒', description: 'Draai de wijzers met de knoppen.', kind: 'rounds', rounds: (r, g, i) => {
    let q = mathQuestion('klok', r, g, `klok-${i}`, (Math.min(3, 1 + Math.floor(i / 3)) as 1 | 2 | 3));
    for (let k = 0; k < 20 && q.kind !== 'clock'; k++) q = mathQuestion('klok', r, g, `klok-${i}`, 2);
    return q;
  } },
  { id: 'winkel', title: 'Winkeltje', emoji: '🛒', description: 'Betaal met de juiste munten.', kind: 'shop' },
  { id: 'dieren', title: 'Dieren herkennen', emoji: '🦁', description: 'Welk dier is dit?', kind: 'rounds', rounds: (r, _g, i) => {
    const a = pick(r, ANIMALS);
    return choice(r, { id: `dier-${i}`, subject: 'wo', goal: 'wo-dieren', hint: 'Kijk naar de vorm en de kleur.', explain: `Dit is een ${a.n}. ${a.f}`, visual: a.e }, 'Welk dier zie je?', a.n, sample(r, ANIMALS.filter((x) => x.n !== a.n), 3).map((x) => x.n));
  } },
  { id: 'verhalen', title: 'Verhalenquiz', emoji: '📚', description: 'Lees een kort verhaal en antwoord.', kind: 'rounds', rounds: (r, g, i) => dutchQuestion('begrijpend', r, g, `verhaal-${i}`, 1) },
  { id: 'puzzel', title: 'Getallenpuzzel', emoji: '🧩', description: 'Leg de reeks in de juiste volgorde.', kind: 'rounds', rounds: (r, g, i) => {
    const step = pick(r, g === 1 ? [1, 2] : g === 2 ? [2, 5, 10] : g === 3 ? [3, 4, 25, 50] : g === 4 ? [6, 7, 8, 25, 50, 100] : [9, 12, 15, 125, 250, 1000]);
    const start = int(r, 0, 10) * step;
    const seq = Array.from({ length: 5 }, (_, k) => String(start + k * step));
    return order(r, { id: `puzzel-${i}`, subject: 'rekenen', goal: `g${g}-rek-logisch`, hint: `Tel telkens ${step} verder.`, explain: `De reeks gaat per ${step}: ${seq.join(', ')}.` }, `Leg de reeks: tel per ${step}.`, seq);
  } },
  { id: 'luisteren', title: 'Luister en kies', emoji: '👂', description: 'Luister naar het woord en kies het plaatje.', kind: 'rounds', rounds: (r, g, i) => dutchQuestion('luisteren', r, g, `luister-${i}`, 1) },
  { id: 'arabisch-memory', title: 'Arabische memory', emoji: '🃏', description: 'Zoek de letter en zijn naam.', kind: 'memory', arabic: true },
  { id: 'arabisch-verbinden', title: 'Arabische letters verbinden', emoji: '🌙', description: 'Verbind elke letter met zijn naam.', kind: 'connect', arabic: true },
  { id: 'arabisch-lezen', title: 'Arabische klanken', emoji: '✨', description: 'Lees letters met klinkertekens.', kind: 'rounds', arabic: true, rounds: (r, _g, i, lvl) => arabicQuestion(lvl, r, `arg-${i}`) }
];

export const ROUNDS_PER_GAME = 8;

export function memoryPairs(r: Rand, g: Grade, arabicLevel?: number): { id: string; pair: number; label: string; ar?: boolean }[] {
  if (arabicLevel !== undefined) {
    // Arabische memory: letter en letternaam. Letters uit het eigen niveau (minstens de eerste 6).
    const upto = Math.min(LETTERS.length, Math.max(6, (Math.min(arabicLevel, 2) + 1) * 10));
    const letters = sample(r, LETTERS.slice(0, upto), 6);
    return shuffle(r, letters.flatMap((l, i) => [{ id: `${i}a`, pair: i, label: l.ch, ar: true }, { id: `${i}b`, pair: i, label: l.name }]));
  }
  if (g === 1) {
    // 1ste leerjaar: nog geen tafels, wel sommen tot 20 (antwoord berekend, elke uitkomst één keer).
    const usedSums = new Set<number>();
    const sums: [string, string][] = [];
    while (sums.length < 6) {
      const a = int(r, 1, 10), b = int(r, 1, 10);
      if (usedSums.has(a + b)) continue;
      usedSums.add(a + b);
      sums.push([`${a} + ${b}`, String(a + b)]);
    }
    return shuffle(r, sums.flatMap(([a, b], i) => [{ id: `${i}a`, pair: i, label: a }, { id: `${i}b`, pair: i, label: b }]));
  }
  const tables = g === 2 ? [2, 5, 10] : [3, 4, 6, 7, 8, 9];
  const used = new Set<number>();
  const pairs: [string, string][] = [];
  while (pairs.length < 6) {
    const t = pick(r, tables);
    const n = int(r, 2, 10);
    if (used.has(t * n)) continue;
    used.add(t * n);
    pairs.push([`${n} × ${t}`, String(t * n)]);
  }
  return shuffle(r, pairs.flatMap(([a, b], i) => [{ id: `${i}a`, pair: i, label: a }, { id: `${i}b`, pair: i, label: b }]));
}
