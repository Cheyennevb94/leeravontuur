import { beforeEach, describe, expect, it } from 'vitest';
import {
  analyzeReport,
  bandOf,
  emptyLine,
  isKnownTopic,
  lineProblem,
  matchScore,
  parseReportText,
  previousReport,
  stripSensitive,
  toPercent,
  toRank,
  topicsFor,
  type ReportLine,
  type SchoolReport
} from './report';
import { PREP_TOPICS } from './testPrep';
import { deleteReport, deleteReportsForChild, listReports, saveReport } from './reportRepo';
import { getDB, resetDBForTests } from '../db/db';
import { deleteChild, deleteEverything } from '../db/repo';

let n = 0;
const id = () => `id${n++}`;

// Volledig fictief rapport.
const RAPPORT = `Basisschool De Regenboog
Kerstrapport 2026
Naam: Fictief Kind
Datum: 20/12/2026

Wiskunde ........ 31/40
Getallenkennis    17/20
Bewerkingen       18 op 20
Breuken           5/10
Meten en metend rekenen  14/20

Nederlands
Spelling          11/20
Technisch lezen   85%
Woordenschat: ZG

W.O.              G
Frans             +/-
Muzische vorming  zeer goed
LO                A
Godsdienst        16/20
Klasgemiddelde wiskunde 28/40

Woordje van de juf:
Je werkt heel goed mee in de klas. Je hebt nog wat moeite met de tafels van 6, 7 en 8.`;

function line(p: Partial<ReportLine>): ReportLine {
  return { id: id(), subject: 'wiskunde', part: '', scale: 'punten', raw: '', unsure: false, confirmed: true, ...p };
}
function report(p: Partial<SchoolReport>): SchoolReport {
  return { id: id(), childId: 'kind1', title: 'Rapport', period: '', date: '2026-12-20', lines: [], teacherComment: '', source: 'manueel', createdAt: '2026-12-20T10:00:00.000Z', updatedAt: '', ...p };
}

describe('scores herkennen', () => {
  it('herkent punten, procent en Vlaamse schalen', () => {
    expect(matchScore('Wiskunde 18/20')).toMatchObject({ scale: 'punten', score: 18, max: 20, unsure: false });
    expect(matchScore('Wiskunde 18 op 20')).toMatchObject({ scale: 'punten', score: 18, max: 20 });
    expect(matchScore('Lezen 7,5/10')).toMatchObject({ scale: 'punten', score: 7.5, max: 10 });
    expect(matchScore('Lezen 85%')).toMatchObject({ scale: 'procent', score: 85 });
    expect(matchScore('Frans: ZG')).toMatchObject({ scale: 'zg', mark: 'ZG' });
    expect(matchScore('Frans voldoende')).toMatchObject({ scale: 'zg', mark: 'V' });
    expect(matchScore('Turnen +/-')).toMatchObject({ scale: 'plusmin', mark: '+/-' });
    expect(matchScore('Turnen ++')).toMatchObject({ scale: 'plusmin', mark: '++' });
    expect(matchScore('Muziek B')).toMatchObject({ scale: 'letters', mark: 'B' });
  });
  it('ziet een datum niet als score', () => {
    expect(matchScore('Datum: 20/12/2026')).toBeNull();
  });
  it('markeert OCR-verwarringen en onlogische scores als onzeker', () => {
    expect(matchScore('Wiskunde l8/20')).toMatchObject({ score: 18, max: 20, unsure: true });
    expect(matchScore('Wiskunde 25/20')).toMatchObject({ unsure: true });
  });
  it('normaliseert naar procent waar dat kan, anders een rang', () => {
    expect(toPercent({ scale: 'punten', score: 18, max: 20 })).toBe(90);
    expect(toPercent({ scale: 'procent', score: 85 })).toBe(85);
    expect(toPercent({ scale: 'punten', score: 25, max: 20 })).toBeNull();
    expect(toPercent({ scale: 'zg' })).toBeNull();
    expect(toRank({ scale: 'zg', mark: 'G' })).toEqual({ rank: 3, of: 4 });
    expect(toRank({ scale: 'plusmin', mark: '+/-' })).toEqual({ rank: 3, of: 5 });
    expect(bandOf({ scale: 'punten', score: 9, max: 20 })).toBe('aandacht');
    expect(bandOf({ scale: 'letters', mark: 'A' })).toBe('sterk');
  });
});

