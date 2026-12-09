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
// 5. (audit 8/12) Huiswerk, beloningsaanvragen en de beloningenlijst gaan mee
//    zodra de databank bijgewerkt is; schoolrapporten enkel als de ouder dit
//    uitdrukkelijk aanzet, en dan zonder godsdienst/zedenleer en zonder vrije
//    tekst van de leerkracht.
import { isGrade } from '../domain/grades';
import { getParent, saveParent, sanitizeProfile } from '../db/repo';
import { childReportRange } from '../homework/reportRepo';
import { SENSITIVE_SUBJECTS, stripSensitive, type SchoolReport } from '../homework/report';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getDB } from '../db/db';
import { migrateProfile } from '../db/migrations';
import type { ChildProfile, LedgerEntry, RewardItem } from '../domain/types';
import { deletedIds } from './tombstones';

/** Sinds 7.0 (migratie 20261208100000). */
export const BASE_STORES = ['profile', 'attempts', 'results', 'review', 'unlocks', 'spelling', 'dictations', 'reading'] as const;
/**
 * Audit 8/12 (migratie 20261208180000_leeravontuur_70_audit.sql): enkel versturen
 * als de databank ze kent (`SyncOptions.extra`). 'schoolreports' bovendien enkel
 * als de ouder dit uitdrukkelijk aanzette (`SyncOptions.reports`).
 */
export const EXTRA_STORES = ['homework', 'requests', 'settings', 'schoolreports'] as const;
export const SYNC_STORES = [...BASE_STORES, ...EXTRA_STORES] as const;
export type SyncStore = (typeof SYNC_STORES)[number];
export const IMMUTABLE: Record<SyncStore, boolean> = { profile: false, attempts: true, results: true, review: false, unlocks: true, spelling: false, dictations: true, reading: true, homework: false, requests: false, settings: false, schoolreports: false };
/** Naam van de lokale IndexedDB-store (settings en schoolreports: zie hieronder). */
const LOCAL: Record<SyncStore, string> = { profile: 'profiles', attempts: 'attempts', results: 'results', review: 'review', unlocks: 'unlocks', spelling: 'spelling', dictations: 'dictations', reading: 'reading', homework: 'homework', requests: 'requests', settings: 'parent', schoolreports: 'meta' };

export interface SyncOptions {
  /** De databank kent de nieuwe soorten (audit-migratie geplakt). */
  extra: boolean;
  /** De ouder zette "schoolrapporten synchroniseren" aan op dit toestel. */
  reports: boolean;
}
export const BASE_ONLY: SyncOptions = { extra: false, reports: false };
/** Welke soorten gegevens mogen mee met deze instellingen? */
export function storesFor(o: SyncOptions): SyncStore[] {
  return SYNC_STORES.filter((s) => (BASE_STORES as readonly string[]).includes(s) || (o.extra && (s !== 'schoolreports' || o.reports)));
}
/** child_id van gezinsbrede records (beloningenlijst). */
export const FAMILY_CHILD = '_gezin';
const SETTINGS_ID = 'beloningen';
const REPORT_KEY = /^schoolrapport:([^:]+):[^:]{1,80}$/;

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
    case 'review':
    case 'settings': return iso(r.updatedAt) ?? EPOCH;
    case 'homework': return iso(r.updatedAt) ?? iso(r.createdAt) ?? EPOCH;
    case 'requests': return iso(r.decidedAt) ?? iso(r.at) ?? EPOCH;
    case 'schoolreports': { const rep = r.report as Rec | undefined; return iso(rep?.updatedAt) ?? iso(rep?.createdAt) ?? EPOCH; }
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
  let payload: Rec = r;
  // 7.0: het levensbeschouwelijk vak is een gevoelig gegeven (AVG art. 9) en blijft op het toestel.
  // Inclusief 9/12: persoonlijke leerondersteuning is gevoelig en blijft ook op het toestel.
  if (store === 'profile') payload = (({ schoolCourse: _sc, support: _su, ...rest }) => rest)(r as Rec & { schoolCourse?: unknown; support?: unknown }) as Rec;
  if (store === 'attempts') payload = (({ support: _su, ...rest }) => rest)(r as Rec & { support?: unknown }) as Rec;
  // Huiswerk: enkel de gecontroleerde tekst (nooit foto's), begrensd in grootte.
  if (store === 'homework') payload = { ...r, text: String(r.text ?? '').slice(0, 6000), exercises: Array.isArray(r.exercises) ? r.exercises.slice(0, 100) : [] };
  // Schoolrapport: zonder godsdienst/zedenleer, zonder vrije tekst van de leerkracht en zonder herkende ruwe tekst.
  if (store === 'schoolreports') payload = { id: r.id, childId: r.childId, report: stripSensitive(r.report as unknown as SchoolReport) as unknown as Rec };
  return { family_id: familyId, child_id: childIdOf(store, r), store, id: r.id.slice(0, 300), payload, immutable: IMMUTABLE[store], updated_at: clampFuture(versionOf(store, r)) };
}

