import { describe, expect, it } from 'vitest';
import {
  AREAS, areaStates, completedMissionCount, dailyMissions, dayActivity, earnedMedalIds, findBookings, medalBookings, MISSION_POOL, missionBookings, missionMedals, missionStatus, worldMedals, type DayActivity
} from './adventure';
import { MONTH_WORLDS } from './worlds';
import { totals } from './gamification';

const zero: DayActivity = { lessons: 0, questions: 0, correctFirst: 0, minutes: 0, reviews: 0, games: 0, bySubject: { rekenen: 0, nederlands: 0, wo: 0, arabisch: 0 } };
const day = (d: Date) => d.toISOString().slice(0, 10);

describe('gebieden', () => {
  it('elke maandwereld heeft vier gebieden met een vondst', () => {
    for (const w of MONTH_WORLDS) {
      expect(AREAS[w.id]).toHaveLength(4);
      for (const a of AREAS[w.id]) { expect(a.name.length).toBeGreaterThan(2); expect(a.find.length).toBeGreaterThan(2); }
    }
  });

  it('gaan open door te leren: eerste altijd, laatste pas als alles af is', () => {
    expect(areaStates('sneeuwrijk', 0, 16).map((a) => a.open)).toEqual([true, false, false, false]);
    expect(areaStates('sneeuwrijk', 0, 16).map((a) => a.lessonsToGo)).toEqual([0, 6, 11, 16]);
    expect(areaStates('sneeuwrijk', 6, 16).map((a) => a.open)).toEqual([true, true, false, false]);
    expect(areaStates('sneeuwrijk', 11, 16).map((a) => a.open)).toEqual([true, true, true, false]);
    expect(areaStates('sneeuwrijk', 16, 16).every((a) => a.open)).toBe(true);
    // geen lessen in deze maand: enkel het startgebied
    expect(areaStates('vakantie', 0, 0).map((a) => a.open)).toEqual([true, false, false, false]);
  });
});

describe('medailles', () => {
  const w = MONTH_WORLDS.find((x) => x.id === 'sneeuwrijk')!;
  it('brons, zilver, goud volgens de lessen van de maand', () => {
    expect(worldMedals(w, '2026-2027', 5, 16)).toEqual([]);
    expect(worldMedals(w, '2026-2027', 6, 16).map((m) => m.tier)).toEqual(['brons']);
    expect(worldMedals(w, '2026-2027', 11, 16).map((m) => m.tier)).toEqual(['brons', 'zilver']);
    expect(worldMedals(w, '2026-2027', 16, 16).map((m) => m.tier)).toEqual(['brons', 'zilver', 'goud']);
    expect(worldMedals(w, '2026-2027', 16, 16)[2].id).toBe('wereld-sneeuwrijk-2026-2027-goud');
  });
  it('missiemedailles tellen afgewerkte missies, niet na elkaar', () => {
    expect(missionMedals(2)).toEqual([]);
    expect(missionMedals(3).map((m) => m.id)).toEqual(['missies-3']);
    expect(missionMedals(100)).toHaveLength(4);
  });
});

