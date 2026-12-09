// Beloning voor de inclusieve spelletjes: inzet telt, maar met een rustig plafond.
// - XP per gespeelde sessie (idempotent: id per sessie), hoogstens DAILY_XP_SESSIONS keer per spel per dag.
// - Munten één keer per spel per dag (zelfde id-vorm als de andere spelletjes).
// Geen reeksen, geen kansspel, geen straf: na het plafond mag je gewoon verder spelen.
import * as repo from '../../db/repo';
import { localDay } from '../../domain/dates';
import type { LedgerEntry } from '../../domain/types';

export const DAILY_XP_SESSIONS = 3;
export const GAME_XP = 10;
export const GAME_COINS = 3;

export interface GameReward { xp: number; coins: number; capped: boolean }

/** Welke ledger-boekingen horen bij deze sessie? (pure functie) */
export function plannedGameEntries(ledger: Pick<LedgerEntry, 'id' | 'at'>[], childId: string, game: string, sessionId: string, day: string, at: string, dayOf: (iso: string) => string = localDay): LedgerEntry[] {
  const xpId = `game:${childId}:${game}:${sessionId}`;
  if (ledger.some((e) => e.id === xpId)) return []; // deze sessie is al beloond
  const today = ledger.filter((e) => e.id.startsWith(`game:${childId}:${game}:`) && dayOf(e.at) === day).length;
  const out: LedgerEntry[] = [];
  if (today < DAILY_XP_SESSIONS) out.push({ id: xpId, childId, kind: 'xp', amount: GAME_XP, reason: `Spel: ${game}`, at });
  out.push({ id: `gamecoins:${childId}:${game}:${day}`, childId, kind: 'coins', amount: GAME_COINS, reason: `Spel: ${game}`, at });
  return out;
}

export async function rewardInclusiveGame(childId: string, game: string, sessionId: string): Promise<GameReward> {
  const ledger = await repo.byChild('ledger', childId);
  const at = new Date().toISOString();
  const planned = plannedGameEntries(ledger, childId, game, sessionId, localDay(), at, (iso) => localDay(new Date(iso)));
  const added = planned.length ? await repo.addLedger(planned) : [];
  if (added.length) await repo.refreshUnlocks(childId);
  const xp = added.filter((e) => e.kind === 'xp').reduce((s, e) => s + e.amount, 0);
  const coins = added.filter((e) => e.kind === 'coins').reduce((s, e) => s + e.amount, 0);
  return { xp, coins, capped: !planned.some((e) => e.kind === 'xp') };
}
