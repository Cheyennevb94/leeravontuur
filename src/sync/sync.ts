// Beveiligde synchronisatie tussen tablet en gsm via Supabase (RLS per gezin).
// Altijd (na koppelen): voornaam + leerjaar van het kind, woordenlijsten,
// geplande toetsen, huiswerk dat de ouder op de gsm toevoegt, XP/munten en een
// samenvatting met cijfers. Met "voortgang synchroniseren" (fullSync) ook alles
// uit records.ts (zie CLOUD_SYNC.md). NOOIT: foto's, gesprekken, stem, pincode,
// levensbeschouwelijk vak. Schoolrapporten enkel als de ouder dit aanzet.
import { auditSchemaReady, cloudStatus, registerDevice, supabase } from '../ai/cloud';
import { clearDeleted, deletedIds } from './tombstones';
import * as repo from '../db/repo';
import { getHw, listHw, putHw, deleteHw, getHwSettings, saveHwSettings } from '../homework/hwRepo';
import { childSummary } from '../homework/hwStats';
import { splitExercises } from '../homework/analyze';
import type { Homework, PlannedTest, WordList } from '../homework/types';
import { classifySyncError, fullSync, SYNC_ERROR_TEXT, SyncError, type SyncErrorKind } from './records';

export interface LearningSummary { xp: number; coins: number; lessonsTotal: number; lessons7: number; minutes7: number; lessons30: number; minutes30: number; perSubject30: Record<string, number>; perSubjectTotal: Record<string, number>; firstTryPct30: number | null }
export interface SyncReport { pushed: number; pulled: number; at: string }

type Row = Record<string, unknown> & { id: string; updated_at: string; deleted?: boolean };

const toCloudList = (l: WordList, fid: string) => ({ id: l.id, family_id: fid, child_id: l.childId, title: l.title, week: l.week, test_date: l.testDate ?? null, words: l.words.map((w) => ({ id: w.id, text: w.text, sentence: w.sentence ?? null })), source: l.source, updated_at: l.updatedAt, deleted: false });
const fromCloudList = (r: Row): WordList => ({
  id: r.id, childId: r.child_id as string, title: r.title as string, week: r.week as string, testDate: (r.test_date as string) ?? undefined,
  words: ((r.words as { id?: string; text: string; sentence?: string | null }[]) ?? []).filter((w) => typeof w?.text === 'string').map((w, i) => ({ id: w.id ?? `${r.id}-${i}`, text: w.text.slice(0, 60), sentence: w.sentence ?? undefined })),
  source: 'gsm', createdAt: r.updated_at, updatedAt: r.updated_at
});
/** extra = de databank kent de kolommen topic en times_tables (audit-migratie). */
export const toCloudTest = (t: PlannedTest, fid: string, extra = false) => ({
  id: t.id, family_id: fid, child_id: t.childId, title: t.title, subject: t.subject, test_date: t.date, word_list_id: t.wordListId ?? null, note: t.note ?? null, updated_at: t.updatedAt, deleted: false,
  ...(extra ? { topic: t.topic?.slice(0, 80) ?? null, times_tables: (t.tables ?? []).filter((n) => Number.isInteger(n) && n >= 1 && n <= 20).slice(0, 12) } : {})
});
export const fromCloudTest = (r: Row): PlannedTest => ({
  id: r.id, childId: r.child_id as string, title: r.title as string, subject: r.subject as PlannedTest['subject'], date: r.test_date as string, wordListId: (r.word_list_id as string) ?? undefined, note: (r.note as string) ?? undefined, updatedAt: r.updated_at,
  ...(typeof r.topic === 'string' && r.topic ? { topic: r.topic.slice(0, 80) } : {}),
  ...(Array.isArray(r.times_tables) && r.times_tables.length ? { tables: (r.times_tables as unknown[]).filter((n): n is number => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 20) } : {})
});
const fromCloudHw = (r: Row): Homework => ({ id: r.id, childId: r.child_id as string, title: r.title as string, subject: r.subject as Homework['subject'], subjectGuess: r.subject as Homework['subject'], text: r.body as string, exercises: splitExercises(String(r.body ?? '')), createdAt: r.updated_at, source: 'gsm', progress: {}, updatedAt: r.updated_at });

