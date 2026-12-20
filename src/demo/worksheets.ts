// Demo zonder account: vier zelfgemaakte voorbeeldbladen (public/demo/*.svg) met een
// vooraf klaargezet, eerlijk demo-resultaat. Geen camera, geen OCR, geen AI, geen netwerk.
// Sommen worden nagerekend met dezelfde lokale functies als in de echte app
// (findSums/solveSum); de andere oplossingen staan in een vaste sleutel hieronder.
// De unit test (worksheets.test.ts) controleert dat blad, tekst en sleutel kloppen.
import { findSums, guessSubject, solveSum } from '../homework/analyze';

export type DemoVerdict = 'juist' | 'nog-niet' | 'open';
export interface DemoItem {
  id: string;
  /** Zoals op het blad. */
  label: string;
  /** Wat het (fictieve) kind invulde; leeg = nog niet ingevuld. */
  given: string;
  expected: string;
  /** Ook juist (bv. "half acht" en "7.30"). */
  accept?: string[];
  hint: string;
  steps: string[];
}
export interface DemoSheet {
  id: 'rekenen' | 'spelling' | 'klok' | 'gemengd';
  title: string;
  sub: string;
  image: string;
  alt: string;
  /** De tekst die de app op het toestel zou herkennen (voor de demo vooraf uitgeschreven). */
  text: string;
  items: DemoItem[];
}

const norm = (s: string) => s.normalize('NFC').toLowerCase().replace(/[−–]/g, '-').replace(/\s+/g, ' ').trim();
export function verdict(item: Pick<DemoItem, 'given' | 'expected' | 'accept'>, answer = item.given): DemoVerdict {
  if (!answer.trim()) return 'open';
  return [item.expected, ...(item.accept ?? [])].some((e) => norm(e) === norm(answer)) ? 'juist' : 'nog-niet';
}

const OPS: Record<string, string> = { '+': '+', '-': '−', x: '×', ':': ':' };

/** Stappen zoals de lokale rekencoach ze uitlegt: splitsen via het tiental. */
export function sumSteps(a: number, op: '+' | '-' | 'x' | ':', b: number): string[] {
  const res = solveSum({ a, op, b });
  if (op === 'x') return [`${a} × ${b} betekent ${a} groepjes van ${b}.`, `Tel telkens ${b} verder: ${Array.from({ length: a }, (_, k) => (k + 1) * b).join(', ')}.`];
  if (op === ':') return [`Hoeveel keer past ${b} in ${a}?`, `${res} × ${b} = ${a}, dus ${a} : ${b} = ${res}.`];
  const sign = op === '+' ? '+' : '−';
  const apply = (x: number, y: number) => (op === '+' ? x + y : x - y);
  // eerst de tientallen, dan de eenheden; bij een getal onder 10: eerst tot het tiental
  const first = b >= 10 ? Math.floor(b / 10) * 10 : op === '+' ? 10 - (a % 10) : a % 10;
  if (first <= 0 || first >= b) return [`${a} ${sign} ${b} = ${res}.`];
  const mid = apply(a, first);
  return [`Splits ${b} in ${first} en ${b - first}.`, `${a} ${sign} ${first} = ${mid}.`, `${mid} ${sign} ${b - first} = ${res}.`];
}

function mathItems(text: string, prefix: string): DemoItem[] {
  return findSums(text).map((s, i) => ({
    id: `${prefix}${i + 1}`,
    label: `${s.a} ${OPS[s.op]} ${s.b} =`,
    given: s.given === undefined ? '' : String(s.given),
    expected: String(solveSum(s)),
    hint: s.op === '+' || s.op === '-' ? 'Splits het tweede getal: eerst tot een tiental, dan de rest.' : s.op === 'x' ? 'Denk aan groepjes.' : 'Denk aan de maaltafel.',
    steps: sumSteps(s.a, s.op, s.b)
  }));
}

const REKEN_TEXT = 'Rekenen: optellen en aftrekken tot 100\nReken uit.\n23 + 14 = 37\n45 + 8 = 53\n62 − 7 = 55\n38 + 25 = 53\n90 − 36 = 54\n17 + 17 =';

const SPELL_KEY: [string, string, string, string][] = [
  // [blad, invulling kind, juist, uitleg]
  ['tr..n', 'ei', 'ei', 'Trein schrijf je met de korte ei.'],
  ['d..k', 'ei', 'ij', 'Dijk schrijf je met de lange ij. Dat woord moet je onthouden.'],
  ['g..t', 'ei', 'ei', 'Geit schrijf je met de korte ei.'],
  ['p..l', 'ij', 'ij', 'Pijl schrijf je met de lange ij.'],
  ['kl..n', 'ij', 'ei', 'Klein schrijf je met de korte ei. Denk aan: kleiner, kleinste.'],
  ['r..st', '', 'ij', 'Rijst schrijf je met de lange ij.']
];
const SPELL_TEXT = 'Taal: ei of ij?\nVul ei of ij in.\n' + SPELL_KEY.map(([w, g]) => `${w} ${g}`.trim()).join('\n');

