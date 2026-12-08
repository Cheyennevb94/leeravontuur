// Leerjaren van de lagere school (fase 8: 1ste t/m 6de leerjaar).
import type { Grade } from './types';

export const GRADES: readonly Grade[] = [1, 2, 3, 4, 5, 6];

export const isGrade = (x: unknown): x is Grade => typeof x === 'number' && Number.isInteger(x) && x >= 1 && x <= 6;

/** "1ste", "2de", … "6de" (Vlaamse schrijfwijze). */
export const gradeOrdinal = (g: number) => (g === 1 ? '1ste' : `${g}de`);

/** "1ste leerjaar", "2de leerjaar", … */
export const gradeLabel = (g: number) => `${gradeOrdinal(g)} leerjaar`;

/** Leeftijden die een ouder kan kiezen (5 t/m 13 jaar: ook vroege starters en zittenblijvers). */
export const MIN_AGE = 5;
export const MAX_AGE = 13;

/**
 * De Edge Function voor de AI-coach (supabase/functions/_shared/contract.ts)
 * aanvaardt voorlopig enkel leerjaar 2 of 3. Tot die is bijgewerkt sturen we het
 * dichtstbijzijnde leerjaar mee: 1 → 2, 4–6 → 3.
 */
export const coachGrade = (g: Grade): 2 | 3 => (g <= 2 ? 2 : 3);