describe('dagmissies', () => {
  it('drie verschillende missies, vast per kind en per dag', () => {
    const a = dailyMissions('kind1', '2026-12-08');
    expect(a).toHaveLength(3);
    expect(new Set(a.map((m) => m.id)).size).toBe(3);
    expect(dailyMissions('kind1', '2026-12-08').map((m) => m.id)).toEqual(a.map((m) => m.id));
    // over een maand komen meerdere missies aan bod
    const seen = new Set<string>();
    for (let d = 1; d <= 28; d++) dailyMissions('kind1', `2027-02-${String(d).padStart(2, '0')}`).forEach((m) => seen.add(m.id));
    expect(seen.size).toBeGreaterThan(5);
  });
  it('herhaling enkel als er iets te herhalen is', () => {
    for (let d = 1; d <= 28; d++) expect(dailyMissions('k', `2027-02-${String(d).padStart(2, '0')}`).some((m) => m.id === 'herhaal-1')).toBe(false);
  });
  it('voortgang volgt echte activiteit', () => {
    const ms = [MISSION_POOL['les-1'], MISSION_POOL['vragen-10'], MISSION_POOL['spel-1']];
    expect(missionStatus(ms, zero).every((s) => !s.done)).toBe(true);
    const st = missionStatus(ms, { ...zero, lessons: 1, questions: 6, games: 1 });
    expect(st.map((s) => s.done)).toEqual([true, false, true]);
    expect(st[1].progress).toBe(6);
  });
  it('dagactiviteit uit resultaten, pogingen en spelletjes van die dag', () => {
    const at = '2026-12-08T10:00:00.000Z';
    const a = dayActivity('2026-12-08', [
      { lessonId: 'g3-w15-l1', subject: 'rekenen', seconds: 400, at, total: 6 },
      { lessonId: 'g3-w15-l1', subject: 'rekenen', seconds: 300, at, total: 6 },
      { lessonId: 'review-2026-12-08', subject: 'nederlands', seconds: 60, at, total: 3 },
      { lessonId: 'g3-w15-l2', subject: 'nederlands', seconds: 300, at: '2026-12-07T10:00:00.000Z', total: 6 }
    ], [{ at, correct: true, firstTry: true }, { at, correct: true, firstTry: false }, { at: '2026-12-07T10:00:00.000Z', correct: true, firstTry: true }],
    [{ id: 'game:k:tafels:s1', at }, { id: 'xp:k:x:s', at }], day);
    expect(a).toMatchObject({ lessons: 1, reviews: 1, questions: 2, correctFirst: 1, minutes: 12, games: 1 });
    expect(a.bySubject.rekenen).toBe(1);
  });
});

describe('boekingen: vaste ids, XP nooit negatief', () => {
  it('missies: zelfde dag geeft dezelfde ids, bonus enkel als alle drie klaar zijn', () => {
    const ms = missionStatus([MISSION_POOL['les-1'], MISSION_POOL['vragen-10'], MISSION_POOL['spel-1']], { ...zero, lessons: 1, questions: 10, games: 1 });
    const a = missionBookings('k', '2026-12-08', ms, 'x');
    const b = missionBookings('k', '2026-12-08', ms, 'y');
    expect(a.map((e) => e.id)).toEqual(b.map((e) => e.id));
    expect(a.map((e) => e.id)).toContain('missies-alle:k:2026-12-08');
    expect(a.every((e) => e.amount > 0)).toBe(true);
    const half = missionBookings('k', '2026-12-08', ms.map((s, i) => (i === 2 ? { ...s, done: false } : s)), 'x');
    expect(half.map((e) => e.id)).not.toContain('missies-alle:k:2026-12-08');
    expect(completedMissionCount(a)).toBe(3);
  });
  it('medailles en vondsten: één id per medaille of gebied', () => {
    const w = MONTH_WORLDS.find((x) => x.id === 'ruimte')!;
    const m = medalBookings('k', worldMedals(w, '2026-2027', 16, 16), 'x');
    expect(new Set(m.map((e) => e.id)).size).toBe(3);
    expect(earnedMedalIds(m)).toEqual(['wereld-ruimte-2026-2027-brons', 'wereld-ruimte-2026-2027-zilver', 'wereld-ruimte-2026-2027-goud']);
    const f = findBookings('k', 'ruimte', '2026-2027', areaStates('ruimte', 16, 16), 'x');
    expect(f.map((e) => e.id)).toEqual(['vondst:k:ruimte:2026-2027:1', 'vondst:k:ruimte:2026-2027:2', 'vondst:k:ruimte:2026-2027:3']);
    expect(totals([...m, ...f]).xp).toBe(0);
  });
});
