// Offline huiswerkcoach: stap-voor-stap begeleiding zonder AI. Vraagt het kind
// eerst zelf te denken en verklapt het antwoord nooit meteen.
import type { Grade } from '../domain/types';
import { findSums, solveSum, type Sum } from '../homework/analyze';
import { int, rng, hashString } from '../domain/rng';

export type Visual =
  | { kind: 'mab'; numbers: number[] } // tientallen-staafjes en eenheden-blokjes
  | { kind: 'splits'; whole: number; parts: [number, number | null] } // splitsbeen; null = kind vult in
  | { kind: 'getallenlijn'; from: number; to: number; jumps: number[] }
  | { kind: 'groepjes'; groups: number; size: number }
  /** Losse voorwerpen om te verdelen; grouped = in groepjes van `size` omcirkeld. */
  | { kind: 'verdelen'; total: number; size: number; grouped: boolean }
  /** Breukstrook: `parts` gelijke stukken, waarvan `colored` gekleurd. Met `whole` en `dots` staan de voorwerpen erin. */
  | { kind: 'breuk'; parts: number; colored: number; whole?: number; dots?: boolean };

export interface CoachStep {
  /** Wat Lumi zegt: korte zinnen, één stap. */
  say: string;
  visual?: Visual;
  /** Vraag aan het kind. Het antwoord wordt lokaal nagekeken. */
  ask?: { answer: number; hint: string };
  /** Tips van klein naar groot. Geen enkele tip zegt het antwoord van deze stap. */
  hints?: string[];
  /** Extra tekening die pas bij de laatste tip verschijnt. */
  hintVisual?: Visual;
}

export interface MathPlan {
  sum: Sum;
  strategy: string;
  intro: string;
  steps: CoachStep[];
  answer: number;
  /** Uitgewerkte uitleg, pas na echte pogingen te tonen. */
  workedOut: string;
  /** Dezelfde uitwerking in korte zinnen, om één voor één te tonen ("Volgende stap"). */
  explainSteps: string[];
  /** Voor "1/4 van 12": de breuk. */
  fraction?: { n: number; d: number; whole: number };
  /** Voor "Kleur 3/4 van de strook": een breuk kleuren (zonder getal als geheel). */
  shade?: { n: number; d: number };
}

const tens = (n: number) => n - (n % 10);
const OP_NAME: Record<Sum['op'], string> = { '+': 'plussom', '-': 'minsom', x: 'maalsom', ':': 'deelsom' };
const GOAL: Record<Sum['op'], string> = {
  '+': 'Je zoekt hoeveel het samen is.',
  '-': 'Je zoekt hoeveel er overblijft.',
  x: 'Je zoekt hoeveel er in alle groepjes samen zijn.',
  ':': 'Je verdeelt in gelijke groepjes.'
};

/** Alle tips voor een stap, van klein naar groot. */
export function stepHints(step: CoachStep): string[] {
  const h = [...(step.hints ?? [])];
  if (step.ask && !h.includes(step.ask.hint)) h.push(step.ask.hint);
  return h;
}