/**
 * Rapport uit de cloud samenvoegen met de lokale versie: wat nooit naar de
 * cloud gaat (levensbeschouwing, opmerking van de leerkracht, ruwe tekst)
 * blijft lokaal bewaard.
 */
export function mergeReport(local: SchoolReport | undefined, remote: SchoolReport): SchoolReport {
  if (!local) return { ...remote, teacherComment: '' };
  const byId = new Map(local.lines.map((l) => [l.id, l]));
  const lines = remote.lines.filter((l) => !SENSITIVE_SUBJECTS.has(l.subject)).map((l) => { const o = byId.get(l.id); return o ? { ...l, raw: o.raw, comment: l.comment ?? o.comment } : l; });
  const sensitive = local.lines.filter((l) => SENSITIVE_SUBJECTS.has(l.subject));
  return { ...remote, teacherComment: local.teacherComment, lines: [...lines, ...sensitive] };
}

/** Controleert een record uit de cloud vóór het lokaal bewaard wordt. */
export function validRemote(c: Partial<CloudRecord>): c is CloudRecord {
  if (!c || typeof c.id !== 'string' || !c.id || typeof c.child_id !== 'string' || !c.child_id) return false;
  if (!SYNC_STORES.includes(c.store as SyncStore)) return false;
  const p = c.payload as Rec | undefined;
  if (!p || typeof p !== 'object' || p.id !== c.id) return false;
  if (c.store === 'profile') return p.id === c.child_id && typeof p.name === 'string' && (p.name as string).length <= 40 && isGrade(p.grade);
  if (c.store === 'settings') return c.child_id === FAMILY_CHILD && c.id === SETTINGS_ID && p.childId === FAMILY_CHILD && Array.isArray(p.rewards) && (p.rewards as unknown[]).every(validReward);
  if (p.childId !== c.child_id || c.child_id === FAMILY_CHILD) return false;
  if (c.store === 'homework') return typeof p.text === 'string' && typeof p.title === 'string' && Array.isArray(p.exercises);
  if (c.store === 'requests') return typeof p.price === 'number' && Number.isFinite(p.price) && p.price >= 0 && ['aangevraagd', 'goedgekeurd', 'geweigerd'].includes(p.status as string);
  if (c.store === 'schoolreports') {
    const m = REPORT_KEY.exec(c.id);
    const rep = p.report as Partial<SchoolReport> | undefined;
    return !!m && m[1] === c.child_id && !!rep && rep.childId === c.child_id && Array.isArray(rep.lines) && rep.lines.every((l) => l && !SENSITIVE_SUBJECTS.has(l.subject));
  }
  return true;
}

