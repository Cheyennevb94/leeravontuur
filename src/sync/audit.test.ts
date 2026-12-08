// Audit 8/12 (punt 1): offline, conflicten, dubbele beloningen, nieuwe soorten
// gegevens (huiswerk, beloningen, rapporten), back-up en herstel, en de
// bescherming van lokale gegevens bij de overstap naar de cloud.
// Enkel fictieve kinderen en gegevens.
import { beforeEach, describe, expect, it } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getDB, resetDBForTests } from '../db/db';
import * as repo from '../db/repo';
import { putHw, getHw, deleteHw } from '../homework/hwRepo';
import { saveReport, listReports } from '../homework/reportRepo';
import type { SchoolReport } from '../homework/report';
import type { Homework } from '../homework/types';
import type { LessonResult, RewardItem } from '../domain/types';
import { classifySyncError, fullSync, pushChild, storesFor, SyncError, toCloudRecord, validRemote, type SyncOptions } from './records';
import { platformFrom, thisDevice, setThisDeviceName } from './device';
import { deletedIds } from './tombstones';
import { fromCloudTest, toCloudTest } from './sync';
import { DEFAULT_LOOK, HAIR_STYLES, OUTFITS, PETS, sanitizeLook } from '../domain/avatar';

type Row = Record<string, unknown>;
/** Nagebootste Supabase met dezelfde regels als de echte databank; `down` = geen internet. */
function fakeCloud() {
  const tables: Record<string, Map<string, Row>> = { child_records: new Map(), ledger_entries: new Map(), children: new Map() };
  const state = { down: false, oldSchema: false };
  let clock = 0;
  const now = () => new Date(Date.UTC(2026, 11, 8, 12, 0, clock++)).toISOString();
  const key = (t: string, r: Row) => (t === 'child_records' ? `${r.family_id}|${r.store}|${r.id}` : String(r.id));
  const NEW = ['homework', 'requests', 'settings', 'schoolreports'];
  const offline = { message: 'TypeError: Failed to fetch' };
  const sb = {
    from(t: string) {
      const filters: ((r: Row) => boolean)[] = [];
      let lo = 0, hi = 1e9; const orderBy: string[] = [];
      const q = {
        upsert(rows: Row[] | Row, opts: { ignoreDuplicates?: boolean } = {}) {
          if (state.down) return Promise.resolve({ error: offline });
          for (const r of Array.isArray(rows) ? rows : [rows]) {
            if (t === 'child_records' && state.oldSchema && NEW.includes(String(r.store))) return Promise.resolve({ error: { code: '23514', message: 'violates check constraint' } });
            const k = key(t, r);
            const old = tables[t].get(k);
            if (!old) { tables[t].set(k, { ...r, synced_at: now(), created_at: now() }); continue; }
            if (opts.ignoreDuplicates) continue;
            if (t === 'child_records') {
              if (old.immutable) continue;
              if (String(r.updated_at) <= String(old.updated_at)) continue;
              tables[t].set(k, { ...r, immutable: false, synced_at: now() });
            } else tables[t].set(k, { ...old, ...r });
          }
          return Promise.resolve({ error: null });
        },
        select() { return q; },
        eq(c: string, v: unknown) { filters.push((r) => r[c] === v); return q; },
        gt(c: string, v: string) { filters.push((r) => String(r[c]) > v); return q; },
        order(c: string) { orderBy.push(c); return q; },
        range(a: number, b: number) { lo = a; hi = b; return q; },
        then(res: (v: { data: Row[] | null; error: unknown }) => void) {
          if (state.down) return res({ data: null, error: offline });
          const data = [...tables[t].values()].filter((r) => filters.every((f) => f(r))).sort((a, b) => { for (const o of orderBy) { const d = String(a[o]).localeCompare(String(b[o])); if (d) return d; } return 0; }).slice(lo, hi + 1);
          res({ data, error: null });
        }
      };
      return q;
    },
    rpc() { return Promise.resolve({ error: state.down ? offline : null }); }
  };
  return { sb: sb as unknown as SupabaseClient, tables, state };
}