describe('rapporttekst omzetten', () => {
  const p = parseReportText(RAPPORT, [], id);
  const find = (subject: string, part = '') => p.lines.find((l) => l.subject === subject && l.part === part);

  it('vindt periode, vakken en onderdelen', () => {
    expect(p.period).toMatch(/Kerstrapport/);
    expect(find('wiskunde')).toMatchObject({ score: 31, max: 40 });
    expect(find('wiskunde', 'Getallenkennis')).toMatchObject({ score: 17, max: 20 });
    expect(find('wiskunde', 'Bewerkingen')).toMatchObject({ score: 18, max: 20 });
    expect(find('wiskunde', 'Breuken')).toMatchObject({ score: 5, max: 10 });
    expect(find('spelling')).toMatchObject({ score: 11, max: 20 });
    expect(find('lezen', 'Technisch lezen')).toMatchObject({ scale: 'procent', score: 85 });
    expect(find('nederlands', 'Woordenschat')).toMatchObject({ scale: 'zg', mark: 'ZG' });
    expect(find('wo')).toMatchObject({ scale: 'zg', mark: 'G' });
    expect(find('frans')).toMatchObject({ scale: 'plusmin', mark: '+/-' });
    expect(find('muzisch')).toMatchObject({ scale: 'zg', mark: 'ZG' });
    expect(find('lo')).toMatchObject({ scale: 'letters', mark: 'A' });
    expect(find('levensbeschouwing')).toMatchObject({ score: 16, max: 20 });
  });
  it('neemt geen klasgemiddelde of datum over en verzint niets', () => {
    expect(p.lines.some((l) => /gemiddelde/i.test(l.raw))).toBe(false);
    expect(p.unparsed.some((u) => /Klasgemiddelde/.test(u))).toBe(true);
    expect(p.lines.some((l) => /Datum/.test(l.raw))).toBe(false);
    expect(p.lines.every((l) => !l.confirmed)).toBe(true);
  });
  it('houdt de opmerking van de leerkracht apart', () => {
    expect(p.teacherComment).toMatch(/tafels van 6, 7 en 8/);
    expect(p.lines.some((l) => /moeite/.test(l.raw))).toBe(false);
  });
  it('markeert woorden met lage OCR-zekerheid', () => {
    const q = parseReportText('Wiskunde 17/20\nSpelling 12/20', [{ text: '12/20', conf: 30 }], id);
    expect(q.lines[0].unsure).toBe(false);
    expect(q.lines[1].unsure).toBe(true);
  });
});

describe('analyse en oefenvoorstel', () => {
  const p = parseReportText(RAPPORT, [], id);
  const a = analyzeReport({ lines: p.lines, teacherComment: p.teacherComment });

  it('geeft sterke punten en aandachtspunten zonder totaalcijfer', () => {
    expect(a.strengths.map((s) => s.label)).toContain('Wiskunde – Bewerkingen');
    expect(a.attention.map((s) => s.label)).toEqual(expect.arrayContaining(['Wiskunde – Breuken', 'Spelling']));
    const all = JSON.stringify(a);
    expect(all).not.toMatch(/gemiddeld|totaal/i);
  });
  it('koppelt aan bestaande oefenonderwerpen, eerst de concrete', () => {
    for (const r of a.recommendations) expect(isKnownTopic(r.topic)).toBe(true);
    const topics = a.recommendations.map((r) => r.topic);
    expect(topics).toContain('rekenen:tafels');
    expect(topics).toContain('rekenen:breuken');
    expect(a.recommendations.find((r) => r.topic === 'rekenen:tafels')?.tables).toEqual([6, 7, 8]);
    expect(a.recommendations.find((r) => r.topic === 'rekenen:breuken')?.kind).toBe('gericht');
  });
  it('leidt geen specifieke zwakte af uit enkel een algemene vakscore', () => {
    const b = analyzeReport({ lines: [line({ subject: 'wiskunde', score: 9, max: 20 })], teacherComment: '' });
    expect(b.recommendations.length).toBeGreaterThan(0);
    expect(b.recommendations.every((r) => r.kind === 'verkennen')).toBe(true);
  });
  it('stelt nooit oefeningen voor bij godsdienst/zedenleer', () => {
    const b = analyzeReport({ lines: [line({ subject: 'levensbeschouwing', part: 'Verhalen', score: 4, max: 20 })], teacherComment: '' });
    expect(b.recommendations).toEqual([]);
  });
  it('gebruikt positieve taal zonder diagnoses', () => {
    const text = JSON.stringify(analyzeReport({ lines: [line({ score: 2, max: 20, part: 'Breuken' })], teacherComment: '' }));
    expect(text).not.toMatch(/dyscalculie|dyslexie|stoornis|adhd|probleem|slecht|zwak|faal|achterstand|andere kinderen|klas/i);
  });
  it('alle trefwoorden verwijzen naar bestaande onderwerpen', () => {
    const keys = new Set(PREP_TOPICS.map((t) => t.key));
    for (const t of topicsFor('breuken tafels deeltafels getallen hoofdrekenen cijferen klok kalender geld wegen meten meetkunde vraagstukken spelling begrijpend lezen woordenschat grammatica verkeer natuur')) expect(keys.has(t)).toBe(true);
    expect(topicsFor('Natuur')).not.toContain('rekenen:klok');
    expect(topicsFor('deeltafels')).toEqual(['rekenen:deeltafels']);
  });
});