function validReward(x: unknown): x is RewardItem {
  const r = x as RewardItem;
  return !!r && typeof r.id === 'string' && r.id.length <= 80 && typeof r.title === 'string' && r.title.length <= 60 && typeof r.emoji === 'string' && r.emoji.length <= 8
    && Number.isFinite(r.price) && r.price >= 0 && r.price <= 9999 && (r.type === 'digitaal' || r.type === 'echt') && typeof r.active === 'boolean'
    && (r.childIds === 'all' || (Array.isArray(r.childIds) && r.childIds.every((c) => typeof c === 'string')));
}

// ---------- Lokale toegang ----------
async function localAll(store: SyncStore, childId: string): Promise<Rec[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = (await getDB()) as any;
  if (store === 'profile') { const p = await db.get('profiles', childId); return p ? [p] : []; }
  if (store === 'settings') return []; // gezinsbreed: zie pushSettings
  if (store === 'schoolreports') {
    const recs = (await db.getAll('meta', childReportRange(childId))) as { key: string; value: SchoolReport }[];
    return recs.filter((x) => x.value && x.value.childId === childId && Array.isArray(x.value.lines)).map((x) => ({ id: x.key, childId, report: x.value as unknown as Rec }));
  }
  return db.getAllFromIndex(LOCAL[store], 'byChild', childId);
}
async function localGet(store: SyncStore, id: string): Promise<Rec | undefined> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = (await getDB()) as any;
  if (store === 'schoolreports') { const x = await db.get('meta', id); return x?.value ? { id, childId: (x.value as SchoolReport).childId, report: x.value } : undefined; }
  if (store === 'settings') return undefined;
  return db.get(LOCAL[store], id);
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
    const { schoolCourse: _ignored, support: _support, ...incoming } = r as Rec & { schoolCourse?: unknown; support?: unknown };
    await tx.store.put(sanitizeProfile(migrateProfile({ ...incoming, ...(old?.schoolCourse ? { schoolCourse: old.schoolCourse } : {}), ...(old?.support ? { support: old.support } : {}) } as unknown as ChildProfile)));
    await tx.done;
    return true;
  }
  if (store === 'schoolreports') {
    // Lokaal gewist rapport: nooit terugzetten vanuit de cloud.
    if (deletedIds('schoolreports').includes(r.id)) return false;
    // Ook hier vergelijken en schrijven in één transactie.
    const tx = db.transaction('meta', 'readwrite');
    const old = (await tx.store.get(r.id)) as { key: string; value: SchoolReport } | undefined;
    const local = old?.value ? ({ id: r.id, childId: old.value.childId, report: old.value } as unknown as Rec) : undefined;
    if (local && !shouldApply('schoolreports', local, versionOf('schoolreports', r))) { await tx.done; return false; }
    await tx.store.put({ key: r.id, value: mergeReport(old?.value, r.report as unknown as SchoolReport) });
    await tx.done;
    return true;
  }
  if (store === 'settings') return false; // zie pullSettings
  await db.put(LOCAL[store], r);
  return true;
}

