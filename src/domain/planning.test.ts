import { describe, expect, it } from 'vitest';
import { getProgram } from '../content/program';
import { nextLesson, weekPlan, weekdayIndex } from './planning';

const week = getProgram(2)[4];

describe('weekplanning', () => {
  it('plant elke les van de week precies één keer', () => {
    const plan = weekPlan(week, { arabicEnabled: true });
    const ids = plan.flatMap((d) => d.items).filter((x) => x.kind === 'les').map((x) => (x.kind === 'les' ? x.lesson.id : ''));
    expect(ids.sort()).toEqual(week.lessons.map((l) => l.id).sort());
  });
  it('zet Arabisch alleen in de planning als het aan staat', () => {
    expect(weekPlan(week, { arabicEnabled: false }).some((d) => d.items.some((x) => x.kind === 'arabisch'))).toBe(false);
    expect(weekPlan(week, { arabicEnabled: true, arabicDays: [1] })[1].items.some((x) => x.kind === 'arabisch')).toBe(true);
  });
  it('respecteert gekozen lesdagen', () => {
    const plan = weekPlan(week, { arabicEnabled: false, lessonDays: [0, 2] });
    expect(plan[0].items.filter((x) => x.kind === 'les')).toHaveLength(2);
    expect(plan[2].items.filter((x) => x.kind === 'les')).toHaveLength(2);
  });
  it('kiest eerst de les van vandaag, dan gemiste lessen', () => {
    const plan = weekPlan(week, { arabicEnabled: false });
    expect(nextLesson(plan, new Set(), 1)?.id).toBe(week.lessons[1].id);
    expect(nextLesson(plan, new Set([week.lessons[1].id]), 1)?.id).toBe(week.lessons[0].id);
    expect(nextLesson(plan, new Set(week.lessons.map((l) => l.id)), 1)).toBeUndefined();
  });
  it('weekdag: maandag is 0', () => {
    expect(weekdayIndex(new Date(2026, 11, 7))).toBe(0);
    expect(weekdayIndex(new Date(2026, 11, 6))).toBe(6);
  });
});