/** Maakt een begeleidingsplan voor een som, met Vlaamse rekentaal. */
export function planSum(sum: Sum): MathPlan | null {
  const answer = solveSum(sum);
  if (answer === null || answer < 0) return null;
  const { a, b } = sum;
  const steps: CoachStep[] = [];
  let strategy = '';
  let worked = '';
  let explain: string[] = [];
  if (sum.op === '+') {
    const toTen = (10 - (a % 10)) % 10;
    if (b < 10 && toTen > 0 && b > toTen) {
      strategy = 'brug over het tiental';
      const T = tens(a) + 10, rest = b - toTen;
      steps.push({ say: `We doen het met de brug. Hoeveel heeft ${a} nog nodig om ${T} te worden?`, visual: { kind: 'mab', numbers: [a] }, hints: ['Kijk naar de eenheden. Hoeveel blokjes ontbreken er tot een volle staaf?'], ask: { answer: toTen, hint: `Tel verder van ${a} tot ${T}. Hoeveel stapjes?` }, hintVisual: { kind: 'getallenlijn', from: a, to: T, jumps: [toTen] } });
      steps.push({ say: `Goed! Splits ${b} in ${toTen} en …?`, visual: { kind: 'splits', whole: b, parts: [toTen, null] }, hints: ['Denk aan de splitsingen die je al kent.'], ask: { answer: rest, hint: `${toTen} en hoeveel samen is ${b}?` } });
      steps.push({ say: `Nu is het makkelijk: ${T} + ${rest} = ?`, visual: { kind: 'getallenlijn', from: a, to: answer, jumps: [toTen, rest] }, hints: [`Je bent al bij ${T}. Er moet nog een stukje bij.`], ask: { answer, hint: `Bij ${T} tel je er ${rest} bij.` } });
      worked = `${a} + ${toTen} = ${T}, en ${T} + ${rest} = ${answer}.`;
      explain = [`${a} heeft nog ${toTen} nodig tot ${T}.`, `Splits ${b} in ${toTen} en ${rest}.`, `${a} + ${toTen} = ${T}.`, `${T} + ${rest} = ${answer}.`, `Dus ${a} + ${b} = ${answer}.`];
    } else if (a >= 10 || b >= 10) {
      strategy = 'eerst de tientallen, dan de eenheden';
      const bt = tens(b);
      const bu = b % 10;
      if (bt > 0) steps.push({ say: `Splits ${b} in ${bt} en ${bu}. Tel eerst de tientallen erbij: ${a} + ${bt} = ?`, visual: { kind: 'mab', numbers: [a, b] }, hints: ['Kijk alleen naar de staven: dat zijn de tientallen.'], ask: { answer: a + bt, hint: `Tel per 10: ${a}, ${a + 10}${bt > 10 ? ', …' : ''}` }, hintVisual: { kind: 'getallenlijn', from: a, to: a + bt, jumps: Array(Math.min(bt / 10, 9)).fill(10) } });
      steps.push({ say: `Nu de eenheden: ${a + bt} + ${bu} = ?`, hints: ['Nu alleen de losse blokjes erbij.'], ask: { answer, hint: bu === 0 ? 'Er komen geen eenheden bij.' : `Tel ${bu} verder vanaf ${a + bt}.` }, hintVisual: bu ? { kind: 'getallenlijn', from: a + bt, to: answer, jumps: [bu] } : undefined });
      worked = `${a} + ${bt} = ${a + bt}, en ${a + bt} + ${bu} = ${answer}.`;
      explain = [...(bt ? [`Splits ${b} in ${bt} en ${bu}.`, `Eerst de tientallen: ${a} + ${bt} = ${a + bt}.`] : []), `Dan de eenheden: ${a + bt} + ${bu} = ${answer}.`, `Dus ${a} + ${b} = ${answer}.`];
    } else {
      strategy = 'verder tellen';
      const hi = Math.max(a, b), lo = Math.min(a, b);
      steps.push({ say: `Begin bij het grootste getal: ${hi}. Tel ${lo} verder. Hoeveel is het?`, visual: { kind: 'getallenlijn', from: hi, to: answer, jumps: [lo] }, hints: [`Zeg ${hi} in je hoofd. Steek dan ${lo} vingers op en tel verder.`], ask: { answer, hint: `Gebruik je vingers: ${hi}, en dan ${lo} keer verder.` }, hintVisual: { kind: 'getallenlijn', from: hi, to: answer, jumps: Array(lo).fill(1) } });
      worked = `${hi} en ${lo} verder is ${answer}.`;
      explain = [`Begin bij ${hi}.`, `Tel ${lo} verder.`, `Je komt bij ${answer}.`, `Dus ${a} + ${b} = ${answer}.`];
    }
  } else if (sum.op === '-') {
    const back = a % 10;
    if (b < 10 && back > 0 && b > back) {
      strategy = 'brug terug over het tiental';
      const T = tens(a), rest = b - back;
      steps.push({ say: `Ga eerst terug tot het tiental. Hoeveel moet je van ${a} afdoen om ${T} te krijgen?`, visual: { kind: 'mab', numbers: [a] }, hints: ['Kijk naar de losse blokjes van ' + a + '.'], ask: { answer: back, hint: `Kijk naar de eenheden van ${a}.` } });
      steps.push({ say: `Splits ${b} in ${back} en …?`, visual: { kind: 'splits', whole: b, parts: [back, null] }, hints: ['Denk aan de splitsingen die je al kent.'], ask: { answer: rest, hint: `${back} en hoeveel samen is ${b}?` } });
      steps.push({ say: `Nu nog: ${T} - ${rest} = ?`, visual: { kind: 'getallenlijn', from: answer, to: a, jumps: [rest, back] }, hints: [`Je bent al bij ${T}. Er moet nog een stukje af.`], ask: { answer, hint: `Tel ${rest} terug vanaf ${T}.` } });
      worked = `${a} - ${back} = ${T}, en ${T} - ${rest} = ${answer}.`;
      explain = [`Ga eerst terug tot ${T}: dat is ${back} eraf.`, `Splits ${b} in ${back} en ${rest}.`, `${a} - ${back} = ${T}.`, `${T} - ${rest} = ${answer}.`, `Dus ${a} - ${b} = ${answer}.`];
    } else if (b >= 10) {
      strategy = 'eerst de tientallen, dan de eenheden';
      const bt = tens(b);
      const bu = b % 10;
      steps.push({ say: `Splits ${b} in ${bt} en ${bu}. Eerst de tientallen eraf: ${a} - ${bt} = ?`, visual: { kind: 'mab', numbers: [a] }, hints: ['Neem alleen staven weg: dat zijn de tientallen.'], ask: { answer: a - bt, hint: `Tel per 10 terug vanaf ${a}.` } });
      steps.push({ say: `Nu de eenheden eraf: ${a - bt} - ${bu} = ?`, hints: ['Nu alleen losse blokjes wegnemen.'], ask: { answer, hint: bu === 0 ? 'Er gaan geen eenheden af.' : `Tel ${bu} terug vanaf ${a - bt}.` } });
      worked = `${a} - ${bt} = ${a - bt}, en ${a - bt} - ${bu} = ${answer}.`;
      explain = [`Splits ${b} in ${bt} en ${bu}.`, `Eerst de tientallen eraf: ${a} - ${bt} = ${a - bt}.`, `Dan de eenheden eraf: ${a - bt} - ${bu} = ${answer}.`, `Dus ${a} - ${b} = ${answer}.`];
    } else {
      strategy = 'terugtellen of aanvullen';
      steps.push({ say: `Begin bij ${a} en tel ${b} terug. Of: hoeveel moet je bij ${b} doen om ${a} te krijgen?`, visual: { kind: 'getallenlijn', from: answer, to: a, jumps: [b] }, hints: [`Zeg ${a} in je hoofd en tel achteruit.`], ask: { answer, hint: `Tel terug: ${a}, ${a - 1}, …` } });
      worked = `${a} - ${b} = ${answer}, want ${answer} + ${b} = ${a}.`;
      explain = [`Begin bij ${a}.`, `Tel ${b} terug.`, `Je komt bij ${answer}.`, `Controle: ${answer} + ${b} = ${a}.`];
    }
  } else if (sum.op === 'x') {
    strategy = 'groepjes en de tafel';
    steps.push({ say: `${a} × ${b} betekent: ${a} groepjes van ${b}. Kijk naar de groepjes.`, visual: { kind: 'groepjes', groups: Math.min(a, 12), size: Math.min(b, 12) } });
    if (a > 5 && a <= 10) {
      steps.push({ say: `Hoeveel is 5 × ${b}?`, hints: [`Ken je 10 × ${b}? 5 × ${b} is de helft daarvan.`], ask: { answer: 5 * b, hint: `De helft van 10 × ${b} = ${10 * b}.` } });
      steps.push({ say: `Er komen nog ${a - 5} groepjes van ${b} bij. Hoeveel is ${a} × ${b}?`, hints: [`Je had al 5 groepjes. Tel er ${a - 5} bij.`], ask: { answer, hint: `${5 * b} + ${(a - 5) * b}` } });
      worked = `5 × ${b} = ${5 * b}, plus ${a - 5} × ${b} = ${(a - 5) * b}, samen ${answer}.`;
      explain = [`${a} groepjes is 5 groepjes en nog ${a - 5}.`, `5 × ${b} = ${5 * b}.`, `${a - 5} × ${b} = ${(a - 5) * b}.`, `${5 * b} + ${(a - 5) * b} = ${answer}.`, `Dus ${a} × ${b} = ${answer}.`];
    } else {
      const shown = Math.max(1, Math.min(a - 1, 3)); // nooit tot aan het antwoord opzeggen
      const table = Array.from({ length: shown }, (_, i) => (i + 1) * b).join(', ');
      steps.push({ say: `Tel de groepjes op: ${Array(Math.min(a, 6)).fill(b).join(' + ')}${a > 6 ? ' + …' : ''}. Hoeveel is het?`, hints: [`Tel per groepje: ${b} erbij, nog eens ${b} erbij …`], ask: { answer, hint: `Zeg de tafel van ${b} op: ${table}, …` } });
      worked = `${a} × ${b} = ${answer}.`;
      explain = [`${a} groepjes van ${b}.`, `Tel telkens ${b} erbij.`, `${Array(Math.min(a, 6)).fill(b).join(' + ')}${a > 6 ? ' + …' : ''} = ${answer}.`, `Dus ${a} × ${b} = ${answer}.`];
    }
  } else {
    strategy = 'verdelen met de tafel';
    const dots = a <= 60;
    steps.push({ say: `${a} : ${b} betekent: hoeveel groepjes van ${b} passen in ${a}?`, visual: dots ? { kind: 'verdelen', total: a, size: b, grouped: false } : undefined });
    steps.push({ say: `Denk aan de tafel van ${b}. Welk getal maal ${b} is ${a}?`, hints: [`Maak groepjes van ${b}. Tel hoeveel groepjes je kan maken.`], ask: { answer, hint: `Zeg de tafel van ${b} op tot je bij ${a} komt. Tel hoeveel keer.` }, hintVisual: dots ? { kind: 'verdelen', total: a, size: b, grouped: true } : undefined });
    worked = `${answer} × ${b} = ${a}, dus ${a} : ${b} = ${answer}.`;
    explain = [`Maak groepjes van ${b}.`, `Zeg de tafel van ${b} op tot ${a}.`, `${answer} × ${b} = ${a}.`, `Dus ${a} : ${b} = ${answer}.`];
  }
  return {
    sum,
    strategy,
    intro: `Dit is een ${OP_NAME[sum.op]}. ${GOAL[sum.op]} Probeer eerst zelf. Ik help met kleine stapjes (${strategy}).`,
    steps,
    answer,
    workedOut: worked,
    explainSteps: explain
  };
}

