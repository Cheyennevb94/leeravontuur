// Opslag voor 4.0 (huiswerk, dictee, spelling, lezen, toetsen, AI-gebruik).
import { getDB, type HwStore } from '../db/db';
import type { LeerDB } from '../db/db';
import { MAX_BUDGET_EUR } from '../ai/budget';
import { DEFAULT_HW_SETTINGS, type AiUsage, type HwSettings, type ScanPage, type SpellingItem, type WordList } from './types';
import { localDay } from '../domain/dates';
import { uid } from '../domain/rng';
import { markDeleted } from '../sync/tombstones';

export async function listHw<S extends HwStore>(store: S, childId: string): Promise<LeerDB[S]['value'][]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = (await getDB()) as any;
  return db.getAllFromIndex(store, 'byChild', childId);
}
export async function putHw<S extends HwStore>(store: S, value: LeerDB[S]['value']): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await ((await getDB()) as any).put(store, value);
}
export async function getHw<S extends HwStore>(store: S, id: string): Promise<LeerDB[S]['value'] | undefined> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return ((await getDB()) as any).get(store, id);
}
/** fromCloud = de cloud meldde zelf dat het gewist is: dan niets meer terugmelden. */
export async function deleteHw(store: HwStore, id: string, opts: { fromCloud?: boolean } = {}): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await ((await getDB()) as any).delete(store, id);
  // Audit 8/12: onthouden tot de cloud het weet (anders komt het terug bij de volgende synchronisatie).
  if (!opts.fromCloud && (store === 'tests' || store === 'wordLists')) markDeleted(store, id);
}

// ---------- Instellingen ----------
export async function getHwSettings(): Promise<HwSettings> {
  const rec = await (await getDB()).get('meta', 'hw-settings');
  const s = { ...DEFAULT_HW_SETTINGS, ...((rec?.value as Partial<HwSettings>) ?? {}), key: 'hw-settings' as const };
  // Oudere installaties bewaarden € 5: toon nooit meer dan het maximum.
  return { ...s, monthlyBudgetEur: Math.max(0, Math.min(MAX_BUDGET_EUR, Number(s.monthlyBudgetEur) || 0)) };
}
export async function saveHwSettings(s: HwSettings): Promise<void> {
  const clean: HwSettings = {
    ...s,
    key: 'hw-settings',
    photoRetentionDays: clampInt(s.photoRetentionDays, 0, 30),
    // Bovengrens € 2 per gezin per maand (beslissing eigenaar 8/12/2026); de server dwingt dit ook af.
    monthlyBudgetEur: Math.max(0, Math.min(MAX_BUDGET_EUR, Number(s.monthlyBudgetEur) || 0)),
    dailyAiLimit: clampInt(s.dailyAiLimit, 0, 200),
    speechRate: Math.max(0.5, Math.min(1.3, Number(s.speechRate) || 0.85)),
    aiMode: s.aiMode === 'zuinig' || s.aiMode === 'extra' ? s.aiMode : 'gebalanceerd'
  };
  await (await getDB()).put('meta', { key: 'hw-settings', value: clean });
}
function clampInt(v: number, min: number, max: number) {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : min;
}

// ---------- Scans (tijdelijke foto's) ----------
export function expiryFor(days: number, now = new Date()): string {
  return new Date(now.getTime() + days * 86400000).toISOString();
}
/** Wist foto's waarvan de bewaartermijn voorbij is. De herkende tekst blijft (zonder foto). */
export async function purgeExpiredScans(now = new Date()): Promise<number> {
  const db = await getDB();
  const tx = db.transaction('scans', 'readwrite');
  const idx = tx.store.index('byExpiry');
  let n = 0;
  let cur = await idx.openCursor(IDBKeyRange.upperBound(now.toISOString()));
  while (cur) {
    const v = cur.value as ScanPage;
    if (v.image) {
      await cur.update({ ...v, image: undefined });
      n++;
    }
    cur = await cur.continue();
  }
  await tx.done;
  return n;
}
/** Wist alle foto's van één kind of iedereen meteen. */
export async function deleteAllPhotos(childId?: string): Promise<number> {
  const db = await getDB();
  const tx = db.transaction('scans', 'readwrite');
  let n = 0;
  let cur = await tx.store.openCursor();
  while (cur) {
    if (!childId || cur.value.childId === childId) {
      await cur.delete();
      n++;
    }
    cur = await cur.continue();
  }
  await tx.done;
  return n;
}

