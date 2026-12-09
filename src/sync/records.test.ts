// Synchronisatie 7.0 met een nagebootste Supabase die dezelfde regels volgt als
// de echte databank (trigger: enkel nieuwere versie, onveranderbaar blijft).
// Twee "toestellen" = twee keer een lege IndexedDB na elkaar.
import { beforeEach, describe, expect, it } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { resetDBForTests } from '../db/db';
import * as repo from '../db/repo';
import { clampFuture, fullSync, resetWatermarks, shouldApply, validRemote, versionOf } from './records';
import type { LessonResult } from '../domain/types';

type Row = Record<string, unknown>;
function fakeCloud() {
  const tables: Record<string, Map<string, Row>> = { child_records: new Map(), ledger_entries: new Map(), children: new Map() };
  let clock = 0;
  const now = () => new Date(Date.UTC(2026, 11, 8, 12, 0, clock++)).toISOString();
  const key = (t: string, r: Row) => (t === 'child_records' ? `${r.family_id}|${r.store}|${r.id}` : String(r.id));
  const sb = {
    from(t: string) {
      const filters: ((r: Row) => boolean)[] = [];
      let lo = 0, hi = 1e9; const orderBy: string[] = [];
      const q = {
        upsert(rows: Row[], opts: { ignoreDuplicates?: boolean } = {}) {
          for (const r of rows) {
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
        then(res: (v: { data: Row[]; error: null }) => void) {
          const data = [...tables[t].values()].filter((r) => filters.every((f) => f(r))).sort((a, b) => { for (const o of orderBy) { const d = String(a[o]).localeCompare(String(b[o])); if (d) return d; } return 0; }).slice(lo, hi + 1);
          res({ data, error: null });
        }
      };
      return q;
    },
    rpc() { return Promise.resolve({ error: null }); }
  };
  return { sb: sb as unknown as SupabaseClient, tables };
}

const FID = 'fam-1';
const mk = () => repo.newProfile({ name: 'Mila', age: 8, grade: 3, avatar: { kind: 'eigen', emoji: '🙂', accessories: [] }, favoriteColors: [], favoriteThemes: ['oceaan'], theme: 'oceaan', arabicLevel: 0, arabicEnabled: false });
const result = (childId: string, lessonId: string, sessionId: string): LessonResult => ({ id: `${childId}:${lessonId}:${sessionId}`, childId, lessonId, subject: 'rekenen', sessionId, correctFirstTry: 5, correctAfterHint: 1, total: 6, seconds: 300, at: '2026-12-08T09:00:00.000Z' });

async function newDevice() {
  await resetDBForTests();
  localStorage.clear();
}

beforeEach(newDevice);

describe('synchronisatie tussen toestellen', () => {
  it('voortgang, XP en munten komen terug op een nieuw toestel, zonder dubbels', async () => {
    const cloud = fakeCloud();
    const kid = mk();
    await repo.saveProfile(kid);
    await repo.saveResult(result(kid.id, 'g3-w15-l1', 's1'));
    await repo.saveResult(result(kid.id, 'g3-w15-l2', 's2'));
    const before = await repo.balances(kid.id);
    expect(before.xp).toBeGreaterThan(0);
    await fullSync(cloud.sb, FID, [kid.id]);
    // nog eens: niets dubbel
    await fullSync(cloud.sb, FID, [kid.id]);
    const ledgerRows = cloud.tables.ledger_entries.size;

    // Tablet → nieuwe gsm
    await newDevice();
    expect(await repo.listProfiles()).toHaveLength(0);
    const rep = await fullSync(cloud.sb, FID, []);
    expect(rep.newChildren).toEqual([kid.id]);
    const p = await repo.getProfile(kid.id);
    expect(p?.name).toBe('Mila');
    expect((await repo.byChild('results', kid.id)).map((r) => r.lessonId).sort()).toEqual(['g3-w15-l1', 'g3-w15-l2']);
    expect(await repo.balances(kid.id)).toEqual(before);
    // Op de gsm opnieuw synchroniseren: geen extra boekingen
    await fullSync(cloud.sb, FID, [kid.id]);
    expect(cloud.tables.ledger_entries.size).toBe(ledgerRows);
    // Dezelfde les nog eens opslaan op de gsm geeft geen dubbele beloning
    await repo.saveResult(result(kid.id, 'g3-w15-l1', 's1'));
    expect(await repo.balances(kid.id)).toEqual(before);
  });

  it('een lege cloud overschrijft nooit lokale voortgang', async () => {
    const cloud = fakeCloud();
    const kid = mk();
    await repo.saveProfile(kid);
    await repo.saveResult(result(kid.id, 'g3-w15-l1', 's1'));
    const before = await repo.balances(kid.id);
    await fullSync(cloud.sb, FID, [kid.id]);
    expect((await repo.byChild('results', kid.id))).toHaveLength(1);
    expect(await repo.balances(kid.id)).toEqual(before);
    expect(cloud.tables.child_records.size).toBeGreaterThan(0);
  });

  it('een oudere profielversie van een ander toestel overschrijft de nieuwere niet', async () => {
    const cloud = fakeCloud();
    const kid = mk();
    await repo.saveProfile(kid);
    await fullSync(cloud.sb, FID, [kid.id]);
    // Toestel B haalt op en wijzigt het thema (nieuwer)
    await newDevice();
    await fullSync(cloud.sb, FID, []);
    await new Promise((r) => setTimeout(r, 5));
    await repo.saveProfile({ ...(await repo.getProfile(kid.id))!, theme: 'ruimte' });
    await fullSync(cloud.sb, FID, [kid.id]);
    // Toestel A (oud profiel, oudere versie) probeert te versturen
    const oldVersion = { ...kid, theme: 'dino' as const, updatedAt: '2026-01-01T00:00:00.000Z' };
    await cloud.sb.from('child_records').upsert([{ family_id: FID, child_id: kid.id, store: 'profile', id: kid.id, payload: oldVersion, immutable: false, updated_at: oldVersion.updatedAt }]);
    const row = cloud.tables.child_records.get(`${FID}|profile|${kid.id}`)!;
    expect((row.payload as { theme: string }).theme).toBe('ruimte');
  });

  it('regels: onveranderbaar wint altijd lokaal, veranderbaar enkel als nieuwer', () => {
    expect(shouldApply('results', { id: 'x' }, '2030-01-01T00:00:00Z')).toBe(false);
    expect(shouldApply('results', undefined, '2020-01-01T00:00:00Z')).toBe(true);
    expect(shouldApply('profile', { id: 'k', updatedAt: '2026-12-08T10:00:00Z' }, '2026-12-08T09:00:00Z')).toBe(false);
    expect(shouldApply('profile', { id: 'k', updatedAt: '2026-12-08T10:00:00Z' }, '2026-12-08T11:00:00Z')).toBe(true);
    expect(versionOf('spelling', { id: 's', history: [{ at: '2026-12-01T00:00:00Z' }, { at: '2026-12-05T00:00:00Z' }] })).toBe('2026-12-05T00:00:00.000Z');
  });

  it('weigert vreemde records uit de cloud', () => {
    expect(validRemote({ child_id: 'k', store: 'results', id: 'r', payload: { id: 'r', childId: 'ander' }, immutable: true, updated_at: '' })).toBe(false);
    expect(validRemote({ child_id: 'k', store: 'hacker' as never, id: 'r', payload: { id: 'r', childId: 'k' }, immutable: true, updated_at: '' })).toBe(false);
    expect(validRemote({ child_id: 'k', store: 'profile', id: 'k', payload: { id: 'k', name: 'X', grade: 3 }, immutable: false, updated_at: '' })).toBe(true);
  });

  it('watermerken resetten laat alles opnieuw versturen zonder dubbels', async () => {
    const cloud = fakeCloud();
    const kid = mk();
    await repo.saveProfile(kid);
    await repo.saveResult(result(kid.id, 'g3-w15-l1', 's1'));
    await fullSync(cloud.sb, FID, [kid.id]);
    const n = cloud.tables.child_records.size;
    resetWatermarks([kid.id]);
    await fullSync(cloud.sb, FID, [kid.id]);
    expect(cloud.tables.child_records.size).toBe(n);
  });
});

describe('gevoelige velden', () => {
  it('stuurt het levensbeschouwelijk vak nooit naar de cloud', async () => {
    const { toCloudRecord } = await import('./records');
    const c = toCloudRecord('profile', { id: 'k1', name: 'Testkind', grade: 3, schoolCourse: 'islam', updatedAt: '2026-12-08T09:00:00Z' } as never, 'fam');
    expect(JSON.stringify(c.payload)).not.toContain('schoolCourse');
    expect((c.payload as unknown as { name: string }).name).toBe('Testkind');
  });
  it('stuurt persoonlijke leerondersteuning nooit naar de cloud (profiel en pogingen)', async () => {
    const { toCloudRecord } = await import('./records');
    const p = toCloudRecord('profile', { id: 'k1', name: 'Testkind', support: { reading: { font: 'opendyslexic' } }, updatedAt: '2026-12-08T09:00:00Z' } as never, 'fam');
    expect(JSON.stringify(p.payload)).not.toContain('support');
    const a = toCloudRecord('attempts', { id: 'p1', childId: 'k1', correct: true, support: ['lettergrepen'], at: '2026-12-08T09:00:00Z' } as never, 'fam');
    expect(JSON.stringify(a.payload)).not.toContain('lettergrepen');
    expect((a.payload as unknown as { correct: boolean }).correct).toBe(true);
  });
});

describe('na de code-review', () => {
  it('spelling heeft een echte tijdstempel als versie (niet enkel de dag)', () => {
    const r = { id: 'k:boom', childId: 'k', history: [{ at: '2026-12-08', ok: true }], updatedAt: '2026-12-08T15:30:00.000Z' };
    expect(versionOf('spelling', r)).toBe('2026-12-08T15:30:00.000Z');
  });
  it('een klok in de toekomst wordt begrensd', () => {
    const now = Date.parse('2026-12-08T12:00:00Z');
    expect(clampFuture('2030-01-01T00:00:00.000Z', now)).toBe('2026-12-08T12:05:00.000Z');
    expect(clampFuture('2026-12-08T11:00:00.000Z', now)).toBe('2026-12-08T11:00:00.000Z');
  });
  it('een onbekend leerjaar uit de cloud wordt geweigerd', () => {
    expect(validRemote({ id: 'k', child_id: 'k', store: 'profile', payload: { id: 'k', name: 'X', grade: 99 }, immutable: false, updated_at: '2026-12-08T00:00:00Z' })).toBe(false);
    expect(validRemote({ id: 'k', child_id: 'k', store: 'profile', payload: { id: 'k', name: 'X', grade: 6 }, immutable: false, updated_at: '2026-12-08T00:00:00Z' })).toBe(true);
  });
  it('watermerken horen bij een gezin: een ander gezin krijgt alles opnieuw', async () => {
    const a = fakeCloud();
    const b = fakeCloud();
    const kid = mk();
    await repo.saveProfile(kid);
    await repo.saveResult(result(kid.id, 'g3-w15-l1', 's1'));
    await fullSync(a.sb, 'fam-a', [kid.id]);
    await fullSync(b.sb, 'fam-b', [kid.id]);
    expect([...b.tables.child_records.values()].filter((r) => r.store === 'results')).toHaveLength(1);
    expect(b.tables.ledger_entries.size).toBe(a.tables.ledger_entries.size);
  });
});
