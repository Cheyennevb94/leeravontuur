import { getDB, CHILD_STORES, DB_VERSION, type Unlock } from './db';
import type { Attempt, ChildProfile, LedgerEntry, LessonResult, ParentSettings, ReviewItem, RewardItem, RewardRequest } from '../domain/types';
import { earnedBadges, lessonAwards, levelForXp, totals, TROPHIES, STICKERS, type Stats } from '../domain/gamification';
import { updateReview } from '../domain/adaptive';
import { migrateProfile, PROFILE_SCHEMA_VERSION } from './migrations';
import { uid } from '../domain/rng';

const today = () => new Date().toISOString().slice(0, 10);

// ---------- Profielen ----------
export async function listProfiles(): Promise<ChildProfile[]> {
  const db = await getDB();
  const all = await db.getAll('profiles');
  return all.map(migrateProfile).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}
export async function getProfile(id: string): Promise<ChildProfile | undefined> {
  const p = await (await getDB()).get('profiles', id);
  return p ? migrateProfile(p) : undefined;
}
export async function saveProfile(p: ChildProfile): Promise<void> {
  const prev = await getProfile(p.id);
  const next = { ...p, schemaVersion: PROFILE_SCHEMA_VERSION };
  // Leerjaarwissel: geschiedenis bijhouden, resultaten blijven bewaard.
  if (prev && prev.grade !== p.grade) next.gradeHistory = [...prev.gradeHistory, { grade: p.grade, from: today() }];
  await (await getDB()).put('profiles', next);
}

export function newProfile(input: Pick<ChildProfile, 'name' | 'age' | 'grade' | 'avatar' | 'favoriteColors' | 'favoriteThemes' | 'theme' | 'arabicLevel' | 'arabicEnabled'>): ChildProfile {
  return {
    id: uid(),
    ...input,
    a11y: { largeText: false, highContrast: false, reducedMotion: false, simpleScreens: false, readAloud: true },
    dailyMinutesGoal: 15,
    programStart: today(),
    pausedWeeks: [],
    gradeHistory: [{ grade: input.grade, from: today() }],
    createdAt: new Date().toISOString(),
    schemaVersion: PROFILE_SCHEMA_VERSION
  };
}

// ---------- Kindgegevens ----------
import type { LeerDB } from './db';
type ChildStoreName = (typeof CHILD_STORES)[number];
export async function byChild<S extends ChildStoreName>(store: S, childId: string): Promise<LeerDB[S]['value'][]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = (await getDB()) as any;
  return db.getAllFromIndex(store, 'byChild', childId);
}

/** Voegt een boeking toe. Bestaat de id al, dan gebeurt er niets (idempotent). */
export async function addLedger(entries: LedgerEntry[]): Promise<LedgerEntry[]> {
  const db = await getDB();
  const tx = db.transaction('ledger', 'readwrite');
  const added: LedgerEntry[] = [];
  for (const e of entries) {
    if (e.kind === 'xp' && e.amount < 0) throw new Error('XP kan niet dalen');
    if (!(await tx.store.get(e.id))) {
      await tx.store.add(e);
      added.push(e);
    }
  }
  await tx.done;
  return added;
}

export async function balances(childId: string) {
  return totals(await byChild('ledger', childId));
}

export async function recordAttempt(a: Attempt): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['attempts', 'review'], 'readwrite');
  await tx.objectStore('attempts').put(a);
  const prev = await tx.objectStore('review').get(`${a.childId}:${a.questionId}`);
  const next = updateReview(prev, a, today());
  if (next) await tx.objectStore('review').put(next);
  await tx.done;
}

export async function saveResult(r: LessonResult): Promise<{ awarded: LedgerEntry[]; newUnlocks: Unlock[] }> {
  const db = await getDB();
  const prevResults = (await byChild('results', r.childId)).filter((x) => x.lessonId === r.lessonId && x.id !== r.id);
  const already = await db.get('results', r.id);
  if (!already) await db.put('results', r);
  const best = prevResults.length ? Math.max(...prevResults.map((x) => x.correctFirstTry)) : null;
  const awarded = r.lessonId.startsWith('review-') && r.total === 0 ? [] : await addLedger(lessonAwards({ childId: r.childId, lessonId: r.lessonId, sessionId: r.sessionId, result: r, previousBestFirstTry: best, day: r.at.slice(0, 10), at: r.at }));
  const newUnlocks = await refreshUnlocks(r.childId);
  return { awarded, newUnlocks };
}

