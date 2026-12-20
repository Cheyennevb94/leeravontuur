import { getDB, CHILD_STORES, DB_VERSION, HW_STORES, HW_BACKUP_STORES, type Unlock } from './db';
import { defaultSupport, sanitizeSupport } from '../domain/support';
import type { Attempt, ChildProfile, LedgerEntry, LessonResult, ParentSettings, ReviewItem, RewardItem, RewardRequest } from '../domain/types';
import { earnedBadges, lessonAwards, levelForXp, totals, TROPHIES, STICKERS, type Stats } from '../domain/gamification';
import { updateReview } from '../domain/adaptive';
import { migrateProfile, PROFILE_SCHEMA_VERSION } from './migrations';
import { uid } from '../domain/rng';
import { isGrade } from '../domain/grades';
import { childReportRange } from '../homework/reportRepo';

import { localDay } from '../domain/dates';
import { sanitizeLook } from '../domain/avatar';
const today = () => localDay();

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
  const next = { ...p, schemaVersion: PROFILE_SCHEMA_VERSION, updatedAt: new Date().toISOString() };
  // Leerjaarwissel: geschiedenis bijhouden, resultaten blijven bewaard.
  if (prev && prev.grade !== p.grade) next.gradeHistory = [...prev.gradeHistory, { grade: p.grade, from: today() }];
  await (await getDB()).put('profiles', next);
}

/**
 * Wijzigt enkele velden van een profiel in één transactie, op basis van de
 * actuele versie in de database (geen verouderde kopie uit het scherm).
 */
export async function patchProfile(id: string, patch: (p: ChildProfile) => Partial<ChildProfile>): Promise<ChildProfile | undefined> {
  const db = await getDB();
  const tx = db.transaction('profiles', 'readwrite');
  const raw = await tx.store.get(id);
  if (!raw) { await tx.done; return undefined; }
  const cur = migrateProfile(raw);
  const next = { ...cur, ...patch(cur), id: cur.id, grade: cur.grade, schemaVersion: PROFILE_SCHEMA_VERSION, updatedAt: new Date().toISOString() };
  await tx.store.put(next);
  await tx.done;
  return next;
}