const FID = 'fam-test';
const ALL: SyncOptions = { extra: true, reports: false };
const WITH_REPORTS: SyncOptions = { extra: true, reports: true };
const mk = (name = 'Testkind') => repo.newProfile({ name, age: 8, grade: 3, avatar: { kind: 'eigen', emoji: '🙂', accessories: [] }, favoriteColors: [], favoriteThemes: ['oceaan'], theme: 'oceaan', arabicLevel: 0, arabicEnabled: false });
const result = (childId: string, lessonId: string, sessionId: string): LessonResult => ({ id: `${childId}:${lessonId}:${sessionId}`, childId, lessonId, subject: 'rekenen', sessionId, correctFirstTry: 5, correctAfterHint: 1, total: 6, seconds: 300, at: '2026-12-08T09:00:00.000Z' });
const hw = (childId: string, id: string, updatedAt: string, solved = false): Homework => ({ id, childId, title: 'Rekenen blz. 12', subject: 'rekenen', subjectGuess: 'rekenen', text: '12 + 9 =\n35 - 8 =', exercises: [{ id: 'e1', text: '12 + 9 =', kind: 'som' }], createdAt: '2026-12-08T08:00:00.000Z', source: 'manueel', progress: solved ? { e1: { hints: 0, solo: true, done: true, aiCalls: 0 } } : {}, updatedAt });
const report = (childId: string): SchoolReport => ({
  id: 'rap1', childId, title: 'Kerstrapport', period: 'Kerst', date: '2026-12-20', source: 'manueel', createdAt: '2026-12-20T10:00:00.000Z', updatedAt: '2026-12-20T10:00:00.000Z',
  teacherComment: 'Fictieve opmerking van de juf',
  lines: [
    { id: 'l1', subject: 'wiskunde' as SchoolReport['lines'][number]['subject'], part: 'Getallenkennis', scale: 'punten' as SchoolReport['lines'][number]['scale'], score: 18, max: 20, raw: 'Getallenkennis 18/20', unsure: false, confirmed: true },
    { id: 'l2', subject: 'levensbeschouwing', part: '', scale: 'punten' as SchoolReport['lines'][number]['scale'], score: 9, max: 10, raw: 'Godsdienst 9/10', unsure: false, confirmed: true }
  ]
});

async function newDevice() {
  await resetDBForTests();
  localStorage.clear();
}
beforeEach(newDevice);

describe('offline synchroniseren', () => {
  it('zonder internet blijft alles lokaal; later gaat alles alsnog mee', async () => {
    const cloud = fakeCloud();
    const kid = mk();
    await repo.saveProfile(kid);
    await fullSync(cloud.sb, FID, [kid.id], ALL);
    cloud.state.down = true;
    await repo.saveResult({ ...result(kid.id, 'g3-w15-l1', 'offline1'), at: new Date().toISOString() });
    await putHw('homework', hw(kid.id, 'hw-offline', new Date().toISOString()));
    const err = await fullSync(cloud.sb, FID, [kid.id], ALL).catch((e) => e);
    expect(err).toBeInstanceOf(SyncError);
    expect((err as SyncError).kind).toBe('offline');
    // lokaal niets verloren
    expect(await repo.byChild('results', kid.id)).toHaveLength(1);
    expect(await getHw('homework', 'hw-offline')).toBeTruthy();
    // internet terug: de wachtrij (alles sinds het watermerk) gaat mee
    cloud.state.down = false;
    await fullSync(cloud.sb, FID, [kid.id], ALL);
    const stores = [...cloud.tables.child_records.values()].map((r) => `${r.store}:${r.id}`);
    expect(stores).toContain(`results:${kid.id}:g3-w15-l1:offline1`);
    expect(stores).toContain('homework:hw-offline');
    expect([...cloud.tables.ledger_entries.values()].some((e) => String(e.id).includes('offline1'))).toBe(true);
  });

  it('een mislukte verzending schuift het watermerk niet op', async () => {
    const cloud = fakeCloud();
    const kid = mk();
    await repo.saveProfile(kid);
    cloud.state.down = true;
    await expect(pushChild(cloud.sb, FID, kid.id, ALL)).rejects.toBeInstanceOf(SyncError);
    expect(localStorage.getItem(`lv-sync-push:${FID}:${kid.id}`)).toBeNull();
  });
});