export async function recordGamePlayed(childId: string, game: string, sessionId: string, coins: number): Promise<LedgerEntry[]> {
  const at = new Date().toISOString();
  const added = await addLedger([
    { id: `game:${childId}:${game}:${sessionId}`, childId, kind: 'xp', amount: 10, reason: `Spel: ${game}`, at },
    { id: `gamecoins:${childId}:${game}:${at.slice(0, 10)}`, childId, kind: 'coins', amount: coins, reason: `Spel: ${game}`, at }
  ]);
  await refreshUnlocks(childId);
  return added;
}

export async function computeStats(childId: string): Promise<Stats> {
  const [results, ledger, requests, attempts, profile] = await Promise.all([
    byChild('results', childId),
    byChild('ledger', childId),
    byChild('requests', childId),
    byChild('attempts', childId),
    getProfile(childId)
  ]);
  const bySubject = { rekenen: 0, nederlands: 0, wo: 0, arabisch: 0 };
  const doneLessons = new Set<string>();
  for (const r of results) {
    if (r.lessonId.startsWith('review-')) continue;
    bySubject[r.subject]++;
    doneLessons.add(r.lessonId);
  }
  const weekMap = new Map<string, Set<string>>();
  for (const id of doneLessons) {
    const m = /^(g[23]-w\d+)-l(\d)$/.exec(id);
    if (m) weekMap.set(m[1], (weekMap.get(m[1]) ?? new Set()).add(m[2]));
  }
  const { xp } = totals(ledger);
  return {
    lessonsDone: results.filter((r) => !r.lessonId.startsWith('review-')).length,
    lessonsBySubject: bySubject,
    correctFirstTry: results.reduce((s, r) => s + r.correctFirstTry, 0),
    correctAfterHint: results.reduce((s, r) => s + r.correctAfterHint, 0),
    perfectLessons: results.filter((r) => r.total > 0 && r.correctFirstTry === r.total).length,
    daysPracticed: new Set([...results.map((r) => r.at.slice(0, 10)), ...attempts.map((a) => a.at.slice(0, 10))]).size,
    gamesPlayed: ledger.filter((e) => e.id.startsWith('game:')).length,
    level: levelForXp(xp).level,
    rewardsBought: requests.filter((q) => q.status !== 'geweigerd').length,
    reviewDone: results.filter((r) => r.lessonId.startsWith('review-')).reduce((s, r) => s + r.total, 0),
    arabicLevel: profile?.arabicLevel ?? 0,
    weeksCompleted: [...weekMap.values()].filter((s) => s.size >= 4).length
  };
}

/** Berekent nieuw verdiende badges, trofeeën en stickers (idempotent). */
export async function refreshUnlocks(childId: string): Promise<Unlock[]> {
  const stats = await computeStats(childId);
  const db = await getDB();
  const at = new Date().toISOString();
  const want: Unlock[] = [
    ...earnedBadges(stats).map((b) => ({ id: `${childId}:${b}`, childId, itemId: b, type: 'badge' as const, at })),
    ...TROPHIES.filter((t) => t.test(stats)).map((t) => ({ id: `${childId}:${t.id}`, childId, itemId: t.id, type: 'trofee' as const, at })),
    ...STICKERS.slice(0, Math.min(STICKERS.length, Math.floor(stats.lessonsDone / 4))).map((_s, i) => ({ id: `${childId}:sticker-${i}`, childId, itemId: `sticker-${i}`, type: 'sticker' as const, at }))
  ];
  const tx = db.transaction('unlocks', 'readwrite');
  const added: Unlock[] = [];
  for (const u of want) {
    if (!(await tx.store.get(u.id))) {
      await tx.store.add(u);
      added.push(u);
    }
  }
  await tx.done;
  return added;
}

export async function dueReviewItems(childId: string): Promise<ReviewItem[]> {
  return byChild('review', childId);
}

// ---------- Ouder en beloningen ----------
const DEFAULT_REWARDS: RewardItem[] = [
  { id: 'r-sticker', title: 'Extra sticker voor je album', emoji: '🌟', price: 20, type: 'digitaal', active: true, childIds: 'all' },
  { id: 'r-wereld', title: 'Nieuwe achtergrond voor je wereld', emoji: '🎨', price: 40, type: 'digitaal', active: true, childIds: 'all' },
  { id: 'r-voorlezen', title: 'Extra voorleesverhaal', emoji: '📖', price: 60, type: 'echt', active: true, childIds: 'all' },
  { id: 'r-spel', title: 'Samen een gezelschapsspel spelen', emoji: '🎲', price: 100, type: 'echt', active: true, childIds: 'all' },
  { id: 'r-uitstap', title: 'Uitstap naar de speeltuin', emoji: '🛝', price: 200, type: 'echt', active: true, childIds: 'all' }
];

