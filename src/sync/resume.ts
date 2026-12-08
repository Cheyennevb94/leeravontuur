// Audit 8/12: "verder op een ander toestel vanaf de laatst gesynchroniseerde
// oefening". Geen nieuw profielveld: we leiden het af uit de lesresultaten en
// pogingen die (lokaal of via synchronisatie) op dit toestel staan.
//
//  * Laatste activiteit is een les die nog bezig was (pogingen zonder
//    resultaat in dezelfde sessie) → verder met die les.
//  * Laatste activiteit is een afgewerkte les → de volgende les
//    (na les 4 volgt les 1 van de volgende week).
// Enkel schoollessen (g1..g6-wNN-lN); Arabisch en herhaling tellen niet mee.
import { useEffect, useState } from 'react';
import type { Attempt, Grade, LessonResult } from '../domain/types';
import * as repo from '../db/repo';

/** Zelfde waarden als WEEKS en LESSONS_PER_WEEK in content/program.ts (hier los om de module licht te houden). */
export const RESUME_WEEKS = 52;
export const RESUME_LESSONS = 4;

export interface ResumePoint {
  grade: Grade;
  week: number; // 1..52
  lesson: number; // 1..4
  lessonId: string;
  /** bezig = die les was nog niet af; volgende = de vorige les is af. */
  kind: 'bezig' | 'volgende';
  /** Aantal beantwoorde vragen in de onafgewerkte sessie (enkel bij 'bezig'). */
  answered: number;
  /** Tijdstip van de laatste activiteit. */
  at: string;
}

const SCHOOL = /^g([1-6])-w(\d{2})-l([1-4])$/;
export function parseSchoolLesson(id: string): { grade: Grade; week: number; lesson: number } | null {
  const m = SCHOOL.exec(id);
  if (!m) return null;
  const week = Number(m[2]);
  if (week < 1 || week > RESUME_WEEKS) return null;
  return { grade: Number(m[1]) as Grade, week, lesson: Number(m[3]) };
}
export const schoolLessonId = (grade: Grade, week: number, lesson: number) => `g${grade}-w${String(week).padStart(2, '0')}-l${lesson}`;

/** Volgende les; null na de laatste les van het jaar. */
export function nextLesson(week: number, lesson: number): { week: number; lesson: number } | null {
  if (lesson < RESUME_LESSONS) return { week, lesson: lesson + 1 };
  if (week < RESUME_WEEKS) return { week: week + 1, lesson: 1 };
  return null;
}

const sessionOfAttempt = (a: Attempt) => a.id.split(':').pop() ?? '';

/**
 * Pure functie: waar kan het kind verder? `grade` (optioneel) beperkt tot het
 * huidige leerjaar van het kind. Geeft null als er nog niets geoefend werd of
 * als het jaar volledig af is.
 */
export function lastLesson(results: LessonResult[], attempts: Attempt[], grade?: Grade): ResumePoint | null {
  const ok = (lessonId: string) => { const p = parseSchoolLesson(lessonId); return p && (grade === undefined || p.grade === grade) ? p : null; };
  const finished = new Set(results.filter((r) => ok(r.lessonId)).map((r) => `${r.lessonId}|${r.sessionId}`));
  let lastResult: LessonResult | undefined;
  for (const r of results) if (ok(r.lessonId) && (!lastResult || r.at > lastResult.at)) lastResult = r;
  let lastAttempt: Attempt | undefined;
  for (const a of attempts) if (ok(a.lessonId) && (!lastAttempt || a.at > lastAttempt.at)) lastAttempt = a;

  // Les die nog bezig was: laatste poging is recenter dan het laatste resultaat en de sessie is niet af.
  if (lastAttempt && (!lastResult || lastAttempt.at > lastResult.at)) {
    const session = sessionOfAttempt(lastAttempt);
    if (!finished.has(`${lastAttempt.lessonId}|${session}`)) {
      const p = ok(lastAttempt.lessonId)!;
      const answered = new Set(attempts.filter((a) => a.lessonId === lastAttempt!.lessonId && sessionOfAttempt(a) === session).map((a) => a.questionId)).size;
      return { ...p, lessonId: lastAttempt.lessonId, kind: 'bezig', answered, at: lastAttempt.at };
    }
  }
  if (!lastResult) return null;
  const p = ok(lastResult.lessonId)!;
  const n = nextLesson(p.week, p.lesson);
  if (!n) return null;
  return { grade: p.grade, ...n, lessonId: schoolLessonId(p.grade, n.week, n.lesson), kind: 'volgende', answered: 0, at: lastResult.at };
}

/** Leest de gegevens van dit toestel (inclusief wat via synchronisatie binnenkwam). */
export async function lastLessonFor(childId: string, grade?: Grade): Promise<ResumePoint | null> {
  const [results, attempts] = await Promise.all([repo.byChild('results', childId), repo.byChild('attempts', childId)]);
  return lastLesson(results, attempts, grade);
}

/**
 * React-hook voor het kinddashboard. Werkt zichzelf bij na elke geslaagde
 * synchronisatie (event `lv-sync-state`) en wanneer profielen binnenkomen.
 */
export function useLastLesson(childId: string | undefined, grade?: Grade): ResumePoint | null {
  const [point, setPoint] = useState<ResumePoint | null>(null);
  useEffect(() => {
    if (!childId) { setPoint(null); return; }
    let alive = true;
    const load = () => { lastLessonFor(childId, grade).then((p) => { if (alive) setPoint(p); }).catch(() => undefined); };
    load();
    const onSync = (e: Event) => { if ((e as CustomEvent<{ kind?: string }>).detail?.kind === 'ok') load(); };
    window.addEventListener('lv-sync-state', onSync);
    window.addEventListener('lv-profiles-changed', load);
    return () => { alive = false; window.removeEventListener('lv-sync-state', onSync); window.removeEventListener('lv-profiles-changed', load); };
  }, [childId, grade]);
  return point;
}