describe('conflicten: nieuwste wint, nooit oudere over nieuwere', () => {
  it('huiswerk: oudere versie uit de cloud overschrijft lokale vooruitgang niet', async () => {
    const cloud = fakeCloud();
    const kid = mk();
    await repo.saveProfile(kid);
    await putHw('homework', hw(kid.id, 'hw-1', '2026-12-08T10:00:00.000Z'));
    await fullSync(cloud.sb, FID, [kid.id], ALL);
    // Toestel B haalt op en lost de oefening op (nieuwer)
    await newDevice();
    await fullSync(cloud.sb, FID, [], ALL);
    expect(await getHw('homework', 'hw-1')).toBeTruthy();
    await putHw('homework', hw(kid.id, 'hw-1', '2026-12-08T11:00:00.000Z', true));
    await fullSync(cloud.sb, FID, [kid.id], ALL);
    // Een oud toestel stuurt nog de oude versie
    await cloud.sb.from('child_records').upsert([toCloudRecord('homework', hw(kid.id, 'hw-1', '2026-12-08T09:00:00.000Z') as never, FID)]);
    await fullSync(cloud.sb, FID, [kid.id], ALL);
    expect((await getHw('homework', 'hw-1'))?.progress.e1?.done).toBe(true);
  });

  it('beloningsaanvraag: goedkeuring op de gsm komt op de tablet, munten maar één keer afgeboekt', async () => {
    const cloud = fakeCloud();
    const kid = mk();
    await repo.saveProfile(kid);
    await repo.addLedger([{ id: 'test:start', childId: kid.id, kind: 'coins', amount: 50, reason: 'test', at: '2026-12-08T08:00:00.000Z' }]);
    const reward: RewardItem = { id: 'rw1', title: 'Samen een spel', emoji: '🎲', price: 20, type: 'echt', active: true, childIds: 'all' };
    const req = await repo.requestReward(kid.id, reward);
    if (req === 'te-weinig') throw new Error('test');
    await fullSync(cloud.sb, FID, [kid.id], ALL);
    // Toestel B (gsm van de ouder) keurt goed
    await newDevice();
    await fullSync(cloud.sb, FID, [], ALL);
    await repo.decideRequest(req.id, true);
    await fullSync(cloud.sb, FID, [kid.id], ALL);
    const coinsB = (await repo.balances(kid.id)).coins;
    expect(coinsB).toBe(30);
    // Tablet keurt (nog niet gesynchroniseerd) ook goed: zelfde boekings-id
    await newDevice();
    await fullSync(cloud.sb, FID, [], ALL);
    expect((await repo.byChild('requests', kid.id))[0].status).toBe('goedgekeurd');
    await repo.decideRequest(req.id, true); // doet niets meer
    await fullSync(cloud.sb, FID, [kid.id], ALL);
    expect((await repo.balances(kid.id)).coins).toBe(30);
    expect([...cloud.tables.ledger_entries.values()].filter((e) => e.id === `spend:${req.id}`)).toHaveLength(1);
  });
});

