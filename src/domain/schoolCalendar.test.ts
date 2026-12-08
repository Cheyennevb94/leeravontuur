import { describe, expect, it } from 'vitest';
import { brusselsDay, calendarWeeks, schoolToday, schoolYear, schoolYearStart } from './schoolCalendar';
import { worldForMonth, MONTH_WORLDS } from './worlds';
import { childWeek } from '../content/program';

describe('Vlaamse schoolkalender', () => {
  it('8 december 2026: schooljaar 2026–2027, december, sneeuwkoninkrijk', () => {
    const st = schoolToday('2026-12-08');
    expect(st.year.label).toBe('2026–2027');
    expect(st.year.verified).toBe(true);
    expect(st.month).toBe(11);
    expect(st.monthName).toBe('december');
    expect(st.week).toBe(15);
    expect(st.holiday).toBeUndefined();
    expect(worldForMonth(st.month).id).toBe('sneeuwrijk');
  });
  it('schooljaar begint in september, niet in januari of op de installatiedatum', () => {
    expect(schoolToday('2026-09-01').week).toBe(1);
    expect(schoolToday('2026-09-01').month).toBe(8);
    expect(schoolYearStart('2027-01-15')).toBe(2026);
    expect(schoolYearStart('2027-08-31')).toBe(2026);
    expect(schoolYearStart('2027-09-01')).toBe(2027);
    const cw = calendarWeeks(schoolYear(2026));
    expect(cw[0].month).toBe(8);
    expect(cw).toHaveLength(52);
  });
  it('eerste en laatste schooldag volgens de regels', () => {
    expect(schoolYear(2026).firstDay).toBe('2026-09-01');
    expect(schoolYear(2026).lastDay).toBe('2027-06-30');
    // 1 september 2029 is een zaterdag → maandag 3 september
    expect(schoolYear(2029).firstDay).toBe('2029-09-03');
    expect(schoolYear(2029).verified).toBe(false);
  });
  it('kerstvakantie 2026 en herfstvakantie herkend', () => {
    expect(schoolToday('2026-12-21').holiday?.name).toBe('Kerstvakantie');
    expect(schoolToday('2027-01-03').holiday?.name).toBe('Kerstvakantie');
    expect(schoolToday('2027-01-04').holiday).toBeUndefined();
    expect(schoolToday('2026-11-04').holiday?.name).toBe('Herfstvakantie');
    expect(schoolToday('2026-11-11').freeToday?.name).toBe('Wapenstilstand');
    const cw = calendarWeeks(schoolYear(2026));
    expect(cw.filter((w) => w.holiday?.name === 'Kerstvakantie')).toHaveLength(2);
    expect(cw.find((w) => w.week === 15)!.holiday).toBeUndefined();
  });
  it('schoolspecifieke studiedag van de ouder telt mee', () => {
    const st = schoolToday('2026-12-09', [{ id: 'x', kind: 'studiedag', name: 'Studiedag', from: '2026-12-09', to: '2026-12-09', source: 'ouder' }]);
    expect(st.freeToday?.name).toBe('Studiedag');
  });
  it('gebruikt de tijdzone Europe/Brussels', () => {
    expect(brusselsDay(new Date('2026-12-07T23:30:00Z'))).toBe('2026-12-08');
    expect(brusselsDay(new Date('2026-06-30T22:30:00Z'))).toBe('2026-07-01');
  });
  it('twaalf unieke werelden, één per maand', () => {
    expect(new Set(MONTH_WORLDS.map((w) => w.month)).size).toBe(12);
    expect(worldForMonth(8).id).toBe('leerbos');
    expect(worldForMonth(0).id).toBe('ruimte');
  });
  it('leerweek: schooljaar-stand volgt de kalender, eigen stand blijft zoals vroeger', () => {
    const d = new Date('2026-12-08T10:00:00Z');
    expect(childWeek({ weekMode: 'schooljaar', programStart: '2026-12-05', pausedWeeks: [] }, d)).toBe(15);
    expect(childWeek({ weekMode: 'eigen', programStart: '2026-12-05', pausedWeeks: [] }, d)).toBe(1);
  });
});
