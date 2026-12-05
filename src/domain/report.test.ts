import { describe, expect, it } from 'vitest';
import type { Attempt, LessonResult } from './types';
import { beginEnd, breakdown, dailyActivity, monthlyReport, recommendedLessons, yearOverview } from './report';
import { attemptCategory } from './adaptive';
import { getProgram } from '../content/program';

const at = (o: Partial<Attempt>): Attempt => ({ id: Math.random().toString(), childId: 'c', lessonId: 'g2-w05-l1', questionId: 'q', subject: 'rekenen', goal: 'g2-rek-plusmin', correct: true, firstTry: true, hintsUsed: 0, tries: 1, ms: 1000, at: '2026-11-10T10:00:00.000Z', ...o });
const res = (o: Partial<LessonResult>): LessonResult => ({ id: Math.random().toString(), childId: 'c', lessonId: 'g2-w05-l1', subject: 'rekenen', sessionId: 's', correctFirstTry: 3, correctAfterHint: 0, total: 6, seconds: 300, at: '2026-11-10T10:00:00.000Z', ...o });

describe('statistieken meten wat het label zegt', () => {
  it('categorieën: eerste, na poging zonder hulp, met hulp, fout', () => {
    expect(attemptCategory({ correct: true, firstTry: true, hintsUsed: 0 })).toBe('eerste');
    expect(attemptCategory({ correct: true, firstTry: false, hintsUsed: 0 })).toBe('poging');
    expect(attemptCategory({ correct: true, firstTry: false, hintsUsed: 2 })).toBe('hulp');
    expect(attemptCategory({ correct: false, firstTry: false, hintsUsed: 0 })).toBe('fout');
  });
  it('breakdown telt elke poging precies één keer', () => {
    const b = breakdown([at({}), at({ firstTry: false, tries: 2 }), at({ firstTry: false, hintsUsed: 1 }), at({ correct: false, firstTry: false })]);
    expect(b).toEqual({ eerste: 1, poging: 1, hulp: 1, fout: 1, total: 4 });
  });
  it('begin/eind: null als de evaluatie nog niet gemaakt is, eerste sessie telt', () => {
    const a = [
      at({ lessonId: 'g2-w01-l1', questionId: 'q1', at: '2026-09-01T08:00:00Z' }),
      at({ lessonId: 'g2-w01-l1', questionId: 'q2', correct: false, firstTry: false, at: '2026-09-01T08:01:00Z' }),
      at({ lessonId: 'g2-w01-l1', questionId: 'q2', at: '2026-10-01T08:01:00Z' }) // herhaling telt niet
    ];
    const r = beginEnd(a, 2);
    expect(r.rekenen).toEqual({ begin: 50, eind: null });
    expect(r.nederlands).toEqual({ begin: null, eind: null });
  });
  it('maandrapport groepeert per maand', () => {
    const m = monthlyReport([at({}), at({ at: '2026-10-05T10:00:00Z', correct: false, firstTry: false })], [res({}), res({ at: '2026-10-05T10:00:00Z' })]);
    expect(m.map((x) => x.month)).toEqual(['2026-11', '2026-10']);
    expect(m[0]).toMatchObject({ lessons: 1, minutes: 5, attempts: 1, firstPct: 100 });
    expect(m[1].firstPct).toBe(0);
  });
  it('dagactiviteit en jaaroverzicht', () => {
    const d = dailyActivity([res({ at: new Date(2026, 10, 10, 12).toISOString() })], 3, new Date(2026, 10, 10, 18));
    expect(d.map((x) => x.lessons)).toEqual([0, 0, 1]);
    const y = yearOverview(getProgram(2), [res({ lessonId: 'g2-w05-l1' })]);
    expect(y).toHaveLength(52);
    expect(y[4].done).toBe(1);
  });
  it('aanbevelingen gaan over het moeilijke leerdoel', () => {
    const p = getProgram(2);
    const goal = p[4].lessons[0].goals[0];
    const rec = recommendedLessons(p, [goal], [], 10);
    expect(rec.length).toBe(1);
    expect(rec[0].goals).toContain(goal);
  });
});
