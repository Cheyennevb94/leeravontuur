// Fase 7: persoonlijk leerplan na een schoolrapport (pure functies, geen opslag,
// geen netwerk, geen AI).
//
// Uitgangspunten (zie REPORT_ANALYSIS.md en de skill leeravontuur-pedagogiek):
// - Enkel uit resultaten die de ouder nagekeken en bevestigd heeft.
// - Nooit een score of conclusie verzinnen: ontbreekt iets, dan staat het er niet.
// - Enkel leerstof die in het jaarprogramma van het eigen leerjaar zit, en
//   oefeningen die de app al heeft (buildPrepLesson → bestaande generatoren).
// - Kort en haalbaar: 5 à 10 minuten per keer, hoogstens één onderwerp per dag,
//   weekend vrij. Positieve taal, geen diagnoses, geen vergelijking met anderen.
// - Godsdienst/zedenleer komt nooit in een leerplan (zie SENSITIVE_SUBJECTS).
import type { Grade, Lesson, Question } from '../domain/types';
import { gradeHasTopic } from '../content/program';
import { PREP_TOPICS, buildPrepLesson } from './testPrep';
import type { PlannedTest } from './types';
import {
  analyzeReport,
  bandOf,
  lineLabel,
  lineProblem,
  previousReport,
  scoreText,
  SENSITIVE_SUBJECTS,
  toPercent,
  toRank,
  type Recommendation,
  type ReportLine,
  type SchoolReport
} from './report';

export const SCHOOL_DAYS = ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag'] as const;

export interface PlanItem extends Recommendation {
  subject: 'rekenen' | 'nederlands' | 'wo';
  /** 1 = eerst (gericht én duidelijk werkpunt), 3 = korte verkenning. */
  priority: 1 | 2 | 3;
  sessionsPerWeek: number;
  minutesPerSession: number;
  /** Stond dit onderdeel ook op het vorige rapport bij "oefenen helpt"? */
  returning: boolean;
}

export interface LearningPlan {
  basedOn: { id: string; title: string; date: string };
  items: PlanItem[];
  /** Weekschema: hoogstens één onderwerp per schooldag. */
  week: { day: (typeof SCHOOL_DAYS)[number]; topic: string; label: string; minutes: number }[];
  minutesPerWeek: number;
  /** Wat goed gaat: om te behouden en te vieren (geen extra werk). */
  keepGoing: string[];
  notes: string[];
}

/** Enkel regels die de ouder bevestigde en die volledig zijn. */
export const checkedLines = (r: Pick<SchoolReport, 'lines'>): ReportLine[] => r.lines.filter((l) => l.confirmed && !lineProblem(l));

const lineKey = (l: Pick<ReportLine, 'subject' | 'part'>) => `${l.subject}|${l.part.trim().toLowerCase().replace(/\s+/g, ' ')}`;
const subjectOf = (topic: string) => PREP_TOPICS.find((t) => t.key === topic)?.subject;

/**
 * Stelt een persoonlijk leerplan voor op basis van één nagekeken rapport (en
 * eventueel de vorige rapporten). `chosen` = de onderwerpen die de ouder
 * aanvinkte; leeg/undefined = het voorstel van de app.
 */
export function buildLearningPlan(report: SchoolReport, all: SchoolReport[], grade: Grade, chosen?: string[]): LearningPlan {
  const checked = { ...report, lines: checkedLines(report) };
  const prevRaw = previousReport(all, report);
  const prev = prevRaw ? { ...prevRaw, lines: checkedLines(prevRaw) } : undefined;
  const a = analyzeReport(checked, prev);
  const notes = [...a.notes];
  const byLabel = new Map(checked.lines.map((l) => [lineLabel(l), l]));
  const prevAttention = new Set(prev ? prev.lines.filter((l) => { const b = bandOf(l); return b === 'groeit' || b === 'aandacht'; }).map(lineKey) : []);

  const items: PlanItem[] = [];
  for (const r of a.recommendations) {
    if (chosen && !chosen.includes(r.topic)) continue;
    const subject = subjectOf(r.topic);
    if (!subject) continue;
    if (!gradeHasTopic(grade, r.topic)) {
      notes.push(`${r.label}: dit staat niet in het programma van het ${grade}de leerjaar in de app. Vraag de leerkracht hoe je thuis kan helpen.`);
      continue;
    }
    // Welke rapportregel ligt aan de basis? (voor prioriteit en "komt terug")
    const src = [...byLabel.values()].sort((x, y) => lineLabel(y).length - lineLabel(x).length).find((l) => !SENSITIVE_SUBJECTS.has(l.subject) && r.reason.includes(lineLabel(l)));
    const band = src ? bandOf(src) : null;
    const returning = !!src && prevAttention.has(lineKey(src));
    const priority: PlanItem['priority'] = r.kind === 'verkennen' ? 3 : band === 'aandacht' || returning || r.reason.startsWith('De leerkracht') ? 1 : 2;
    items.push({
      ...r,
      subject,
      priority,
      sessionsPerWeek: priority === 1 ? 3 : priority === 2 ? 2 : 1,
      minutesPerSession: grade <= 2 ? 5 : 10,
      returning
    });
  }
  items.sort((x, y) => x.priority - y.priority);

  // Weekschema: ronde per ronde, de belangrijkste eerst, één onderwerp per dag.
  const week: LearningPlan['week'] = [];
  const left = new Map(items.map((i) => [i.topic, i.sessionsPerWeek]));
  let d = 0;
  while (d < SCHOOL_DAYS.length && [...left.values()].some((n) => n > 0)) {
    for (const it of items) {
      if (d >= SCHOOL_DAYS.length) break;
      if ((left.get(it.topic) ?? 0) <= 0) continue;
      left.set(it.topic, (left.get(it.topic) ?? 0) - 1);
      week.push({ day: SCHOOL_DAYS[d++], topic: it.topic, label: it.label, minutes: it.minutesPerSession });
    }
  }
  if ([...left.values()].some((n) => n > 0)) notes.push('Niet alles past in één week. Begin met de bovenste onderwerpen; de rest komt later.');

  const keepGoing = a.strengths.filter((s) => { const l = byLabel.get(s.label); return l && !SENSITIVE_SUBJECTS.has(l.subject); }).map((s) => `${s.label} (${s.score})`);
  if (report.lines.length > checked.lines.length) notes.push(`${report.lines.length - checked.lines.length} regel(s) zijn nog niet nagekeken en tellen niet mee.`);
  return {
    basedOn: { id: report.id, title: report.title, date: report.date },
    items,
    week,
    minutesPerWeek: week.reduce((s, w) => s + w.minutes, 0),
    keepGoing,
    notes
  };
}