/** Tablet: alles in twee richtingen synchroniseren. Nieuwste wijziging wint. */
export async function syncTablet(): Promise<SyncReport | null> {
  const st = await cloudStatus();
  if (!st.familyId) return null;
  const fid = st.familyId;
  const sb = await supabase();
  let pushed = 0, pulled = 0;
  const profiles = await repo.listProfiles();
  if (profiles.length) {
    const { error } = await sb.from('children').upsert(profiles.map((p) => ({ id: p.id, family_id: fid, display_name: p.name.slice(0, 20), grade: p.grade, updated_at: new Date().toISOString() })));
    if (error) throw new SyncError(classifySyncError(error), SYNC_ERROR_TEXT[classifySyncError(error)]);
  }
  // Audit 8/12: nieuwe soorten enkel als de databank bijgewerkt is.
  const extra = await auditSchemaReady(sb);
  const hs = await getHwSettings();
  // 7.0: volledige synchronisatie van voortgang (enkel als de ouder dit aanzette op dit toestel).
  if (hs.fullSync) {
    await repo.keepSafetyBackup(); // eenmalige lokale back-up vóór de eerste synchronisatie
    const r = await fullSync(sb, fid, profiles.map((p) => p.id), { extra, reports: extra && hs.syncReports === true });
    pushed += r.pushed;
    pulled += r.pulled;
    if (r.newChildren.length || r.pulled) window.dispatchEvent(new Event('lv-profiles-changed'));
  }
  // Ouderinstellingen uit de cloud gelden op de tablet (enkel een ouder kan ze wijzigen).
  const { data: fam } = await sb.from('families').select('ai_enabled, ai_consent_at, photos_to_ai, monthly_budget_eur, daily_ai_limit, ai_mode, online_speech').maybeSingle();
  if (fam) {
    const cur = await getHwSettings();
    await saveHwSettings({ ...cur, aiConsent: fam.ai_enabled === true, aiConsentAt: (fam.ai_consent_at as string) ?? undefined, photosToAi: fam.photos_to_ai === true, onlineSpeech: fam.online_speech === true, monthlyBudgetEur: Number(fam.monthly_budget_eur), dailyAiLimit: Number(fam.daily_ai_limit), aiMode: fam.ai_mode as 'zuinig' | 'gebalanceerd' | 'extra', cloudManaged: true });
  }
  for (const p of profiles) {
    // XP en munten: vaste ids, dus nooit dubbel (ignoreDuplicates).
    const ledger = await repo.byChild('ledger', p.id);
    for (let i = 0; i < ledger.length; i += 500) {
      const chunk = ledger.slice(i, i + 500).map((e) => ({ id: e.id.slice(0, 200), family_id: fid, child_id: p.id, kind: e.kind, amount: Math.round(e.amount), reason: e.reason?.slice(0, 120) ?? null, at: e.at }));
      await sb.from('ledger_entries').upsert(chunk, { onConflict: 'id', ignoreDuplicates: true });
    }
    // Woordenlijsten
    const { data: remoteLists } = await sb.from('word_lists').select('*').eq('child_id', p.id);
    const rmap = new Map(((remoteLists ?? []) as Row[]).map((r) => [r.id, r]));
    const goneLists = new Set(deletedIds('wordLists'));
    for (const r of rmap.values()) {
      if (goneLists.has(r.id)) continue; // lokaal gewist: niet terughalen
      const local = await getHw('wordLists', r.id);
      if (r.deleted) { if (local) { await deleteHw('wordLists', r.id, { fromCloud: true }); pulled++; } continue; }
      if (!local || local.updatedAt < r.updated_at) { await putHw('wordLists', fromCloudList(r)); pulled++; }
    }
    for (const l of await listHw('wordLists', p.id)) {
      const r = rmap.get(l.id);
      if (!r || r.updated_at < l.updatedAt) { await sb.from('word_lists').upsert(toCloudList(l, fid)); pushed++; }
    }
    // Toetsen
    const { data: remoteTests } = await sb.from('planned_tests').select('*').eq('child_id', p.id);
    const tmap = new Map(((remoteTests ?? []) as Row[]).map((r) => [r.id, r]));
    const goneTests = new Set(deletedIds('tests'));
    for (const r of tmap.values()) {
      if (goneTests.has(r.id)) continue; // lokaal gewist: niet terughalen
      const local = await getHw('tests', r.id);
      if (r.deleted) { if (local) { await deleteHw('tests', r.id, { fromCloud: true }); pulled++; } continue; }
      if (!local || local.updatedAt < r.updated_at) { await putHw('tests', fromCloudTest(r)); pulled++; }
    }
    for (const t of await listHw('tests', p.id)) {
      const r = tmap.get(t.id);
      if (!r || r.updated_at < t.updatedAt) { await sb.from('planned_tests').upsert(toCloudTest(t, fid, extra)); pushed++; }
    }
    // Huiswerk van de ouder (enkel lezen op de tablet)
    const { data: hw } = await sb.from('homework_items').select('*').eq('child_id', p.id);
    for (const r of (hw ?? []) as Row[]) {
      const local = await getHw('homework', r.id);
      if (r.deleted) { if (local) await deleteHw('homework', r.id, { fromCloud: true }); continue; }
      if (!local) { await putHw('homework', fromCloudHw(r)); pulled++; }
    }
    // Samenvatting voor de gsm
    const summary = await childSummary(p.id);
    const results = await repo.byChild('results', p.id);
    const bal = await repo.balances(p.id);
    const since = (d: number) => results.filter((r) => Date.now() - Date.parse(r.at) < d * 86400000);
    const subj = (rs: typeof results) => Object.fromEntries(['rekenen', 'nederlands', 'wo', 'arabisch'].map((s) => [s, rs.filter((r) => r.subject === s).length]));
    const learning = {
      xp: bal.xp, coins: bal.coins, lessonsTotal: results.length,
      lessons7: since(7).length, minutes7: Math.round(since(7).reduce((s, r) => s + r.seconds, 0) / 60),
      lessons30: since(30).length, minutes30: Math.round(since(30).reduce((s, r) => s + r.seconds, 0) / 60),
      perSubject30: subj(since(30)), perSubjectTotal: subj(results),
      firstTryPct30: (() => { const r = since(30); const t = r.reduce((s, x) => s + x.total, 0); return t ? Math.round((r.reduce((s, x) => s + x.correctFirstTry, 0) / t) * 100) : null; })()
    };
    await sb.from('progress_summaries').upsert({ child_id: p.id, family_id: fid, payload: { ...summary, learning }, updated_at: new Date().toISOString() });
    pushed++;
  }
  // Lokaal gewiste toetsen en woordenlijsten ook in de cloud als gewist markeren.
  for (const [kind, table] of [['tests', 'planned_tests'], ['wordLists', 'word_lists']] as const) {
    const ids = deletedIds(kind);
    if (!ids.length) continue;
    const { error } = await sb.from(table).update({ deleted: true, updated_at: new Date().toISOString() }).in('id', ids);
    if (!error) clearDeleted(kind, ids);
  }
  // Lokaal gewiste schoolrapporten ook uit de cloud wissen (enkel eigen gezin; RPC uit de audit-SQL).
  for (const id of deletedIds('schoolreports')) {
    const { error } = await sb.rpc('delete_school_report', { p_id: id });
    if (!error) clearDeleted('schoolreports', [id]);
  }
  // Audit 8/12: dit toestel in de apparatenlijst (naam, soort, tijdstip).
  if (extra) await registerDevice(sb, fid, true).catch(() => undefined);
  const at = new Date().toISOString();
  localStorage.setItem('leeravontuur-last-sync', at);
  return { pushed, pulled, at };
}

