import { describe, expect, it } from 'vitest';
import { explainInstructions, localIntro, planSum, similarSum } from './localCoach';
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
