// Dagelijkse sessie → gewone Attempt-records (ouderportaal, dagmissies, rapporten).
import { describe, expect, it } from 'vitest';
import { absorbLessonAttempts, emptyLearner, parseSessionQuestionId, sessionAttempt, sessionQuestionId, type TopicInfo } from './learner';
import { attemptCategory } from './adaptive';
import { dayActivity } from './adventure';
import { portalGoalLabel, strengthsAndPractice, subjectProgress } from './parentPortal';
import { localDay } from './dates';
import { bankGoalInfo, goalLabel, sessionTopicLabel } from '../content/goals';
import { resolveSessionQuestion, sessionSource } from '../content/itemSource';

const T: TopicInfo = { id: 'g2-rek-tafels', subject: 'rekenen', label: 'Rekenen: tafels' };
const B: TopicInfo = { id: 'rek-tafels', subject: 'rekenen', label: 'Tafels' };
const at = '2026-12-15T09:10:00.000Z';
const base = { childId: 'kind1', sessionId: 's1', index: 0, topic: T, level: 2, seed: 7, q: { subject: 'rekenen' as const, goal: 'g2-rek-tafels' }, ms: 4200, at };

describe('sessionAttempt', () => {
  it('één categorie per vraag, zelfde logica als de lessen', () => {
    expect(attemptCategory(sessionAttempt({ ...base, correct: true, tries: 1, helpUsed: false }))).toBe('eerste');
    expect(attemptCategory(sessionAttempt({ ...base, correct: true, tries: 2, helpUsed: false }))).toBe('poging');
    expect(attemptCategory(sessionAttempt({ ...base, correct: true, tries: 1, helpUsed: true }))).toBe('hulp');
    expect(attemptCategory(sessionAttempt({ ...base, correct: false, tries: 2, helpUsed: true }))).toBe('fout');
  });

  it('vaste id per sessie en plaats; vak, leerdoel en herleidbare vraag', () => {
    const a = sessionAttempt({ ...base, correct: true, tries: 1, helpUsed: false });
    const again = sessionAttempt({ ...base, correct: true, tries: 1, helpUsed: false, at: '2026-12-15T09:11:00.000Z' });
    expect(a.id).toBe('kind1:sessie:s1:0');
    expect(again.id).toBe(a.id);
    expect(sessionAttempt({ ...base, index: 1, correct: true, tries: 1, helpUsed: false }).id).not.toBe(a.id);
    expect(a).toMatchObject({ childId: 'kind1', lessonId: 'sessie:s1', subject: 'rekenen', goal: 'g2-rek-tafels', hintsUsed: 0, tries: 1, ms: 4200, at });
    expect(parseSessionQuestionId(a.questionId)).toEqual({ topicId: 'g2-rek-tafels', level: 2, seed: 7 });
  });

  it('de vraag van een poging is terug te vinden (programma en oefenbank)', () => {
    for (const [topic, level, seed] of [['g2-rek-tafels', 2, 7], ['rek-tafels', 3, 123456789]] as const) {
      const q = sessionSource.item(topic, level, seed)!;
      expect(q).toBeTruthy();
      expect(resolveSessionQuestion(sessionQuestionId(topic, level, seed))).toEqual(q);
    }
    expect(resolveSessionQuestion('g2-w01-l1-q1')).toBeUndefined();
  });

  it('sessiepogingen worden niet nog eens in de leermotor opgenomen (al geteld via recordAnswer)', () => {
    const lesson = { goal: T.id, correct: false, firstTry: false, hintsUsed: 0, at, lessonId: 'g2-w15-l1' };
    const session = { ...lesson, lessonId: 'sessie:s1' };
    expect(absorbLessonAttempts(emptyLearner(), [session], [T], '').topics[T.id]).toBeUndefined();
    expect(absorbLessonAttempts(emptyLearner(), [lesson], [T], '').topics[T.id]).toBeDefined();
  });
});

describe('ouderportaal en missies tellen de sessie mee', () => {
  const bankQ = sessionSource.item(B.id, 3, 99)!;
  const attempts = [
    sessionAttempt({ ...base, index: 0, correct: true, tries: 1, helpUsed: false }),
    sessionAttempt({ ...base, index: 1, correct: false, tries: 2, helpUsed: false }),
    sessionAttempt({ ...base, index: 2, topic: B, level: 3, seed: 99, q: bankQ, correct: true, tries: 2, helpUsed: false })
  ];

  it('Voortgang per vak: rekenen is geoefend', () => {
    const rek = subjectProgress(attempts, [], '2026-12-15').find((r) => r.subject === 'rekenen')!;
    expect(rek.questions).toBe(3);
    expect(rek.firstPct).toBe(33);
    expect(rek.solvedPct).toBe(67);
    expect(rek.lastDay).toBe('2026-12-15');
  });

  it('dagmissies: vragen en in één keer juist', () => {
    const a = dayActivity(localDay(new Date(at)), [], attempts, [], localDay);
    expect(a.questions).toBe(3);
    expect(a.correctFirst).toBe(1);
  });

  it('leerdoelen van de oefenbank krijgen een leesbaar label en het juiste vak', () => {
    expect(bankQ.goal).toBe('bank-rek-tafels');
    expect(bankGoalInfo('bank-rek-tafels')).toEqual({ label: expect.stringMatching(/^Rekenen: /), subject: 'rekenen' });
    expect(goalLabel('bank-rek-tafels')).toBe(bankGoalInfo('bank-rek-tafels')!.label);
    expect(portalGoalLabel('bank-rek-tafels', goalLabel)).not.toContain('bank-');
    expect(goalLabel('g2-rek-tafels')).toMatch(/^Rekenen: /);
    expect(bankGoalInfo('onbekend')).toBeNull();
    // Leermotor-onderwerpen: programma en oefenbank.
    expect(sessionTopicLabel('rek-tafels', 'Tafels')).toBe(bankGoalInfo('bank-rek-tafels')!.label);
    expect(sessionTopicLabel('g2-rek-tafels', 'x')).toBe(goalLabel('g2-rek-tafels'));
    expect(sessionTopicLabel('iets-anders', 'Iets')).toBe('Iets');
    const many = Array.from({ length: 4 }, (_, i) => sessionAttempt({ ...base, index: 10 + i, topic: B, q: bankQ, correct: true, tries: 1, helpUsed: false }));
    const { strengths } = strengthsAndPractice(many);
    expect(strengths[0]).toMatchObject({ goal: 'bank-rek-tafels', subject: 'rekenen' });
  });
});
