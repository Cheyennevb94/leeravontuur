// Offline huiswerkcoach: stap-voor-stap begeleiding zonder AI. Vraagt het kind
// eerst zelf te denken en verklapt het antwoord nooit meteen.
import type { Grade } from '../domain/types';
import { findSums, solveSum, type Sum } from '../homework/analyze';
import { int, rng, hashString } from '../domain/rng';

export type Visual =
  | { kind: 'mab'; numbers: number[] } // tientallen-staafjes en eenheden-blokjes
  | { kind: 'splits'; whole: number; parts: [number, number | null] } // splitsbeen; null = kind vult in
  | { kind: 'getallenlijn'; from: number; to: number; jumps: number[] }
  | { kind: 'groepjes'; groups: number; size: number };

export interface CoachStep {
  say: string;
  visual?: Visual;
  /** Vraag aan het kind. Het antwoord wordt lokaal nagekeken. */
  ask?: { answer: number; hint: string };
}

export interface MathPlan {
  sum: Sum;
  strategy: string;
  intro: string;
  steps: CoachStep[];
  answer: number;
  /** Uitgewerkte uitleg, pas na echte pogingen te tonen. */
  workedOut: string;
}

const tens = (n: number) => n - (n % 10);

/** Maakt een begeleidingsplan voor een som, met Vlaamse rekentaal. */
export function planSum(sum: Sum): MathPlan | null {
  const answer = solveSum(sum);
  if (answer === null || answer < 0) return null;
  const { a, b } = sum;
  const steps: CoachStep[] = [];
  let strategy = '';
  let worked = '';
  if (sum.op === '+') {
    const toTen = (10 - (a % 10)) % 10;
    if (b < 10 && toTen > 0 && b > toTen) {
      strategy = 'brug over het tiental';
      steps.push({ say: `We doen het met de brug. Hoeveel heeft ${a} nog nodig om ${tens(a) + 10} te worden?`, visual: { kind: 'mab', numbers: [a] }, ask: { answer: toTen, hint: `Tel verder van ${a} tot ${tens(a) + 10}. Hoeveel stapjes?` } });
      steps.push({ say: `Goed! Splits ${b} in ${toTen} en …?`, visual: { kind: 'splits', whole: b, parts: [toTen, null] }, ask: { answer: b - toTen, hint: `${toTen} en hoeveel samen is ${b}?` } });
      steps.push({ say: `Nu is het makkelijk: ${tens(a) + 10} + ${b - toTen} = ?`, visual: { kind: 'getallenlijn', from: a, to: answer, jumps: [toTen, b - toTen] }, ask: { answer, hint: `Bij ${tens(a) + 10} tel je er ${b - toTen} bij.` } });
      worked = `${a} + ${toTen} = ${tens(a) + 10}, en ${tens(a) + 10} + ${b - toTen} = ${answer}.`;
    } else if (a >= 10 || b >= 10) {
      strategy = 'eerst de tientallen, dan de eenheden';
      const bt = tens(b);
      const bu = b % 10;
      if (bt > 0) steps.push({ say: `Splits ${b} in ${bt} en ${bu}. Tel eerst de tientallen erbij: ${a} + ${bt} = ?`, visual: { kind: 'mab', numbers: [a, b] }, ask: { answer: a + bt, hint: `Tel per 10: ${a}, ${a + 10}${bt > 10 ? ', …' : ''}` } });
      steps.push({ say: `Nu de eenheden: ${a + bt} + ${bu} = ?`, ask: { answer, hint: bu === 0 ? 'Er komen geen eenheden bij.' : `Tel ${bu} verder vanaf ${a + bt}.` } });
      worked = `${a} + ${bt} = ${a + bt}, en ${a + bt} + ${bu} = ${answer}.`;
    } else {
      strategy = 'verder tellen';
      steps.push({ say: `Begin bij het grootste getal, ${Math.max(a, b)}, en tel ${Math.min(a, b)} verder. Hoeveel is het?`, visual: { kind: 'getallenlijn', from: Math.max(a, b), to: answer, jumps: [Math.min(a, b)] }, ask: { answer, hint: `Gebruik je vingers: ${Math.max(a, b)}, en dan ${Math.min(a, b)} keer verder.` } });
      worked = `${Math.max(a, b)} en ${Math.min(a, b)} verder is ${answer}.`;
    }
  } else if (sum.op === '-') {
    const back = a % 10;
    if (b < 10 && back > 0 && b > back) {
      strategy = 'brug terug over het tiental';
      steps.push({ say: `Ga eerst terug tot het tiental. Hoeveel moet je van ${a} afdoen om ${tens(a)} te krijgen?`, visual: { kind: 'mab', numbers: [a] }, ask: { answer: back, hint: `Kijk naar de eenheden van ${a}.` } });
      steps.push({ say: `Splits ${b} in ${back} en …?`, visual: { kind: 'splits', whole: b, parts: [back, null] }, ask: { answer: b - back, hint: `${back} en hoeveel samen is ${b}?` } });
      steps.push({ say: `Nu nog: ${tens(a)} - ${b - back} = ?`, visual: { kind: 'getallenlijn', from: answer, to: a, jumps: [b - back, back] }, ask: { answer, hint: `Tel ${b - back} terug vanaf ${tens(a)}.` } });
      worked = `${a} - ${back} = ${tens(a)}, en ${tens(a)} - ${b - back} = ${answer}.`;
    } else if (b >= 10) {
      strategy = 'eerst de tientallen, dan de eenheden';
      const bt = tens(b);
      const bu = b % 10;
      steps.push({ say: `Splits ${b} in ${bt} en ${bu}. Eerst de tientallen eraf: ${a} - ${bt} = ?`, visual: { kind: 'mab', numbers: [a] }, ask: { answer: a - bt, hint: `Tel per 10 terug vanaf ${a}.` } });
      steps.push({ say: `Nu de eenheden eraf: ${a - bt} - ${bu} = ?`, ask: { answer, hint: bu === 0 ? 'Er gaan geen eenheden af.' : `Tel ${bu} terug vanaf ${a - bt}.` } });
      worked = `${a} - ${bt} = ${a - bt}, en ${a - bt} - ${bu} = ${answer}.`;
    } else {
      strategy = 'terugtellen of aanvullen';
      steps.push({ say: `Begin bij ${a} en tel ${b} terug. Of: hoeveel moet je bij ${b} doen om ${a} te krijgen?`, visual: { kind: 'getallenlijn', from: answer, to: a, jumps: [b] }, ask: { answer, hint: `Tel terug: ${a}, ${a - 1}, …` } });
      worked = `${a} - ${b} = ${answer}, want ${answer} + ${b} = ${a}.`;
    }
  } else if (sum.op === 'x') {
    strategy = 'groepjes en de tafel';
    steps.push({ say: `${a} × ${b} betekent ${a} groepjes van ${b}. Kijk naar de groepjes.`, visual: { kind: 'groepjes', groups: Math.min(a, 12), size: Math.min(b, 12) } });
    if (a > 5 && a <= 10) {
      steps.push({ say: `Hoeveel is 5 × ${b}?`, ask: { answer: 5 * b, hint: `Dat is de helft van 10 × ${b} = ${10 * b}.` } });
      steps.push({ say: `Dan komen er nog ${a - 5} groepjes van ${b} bij. Hoeveel is ${a} × ${b}?`, ask: { answer, hint: `${5 * b} + ${(a - 5) * b}` } });
      worked = `5 × ${b} = ${5 * b}, plus ${a - 5} × ${b} = ${(a - 5) * b}, samen ${answer}.`;
    } else {
      steps.push({ say: `Tel de groepjes op: ${Array(Math.min(a, 6)).fill(b).join(' + ')}${a > 6 ? ' + …' : ''}. Hoeveel is het?`, ask: { answer, hint: `Zeg de tafel van ${b} op: ${b}, ${2 * b}, ${3 * b}, …` } });
      worked = `${a} × ${b} = ${answer}.`;
    }
  } else {
    strategy = 'verdelen met de tafel';
    steps.push({ say: `${a} : ${b} betekent: hoeveel groepjes van ${b} passen in ${a}?`, visual: { kind: 'groepjes', groups: Math.min(answer, 12), size: Math.min(b, 12) } });
    steps.push({ say: `Denk aan de tafel van ${b}. Welk getal maal ${b} is ${a}?`, ask: { answer, hint: `Zeg de tafel van ${b} op tot je bij ${a} komt en tel hoeveel keer.` } });
    worked = `${answer} × ${b} = ${a}, dus ${a} : ${b} = ${answer}.`;
  }
  return {
    sum,
    strategy,
    intro: `Dit is een ${sum.op === '+' ? 'plussom' : sum.op === '-' ? 'minsom' : sum.op === 'x' ? 'maalsom' : 'deelsom'}. Probeer eerst zelf. Ik help met kleine stapjes (${strategy}).`,
    steps,
    answer,
    workedOut: worked
  };
}

