// Opslag van de atelier-voortgang in de bestaande store 'meta' (geen DB-versie nodig).
// Sleutel: `atelier:<kind>:voortgang`. Beloningen via de ledger (idempotente ids).
import { getDB } from '../db/db';
import * as repo from '../db/repo';
import { localDay } from '../domain/dates';
import { emptyProgress, plannedAtelierEntries, sanitizeProgress, type AtelierProgress } from './progress';
import type { AtelierLevel, ModuleId } from './types';

export const atelierKey = (childId: string) => `atelier:${childId}:voortgang`;
/** Alle atelier-sleutels van één kind (voor wissen). */
export const atelierRange = (childId: string) => IDBKeyRange.bound(`atelier:${childId}:`, `atelier:${childId}:￿`);

export async function loadProgress(childId: string): Promise<AtelierProgress> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rec = (await ((await getDB()) as any).get('meta', atelierKey(childId))) as { value?: unknown } | undefined;
    return sanitizeProgress(rec?.value);
  } catch {
    return emptyProgress();
  }
}

export async function saveProgress(childId: string, p: AtelierProgress): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await ((await getDB()) as any).put('meta', { key: atelierKey(childId), value: sanitizeProgress(p) });
}

export async function rewardAtelier(childId: string, module: ModuleId, level: AtelierLevel, sessionId: string): Promise<{ xp: number; coins: number }> {
  const ledger = await repo.byChild('ledger', childId);
  const planned = plannedAtelierEntries(ledger, childId, module, level, sessionId, localDay(), new Date().toISOString(), (iso) => localDay(new Date(iso)));
  const added = planned.length ? await repo.addLedger(planned) : [];
  if (added.length) await repo.refreshUnlocks(childId);
  return {
    xp: added.filter((e) => e.kind === 'xp').reduce((s, e) => s + e.amount, 0),
    coins: added.filter((e) => e.kind === 'coins').reduce((s, e) => s + e.amount, 0)
  };
}
