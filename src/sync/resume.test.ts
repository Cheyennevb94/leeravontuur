// Verder op een ander toestel: afgeleid uit gesynchroniseerde resultaten en pogingen (fictieve data).
import { describe, expect, it } from 'vitest';
import type { Attempt, LessonResult } from '../domain/types';
import { LESSONS_PER_WEEK, WEEKS } from '../content/program';
import { lastLesson, nextLesson, parseSchoolLesson, RESUME_LESSONS, RESUME_WEEKS } from './resume';

const K = 'kind-test';
const res = (lessonId: string, sessionId: string, at: string): LessonResult => ({ id: `${K}:${lessonId}:${sessionId}`, childId: K, lessonId, subject: 'rekenen', sessionId, correctFirstTry: 6, correctAfterHint: 0, total: 6, seconds: 200, at });
const att = (lessonId: string, q: number, sessionId: string, at: string): Attempt => ({ id: `${K}:${lessonId}:${lessonId}-q${q}:${sessionId}`, childId: K, lessonId, questionId: `${lessonId}-q${q}`, subject: 'rekenen', goal: 'g', correct: true, firstTry: true, hintsUsed: 0, tries: 1, ms: 1000, at });

describe('verder waar je was (resume)', () => {
  it('constanten volgen het jaarprogramma', () => {
    expect(RESUME_WEEKS).toBe(WEEKS);
    expect(RESUME_LESSONS).toBe(LESSONS_PER_WEEK);
  });
  it('niets geoefend: null', () => {
    expect(lastLesson([], [])).toBeNull();
  });
  it('na een afgewerkte les: de volgende les', () => {
    const p = lastLesson([res('g3-w15-l1', 's1', '2026-12-07T10:00:00Z'), res('g3-w15-l2', 's2', '2026-12-08T10:00:00Z')], []);
    expect(p).toMatchObject({ grade: 3, week: 15, lesson: 3, lessonId: 'g3-w15-l3', kind: 'volgende' });
  });
  it('na les 4: les 1 van de volgende week; na de laatste les van het jaar: null', () => {
    expect(lastLesson([res('g2-w09-l4', 's', '2026-12-08T10:00:00Z')], [])).toMatchObject({ week: 10, lesson: 1, lessonId: 'g2-w10-l1' });
    expect(nextLesson(52, 4)).toBeNull();
    expect(lastLesson([res('g2-w52-l4', 's', '2026-12-08T10:00:00Z')], [])).toBeNull();
  });
  it('een les die op een ander toestel nog bezig was: verder met die les', () => {
    const results = [res('g3-w15-l1', 's1', '2026-12-08T09:00:00Z')];
    const attempts = [att('g3-w15-l1', 1, 's1', '2026-12-08T08:58:00Z'), att('g3-w15-l2', 1, 's2', '2026-12-08T10:00:00Z'), att('g3-w15-l2', 2, 's2', '2026-12-08T10:01:00Z'), att('g3-w15-l2', 2, 's2', '2026-12-08T10:01:30Z')];
    expect(lastLesson(results, attempts)).toMatchObject({ lessonId: 'g3-w15-l2', kind: 'bezig', answered: 2, at: '2026-12-08T10:01:30Z' });
  });
  it('pogingen van een sessie die al af is, tellen niet als bezig', () => {
    const results = [res('g3-w15-l2', 's2', '2026-12-08T10:02:00Z')];
    const attempts = [att('g3-w15-l2', 1, 's2', '2026-12-08T10:00:00Z')];
    expect(lastLesson(results, attempts)).toMatchObject({ lessonId: 'g3-w15-l3', kind: 'volgende' });
  });
  it('Arabisch, herhaling en vreemde ids tellen niet mee; filter op leerjaar', () => {
    const results = [res('g3-w15-l1', 's1', '2026-12-01T10:00:00Z'), res('ar-l03-2', 's2', '2026-12-08T10:00:00Z'), res('review-2026-12-08', 's3', '2026-12-08T11:00:00Z'), res('g2-w40-l1', 's4', '2026-11-01T10:00:00Z'), res('g9-w99-l9', 's5', '2026-12-09T10:00:00Z')];
    expect(lastLesson(results, [])).toMatchObject({ lessonId: 'g3-w15-l2' });
    expect(lastLesson(results, [], 2)).toMatchObject({ lessonId: 'g2-w40-l2' });
    expect(parseSchoolLesson('g3-w53-l1')).toBeNull();
  });
});
