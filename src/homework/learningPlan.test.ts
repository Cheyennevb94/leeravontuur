// Rapportformaten herkennen en een persoonlijk leerplan voorstellen.
// Alle rapporten hieronder zijn FICTIEF (verzonnen school, kind en leerkracht).
import { describe, expect, it } from 'vitest';
import { bandOf, matchScore, parseReportText, scoreText, toRank, type ReportLine, type SchoolReport } from './report';
import { buildLearningPlan, checkedLines, practiceLesson, practiceSheet, printable, progressSeries, SCHOOL_DAYS } from './learningPlan';
import { gradeHasTopic } from '../content/program';

let n = 0;
const id = () => `x${n++}`;
const line = (p: Partial<ReportLine>): ReportLine => ({ id: id(), subject: 'wiskunde', part: '', scale: 'punten', raw: '', unsure: false, confirmed: true, ...p });
const report = (p: Partial<SchoolReport>): SchoolReport => ({ id: id(), childId: 'fictief', title: 'Rapport', period: '', date: '2026-12-20', lines: [], teacherComment: '', source: 'manueel', createdAt: '2026-12-20T10:00:00.000Z', updatedAt: '', ...p });

// Formaat 1: competenties met woorden (zoals veel Vlaamse scholen sinds de nieuwe eindtermen).
const COMPETENTIES = `Schoolrapport tweede trimester
Wiskunde
Ik kan vlot optellen en aftrekken tot 100: beheerst
Ik kan de tafels van 2, 5 en 10 opzeggen: in ontwikkeling
Ik kan de klok lezen (uur en half uur) werkpunt
Nederlands
Ik lees vlot een korte tekst: zeer goed beheerst
Spelling: nog niet beheerst`;

// Formaat 2: kolommen met scores per periode en een klasgemiddelde.
const KOLOMMEN = `Paasrapport
Wiskunde
Getallenkennis 16/20 18/20
Meetkunde 7/10
Breuken l4/20
Klasgemiddelde 15/20
Nederlands
Spelling 62%
Begrijpend lezen 9/10`;

// Formaat 3: letters, plussen en woordbeoordelingen ("goed / voldoende / werkpunt").
const WOORDEN = `Rapport herfst
Rekenen: goed
Taal: voldoende
Wereldoriëntatie: werkpunt
Frans ++
Lichamelijke opvoeding B
Opmerking van de juf:
Fictief Kind doet goed zijn best. De maaltafels mag hij nog wat herhalen.`;

describe('rapportformaten herkennen (fictief)', () => {
  it('competenties met woorden', () => {
    const p = parseReportText(COMPETENTIES, [], id);
    const by = (part: RegExp) => p.lines.find((l) => part.test(l.part))!;
    expect(by(/optellen/)).toMatchObject({ subject: 'wiskunde', scale: 'competentie', mark: 'beheerst' });
    expect(by(/tafels/)).toMatchObject({ scale: 'competentie', mark: 'groeit' });
    expect(by(/klok/)).toMatchObject({ scale: 'competentie', mark: 'werkpunt' });
    expect(by(/lees vlot/)).toMatchObject({ subject: 'nederlands', mark: 'sterk' });
    expect(p.lines.find((l) => l.subject === 'spelling')).toMatchObject({ scale: 'competentie', mark: 'nog niet' });
    expect(p.period).toMatch(/trimester/);
    expect(bandOf(by(/klok/))).toBe('aandacht');
    expect(toRank(by(/optellen/))).toEqual({ rank: 3, of: 4 });
    expect(scoreText(by(/tafels/))).toBe('in ontwikkeling');
  });
  it('kolommen: enkel de eerste score, maar duidelijk gemarkeerd als onzeker', () => {
    const p = parseReportText(KOLOMMEN, [], id);
    const g = p.lines.find((l) => l.part === 'Getallenkennis')!;
    expect(g).toMatchObject({ score: 16, max: 20, unsure: true });
    expect(g.why).toMatch(/meerdere scores/);
    const b = p.lines.find((l) => l.part === 'Breuken')!;
    expect(b).toMatchObject({ score: 14, max: 20, unsure: true }); // l4 → 14, maar onzeker
    expect(b.why).toMatch(/verkeerd gelezen/);
    expect(p.lines.find((l) => l.part === 'Meetkunde')).toMatchObject({ unsure: false });
    expect(p.unparsed.some((u) => /Klasgemiddelde/.test(u))).toBe(true);
    expect(p.lines.find((l) => l.subject === 'spelling')).toMatchObject({ scale: 'procent', score: 62 });
  });
  it('woordbeoordelingen, letters, plussen en de opmerking van de leerkracht', () => {
    const p = parseReportText(WOORDEN, [], id);
    expect(p.lines.find((l) => l.subject === 'wiskunde')).toMatchObject({ scale: 'zg', mark: 'G' });
    expect(p.lines.find((l) => l.subject === 'nederlands')).toMatchObject({ scale: 'zg', mark: 'V' });
    expect(p.lines.find((l) => l.subject === 'wo')).toMatchObject({ scale: 'competentie', mark: 'werkpunt' });
    expect(p.lines.find((l) => l.subject === 'frans')).toMatchObject({ scale: 'plusmin', mark: '++' });
    expect(p.lines.find((l) => l.subject === 'lo')).toMatchObject({ scale: 'letters', mark: 'B', unsure: true });
    expect(p.teacherComment).toMatch(/maaltafels/);
  });
  it('ontbrekende scores worden nooit verzonnen', () => {
    const p = parseReportText('Wiskunde\nMeetkunde\nSpelling ....\n', [], id);
    expect(p.lines).toHaveLength(0);
    expect(matchScore('Meetkunde')).toBeNull();
  });
});