// ---------- 7.0: synchronisatiestatus ----------
export type SyncState = { kind: 'uit' } | { kind: 'bezig' } | { kind: 'ok'; at: string } | { kind: 'offline'; at?: string } | { kind: 'fout'; message: string; at?: string; reason?: SyncErrorKind };
let running: Promise<SyncReport | null> | null = null;
let lastRun = 0;
function publish(st: SyncState) {
  localStorage.setItem('leeravontuur-sync-state', JSON.stringify(st));
  window.dispatchEvent(new CustomEvent('lv-sync-state', { detail: st }));
}
export function readSyncState(): SyncState {
  try { return JSON.parse(localStorage.getItem('leeravontuur-sync-state') ?? '') as SyncState; } catch { return { kind: 'uit' }; }
}
/** Synchroniseert veilig: nooit twee tegelijk, hoogstens om de 30 s (tenzij force). */
export function syncNow(force = false): Promise<SyncReport | null> {
  if (running) return running;
  if (!force && Date.now() - lastRun < 30_000) return Promise.resolve(null);
  if (typeof navigator !== 'undefined' && navigator.onLine === false) { publish({ kind: 'offline', at: localStorage.getItem('leeravontuur-last-sync') ?? undefined }); return Promise.resolve(null); }
  lastRun = Date.now();
  publish({ kind: 'bezig' });
  running = syncTablet()
    .then((r) => { publish(r ? { kind: 'ok', at: r.at } : { kind: 'uit' }); return r; })
    .catch((e) => {
      const reason = classifySyncError(e);
      const at = localStorage.getItem('leeravontuur-last-sync') ?? undefined;
      publish(reason === 'offline' ? { kind: 'offline', at } : { kind: 'fout', reason, message: e instanceof SyncError ? e.message : SYNC_ERROR_TEXT[reason], at });
      return null;
    })
    .finally(() => { running = null; });
  return running;
}

