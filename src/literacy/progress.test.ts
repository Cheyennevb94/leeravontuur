import { describe, expect, it } from 'vitest';
import { applyAnswer, ATELIER_DAILY_XP_SESSIONS, buildSession, dueIds, emptyProgress, finishSession, plannedAtelierEntries, sanitizeProgress } from './progress';
import { coachAfterWrong, HARD_MESSAGE, NEVER_SAY, PAUSE_MESSAGE, PRAISE, PRAISE_EFFORT, START_MESSAGE, TIRED_MESSAGE, otherMethod } from './coach';
import { tasksFor } from './tasks';
import { MODULE_IDS } from './modules';
import { LEVELS } from './types';

const day = '2026-12-09';

describe('gespreide herhaling', () => {
  it('niet in één keer juist → vak 1, vandaag; daarna 1, 3, 7, 14 dagen; dan gekend', () => {
    let p = applyAnswer(emptyProgress(), 'dictee:1:kat', false, day);
    expect(p.review['dictee:1:kat']).toEqual({ box: 1, due: day });
    expect(dueIds(p, 'dictee', day)).toEqual(['dictee:1:kat']);
    p = applyAnswer(p, 'dictee:1:kat', true, day);
    expect(p.review['dictee:1:kat']).toEqual({ box: 2, due: '2026-12-10' });
    expect(dueIds(p, 'dictee', day)).toEqual([]);
    p = applyAnswer(p, 'dictee:1:kat', true, '2026-12-10');
    expect(p.review['dictee:1:kat'].due).toBe('2026-12-13');
    p = applyAnswer(p, 'dictee:1:kat', true, '2026-12-13');
    p = applyAnswer(p, 'dictee:1:kat', true, '2026-12-20');
    expect(p.review['dictee:1:kat']).toEqual({ box: 5, due: '2027-01-03' });
    p = applyAnswer(p, 'dictee:1:kat', true, '2027-01-03');
    expect(p.review['dictee:1:kat']).toBeUndefined();
  });

  it('juist zonder herhaalkaart verandert niets; te vroeg juist schuift niet op', () => {
    const p0 = emptyProgress();
    expect(applyAnswer(p0, 'dictee:1:kat', true, day)).toBe(p0);
    const p1 = applyAnswer(applyAnswer(p0, 'dictee:1:kat', false, day), 'dictee:1:kat', true, day);
    expect(applyAnswer(p1, 'dictee:1:kat', true, day)).toBe(p1);
  });

  it('sessie: herhalingen eerst (max 3), dan nieuwe opdrachten, 6 in totaal, geen dubbels', () => {
    const level = tasksFor('dictee', 1, 3);
    const due = tasksFor('dictee', 2, 3).slice(0, 5);
    const s = buildSession(level, due, 'zaad');
    expect(s).toHaveLength(6);
    expect(s.slice(0, 3).map((t) => t.id)).toEqual(due.slice(0, 3).map((t) => t.id));
    expect(new Set(s.map((t) => t.id)).size).toBe(6);
    expect(buildSession(level, [], 'zaad').map((t) => t.id)).toEqual(buildSession(level, [], 'zaad').map((t) => t.id));
  });

  it('niveau gaat open bij 60 %, enkel vanaf het hoogste open niveau', () => {
    const a = finishSession(emptyProgress(), 'bd', 1, 4, 6);
    expect(a.unlockedNow).toBe(2);
    expect(a.progress.modules.bd).toMatchObject({ unlocked: 2, done: { 1: 1 } });
    const b = finishSession(emptyProgress(), 'bd', 1, 3, 6);
    expect(b.unlockedNow).toBeNull();
    expect(finishSession(emptyProgress(), 'technisch', 1, 0, 3, true).unlockedNow).toBe(2);
    let p = emptyProgress();
    for (let i = 0; i < 6; i++) p = finishSession(p, 'bd', p.modules.bd?.unlocked ?? 1, 6, 6).progress;
    expect(p.modules.bd?.unlocked).toBe(5);
  });

  it('afgewerkte sessie wist de pauze van dezelfde module, niet van een andere', () => {
    const paused = { module: 'bd' as const, level: 1 as const, taskIds: ['bd:1:bal'], index: 0, at: 'x' };
    expect(finishSession({ ...emptyProgress(), paused }, 'bd', 1, 6, 6).progress.paused).toBeUndefined();
    expect(finishSession({ ...emptyProgress(), paused }, 'eiij', 1, 6, 6).progress.paused).toEqual(paused);
  });

  it('opslag wordt gecontroleerd: vreemde waarden verdwijnen', () => {
    const p = sanitizeProgress({ modules: { bd: { unlocked: 9, done: { 1: 2, 7: 3, 2: -1 } }, hack: {} }, review: { 'bd:1:bal': { box: 2, due: day }, 'x<script>': { box: 1, due: day }, 'bd:1:dak': { box: 8, due: day } }, paused: { module: 'bd', level: 1, taskIds: ['bd:1:bal'], index: 3, at: 'x' } });
    expect(p.modules.bd).toEqual({ unlocked: 1, done: { 1: 2 } });
    expect(Object.keys(p.modules)).toEqual(['bd']);
    expect(Object.keys(p.review)).toEqual(['bd:1:bal']);
    expect(p.paused).toBeUndefined();
    expect(sanitizeProgress('rommel')).toEqual(emptyProgress());
  });
});

