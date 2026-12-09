// Lees- en spellingatelier: voortgang, gespreide herhaling en beloning (pure functies).
// Opslag: store 'meta', sleutel `atelier:<kind>:voortgang` (zie atelierRepo.ts); geen
// nieuwe DB-versie nodig. Herhaling volgt het Leitner-idee van de rest van de app:
// een opdracht die niet in één keer lukte komt in vak 1 en keert terug na 0, 1, 3, 7
// en 14 dagen; lukt ze dan in één keer, dan schuift ze een vak op.
import { addDays } from '../domain/dates';
import { hashString, rng, shuffle } from '../domain/rng';
import type { LedgerEntry } from '../domain/types';
import type { AtelierLevel, AtelierTask, ModuleId } from './types';
import { MODULE_IDS } from './modules';

export const REVIEW_DAYS = [0, 1, 3, 7, 14] as const;
export const SESSION_SIZE = 6;
/** Maximaal zoveel herhalingen vooraan in een sessie. */
export const MAX_REVIEW_IN_SESSION = 3;
/** Vanaf dit deel in één keer of na een nieuwe poging juist, gaat het volgende niveau open. */
export const UNLOCK_RATIO = 0.6;

export interface ModuleProgress {
  /** Hoogste niveau dat open staat (1–5). */
  unlocked: AtelierLevel;
  /** Afgewerkte sessies per niveau. */
  done: Partial<Record<AtelierLevel, number>>;
  lastLevel?: AtelierLevel;
}

export interface ReviewCard { box: 1 | 2 | 3 | 4 | 5; due: string }

export interface PausedSession { module: ModuleId; level: AtelierLevel; taskIds: string[]; index: number; at: string }

export interface AtelierProgress {
  v: 1;
  modules: Partial<Record<ModuleId, ModuleProgress>>;
  review: Record<string, ReviewCard>;
  paused?: PausedSession;
}

export const emptyProgress = (): AtelierProgress => ({ v: 1, modules: {}, review: {} });

const isLevel = (x: unknown): x is AtelierLevel => x === 1 || x === 2 || x === 3 || x === 4 || x === 5;
const isDay = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x);
const isTaskId = (x: unknown): x is string => typeof x === 'string' && x.length <= 120 && /^[a-z]+:[1-5]:[^\s]+$/.test(x) && MODULE_IDS.includes(x.split(':')[0] as ModuleId);

/** Onbetrouwbare opslag → geldige voortgang (onbekende velden en vreemde waarden weg). */
export function sanitizeProgress(raw: unknown): AtelierProgress {
  const out = emptyProgress();
  if (!raw || typeof raw !== 'object') return out;
  const r = raw as Record<string, unknown>;
  const mods = r.modules && typeof r.modules === 'object' ? (r.modules as Record<string, unknown>) : {};
  for (const id of MODULE_IDS) {
    const m = mods[id] as Record<string, unknown> | undefined;
    if (!m || typeof m !== 'object') continue;
    const done: ModuleProgress['done'] = {};
    const d = m.done && typeof m.done === 'object' ? (m.done as Record<string, unknown>) : {};
    for (const l of [1, 2, 3, 4, 5] as AtelierLevel[]) {
      const n = d[l];
      if (typeof n === 'number' && Number.isInteger(n) && n > 0 && n < 100000) done[l] = n;
    }
    out.modules[id] = { unlocked: isLevel(m.unlocked) ? m.unlocked : 1, done, ...(isLevel(m.lastLevel) ? { lastLevel: m.lastLevel } : {}) };
  }
  const rev = r.review && typeof r.review === 'object' ? (r.review as Record<string, unknown>) : {};
  for (const [id, c] of Object.entries(rev).slice(0, 2000)) {
    const card = c as Record<string, unknown> | null;
    if (isTaskId(id) && card && isLevel(card.box) && isDay(card.due)) out.review[id] = { box: card.box, due: card.due };
  }
  const p = r.paused as Record<string, unknown> | undefined;
  if (p && MODULE_IDS.includes(p.module as ModuleId) && isLevel(p.level) && Array.isArray(p.taskIds) && p.taskIds.length <= 20 && p.taskIds.every(isTaskId) && typeof p.index === 'number' && p.index >= 0 && p.index < p.taskIds.length && typeof p.at === 'string') {
    out.paused = { module: p.module as ModuleId, level: p.level, taskIds: p.taskIds as string[], index: p.index, at: p.at };
  }
  return out;
}

export function moduleProgress(p: AtelierProgress, id: ModuleId): ModuleProgress {
  return p.modules[id] ?? { unlocked: 1, done: {} };
}

