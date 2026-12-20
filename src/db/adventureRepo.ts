// Avonturenwereld: dagmissies, vondsten en medailles boeken (idempotent).
// Alles gebeurt lokaal; elke boeking heeft een vaste id (zie domain/adventure.ts).
import { addLedger, byChild } from './repo';
import { localDay } from '../domain/dates';
import {
  areaStates, completedMissionCount, dailyMissions, dayActivity, findBookings, medalBookings, missionBookings, missionMedals, missionStatus, worldMedals,
  type AreaState, type Medal, type MissionStatus
} from '../domain/adventure';
import type { LedgerEntry } from '../domain/types';

export interface MissionsToday { day: string; missions: MissionStatus[]; added: LedgerEntry[]; medals: Medal[]; completedTotal: number }

/** Missies van vandaag berekenen en wat klaar is meteen (één keer) belonen. */
export async function syncMissions(childId: string, opts: { day?: string; reviewsDue?: boolean; at?: string } = {}): Promise<MissionsToday> {
  const day = opts.day ?? localDay();
  const at = opts.at ?? new Date().toISOString();
  const [results, attempts, ledger] = await Promise.all([byChild('results', childId), byChild('attempts', childId), byChild('ledger', childId)]);
  const act = dayActivity(day, results, attempts, ledger, (d) => localDay(d));
  const missions = missionStatus(dailyMissions(childId, day, { reviewsDue: opts.reviewsDue }), act);
  const added = await addLedger(missionBookings(childId, day, missions, at));
  const completedTotal = completedMissionCount([...ledger, ...added]);
  const medals = missionMedals(completedTotal);
  added.push(...(await addLedger(medalBookings(childId, medals, at))));
  return { day, missions, added, medals, completedTotal };
}

export interface WorldProgress { areas: AreaState[]; medals: Medal[]; added: LedgerEntry[] }

/** Gebieden, vondsten en wereldmedailles van één maandwereld (boekt nieuwe één keer). */
export async function syncWorld(childId: string, world: { id: string; name: string; emoji: string }, yearLabel: string, done: number, total: number, at = new Date().toISOString()): Promise<WorldProgress> {
  const areas = areaStates(world.id, done, total);
  const medals = worldMedals(world, yearLabel, done, total);
  const added = await addLedger([...findBookings(childId, world.id, yearLabel, areas, at), ...medalBookings(childId, medals, at)]);
  return { areas, medals, added };
}
