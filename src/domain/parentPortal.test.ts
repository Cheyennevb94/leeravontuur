import { describe, expect, it } from 'vitest';
import type { Attempt, LessonResult, Question, Subject } from './types';
import type { DictationResult, Homework } from '../homework/types';
import {
  customLesson, customQuestion, dailyGoalProgress, frequentMistakes, homeworkHistory, periodFor, periodReport, photosForHomework,
  practiceAdvice, sanitizeDailyGoal, spellingMistakes, strengthsAndPractice, subjectProgress, validateCustomExercise, type CustomExercise, type PortalData
} from './parentPortal';
import { isCorrect } from '../content/helpers';

let n = 0;
function att(p: Partial<Attempt> & { cat?: 'eerste' | 'poging' | 'hulp' | 'fout' }): Attempt {
  const cat = p.cat ?? 'eerste';
  n++;
  return {
    id: `a${n}`, childId: 'k1', lessonId: 'g2-w01-l1', questionId: p.questionId ?? `q${n}`, subject: p.subject ?? 'rekenen', goal: p.goal ?? 'g2-rek-optellen',
    correct: cat !== 'fout', firstTry: cat === 'eerste', hintsUsed: cat === 'hulp' ? 1 : 0, tries: cat === 'eerste' ? 1 : 2, ms: 1000,
    at: p.at ?? '2026-12-14T10:00:00', ...p
  };
}
function res(day: string, seconds: number, subject: Subject = 'rekenen', lessonId = 'g2-w01-l1'): LessonResult {
  n++;
  return { id: `r${n}`, childId: 'k1', lessonId, subject, sessionId: `s${n}`, correctFirstTry: 5, correctAfterHint: 0, total: 6, seconds, at: `${day}T10:00:00` };
}
const many = (k: number, p: Parameters<typeof att>[0]) => Array.from({ length: k }, () => att(p));

describe('vakken', () => {
  it('telt per vak, zonder verzonnen cijfers', () => {
    const a = [...many(3, { cat: 'eerste' }), att({ cat: 'fout' }), att({ subject: 'nederlands', goal: 'g2-ned-lezen', cat: 'hulp' })];
    const p = subjectProgress(a, [res('2026-12-14', 300)], '2026-12-20');
    const rek = p.find((x) => x.subject === 'rekenen')!;
    expect(rek.questions).toBe(4);
    expect(rek.firstPct).toBe(75);
    expect(rek.solvedPct).toBe(75);
    expect(rek.minutes).toBe(5);
    expect(rek.lastDay).toBe('2026-12-14');
    const wo = p.find((x) => x.subject === 'wo')!;
    expect(wo.questions).toBe(0);
    expect(wo.firstPct).toBeNull();
    expect(wo.trend).toBeNull();
  });
  it('trend enkel met genoeg vragen in beide helften', () => {
    const a = [...many(5, { cat: 'fout', at: '2026-11-30T10:00:00' }), ...many(5, { cat: 'eerste', at: '2026-12-18T10:00:00' })];
    expect(subjectProgress(a, [], '2026-12-20')[0].trend).toBe(100);
    expect(subjectProgress(a.slice(1), [], '2026-12-20')[0].trend).toBeNull();
  });
});

describe('sterktes en oefenpunten', () => {
  it('pas vanaf 4 vragen, sterk ≥ 80 %, oefenen < 60 %', () => {
    const a = [...many(5, { goal: 'sterk' }), ...many(1, { goal: 'zwak' }), ...many(3, { goal: 'zwak', cat: 'fout' }), ...many(2, { goal: 'weinig', cat: 'fout' })];
    const r = strengthsAndPractice(a);
    expect(r.strengths.map((s) => s.goal)).toEqual(['sterk']);
    expect(r.practice.map((s) => s.goal)).toEqual(['zwak']);
    expect(r.practice[0].firstRate).toBe(0.25);
    expect(r.tooFew).toBe(1);
  });
});

