// Leercoach Lumi: regelgebaseerd, zonder AI-API. Geeft stappen, kleinere
// keuzes en nieuwe vergelijkbare oefeningen. Nooit diagnoses.
import type { Grade, Question } from '../domain/types';
import { hashString, rng, sample } from '../domain/rng';
import { MATH_TOPIC_NAMES, type MathTopic } from './math';
import { DUTCH_TOPIC_NAMES, type DutchTopic } from './dutch';
import { mathQuestion } from './mathGrades';
import { dutchQuestion } from './dutchGrades';
import { woPool } from './woGrades';
import { arabicQuestion } from './arabic';
import { ARABIC_LEVELS } from './arabicData';
import { WO_FACTS, type WoTopic } from './woData';
import { choice } from './helpers';

/** Verdeelt een oefening in kleinere stappen (zonder het antwoord meteen te verklappen). */
export function smallSteps(q: Question): string[] {
  const m = /^(?:Cijfer: )?(\d+) ([+\-×:]) (\d+)(?: = \?)?$/.exec(q.prompt);
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[3]);
    if (m[2] === '+') {
      const toTen = (10 - (a % 10)) % 10;
      if (toTen > 0 && b > toTen && b < 10) return [`Vul ${a} eerst aan tot ${a + toTen}: ${a} + ${toTen} = ${a + toTen}.`, `Van de ${b} blijft nog ${b - toTen} over.`, `Nu nog: ${a + toTen} + ${b - toTen} = ?`];
      if (b >= 10) return [`Splits ${b} in ${b - (b % 10)} en ${b % 10}.`, `${a} + ${b - (b % 10)} = ${a + b - (b % 10)}.`, `Nu nog: ${a + b - (b % 10)} + ${b % 10} = ?`];
      return [`Begin bij ${a}.`, `Tel ${b} stapjes verder.`];
    }
    if (m[2] === '-') {
      const back = a % 10;
      if (back > 0 && b > back && b < 10) return [`Ga eerst terug naar het tiental: ${a} - ${back} = ${a - back}.`, `Van de ${b} moet er nog ${b - back} af.`, `Nu nog: ${a - back} - ${b - back} = ?`];
      if (b >= 10) return [`Splits ${b} in ${b - (b % 10)} en ${b % 10}.`, `${a} - ${b - (b % 10)} = ${a - b + (b % 10)}.`, `Nu nog: ${a - b + (b % 10)} - ${b % 10} = ?`];
      return [`Begin bij ${a}.`, `Tel ${b} stapjes terug.`];
    }
    if (m[2] === '×') {
      if (a <= 5) return [`${a} × ${b} betekent ${a} keer ${b}.`, Array(a).fill(b).join(' + ') + ' = ?'];
      return [`Ken je 5 × ${b} = ${5 * b}?`, `Dan nog ${a - 5} × ${b} erbij.`, `${5 * b} + ${(a - 5) * b} = ?`];
    }
    return [`Welk getal keer ${b} is ${a}?`, `Zeg de tafel van ${b} op tot je bij ${a} komt.`];
  }
  switch (q.kind) {
    case 'clock':
      return [`Zet eerst de grote wijzer. ${q.minutes === 0 ? 'Bij "uur" staat hij op 12.' : `Hij staat op ${q.minutes / 5}.`}`, 'Zet daarna de kleine wijzer bij het juiste uur.'];
    case 'numberline':
      return [`De lijn begint bij ${q.min}.`, `Elke streep is ${q.step} verder.`, `Tel per ${q.step} tot ${q.answer}.`];
    case 'order':
      return [`Het eerste is: ${q.answer[0]}.`, 'Zoek nu wat erna komt.'];
    case 'input':
      return [q.hint, 'Schrijf je antwoord en controleer het rustig.'];
    default:
      return [q.hint];
  }
}

/** Kleinere keuze: houdt het juiste antwoord en één ander over. */
export function fewerOptions(q: Question, seed = 1): string[] | null {
  if (q.kind !== 'choice' && q.kind !== 'listen') return null;
  if (q.options.length <= 2) return null;
  const r = rng(hashString(q.id) + seed);
  const keep = sample(r, q.options.filter((o) => o !== q.answer), 1);
  return q.options.filter((o) => o === q.answer || keep.includes(o));
}

/** Nieuwe, vergelijkbare oefening uit hetzelfde onderwerp (niet meegeteld in de statistieken). */
export function similarQuestion(q: Question, seed: number, grade: Grade, arabicLevel = 0): Question | null {
  const r = rng(hashString(q.id) ^ (seed * 2654435761));
  const id = `${q.id}-oefen-${seed}`;
  const m = /^g([1-6])-(rek|ned|wo)-(.+)$/.exec(q.goal);
  if (m) {
    const g = Number(m[1]) as Grade;
    if (m[2] === 'rek' && m[3] in MATH_TOPIC_NAMES) return mathQuestion(m[3] as MathTopic, r, g, id, q.difficulty);
    if (m[2] === 'ned' && m[3] in DUTCH_TOPIC_NAMES) return dutchQuestion(m[3] as DutchTopic, r, g, id, q.difficulty);
    if (m[2] === 'wo' && m[3] in WO_FACTS) {
      const all = g === 2 || g === 3 ? WO_FACTS[m[3] as WoTopic].filter((f) => f.g <= g) : woPool(g, m[3] as WoTopic);
      const pool = all.filter((f) => !q.prompt.includes(f.q));
      const f = pool[Math.floor(r() * pool.length)];
      if (f) return choice(r, { id, subject: 'wo', goal: q.goal, hint: 'Denk aan wat je al weet.', explain: f.x, visual: f.e }, f.q, f.a, f.w);
    }
  }
  if (q.goal.startsWith('ar-')) {
    const focus = q.goal.slice(3);
    const lv = ARABIC_LEVELS.find((l) => l.focus === focus || (focus === 'koranprep' && l.focus === 'quranprep') || (focus === 'waarden' && l.focus === 'sentences'));
    return arabicQuestion(lv?.level ?? arabicLevel, r, id);
  }
  void grade;
  return null;
}

export const ENCOURAGEMENTS = [
  'Fouten maken hoort bij leren. Zo groeit je brein!',
  'Je doet je best, dat zie ik. Probeer het nog eens.',
  'Neem rustig je tijd. Er is geen haast.',
  'Even nadenken mag altijd.',
  'Kijk, je bent al zo ver gekomen!'
];

export const PRAISE = ['Goed gedaan!', 'Super!', 'Knap gewerkt!', 'Dat klopt!', 'Prima!', 'Top!', 'Mooi zo!'];
