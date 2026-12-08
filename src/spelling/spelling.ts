// Spellinganalyse en persoonlijke spellingtrainer (gespreide herhaling).
// Pure functies: geen netwerk, geen AI.
import type { Grade } from '../domain/types';
import type { SpellingItem } from '../homework/types';
import { addDays } from '../domain/dates';
import { BOX_INTERVAL_DAYS } from '../domain/adaptive';

export const CATEGORIES = {
  'ei-ij': { label: 'ei of ij', rule: 'Je hoort hetzelfde, maar schrijft ei (korte ei) of ij (lange ij). Die woorden moet je onthouden. Tip: oefen ze in een rijtje.' },
  'au-ou': { label: 'au of ou', rule: 'au en ou klinken hetzelfde. Onthoud het woord. Woorden op -oud en -out schrijf je met ou (koud, hout).' },
  'klinkers': { label: 'lange en korte klinkers', rule: 'Een lange klank in een gesloten lettergreep schrijf je met twee letters: maan, boom. Op het einde van een lettergreep is één letter genoeg: ma-nen.' },
  'dubbel': { label: 'dubbele medeklinkers', rule: 'Na een korte klank verdubbel je de medeklinker als er nog een klinker volgt: bal → bal-len, kip → kip-pen.' },
  'd-t': { label: 'woorden met d of t', rule: 'Hoor je op het einde een t? Maak het woord langer: hond → honden. Hoor je dan een d, schrijf je d.' },
  'verkleinwoord': { label: 'verkleinwoorden', rule: 'Een verkleinwoord eindigt op -je, -tje, -pje, -etje of -kje: boom → boompje, bal → balletje.' },
  'meervoud': { label: 'meervouden', rule: 'Meervoud maak je meestal met -en of -s: boek → boeken, tafel → tafels. Let op klank en dubbele letters.' },
  'hoofdletter': { label: 'hoofdletters', rule: 'Een zin en een naam beginnen met een hoofdletter.' },
  'leestekens': { label: 'leestekens', rule: 'Een zin eindigt met een punt, vraagteken of uitroepteken.' },
  'andere': { label: 'andere letters', rule: 'Luister goed naar elke klank en schrijf ze in de juiste volgorde.' }
} as const;
export type SpellingCategory = keyof typeof CATEGORIES;

/** Welke categorieën het leerjaar volgens onze eigen verdeling oefent. */
export function categoriesForGrade(grade: Grade): SpellingCategory[] {
  return grade <= 2
    ? ['ei-ij', 'au-ou', 'klinkers', 'dubbel', 'verkleinwoord', 'meervoud', 'hoofdletter', 'leestekens', 'd-t', 'andere']
    : ['ei-ij', 'au-ou', 'klinkers', 'dubbel', 'd-t', 'verkleinwoord', 'meervoud', 'hoofdletter', 'leestekens', 'andere'];
}

