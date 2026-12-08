// Deterministische vraaggenerator Frans (meerkeuze NL→FR, FR→NL, luisteren,
// lidwoord en getallen), met per leerjaar (3 tot 6) een niveau.
//
// Antwoorden komen altijd uit frenchData.ts (woordenlijst of berekende
// getalnamen), nooit uit vrije tekst. Dezelfde les-id geeft altijd dezelfde vragen.
import { hashString, int, pick, rng, shuffle, type Rand } from '../../domain/rng';
import { FRENCH_WORDS, THEME_LABEL, frenchNumber, frenchNumberFrance, withArticle, type FrenchTheme, type FrenchWord } from './frenchData';

export type FrenchGrade = 3 | 4 | 5 | 6;
export type FrenchQuestionType = 'nl-fr' | 'fr-nl' | 'luister' | 'lidwoord' | 'getal-fr' | 'getal-nl';

export interface FrenchLevel {
  grade: FrenchGrade;
  title: string;
  /** true = officiële leerstof (verplicht vanaf het 5de leerjaar). */
  official: boolean;
  note: string;
  themes: FrenchTheme[];
  maxNumber: number;
  types: FrenchQuestionType[];
}

export const FRENCH_LEVELS: Record<FrenchGrade, FrenchLevel> = {
  3: {
    grade: 3,
    title: 'Kennismaken met Frans',
    official: false,
    note: 'Speelse kennismaking. In het 3de leerjaar is Frans geen verplichte leerstof.',
    themes: ['begroeten', 'getallen', 'kleuren', 'dieren'],
    maxNumber: 10,
    types: ['nl-fr', 'fr-nl']
  },
  4: {
    grade: 4,
    title: 'Frans ontdekken',
    official: false,
    note: 'Kennismaking. Frans wordt pas verplicht vanaf het 5de leerjaar; sommige scholen beginnen vroeger.',
    themes: ['begroeten', 'getallen', 'kleuren', 'dieren', 'dagen', 'school', 'familie', 'lichaam'],
    maxNumber: 20,
    types: ['nl-fr', 'fr-nl', 'luister']
  },
  5: {
    grade: 5,
    title: 'Frans in het 5de leerjaar',
    official: true,
    note: 'Frans is verplicht in het 5de en 6de leerjaar. Volg vooral wat je juf of meester in de klas doet.',
    themes: ['begroeten', 'getallen', 'kleuren', 'dieren', 'dagen', 'maanden', 'school', 'familie', 'lichaam', 'eten', 'weer'],
    maxNumber: 60,
    types: ['nl-fr', 'fr-nl', 'luister', 'lidwoord']
  },
  6: {
    grade: 6,
    title: 'Frans in het 6de leerjaar',
    official: true,
    note: 'Frans is verplicht in het 5de en 6de leerjaar. Volg vooral wat je juf of meester in de klas doet.',
    themes: ['begroeten', 'getallen', 'kleuren', 'dieren', 'dagen', 'maanden', 'school', 'familie', 'lichaam', 'eten', 'weer'],
    maxNumber: 100,
    types: ['nl-fr', 'fr-nl', 'luister', 'lidwoord']
  }
};

/** Leerjaar van het kind omzetten naar een niveau (onder 3 → 3, boven 6 → 6). */
export function frenchGradeFor(schoolGrade: number): FrenchGrade {
  return Math.min(6, Math.max(3, Math.round(schoolGrade))) as FrenchGrade;
}

export const FRENCH_SPEECH_LANG = 'fr-BE';

export interface FrenchQuestion {
  id: string;
  kind: 'choice' | 'listen';
  subject: 'frans';
  goal: string;
  prompt: string;
  hint: string;
  explain: string;
  difficulty: 1 | 2 | 3;
  options: string[];
  answer: string;
  visual?: string;
  /** Franse tekst om voor te lezen met een Franse stem (geen Nederlandse!). */
  speak?: string;
  speakLang?: typeof FRENCH_SPEECH_LANG;
  /** Nog na te kijken door een leerkracht Frans (zie FRENCH.md). */
  needsReview: true;
}

