import type { ChoiceQuestion, InputQuestion, OrderQuestion, Question, Subject } from '../domain/types';
import { hasLetters, numberWordMatches } from '../support/numberWords';
import { shuffle, type Rand } from '../domain/rng';

interface Meta {
  id: string;
  subject: Subject;
  goal: string;
  difficulty?: 1 | 2 | 3;
  hint: string;
  explain: string;
  visual?: string;
  speak?: string;
  rtl?: boolean;
  needsReview?: boolean;
}

export function choice(r: Rand, m: Meta, prompt: string, answer: string | number, distractors: (string | number)[]): ChoiceQuestion {
  const a = String(answer);
  // ontdubbel hoofdletterongevoelig: "Haa" en "haa" zijn voor een kind hetzelfde
  const seen = new Set([a.toLowerCase()]);
  const ds: string[] = [];
  for (const d of distractors.map(String)) {
    if (seen.has(d.toLowerCase())) continue;
    seen.add(d.toLowerCase());
    ds.push(d);
    if (ds.length === 3) break;
  }
  return { ...m, difficulty: m.difficulty ?? 1, kind: m.speak ? 'listen' : 'choice', prompt, answer: a, options: shuffle(r, [a, ...ds]) };
}

export function input(m: Meta, prompt: string, answer: string | number, inputMode: 'numeric' | 'text' = 'numeric', accept?: string[]): InputQuestion {
  return { ...m, difficulty: m.difficulty ?? 1, kind: 'input', prompt, answer: String(answer), inputMode, accept };
}

export function order(r: Rand, m: Meta, prompt: string, answer: string[]): OrderQuestion {
  let tokens = shuffle(r, answer);
  // Zorg dat de geschudde volgorde nooit al juist is.
  for (let i = 0; i < 5 && tokens.join('|') === answer.join('|'); i++) tokens = shuffle(r, answer);
  if (tokens.join('|') === answer.join('|')) tokens = [...answer].reverse();
  return { ...m, difficulty: m.difficulty ?? 1, kind: 'order', prompt, tokens, answer };
}

/** Numerieke afleiders in de buurt van het antwoord, nooit negatief, nooit gelijk. */
export function nearby(r: Rand, answer: number, spread = 3, min = 0): number[] {
  const set = new Set<number>();
  const cands = [answer + 1, answer - 1, answer + 10, answer - 10, answer + 2, answer - 2, answer + spread, answer - spread];
  for (const c of shuffle(r, cands)) if (c >= min && c !== answer) set.add(c);
  return [...set].slice(0, 3);
}

export function isCorrect(q: Question, given: unknown): boolean {
  switch (q.kind) {
    case 'choice':
    case 'listen':
      return given === q.answer;
    case 'input': {
      const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ').replace(',', '.');
      const g = norm(String(given ?? ''));
      if (g === norm(q.answer) || (q.accept ?? []).some((a) => norm(a) === g)) return true;
      // Deel 4: bij rekenen kost een spelfout in een getal in woorden geen punten als het getal juist is.
      return q.subject === 'rekenen' && /^\d{1,4}$/.test(norm(q.answer)) && hasLetters(g) && numberWordMatches(g, Number(norm(q.answer)));
    }
    case 'order':
      return Array.isArray(given) && given.join('|') === q.answer.join('|');
    case 'clock': {
      const v = given as { h: number; m: number } | undefined;
      return !!v && v.h % 12 === q.hours % 12 && v.m === q.minutes;
    }
    case 'numberline':
      return Number(given) === q.answer;
  }
}
