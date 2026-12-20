import { beforeEach, describe, expect, it } from 'vitest';
import { resetDBForTests } from './db';
import * as repo from './repo';
import { loadLearner, loadLearnerWithLessons, rewardSession, saveLearner } from './learnerRepo';
import { emptyLearner, recordAnswer } from '../domain/learner';

const mk = (name: string) =>
  repo.newProfile({ name, age: 8, grade: 2, avatar: { kind: 'eigen', emoji: '🙂', accessories: [] }, favoriteColors: [], favoriteThemes: [], theme: 'oceaan', arabicLevel: 0, arabicEnabled: false });
const T = { id: 'g2-rek-tafels', subject: 'rekenen' as const, label: 'Rekenen: tafels' };

beforeEach(async () => { await resetDBForTests(); });

describe('leermotor in IndexedDB', () => {
  it('bewaart per kind, en wissen van een kind wist ook de leermotor', async () => {
    const a = mk('Lina'); const b = mk('Adam');
    await repo.saveProfile(a); await repo.saveProfile(b);
    const s = recordAnswer(emptyLearner(), { topic: T, level: 2, seed: 1, correct: false, firstTry: false, helpUsed: false }, 4, '2026-12-20').state;
    await saveLearner(a.id, s);
    expect((await loadLearner(a.id)).state).toEqual(s);
    expect((await loadLearner(b.id)).state).toEqual(emptyLearner());
    await repo.deleteChild(a.id);
    expect((await loadLearner(a.id)).state).toEqual(emptyLearner());
  });
  it('neemt resultaten van gewone lessen één keer mee', async () => {
    const a = mk('Lina'); await repo.saveProfile(a);
    await repo.recordAttempt({ id: 'x1', childId: a.id, lessonId: 'g2-w03-l1', questionId: 'g2-w03-l1-q1', subject: 'rekenen', goal: T.id, correct: false, firstTry: false, hintsUsed: 0, tries: 3, ms: 1, at: '2026-12-01T10:00:00Z' });
    const s1 = await loadLearnerWithLessons(a.id, [T]);
    expect(s1.topics[T.id].mastery).toBeCloseTo(0.4, 3);
    const s2 = await loadLearnerWithLessons(a.id, [T]);
    expect(s2.topics[T.id].mastery).toBeCloseTo(0.4, 3);
  });
  it('beloning: XP per sessie, munten één keer per dag, nooit dubbel', async () => {
    const a = mk('Lina'); await repo.saveProfile(a);
    expect(await rewardSession(a.id, 's1', '2026-12-20', 6)).toEqual({ xp: 12, coins: 5 });
    expect(await rewardSession(a.id, 's1', '2026-12-20', 6)).toEqual({ xp: 0, coins: 0 });
    expect(await rewardSession(a.id, 's2', '2026-12-20', 3)).toEqual({ xp: 6, coins: 0 });
    expect(await repo.balances(a.id)).toMatchObject({ xp: 18, coins: 5 });
  });
});

describe('sessiepogingen in de store attempts', () => {
  it('opnieuw bewaren overschrijft (geen dubbels) en raakt de herhaaldoos van de lessen niet', async () => {
    const { sessionAttempt } = await import('../domain/learner');
    const kid = mk('Sami');
    await repo.saveProfile(kid);
    const mkA = (correct: boolean, index = 0) => sessionAttempt({ childId: kid.id, sessionId: 's9', index, topic: T, level: 2, seed: 3, q: { subject: 'rekenen', goal: T.id }, correct, tries: 2, helpUsed: false, ms: 1000, at: '2026-12-20T10:00:00.000Z' });
    await repo.recordAttempt(mkA(false), { review: false });
    await repo.recordAttempt(mkA(false), { review: false });
    await repo.recordAttempt(mkA(true, 1), { review: false });
    const all = await repo.byChild('attempts', kid.id);
    expect(all.map((a) => a.id).sort()).toEqual([`${kid.id}:sessie:s9:0`, `${kid.id}:sessie:s9:1`]);
    expect(await repo.byChild('review', kid.id)).toEqual([]);
    // De leermotor telt ze niet dubbel bij het laden.
    expect((await loadLearnerWithLessons(kid.id, [T])).topics[T.id]).toBeUndefined();
  });
});