/**
 * Antwoord verwerken voor de herhaling. Enkel de eerste poging telt:
 * niet in één keer juist → vak 1 (vandaag nog eens); wel juist en al in de
 * herhaling → een vak verder; na vak 5 is de opdracht gekend (uit de herhaling).
 */
export function applyAnswer(p: AtelierProgress, taskId: string, firstTryCorrect: boolean, day: string): AtelierProgress {
  const review = { ...p.review };
  const cur = review[taskId];
  if (!firstTryCorrect) review[taskId] = { box: 1, due: addDays(day, REVIEW_DAYS[0]) };
  else if (cur) {
    if (cur.due > day) return p; // nog niet aan de beurt: niets verschuiven
    if (cur.box >= 5) delete review[taskId];
    else {
      const box = (cur.box + 1) as ReviewCard['box'];
      review[taskId] = { box, due: addDays(day, REVIEW_DAYS[box - 1]) };
    }
  } else return p;
  return { ...p, review };
}

export function dueIds(p: AtelierProgress, module: ModuleId, day: string): string[] {
  return Object.entries(p.review).filter(([id, c]) => id.startsWith(`${module}:`) && c.due <= day).sort((a, b) => a[1].due.localeCompare(b[1].due) || a[0].localeCompare(b[0])).map(([id]) => id);
}

export function dueCount(p: AtelierProgress, module: ModuleId, day: string): number {
  return dueIds(p, module, day).length;
}

/** Sessie: eerst (hoogstens 3) herhalingen van deze module, dan nieuwe opdrachten van het niveau. */
export function buildSession(levelTasks: AtelierTask[], dueTasks: AtelierTask[], seed: string, size = SESSION_SIZE): AtelierTask[] {
  const review = dueTasks.slice(0, MAX_REVIEW_IN_SESSION);
  const taken = new Set(review.map((t) => t.id));
  const fresh = shuffle(rng(hashString(seed)), levelTasks.filter((t) => !taken.has(t.id)));
  // Leesopdrachten zijn langer: een sessie technisch/herhaald lezen heeft er minder.
  const n = levelTasks.some((t) => t.kind === 'read') ? Math.min(size, 3) : size;
  return [...review, ...fresh].slice(0, Math.max(n, review.length));
}

/** Sessie afgerond: telt mee en opent eventueel het volgende niveau. */
export function finishSession(p: AtelierProgress, module: ModuleId, level: AtelierLevel, solved: number, total: number, practiceOnly = false): { progress: AtelierProgress; unlockedNow: AtelierLevel | null } {
  const cur = moduleProgress(p, module);
  const done = { ...cur.done, [level]: (cur.done[level] ?? 0) + 1 };
  const ok = practiceOnly || (total > 0 && solved / total >= UNLOCK_RATIO);
  const next = ok && level === cur.unlocked && level < 5 ? ((level + 1) as AtelierLevel) : null;
  const mod: ModuleProgress = { unlocked: next ?? cur.unlocked, done, lastLevel: level };
  const { paused, ...rest } = p;
  const keepPause = paused && paused.module !== module ? { paused } : {};
  return { progress: { ...rest, ...keepPause, modules: { ...p.modules, [module]: mod } }, unlockedNow: next };
}

// ---------- Beloning (inzet, geen snelheid of score) ----------
export const ATELIER_XP = 10;
export const ATELIER_COINS = 2;
/** Zoveel sessies per dag leveren XP op; daarna mag je gewoon verder oefenen. */
export const ATELIER_DAILY_XP_SESSIONS = 6;

export function plannedAtelierEntries(ledger: Pick<LedgerEntry, 'id' | 'at'>[], childId: string, module: ModuleId, level: AtelierLevel, sessionId: string, day: string, at: string, dayOf: (iso: string) => string): LedgerEntry[] {
  const xpId = `atelier:${childId}:${module}:${level}:${sessionId}`;
  if (ledger.some((e) => e.id === xpId)) return [];
  const today = ledger.filter((e) => e.id.startsWith(`atelier:${childId}:`) && dayOf(e.at) === day).length;
  const out: LedgerEntry[] = [];
  if (today < ATELIER_DAILY_XP_SESSIONS) out.push({ id: xpId, childId, kind: 'xp', amount: ATELIER_XP, reason: 'Lees- en spellingatelier', at });
  out.push({ id: `ateliercoins:${childId}:${module}:${day}`, childId, kind: 'coins', amount: ATELIER_COINS, reason: 'Lees- en spellingatelier', at });
  return out;
}