export function newProfile(input: Pick<ChildProfile, 'name' | 'age' | 'grade' | 'avatar' | 'favoriteColors' | 'favoriteThemes' | 'theme' | 'arabicLevel' | 'arabicEnabled'> & { practiceMode?: ChildProfile['practiceMode'] }): ChildProfile {
  return {
    id: uid(),
    practiceMode: 'normaal',
    ...input,
    a11y: { largeText: false, highContrast: false, reducedMotion: false, simpleScreens: false, readAloud: true, darkMode: false },
    support: defaultSupport(),
    dailyMinutesGoal: 15,
    programStart: today(),
    pausedWeeks: [],
    weekMode: 'schooljaar',
    schoolDays: [],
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
  for (const e of entries) {
    if (e.kind === 'xp' && e.amount < 0) throw new Error('XP kan niet dalen');
    if (!Number.isFinite(e.amount)) throw new Error('Ongeldig bedrag');
  }
  const db = await getDB();
  const tx = db.transaction('ledger', 'readwrite');
  const added: LedgerEntry[] = [];
  for (const e of entries) {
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

/**
 * Bewaart een poging (put: zelfde id = overschrijven, nooit dubbel).
 * `review: false` voor de dagelijkse sessie: die heeft een eigen herhaaldoos (leermotor);
 * haar vragen horen niet bij een les en kunnen niet als herhaalles opgevraagd worden.
 */
export async function recordAttempt(a: Attempt, opts: { review?: boolean } = {}): Promise<void> {
  const db = await getDB();
  if (opts.review === false) {
    await db.put('attempts', a);
    return;
  }
  const tx = db.transaction(['attempts', 'review'], 'readwrite');
  await tx.objectStore('attempts').put(a);
  const prev = await tx.objectStore('review').get(`${a.childId}:${a.questionId}`);
  const next = updateReview(prev, a, today());
  if (next) await tx.objectStore('review').put({ ...next, updatedAt: a.at });
  await tx.done;
}

export async function saveResult(r: LessonResult, opts: { challengeBonus?: boolean } = {}): Promise<{ awarded: LedgerEntry[]; newUnlocks: Unlock[] }> {
  const db = await getDB();
  const prevResults = (await byChild('results', r.childId)).filter((x) => x.lessonId === r.lessonId && x.id !== r.id);
  const best = prevResults.length ? Math.max(...prevResults.map((x) => x.correctFirstTry)) : null;
  const entries = r.total === 0 ? [] : lessonAwards({ childId: r.childId, lessonId: r.lessonId, sessionId: r.sessionId, result: r, previousBestFirstTry: best, day: localDay(new Date(r.at)), at: r.at, challengeBonus: opts.challengeBonus });
  // Resultaat en beloningen in één transactie: alles of niets.
  const tx = db.transaction(['results', 'ledger'], 'readwrite');
  const awarded: LedgerEntry[] = [];
  if (!(await tx.objectStore('results').get(r.id))) await tx.objectStore('results').put(r);
  for (const e of entries) {
    if (!(await tx.objectStore('ledger').get(e.id))) {
      await tx.objectStore('ledger').add(e);
      awarded.push(e);
    }
  }
  await tx.done;
  const newUnlocks = await refreshUnlocks(r.childId);
  return { awarded, newUnlocks };
}

export async function recordGamePlayed(childId: string, game: string, sessionId: string, coins: number): Promise<LedgerEntry[]> {
  const at = new Date().toISOString();
  const added = await addLedger([
    { id: `game:${childId}:${game}:${sessionId}`, childId, kind: 'xp', amount: 10, reason: `Spel: ${game}`, at },
    { id: `gamecoins:${childId}:${game}:${localDay()}`, childId, kind: 'coins', amount: coins, reason: `Spel: ${game}`, at }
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
  const perfect = new Set<string>();
  for (const r of results) {
    if (r.lessonId.startsWith('review-')) continue;
    if (!doneLessons.has(r.lessonId)) bySubject[r.subject]++;
    doneLessons.add(r.lessonId);
    if (r.total > 0 && r.correctFirstTry === r.total) perfect.add(r.lessonId);
  }
  const weekMap = new Map<string, Set<string>>();
  for (const id of doneLessons) {
    const m = /^(g[1-6]-w\d+)-l(\d)$/.exec(id);
    if (m) weekMap.set(m[1], (weekMap.get(m[1]) ?? new Set()).add(m[2]));
  }
  const { xp } = totals(ledger);
  return {
    // verschillende lessen: één les 100 keer herhalen telt als één les
    lessonsDone: doneLessons.size,
    lessonsBySubject: bySubject,
    correctFirstTry: results.reduce((s, r) => s + r.correctFirstTry, 0),
    correctAfterHint: results.reduce((s, r) => s + r.correctAfterHint, 0),
    correctAfterRetry: results.reduce((s, r) => s + (r.correctAfterRetry ?? 0), 0),
    improvedLessons: improvedLessonCount(results),
    perfectLessons: perfect.size,
    daysPracticed: new Set([...results.map((r) => localDay(new Date(r.at))), ...attempts.map((a) => localDay(new Date(a.at)))]).size,
    gamesPlayed: ledger.filter((e) => e.id.startsWith('game:')).length,
    level: levelForXp(xp).level,
    rewardsBought: requests.filter((q) => q.status === 'goedgekeurd').length,
    reviewDone: results.filter((r) => r.lessonId.startsWith('review-')).reduce((s, r) => s + r.total, 0),
    arabicLevel: profile?.arabicLevel ?? 0,
    weeksCompleted: [...weekMap.values()].filter((s) => s.size >= 4).length
  };
}

/** Aantal lessen waarbij een latere poging méér vragen in één keer juist had dan alle eerdere. */
export function improvedLessonCount(results: LessonResult[]): number {
  const by = new Map<string, LessonResult[]>();
  for (const r of results) if (!r.lessonId.startsWith('review-')) by.set(r.lessonId, [...(by.get(r.lessonId) ?? []), r]);
  let n = 0;
  for (const list of by.values()) {
    const sorted = list.slice().sort((a, b) => a.at.localeCompare(b.at));
    let best = -1;
    let improved = false;
    for (const r of sorted) {
      if (best >= 0 && r.correctFirstTry > best) improved = true;
      best = Math.max(best, r.correctFirstTry);
    }
    if (improved) n++;
  }
  return n;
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
  const open = (await byChild('requests', childId)).filter((r) => r.status === 'aangevraagd');
  const same = open.find((r) => r.rewardId === reward.id);
  if (same) return same; // dubbel klikken maakt geen tweede aanvraag
  const pending = open.reduce((s, r) => s + r.price, 0);
  if (coins - pending < reward.price) return 'te-weinig';
  const req: RewardRequest = { id: uid(), childId, rewardId: reward.id, title: reward.title, price: reward.price, status: 'aangevraagd', at: new Date().toISOString() };
  await (await getDB()).put('requests', req);
  return req;
}

export async function decideRequest(id: string, approve: boolean): Promise<void> {
  const db = await getDB();
  const at = new Date().toISOString();
  // Eén transactie: status en afboeking samen, dubbel klikken doet niets extra.
  const tx = db.transaction(['requests', 'ledger'], 'readwrite');
  const req = await tx.objectStore('requests').get(id);
  if (!req || req.status !== 'aangevraagd') {
    await tx.done;
    return;
  }
  if (approve) {
    const entries = await tx.objectStore('ledger').index('byChild').getAll(req.childId);
    const { coins } = totals(entries);
    if (coins < req.price) {
      tx.abort();
      await tx.done.catch(() => undefined);
      throw new Error('Niet genoeg munten');
    }
    // munten afboeken: XP blijft ongemoeid
    const spend: LedgerEntry = { id: `spend:${req.id}`, childId: req.childId, kind: 'coins', amount: -req.price, reason: `Beloning: ${req.title}`, at };
    if (!(await tx.objectStore('ledger').get(spend.id))) await tx.objectStore('ledger').add(spend);
  }
  await tx.objectStore('requests').put({ ...req, status: approve ? 'goedgekeurd' : 'geweigerd', decidedAt: at });
  await tx.done;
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
  /** 4.0: huiswerk, dictee, spelling (optioneel; ontbreekt in oudere back-ups). Nooit foto's. */
  homework?: Partial<Record<(typeof HW_BACKUP_STORES)[number], unknown[]>>;
  /** 7.0: nagekeken schoolrapporten (store 'meta', sleutel schoolrapport:…). Nooit foto's. */
  reports?: { key: string; value: unknown }[];
  /** Ouderportaal: eigen oefeningen en dagdoel (store 'meta', sleutel ouderportaal:…). */
  portal?: { key: string; value: unknown }[];
}

export async function exportBackup(): Promise<Backup> {
  const db = await getDB();
  const data = {} as Backup['data'];
  for (const s of CHILD_STORES) data[s] = await db.getAll(s);
  const p = (await db.get('parent', 'parent')) ?? null;
  // Pincode-gegevens gaan nooit mee in een back-up (kort pincode is offline te kraken).
  const parent = p ? { id: p.id, failedAttempts: 0, rewards: p.rewards } : null;
  const homework: NonNullable<Backup['homework']> = {};
  for (const s of HW_BACKUP_STORES) homework[s] = await db.getAll(s);
  const reports = (await db.getAll('meta', IDBKeyRange.bound('schoolrapport:', 'schoolrapport:\uffff'))) as { key: string; value: unknown }[];
  const portal = (await db.getAll('meta', IDBKeyRange.bound('ouderportaal:', 'ouderportaal:\uffff'))) as { key: string; value: unknown }[];
  return { app: 'mijn-leeravontuur', version: 3, dbVersion: DB_VERSION, exportedAt: new Date().toISOString(), profiles: await listProfiles(), data, parent, homework, reports, portal };
}

/**
 * 7.0: bewaart vóór de eerste synchronisatie een volledige lokale back-up in de
 * app (meta-store). Wordt nooit overschreven: de eerste blijft bewaard.
 */
export async function keepSafetyBackup(key = 'backup-voor-sync'): Promise<boolean> {
  const db = await getDB();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const meta = db as any;
  if (await meta.get('meta', key)) return false;
  await meta.put('meta', { key, at: new Date().toISOString(), backup: await exportBackup() });
  return true;
}

const isStr = (v: unknown) => typeof v === 'string' && v.length > 0 && v.length < 300;

export function validateBackup(x: unknown): x is Backup {
  if (!x || typeof x !== 'object') return false;
  const b = x as Partial<Backup>;
  if (b.app !== 'mijn-leeravontuur' || !Array.isArray(b.profiles) || !b.data || typeof b.data !== 'object') return false;
  if (typeof b.version === 'number' && b.version > 3) return false;
  if (typeof b.dbVersion === 'number' && b.dbVersion > DB_VERSION) return false;
  for (const s of CHILD_STORES) if (!Array.isArray((b.data as Record<string, unknown>)[s])) return false;
  if (!b.profiles.every((p) => p && isStr(p.id) && typeof p.name === 'string' && p.name.length <= 40 && isGrade(p.grade))) return false;
  const ids = new Set(b.profiles.map((p) => p.id));
  for (const s of CHILD_STORES) {
    for (const rec of (b.data as Record<string, unknown[]>)[s]) {
      const r = rec as Record<string, unknown>;
      if (!r || !isStr(r.id) || !isStr(r.childId) || !ids.has(r.childId as string)) return false;
    }
  }
  for (const e of b.data.ledger as Record<string, unknown>[]) {
    if ((e.kind !== 'xp' && e.kind !== 'coins') || typeof e.amount !== 'number' || !Number.isFinite(e.amount)) return false;
    if (e.kind === 'xp' && e.amount < 0) return false;
  }
  if (b.parent && !Array.isArray((b.parent as ParentSettings).rewards)) return false;
  if (b.homework !== undefined) {
    if (!b.homework || typeof b.homework !== 'object') return false;
    for (const [k, arr] of Object.entries(b.homework)) {
      if (!(HW_BACKUP_STORES as readonly string[]).includes(k) || !Array.isArray(arr)) return false;
      for (const rec of arr) {
        const r = rec as Record<string, unknown>;
        if (!r || !isStr(r.id) || !isStr(r.childId)) return false;
        if (!ids.has(r.childId as string) && !(k === 'aiUsage' && r.childId === 'gezin')) return false;
      }
    }
  }
  return true;
}

/** Herstelt een back-up. Bestaande records met dezelfde id worden overschreven. */
export async function restoreBackup(b: Backup, mode: 'samenvoegen' | 'vervangen'): Promise<void> {
  if (!validateBackup(b)) throw new Error('Dit bestand is geen geldige back-up van Mijn Leeravontuur.');
  // Vóór vervangen: altijd een verse veiligheidskopie onder een eigen sleutel.
  if (mode === 'vervangen') {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await ((await getDB()) as any).put('meta', { key: 'backup-voor-herstel', at: new Date().toISOString(), backup: await exportBackup() });
  }
  const db = await getDB();
  const stores = ['profiles', 'parent', ...CHILD_STORES, ...HW_BACKUP_STORES] as const;
  const tx = db.transaction([...stores, 'scans' as const, 'meta' as const], 'readwrite');
  // Ouderinstellingen (pincode) eerst lezen: de parent-store wordt nooit gewist.
  const cur = await tx.objectStore('parent').get('parent');
  if (mode === 'vervangen') {
    for (const s of stores) if (s !== 'parent') await tx.objectStore(s).clear();
    await tx.objectStore('scans').clear();
  }
  // Samenvoegen: een oudere versie uit de back-up overschrijft nooit een nieuwere op dit toestel.
  const ver = (r: unknown) => { const o = r as Record<string, unknown> | undefined; const v = o?.updatedAt ?? o?.decidedAt ?? o?.at ?? o?.createdAt; return typeof v === 'string' ? v : ''; };
  const putNewer = async (store: string, rec: unknown) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const os = (tx as any).objectStore(store);
    if (mode === 'samenvoegen') {
      const key = os.keyPath && typeof os.keyPath === 'string' ? (rec as Record<string, unknown>)[os.keyPath] : undefined;
      const cur = key !== undefined ? await os.get(key) : undefined;
      if (cur && ver(cur) >= ver(rec)) return;
    }
    await os.put(rec);
  };
  for (const p of b.profiles) await putNewer('profiles', sanitizeProfile(migrateProfile(p)));
  for (const s of CHILD_STORES) for (const rec of b.data[s]) await putNewer(s, rec);
  for (const s of HW_BACKUP_STORES) for (const rec of b.homework?.[s] ?? []) await putNewer(s, rec);
  // 7.0: schoolrapporten, enkel geldige sleutels van kinderen uit deze back-up.
  const kids = new Set(b.profiles.map((p) => p.id));
  for (const r of Array.isArray(b.reports) ? b.reports : []) {
    const m = typeof r?.key === 'string' ? /^schoolrapport:([^:]+):[^:]{1,80}$/.exec(r.key) : null;
    if (m && kids.has(m[1]) && r.value && typeof r.value === 'object') await tx.objectStore('meta').put({ key: r.key, value: r.value });
  }
  // Ouderportaal: eigen oefeningen en dagdoel, enkel geldige sleutels van kinderen uit deze back-up.
  for (const r of Array.isArray(b.portal) ? b.portal : []) {
    const m = typeof r?.key === 'string' ? /^ouderportaal:([^:]{1,80}):(dagdoel|oefening:[^:]{1,80})$/.exec(r.key) : null;
    if (m && kids.has(m[1]) && r.value && typeof r.value === 'object') await tx.objectStore('meta').put({ key: r.key, value: r.value });
  }
  // Pincode blijft altijd die van dit toestel; enkel de beloningenlijst wordt overgenomen.
  if (b.parent) {
    const rewards = mode === 'vervangen' || !cur ? b.parent.rewards : [...cur.rewards, ...b.parent.rewards.filter((r) => !cur.rewards.some((c) => c.id === r.id))];
    await tx.objectStore('parent').put({ ...(cur ?? { id: 'parent', failedAttempts: 0 }), id: 'parent', rewards } as ParentSettings);
  }
  await tx.done;
  // Synchronisatie opnieuw volledig laten vergelijken: herstelde (oudere) records gaan zo toch
  // mee naar de cloud, en nieuwere cloudgegevens komen terug binnen (nieuwste wint).
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const k = localStorage.key(i);
    if (k && /^lv-sync-(push|pull|ledger)(:|$)/.test(k)) localStorage.removeItem(k);
  }
}

export async function deleteChild(childId: string): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['profiles', 'meta', ...CHILD_STORES, ...HW_STORES], 'readwrite');
  for (const s of [...CHILD_STORES, ...HW_STORES]) {
    const keys = await tx.objectStore(s).index('byChild').getAllKeys(childId);
    for (const k of keys) await tx.objectStore(s).delete(k);
  }
  // Fase 7: schoolrapporten van dit kind (store 'meta', sleutel schoolrapport:<kind>:…).
  await tx.objectStore('meta').delete(childReportRange(childId));
  // Ouderportaal: eigen oefeningen en dagdoel van dit kind (sleutel ouderportaal:<kind>:…).
  await tx.objectStore('meta').delete(IDBKeyRange.bound(`ouderportaal:${childId}:`, `ouderportaal:${childId}:\uffff`));
  // Inclusief 8/12: voortgang van het lees- en spellingatelier (sleutel atelier:<kind>:…).
  await tx.objectStore('meta').delete(IDBKeyRange.bound(`atelier:${childId}:`, `atelier:${childId}:\uffff`));
  // Leermotor (dagelijkse oefensessies, sleutel leermotor:<kind>:…).
  await tx.objectStore('meta').delete(IDBKeyRange.bound(`leermotor:${childId}:`, `leermotor:${childId}:\uffff`));
  // 7.0: de eenmalige veiligheidskopie (vóór sync) mag dit kind ook niet meer bevatten.
  const safety = (await tx.objectStore('meta').get('backup-voor-sync')) as { key: string; backup?: Record<string, unknown> } | undefined;
  if (safety?.backup) {
    const b = safety.backup as Record<string, unknown>;
    const strip = (v: unknown) => (Array.isArray(v) ? v.filter((x) => !(x && typeof x === 'object' && ((x as { childId?: string }).childId === childId || (x as { id?: string; name?: string; grade?: unknown }).id === childId && 'grade' in (x as object)))) : v);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (tx.objectStore('meta') as any).put({ ...safety, backup: Object.fromEntries(Object.entries(b).map(([k, v]) => [k, strip(v)])) });
  }
  await tx.objectStore('profiles').delete(childId);
  await tx.done;
  const p = await getParent();
  await saveParent({ ...p, rewards: p.rewards.map((r) => (r.childIds === 'all' ? r : { ...r, childIds: r.childIds.filter((c) => c !== childId) })).map((r) => (r.childIds !== 'all' && r.childIds.length === 0 ? { ...r, childIds: 'all' as const } : r)) });
}

/** Vult ontbrekende velden aan zodat een (oude of beschadigde) back-up de app niet breekt. */
function sanitizeParts(x: unknown): ChildProfile['avatar']['parts'] {
  if (!x || typeof x !== 'object') return undefined;
  const o = x as Record<string, unknown>;
  const n = (v: unknown, max: number) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < max ? (v as number) : 0);
  return { ...safeExtras(o, ['skin', 'hair', 'hairColor', 'shirt', 'eyes']), skin: n(o.skin, 5), hair: n(o.hair, 8), hairColor: n(o.hairColor, 6), shirt: n(o.shirt, 8), eyes: n(o.eyes, 3) } as ChildProfile['avatar']['parts'];
}