export interface FrenchLesson {
  id: string;
  grade: FrenchGrade;
  theme: FrenchTheme | 'mix';
  index: number;
  title: string;
  intro: string;
  questions: FrenchQuestion[];
}

const lc = (s: string) => s.toLowerCase();

/** Afleiders: zelfde thema eerst, nooit synoniem, nooit dezelfde vertaling of dezelfde Franse vorm. */
function distractorWords(r: Rand, w: FrenchWord, pool: readonly FrenchWord[], n = 3): FrenchWord[] {
  const ok = (x: FrenchWord) => x.id !== w.id && lc(x.nl) !== lc(w.nl) && lc(withArticle(x)) !== lc(withArticle(w)) && !(w.group && x.group === w.group);
  const same = shuffle(r, pool.filter((x) => x.theme === w.theme && ok(x)));
  const other = shuffle(r, pool.filter((x) => x.theme !== w.theme && ok(x)));
  const out: FrenchWord[] = [];
  const seenFr = new Set([lc(withArticle(w))]);
  const seenNl = new Set([lc(w.nl)]);
  for (const x of [...same, ...other]) {
    if (seenFr.has(lc(withArticle(x))) || seenNl.has(lc(x.nl))) continue;
    seenFr.add(lc(withArticle(x)));
    seenNl.add(lc(x.nl));
    out.push(x);
    if (out.length === n) break;
  }
  return out;
}

function build(r: Rand, q: Omit<FrenchQuestion, 'options' | 'subject' | 'needsReview' | 'kind'> & { kind?: FrenchQuestion['kind'] }, distractors: string[]): FrenchQuestion {
  const opts = [q.answer];
  for (const d of distractors) if (!opts.some((o) => lc(o) === lc(d))) opts.push(d);
  return { kind: q.kind ?? 'choice', subject: 'frans', needsReview: true, ...q, options: shuffle(r, opts.slice(0, 4)) };
}

function articleNote(w: FrenchWord): string {
  if (w.article === "l'") return ` Voor een klinker wordt le of la: l'. Dit woord is ${w.gender === 'f' ? 'vrouwelijk (la)' : 'mannelijk (le)'}.`;
  if (w.article === 'les') return ' Les is het lidwoord voor meer dan één.';
  return '';
}

const ORDERED: Partial<Record<FrenchTheme, string>> = { dagen: 'dag', maanden: 'maand' };

/** Plaats in de week of het jaar (enkel voor dagen en maanden). */
function orderHint(w: FrenchWord): string | null {
  const unit = ORDERED[w.theme];
  if (!unit) return null;
  const i = FRENCH_WORDS.filter((x) => x.theme === w.theme).findIndex((x) => x.id === w.id);
  const n = i + 1;
  return `Het is de ${n}${n === 1 || n === 8 ? 'ste' : 'de'} ${unit} van ${w.theme === 'dagen' ? 'de week (tel vanaf het begin van de week)' : 'het jaar'}.`;
}

function frHint(w: FrenchWord): string {
  return orderHint(w) ?? `Het Franse woord${w.article ? ' (zonder lidwoord)' : ''} begint met "${w.fr.charAt(0)}".`;
}

function nlHint(w: FrenchWord): string {
  return orderHint(w) ?? `Het Nederlandse woord begint met "${w.nl.replace(/^(de|het) /, '').charAt(0)}".`;
}

