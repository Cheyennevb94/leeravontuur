// Cijfers voor het ouderdashboard (4.0). Enkel tellingen, geen gesprekken.
import { listHw, aiUsageThisMonth } from './hwRepo';
import { dueSpelling, isMastered } from '../spelling/spelling';
import { localDay } from '../domain/dates';
import type { CoachSession, DictationResult, Homework, PlannedTest, ReadingSession, SpellingItem } from './types';

export interface HwSummary {
  homework: number;
  subjects: Record<string, number>;
  dictations: number;
  dictationScore: number | null; // % juist, enkel nagekeken woorden
  pendingParentChecks: number;
  difficultWords: { word: string; lapses: number; categories: string[] }[];
  categories: Record<string, number>;
  masteredWords: number;
  dueWords: number;
  hints: number;
  solo: number;
  withHelp: number;
  minutes: { coach: number; dictee: number; lezen: number };
  reading: { sessions: number; sentencesReadAloud: number; flaggedWords: string[] };
  upcomingTests: { title: string; date: string; subject: string }[];
  recommendations: string[];
  ai: { calls: number; costEur: number };
  updatedAt: string;
}

export function summarize(input: { homework: Homework[]; dictations: DictationResult[]; spelling: SpellingItem[]; reading: ReadingSession[]; tests: PlannedTest[]; coach: CoachSession[]; ai: { calls: number; costEur: number } }, today = localDay()): HwSummary {
  const { homework, dictations, spelling, reading, tests, coach } = input;
  const subjects: Record<string, number> = {};
  for (const h of homework) subjects[h.subject] = (subjects[h.subject] ?? 0) + 1;
  for (const c of coach) if (!c.homeworkId) subjects[c.subject] = (subjects[c.subject] ?? 0) + 1;
  const checked = dictations.flatMap((d) => d.words).filter((w) => w.verdict === 'juist' || w.verdict === 'fout');
  const categories: Record<string, number> = {};
  for (const d of dictations) for (const w of d.words) if (w.verdict === 'fout') for (const c of w.categories) categories[c] = (categories[c] ?? 0) + 1;
  const difficult = spelling.filter((s) => !isMastered(s)).sort((a, b) => b.lapses - a.lapses).slice(0, 12).map((s) => ({ word: s.word, lapses: s.lapses, categories: s.categories }));
  const due = dueSpelling(spelling, today, 999).length;
  const recs: string[] = [];
  const topCat = Object.entries(categories).sort((a, b) => b[1] - a[1])[0];
  if (topCat) recs.push(`Oefen de spellingregel "${topCat[0]}": daar zaten de meeste fouten.`);
  if (due) recs.push(`${due} ${due === 1 ? 'woord staat' : 'woorden staan'} klaar om te herhalen in de spellingtrainer.`);
  const soon = tests.filter((t) => t.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  if (soon[0]) recs.push(`Toets "${soon[0].title}" op ${new Date(soon[0].date).toLocaleDateString("nl-BE", { weekday: "long", day: "numeric", month: "long" })}: plan een korte oefensessie (10 minuten per dag).`);
  const pending = dictations.filter((d) => d.needsParentCheck).length;
  if (pending) recs.push(`${pending} ${pending === 1 ? 'dictee wacht' : 'dictees wachten'} op jouw controle van twijfelgevallen.`);
  const flagged = [...new Set(reading.flatMap((r) => r.flaggedWords))].slice(0, 15);
  if (flagged.length) recs.push('Lees de gemarkeerde woorden uit de leescoach nog eens samen hardop.');
  return {
    homework: homework.length,
    subjects,
    dictations: dictations.length,
    dictationScore: checked.length ? Math.round((checked.filter((w) => w.verdict === 'juist').length / checked.length) * 100) : null,
    pendingParentChecks: pending,
    difficultWords: difficult,
    categories,
    masteredWords: spelling.filter(isMastered).length,
    dueWords: due,
    hints: coach.reduce((s, c) => s + c.hints, 0) + dictations.reduce((s, d) => s + d.words.reduce((t, w) => t + w.hints, 0), 0),
    solo: coach.reduce((s, c) => s + c.solvedSolo, 0),
    withHelp: coach.reduce((s, c) => s + c.solvedWithHelp, 0),
    minutes: {
      coach: Math.round(coach.reduce((s, c) => s + c.seconds, 0) / 60),
      dictee: Math.round(dictations.reduce((s, d) => s + d.seconds, 0) / 60),
      lezen: Math.round(reading.reduce((s, r) => s + r.seconds, 0) / 60)
    },
    reading: { sessions: reading.length, sentencesReadAloud: reading.reduce((s, r) => s + r.readAloud, 0), flaggedWords: flagged },
    upcomingTests: soon.slice(0, 5).map((t) => ({ title: t.title, date: t.date, subject: t.subject })),
    recommendations: recs.slice(0, 5),
    ai: input.ai,
    updatedAt: new Date().toISOString()
  };
}

export async function childSummary(childId: string): Promise<HwSummary> {
  const [homework, dictations, spelling, reading, tests, coach, ai] = await Promise.all([
    listHw('homework', childId), listHw('dictations', childId), listHw('spelling', childId), listHw('reading', childId), listHw('tests', childId), listHw('coach', childId), aiUsageThisMonth()
  ]);
  return summarize({ homework, dictations, spelling, reading, tests, coach, ai: { calls: ai.calls, costEur: ai.costEur } });
}
