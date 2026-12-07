// Echte upgrade van een 3.0-database (versie 1) naar 3.1 (versie 2):
// bestaande profielen, XP, munten en resultaten moeten behouden blijven.
import { beforeEach, describe, expect, it } from 'vitest';
import { openDB } from 'idb';
import { DB_NAME, getDB, resetDBForTests } from './db';
import * as repo from './repo';

beforeEach(resetDBForTests);

async function makeV1Database() {
  const db = await openDB(DB_NAME, 1, {
    upgrade(d) {
      d.createObjectStore('profiles', { keyPath: 'id' });
      for (const name of ['attempts', 'results', 'ledger', 'requests', 'review', 'unlocks']) d.createObjectStore(name, { keyPath: 'id' }).createIndex('byChild', 'childId');
      d.createObjectStore('parent', { keyPath: 'id' });
      d.createObjectStore('meta', { keyPath: 'key' });
    }
  });
  await db.put('profiles', {
    id: 'kind1', schemaVersion: 1, name: 'Lina', age: 8, grade: 2, avatar: { kind: 'eigen', emoji: '🦊', accessories: ['🧢'] },
    favoriteColors: [], favoriteThemes: ['oceaan'], theme: 'oceaan', arabicLevel: 2, arabicEnabled: true, a11y: { largeText: false, highContrast: false, reducedMotion: false, simpleScreens: false, readAloud: true },
    dailyMinutesGoal: 15, programStart: '2026-09-01', pausedWeeks: [], gradeHistory: [{ grade: 2, from: '2026-09-01' }], createdAt: '2026-09-01T08:00:00.000Z'
  });
  await db.put('ledger', { id: 'xp:kind1:a:s', childId: 'kind1', kind: 'xp', amount: 120, reason: 'les', at: '2026-09-02T08:00:00.000Z' });
  await db.put('ledger', { id: 'coins:kind1:a:d', childId: 'kind1', kind: 'coins', amount: 15, reason: 'les', at: '2026-09-02T08:00:00.000Z' });
  await db.put('results', { id: 'kind1:g2-w01-l1:s', childId: 'kind1', lessonId: 'g2-w01-l1', subject: 'rekenen', sessionId: 's', correctFirstTry: 5, correctAfterHint: 1, total: 6, seconds: 300, at: '2026-09-02T08:00:00.000Z' });
  await db.put('parent', { id: 'parent', pinHash: 'H', pinSalt: 'S', failedAttempts: 0, rewards: [] });
  db.close();
}

describe('databasemigratie v1 → v3', () => {
  it('behoudt profielen, XP, munten, resultaten en pincode', async () => {
    await makeV1Database();
    const db = await getDB();
    expect(db.version).toBe(3);
    expect([...db.objectStoreNames]).toEqual(expect.arrayContaining(['content', 'media', 'profiles', 'ledger', 'scans', 'wordLists', 'dictations', 'spelling', 'aiUsage']));
    const [p] = await repo.listProfiles();
    expect(p.name).toBe('Lina');
    expect(p.practiceMode).toBe('normaal');
    expect(p.avatar.accessories).toEqual(['pet']); // emoji → id
    expect(p.arabicLevel).toBe(2);
    expect(await repo.balances('kind1')).toEqual({ xp: 120, coins: 15 });
    expect(await repo.byChild('results', 'kind1')).toHaveLength(1);
    expect((await repo.getParent()).pinHash).toBe('H');
  });
});