describe('vaak fout', () => {
  const q: Question = { id: 'q-x', kind: 'input', subject: 'rekenen', goal: 'g2-rek-optellen', prompt: '7 + 8 = ?', hint: '', explain: '', difficulty: 1, answer: '15', inputMode: 'numeric' };
  it('groepeert per onderwerp met de vraag en de juiste oplossing', () => {
    const a = [att({ questionId: 'q-x', cat: 'fout' }), att({ questionId: 'q-x', cat: 'poging' }), att({ questionId: 'q-y', cat: 'hulp' }), att({ cat: 'eerste' }), att({ goal: 'ander', cat: 'eerste' })];
    const m = frequentMistakes(a, (id) => (id === 'q-x' ? q : undefined));
    expect(m).toHaveLength(1);
    expect(m[0]).toMatchObject({ goal: 'g2-rek-optellen', missed: 3, notYet: 1, attempts: 4 });
    expect(m[0].questions[0]).toEqual({ questionId: 'q-x', times: 2, prompt: '7 + 8 = ?', answer: '15' });
    expect(m[0].questions[1]).toMatchObject({ questionId: 'q-y', prompt: null, answer: null });
  });
  it('spelling: enkel zekere fouten, nooit twijfel', () => {
    const d = { id: 'd', childId: 'k1', listId: 'l', mode: 'woorden', support: 'proef', method: 'typen', at: '2026-12-14T10:00:00', seconds: 60, needsParentCheck: false,
      words: [
        { wordId: '1', expected: 'trein', verdict: 'fout', hints: 0, categories: ['ei-ij'] },
        { wordId: '2', expected: 'dijk', verdict: 'fout', hints: 0, categories: ['ei-ij'] },
        { wordId: '3', expected: 'hond', verdict: 'twijfel', hints: 0, categories: ['d-t'] },
        { wordId: '4', expected: 'kat', verdict: 'mogelijk-fout', hints: 0, categories: ['andere'] },
        { wordId: '5', expected: 'boom', verdict: 'juist', hints: 0, categories: ['klinkers'] }
      ] } as DictationResult;
    expect(spellingMistakes([d])).toEqual([{ category: 'ei-ij', count: 2, words: ['trein', 'dijk'] }]);
  });
});

describe('huiswerkhistoriek', () => {
  const hw: Homework = { id: 'h1', childId: 'k1', title: 'Sommen', subject: 'rekenen', subjectGuess: 'rekenen', text: '', exercises: [{ id: 'e1', text: '3+4', kind: 'som' }, { id: 'e2', text: '5+5', kind: 'som' }], createdAt: '2026-12-14T16:00:00.000Z', source: 'scan', progress: { e1: { hints: 2, solo: false, done: true, aiCalls: 0 }, e2: { hints: 0, solo: true, done: true, aiCalls: 1 } }, updatedAt: '' };
  it('vat per huiswerk samen', () => {
    expect(homeworkHistory([hw])[0]).toMatchObject({ exercises: 2, done: 2, solo: 1, hints: 2, aiCalls: 1, subject: 'rekenen' });
  });
  it("foto's enkel als ze er nog zijn en bij dit huiswerk horen", () => {
    const now = new Date('2026-12-15T10:00:00Z');
    const s = (scanId: string, createdAt: string, expiresAt: string, hasImage = true, childId = 'k1') => ({ scanId, childId, createdAt, expiresAt, hasImage });
    const scans = [
      s('A', '2026-12-14T15:58:00.000Z', '2026-12-17T00:00:00Z'),
      s('A', '2026-12-14T15:58:10.000Z', '2026-12-17T00:00:00Z'),
      s('B', '2026-12-14T12:00:00.000Z', '2026-12-17T00:00:00Z'),
      s('C', '2026-12-14T15:59:00.000Z', '2026-12-17T00:00:00Z', true, 'k2')
    ];
    expect(photosForHomework(hw, scans, now).map((x) => x.scanId)).toEqual(['A', 'A']);
    expect(photosForHomework(hw, scans.map((x) => ({ ...x, expiresAt: '2026-12-15T09:00:00Z' })), now)).toEqual([]);
    expect(photosForHomework(hw, scans.map((x) => ({ ...x, hasImage: false })), now)).toEqual([]);
  });
});

