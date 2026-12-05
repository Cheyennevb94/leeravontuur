// Rapportfuncties voor het ouderdashboard. Alles komt uit echte pogingen en
// resultaten; geen voorbeeldcijfers. Elke functie is puur en getest.
import type { Attempt, Grade, Lesson, LessonResult, Subject, Week } from './types';
import { attemptCategory, type AttemptCategory } from './adaptive';
import { localDay } from './dates';

export const SUBJECTS: Subject[] = ['rekenen', 'nederlands', 'wo', 'arabisch'];
export const SUBJECT_NAME: Record<Subject, string> = { rekenen: 'Rekenen', nederlands: 'Nederlands', wo: 'Wereldoriëntatie', arabisch: 'Arabisch' };
export const CATEGORY_NAME: Record<AttemptCategory, string> = { eerste: 'In één keer juist', poging: 'Juist na nog eens proberen', hulp: 'Juist met hulp', fout: 'Nog niet juist' };
export const CATEGORIES: AttemptCategory[] = ['eerste', 'poging', 'hulp', 'fout'];

export type Breakdown = Record<AttemptCategory, number> & { total: number };

export function breakdown(attempts: Attempt[]): Breakdown {
  const b: Breakdown = { eerste: 0, poging: 0, hulp: 0, fout: 0, total: 0 };
  for (const a of attempts) { b[attemptCategory(a)]++; b.total++; }
  return b;
}

export function bySubject(attempts: Attempt[]): Record<Subject, Breakdown> {
  return Object.fromEntries(SUBJECTS.map((s) => [s, breakdown(attempts.filter((a) => a.subject === s))])) as Record<Subject, Breakdown>;
}

/** Lessen en oefenminuten per dag, voor de laatste `days` dagen (oudste eerst). */
export function dailyActivity(results: LessonResult[], days: number, today = new Date()): { day: string; lessons: number; minutes: number }[] {
  const out: { day: string; lessons: number; minutes: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    const key = localDay(d);
    const rs = results.filter((r) => localDay(new Date(r.at)) === key);
    out.push({ day: key, lessons: rs.length, minutes: Math.round(rs.reduce((s, r) => s + r.seconds, 0) / 60) });
  }
  return out;
}

/**
 * Begin- en eindniveau per vak: aandeel vragen in één keer juist bij de
 * eerste keer dat de begin- (week 1) en eindevaluatie (week 52) gemaakt werd.
 * null = nog niet gemaakt. Geen schatting.
 */
export function beginEnd(attempts: Attempt[], grade: Grade): Record<Exclude<Subject, 'arabisch'>, { begin: number | null; eind: number | null }> {
  const pct = (prefix: string, subject: Subject) => {
    const as = attempts.filter((a) => a.lessonId.startsWith(prefix) && a.subject === subject);
    if (!as.length) return null;
    // enkel de eerste sessie per vraag telt
    const firstPerQ = new Map<string, Attempt>();
    for (const a of as.slice().sort((x, y) => x.at.localeCompare(y.at))) if (!firstPerQ.has(a.questionId)) firstPerQ.set(a.questionId, a);
    const list = [...firstPerQ.values()];
    return Math.round((list.filter((a) => attemptCategory(a) === 'eerste').length / list.length) * 100);
  };
  const out = {} as Record<Exclude<Subject, 'arabisch'>, { begin: number | null; eind: number | null }>;
  for (const s of ['rekenen', 'nederlands', 'wo'] as const) out[s] = { begin: pct(`g${grade}-w01-`, s), eind: pct(`g${grade}-w52-`, s) };
  return out;
}

export interface MonthRow { month: string; lessons: number; minutes: number; attempts: number; firstPct: number | null; helpPct: number | null }

/** Maandrapport per kalendermaand (JJJJ-MM), nieuwste eerst. */
export function monthlyReport(attempts: Attempt[], results: LessonResult[]): MonthRow[] {
  const months = new Set([...attempts.map((a) => localDay(new Date(a.at)).slice(0, 7)), ...results.map((r) => localDay(new Date(r.at)).slice(0, 7))]);
  return [...months].sort().reverse().map((m) => {
    const as = attempts.filter((a) => localDay(new Date(a.at)).startsWith(m));
    const rs = results.filter((r) => localDay(new Date(r.at)).startsWith(m));
    const b = breakdown(as);
    return {
      month: m,
      lessons: rs.length,
      minutes: Math.round(rs.reduce((s, r) => s + r.seconds, 0) / 60),
      attempts: b.total,
      firstPct: b.total ? Math.round((b.eerste / b.total) * 100) : null,
      helpPct: b.total ? Math.round((b.hulp / b.total) * 100) : null
    };
  });
}

/** Jaaroverzicht: per programmaweek hoeveel lessen klaar zijn. */
export function yearOverview(program: Week[], results: LessonResult[]): { week: number; month: number; done: number; total: number }[] {
  const done = new Set(results.map((r) => r.lessonId));
  return program.map((w) => ({ week: w.week, month: w.month, done: w.lessons.filter((l) => done.has(l.id)).length, total: w.lessons.length }));
}

/** Aanbevolen oefeningen: lessen rond moeilijke leerdoelen, eerst de lessen die al gezien zijn (herhaling), dan de eerstvolgende. */
export function recommendedLessons(program: Week[], hardGoals: string[], results: LessonResult[], currentWeek: number, max = 4): Lesson[] {
  const done = new Set(results.map((r) => r.lessonId));
  const out: Lesson[] = [];
  for (const g of hardGoals) {
    const lessons = program.flatMap((w) => w.lessons).filter((l) => l.goals.includes(g) && l.week <= currentWeek + 2);
    const pick = lessons.filter((l) => done.has(l.id)).at(-1) ?? lessons.find((l) => !done.has(l.id));
    if (pick && !out.includes(pick)) out.push(pick);
    if (out.length >= max) break;
  }
  return out;
}
