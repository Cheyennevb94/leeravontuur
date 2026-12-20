import { beforeEach, describe, expect, it } from 'vitest';
import { resetDBForTests } from './db';
import * as repo from './repo';
import { levelForXp, LEVEL_THRESHOLDS, BADGES, lessonAwards } from '../domain/gamification';
import { hashPin, isValidPin, verifyPin } from '../domain/pin';
import { updateReview, dueReviews, supportMode } from '../domain/adaptive';
import { migrateProfile, PROFILE_SCHEMA_VERSION } from './migrations';
import type { LessonResult } from '../domain/types';

const mk = () =>
  repo.newProfile({ name: 'Lina', age: 7, grade: 2, avatar: { kind: 'meisje', emoji: '👧', accessories: [] }, favoriteColors: ['blauw'], favoriteThemes: ['oceaan'], theme: 'oceaan', arabicLevel: 0, arabicEnabled: true });

const result = (childId: string, lessonId: string, sessionId: string, firstTry = 5): LessonResult => ({
  id: `${childId}:${lessonId}:${sessionId}`, childId, lessonId, subject: 'rekenen', sessionId, correctFirstTry: firstTry, correctAfterHint: 6 - firstTry, total: 6, seconds: 300, at: '2026-12-05T10:00:00.000Z'
});

beforeEach(async () => {
  await resetDBForTests();
});

describe('profielen', () => {
  it('maakt meerdere kinderen met eigen voortgang', async () => {
    const a = mk();
    const b = { ...mk(), name: 'Adam', grade: 3 as const, createdAt: '2999-01-01T00:00:00.000Z' };
    await repo.saveProfile(a);
    await repo.saveProfile(b);
    expect((await repo.listProfiles()).map((p) => p.name)).toEqual(['Lina', 'Adam']);
    await repo.saveResult(result(a.id, 'g2-w02-l1', 's1'));
    expect((await repo.balances(a.id)).xp).toBeGreaterThan(0);
    expect((await repo.balances(b.id)).xp).toBe(0);
  });

  it('bewaart resultaten bij leerjaarwissel', async () => {
    const a = mk();
    await repo.saveProfile(a);
    await repo.saveResult(result(a.id, 'g2-w02-l1', 's1'));
    await repo.saveProfile({ ...a, grade: 3 });
    const p = await repo.getProfile(a.id);
    expect(p?.grade).toBe(3);
    expect(p?.gradeHistory.map((h) => h.grade)).toEqual([2, 3]);
    expect(await repo.byChild('results', a.id)).toHaveLength(1);
  });

  it('migreert oude profielen zonder velden te verliezen', () => {
    const p = migrateProfile({ id: 'x', name: 'Oud', grade: 2, age: 8 });
    expect(p.name).toBe('Oud');
    expect(p.a11y.readAloud).toBe(true);
    expect(p.schemaVersion).toBe(PROFILE_SCHEMA_VERSION);
    expect(p.weekMode).toBe('schooljaar');
    expect(p.practiceMode).toBe('normaal');
  });
});

describe('XP en munten', () => {
  it('heeft 20 stijgende levels en 50 badges', () => {
    expect(LEVEL_THRESHOLDS).toHaveLength(20);
    for (let i = 1; i < 20; i++) expect(LEVEL_THRESHOLDS[i]).toBeGreaterThan(LEVEL_THRESHOLDS[i - 1]);
    expect(levelForXp(0).level).toBe(1);
    expect(levelForXp(LEVEL_THRESHOLDS[19] + 10).level).toBe(20);
    expect(BADGES.length).toBeGreaterThanOrEqual(50);
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(BADGES.length);
  });

  it('beloont niet dubbel bij herladen of dubbel opslaan', async () => {
    const a = mk();
    await repo.saveProfile(a);
    const r = result(a.id, 'g2-w02-l1', 's1');
    await repo.saveResult(r);
    const once = await repo.balances(a.id);
    await repo.saveResult(r);
    await repo.saveResult(r);
    expect(await repo.balances(a.id)).toEqual(once);
  });

  it('geeft munten maar één keer per les per dag, XP wel bij herhalen', async () => {
    const a = mk();
    await repo.saveProfile(a);
    await repo.saveResult(result(a.id, 'g2-w02-l1', 's1', 3));
    const first = await repo.balances(a.id);
    await repo.saveResult(result(a.id, 'g2-w02-l1', 's2', 5));
    const second = await repo.balances(a.id);
    expect(second.coins).toBe(first.coins);
    expect(second.xp).toBeGreaterThan(first.xp);
  });

  it('beloont verbetering', () => {
    const base = { childId: 'c', lessonId: 'l', sessionId: 's', day: 'd', at: 'a' };
    const better = lessonAwards({ ...base, result: { correctFirstTry: 6, correctAfterHint: 0, total: 6 }, previousBestFirstTry: 3 });
    expect(better.some((e) => e.reason === 'Beter dan vorige keer')).toBe(true);
  });

  it('munten uitgeven verlaagt het level nooit', async () => {
    const a = mk();
    await repo.saveProfile(a);
    for (let i = 0; i < 6; i++) await repo.saveResult({ ...result(a.id, `g2-w0${i + 2}-l1`, 's'), at: `2026-12-0${i + 1}T10:00:00.000Z` });
    const before = await repo.balances(a.id);
    const reward = (await repo.getParent()).rewards[0];
    const req = await repo.requestReward(a.id, reward);
    expect(req).not.toBe('te-weinig');
    if (req === 'te-weinig') return;
    await repo.decideRequest(req.id, true);
    await repo.decideRequest(req.id, true); // tweede keer: geen dubbele afboeking
    const after = await repo.balances(a.id);
    expect(after.xp).toBe(before.xp);
    expect(after.coins).toBe(before.coins - reward.price);
  });

  it('weigert een aanvraag zonder genoeg munten', async () => {
    const a = mk();
    await repo.saveProfile(a);
    const reward = (await repo.getParent()).rewards.at(-1)!;
    expect(await repo.requestReward(a.id, reward)).toBe('te-weinig');
  });

  it('XP kan niet negatief geboekt worden', async () => {
    await expect(repo.addLedger([{ id: 'x', childId: 'c', kind: 'xp', amount: -5, reason: 'x', at: 'x' }])).rejects.toThrow();
  });

  it('kent badges en stickers toe zonder dubbels', async () => {
    const a = mk();
    await repo.saveProfile(a);
    for (let i = 1; i <= 4; i++) await repo.saveResult(result(a.id, `g2-w03-l${i}`, 's', 6));
    await repo.refreshUnlocks(a.id);
    const u = await repo.byChild('unlocks', a.id);
    expect(u.some((x) => x.itemId === 'lessen-1')).toBe(true);
    expect(u.some((x) => x.itemId === 'perfect-1')).toBe(true);
    expect(u.some((x) => x.itemId === 'week-1')).toBe(true);
    expect(new Set(u.map((x) => x.id)).size).toBe(u.length);
  });
});

