import { describe, expect, it } from 'vitest';
import { getProgram, WEEKS } from './program';
import { arabicLesson, ARABIC_LESSONS_PER_LEVEL } from './arabic';
import { ARABIC_LEVELS, LETTERS } from './arabicData';
import { isCorrect } from './helpers';
import type { Grade, Question } from '../domain/types';
import { clockLabel } from './math';

function validate(q: Question): string[] {
  const errs: string[] = [];
  if (!q.prompt || !q.hint || !q.explain) errs.push('mist prompt/hint/uitleg');
  switch (q.kind) {
    case 'choice':
    case 'listen':
      if (!q.options.includes(q.answer)) errs.push('antwoord niet in opties');
      if (new Set(q.options).size !== q.options.length) errs.push('dubbele opties');
      if (q.options.length < 2) errs.push('te weinig opties');
      if (!isCorrect(q, q.answer)) errs.push('isCorrect faalt');
      break;
    case 'input':
      if (q.inputMode === 'numeric' && (!/^\d+$/.test(q.answer) || Number(q.answer) < 0)) errs.push(`ongeldig numeriek antwoord ${q.answer}`);
      if (!isCorrect(q, q.answer)) errs.push('isCorrect faalt');
      break;
    case 'order':
      if ([...q.tokens].sort().join('|') !== [...q.answer].sort().join('|')) errs.push('tokens ≠ antwoord');
      if (q.tokens.join('|') === q.answer.join('|')) errs.push('al opgelost');
      break;
    case 'clock':
      if (q.hours < 1 || q.hours > 12 || q.minutes % 5 !== 0 || q.minutes < 0 || q.minutes > 55) errs.push('ongeldige kloktijd');
      break;
    case 'numberline':
      if (q.answer < q.min || q.answer > q.max || (q.answer - q.min) % q.step !== 0) errs.push('getallenlijn klopt niet');
      break;
  }
  return errs;
}

/** Herberekent rekenvragen van de vorm "a op b = ?" onafhankelijk van de generator. */
function recompute(q: Question): number | null {
  const m = /^(?:Cijfer: )?(\d+) ([+\-×:]) (\d+)(?: = \?)?$/.exec(q.prompt);
  if (!m) return null;
  const a = Number(m[1]);
  const b = Number(m[3]);
  return m[2] === '+' ? a + b : m[2] === '-' ? a - b : m[2] === '×' ? a * b : a / b;
}

describe.each([2, 3] as Grade[])('jaarprogramma leerjaar %i', (g) => {
  const weeks = getProgram(g);
  const lessons = weeks.flatMap((w) => w.lessons);
  const questions = lessons.flatMap((l) => l.questions);

  it('heeft 52 weken, minstens 208 lessen en 1248 vragen', () => {
    expect(weeks).toHaveLength(WEEKS);
    expect(lessons.length).toBeGreaterThanOrEqual(208);
    expect(questions.length).toBeGreaterThanOrEqual(1248);
  });

  it('heeft begin-, eind- en herhalingsweken', () => {
    expect(weeks[0].kind).toBe('start-evaluatie');
    expect(weeks[51].kind).toBe('eind-evaluatie');
    expect(weeks.filter((w) => w.kind === 'herhaling').length).toBeGreaterThanOrEqual(5);
  });

  it('heeft unieke ids', () => {
    expect(new Set(lessons.map((l) => l.id)).size).toBe(lessons.length);
    expect(new Set(questions.map((q) => q.id)).size).toBe(questions.length);
  });

  it('elke vraag is geldig', () => {
    const bad = questions.map((q) => ({ id: q.id, errs: validate(q) })).filter((x) => x.errs.length);
    expect(bad).toEqual([]);
  });

  it('rekenantwoorden kloppen bij onafhankelijke herberekening', () => {
    let checked = 0;
    for (const q of questions) {
      const v = recompute(q);
      if (v === null || q.kind === 'order' || q.kind === 'clock' || q.kind === 'numberline') continue;
      expect(String(v), q.id).toBe(q.answer);
      expect(Number.isInteger(v), q.id).toBe(true);
      checked++;
    }
    expect(checked).toBeGreaterThan(100);
  });

  it('vraagstukken: elke rekenstap in de uitleg klopt en eindigt bij het antwoord', () => {
    const qs = getProgram(g).flatMap((w) => w.lessons.flatMap((l) => l.questions)).filter((q) => q.goal.endsWith('rek-vraagstukken') && q.kind === 'input');
    expect(qs.length).toBeGreaterThan(20);
    for (const q of qs) {
      const steps = [...q.explain.matchAll(/(\d+) ([+\-×:]) (\d+) = (\d+)/g)];
      expect(steps.length, q.prompt).toBeGreaterThan(0);
      for (const [, a, op, b, c] of steps) {
        const A = Number(a), B = Number(b);
        const v = op === '+' ? A + B : op === '-' ? A - B : op === '×' ? A * B : Math.floor(A / B);
        expect(v, q.explain).toBe(Number(c));
      }
      expect(Number(steps.at(-1)![4]), q.prompt).toBe(Number((q as { answer: string }).answer));
    }
  });

  it('dekt alle vakken en is gevarieerd', () => {
    const subjects = new Set(lessons.map((l) => l.subject));
    expect(subjects).toEqual(new Set(['rekenen', 'nederlands', 'wo']));
    const kinds = new Set(questions.map((q) => q.kind));
    for (const k of ['choice', 'input', 'order', 'clock', 'numberline', 'listen']) expect(kinds.has(k as Question['kind'])).toBe(true);
    const uniquePrompts = new Set(questions.map((q) => `${q.prompt}|${q.visual ?? ''}`)).size;
    // rapportage voor PROGRESS.md
    console.info(`leerjaar ${g}: ${questions.length} vragen, ${uniquePrompts} unieke vraagstellingen`);
    expect(uniquePrompts).toBeGreaterThan(questions.length * 0.5);
  });

  it('lessen duren 5 tot 10 minuten', () => {
    for (const l of lessons) expect(l.minutes).toBeGreaterThanOrEqual(5), expect(l.minutes).toBeLessThanOrEqual(10);
  });
});

describe('Arabisch', () => {
  it('heeft 28 letters en zes niet-verbindende letters', () => {
    expect(LETTERS).toHaveLength(28);
    expect(LETTERS.filter((l) => !l.connectsLeft).map((l) => l.ch).join('')).toBe('ادذرزو');
  });
  it('alle niveaus leveren geldige, te controleren vragen', () => {
    for (const lv of ARABIC_LEVELS) {
      for (let n = 1; n <= ARABIC_LESSONS_PER_LEVEL; n++) {
        const l = arabicLesson(lv.level, n);
        for (const q of l.questions) {
          expect(validate(q), q.id).toEqual([]);
          expect(q.needsReview).toBe(true);
        }
      }
    }
  });
});

describe('kloklabels', () => {
  it('gebruikt Vlaamse/Nederlandse kloktaal', () => {
    expect(clockLabel(3, 0)).toBe('3 uur');
    expect(clockLabel(3, 30)).toBe('half 4');
    expect(clockLabel(3, 15)).toBe('kwart na 3');
    expect(clockLabel(3, 45)).toBe('kwart voor 4');
    expect(clockLabel(3, 20)).toBe('10 voor half 4');
    expect(clockLabel(3, 40)).toBe('10 over half 4');
    expect(clockLabel(12, 30)).toBe('half 1');
    expect(clockLabel(3, 55)).toBe('5 voor 4');
  });
});