// ---------- Woordenlijsten ----------
export function isoWeek(d = new Date()): string {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const w = Math.ceil(((t.getTime() - y0.getTime()) / 86400000 + 1) / 7);
  return `${t.getUTCFullYear()}-W${String(w).padStart(2, '0')}`;
}
export function newWordList(childId: string, title: string, words: string[], source: WordList['source']): WordList {
  const now = new Date().toISOString();
  return {
    id: uid(),
    childId,
    title: title.trim().slice(0, 60) || 'Woordenlijst',
    week: isoWeek(),
    words: cleanWords(words).map((t) => ({ id: uid(), text: t })),
    source,
    createdAt: now,
    updatedAt: now
  };
}
/** Woorden opschonen: spaties, nummering en dubbels weg, maximaal 60 woorden. */
export function cleanWords(words: string[]): string[] {
  const out: string[] = [];
  for (const raw of words) {
    const w = raw.replace(/^\s*(\d+[.)]|[-•*])\s*/, '').replace(/\s+/g, ' ').trim();
    if (!w || w.length > 60) continue;
    if (!out.some((o) => o === w)) out.push(w);
  }
  return out.slice(0, 60);
}

// ---------- Spellingtrainer ----------
export async function spellingItems(childId: string): Promise<SpellingItem[]> {
  return listHw('spelling', childId);
}

// ---------- AI-gebruik ----------
export async function logAiUsage(u: Omit<AiUsage, 'id' | 'at'>): Promise<void> {
  await putHw('aiUsage', { ...u, id: uid(), at: new Date().toISOString(), childId: u.childId ?? 'gezin' });
}
export async function aiUsageThisMonth(now = new Date()): Promise<{ calls: number; costEur: number; today: number }> {
  const all = (await (await getDB()).getAll('aiUsage')) as AiUsage[];
  const month = now.toISOString().slice(0, 7);
  const day = localDay(now);
  const m = all.filter((u) => u.at.slice(0, 7) === month);
  return { calls: m.length, costEur: m.reduce((s, u) => s + u.costEur, 0), today: all.filter((u) => localDay(new Date(u.at)) === day).length };
}

/** Lokale AI-kosten als rijen voor het kostenoverzicht. */
export async function localUsageRows(): Promise<import('../ai/budget').UsageRow[]> {
  const all = (await (await getDB()).getAll('aiUsage')) as AiUsage[];
  return all.map((u) => ({ at: u.at, kind: u.kind, model: u.model, childId: u.childId, costEur: u.costEur }));
}

// ---------- Beloningen voor inzet (niet voor score) ----------
import { addLedger, refreshUnlocks } from '../db/repo';
export type EffortKind = 'huiswerk' | 'dictee' | 'spelling' | 'lezen' | 'toets';
const EFFORT_LABEL: Record<EffortKind, string> = { huiswerk: 'Huiswerk met de coach', dictee: 'Woordendictee', spelling: 'Spellingtrainer', lezen: 'Leescoach', toets: 'Oefenen voor de toets' };
/**
 * XP per afgewerkte sessie (idempotent per sessie) en munten max. één keer per
 * dag per soort. Hangt niet af van het aantal juiste antwoorden.
 */
export async function rewardEffort(childId: string, kind: EffortKind, sessionId: string) {
  const at = new Date().toISOString();
  const added = await addLedger([
    { id: `hw:${kind}:${childId}:${sessionId}`, childId, kind: 'xp', amount: 15, reason: EFFORT_LABEL[kind], at },
    { id: `hwcoins:${kind}:${childId}:${localDay()}`, childId, kind: 'coins', amount: 3, reason: EFFORT_LABEL[kind], at }
  ]);
  await refreshUnlocks(childId);
  return added;
}