export function wordQuestion(r: Rand, id: string, w: FrenchWord, type: Exclude<FrenchQuestionType, 'getal-fr' | 'getal-nl'>, pool: readonly FrenchWord[], difficulty: 1 | 2 | 3 = 1): FrenchQuestion {
  const fr = withArticle(w);
  const ds = distractorWords(r, w, pool);
  const goal = `fr-${w.theme}`;
  const theme = THEME_LABEL[w.theme].nl.toLowerCase();
  switch (type) {
    case 'nl-fr':
      return build(r, { id, goal, difficulty, visual: w.emoji, prompt: `Hoe zeg je "${w.nl}" in het Frans?`, hint: frHint(w), explain: `"${w.nl}" is in het Frans "${fr}".${articleNote(w)}`, answer: fr, speak: undefined }, ds.map(withArticle));
    case 'fr-nl':
      return build(r, { id, goal, difficulty, prompt: `Wat betekent "${fr}"?`, hint: nlHint(w), explain: `"${fr}" betekent "${w.nl}".`, answer: w.nl }, ds.map((x) => x.nl));
    case 'luister':
      return build(r, { id, goal, kind: 'listen', difficulty: Math.max(2, difficulty) as 2 | 3, prompt: 'Luister. Wat betekent het Franse woord?', hint: `Luister nog eens. Het hoort bij: ${theme}.`, explain: `Je hoorde "${fr}". Dat betekent "${w.nl}".`, answer: w.nl, speak: fr, speakLang: FRENCH_SPEECH_LANG }, ds.map((x) => x.nl));
    case 'lidwoord': {
      if (w.article !== 'le' && w.article !== 'la') throw new Error(`lidwoordvraag kan niet voor ${w.id}`);
      return build(r, { id, goal: 'fr-lidwoord', difficulty: Math.max(2, difficulty) as 2 | 3, visual: w.emoji, prompt: `Welk lidwoord hoort bij "${w.fr}" (${w.nl})?`, hint: 'le = mannelijk, la = vrouwelijk, les = meer dan één.', explain: `Je zegt "${fr}".`, answer: w.article }, ['le', 'la', 'les'].filter((a) => a !== w.article));
    }
  }
}

/** Getalafleiders: dichtbij en verwarrend (±1, ±10, cijfers omgewisseld), binnen 0..max. */
function nearNumbers(r: Rand, n: number, max: number): number[] {
  const cands = [n + 1, n - 1, n + 10, n - 10, n + 2, n - 2, Number(String(n).split('').reverse().join('')), n + 5, n - 5];
  const out: number[] = [];
  for (const c of shuffle(r, cands)) if (c >= 0 && c <= max && c !== n && !out.includes(c)) out.push(c);
  for (let k = 0; out.length < 3 && k < 50; k++) {
    const c = int(r, 0, max);
    if (c !== n && !out.includes(c)) out.push(c);
  }
  return out.slice(0, 3);
}

export function numberQuestion(r: Rand, id: string, n: number, type: 'getal-fr' | 'getal-nl', max: number, withListen = false): FrenchQuestion {
  const fr = frenchNumber(n);
  const fra = frenchNumberFrance(n);
  const variant = fra !== fr ? ` In Frankrijk zeggen ze "${fra}".` : '';
  const ds = nearNumbers(r, n, max);
  const difficulty: 1 | 2 | 3 = n <= 10 ? 1 : n <= 20 ? 2 : 3;
  if (type === 'getal-fr') {
    return build(r, { id, goal: 'fr-getallen', difficulty, visual: String(n), prompt: `Hoe zeg je ${n} in het Frans?`, hint: n > 20 ? 'Begin met het tiental, dan de eenheden.' : 'Tel in het Frans tot je bij het getal bent.', explain: `${n} is "${fr}".${variant}`, answer: fr }, ds.map(frenchNumber));
  }
  return build(r, { id, goal: 'fr-getallen', difficulty, kind: withListen ? 'listen' : 'choice', prompt: withListen ? 'Luister. Welk getal hoor je?' : `Welk getal is "${fr}"?`, hint: n > 20 ? 'Zoek eerst het tiental.' : 'Tel in het Frans.', explain: `"${fr}" is ${n}.${variant}`, answer: String(n), speak: withListen ? fr : undefined, speakLang: withListen ? FRENCH_SPEECH_LANG : undefined }, ds.map(String));
}