describe('back-up en verwijderen', () => {
  it('herstelt een back-up volledig', async () => {
    const a = mk();
    await repo.saveProfile(a);
    await repo.saveResult(result(a.id, 'g2-w02-l1', 's1'));
    const backup = JSON.parse(JSON.stringify(await repo.exportBackup()));
    const bal = await repo.balances(a.id);
    await repo.deleteEverything();
    expect(await repo.listProfiles()).toHaveLength(0);
    await repo.restoreBackup(backup, 'vervangen');
    expect((await repo.listProfiles())[0].name).toBe('Lina');
    expect(await repo.balances(a.id)).toEqual(bal);
  });

  it('weigert ongeldige back-ups', async () => {
    expect(repo.validateBackup({ app: 'iets-anders' })).toBe(false);
    await expect(repo.restoreBackup({ app: 'x' } as never, 'samenvoegen')).rejects.toThrow();
  });

  it('verwijdert alle gegevens van één kind', async () => {
    const a = mk();
    const b = { ...mk(), name: 'Adam' };
    await repo.saveProfile(a);
    await repo.saveProfile(b);
    await repo.saveResult(result(a.id, 'g2-w02-l1', 's1'));
    await repo.saveResult(result(b.id, 'g2-w02-l1', 's1'));
    await repo.deleteChild(a.id);
    expect(await repo.getProfile(a.id)).toBeUndefined();
    expect(await repo.byChild('ledger', a.id)).toHaveLength(0);
    expect(await repo.byChild('results', a.id)).toHaveLength(0);
    expect(await repo.byChild('ledger', b.id)).not.toHaveLength(0);
  });
});

describe('pincode', () => {
  it('controleert pincodes veilig', async () => {
    expect(isValidPin('1234')).toBe(false);
    expect(isValidPin('1111')).toBe(false);
    expect(isValidPin('2580')).toBe(true);
    const h = await hashPin('2580', undefined, 1000);
    expect(await verifyPin('2580', h.hash, h.salt, 1000)).toBe(true);
    expect(await verifyPin('2581', h.hash, h.salt, 1000)).toBe(false);
  });
});

describe('adaptief leren', () => {
  it('zet fouten in herhaling en schuift juiste antwoorden op', () => {
    const a = { childId: 'c', questionId: 'q', lessonId: 'l', firstTry: false, correct: true, hintsUsed: 1 };
    const r1 = updateReview(undefined, a, '2026-12-05')!;
    expect(r1.box).toBe(0);
    expect(r1.due).toBe('2026-12-06');
    const r2 = updateReview(r1, { ...a, firstTry: true, hintsUsed: 0 }, '2026-12-06')!;
    expect(r2.box).toBe(1);
    expect(dueReviews([r1], '2026-12-06')).toHaveLength(1);
    expect(updateReview(undefined, { ...a, firstTry: true, hintsUsed: 0 }, '2026-12-05')).toBeNull();
  });
  it('biedt kleinere stappen bij moeite of vermoeidheid', () => {
    expect(supportMode({ recentFirstTryRate: 0.3 })).toBe('klein');
    expect(supportMode({ recentFirstTryRate: 0.9, tiredness: 'moe' })).toBe('klein');
    expect(supportMode({ recentFirstTryRate: 0.9, prefersChallenge: true })).toBe('uitdaging');
  });
});

describe('back-up met schoolrapporten (7.0)', () => {
  it('rapporten gaan mee in de back-up en komen terug, vreemde sleutels niet', async () => {
    const { saveReport, listReports } = await import('../homework/reportRepo');
    const kid = repo.newProfile({ name: 'Testkind', age: 8, grade: 3, avatar: { kind: 'eigen', emoji: '🙂', accessories: [] }, favoriteColors: [], favoriteThemes: ['oceaan'], theme: 'oceaan', arabicLevel: 0, arabicEnabled: false });
    await repo.saveProfile(kid);
    await saveReport({ id: 'r1', childId: kid.id, title: 'Kerstrapport', period: 'Kerst', date: '2026-12-20', lines: [], teacherComment: '' } as never);
    const b = await repo.exportBackup();
    expect(b.reports).toHaveLength(1);
    b.reports!.push({ key: 'hw-settings', value: { evil: true } });
    await resetDBForTests();
    await repo.restoreBackup(b, 'vervangen');
    expect((await listReports(kid.id)).map((r) => r.id)).toEqual(['r1']);
  });
});