/** Maakt een vergelijkbare som (zelfde bewerking, zelfde soort moeilijkheid). */
export function similarSum(sum: Sum, seed: number): Sum {
  const r = rng(hashString(sum.raw) + seed);
  for (let i = 0; i < 50; i++) {
    let a = sum.a, b = sum.b;
    if (sum.op === '+' || sum.op === '-') {
      const bridge = sum.op === '+' ? (sum.a % 10) + (sum.b % 10) > 10 : sum.a % 10 < sum.b % 10;
      const scale = Math.max(sum.a, sum.b) < 20 ? 20 : Math.max(sum.a, sum.b) < 100 ? 100 : 1000;
      a = int(r, 2, scale - 1);
      b = int(r, 1, sum.b < 10 ? 9 : scale / 2);
      if (sum.op === '-' && b >= a) continue;
      if (sum.op === '+' && a + b > scale) continue;
      const nb = sum.op === '+' ? (a % 10) + (b % 10) > 10 : a % 10 < b % 10;
      if (nb !== bridge) continue;
    } else if (sum.op === 'x') {
      a = int(r, 2, 10);
      b = sum.b <= 10 ? sum.b : int(r, 2, 10);
    } else {
      const q = int(r, 2, 10);
      b = sum.b <= 10 ? sum.b : int(r, 2, 10);
      a = q * b;
    }
    if (a === sum.a && b === sum.b) continue;
    const sign = sum.op === 'x' ? '×' : sum.op;
    return { raw: `${a} ${sign} ${b} =`, a, op: sum.op, b };
  }
  return sum;
}