/** "3/4 van 12": verdeel in gelijke stukken en neem er een paar. */
export function planFraction(n: number, d: number, whole: number): MathPlan | null {
  if (d < 2 || d > 12 || n < 1 || n > d || whole < 1 || whole > 1000 || whole % d !== 0) return null;
  const part = whole / d;
  const answer = n * part;
  const name = `${n}/${d}`;
  const steps: CoachStep[] = [
    { say: `${name} van ${whole}: verdeel ${whole} in ${d} gelijke stukken. Hoeveel zit er in één stuk?`, visual: { kind: 'breuk', parts: d, colored: 0, whole }, hints: [`Dat is een deelsom: ${whole} : ${d}.`], ask: { answer: part, hint: `Welk getal maal ${d} is ${whole}?` }, hintVisual: whole <= 60 ? { kind: 'breuk', parts: d, colored: 0, whole, dots: true } : undefined }
  ];
  if (n > 1) steps.push({ say: `Je neemt ${n} stukken. Hoeveel is ${n} × ${part}?`, visual: { kind: 'breuk', parts: d, colored: n, whole }, hints: [`Eén stuk is ${part}. Tel ${n} stukken samen.`], ask: { answer, hint: `${Array(Math.min(n, 6)).fill(part).join(' + ')}` } });
  return {
    sum: { raw: `${name} van ${whole}`, a: whole, op: ':', b: d },
    strategy: 'verdelen in gelijke stukken',
    intro: `Dit is een breuk van een getal. Je verdeelt ${whole} in ${d} gelijke stukken. Probeer eerst zelf. Ik help met kleine stapjes.`,
    steps,
    answer,
    workedOut: `${whole} : ${d} = ${part}${n > 1 ? `, en ${n} × ${part} = ${answer}` : ''}.`,
    explainSteps: [`Verdeel ${whole} in ${d} gelijke stukken.`, `Eén stuk is ${whole} : ${d} = ${part}.`, ...(n > 1 ? [`Je neemt ${n} stukken: ${n} × ${part} = ${answer}.`] : []), `Dus ${name} van ${whole} = ${answer}.`],
    fraction: { n, d, whole }
  };
}

