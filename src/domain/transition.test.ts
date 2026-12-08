import { describe, expect, it } from 'vitest';
import { applyTransition, transitionDue, transitionText } from './transition';
import type { ChildProfile } from './types';

const kid = (over: Partial<ChildProfile> = {}) => ({ id: 'k', name: 'Testkind', grade: 3, gradeHistory: [{ grade: 3, from: '2025-09-01' }], arabicLevel: 2, ...over }) as ChildProfile;

describe('schooljaarovergang', () => {
  it('vraagt niets tijdens het schooljaar', () => {
    expect(transitionDue(kid(), '2026-12-08')).toBeNull();
    expect(transitionDue(kid(), '2027-06-14')).toBeNull();
  });
  it('vraagt vanaf 15 juni tot eind september', () => {
    expect(transitionDue(kid(), '2027-06-15')).toBe(2026);
    expect(transitionDue(kid(), '2027-08-20')).toBe(2026);
    expect(transitionDue(kid(), '2027-09-30')).toBe(2026);
    expect(transitionDue(kid(), '2027-10-01')).toBeNull();
  });
  it('vraagt niet opnieuw na een keuze', () => {
    const c = applyTransition(kid(), 2026, 'blijft', new Date('2027-06-20T10:00:00Z'));
    expect(transitionDue(c, '2027-07-01')).toBeNull();
    expect(transitionDue(c, '2028-06-20')).toBe(2027);
  });
  it('gaat over: enkel leerjaar en archief veranderen, Arabisch blijft', () => {
    const before = kid();
    const c = applyTransition(before, 2026, 'over');
    expect(c.grade).toBe(4);
    expect(c.arabicLevel).toBe(2);
    expect(c.schoolYears).toEqual([expect.objectContaining({ year: 2026, grade: 3, outcome: 'over' })]);
    expect(before.grade).toBe(3);
  });
  it('6de leerjaar: lagere school klaar, blijft 6', () => {
    const c = applyTransition(kid({ grade: 6 }), 2026, 'over');
    expect(c.grade).toBe(6);
    expect(c.schoolYears?.[0].outcome).toBe('klaar');
    expect(transitionText(kid({ grade: 6 }), 2026).next).toBeNull();
    expect(transitionText(kid(), 2026).question).toContain('4de leerjaar');
  });
  it('een kind dat in de zomer aangemaakt werd, krijgt de vraag niet', () => {
    expect(transitionDue(kid({ createdAt: '2027-07-10T10:00:00Z' }), '2027-08-01')).toBeNull();
  });
});
