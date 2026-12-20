import { beforeEach, describe, expect, it } from 'vitest';
import { getDB, resetDBForTests } from '../db/db';
import * as repo from '../db/repo';
import { deleteCustomExercise, getDailyGoal, listCustomExercises, saveCustomExercise, saveDailyGoal } from './portalRepo';
import type { CustomExercise } from '../domain/parentPortal';

const mk = (name: string) => repo.newProfile({ name, age: 7, grade: 2, avatar: { kind: 'meisje', emoji: '👧', accessories: [] }, favoriteColors: [], favoriteThemes: [], theme: 'oceaan', arabicLevel: 0, arabicEnabled: false });
const ex = (childId: string, id: string, p: Partial<CustomExercise> = {}): CustomExercise => ({ id, childId, subject: 'rekenen', topic: 'Tafels', question: '3 × 4 = ?', answers: ['12'], options: [], active: true, createdAt: `2026-12-1${id}T10:00:00Z`, updatedAt: '', ...p });

beforeEach(async () => { await resetDBForTests(); });

describe('ouderportaal: opslag per kind', () => {
  it('eigen oefeningen per kind, nieuwste eerst, ongeldige records worden genegeerd', async () => {
    const a = mk('Lina'); const b = mk('Adam');
    await repo.saveProfile(a); await repo.saveProfile(b);
    await saveCustomExercise(ex(a.id, '1'));
    await saveCustomExercise(ex(a.id, '2'));
    await saveCustomExercise(ex(b.id, '3'));
    // een gemanipuleerd record (bv. uit een aangepaste back-up)
    await (await getDB()).put('meta', { key: `ouderportaal:${a.id}:oefening:x`, value: { ...ex(a.id, '9'), id: 'x', question: '<img src=x>' } });
    expect((await listCustomExercises(a.id)).map((e) => e.id)).toEqual(['2', '1']);
    expect((await listCustomExercises(b.id)).map((e) => e.id)).toEqual(['3']);
    await deleteCustomExercise(a.id, '1');
    expect((await listCustomExercises(a.id)).map((e) => e.id)).toEqual(['2']);
  });

  it('dagdoel met standaardwaarde en grenzen', async () => {
    expect(await getDailyGoal('k')).toEqual({ kind: 'minuten', exercises: 12 });
    await saveDailyGoal('k', { kind: 'oefeningen', exercises: 500 });
    expect(await getDailyGoal('k')).toEqual({ kind: 'oefeningen', exercises: 60 });
  });

  it('gaat mee in de back-up en verdwijnt met het kind', async () => {
    const a = mk('Lina'); const b = mk('Adam');
    await repo.saveProfile(a); await repo.saveProfile(b);
    await saveCustomExercise(ex(a.id, '1'));
    await saveDailyGoal(a.id, { kind: 'oefeningen', exercises: 8 });
    await saveCustomExercise(ex(b.id, '2'));
    const backup = JSON.parse(JSON.stringify(await repo.exportBackup()));
    expect(backup.portal).toHaveLength(3);
    await repo.deleteChild(a.id);
    expect(await listCustomExercises(a.id)).toEqual([]);
    expect(await getDailyGoal(a.id)).toEqual({ kind: 'minuten', exercises: 12 });
    expect(await listCustomExercises(b.id)).toHaveLength(1);
    // herstellen brengt alles terug; sleutels van onbekende kinderen worden genegeerd
    backup.portal.push({ key: 'ouderportaal:vreemd:dagdoel', value: { kind: 'oefeningen', exercises: 5 } });
    await repo.restoreBackup(backup, 'samenvoegen');
    expect((await listCustomExercises(a.id)).map((e) => e.id)).toEqual(['1']);
    expect(await getDailyGoal(a.id)).toEqual({ kind: 'oefeningen', exercises: 8 });
    expect(await (await getDB()).get('meta', 'ouderportaal:vreemd:dagdoel')).toBeUndefined();
  });
});