/** "Kleur 3/4 van de figuur": in gelijke stukken verdelen en er een paar kleuren. */
export function planShade(n: number, d: number): MathPlan | null {
  if (d < 2 || d > 12 || n < 1 || n > d) return null;
  const name = `${n}/${d}`;
  return {
    sum: { raw: `kleur ${name}`, a: n, op: ':', b: d },
    strategy: 'een breuk tekenen',
    intro: `Je moet ${name} kleuren. Het getal onder de streep zegt in hoeveel gelijke stukken je verdeelt. Het getal boven de streep zegt hoeveel stukken je kleurt. Probeer eerst zelf.`,
    steps: [
      { say: `Kijk naar ${name}. In hoeveel gelijke stukken verdeel je het geheel?`, hints: ['Kijk naar het getal ónder de streep.'], ask: { answer: d, hint: `Het onderste getal van ${name}.` } },
      { say: `Goed! Hier is het geheel in ${d} gelijke stukken. Hoeveel stukken kleur je? Tik ze ook aan in de tekening.`, visual: { kind: 'breuk', parts: d, colored: 0 }, hints: ['Kijk nu naar het getal bóven de streep.'], ask: { answer: n, hint: `Het bovenste getal van ${name}.` } }
    ],
    answer: n,
    workedOut: `Verdeel in ${d} gelijke stukken en kleur er ${n}.`,
    explainSteps: [`Het onderste getal is ${d}: verdeel in ${d} gelijke stukken.`, `Het bovenste getal is ${n}: kleur ${n} stukken.`, `Dan heb je ${name} gekleurd.`],
    shade: { n, d }
  };
}