/**
 * Audit 8/12: nieuwe avatarvelden (bv. van de 3D-avatarstudio) mogen niet
 * verdwijnen bij synchronisatie of herstel. We laten onbekende velden door,
 * maar enkel als eenvoudige, kleine JSON-waarden (tekst, getal, ja/nee, korte
 * lijsten en één niveau objecten). Gekende velden worden hierna apart gecontroleerd.
 */
const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
function safeValue(v: unknown, depth: number): unknown {
  if (typeof v === 'string') return v.length <= 200 ? v : undefined;
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
  if (typeof v === 'boolean') return v;
  if (Array.isArray(v)) return v.length <= 50 ? v.map((x) => safeValue(x, depth + 1)).filter((x) => x !== undefined) : undefined;
  if (v && typeof v === 'object' && depth < 2 && Object.getPrototypeOf(v) === Object.prototype) return safeExtras(v as Record<string, unknown>, [], depth + 1);
  return undefined;
}
export function safeExtras(o: Record<string, unknown>, known: string[], depth = 0): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o).slice(0, 40)) {
    if (known.includes(k) || BAD_KEYS.has(k) || k.length > 40) continue;
    const sv = safeValue(v, depth);
    if (sv !== undefined) out[k] = sv;
  }
  return out;
}

export function sanitizeProfile(p: ChildProfile): ChildProfile {
  const a11y = { largeText: false, highContrast: false, reducedMotion: false, simpleScreens: false, readAloud: true, darkMode: false, ...(typeof p.a11y === 'object' ? p.a11y : {}) };
  return {
    ...p,
    a11y,
    // Deel 4: persoonlijke leerondersteuning, strikt gecontroleerd (onbekend → standaard).
    support: sanitizeSupport(p.support),
    avatar: p.avatar && typeof p.avatar.emoji === 'string'
      ? {
          ...(safeExtras(p.avatar as unknown as Record<string, unknown>, ['kind', 'emoji', 'accessories', 'parts', 'look', 'style']) as Partial<ChildProfile['avatar']>),
          kind: p.avatar.kind === 'jongen' || p.avatar.kind === 'meisje' ? p.avatar.kind : 'eigen',
          emoji: p.avatar.emoji.slice(0, 8),
          accessories: Array.isArray(p.avatar.accessories) ? p.avatar.accessories.filter((a): a is string => typeof a === 'string' && a.length <= 20).slice(0, 5) : [],
          parts: sanitizeParts(p.avatar.parts),
          // 8.0: volledig uiterlijk; ongeldige waarden → veilige standaard, geen look → weggelaten.
          ...((look) => (look ? { look } : {}))(sanitizeLook(p.avatar.look)),
          // Herontwerp 13/12: gekozen avatarstijl (enkel gekende waarden; anders de klassieke figuur).
          ...(p.avatar.style === 'held' || p.avatar.style === 'verhaal' || p.avatar.style === 'cartoon' || p.avatar.style === 'fantasie' ? { style: p.avatar.style } : {})
        }
      : { kind: 'eigen', emoji: '🙂', accessories: [] },
    pausedWeeks: Array.isArray(p.pausedWeeks) ? p.pausedWeeks.filter((n) => Number.isInteger(n)) : [],
    favoriteThemes: Array.isArray(p.favoriteThemes) ? p.favoriteThemes : [],
    favoriteColors: Array.isArray(p.favoriteColors) ? p.favoriteColors : [],
    gradeHistory: Array.isArray(p.gradeHistory) ? p.gradeHistory : [{ grade: p.grade, from: localDay() }],
    programStart: /^\d{4}-\d{2}-\d{2}$/.test(p.programStart) ? p.programStart : localDay(),
    arabicLevel: Number.isInteger(p.arabicLevel) && p.arabicLevel >= 0 && p.arabicLevel <= 14 ? p.arabicLevel : 0,
    practiceMode: p.practiceMode === 'rustig' || p.practiceMode === 'uitdaging' ? p.practiceMode : 'normaal',
    plan: p.plan && Array.isArray(p.plan.lessonDays) && Array.isArray(p.plan.arabicDays)
      ? { lessonDays: p.plan.lessonDays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6), arabicDays: p.plan.arabicDays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6) }
      : undefined,
    stickerBoard: p.stickerBoard && typeof p.stickerBoard === 'object'
      ? Object.fromEntries(Object.entries(p.stickerBoard).filter(([k, v]) => /^\d+$/.test(k) && Number(k) < 12 && Number.isInteger(v)).map(([k, v]) => [Number(k), v]))
      : undefined
  };
}