describe('dubbele beloningen', () => {
  it('dezelfde boeking twee keer = één boeking, lokaal en in de cloud', async () => {
    const cloud = fakeCloud();
    const kid = mk();
    await repo.saveProfile(kid);
    const e = { id: 'les:g3-w15-l1:s1:xp', childId: kid.id, kind: 'xp' as const, amount: 10, reason: 'les', at: '2026-12-08T09:00:00.000Z' };
    await repo.addLedger([e]);
    await repo.addLedger([e]);
    expect((await repo.balances(kid.id)).xp).toBe(10);
    await fullSync(cloud.sb, FID, [kid.id], ALL);
    localStorage.clear(); // alles opnieuw versturen
    await fullSync(cloud.sb, FID, [kid.id], ALL);
    expect([...cloud.tables.ledger_entries.values()].filter((x) => x.id === e.id)).toHaveLength(1);
    await newDevice();
    await fullSync(cloud.sb, FID, [], ALL);
    await fullSync(cloud.sb, FID, [kid.id], ALL);
    expect((await repo.balances(kid.id)).xp).toBe(10);
  });
});

describe('nieuwe soorten enkel met bijgewerkte databank', () => {
  it('oude databank: geen huiswerk of beloningen versturen, basis blijft werken', async () => {
    const cloud = fakeCloud();
    cloud.state.oldSchema = true;
    const kid = mk();
    await repo.saveProfile(kid);
    await putHw('homework', hw(kid.id, 'hw-1', '2026-12-08T10:00:00.000Z'));
    await fullSync(cloud.sb, FID, [kid.id]); // standaard: enkel basis
    expect([...cloud.tables.child_records.values()].map((r) => r.store)).toEqual(['profile']);
    expect(storesFor({ extra: false, reports: true })).not.toContain('schoolreports');
  });
  it('databank later bijgewerkt: ook oudere records gaan alsnog mee', async () => {
    const cloud = fakeCloud();
    const kid = mk();
    await repo.saveProfile(kid);
    await putHw('homework', hw(kid.id, 'hw-old', '2026-01-01T10:00:00.000Z'));
    await fullSync(cloud.sb, FID, [kid.id]);
    await fullSync(cloud.sb, FID, [kid.id], ALL);
    expect(cloud.tables.child_records.has(`${FID}|homework|hw-old`)).toBe(true);
  });
  it('fouten krijgen een duidelijke soort', () => {
    expect(classifySyncError({ message: 'Failed to fetch' })).toBe('offline');
    expect(classifySyncError({ message: 'JWT expired', code: 'PGRST301' })).toBe('sessie-verlopen');
    expect(classifySyncError({ message: 'new row violates row-level security policy', code: '42501' })).toBe('niet-aangemeld');
    expect(classifySyncError({ message: 'violates check constraint', code: '23514' })).toBe('database-oud');
    expect(classifySyncError({ message: 'boom', code: 'XX000' })).toBe('server');
  });
});

