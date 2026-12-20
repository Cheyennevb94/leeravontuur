// Opslag van de leermotor (dagelijkse oefensessies) in de bestaande store 'meta'
// (geen nieuwe DB-versie nodig, zoals het atelier). Sleutel: `leermotor:<kind>:staat`.
// Beloningen via de ledger met idempotente ids (sessionAwards).
import { getDB } from './db';
import * as repo from './repo';
import { absorbLessonAttempts, emptyLearner, sanitizeLearner, sessionAwards, type LearnerState, type TopicInfo } from '../domain/learner';

export const learnerKey = (childId: string) => `leermotor:${childId}:staat`;
/** Alle leermotor-sleutels van één kind (voor wissen). */
export const learnerRange = (childId: string) => IDBKeyRange.bound(`leermotor:${childId}:`, `leermotor:${childId}:\uffff`);

interface Rec { key: string; value: unknown; absorbedUntil?: string }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const meta = async () => (await getDB()) as any;

export async function loadLearner(childId: string): Promise<{ state: LearnerState; absorbedUntil: string }> {
  try {
    const rec = (await (await meta()).get('meta', learnerKey(childId))) as Rec | undefined;
    return { state: sanitizeLearner(rec?.value), absorbedUntil: typeof rec?.absorbedUntil === 'string' ? rec.absorbedUntil : '' };
  } catch {
    return { state: emptyLearner(), absorbedUntil: '' };
  }
}

export async function saveLearner(childId: string, state: LearnerState, absorbedUntil?: string): Promise<void> {
  const db = await meta();
  const prev = (await db.get('meta', learnerKey(childId))) as Rec | undefined;
  await db.put('meta', { key: learnerKey(childId), value: sanitizeLearner(state), absorbedUntil: absorbedUntil ?? prev?.absorbedUntil ?? '' });
}

/** Laadt de toestand en neemt nieuwe resultaten van gewone lessen mee in de beheersing. */
export async function loadLearnerWithLessons(childId: string, topics: TopicInfo[]): Promise<LearnerState> {
  const { state, absorbedUntil } = await loadLearner(childId);
  const attempts = await repo.byChild('attempts', childId);
  const newest = attempts.reduce((m, a) => (a.at > m ? a.at : m), absorbedUntil);
  if (newest === absorbedUntil) return state;
  const next = absorbLessonAttempts(state, attempts, topics, absorbedUntil);
  await saveLearner(childId, next, newest);
  return next;
}

export async function rewardSession(childId: string, sessionId: string, day: string, items: number): Promise<{ xp: number; coins: number }> {
  const added = await repo.addLedger(sessionAwards(childId, sessionId, day, items, new Date().toISOString()));
  if (added.length) await repo.refreshUnlocks(childId);
  return {
    xp: added.filter((e) => e.kind === 'xp').reduce((s, e) => s + e.amount, 0),
    coins: added.filter((e) => e.kind === 'coins').reduce((s, e) => s + e.amount, 0)
  };
}