export async function deleteEverything(): Promise<void> {
  const db = await getDB();
  const stores = ['profiles', 'parent', 'meta', ...CHILD_STORES, ...HW_STORES] as const;
  const tx = db.transaction([...stores], 'readwrite');
  for (const s of stores) await tx.objectStore(s).clear();
  await tx.done;
}

/**
 * Digitaal accessoire kopen met munten (geen echt geld). Idempotent: een
 * accessoire kan maar één keer gekocht worden. Munten die al gereserveerd zijn
 * voor openstaande aanvragen tellen niet mee. XP verandert nooit.
 */
export async function buyAccessory(childId: string, itemId: string, price: number, title: string): Promise<'gekocht' | 'al-van-jou' | 'te-weinig'> {
  if (!Number.isInteger(price) || price <= 0) throw new Error('Ongeldige prijs');
  const db = await getDB();
  const pending = (await byChild('requests', childId)).filter((r) => r.status === 'aangevraagd').reduce((s, r) => s + r.price, 0);
  const tx = db.transaction(['ledger', 'unlocks'], 'readwrite');
  const unlockId = `${childId}:acc-${itemId}`;
  if (await tx.objectStore('unlocks').get(unlockId)) {
    await tx.done;
    return 'al-van-jou';
  }
  const { coins } = totals(await tx.objectStore('ledger').index('byChild').getAll(childId));
  if (coins - pending < price) {
    await tx.done;
    return 'te-weinig';
  }
  const at = new Date().toISOString();
  await tx.objectStore('ledger').add({ id: `spend:acc:${childId}:${itemId}`, childId, kind: 'coins', amount: -price, reason: `Accessoire: ${title}`, at });
  await tx.objectStore('unlocks').add({ id: unlockId, childId, itemId: `acc-${itemId}`, type: 'accessoire', at });
  await tx.done;
  return 'gekocht';
}