describe('evolutie', () => {
  it('vergelijkt enkel vergelijkbare resultaten', () => {
    const prev = report({ date: '2026-10-25', lines: [line({ part: 'Breuken', score: 4, max: 10 }), line({ subject: 'frans', scale: 'zg', mark: 'G' }), line({ subject: 'spelling', score: 15, max: 20 })] });
    const cur = report({ lines: [line({ part: 'Breuken', score: 8, max: 10 }), line({ subject: 'frans', scale: 'punten', score: 14, max: 20 }), line({ subject: 'spelling', score: 12, max: 20 })] });
    const a = analyzeReport(cur, prev);
    expect(a.trends.find((t) => t.label === 'Wiskunde – Breuken')?.direction).toBe('beter');
    expect(a.trends.find((t) => t.label === 'Spelling')?.direction).toBe('lager');
    expect(a.trends.some((t) => t.label === 'Frans')).toBe(false);
    expect(a.notes.join(' ')).toMatch(/niet vergeleken/);
  });
  it('kiest het vorige rapport op datum', () => {
    const a = report({ date: '2026-10-25' }), b = report({ date: '2026-12-20' }), c = report({ date: '2027-03-30' });
    expect(previousReport([c, a, b], b)?.id).toBe(a.id);
    expect(previousReport([c, a, b], a)).toBeUndefined();
  });
});

describe('nakijken en privacy', () => {
  it('controleert regels zonder te raden', () => {
    expect(lineProblem(line({ score: 21, max: 20 }))).toMatch(/groter/);
    expect(lineProblem(line({ score: undefined, max: 20 }))).toMatch(/Vul/);
    expect(lineProblem(line({ scale: 'zg', mark: 'X' }))).toMatch(/Kies/);
    expect(lineProblem(emptyLine('wiskunde', id))).not.toBeNull();
  });
  it('stripSensitive haalt godsdienst en vrije tekst weg', () => {
    const r = report({ teacherComment: 'Fictieve opmerking', lines: [line({ subject: 'levensbeschouwing', score: 16, max: 20 }), line({ raw: 'Wiskunde 18/20', comment: 'knap', score: 18, max: 20 })] });
    const s = stripSensitive(r);
    expect(s.lines).toHaveLength(1);
    expect(s.teacherComment).toBe('');
    expect(s.lines[0].raw).toBe('');
    expect(JSON.stringify(s)).not.toMatch(/levensbeschouwing|Fictieve/);
  });
});

describe('opslag (meta-store, geen DB-upgrade)', () => {
  beforeEach(async () => { await resetDBForTests(); });

  it('bewaart per kind en raakt bestaande meta-records niet', async () => {
    const db = await getDB();
    await db.put('meta', { key: 'hw-settings', value: { aiConsent: false } });
    await saveReport(report({ childId: 'a', date: '2026-12-20' }));
    await saveReport(report({ childId: 'a', date: '2026-10-25' }));
    await saveReport(report({ childId: 'b' }));
    const ra = await listReports('a');
    expect(ra.map((r) => r.date)).toEqual(['2026-10-25', '2026-12-20']);
    expect(await listReports('b')).toHaveLength(1);
    await deleteReport('a', ra[0].id);
    expect(await listReports('a')).toHaveLength(1);
    await deleteReportsForChild('a');
    expect(await listReports('a')).toHaveLength(0);
    expect(await listReports('b')).toHaveLength(1);
    expect((await db.get('meta', 'hw-settings'))?.value).toEqual({ aiConsent: false });
  });
  it('wordt gewist met het kind en met "alles wissen"', async () => {
    await saveReport(report({ childId: 'a' }));
    await saveReport(report({ childId: 'b' }));
    await deleteChild('a');
    expect(await listReports('a')).toHaveLength(0);
    expect(await listReports('b')).toHaveLength(1);
    await deleteEverything();
    expect(await listReports('b')).toHaveLength(0);
  });
});