// ---------- Gezinsinstellingen (beloningenlijst) ----------
// De lijst heeft lokaal geen eigen versie. We onthouden per gezin welke lijst
// het laatst verstuurd of ontvangen werd (hash + tijd). Een lokale wijziging
// sindsdien telt als "nu".
const WM_SETTINGS = (f: string) => `lv-sync-settings:${f}`;
export function rewardsHash(rewards: RewardItem[]): string {
  return JSON.stringify([...rewards].sort((a, b) => a.id.localeCompare(b.id)).map((r) => [r.id, r.title, r.emoji, r.price, r.type, r.active, r.childIds]));
}
function readMark(f: string): { hash: string; at: string } | null {
  try { return JSON.parse(localStorage.getItem(WM_SETTINGS(f)) ?? 'null'); } catch { return null; }
}
async function pushSettings(sb: SupabaseClient, familyId: string): Promise<number> {
  const p = await getParent();
  const h = rewardsHash(p.rewards);
  const mark = readMark(familyId);
  if (mark?.hash === h) return 0;
  const at = new Date().toISOString();
  const rec: CloudRecord = { family_id: familyId, child_id: FAMILY_CHILD, store: 'settings', id: SETTINGS_ID, payload: { id: SETTINGS_ID, childId: FAMILY_CHILD, rewards: p.rewards, updatedAt: at } as unknown as Rec, immutable: false, updated_at: at };
  const { error } = await sb.from('child_records').upsert([rec], { onConflict: 'family_id,store,id' });
  if (error) throw syncError(error, 'Beloningen versturen mislukt.');
  localStorage.setItem(WM_SETTINGS(familyId), JSON.stringify({ hash: h, at }));
  return 1;
}
/** Past de beloningenlijst uit de cloud toe als die nieuwer is. Eerste keer: samenvoegen (niets verdwijnt). */
async function pullSettings(familyId: string, c: CloudRecord): Promise<boolean> {
  const p = await getParent();
  const mark = readMark(familyId);
  const remote = (c.payload.rewards as RewardItem[]).filter(validReward);
  const localChanged = !!mark && mark.hash !== rewardsHash(p.rewards);
  const localVersion = localChanged ? new Date().toISOString() : mark?.at ?? EPOCH;
  if (new Date(c.updated_at).toISOString() <= localVersion) return false;
  const next = mark ? remote : [...remote, ...p.rewards.filter((l) => !remote.some((r) => r.id === l.id))];
  await saveParent({ ...p, rewards: next });
  // Na een samenvoeging is de lokale lijst anders dan de cloud: dan gaat ze straks mee terug.
  localStorage.setItem(WM_SETTINGS(familyId), JSON.stringify({ hash: rewardsHash(remote), at: new Date(c.updated_at).toISOString() }));
  return true;
}

// Watermerken horen bij één gezin: na wissen of een ander gezin begint alles opnieuw.
const WM_PUSH = (f: string, c: string) => `lv-sync-push:${f}:${c}`;
const WM_PULL = (f: string) => `lv-sync-pull:${f}`;
const WM_LEDGER = (f: string) => `lv-sync-ledger:${f}`;
/** Marge voor gelijktijdige toestellen en trage transacties: liever iets dubbel bekijken (idempotent) dan iets missen. */
const OVERLAP_MS = 5 * 60_000;
const minus = (isoTime: string, ms: number) => (isoTime <= EPOCH ? EPOCH : new Date(Math.max(0, Date.parse(isoTime) - ms)).toISOString());

// ---------- Fouten ----------
export type SyncErrorKind = 'offline' | 'niet-aangemeld' | 'sessie-verlopen' | 'server' | 'database-oud';
export class SyncError extends Error {
  constructor(public kind: SyncErrorKind, message: string) { super(message); this.name = 'SyncError'; }
}
/** Duidelijke Nederlandse uitleg per soort fout. */
export const SYNC_ERROR_TEXT: Record<SyncErrorKind, string> = {
  offline: 'Geen internet. Alles blijft veilig op dit toestel en gaat later vanzelf mee.',
  'niet-aangemeld': 'Dit toestel is niet aangemeld bij je gezin. Meld je aan als ouder of koppel het toestel opnieuw met een koppelcode.',
  'sessie-verlopen': 'Je aanmelding is verlopen. Meld je opnieuw aan; je voortgang blijft veilig op dit toestel.',
  server: 'De server gaf een fout. Je voortgang blijft veilig op dit toestel. Probeer het straks opnieuw.',
  'database-oud': 'De databank is nog niet bijgewerkt. Basisvoortgang synchroniseert wel; de rest volgt na de update van de databank.'
};
/** Zet een fout van Supabase of fetch om naar een soort fout. */
export function classifySyncError(e: unknown): SyncErrorKind {
  if (e instanceof SyncError) return e.kind;
  const x = (e ?? {}) as { message?: string; code?: string; status?: number; name?: string };
  const msg = String(x.message ?? '');
  if ((typeof navigator !== 'undefined' && navigator.onLine === false) || /failed to fetch|networkerror|network request failed|load failed|fetch failed/i.test(msg)) return 'offline';
  if (x.status === 401 || x.code === 'PGRST301' || x.code === 'PGRST303' || /jwt expired|invalid jwt|refresh token/i.test(msg)) return 'sessie-verlopen';
  if (x.code === '42501' || x.status === 403 || /row-level security|permission denied/i.test(msg)) return 'niet-aangemeld';
  if (x.code === '23514' || x.code === '42P01' || x.code === 'PGRST205' || x.code === 'PGRST204' || /check constraint|does not exist|schema cache/i.test(msg)) return 'database-oud';
  return 'server';
}
function syncError(e: unknown, fallback: string): SyncError {
  const kind = classifySyncError(e);
  return new SyncError(kind, kind === 'server' ? fallback : SYNC_ERROR_TEXT[kind]);
}