describe('periodes en rapporten', () => {
  it('week van maandag tot zondag, maand van 1 tot laatste dag', () => {
    expect(periodFor('week', '2026-12-20')).toMatchObject({ from: '2026-12-14', to: '2026-12-20' });
    expect(periodFor('week', '2026-12-20', -1)).toMatchObject({ from: '2026-12-07', to: '2026-12-13' });
    expect(periodFor('maand', '2026-12-20')).toMatchObject({ from: '2026-12-01', to: '2026-12-31', label: 'december 2026' });
    expect(periodFor('maand', '2026-03-05', -1)).toMatchObject({ from: '2026-02-01', to: '2026-02-28' });
    expect(periodFor('maand', '2026-01-10', -1)).toMatchObject({ from: '2025-12-01', to: '2025-12-31' });
  });
  it('rapport telt enkel de periode en vergelijkt met de vorige', () => {
    const data: PortalData = {
      attempts: [...many(4, { at: '2026-12-15T10:00:00' }), att({ cat: 'hulp', at: '2026-12-15T10:00:00' }), ...many(2, { at: '2026-12-08T10:00:00' })],
      results: [res('2026-12-15', 600), res('2026-12-16', 120), res('2026-12-08', 300)],
      homework: [], dictations: []
    };
    const r = periodReport(data, periodFor('week', '2026-12-20'), { kind: 'minuten', exercises: 10 }, 10);
    expect(r).toMatchObject({ lessons: 2, minutes: 12, questions: 5, firstPct: 80, helpPct: 20, activeDays: 2, goalDays: 1 });
    expect(r.previous).toEqual({ lessons: 1, minutes: 5, questions: 2, firstPct: 100 });
    const leeg = periodReport({ attempts: [], results: [], homework: [], dictations: [] }, periodFor('maand', '2026-12-20'), { kind: 'minuten', exercises: 10 }, 10);
    expect(leeg).toMatchObject({ lessons: 0, questions: 0, firstPct: null, previous: null, subjects: [] });
  });
});

describe('dagdoel', () => {
  it('minuten of oefeningen, positieve tekst', () => {
    const r = [res('2026-12-20', 360), res('2026-12-19', 900)];
    const p = dailyGoalProgress({ kind: 'minuten', exercises: 10 }, 15, [], r, '2026-12-20');
    expect(p).toMatchObject({ done: 6, target: 15, reached: false });
    expect(p.childText).toMatch(/Goed bezig! Stoppen mag altijd/);
    const a = many(12, { at: '2026-12-20T09:00:00' });
    const q = dailyGoalProgress({ kind: 'oefeningen', exercises: 12 }, 15, a, [], '2026-12-20');
    expect(q).toMatchObject({ done: 12, target: 12, reached: true, ratio: 1 });
    expect(q.childText).toMatch(/Knap gedaan/);
    expect(dailyGoalProgress({ kind: 'oefeningen', exercises: 12 }, 15, [], [], '2026-12-20').childText).toMatch(/Begin wanneer je wil/);
    for (const t of [p.childText, q.childText]) expect(t).not.toMatch(/moet|te weinig|slecht|fout/i);
  });
  it('sanitize begrenst', () => {
    expect(sanitizeDailyGoal({ kind: 'oefeningen', exercises: 999 })).toEqual({ kind: 'oefeningen', exercises: 60 });
    expect(sanitizeDailyGoal({ kind: 'x', exercises: 'abc' })).toEqual({ kind: 'minuten', exercises: 12 });
    expect(sanitizeDailyGoal(null)).toEqual({ kind: 'minuten', exercises: 12 });
  });
});

