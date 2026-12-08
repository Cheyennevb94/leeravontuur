// 7.0: volledige synchronisatie van kindgegevens tussen toestellen.
//
// Regels (zie CLOUD_SYNC.md):
// 1. Onveranderbare records (pogingen, lesresultaten, ontgrendelingen,
//    dictees, leessessies) hebben een vaste id: zelfde id = zelfde gebeurtenis.
//    Ze worden enkel toegevoegd, nooit overschreven of gewist.
// 2. Veranderbare records (profiel, herhaling, spelling) dragen een versie
//    (laatste wijziging). Enkel een NIEUWERE versie vervangt een oudere,
//    lokaal én op de server (trigger). Een lege of oude cloud overschrijft dus
//    nooit lokale voortgang.
// 3. XP en munten zijn een grootboek met vaste ids (ledger_entries): optellen
//    van dezelfde boekingen geeft overal hetzelfde saldo, nooit dubbel.
// 4. Er wordt nooit iets lokaal gewist door een synchronisatie.
import { isGrade } from '../domain/grades';
import { sanitizeProfile } from '../db/repo';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getDB } from '../db/db';
import { migrateProfile } from '../db/migrations';
import type { ChildProfile, LedgerEntry } from '../domain/types';

export const SYNC_STORES = ['profile', 'attempts', 'results', 'review', 'unlocks', 'spelling', 'dictations', 'reading'] as const;
export type SyncStore = (typeof SYNC_STORES)[number];
export const IMMUTABLE: Record<SyncStore, boolean> = { profile: false, attempts: true, results: true, review: false, unlocks: true, spelling: false, dictations: true, reading: true };
/** Naam van de lokale IndexedDB-store. */
const LOCAL: Record<SyncStore, string> = { profile: 'profiles', attempts: 'attempts', results: 'results', review: 'review', unlocks: 'unlocks', spelling: 'spelling', dictations: 'dictations', reading: 'reading' };

type Rec = Record<string, unknown> & { id: string };
export interface CloudRecord { family_id?: string; child_id: string; store: SyncStore; id: string; payload: Rec; immutable: boolean; updated_at: string; synced_at?: string }

const EPOCH = '1970-01-01T00:00:00.000Z';
const iso = (v: unknown) => (typeof v === 'string' && !isNaN(Date.parse(v)) ? new Date(v).toISOString() : undefined);

/** Een toestel met een verkeerde klok mag geen versie ver in de toekomst schrijven. */
export function clampFuture(v: string, now = Date.now()): string {
  const max = new Date(now + 5 * 60_000).toISOString();
  return v > max ? max : v;
}

/** Versie (laatste wijziging) van een lokaal record. */
export function versionOf(store: SyncStore, r: Rec): string {
  switch (store) {
    case 'profile': return iso(r.updatedAt) ?? iso(r.createdAt) ?? EPOCH;
    case 'review': return iso(r.updatedAt) ?? EPOCH;
    case 'spelling': {
      if (iso(r.updatedAt)) return iso(r.updatedAt)!;
      const h = (r.history as { at: string }[] | undefined) ?? [];
      return h.reduce((m, x) => { const v = iso(x.at); return v && v > m ? v : m; }, EPOCH);
    }
    default: return iso(r.at) ?? EPOCH;
  }
}

/** Moet een record uit de cloud lokaal toegepast worden? */
export function shouldApply(store: SyncStore, local: Rec | undefined, remoteUpdatedAt: string): boolean {
  if (!local) return true;
  if (IMMUTABLE[store]) return false;
  return new Date(remoteUpdatedAt).toISOString() > versionOf(store, local);
}

export function childIdOf(store: SyncStore, r: Rec): string {
  return store === 'profile' ? r.id : String(r.childId ?? '');
}

export function toCloudRecord(store: SyncStore, r: Rec, familyId: string): CloudRecord {
  // 7.0: het levensbeschouwelijk vak is een gevoelig gegeven (AVG art. 9) en blijft op het toestel.
  const payload = store === 'profile' ? (({ schoolCourse: _sc, ...rest }) => rest)(r as Rec & { schoolCourse?: unknown }) as Rec : r;
  return { family_id: familyId, child_id: childIdOf(store, r), store, id: r.id.slice(0, 300), payload, immutable: IMMUTABLE[store], updated_at: clampFuture(versionOf(store, r)) };
}

