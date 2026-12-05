import { describe, expect, it } from 'vitest';
import { lessonIdOfQuestion, lessonKind, resolveLesson, resolveQuestion } from './resolve';
import { arabicLesson } from './arabic';
import { calendarWeekSince, currentWeek, getProgram } from './program';
import { updateReview, dueReviews } from '../domain/adaptive';

describe('centrale lesresolver', () => {
  it('herkent alle lestypes', () => {
    expect(lessonKind('g2-w03-l1')).toBe('school');
    expect(lessonKind('ar-l03-2')).toBe('arabisch');
    expect(lessonKind('review-2026-12-05')).toBe('herhaling');
    expect(lessonKind('iets')).toBe('onbekend');
  });
  it('vindt school- en Arabische lessen en hun vragen', () => {
    expect(resolveLesson('g3-w10-l2')?.id).toBe('g3-w10-l2');
    const ar = arabicLesson(5, 3);
    expect(resolveLesson('ar-l05-3')?.questions.map((q) => q.id)).toEqual(ar.questions.map((q) => q.id));
    expect(resolveQuestion('ar-l05-3-q4')?.id).toBe('ar-l05-3-q4');
    expect(resolveQuestion('g2-w03-l1-q6')?.id).toBe('g2-w03-l1-q6');
    expect(resolveLesson('ar-l99-1')).toBeUndefined();
    expect(lessonIdOfQuestion('ar-l05-3-q4')).toBe('ar-l05-3');
  });
  it('elke vraag in elk programma is terug te vinden', () => {
    for (const g of [2, 3] as const) for (const w of getProgram(g)) for (const l of w.lessons) for (const q of l.questions) expect(resolveQuestion(q.id)?.prompt).toBe(q.prompt);
    for (let lv = 0; lv < 15; lv++) for (let n = 1; n <= 6; n++) for (const q of arabicLesson(lv, n).questions) expect(resolveQuestion(q.id)?.prompt).toBe(q.prompt);
  });
  it('Arabische fout komt in de herhaling en is ophaalbaar', () => {
    const q = arabicLesson(4, 1).questions[2];
    const item = updateReview(undefined, { childId: 'c', questionId: q.id, lessonId: lessonIdOfQuestion(q.id), firstTry: false, correct: false, hintsUsed: 1 }, '2026-12-05')!;
    const due = dueReviews([item], '2026-12-06');
    expect(due).toHaveLength(1);
    expect(resolveQuestion(due[0].questionId)?.subject).toBe('arabisch');
  });
});

describe('kalender en zomer-/wintertijd', () => {
  it('telt weken correct over de omschakeling naar zomertijd', () => {
    // 29 maart 2026: klok vooruit in België
    expect(calendarWeekSince('2026-03-23', new Date(2026, 2, 29, 23, 30))).toBe(1);
    expect(calendarWeekSince('2026-03-23', new Date(2026, 2, 30, 0, 30))).toBe(2);
  });
  it('telt weken correct over de omschakeling naar wintertijd', () => {
    // 25 oktober 2026: klok achteruit
    expect(calendarWeekSince('2026-10-19', new Date(2026, 9, 25, 23, 59))).toBe(1);
    expect(calendarWeekSince('2026-10-19', new Date(2026, 9, 26, 0, 1))).toBe(2);
  });
  it('houdt rekening met pauzeweken en grenzen', () => {
    expect(currentWeek('2026-01-05', [], new Date(2026, 0, 5))).toBe(1);
    expect(currentWeek('2026-01-05', [2, 3], new Date(2026, 0, 26))).toBe(2);
    expect(currentWeek('2020-01-01', [], new Date(2026, 0, 1))).toBe(52);
    expect(currentWeek('', [], new Date())).toBe(1);
    expect(currentWeek('2027-01-01', [], new Date(2026, 0, 1))).toBe(1);
  });
});