describe('beloning: inzet, idempotent', () => {
  const dayOf = (iso: string) => iso.slice(0, 10);
  it('XP per sessie en munten één keer per module per dag; dezelfde sessie nooit twee keer', () => {
    const e = plannedAtelierEntries([], 'k1', 'bd', 1, 's1', day, `${day}T10:00:00Z`, dayOf);
    expect(e.map((x) => x.id)).toEqual(['atelier:k1:bd:1:s1', `ateliercoins:k1:bd:${day}`]);
    expect(e.every((x) => x.amount > 0)).toBe(true);
    expect(plannedAtelierEntries(e, 'k1', 'bd', 1, 's1', day, `${day}T10:05:00Z`, dayOf)).toEqual([]);
  });
  it('na het dagplafond nog oefenen mag, maar zonder extra XP', () => {
    const ledger = Array.from({ length: ATELIER_DAILY_XP_SESSIONS }, (_, i) => ({ id: `atelier:k1:bd:1:s${i}`, at: `${day}T09:00:00Z` }));
    const e = plannedAtelierEntries(ledger, 'k1', 'bd', 1, 'nieuw', day, `${day}T11:00:00Z`, dayOf);
    expect(e.some((x) => x.kind === 'xp')).toBe(false);
  });
});

describe('Lumi als coach', () => {
  const t = tasksFor('regels', 1, 3)[0];
  it('1ste keer een tip, 2de keer een andere methode, 3de keer samen', () => {
    expect(coachAfterWrong(t, 1)).toMatchObject({ reduce: true });
    expect(coachAfterWrong(t, 2).method).toBeDefined();
    expect(coachAfterWrong(t, 3).together).toBe(true);
    expect(otherMethod(tasksFor('begrijpend', 1, 3)[0])).toBe('beeld');
  });
  it('nooit negatieve, vergelijkende of afhankelijk makende zinnen', () => {
    const lines = [START_MESSAGE, TIRED_MESSAGE, HARD_MESSAGE, PAUSE_MESSAGE, ...PRAISE, ...PRAISE_EFFORT];
    for (const m of MODULE_IDS) for (const l of LEVELS) for (const task of tasksFor(m, l, 4)) for (const n of [1, 2, 3]) lines.push(coachAfterWrong(task, n).message);
    for (const line of lines) for (const re of NEVER_SAY) expect(re.test(line), line).toBe(false);
  });
});