/** Controleert een record uit de cloud vóór het lokaal bewaard wordt. */
export function validRemote(c: Partial<CloudRecord>): c is CloudRecord {
  if (!c || typeof c.id !== 'string' || !c.id || typeof c.child_id !== 'string' || !c.child_id) return false;
  if (!SYNC_STORES.includes(c.store as SyncStore)) return false;
  const p = c.payload as Rec | undefined;
  if (!p || typeof p !== 'object' || p.id !== c.id) return false;
  if (c.store === 'profile') return p.id === c.child_id && typeof p.name === 'string' && (p.name as string).length <= 40 && isGrade(p.grade);
  return p.childId === c.child_id;
}

// ---------- Lokale toegang ----------
async function localAll(store: SyncStore, childId: string): Promise<Rec[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = (await getDB()) as any;
  if (store === 'profile') { const p = await db.get('profiles', childId); return p ? [p] : []; }
  return db.getAllFromIndex(LOCAL[store], 'byChild', childId);
}
async function localGet(store: SyncStore, id: string): Promise<Rec | undefined> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return ((await getDB()) as any).get(LOCAL[store], id);
}
async function localPut(store: SyncStore, r: Rec): Promise<boolean> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = (await getDB()) as any;
  if (store === 'profile') {
    // Vergelijken en schrijven in één transactie: een lokale wijziging die net
    // gebeurde, wordt nooit overschreven door een oudere cloudversie.
    const tx = db.transaction('profiles', 'readwrite');
    const old = (await tx.store.get(r.id)) as ChildProfile | undefined;
    if (old && !shouldApply('profile', old as unknown as Rec, versionOf('profile', r))) { await tx.done; return false; }
    // Lokale-only velden (levensbeschouwelijk vak) nooit overschrijven met cloudgegevens.
    const { schoolCourse: _ignored, ...incoming } = r as Rec & { schoolCourse?: unknown };
    await tx.store.put(sanitizeProfile(migrateProfile({ ...incoming, ...(old?.schoolCourse ? { schoolCourse: old.schoolCourse } : {}) } as unknown as ChildProfile)));
    await tx.done;
    return true;
  }
  await db.put(LOCAL[store], r);
  return true;
}

// Watermerken horen bij één gezin: na wissen of een ander gezin begint alles opnieuw.
const WM_PUSH = (f: string, c: string) => `lv-sync-push:${f}:${c}`;
const WM_PULL = (f: string) => `lv-sync-pull:${f}`;
const WM_LEDGER = (f: string) => `lv-sync-ledger:${f}`;
/** Marge voor gelijktijdige toestellen en trage transacties: liever iets dubbel bekijken (idempotent) dan iets missen. */
const OVERLAP_MS = 5 * 60_000;
const minus = (isoTime: string, ms: number) => (isoTime <= EPOCH ? EPOCH : new Date(Math.max(0, Date.parse(isoTime) - ms)).toISOString());

export interface FullSyncReport { pushed: number; pulled: number; newChildren: string[] }

/** Verstuurt alle lokale wijzigingen van één kind sinds de vorige keer. */
export async function pushChild(sb: SupabaseClient, familyId: string, childId: string): Promise<number> {
  const since = minus(localStorage.getItem(WM_PUSH(familyId, childId)) ?? EPOCH, 60_000);
  const startedAt = new Date().toISOString();
  let n = 0;
  for (const store of SYNC_STORES) {
    const rows = (await localAll(store, childId)).filter((r) => versionOf(store, r) >= since).map((r) => toCloudRecord(store, r, familyId));
    for (let i = 0; i < rows.length; i += 300) {
      const chunk = rows.slice(i, i + 300);
      const { error } = await sb.from('child_records').upsert(chunk, { onConflict: 'family_id,store,id', ignoreDuplicates: IMMUTABLE[store] });
      if (error) throw new Error(`Synchronisatie mislukt (${store}).`);
      n += chunk.length;
    }
  }
  // Grootboek: vaste ids, dubbels worden genegeerd.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ledger = ((await ((await getDB()) as any).getAllFromIndex('ledger', 'byChild', childId)) as LedgerEntry[]).filter((e) => e.at >= since);
  for (let i = 0; i < ledger.length; i += 500) {
    const chunk = ledger.slice(i, i + 500).map((e) => ({ id: e.id.slice(0, 200), family_id: familyId, child_id: childId, kind: e.kind, amount: Math.round(e.amount), reason: e.reason?.slice(0, 120) ?? null, at: e.at }));
    const { error } = await sb.from('ledger_entries').upsert(chunk, { onConflict: 'id', ignoreDuplicates: true });
    if (error) throw new Error('Synchronisatie van XP en munten mislukt.');
    n += chunk.length;
  }
  localStorage.setItem(WM_PUSH(familyId, childId), startedAt);
  return n;
}