/** Zoekt "kleur 3/4" (zonder getal als geheel) in een opdracht. */
export function findShade(text: string): { n: number; d: number } | null {
  const m = text.match(/\b(?:kleur|teken|duid)\w*\b[^\n\d]{0,30}?\b(\d{1,2})\s*\/\s*(\d{1,2})\b(?!\s*van\s+\d)/i);
  return m ? { n: Number(m[1]), d: Number(m[2]) } : null;
}

const WORD_FRACTIONS: [RegExp, number, number][] = [
  [/(?:^|\s)de helft van (\d{1,4})\b/i, 1, 2],
  [/(?:^|\s)(?:een|één) kwart van (\d{1,4})\b/i, 1, 4],
  [/(?:^|\s)(?:een|één) derde van (\d{1,4})\b/i, 1, 3],
  [/(?:^|\s)(?:een|één) vierde van (\d{1,4})\b/i, 1, 4]
];

/** Zoekt "3/4 van 12" of "de helft van 10" in een opdracht. */
export function findFraction(text: string): { n: number; d: number; whole: number } | null {
  const m = text.match(/\b(\d{1,2})\s*\/\s*(\d{1,2})\s+van\s+(\d{1,4})\b/i);
  if (m) return { n: Number(m[1]), d: Number(m[2]), whole: Number(m[3]) };
  for (const [re, n, d] of WORD_FRACTIONS) {
    const w = text.match(re);
    if (w) return { n, d, whole: Number(w[1]) };
  }
  return null;
}

/** Maakt een gelijkaardige oefening bij een plan (som of breuk). */
export function similarPlan(plan: MathPlan, seed: number): MathPlan | null {
  if (plan.shade) {
    const { n, d } = plan.shade;
    const r = rng(hashString(plan.sum.raw) + seed);
    for (let i = 0; i < 20; i++) {
      const d2 = [2, 3, 4, 5, 6, 8][int(r, 0, 5)];
      const n2 = int(r, 1, d2 - 1);
      if (n2 !== n || d2 !== d) return planShade(n2, d2);
    }
    return null;
  }
  if (plan.fraction) {
    const { n, d, whole } = plan.fraction;
    const r = rng(hashString(plan.sum.raw) + seed);
    for (let i = 0; i < 20; i++) {
      const w = d * int(r, 2, 10);
      if (w !== whole) return planFraction(n, d, w);
    }
    return null;
  }
  return planSum(similarSum(plan.sum, seed));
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
  const f = findFraction(text);
  const fp = f && planFraction(f.n, f.d, f.whole);
  if (fp) return { say: fp.intro, plan: fp };
  const sh = findShade(text);
  const sp = sh && planShade(sh.n, sh.d);
  if (sp) return { say: sp.intro, plan: sp };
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