export const FRENCH_LESSONS_PER_THEME = 2;
export const FRENCH_MIX_LESSONS = 2;
const QUESTIONS_PER_LESSON = 6;

function levelPool(level: FrenchLevel): FrenchWord[] {
  return FRENCH_WORDS.filter((w) => level.themes.includes(w.theme));
}

function lessonQuestion(r: Rand, id: string, level: FrenchLevel, theme: FrenchTheme, i: number, pool: readonly FrenchWord[]): FrenchQuestion {
  const easy = i < 2; // eerste vragen een niveau makkelijker
  if (theme === 'getallen') {
    const max = easy ? Math.min(level.maxNumber, level.grade <= 4 ? 10 : 20) : level.maxNumber;
    const n = int(r, 0, max);
    const listen = level.types.includes('luister') && !easy && r() < 0.3;
    return numberQuestion(r, id, n, listen ? 'getal-nl' : r() < 0.5 ? 'getal-fr' : 'getal-nl', level.maxNumber, listen);
  }
  const words = pool.filter((w) => w.theme === theme);
  let types: FrenchQuestionType[] = easy ? ['fr-nl', 'nl-fr'] : level.types;
  const w = pick(r, words);
  if (w.article !== 'le' && w.article !== 'la') types = types.filter((t) => t !== 'lidwoord');
  const t = pick(r, types) as Exclude<FrenchQuestionType, 'getal-fr' | 'getal-nl'>;
  return wordQuestion(r, id, w, t, pool, easy ? 1 : level.grade >= 5 ? 2 : 1);
}

export function frenchLesson(grade: FrenchGrade, theme: FrenchTheme | 'mix', index: number): FrenchLesson {
  const level = FRENCH_LEVELS[grade];
  if (theme !== 'mix' && !level.themes.includes(theme)) throw new Error(`Thema ${theme} hoort niet bij leerjaar ${grade}`);
  const id = `fr-g${grade}-${theme}-${index}`;
  const r = rng(hashString(id));
  const pool = levelPool(level);
  const questions = Array.from({ length: QUESTIONS_PER_LESSON }, (_, i) => {
    const th = theme === 'mix' ? pick(r, level.themes) : theme;
    return lessonQuestion(r, `${id}-q${i + 1}`, level, th, i, pool);
  });
  const label = theme === 'mix' ? 'Herhaling' : THEME_LABEL[theme].nl;
  return {
    id,
    grade,
    theme,
    index,
    title: `${label} · les ${index}`,
    intro: theme === 'mix' ? 'Een mengeling van alles wat je al kent.' : `Woorden over: ${label.toLowerCase()}. Luister, kijk en kies.`,
    questions
  };
}

export function frenchLessons(grade: FrenchGrade): FrenchLesson[] {
  const level = FRENCH_LEVELS[grade];
  const out: FrenchLesson[] = [];
  for (const th of level.themes) for (let n = 1; n <= FRENCH_LESSONS_PER_THEME; n++) out.push(frenchLesson(grade, th, n));
  for (let n = 1; n <= FRENCH_MIX_LESSONS; n++) out.push(frenchLesson(grade, 'mix', n));
  return out;
}

/** Woordkaartjes voor een thema (getallen: 0..maxNumber, berekend). */
export function themeCards(grade: FrenchGrade, theme: FrenchTheme): { fr: string; nl: string; emoji?: string }[] {
  if (theme === 'getallen') {
    const max = FRENCH_LEVELS[grade].maxNumber;
    const nums = max <= 20 ? Array.from({ length: max + 1 }, (_, i) => i) : [...Array.from({ length: 21 }, (_, i) => i), ...[30, 40, 50, 60, 70, 80, 90, 100].filter((x) => x <= max)];
    return nums.map((n) => ({ fr: frenchNumber(n), nl: String(n) }));
  }
  return FRENCH_WORDS.filter((w) => w.theme === theme).map((w) => ({ fr: withArticle(w), nl: w.nl, emoji: w.emoji }));
}