/** Haalt alle nieuwe records van het gezin op en past ze veilig toe. */
export async function pullFamily(sb: SupabaseClient, familyId: string): Promise<{ pulled: number; newChildren: string[] }> {
  const stored = localStorage.getItem(WM_PULL(familyId)) ?? EPOCH;
  const since = minus(stored, OVERLAP_MS);
  let pulled = 0;
  let newest = stored;
  const newChildren: string[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from('child_records').select('child_id, store, id, payload, immutable, updated_at, synced_at').eq('family_id', familyId).gt('synced_at', since).order('synced_at').order('store').order('id').range(from, from + 999);
    if (error) throw new Error('Ophalen uit de cloud mislukt.');
    const rows = (data ?? []) as CloudRecord[];
    // Profielen eerst, zodat andere records altijd bij een bestaand kind horen.
    rows.sort((a, b) => (a.store === 'profile' ? -1 : 0) - (b.store === 'profile' ? -1 : 0));
    for (const c of rows) {
      if (c.synced_at && c.synced_at > newest) newest = c.synced_at;
      if (!validRemote(c)) continue;
      const local = await localGet(c.store, c.id);
      if (!shouldApply(c.store, local, c.updated_at)) continue;
      if (!(await localPut(c.store, c.payload))) continue;
      if (c.store === 'profile' && !local) newChildren.push(c.child_id);
      pulled++;
    }
    if (rows.length < 1000) break;
  }
  // Grootboek ophalen (enkel ontbrekende boekingen toevoegen).
  const lstored = localStorage.getItem(WM_LEDGER(familyId)) ?? EPOCH;
  const lsince = minus(lstored, OVERLAP_MS);
  let lnewest = lstored;
  let skippedFrom: string | null = null; // boeking zonder (nog) lokaal profiel: later opnieuw proberen
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = (await getDB()) as any;
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from('ledger_entries').select('id, child_id, kind, amount, reason, at, created_at').eq('family_id', familyId).gt('created_at', lsince).order('created_at').order('id').range(from, from + 999);
    if (error) break; // oudere databank zonder created_at: overslaan, niets verliezen
    for (const r of (data ?? []) as { id: string; child_id: string; kind: 'xp' | 'coins'; amount: number; reason: string | null; at: string; created_at: string }[]) {
      if (r.created_at > lnewest) lnewest = r.created_at;
      if (!(await db.get('profiles', r.child_id))) { if (!skippedFrom || r.created_at < skippedFrom) skippedFrom = r.created_at; continue; }
      if (await db.get('ledger', r.id)) continue;
      if (r.kind !== 'xp' && r.kind !== 'coins') continue;
      if (r.kind === 'xp' && r.amount < 0) continue;
      await db.put('ledger', { id: r.id, childId: r.child_id, kind: r.kind, amount: r.amount, reason: r.reason ?? '', at: r.at });
      pulled++;
    }
    if ((data ?? []).length < 1000) break;
  }
  localStorage.setItem(WM_PULL(familyId), newest);
  // Nooit voorbij een overgeslagen boeking schuiven (anders blijven XP of munten te laag).
  localStorage.setItem(WM_LEDGER(familyId), skippedFrom ? minus(skippedFrom, 1) : lnewest);
  return { pulled, newChildren };
}

/** Volledige synchronisatie: eerst ophalen (nooit overschrijven), dan versturen. */
export async function fullSync(sb: SupabaseClient, familyId: string, childIds: string[]): Promise<FullSyncReport> {
  const { pulled, newChildren } = await pullFamily(sb, familyId);
  // Kindrijen moeten bestaan vóór het grootboek (vreemde sleutel).
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = (await getDB()) as any;
  const kids = (await Promise.all([...new Set([...childIds, ...newChildren])].map((id) => db.get('profiles', id)))).filter(Boolean) as ChildProfile[];
  if (kids.length) {
    const { error } = await sb.from('children').upsert(kids.map((p) => ({ id: p.id, family_id: familyId, display_name: p.name.slice(0, 20), grade: p.grade, updated_at: new Date().toISOString() })));
    if (error) throw new Error('Kinderprofielen versturen mislukt.');
  }
  let pushed = 0;
  for (const id of new Set([...childIds, ...newChildren])) pushed += await pushChild(sb, familyId, id);
  await sb.rpc('touch_device');
  return { pushed, pulled, newChildren };
}

/** Voor tests en "opnieuw alles versturen". */
export function resetWatermarks(_childIds: string[] = []) {
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const k = localStorage.key(i);
    if (k && /^lv-sync-(push|pull|ledger)(:|$)/.test(k)) localStorage.removeItem(k);
  }
}