const strip = (s: string) => s.replace(/[.,!?;:'"“”‘’]/g, '').trim();
export const normalize = (s: string) => s.normalize('NFC').replace(/\s+/g, ' ').trim();

/** Vergelijkt exact (inclusief hoofdletters en leestekens). */
export function isCorrect(expected: string, written: string): boolean {
  return normalize(expected) === normalize(written);
}

/** Welke spellingmoeilijkheden zitten er in een woord? (om gericht te oefenen) */
export function wordCategories(word: string): SpellingCategory[] {
  const w = strip(word).toLowerCase();
  const out: SpellingCategory[] = [];
  if (/ei|ij/.test(w)) out.push('ei-ij');
  if (/au|ou/.test(w)) out.push('au-ou');
  if (/aa|ee|oo|uu/.test(w)) out.push('klinkers');
  if (/([bcdfghjklmnpqrstvwxz])\1/.test(w)) out.push('dubbel');
  if (/[dt]$/.test(w)) out.push('d-t');
  if (/(je|tje|pje|etje|kje)$/.test(w) && w.length > 4) out.push('verkleinwoord');
  return out;
}

/**
 * Bepaalt waarom een geschreven woord verschilt van het verwachte woord.
 * Geeft enkel categorieën die het verschil echt verklaren, anders 'andere'.
 */
export function classifyError(expected: string, written: string): SpellingCategory[] {
  const e = normalize(expected);
  const w = normalize(written);
  if (e === w) return [];
  const cats = new Set<SpellingCategory>();
  if (e.toLowerCase() === w.toLowerCase()) return ['hoofdletter'];
  if (strip(e) === strip(w)) return ['leestekens'];
  if (strip(e).toLowerCase() === strip(w).toLowerCase()) return ['hoofdletter', 'leestekens'];
  const el = strip(e).toLowerCase();
  const wl = strip(w).toLowerCase();
  const swaps: [RegExp, string, SpellingCategory][] = [
    [/ij/g, 'ei', 'ei-ij'], [/ei/g, 'ij', 'ei-ij'],
    [/au/g, 'ou', 'au-ou'], [/ou/g, 'au', 'au-ou'],
    [/dt$/g, 't', 'd-t'], [/d$/g, 't', 'd-t'], [/t$/g, 'd', 'd-t'], [/dt$/g, 'd', 'd-t']
  ];
  for (const [re, rep, cat] of swaps) if (variants(wl, re, rep).includes(el)) cats.add(cat);
  // lange/korte klinkers: aa<->a, ee<->e, oo<->o, uu<->u
  for (const v of ['a', 'e', 'o', 'u']) {
    if (variants(wl, new RegExp(v + v, 'g'), v).includes(el) || variants(wl, new RegExp(`(?<!${v})${v}(?!${v})`, 'g'), v + v).includes(el)) cats.add('klinkers');
  }
  // dubbele medeklinker: één letter te veel of te weinig
  if (Math.abs(el.length - wl.length) === 1) {
    const [long, short] = el.length > wl.length ? [el, wl] : [wl, el];
    for (let i = 1; i < long.length; i++) {
      if (long[i] === long[i - 1] && /[bcdfghjklmnpqrstvwxz]/.test(long[i]) && long.slice(0, i) + long.slice(i + 1) === short) cats.add('dubbel');
    }
  }
  const diffAt = firstDiff(el, wl);
  if (/(je|tje|pje|etje|kje)$/.test(el) && diffAt >= el.length - 5 && !cats.size) cats.add('verkleinwoord');
  const pl = el.match(/(en|'s|s)$/);
  if (pl && diffAt >= el.length - pl[0].length && !cats.size && el.length > 4) cats.add('meervoud');
  if (/[A-Z]/.test(e[0]) && /[a-z]/.test(w[0] ?? '')) cats.add('hoofdletter');
  if (/[.!?]$/.test(e) && !/[.!?]$/.test(w)) cats.add('leestekens');
  return cats.size ? [...cats] : ['andere'];
}

/** Alle varianten waarbij precies één voorkomen van `re` vervangen is. */
function variants(s: string, re: RegExp, rep: string): string[] {
  const out: string[] = [];
  for (const m of s.matchAll(new RegExp(re.source, 'g'))) {
    out.push(s.slice(0, m.index) + rep + s.slice((m.index ?? 0) + m[0].length));
  }
  return out;
}
function firstDiff(a: string, b: string) {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return i;
}

/** Levenshtein-afstand (voor herkenning en leesfouten). */
export function editDistance(a: string, b: string): number {
  const m = a.length, n = b.length;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}

/**
 * Werkt een spellingitem bij (Leitner). Pas na 3 keer na elkaar juist op
 * verschillende dagen telt een woord als 'gekend' (echte vooruitgang).
 */
export function updateSpelling(prev: SpellingItem | undefined, input: { childId: string; word: string; ok: boolean; categories: string[] }, today: string): SpellingItem {
  const base: SpellingItem = prev ?? { id: `${input.childId}:${input.word}`, childId: input.childId, word: input.word, categories: [], box: 0, due: today, lapses: 0, correctStreak: 0, history: [] };
  const sameDayAgain = base.history.length > 0 && base.history[base.history.length - 1].at === today && input.ok;
  const box = input.ok ? (sameDayAgain ? base.box : Math.min(4, base.box + 1)) : 0;
  return {
    ...base,
    categories: [...new Set([...base.categories, ...input.categories])],
    box,
    due: addDays(today, input.ok ? BOX_INTERVAL_DAYS[box] : 1),
    lapses: base.lapses + (input.ok ? 0 : 1),
    correctStreak: input.ok ? (sameDayAgain ? base.correctStreak : base.correctStreak + 1) : 0,
    lastWrong: input.ok ? base.lastWrong : today,
    history: [...base.history, { at: today, ok: input.ok }].slice(-30),
    updatedAt: new Date().toISOString()
  };
}
export const isMastered = (s: SpellingItem) => s.correctStreak >= 3;

export function dueSpelling(items: SpellingItem[], today: string, limit = 10): SpellingItem[] {
  return items.filter((i) => !isMastered(i) && i.due <= today).sort((a, b) => a.box - b.box || a.due.localeCompare(b.due)).slice(0, limit);
}

/** Een gerichte oefening voor een woord: gat invullen of luisteren en schrijven. */
export interface SpellingExercise {
  word: string;
  kind: 'kies' | 'luister';
  prompt?: string; // bv. 'tr__n'
  options?: string[];
  answer: string;
  category: SpellingCategory;
}
export function exerciseFor(word: string, cats: string[]): SpellingExercise {
  const w = word;
  const pairs: [SpellingCategory, RegExp, string[]][] = [
    ['ei-ij', /ei|ij/, ['ei', 'ij']],
    ['au-ou', /au|ou/, ['au', 'ou']]
  ];
  for (const [cat, re, opts] of pairs) {
    const m = w.match(re);
    if (m && (cats.includes(cat) || cats.length === 0 || cats.includes('andere'))) {
      return { word: w, kind: 'kies', prompt: w.slice(0, m.index) + '__' + w.slice((m.index ?? 0) + 2), options: opts, answer: m[0], category: cat };
    }
  }
  if (cats.includes('d-t') && /[dt]$/.test(w)) return { word: w, kind: 'kies', prompt: w.slice(0, -1) + '_', options: ['d', 't'], answer: w.slice(-1), category: 'd-t' };
  return { word: w, kind: 'luister', answer: w, category: (cats[0] as SpellingCategory) ?? 'andere' };
}