export interface FullSyncReport { pushed: number; pulled: number; newChildren: string[] }

/** Verstuurt alle lokale wijzigingen van één kind sinds de vorige keer. */
export async function pushChild(sb: SupabaseClient, familyId: string, childId: string, opts: SyncOptions = BASE_ONLY): Promise<number> {
  const since = minus(localStorage.getItem(WM_PUSH(familyId, childId)) ?? EPOCH, 60_000);
  const startedAt = new Date().toISOString();
  let n = 0;
  for (const store of storesFor(opts)) {
    if (store === 'settings') continue; // gezinsbreed, één keer per synchronisatie
    const rows = (await localAll(store, childId)).filter((r) => versionOf(store, r) >= since).map((r) => toCloudRecord(store, r, familyId));
    for (let i = 0; i < rows.length; i += 300) {
      const chunk = rows.slice(i, i + 300);
      const { error } = await sb.from('child_records').upsert(chunk, { onConflict: 'family_id,store,id', ignoreDuplicates: IMMUTABLE[store] });
      if (error) throw syncError(error, `Synchronisatie mislukt (${store}).`);
      n += chunk.length;
    }
  }
  // Grootboek: vaste ids, dubbels worden genegeerd.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ledger = ((await ((await getDB()) as any).getAllFromIndex('ledger', 'byChild', childId)) as LedgerEntry[]).filter((e) => e.at >= since);
  for (let i = 0; i < ledger.length; i += 500) {
    const chunk = ledger.slice(i, i + 500).map((e) => ({ id: e.id.slice(0, 200), family_id: familyId, child_id: childId, kind: e.kind, amount: Math.round(e.amount), reason: e.reason?.slice(0, 120) ?? null, at: e.at }));
    const { error } = await sb.from('ledger_entries').upsert(chunk, { onConflict: 'id', ignoreDuplicates: true });
    if (error) throw syncError(error, 'Synchronisatie van XP en munten mislukt.');
    n += chunk.length;
  }
  localStorage.setItem(WM_PUSH(familyId, childId), startedAt);
  return n;
}