const CLOCK_KEY: { label: string; given: string; expected: string; accept?: string[]; hint: string; steps: string[] }[] = [
  { label: 'Klok 1 (3.00)', given: '3 uur', expected: '3 uur', accept: ['drie uur', '3.00'], hint: 'De grote wijzer staat op 12.', steps: ['Grote wijzer op 12: een heel uur.', 'Kleine wijzer op 3: 3 uur.'] },
  { label: 'Klok 2 (7.30)', given: 'half acht', expected: 'half acht', accept: ['7.30', '7 uur 30'], hint: 'De grote wijzer staat op 6: het is half.', steps: ['Grote wijzer op 6: half.', 'De kleine wijzer staat tussen 7 en 8.', 'Half naar 8: half acht.'] },
  { label: 'Klok 3 (2.15)', given: 'kwart over 2', expected: 'kwart over 2', accept: ['kwart over twee', '2.15'], hint: 'De grote wijzer staat op 3.', steps: ['Grote wijzer op 3: kwart over.', 'De kleine wijzer is net voorbij 2.', 'Kwart over 2.'] },
  { label: 'Klok 4 (5.45)', given: 'kwart over 6', expected: 'kwart voor 6', accept: ['kwart voor zes', '5.45'], hint: 'De grote wijzer staat op 9: dan is het kwart vóór het volgende uur.', steps: ['Grote wijzer op 9: kwart voor.', 'De kleine wijzer staat bijna op 6.', 'Kwart voor 6.'] },
  { label: 'Driehoek: hoeken', given: '3', expected: '3', hint: 'Tel de punten.', steps: ['Een driehoek heeft 3 punten, dus 3 hoeken.'] },
  { label: 'Vierkant: hoeken', given: '4', expected: '4', hint: 'Tel de punten.', steps: ['Een vierkant heeft 4 hoeken en 4 even lange zijden.'] },
  { label: 'Vijfhoek: hoeken', given: '6', expected: '5', hint: 'Zet bij elke hoek een stipje en tel.', steps: ['Tel de hoeken één voor één met je vinger.', 'Een vijfhoek heeft 5 hoeken.'] }
];
const CLOCK_TEXT = 'Klok en vormen\nHoe laat is het?\n' + CLOCK_KEY.slice(0, 4).map((c) => c.given).join('\n') + '\nHoeveel hoeken?\ndriehoek 3\nvierkant 4\nvijfhoek 6';

const MIXED_MATH = '6 x 4 = 24\n35 : 5 = 7';
const MIXED_TEXT = 'Herhaling\n1. ' + MIXED_MATH.split('\n').join('\n') + '\n2. Mila heeft 12 knikkers. Ze krijgt er 9 bij. Hoeveel knikkers heeft ze nu? 21\n3. Meervoud: boek → boeke\n4. Hoeveel dagen heeft een week? 7';

export const DEMO_SHEETS: DemoSheet[] = [
  {
    id: 'rekenen', title: 'Rekenblad', sub: 'Optellen en aftrekken tot 100', image: 'demo/rekenblad.svg',
    alt: 'Voorbeeldblad rekenen met zes sommen tot 100, vijf ervan ingevuld in blauw handschrift.',
    text: REKEN_TEXT, items: mathItems(REKEN_TEXT, 'r')
  },
  {
    id: 'spelling', title: 'Spellingblad', sub: 'ei of ij invullen', image: 'demo/spellingblad.svg',
    alt: 'Voorbeeldblad taal: zes woorden waarin ei of ij ontbreekt, vijf ingevuld.',
    text: SPELL_TEXT,
    items: SPELL_KEY.map(([w, g, e, uitleg], i) => ({ id: `s${i + 1}`, label: w, given: g, expected: e, hint: 'Zeg het woord hardop. Ken je een woord uit dezelfde familie?', steps: [uitleg, `Het woord: ${w.replace('..', e)}.`] }))
  },
  {
    id: 'klok', title: 'Klok- en vormenblad', sub: 'Klokken lezen en hoeken tellen', image: 'demo/klokblad.svg',
    alt: 'Voorbeeldblad met vier klokken en drie vormen (driehoek, vierkant, vijfhoek), met antwoorden in handschrift.',
    text: CLOCK_TEXT, items: CLOCK_KEY.map((c, i) => ({ id: `k${i + 1}`, ...c }))
  },
  {
    id: 'gemengd', title: 'Gemengd blad', sub: 'Maaltafel, rekenverhaal, taal en WO', image: 'demo/gemengdblad.svg',
    alt: 'Voorbeeldblad met een maal- en deelsom, een rekenverhaal, een meervoud en een vraag over de week.',
    text: MIXED_TEXT,
    items: [
      ...mathItems(MIXED_MATH, 'g'),
      { id: 'g3', label: 'Rekenverhaal: 12 knikkers + 9', given: '21', expected: String(12 + 9), hint: 'Krijgt ze er bij? Dan tel je op.', steps: ['Ze krijgt er bij: optellen.', '12 + 9 = 12 + 8 + 1 = 21.'] },
      { id: 'g4', label: 'Meervoud van boek', given: 'boeke', expected: 'boeken', hint: 'Zeg het meervoud hardop: hoor je de n op het einde?', steps: ['Eén boek, twee boek-en.', 'Het meervoud is boeken (met -en).'] },
      { id: 'g5', label: 'Dagen in een week', given: '7', expected: '7', hint: 'Zeg de dagen op: maandag, dinsdag …', steps: ['Maandag tot en met zondag: 7 dagen.'] }
    ]
  }
];

export function sheetSummary(s: DemoSheet) {
  const v = s.items.map((i) => verdict(i));
  return { total: v.length, juist: v.filter((x) => x === 'juist').length, nogNiet: v.filter((x) => x === 'nog-niet').length, open: v.filter((x) => x === 'open').length, subject: guessSubject(s.text).subject };
}