describe('schoolrapporten (gevoelig)', () => {
  it('standaard gaan ze nooit mee', async () => {
    const cloud = fakeCloud();
    const kid = mk();
    await repo.saveProfile(kid);
    await saveReport(report(kid.id));
    await fullSync(cloud.sb, FID, [kid.id], ALL);
    expect([...cloud.tables.child_records.values()].some((r) => r.store === 'schoolreports')).toBe(false);
  });
  it('na uitdrukkelijk aanzetten: zonder godsdienst, opmerking juf of ruwe tekst; lokaal blijft alles', async () => {
    const cloud = fakeCloud();
    const kid = mk();
    await repo.saveProfile(kid);
    await saveReport(report(kid.id));
    await fullSync(cloud.sb, FID, [kid.id], WITH_REPORTS);
    const rows = [...cloud.tables.child_records.values()].filter((r) => r.store === 'schoolreports');
    expect(rows).toHaveLength(1);
    const txt = JSON.stringify(rows[0].payload);
    expect(txt).not.toMatch(/Godsdienst|levensbeschouwing|Fictieve opmerking|18\/20/);
    expect(txt).toContain('Getallenkennis');
    // Lokaal blijft het volledige rapport
    expect((await listReports(kid.id))[0].teacherComment).toBe('Fictieve opmerking van de juf');
    // Nieuw toestel: krijgt het rapport zonder gevoelige delen
    await newDevice();
    await fullSync(cloud.sb, FID, [], WITH_REPORTS);
    const got = (await listReports(kid.id))[0];
    expect(got.lines.map((l) => l.id)).toEqual(['l1']);
    expect(got.teacherComment).toBe('');
  });
  it('een nieuwere versie uit de cloud behoudt de lokale gevoelige delen', async () => {
    const { mergeReport } = await import('./records');
    const local = report('k');
    const remote = { ...local, teacherComment: '', updatedAt: '2026-12-21T10:00:00.000Z', lines: [{ ...local.lines[0], score: 19, raw: '' }] };
    const m = mergeReport(local, remote);
    expect(m.teacherComment).toBe('Fictieve opmerking van de juf');
    expect(m.lines.find((l) => l.id === 'l1')?.score).toBe(19);
    expect(m.lines.find((l) => l.id === 'l1')?.raw).toBe('Getallenkennis 18/20');
    expect(m.lines.some((l) => l.subject === 'levensbeschouwing')).toBe(true);
  });
  it('weigert rapporten met godsdienst of van een ander kind', () => {
    const p = { id: 'schoolrapport:k:r1', childId: 'k', report: { ...report('k') } };
    expect(validRemote({ child_id: 'k', store: 'schoolreports', id: p.id, payload: p as never, immutable: false, updated_at: '' })).toBe(false);
    const clean = { ...p, report: { ...report('k'), lines: [report('k').lines[0]] } };
    expect(validRemote({ child_id: 'k', store: 'schoolreports', id: p.id, payload: clean as never, immutable: false, updated_at: '' })).toBe(true);
    expect(validRemote({ child_id: 'ander', store: 'schoolreports', id: p.id, payload: { ...clean, childId: 'ander' } as never, immutable: false, updated_at: '' })).toBe(false);
  });
});

describe('beloningenlijst van het gezin', () => {
  it('een nieuwe beloning op de gsm verschijnt op de tablet; eerste keer niets kwijt', async () => {
    const cloud = fakeCloud();
    const kid = mk();
    await repo.saveProfile(kid);
    const p = await repo.getParent();
    await repo.saveParent({ ...p, rewards: [...p.rewards, { id: 'tablet-1', title: 'Extra voorleesverhaal', emoji: '📖', price: 15, type: 'echt', active: true, childIds: 'all' }] });
    await fullSync(cloud.sb, FID, [kid.id], ALL);
    // gsm: eigen lijst met één andere beloning, eerste synchronisatie = samenvoegen
    await newDevice();
    const q = await repo.getParent();
    await repo.saveParent({ ...q, rewards: [...q.rewards, { id: 'gsm-1', title: 'Naar het park', emoji: '🌳', price: 30, type: 'echt', active: true, childIds: 'all' }] });
    await fullSync(cloud.sb, FID, [], ALL);
    const ids = (await repo.getParent()).rewards.map((r) => r.id);
    expect(ids).toContain('tablet-1');
    expect(ids).toContain('gsm-1');
    // de samengevoegde lijst staat nu ook in de cloud (voor de tablet)
    const row = [...cloud.tables.child_records.values()].find((r) => r.store === 'settings')!;
    expect(((row.payload as { rewards: RewardItem[] }).rewards).map((r) => r.id)).toEqual(expect.arrayContaining(['tablet-1', 'gsm-1']));
  });
  it('weigert ongeldige beloningen', () => {
    const bad = { id: 'beloningen', childId: '_gezin', rewards: [{ id: 'x', title: 'X', emoji: '🎁', price: -5, type: 'echt', active: true, childIds: 'all' }] };
    expect(validRemote({ child_id: '_gezin', store: 'settings', id: 'beloningen', payload: bad as never, immutable: false, updated_at: '' })).toBe(false);
  });
});

