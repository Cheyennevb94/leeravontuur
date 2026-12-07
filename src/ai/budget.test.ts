import { describe, expect, it } from 'vitest';
import { budgetStatus, groupCost, monthRows, warnText, type UsageRow } from './budget';

describe('AI-budget', () => {
  it('waarschuwt bij 50, 75, 90 en 100%', () => {
    expect(budgetStatus(2, 5).warn).toBe(0);
    expect(budgetStatus(2.5, 5).warn).toBe(50);
    expect(budgetStatus(3.8, 5).warn).toBe(75);
    expect(budgetStatus(4.6, 5).warn).toBe(90);
    expect(budgetStatus(5, 5).warn).toBe(100);
    expect(budgetStatus(0, 0).warn).toBe(100);
    expect(warnText(budgetStatus(0, 0))).toMatch(/€ 0/);
    expect(budgetStatus(1, 5).remaining).toBe(4);
  });
  it('kosten per model, functie en kind; reservering telt geschat, mislukt telt niet', () => {
    const now = new Date('2026-12-15T10:00:00Z');
    const rows: UsageRow[] = [
      { at: '2026-12-01T10:00:00Z', kind: 'uitleg', model: 'claude-haiku-5-5', childId: 'a', costEur: 0.001 },
      { at: '2026-12-02T10:00:00Z', kind: 'handschrift', model: 'claude-opus-5-5', childId: 'b', costEur: 0.03 },
      { at: '2026-12-03T10:00:00Z', kind: 'uitleg', model: 'claude-opus-5-5', childId: 'a', costEur: 0, estimatedEur: 0.08, status: 'gereserveerd' },
      { at: '2026-12-03T11:00:00Z', kind: 'uitleg', model: 'claude-opus-5-5', childId: 'a', costEur: 0, status: 'mislukt' },
      { at: '2026-11-30T10:00:00Z', kind: 'uitleg', model: 'claude-haiku-5-5', childId: 'a', costEur: 1 }
    ];
    const m = monthRows(rows, now);
    expect(m).toHaveLength(4);
    const byModel = groupCost(m, (r) => r.model);
    expect(byModel[0]).toEqual({ key: 'claude-opus-5-5', calls: 2, eur: 0.11 });
    expect(groupCost(m, (r) => r.childId ?? '').find((g) => g.key === 'a')?.calls).toBe(2);
  });
});