/** Een oefenles uit de bestaande generatoren, voor het leerjaar van het kind. */
export function practiceLesson(item: Pick<PlanItem, 'topic' | 'label' | 'tables' | 'subject'>, grade: Grade, childId: string, seed: string, mode: 'oefen' | 'proef' = 'oefen'): Lesson | null {
  const t: PlannedTest = {
    id: `leerplan-${item.topic.replace(':', '-')}`,
    childId,
    title: item.label + (item.tables?.length ? ` (tafels van ${item.tables.join(', ')})` : ''),
    subject: item.subject,
    date: seed,
    topic: item.topic,
    tables: item.topic.endsWith('tafels') ? item.tables : undefined,
    updatedAt: seed
  };
  const l = buildPrepLesson(t, grade, mode, seed);
  return l ? { ...l, title: `Mijn oefenplan: ${t.title}`, intro: 'Een korte oefening uit je persoonlijk oefenplan. Rustig aan: fouten maken mag.' } : null;
}

/** Een vraag die op papier kan (geen luister-, klok- of getallenlijnvraag, geen lange leestekst). */
export function printable(q: Question): boolean {
  if (q.speak || q.kind === 'listen' || q.kind === 'clock' || q.kind === 'numberline') return false;
  if (q.visual?.startsWith('text:')) return false;
  return true;
}

export interface SheetExercise { prompt: string; options?: string[]; tokens?: string[]; visual?: string; answer: string }
export interface SheetSection { topic: string; label: string; exercises: SheetExercise[] }

/** Persoonlijk oefenblad: per onderwerp een paar oefeningen uit de bestaande lesinhoud, met de oplossingen apart. */
export function practiceSheet(items: Pick<PlanItem, 'topic' | 'label' | 'tables' | 'subject'>[], grade: Grade, childId: string, seed: string, perTopic = 6): SheetSection[] {
  const out: SheetSection[] = [];
  for (const it of items) {
    const exercises: SheetExercise[] = [];
    for (const mode of ['oefen', 'proef'] as const) {
      const l = practiceLesson(it, grade, childId, seed, mode);
      for (const q of l?.questions ?? []) {
        if (exercises.length >= perTopic || !printable(q)) continue;
        if (exercises.some((e) => e.prompt === q.prompt)) continue;
        const visual = q.visual && !q.visual.startsWith('text:') && q.visual.length <= 80 ? q.visual : undefined;
        if (q.kind === 'choice') exercises.push({ prompt: q.prompt, options: q.options, visual, answer: q.answer });
        else if (q.kind === 'input') exercises.push({ prompt: q.prompt, visual, answer: q.answer });
        else if (q.kind === 'order') exercises.push({ prompt: q.prompt, tokens: q.tokens, visual, answer: q.answer.join(' ') });
      }
    }
    if (exercises.length) out.push({ topic: it.topic, label: it.label, exercises });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Voortgang over meerdere rapporten
// ---------------------------------------------------------------------------

export interface ProgressPoint { reportId: string; title: string; date: string; score: string; /** 0..1 op de eigen schaal */ frac: number }
export interface ProgressSeries { key: string; label: string; scale: ReportLine['scale']; points: ProgressPoint[] }

/**
 * Per onderdeel (vak + onderdeel) de bevestigde scores over de rapporten heen,
 * oudste eerst. Enkel punten op dezelfde schaal komen in één reeks (een
 * puntenscore en ZG/G/V/O worden nooit met elkaar verbonden). Punten en
 * procenten tellen als dezelfde schaal (beide een deel van het maximum).
 * Godsdienst/zedenleer wordt niet getoond.
 */
export function progressSeries(reports: SchoolReport[], minPoints = 2): ProgressSeries[] {
  const sorted = [...reports].sort((a, b) => (a.date + a.createdAt).localeCompare(b.date + b.createdAt));
  const map = new Map<string, ProgressSeries>();
  for (const r of sorted) {
    for (const l of checkedLines(r)) {
      if (SENSITIVE_SUBJECTS.has(l.subject) || l.scale === 'geen') continue;
      const pct = toPercent(l);
      const rank = toRank(l);
      const frac = pct !== null ? pct / 100 : rank ? rank.rank / rank.of : null;
      if (frac === null) continue;
      const scale = l.scale === 'procent' ? 'punten' : l.scale;
      const key = `${lineKey(l)}|${scale}`;
      const s = map.get(key) ?? { key, label: lineLabel(l), scale, points: [] };
      s.points.push({ reportId: r.id, title: r.title, date: r.date, score: scoreText(l), frac: Math.round(frac * 1000) / 1000 });
      map.set(key, s);
    }
  }
  return [...map.values()].filter((s) => s.points.length >= minPoints);
}
