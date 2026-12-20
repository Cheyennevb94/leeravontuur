// Opslag voor het ouderportaal: eigen oefeningen en dagdoel per kind.
//
// Zoals de schoolrapporten (zie reportRepo.ts) in de bestaande store 'meta', met
// een eigen sleutelruimte `ouderportaal:<kindId>:…`. Zo is er geen DB_VERSION-sprong
// nodig. 'meta' wordt niet gesynchroniseerd en gaat nooit naar de cloud of de AI;
// deleteChild() en deleteEverything() wissen deze sleutels mee, en de back-up
// neemt ze op (repo.exportBackup › portal).
import { getDB } from '../db/db';
import { CUSTOM_LIMITS, validateCustomExercise, DEFAULT_DAILY_GOAL, sanitizeDailyGoal, type CustomExercise, type DailyGoal } from '../domain/parentPortal';

export const PORTAL_PREFIX = 'ouderportaal:';
const exKey = (childId: string, id: string) => `${PORTAL_PREFIX}${childId}:oefening:${id}`;
const goalKey = (childId: string) => `${PORTAL_PREFIX}${childId}:dagdoel`;
export const childPortalRange = (childId: string) => IDBKeyRange.bound(`${PORTAL_PREFIX}${childId}:`, `${PORTAL_PREFIX}${childId}:\uffff`);
/** Geldige sleutels (voor het herstellen van een back-up). */
export const PORTAL_KEY_RE = /^ouderportaal:([^:]{1,80}):(dagdoel|oefening:[^:]{1,80})$/;

export async function listCustomExercises(childId: string): Promise<CustomExercise[]> {
  const db = await getDB();
  const recs = await db.getAll('meta', IDBKeyRange.bound(`${PORTAL_PREFIX}${childId}:oefening:`, `${PORTAL_PREFIX}${childId}:oefening:\uffff`));
  return recs
    .map((r) => r.value as CustomExercise)
    // Ook na een herstelde back-up: enkel records die de validatie doorstaan.
    .filter((e) => e && e.childId === childId && typeof e.id === 'string' && typeof e.createdAt === 'string' && Array.isArray(e.answers) && Array.isArray(e.options)
      && validateCustomExercise({ subject: e.subject, topic: String(e.topic ?? ''), question: String(e.question ?? ''), answers: e.answers.join('\n'), options: e.options.join('\n') }).ok)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function saveCustomExercise(e: CustomExercise): Promise<void> {
  if (!e.childId || !e.id) throw new Error('Oefening zonder kind of id');
  const existing = await listCustomExercises(e.childId);
  if (!existing.some((x) => x.id === e.id) && existing.length >= CUSTOM_LIMITS.perChild) throw new Error(`Hoogstens ${CUSTOM_LIMITS.perChild} eigen oefeningen per kind.`);
  await (await getDB()).put('meta', { key: exKey(e.childId, e.id), value: { ...e, updatedAt: new Date().toISOString() } });
}

export async function deleteCustomExercise(childId: string, id: string): Promise<void> {
  await (await getDB()).delete('meta', exKey(childId, id));
}

export async function getDailyGoal(childId: string): Promise<DailyGoal> {
  const rec = await (await getDB()).get('meta', goalKey(childId));
  return rec ? sanitizeDailyGoal(rec.value) : { ...DEFAULT_DAILY_GOAL };
}

export async function saveDailyGoal(childId: string, g: DailyGoal): Promise<void> {
  await (await getDB()).put('meta', { key: goalKey(childId), value: sanitizeDailyGoal(g) });
}

export async function deletePortalForChild(childId: string): Promise<void> {
  await (await getDB()).delete('meta', childPortalRange(childId));
}