export async function getParent(): Promise<ParentSettings> {
  const db = await getDB();
  const p = await db.get('parent', 'parent');
  if (p) return p;
  const fresh: ParentSettings = { id: 'parent', failedAttempts: 0, rewards: DEFAULT_REWARDS };
  await db.put('parent', fresh);
  return fresh;
}
export async function saveParent(p: ParentSettings): Promise<void> {
  await (await getDB()).put('parent', p);
}

/** Kind vraagt een beloning aan. Munten worden pas afgeboekt bij goedkeuring. */
export async function requestReward(childId: string, reward: RewardItem): Promise<RewardRequest | 'te-weinig'> {
  const { coins } = await balances(childId);
  const pending = (await byChild('requests', childId)).filter((r) => r.status === 'aangevraagd').reduce((s, r) => s + r.price, 0);
  if (coins - pending < reward.price) return 'te-weinig';
  const req: RewardRequest = { id: uid(), childId, rewardId: reward.id, title: reward.title, price: reward.price, status: 'aangevraagd', at: new Date().toISOString() };
  await (await getDB()).put('requests', req);
  return req;
}

export async function decideRequest(id: string, approve: boolean): Promise<void> {
  const db = await getDB();
  const req = await db.get('requests', id);
  if (!req || req.status !== 'aangevraagd') return;
  const at = new Date().toISOString();
  if (approve) {
    const { coins } = await balances(req.childId);
    if (coins < req.price) throw new Error('Niet genoeg munten');
    // munten afboeken: XP blijft ongemoeid
    await addLedger([{ id: `spend:${req.id}`, childId: req.childId, kind: 'coins', amount: -req.price, reason: `Beloning: ${req.title}`, at }]);
  }
  await db.put('requests', { ...req, status: approve ? 'goedgekeurd' : 'geweigerd', decidedAt: at });
  await refreshUnlocks(req.childId);
}

// ---------- Back-up, herstel en verwijderen ----------
export interface Backup {
  app: 'mijn-leeravontuur';
  version: 3;
  dbVersion: number;
  exportedAt: string;
  profiles: ChildProfile[];
  data: Record<(typeof CHILD_STORES)[number], unknown[]>;
  parent: ParentSettings | null;
}

export async function exportBackup(): Promise<Backup> {
  const db = await getDB();
  const data = {} as Backup['data'];
  for (const s of CHILD_STORES) data[s] = await db.getAll(s);
  const parent = (await db.get('parent', 'parent')) ?? null;
  return { app: 'mijn-leeravontuur', version: 3, dbVersion: DB_VERSION, exportedAt: new Date().toISOString(), profiles: await listProfiles(), data, parent };
}

export function validateBackup(x: unknown): x is Backup {
  if (!x || typeof x !== 'object') return false;
  const b = x as Partial<Backup>;
  if (b.app !== 'mijn-leeravontuur' || !Array.isArray(b.profiles) || !b.data || typeof b.data !== 'object') return false;
  for (const s of CHILD_STORES) if (!Array.isArray((b.data as Record<string, unknown>)[s])) return false;
  return b.profiles.every((p) => p && typeof p.id === 'string' && typeof p.name === 'string' && (p.grade === 2 || p.grade === 3));
}

/** Herstelt een back-up. Bestaande records met dezelfde id worden overschreven. */
export async function restoreBackup(b: Backup, mode: 'samenvoegen' | 'vervangen'): Promise<void> {
  if (!validateBackup(b)) throw new Error('Dit bestand is geen geldige back-up van Mijn Leeravontuur.');
  const db = await getDB();
  const stores = ['profiles', 'parent', ...CHILD_STORES] as const;
  const tx = db.transaction([...stores], 'readwrite');
  if (mode === 'vervangen') for (const s of stores) await tx.objectStore(s).clear();
  for (const p of b.profiles) await tx.objectStore('profiles').put(migrateProfile(p));
  for (const s of CHILD_STORES) for (const rec of b.data[s]) await tx.objectStore(s).put(rec as never);
  if (b.parent) await tx.objectStore('parent').put(b.parent);
  await tx.done;
}

export async function deleteChild(childId: string): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['profiles', ...CHILD_STORES], 'readwrite');
  for (const s of CHILD_STORES) {
    const keys = await tx.objectStore(s).index('byChild').getAllKeys(childId);
    for (const k of keys) await tx.objectStore(s).delete(k);
  }
  await tx.objectStore('profiles').delete(childId);
  await tx.done;
}

export async function deleteEverything(): Promise<void> {
  const db = await getDB();
  const stores = ['profiles', 'parent', 'meta', ...CHILD_STORES] as const;
  const tx = db.transaction([...stores], 'readwrite');
  for (const s of stores) await tx.objectStore(s).clear();
  await tx.done;
}