// ---------- Ouder op de gsm (rechtstreeks in de cloud) ----------
export async function remoteChildren() {
  const sb = await supabase();
  const { data } = await sb.from('children').select('id, display_name, grade').order('display_name');
  return (data ?? []) as { id: string; display_name: string; grade: number }[];
}
/** Gsm: lees of Arabisch en islamitische inhoud aan staat (uit het gesynchroniseerde profiel). null = tablet nog niet gesynchroniseerd. */
export async function remoteArabic(childId: string): Promise<boolean | null> {
  const sb = await supabase();
  const { data } = await sb.from('child_records').select('payload').eq('store', 'profile').eq('id', childId).maybeSingle();
  const p = (data as { payload?: { arabicEnabled?: unknown } } | null)?.payload;
  return p ? p.arabicEnabled === true : null;
}
/**
 * Gsm: zet Arabisch en islamitische inhoud aan of uit voor één kind. Schrijft een
 * nieuwere versie van het profiel; de tablet neemt die over bij de volgende sync.
 * Enkel dit ene veld verandert; de rest van het profiel blijft zoals de tablet het stuurde.
 */
export async function remoteSetArabic(childId: string, on: boolean): Promise<void> {
  const sb = await supabase();
  const { data, error } = await sb.from('child_records').select('payload, updated_at').eq('store', 'profile').eq('id', childId).maybeSingle();
  if (error) throw new Error('Kon het profiel niet ophalen. Is er internet?');
  const row = data as { payload: Record<string, unknown>; updated_at: string } | null;
  if (!row) throw new Error('Zet op de tablet eerst "Voortgang synchroniseren" aan (Voor ouders › Gezin & apparaten).');
  // Altijd nieuwer dan de laatste versie, ook als de klok van de tablet wat voorloopt.
  const when = new Date(Math.max(Date.now(), new Date(row.updated_at).getTime() + 1000)).toISOString();
  const payload = { ...row.payload, arabicEnabled: on, updatedAt: when };
  const { data: upd, error: e2 } = await sb.from('child_records').update({ payload, updated_at: when }).eq('store', 'profile').eq('id', childId).select('updated_at');
  if (e2 || !upd?.length) throw new Error('Opslaan lukte niet. Probeer opnieuw.');
}
export async function remoteBalance(childId: string): Promise<{ xp: number; coins: number }> {
  const sb = await supabase();
  const { data } = await sb.from('ledger_entries').select('kind, amount').eq('child_id', childId).limit(20000);
  const rows = (data ?? []) as { kind: string; amount: number }[];
  return { xp: rows.filter((r) => r.kind === 'xp').reduce((s, r) => s + r.amount, 0), coins: rows.filter((r) => r.kind === 'coins').reduce((s, r) => s + r.amount, 0) };
}
export async function remoteSummary(childId: string) {
  const sb = await supabase();
  const { data } = await sb.from('progress_summaries').select('payload, updated_at').eq('child_id', childId).maybeSingle();
  return data as null | { payload: import('../homework/hwStats').HwSummary & { learning?: LearningSummary }; updated_at: string };
}
export async function remoteLists(childId: string): Promise<WordList[]> {
  const sb = await supabase();
  const { data } = await sb.from('word_lists').select('*').eq('child_id', childId).eq('deleted', false).order('week', { ascending: false });
  return ((data ?? []) as Row[]).map(fromCloudList);
}
export async function remoteSaveList(l: WordList) {
  const st = await cloudStatus();
  if (!st.familyId) throw new Error('Niet gekoppeld');
  const sb = await supabase();
  const { error } = await sb.from('word_lists').upsert(toCloudList({ ...l, updatedAt: new Date().toISOString() }, st.familyId));
  if (error) throw new Error('Opslaan lukte niet.');
}
export async function remoteDeleteList(id: string) {
  const sb = await supabase();
  await sb.from('word_lists').update({ deleted: true, updated_at: new Date().toISOString() }).eq('id', id);
}
export async function remoteTests(childId: string): Promise<PlannedTest[]> {
  const sb = await supabase();
  const { data } = await sb.from('planned_tests').select('*').eq('child_id', childId).eq('deleted', false).order('test_date');
  return ((data ?? []) as Row[]).map(fromCloudTest);
}
export async function remoteSaveTest(t: PlannedTest) {
  const st = await cloudStatus();
  if (!st.familyId) throw new Error('Niet gekoppeld');
  const sb = await supabase();
  const { error } = await sb.from('planned_tests').upsert(toCloudTest({ ...t, updatedAt: new Date().toISOString() }, st.familyId, await auditSchemaReady(sb)));
  if (error) throw new Error('Opslaan lukte niet.');
}
export async function remoteAddHomework(childId: string, title: string, subject: Homework['subject'], body: string) {
  const st = await cloudStatus();
  if (!st.familyId) throw new Error('Niet gekoppeld');
  const sb = await supabase();
  const { error } = await sb.from('homework_items').insert({ id: crypto.randomUUID(), family_id: st.familyId, child_id: childId, title: title.slice(0, 80), subject, body: body.slice(0, 6000) });
  if (error) throw new Error('Opslaan lukte niet.');
}