describe('back-up en herstel (fictieve gegevens)', () => {
  it('alles komt terug, ook huiswerk, aanvragen en rapporten; pincode nooit', async () => {
    const kid = mk('Fictief');
    await repo.saveProfile(kid);
    await repo.saveResult(result(kid.id, 'g3-w15-l1', 's1'));
    await putHw('homework', hw(kid.id, 'hw-b', '2026-12-08T10:00:00.000Z'));
    await putHw('tests', { id: 'toets-b', childId: kid.id, title: 'Tafels', subject: 'rekenen', date: '2026-12-15', topic: 'rekenen:tafels', tables: [2, 5], updatedAt: '2026-12-08T10:00:00.000Z' });
    await saveReport(report(kid.id));
    await repo.addLedger([{ id: 'b:coins', childId: kid.id, kind: 'coins', amount: 40, reason: 'test', at: '2026-12-08T08:00:00.000Z' }]);
    const r = await repo.requestReward(kid.id, { id: 'rw', title: 'Spel', emoji: '🎲', price: 10, type: 'echt', active: true, childIds: 'all' });
    expect(r).not.toBe('te-weinig');
    const before = await repo.balances(kid.id);
    const backup = JSON.parse(JSON.stringify(await repo.exportBackup()));
    expect(JSON.stringify(backup)).not.toMatch(/pinHash|pinSalt/);
    await newDevice();
    await repo.restoreBackup(backup, 'vervangen');
    expect((await repo.getProfile(kid.id))?.name).toBe('Fictief');
    expect(await repo.balances(kid.id)).toEqual(before);
    expect(await getHw('homework', 'hw-b')).toBeTruthy();
    expect((await getHw('tests', 'toets-b'))?.tables).toEqual([2, 5]);
    expect(await repo.byChild('requests', kid.id)).toHaveLength(1);
    expect((await listReports(kid.id))[0].teacherComment).toBe('Fictieve opmerking van de juf');
    // nog eens herstellen (samenvoegen) geeft geen dubbels
    await repo.restoreBackup(backup, 'samenvoegen');
    expect(await repo.balances(kid.id)).toEqual(before);
  });
});

