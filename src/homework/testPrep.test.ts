import { describe, expect, it } from 'vitest';
import { buildPrepLesson, prepPlan, prepTopic, startTarget, tablesFromTitle } from './testPrep';
import { isCorrect } from '../content/helpers';
import type { PlannedTest } from './types';

const base: PlannedTest = { id: 't1', childId: 'c', title: 'Toets tafel van 2 en 5', subject: 'rekenen', date: '2026-12-11', updatedAt: '' };

describe('toetsvoorbereiding', () => {
  it('haalt tafels uit de titel', () => {
    expect(tablesFromTitle('Toets tafel van 2 en 5')).toEqual([2, 5]);
    expect(tablesFromTitle('tafels 6, 7 en 8')).toEqual([6, 7, 8]);
    expect(tablesFromTitle('Dictee week 12')).toEqual([]);
  });
  it('maakt een oefenles met enkel de tafels van 2 en 5, met juiste antwoorden', () => {
    const l = buildPrepLesson(base, 3, 'oefen', '2026-12-08')!;
    expect(l.questions).toHaveLength(8);
    for (const q of l.questions) {
      expect(q.goal).toBe('g3-rek-tafels');
      const m = /^(\d+|…) × (\d+) = (\?|\d+)$/.exec(q.prompt)!;
      expect(['2', '5']).toContain(m[2]);
      const t = Number(m[2]);
      if (m[1] === '…') expect(Number(m[3]) / t).toBe(Number((q as { answer: string }).answer));
      else expect(Number(m[1]) * t).toBe(Number((q as { answer: string }).answer));
      expect(isCorrect(q, (q as { answer: string }).answer)).toBe(true);
    }
  });
  it('proeftoets heeft meer vragen en is herhaalbaar per dag', () => {
    const a = buildPrepLesson(base, 3, 'proef', '2026-12-08')!;
    const b = buildPrepLesson(base, 3, 'proef', '2026-12-08')!;
    expect(a.questions).toHaveLength(12);
    expect(a.questions.map((q) => q.prompt)).toEqual(b.questions.map((q) => q.prompt));
    expect(new Set(a.questions.map((q) => q.id)).size).toBe(12);
  });
  it('deeltafels en gekozen leerstof', () => {
    const d = buildPrepLesson({ ...base, title: 'Deeltafels van 3' }, 3, 'oefen', 'x')!;
    expect(d.questions.every((q) => q.subject === 'rekenen')).toBe(true);
    expect(prepTopic({ title: 'Toets', subject: 'nederlands', topic: 'nederlands:spelling' })).toEqual({ ref: { subject: 'nederlands', topic: 'spelling' } });
    expect(buildPrepLesson({ ...base, title: 'Toets WO', subject: 'wo', topic: 'wo:dieren' }, 3, 'oefen', 'x')!.questions.length).toBe(8);
    expect(buildPrepLesson({ ...base, title: 'Toets godsdienst', subject: 'onbekend' }, 3, 'oefen', 'x')).toBeNull();
  });
  it('oefenplan: elke dag kort, proeftoets de dag ervoor, zondag rust', () => {
    const p = prepPlan('2026-12-08', '2026-12-14');
    expect(p[0]).toMatchObject({ date: '2026-12-08', kind: 'oefen' });
    expect(p.find((d) => d.date === '2026-12-13')!.kind).toBe('proef');
    expect(p.find((d) => d.date === '2026-12-14')!.kind).toBe('toets');
    const p2 = prepPlan('2026-12-08', '2026-12-11');
    expect(p2.map((d) => d.kind)).toEqual(['oefen', 'oefen', 'proef', 'toets']);
  });
  it('oefenplan in de kerstvakantie zegt dat oefenen mag, niet moet', () => {
    const p = prepPlan('2026-12-28', '2027-01-05');
    expect(p[0].note).toContain('Kerstvakantie');
  });
});

describe('Start oefenen bij elke geplande toets', () => {
  const o = { subject: 'rekenen', hasLesson: false, hasWordList: false, hasHomework: false };
  it('kiest les, dictee, huiswerk in die volgorde', () => {
    expect(startTarget({ ...o, hasLesson: true, hasWordList: true })).toBe('les');
    expect(startTarget({ ...o, subject: 'nederlands', hasWordList: true, hasHomework: true })).toBe('dictee');
    expect(startTarget({ ...o, hasHomework: true })).toBe('huiswerk');
  });
  it('zonder leerstof: eerst leerstof kiezen; vak zonder eigen oefeningen: de coach', () => {
    expect(startTarget(o)).toBe('kies-leerstof');
    expect(startTarget({ ...o, subject: 'frans' })).toBe('coach');
  });
  it('een toets met tafels in de titel heeft altijd een oefenles', () => {
    expect(startTarget({ ...o, hasLesson: !!buildPrepLesson(base, 2, 'oefen', '2026-12-08') })).toBe('les');
  });
});
