import { describe, expect, it } from 'vitest';
import { explainInstructions, findFraction, localIntro, planFraction, planSum, similarPlan, similarSum, stepHints } from './localCoach';
import { findSums, solveSum } from '../homework/analyze';

const S = (t: string) => findSums(t)[0];

describe('offline coach', () => {
  it('gebruikt de brug over 10 bij 8 + 5', () => {
    const p = planSum(S('8 + 5 ='))!;
    expect(p.strategy).toMatch(/brug/);
    expect(p.steps.map((s) => s.ask?.answer)).toEqual([2, 3, 13]);
    expect(p.intro).not.toContain('13');
    expect(p.steps[0].say).not.toContain('13');
  });
  it('tientallen en eenheden bij 34 + 25 en 63 - 21', () => {
    expect(planSum(S('34 + 25 ='))!.steps.map((s) => s.ask?.answer)).toEqual([54, 59]);
    expect(planSum(S('63 - 21 ='))!.steps.map((s) => s.ask?.answer)).toEqual([43, 42]);
  });
  it('brug terug bij 13 - 5', () => {
    expect(planSum(S('13 - 5 ='))!.steps.map((s) => s.ask?.answer)).toEqual([3, 2, 8]);
  });
  it('maal- en deelsommen', () => {
    expect(planSum(S('7 x 6 ='))!.steps.filter((s) => s.ask).map((s) => s.ask!.answer)).toEqual([30, 42]);
    expect(planSum(S('42 : 6 ='))!.answer).toBe(7);
    expect(planSum(S('7 : 2 ='))).toBeNull();
  });
  it('elke stapvraag klopt en de laatste stap is het antwoord', () => {
    for (const t of ['9 + 7 =', '45 + 38 =', '72 - 9 =', '100 - 45 =', '3 x 4 =', '9 x 8 =', '36 : 4 =', '5 + 3 =']) {
      const p = planSum(S(t))!;
      const asks = p.steps.filter((s) => s.ask);
      expect(asks[asks.length - 1].ask!.answer, t).toBe(solveSum(p.sum));
    }
  });
  it('maakt vergelijkbare sommen van dezelfde soort', () => {
    const base = S('8 + 5 =');
    for (let i = 0; i < 20; i++) {
      const s = similarSum(base, i);
      expect(s.op).toBe('+');
      expect((s.a % 10) + (s.b % 10)).toBeGreaterThan(10);
      expect(s.a + s.b).toBeLessThanOrEqual(20);
    }
    const d = similarSum(S('56 : 7 ='), 3);
    expect(d.a % d.b).toBe(0);
  });
  it('legt opdrachtwoorden uit', () => {
    expect(explainInstructions('Omcirkel het juiste woord en kleur de bal.')).toHaveLength(2);
    expect(localIntro('Verbind de woorden.', 2).say).toMatch(/Verbinden/);
  });
});

const ALL = ['8 + 5 =', '9 + 7 =', '34 + 25 =', '45 + 38 =', '5 + 3 =', '13 - 5 =', '63 - 21 =', '72 - 9 =', '100 - 45 =', '9 - 4 =', '3 x 4 =', '7 x 6 =', '9 x 8 =', '2 x 5 =', '36 : 4 =', '42 : 6 =', '12 : 3 ='];

describe('stap voor stap en tips', () => {
  it('uitleg in korte kindzinnen, één stap per zin, eindigt met het antwoord', () => {
    for (const t of ALL) {
      const p = planSum(S(t))!;
      expect(p.explainSteps.length, t).toBeGreaterThanOrEqual(3);
      for (const line of p.explainSteps) expect(line.split(/\s+/).length, `${t}: ${line}`).toBeLessThanOrEqual(12);
      expect(p.explainSteps.at(-1), t).toContain(String(p.answer));
    }
  });
  it('geen enkele tip of eerste zin verklapt het eindantwoord', () => {
    for (const t of ALL) {
      const p = planSum(S(t))!;
      const re = new RegExp(`(?<![\\d])${p.answer}(?![\\d])`);
      expect(p.intro, t).not.toMatch(re);
      expect(p.steps[0].say, t).not.toMatch(re);
      const last = p.steps.filter((s) => s.ask).at(-1)!;
      for (const h of stepHints(last)) expect(h, `${t}: ${h}`).not.toMatch(re);
    }
  });
  it('tips gaan van klein naar groot: eerst een duwtje, dan concreet', () => {
    const p = planSum(S('8 + 5 ='))!;
    const hs = stepHints(p.steps[0]);
    expect(hs.length).toBe(2);
    expect(hs[0]).not.toMatch(/\d/); // eerste tip zonder getallen
    expect(hs[1]).toBe(p.steps[0].ask!.hint);
  });
  it('maalsom: eerst kijken (Volgende stap), dan pas een vraag', () => {
    const p = planSum(S('3 x 4 ='))!;
    expect(p.steps[0].ask).toBeUndefined();
    expect(p.steps[0].visual).toEqual({ kind: 'groepjes', groups: 3, size: 4 });
    expect(p.steps[1].ask?.answer).toBe(12);
    expect(p.steps[1].ask?.hint).not.toContain('12'); // tafel opzeggen stopt vóór het antwoord
  });
  it('deelsom: eerst losse voorwerpen, de omcirkelde groepjes pas als tip', () => {
    const p = planSum(S('12 : 3 ='))!;
    expect(p.steps[0].visual).toEqual({ kind: 'verdelen', total: 12, size: 3, grouped: false });
    expect(p.steps[1].hintVisual).toEqual({ kind: 'verdelen', total: 12, size: 3, grouped: true });
  });
});

describe('breuk van een getal', () => {
  it('herkent 3/4 van 12 en de helft van 10', () => {
    expect(findFraction('Hoeveel is 3/4 van 12?')).toEqual({ n: 3, d: 4, whole: 12 });
    expect(findFraction('Kleur de helft van 10 bolletjes.')).toEqual({ n: 1, d: 2, whole: 10 });
    expect(findFraction('Neem één kwart van 8.')).toEqual({ n: 1, d: 4, whole: 8 });
    expect(findFraction('Lees de tekst.')).toBeNull();
  });
  it('plant in stapjes met een breukstrook', () => {
    const p = planFraction(3, 4, 12)!;
    expect(p.answer).toBe(9);
    expect(p.steps.map((s) => s.ask?.answer)).toEqual([3, 9]);
    expect(p.steps[0].visual).toEqual({ kind: 'breuk', parts: 4, colored: 0, whole: 12 });
    expect(p.steps[1].visual).toMatchObject({ kind: 'breuk', colored: 3 });
    expect(p.intro).not.toContain('9');
    expect(planFraction(1, 3, 10)).toBeNull(); // gaat niet mooi op
    expect(localIntro('Hoeveel is 1/2 van 8?', 2).plan?.answer).toBe(4);
  });
  it('gelijkaardige oefening houdt dezelfde breuk', () => {
    const p = similarPlan(planFraction(3, 4, 12)!, 5)!;
    expect(p.fraction).toMatchObject({ n: 3, d: 4 });
    expect(p.fraction!.whole % 4).toBe(0);
    expect(p.fraction!.whole).not.toBe(12);
    expect(similarPlan(planSum(S('8 + 5 ='))!, 3)!.sum.op).toBe('+');
  });
});