describe('overstap naar de cloud beschermt lokale gegevens', () => {
  it('veiligheidskopie vooraf, eerste blijft bewaard; oudere cloudversie overschrijft niets', async () => {
    const cloud = fakeCloud();
    const kid = mk();
    await repo.saveProfile({ ...kid, theme: 'ruimte' });
    await repo.saveResult(result(kid.id, 'g3-w15-l1', 's1'));
    // Er staat al een oudere versie van hetzelfde kind in de cloud (bv. van een oude tablet)
    await cloud.sb.from('child_records').upsert([{ family_id: FID, child_id: kid.id, store: 'profile', id: kid.id, payload: { ...kid, theme: 'dino', updatedAt: '2026-01-01T00:00:00.000Z' }, immutable: false, updated_at: '2026-01-01T00:00:00.000Z' }]);
    expect(await repo.keepSafetyBackup()).toBe(true);
    await fullSync(cloud.sb, FID, [kid.id], ALL);
    expect((await repo.getProfile(kid.id))?.theme).toBe('ruimte');
    expect(await repo.byChild('results', kid.id)).toHaveLength(1);
    expect(await repo.keepSafetyBackup()).toBe(false); // nooit overschreven
    const safety = (await (await getDB()).get('meta', 'backup-voor-sync')) as unknown as { backup: { profiles: { id: string }[] } };
    expect(safety.backup.profiles[0].id).toBe(kid.id);
  });
  it('onbekende avatarvelden (nieuwe avatarstudio) blijven behouden bij synchronisatie', async () => {
    const cloud = fakeCloud();
    const kid = mk();
    const avatar = { ...kid.avatar, model: 'avonturier', outfit: { top: 'jas-rood', shoes: 'laarzen' }, colors: ['#ff0000'], parts: { skin: 1, hair: 2, hairColor: 3, shirt: 4, eyes: 1, eyeColor: 2 } };
    await repo.saveProfile({ ...kid, avatar } as never);
    await fullSync(cloud.sb, FID, [kid.id], ALL);
    await newDevice();
    await fullSync(cloud.sb, FID, [], ALL);
    const got = (await repo.getProfile(kid.id))!.avatar as unknown as Record<string, unknown>;
    expect(got.model).toBe('avonturier');
    expect(got.outfit).toEqual({ top: 'jas-rood', shoes: 'laarzen' });
    expect(got.colors).toEqual(['#ff0000']);
    expect((got.parts as Record<string, unknown>).eyeColor).toBe(2);
  });
  it('avatar.look (avatarstudio v5) gaat volledig mee naar een ander toestel', async () => {
    const cloud = fakeCloud();
    const kid = mk();
    const look = { ...DEFAULT_LOOK, hair: HAIR_STYLES[HAIR_STYLES.length - 1].id, hairColor: 2, top: 'hoodie' as const, outfit: OUTFITS[0].id, pet: PETS[0].id, petName: 'Pluis', accessories: [] };
    await repo.saveProfile({ ...kid, avatar: { ...kid.avatar, look } });
    await fullSync(cloud.sb, FID, [kid.id], ALL);
    await newDevice();
    await fullSync(cloud.sb, FID, [], ALL);
    expect((await repo.getProfile(kid.id))!.avatar.look).toEqual(sanitizeLook(look));
    // Een ongeldige look (geen object) wordt nooit doorgelaten.
    const bad = repo.sanitizeProfile({ ...kid, avatar: { ...kid.avatar, look: 'kapot' } } as never);
    expect(bad.avatar.look).toBeUndefined();
  });
  it('gevaarlijke of te grote avatarvelden worden niet doorgelaten', () => {
    const p = repo.sanitizeProfile({ ...mk(), avatar: { kind: 'eigen', emoji: '🙂', accessories: [], fn: () => 1, big: 'x'.repeat(5000), ['__proto__']: { hack: true } } as never });
    const a = p.avatar as unknown as Record<string, unknown>;
    expect(a.fn).toBeUndefined();
    expect(a.big).toBeUndefined();
    expect(({} as Record<string, unknown>).hack).toBeUndefined();
  });
});

describe('toestel en toetsen', () => {
  it('soort toestel en een vaste willekeurige id', () => {
    expect(platformFrom('Mozilla/5.0 (Linux; Android 14; SM-X710)')).toBe('android');
    expect(platformFrom('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe('ios');
    expect(platformFrom('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe('windows');
    const a = thisDevice();
    expect(thisDevice().id).toBe(a.id);
    setThisDeviceName('  Tablet keuken\u0007 ');
    expect(thisDevice().name).toBe('Tablet keuken');
  });
  it('een lokaal gewiste toets wordt onthouden tot de cloud het weet', async () => {
    await putHw('tests', { id: 'toets-x', childId: 'k', title: 'T', subject: 'rekenen', date: '2026-12-15', updatedAt: '2026-12-08T10:00:00.000Z' });
    await deleteHw('tests', 'toets-x');
    expect(deletedIds('tests')).toContain('toets-x');
  });
  it('leerstof en tafels gaan mee met de toets (enkel met bijgewerkte databank)', () => {
    const t = { id: 'toets-1234', childId: 'k', title: 'Tafels', subject: 'rekenen' as const, date: '2026-12-15', topic: 'rekenen:tafels', tables: [2, 5, 99], updatedAt: '2026-12-08T10:00:00.000Z' };
    expect(toCloudTest(t, 'f')).not.toHaveProperty('topic');
    const row = toCloudTest(t, 'f', true);
    expect(row.times_tables).toEqual([2, 5]);
    expect(fromCloudTest({ ...row, updated_at: row.updated_at } as never)).toMatchObject({ topic: 'rekenen:tafels', tables: [2, 5] });
  });
});