describe('advies', () => {
  const label = (g: string) => g;
  it('zonder gegevens: eerlijk, geen verzonnen advies', () => {
    const adv = practiceAdvice({ data: { attempts: [], results: [], homework: [], dictations: [] }, goal: { kind: 'minuten', exercises: 10 }, minutesGoal: 10, label });
    expect(adv.map((a) => a.id)).toEqual(['weinig']);
  });
  it('oefenpunten en sterktes, nooit medische of psychologische taal', () => {
    const data: PortalData = { attempts: [...many(5, { goal: 'zwak', cat: 'fout', at: '2026-12-18T10:00:00' }), ...many(6, { goal: 'sterk', at: '2026-12-18T10:00:00' })], results: [res('2026-12-18', 300)], homework: [], dictations: [] };
    const adv = practiceAdvice({ data, goal: { kind: 'minuten', exercises: 10 }, minutesGoal: 10, today: '2026-12-20', label });
    expect(adv.map((a) => a.id)).toEqual(['oefen-zwak', 'ritme', 'sterk-sterk']);
    const all = adv.map((a) => a.title + ' ' + a.text).join(' ');
    expect(all).not.toMatch(/dyslex|dyscalc|adhd|stoornis|diagnose|achterstand|angst|lui|zwak kind|slimmer dan|andere kinderen/i);
  });
});

describe('eigen oefeningen', () => {
  const ok = (d: Partial<Parameters<typeof validateCustomExercise>[0]>) => validateCustomExercise({ subject: 'rekenen', topic: 'Tafels', question: '3 × 4 = ?', answers: '12', options: '', ...d });
  it('geldige invul- en meerkeuzevragen', () => {
    const r = ok({ answers: ' 12 \n twaalf ', question: '  3 ×   4 = ? ' });
    expect(r).toEqual({ ok: true, value: { subject: 'rekenen', topic: 'Tafels', question: '3 × 4 = ?', answers: ['12', 'twaalf'], options: [] } });
    const c = ok({ subject: 'nederlands', question: 'Welk woord schrijf je met ij?', answers: 'DIJK', options: 'trein; dijk; geit' });
    expect(c.ok && c.value.answers[0]).toBe('dijk');
  });
  it('weigert ongeldige invoer met duidelijke uitleg', () => {
    const errs = (d: Parameters<typeof ok>[0]) => { const r = ok(d); return r.ok ? [] : r.errors; };
    expect(errs({ subject: 'arabisch' })).toContain('Kies een vak.');
    expect(errs({ question: 'a' })).toContain('Schrijf een vraag (minstens 3 tekens).');
    expect(errs({ question: 'x'.repeat(201) }).join()).toMatch(/te lang/);
    expect(errs({ answers: '  ' })).toContain('Geef minstens één juist antwoord.');
    expect(errs({ answers: '1;2;3;4;5;6' }).join()).toMatch(/Hoogstens 5/);
    expect(errs({ question: '<script>alert(1)</script>' }).join()).toMatch(/speciale tekens/);
    expect(errs({ options: 'alleen' }).join()).toMatch(/2 tot 4/);
    expect(errs({ options: 'a;b;c' })).toContain('Het juiste antwoord moet bij de keuzes staan.');
  });
  it('wordt een gewone les die met isCorrect nagekeken wordt', () => {
    const mk = (id: string, p: Partial<CustomExercise>): CustomExercise => ({ id, childId: 'k1', subject: 'rekenen', topic: 't', question: '3 × 4 = ?', answers: ['12', 'twaalf'], options: [], active: true, createdAt: `2026-12-1${id}T10:00:00Z`, updatedAt: '', ...p });
    const list = [mk('1', {}), mk('2', { options: ['10', '12'], answers: ['12'] }), mk('3', { active: false }), mk('4', { childId: 'k2' })];
    const l = customLesson(list, { id: 'k1', grade: 2 }, '2026-12-20')!;
    expect(l.id).toBe('eigen-2026-12-20');
    expect(l.questions.map((q) => q.id)).toEqual(['eigen-2', 'eigen-1']);
    const inp = customQuestion(list[0]);
    expect(inp.kind).toBe('input');
    expect(isCorrect(inp, ' 12 ')).toBe(true);
    expect(isCorrect(inp, 'Twaalf')).toBe(true);
    expect(isCorrect(inp, '13')).toBe(false);
    const ch = customQuestion(list[1]);
    expect(ch.kind === 'choice' && ch.options).toEqual(['10', '12']);
    expect(isCorrect(ch, '12')).toBe(true);
    expect(customLesson([mk('3', { active: false })], { id: 'k1', grade: 2 })).toBeNull();
  });
});