describe('persoonlijk leerplan', () => {
  const prev = report({ date: '2026-10-25', createdAt: '2026-10-25T10:00:00.000Z', title: 'Herfstrapport', lines: [line({ part: 'Breuken', score: 9, max: 20 }), line({ part: 'Getallenkennis', score: 15, max: 20 })] });
  const now = report({
    date: '2026-12-20', title: 'Kerstrapport', teacherComment: 'Je hebt nog wat moeite met de tafels van 6, 7 en 8.',
    lines: [
      line({ part: 'Breuken', score: 10, max: 20 }),
      line({ part: 'Getallenkennis', score: 18, max: 20 }),
      line({ subject: 'spelling', scale: 'competentie', mark: 'groeit' }),
      line({ subject: 'levensbeschouwing', score: 5, max: 20 }),
      line({ part: 'Meetkunde', score: 2, max: 10, confirmed: false })
    ]
  });

  it('gebruikt enkel nagekeken regels en nooit godsdienst/zedenleer', () => {
    expect(checkedLines(now)).toHaveLength(4);
    const p = buildLearningPlan(now, [prev, now], 3);
    expect(p.items.map((i) => i.topic)).not.toContain('rekenen:meetkunde');
    expect(JSON.stringify(p)).not.toMatch(/Godsdienst|levensbeschouwing/i);
    expect(p.notes.join(' ')).toMatch(/1 regel\(s\) zijn nog niet nagekeken/);
  });
  it('kiest onderwerpen uit het rapport, de belangrijkste eerst, en ziet wat terugkomt', () => {
    const p = buildLearningPlan(now, [prev, now], 3);
    const topics = p.items.map((i) => i.topic);
    expect(topics).toEqual(expect.arrayContaining(['rekenen:tafels', 'rekenen:breuken', 'nederlands:spelling']));
    expect(p.items.find((i) => i.topic === 'rekenen:tafels')!.tables).toEqual([6, 7, 8]);
    const br = p.items.find((i) => i.topic === 'rekenen:breuken')!;
    expect(br).toMatchObject({ priority: 1, returning: true, sessionsPerWeek: 3 });
    expect(p.items.map((i) => i.priority)).toEqual([...p.items.map((i) => i.priority)].sort());
    expect(p.keepGoing.join(' ')).toMatch(/Getallenkennis/);
  });
  it('weekschema: hoogstens één onderwerp per schooldag, kort en haalbaar', () => {
    const p = buildLearningPlan(now, [prev, now], 3);
    expect(p.week.length).toBeLessThanOrEqual(5);
    expect(new Set(p.week.map((w) => w.day)).size).toBe(p.week.length);
    expect(p.week.every((w) => (SCHOOL_DAYS as readonly string[]).includes(w.day) && w.minutes <= 10)).toBe(true);
    expect(p.minutesPerWeek).toBe(p.week.reduce((s, w) => s + w.minutes, 0));
    expect(p.week[0].topic).toBe(p.items[0].topic);
  });
  it('respecteert de keuze van de ouder', () => {
    const p = buildLearningPlan(now, [prev, now], 3, ['nederlands:spelling']);
    expect(p.items.map((i) => i.topic)).toEqual(['nederlands:spelling']);
  });
  it('enkel leerstof van het eigen leerjaar', () => {
    expect(gradeHasTopic(1, 'rekenen:deeltafels')).toBe(false);
    expect(gradeHasTopic(3, 'rekenen:deeltafels')).toBe(true);
    const r = report({ lines: [line({ part: 'Deeltafels', score: 3, max: 10 })] });
    const p = buildLearningPlan(r, [r], 1);
    expect(p.items).toHaveLength(0);
    expect(p.notes.join(' ')).toMatch(/niet in het programma van het 1de leerjaar/);
  });
  it('een goed rapport geeft geen verzonnen werkpunten', () => {
    const r = report({ lines: [line({ part: 'Getallenkennis', score: 19, max: 20 }), line({ subject: 'spelling', scale: 'zg', mark: 'ZG' })] });
    const p = buildLearningPlan(r, [r], 2);
    expect(p.items).toHaveLength(0);
    expect(p.week).toHaveLength(0);
    expect(p.keepGoing).toHaveLength(2);
  });
});