/** Haalt alle nieuwe records van het gezin op en past ze veilig toe. */
export async function pullFamily(sb: SupabaseClient, familyId: string, opts: SyncOptions = BASE_ONLY): Promise<{ pulled: number; newChildren: string[] }> {
  const allowed = new Set<string>(storesFor(opts));
  const stored = localStorage.getItem(WM_PULL(familyId)) ?? EPOCH;
  const since = minus(stored, OVERLAP_MS);
  let pulled = 0;
  let newest = stored;
  const newChildren: string[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from('child_records').select('child_id, store, id, payload, immutable, updated_at, synced_at').eq('family_id', familyId).gt('synced_at', since).order('synced_at').order('store').order('id').range(from, from + 999);
    if (error) throw syncError(error, 'Ophalen uit de cloud mislukt.');
    const rows = (data ?? []) as CloudRecord[];
    // Profielen eerst, zodat andere records altijd bij een bestaand kind horen.
    rows.sort((a, b) => (a.store === 'profile' ? -1 : 0) - (b.store === 'profile' ? -1 : 0));
    for (const c of rows) {
      if (c.synced_at && c.synced_at > newest) newest = c.synced_at;
      if (!allowed.has(c.store) || !validRemote(c)) continue;
      if (c.store === 'settings') { if (await pullSettings(familyId, c)) pulled++; continue; }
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
  const reopenLimit = new Date(Date.now() - 24 * 3600_000).toISOString();
  let skippedFrom: string | null = null; // boeking zonder (nog) lokaal profiel: later opnieuw proberen
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = (await getDB()) as any;
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from('ledger_entries').select('id, child_id, kind, amount, reason, at, created_at').eq('family_id', familyId).gt('created_at', lsince).order('created_at').order('id').range(from, from + 999);
    if (error) break; // oudere databank zonder created_at: overslaan, niets verliezen
    for (const r of (data ?? []) as { id: string; child_id: string; kind: 'xp' | 'coins'; amount: number; reason: string | null; at: string; created_at: string }[]) {
      if (r.created_at > lnewest) lnewest = r.created_at;
      if (!(await db.get('profiles', r.child_id))) {
        // Enkel recente boekingen opnieuw proberen (profiel komt meestal mee in dezelfde of de volgende sync).
        // Oudere wees-boekingen (bv. van een lokaal gewist kind) houden het watermerk niet eeuwig tegen;
        // bij koppelen/afmelden wordt het watermerk toch volledig teruggezet.
        if (r.created_at > reopenLimit && (!skippedFrom || r.created_at < skippedFrom)) skippedFrom = r.created_at;
        continue;
      }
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
export async function fullSync(sb: SupabaseClient, familyId: string, childIds: string[], opts: SyncOptions = BASE_ONLY): Promise<FullSyncReport> {
  // Nieuwe soorten of rapporten pas aangezet: één keer alles opnieuw bekijken
  // (idempotent), anders zouden oudere records nooit meegaan.
  const sig = `${opts.extra ? 1 : 0}${opts.reports ? 1 : 0}`;
  const SIG = `lv-sync-opts:${familyId}`;
  if ((localStorage.getItem(SIG) ?? '00') < sig) resetFamilyWatermarks(familyId);
  const { pulled, newChildren } = await pullFamily(sb, familyId, opts);
  // Kindrijen moeten bestaan vóór het grootboek (vreemde sleutel).
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = (await getDB()) as any;
  const kids = (await Promise.all([...new Set([...childIds, ...newChildren])].map((id) => db.get('profiles', id)))).filter(Boolean) as ChildProfile[];
  if (kids.length) {
    const { error } = await sb.from('children').upsert(kids.map((p) => ({ id: p.id, family_id: familyId, display_name: p.name.slice(0, 20), grade: p.grade, updated_at: new Date().toISOString() })));
    if (error) throw syncError(error, 'Kinderprofielen versturen mislukt.');
  }
  let pushed = 0;
  for (const id of new Set([...childIds, ...newChildren])) pushed += await pushChild(sb, familyId, id, opts);
  if (opts.extra) pushed += await pushSettings(sb, familyId);
  localStorage.setItem(SIG, sig);
  await sb.rpc('touch_device');
  return { pushed, pulled, newChildren };
}

/** Alle watermerken van één gezin wissen (alles opnieuw bekijken; idempotent). */
export function resetFamilyWatermarks(familyId: string) {
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const k = localStorage.key(i);
    if (k && (k === `lv-sync-pull:${familyId}` || k === `lv-sync-ledger:${familyId}` || k.startsWith(`lv-sync-push:${familyId}:`))) localStorage.removeItem(k);
  }
}

/** Voor tests en "opnieuw alles versturen". */
export function resetWatermarks(_childIds: string[] = []) {
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const k = localStorage.key(i);
    if (k && /^lv-sync-(push|pull|ledger|opts|settings)(:|$)/.test(k)) localStorage.removeItem(k);
  }
}
