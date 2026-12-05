// Adaptief leren met gespreide herhaling (Leitner-systeem).
// Geen diagnoses: we kijken enkel naar antwoorden binnen de app.
import type { Attempt, ReviewItem } from './types';

export const BOX_INTERVAL_DAYS = [1, 2, 4, 8, 16];

import { addDays } from './dates';
export const MASTERED = '9999-12-31';

/** Werk de herhaaldoos bij na een poging. */
export function updateReview(prev: ReviewItem | undefined, a: Pick<Attempt, 'childId' | 'questionId' | 'lessonId' | 'firstTry' | 'correct' | 'hintsUsed'>, today: string): ReviewItem | null {
  const ok = a.correct && a.firstTry && a.hintsUsed === 0;
  if (!prev) {
    if (ok) return null; // meteen juist: niet in herhaling
    return { id: `${a.childId}:${a.questionId}`, childId: a.childId, questionId: a.questionId, lessonId: a.lessonId, box: 0, due: addDays(today, 1), lapses: 1 };
  }
  // Juist in de laatste doos: beheerst, komt niet meer terug.
  if (ok && prev.box >= 4) return { ...prev, due: MASTERED };
  const box = ok ? Math.min(4, prev.box + 1) : 0;
  return { ...prev, box, due: addDays(today, BOX_INTERVAL_DAYS[box]), lapses: prev.lapses + (ok ? 0 : 1) };
}

export function dueReviews(items: ReviewItem[], today: string, limit = 6): ReviewItem[] {
  return items
    .filter((i) => i.due <= today && i.due !== MASTERED)
    .sort((a, b) => a.box - b.box || a.due.localeCompare(b.due))
    .slice(0, limit);
}

export interface GoalStat {
  goal: string;
  attempts: number;
  firstTry: number;
  /** Juist na nog eens proberen, zonder hulp. */
  afterRetry: number;
  /** Juist nadat hulp getoond werd (tip, stappen, minder keuzes, voorbeeld). */
  afterHint: number;
  wrong: number;
}

export type AttemptCategory = 'eerste' | 'poging' | 'hulp' | 'fout';

/**
 * Eén vraag, één categorie:
 * - eerste: juist bij de eerste poging en zonder hulp
 * - poging: juist na meer pogingen, zonder hulp
 * - hulp:   juist nadat er hulp getoond werd
 * - fout:   niet juist na alle pogingen
 * Let op: in versie 3.0 werd de tip automatisch getoond na een eerste fout;
 * die oudere pogingen vallen daardoor onder 'hulp'.
 */
export function attemptCategory(a: Pick<Attempt, 'correct' | 'firstTry' | 'hintsUsed'>): AttemptCategory {
  if (!a.correct) return 'fout';
  if (a.firstTry) return 'eerste';
  return a.hintsUsed > 0 ? 'hulp' : 'poging';
}

export function goalStats(attempts: Attempt[]): GoalStat[] {
  const map = new Map<string, GoalStat>();
  for (const a of attempts) {
    const s = map.get(a.goal) ?? { goal: a.goal, attempts: 0, firstTry: 0, afterRetry: 0, afterHint: 0, wrong: 0 };
    s.attempts++;
    const c = attemptCategory(a);
    if (c === 'eerste') s.firstTry++;
    else if (c === 'poging') s.afterRetry++;
    else if (c === 'hulp') s.afterHint++;
    else s.wrong++;
    map.set(a.goal, s);
  }
  return [...map.values()];
}

/** Moeilijke onderwerpen: minstens 4 pogingen en minder dan 60% in één keer juist. */
export function difficultGoals(stats: GoalStat[]): GoalStat[] {
  return stats.filter((s) => s.attempts >= 4 && s.firstTry / s.attempts < 0.6).sort((a, b) => a.firstTry / a.attempts - b.firstTry / b.attempts);
}

/**
 * Bepaalt hoeveel ondersteuning een kind krijgt in de volgende les.
 * - 'klein': kleinere stappen, hint meteen zichtbaar, minder vragen.
 * - 'normaal'
 * - 'uitdaging': kind scoort hoog en kiest zelf meer uitdaging.
 */
export function supportMode(opts: { recentFirstTryRate: number | null; tiredness?: 'fris' | 'beetje-moe' | 'moe'; prefersChallenge?: boolean }): 'klein' | 'normaal' | 'uitdaging' {
  if (opts.tiredness === 'moe') return 'klein';
  if (opts.recentFirstTryRate !== null && opts.recentFirstTryRate < 0.5) return 'klein';
  if (opts.prefersChallenge && (opts.recentFirstTryRate ?? 0) >= 0.85) return 'uitdaging';
  return 'normaal';
}