describe('oefeningen uit bestaande lesinhoud', () => {
  it('maakt een oefenles voor het juiste leerjaar, met de tafels uit de opmerking', () => {
    const l = practiceLesson({ topic: 'rekenen:tafels', label: 'Maaltafels', tables: [6, 7], subject: 'rekenen' }, 3, 'fictief', '2026-12-21')!;
    expect(l.grade).toBe(3);
    expect(l.questions.length).toBeGreaterThan(0);
    for (const q of l.questions) expect(q.prompt).toMatch(/\b(6|7)\b/);
    expect(practiceLesson({ topic: 'rekenen:breuken', label: 'Breuken', subject: 'rekenen' }, 4, 'fictief', 'a')!.grade).toBe(4);
  });
  it('oefenblad: enkel vragen die op papier kunnen, met de oplossingen', () => {
    const sheet = practiceSheet([{ topic: 'rekenen:plusmin', label: 'Optellen en aftrekken', subject: 'rekenen' }, { topic: 'nederlands:spelling', label: 'Spelling', subject: 'nederlands' }], 2, 'fictief', '2026-12-21', 5);
    expect(sheet).toHaveLength(2);
    for (const s of sheet) {
      expect(s.exercises.length).toBeGreaterThan(0);
      expect(s.exercises.length).toBeLessThanOrEqual(5);
      for (const e of s.exercises) expect(e.answer).not.toBe('');
    }
    expect(printable({ kind: 'listen', speak: 'x' } as never)).toBe(false);
  });
});

describe('voortgang over meerdere rapporten', () => {
  it('verbindt enkel dezelfde onderdelen op dezelfde schaal', () => {
    const r1 = report({ date: '2026-10-25', createdAt: 'a', title: 'Herfst', lines: [line({ part: 'Breuken', score: 9, max: 20 }), line({ subject: 'spelling', scale: 'zg', mark: 'V' }), line({ subject: 'levensbeschouwing', score: 10, max: 20 })] });
    const r2 = report({ date: '2026-12-20', createdAt: 'b', title: 'Kerst', lines: [line({ part: 'Breuken', scale: 'procent', score: 60 }), line({ subject: 'spelling', score: 12, max: 20 }), line({ subject: 'levensbeschouwing', score: 12, max: 20 })] });
    const r3 = report({ date: '2027-03-28', createdAt: 'c', title: 'Pasen', lines: [line({ part: 'Breuken', score: 15, max: 20 }), line({ subject: 'spelling', scale: 'zg', mark: 'G' })] });
    const s = progressSeries([r3, r1, r2]);
    const br = s.find((x) => /Breuken/.test(x.label))!;
    expect(br.points.map((p) => p.frac)).toEqual([0.45, 0.6, 0.75]);
    expect(br.points.map((p) => p.title)).toEqual(['Herfst', 'Kerst', 'Pasen']);
    const sp = s.find((x) => x.scale === 'zg')!;
    expect(sp.points.map((p) => p.score)).toEqual(['voldoende', 'goed']); // 12/20 (punten) zit niet in deze reeks
    expect(s.some((x) => /Godsdienst/.test(x.label))).toBe(false);
  });
});

describe('competentierapport → leerplan (fictief)', () => {
  it('werkpunten uit competenties worden gerichte oefeningen, met de juiste tafels', () => {
    const p = parseReportText(COMPETENTIES, [], id);
    const r = report({ lines: p.lines.map((l) => ({ ...l, confirmed: true })) });
    const plan = buildLearningPlan(r, [r], 2);
    const topics = plan.items.map((i) => i.topic);
    expect(topics).toEqual(expect.arrayContaining(['rekenen:klok', 'rekenen:tafels', 'nederlands:spelling']));
    expect(plan.items.find((i) => i.topic === 'rekenen:tafels')!.tables).toEqual([2, 5, 10]);
    expect(plan.items.find((i) => i.topic === 'rekenen:klok')!.priority).toBe(1);
    expect(plan.keepGoing.join(' ')).toMatch(/optellen/);
  });
});