/** Uitleg van opdrachtwoorden in kindertaal (Vlaamse schoolbladen). */
export const INSTRUCTION_WORDS: Record<string, string> = {
  omcirkel: 'Omcirkelen: trek een cirkel rond het juiste antwoord.',
  onderstreep: 'Onderstrepen: trek een lijn onder het woord.',
  verbind: 'Verbinden: trek een lijn van het ene naar het andere dat erbij hoort.',
  kleur: 'Kleuren: kleur wat gevraagd wordt.',
  vul: 'Aanvullen: schrijf op de lege plaats wat ontbreekt.',
  schrijf: 'Schrijven: schrijf het antwoord netjes op de lijn.',
  kruis: 'Aankruisen: zet een kruisje in het juiste vakje.',
  splits: 'Splitsen: verdeel een getal in twee stukken, bijvoorbeeld 8 in 5 en 3.',
  schat: 'Schatten: zeg ongeveer hoeveel, zonder precies te rekenen.',
  meet: 'Meten: gebruik je lat en lees af hoe lang iets is.',
  orden: 'Ordenen: zet de dingen in de juiste volgorde.',
  rangschik: 'Rangschikken: zet ze van klein naar groot, of zoals gevraagd.',
  zoek: 'Zoeken: kijk goed en vind wat gevraagd wordt.',
  lees: 'Lezen: lees de tekst rustig. Ik kan hem ook voorlezen.',
  teken: 'Tekenen: maak een tekening van wat gevraagd wordt.',
  bereken: 'Berekenen: reken het antwoord uit.',
  plak: 'Plakken: knip uit en kleef op de juiste plaats.',
  knip: 'Knippen: knip langs de lijn.',
  vergelijk: 'Vergelijken: kijk wat hetzelfde en wat anders is. Bij getallen: <, > of =.',
  tel: 'Tellen: tel hoeveel het er zijn.'
};

export function explainInstructions(text: string): string[] {
  const t = text.toLowerCase();
  const out: string[] = [];
  for (const [k, v] of Object.entries(INSTRUCTION_WORDS)) if (new RegExp(`\\b${k}`).test(t)) out.push(v);
  return out.slice(0, 3);
}

/** Stelt een eerste coachbericht op voor een oefening, offline. */
export function localIntro(text: string, _grade: Grade): { say: string; plan: MathPlan | null } {
  const sums = findSums(text);
  if (sums.length) {
    const plan = planSum(sums[0]);
    if (plan) return { say: plan.intro, plan };
  }
  const instr = explainInstructions(text);
  return {
    say: instr.length
      ? `Laten we eerst kijken wat je moet doen. ${instr.join(' ')} Lees de opdracht nog eens. Wat ga je eerst doen?`
      : 'Lees de opdracht samen met mij. Tik op de luidspreker als ik hem moet voorlezen. Wat moet je doen?',
    plan: null
  };
}

/** Positieve feedback, gericht op inzet. Wisselt af. */
const PRAISE = ['Goed gedacht!', 'Knap gedaan!', 'Ja, dat klopt!', 'Super, je hebt doorgezet!', 'Mooi zo, stap voor stap!'];
const TRY = ['Bijna! Kijk nog eens rustig.', 'Nog niet. Probeer het nog een keer, je kan het.', 'Dat is niet juist. Zullen we een tip gebruiken?'];
export const praise = (n: number) => PRAISE[n % PRAISE.length];
export const tryAgain = (n: number) => TRY[Math.min(n, TRY.length - 1)];
