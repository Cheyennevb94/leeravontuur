// Dagmissies, vondsten en medailles in de echte (test)databank: idempotent.
import { beforeEach, describe, expect, it } from 'vitest';
import { resetDBForTests } from './db';
import * as repo from './repo';
import { syncMissions, syncWorld } from './adventureRepo';
import { dailyMissions } from '../domain/adventure';
import { MONTH_WORLDS } from '../domain/worlds';
import { localDay } from '../domain/dates';

beforeEach(async () => { await resetDBForTests(); });

const at = '2026-12-08T10:00:00.000Z';
const day = localDay(new Date(at));

async function practise(childId: string) {
  // twee lessen (rekenen, Nederlands, WO), genoeg vragen en tijd, één spelletje
  for (const [i, subject] of (['rekenen', 'nederlands', 'wo'] as const).entries()) {
    await repo.saveResult({ id: `${childId}:g3-w15-l${i + 1}:s`, childId, lessonId: `g3-w15-l${i + 1}`, subject, sessionId: 's', correctFirstTry: 6, correctAfterHint: 0, total: 6, seconds: 300, at });
    for (let q = 0; q < 6; q++) await repo.recordAttempt({ id: `${childId}:g3-w15-l${i + 1}:q${q}:s`, childId, lessonId: `g3-w15-l${i + 1}`, questionId: `q${i}-${q}`, subject, goal: 'x', correct: true, firstTry: true, hintsUsed: 0, tries: 1, ms: 1000, at });
  }
  await repo.addLedger([{ id: `game:${childId}:tafels:s1`, childId, kind: 'xp', amount: 10, reason: 'Spel', at }]);
}

describe('dagmissies in de databank', () => {
  it('zonder activiteit: niets klaar, niets geboekt', async () => {
    const r = await syncMissions('k1', { day, at });
    expect(r.missions).toHaveLength(3);
    expect(r.missions.every((m) => !m.done)).toBe(true);
    expect(r.added).toEqual([]);
  });

  it('klaar = één keer beloond, ook na herladen of dubbel tikken', async () => {
    await practise('k1');
    const before = await repo.balances('k1');
    const a = await syncMissions('k1', { day, at });
    expect(a.missions.every((m) => m.done)).toBe(true);
    const after = await repo.balances('k1');
    expect(after.coins).toBe(before.coins + 3 * 3 + 5 + 5); // 3 missies, alle drie, missiemedaille brons
    expect(after.xp).toBe(before.xp + 3 * 5);
    const [b, c] = await Promise.all([syncMissions('k1', { day, at }), syncMissions('k1', { day, at })]);
    expect(b.added).toEqual([]);
    expect(c.added).toEqual([]);
    expect(await repo.balances('k1')).toEqual(after);
    // de missies zijn die van vandaag
    expect(a.missions.map((m) => m.def.id)).toEqual(dailyMissions('k1', day).map((m) => m.id));
  });

  it('missiemedaille na drie missies, één keer', async () => {
    await practise('k1');
    const a = await syncMissions('k1', { day, at });
    expect(a.medals.map((m) => m.id)).toEqual(['missies-3']);
    expect(a.added.some((e) => e.id === 'medaille:k1:missies-3')).toBe(true);
    const b = await syncMissions('k1', { day, at });
    expect(b.added.some((e) => e.id.startsWith('medaille:'))).toBe(false);
  });

  it('kinderen hebben elk hun eigen missies en beloningen', async () => {
    await practise('k1');
    await syncMissions('k1', { day, at });
    const other = await syncMissions('k2', { day, at });
    expect(other.added).toEqual([]);
    expect((await repo.balances('k2')).coins).toBe(0);
  });
});

describe('wereld: vondsten en medailles', () => {
  const w = MONTH_WORLDS.find((x) => x.id === 'sneeuwrijk')!;
  it('meer lessen = meer gebieden; elke vondst en medaille één keer', async () => {
    const a = await syncWorld('k1', w, '2026-2027', 6, 16, at);
    expect(a.areas.filter((x) => x.open)).toHaveLength(2);
    expect(a.added.map((e) => e.id).sort()).toEqual(['medaille:k1:wereld-sneeuwrijk-2026-2027-brons', 'vondst:k1:sneeuwrijk:2026-2027:1']);
    const again = await syncWorld('k1', w, '2026-2027', 6, 16, at);
    expect(again.added).toEqual([]);
    const full = await syncWorld('k1', w, '2026-2027', 16, 16, at);
    expect(full.added).toHaveLength(4);
    const { xp, coins } = await repo.balances('k1');
    expect(xp).toBe(0);
    expect(coins).toBe(2 + 5 + 2 + 2 + 10 + 15);
  });

  it('munten uitgeven raakt XP en medailles niet', async () => {
    await syncWorld('k1', w, '2026-2027', 16, 16, at);
    await repo.addLedger([{ id: 'xp:k1:x:s', childId: 'k1', kind: 'xp', amount: 50, reason: 'les', at }]);
    expect(await repo.buyAccessory('k1', 'ballon', 25, 'Ballon')).toBe('gekocht');
    expect((await repo.balances('k1')).xp).toBe(50);
    expect((await syncWorld('k1', w, '2026-2027', 16, 16, at)).added).toEqual([]);
  });
});
