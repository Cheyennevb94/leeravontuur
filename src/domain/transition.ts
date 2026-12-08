// 7.0 fase 4b: overgang naar het volgende schooljaar.
// De ouder bevestigt altijd zelf; er verandert nooit iets vanzelf.
// Niets wordt gewist: resultaten, XP, munten, badges, kleding, rapporten en
// Arabische voortgang blijven bewaard (Arabisch volgt het eigen niveau, niet het leerjaar).
import type { ChildProfile, Grade } from './types';
import { schoolYearStart } from './schoolCalendar';
import { gradeLabel } from './grades';

export interface ArchivedYear { year: number; grade: Grade; archivedAt: string; outcome: 'over' | 'blijft' | 'klaar' }

/** Laatste schooljaar (startjaar) waarvoor de ouder al iets beslist heeft. */
const decidedYear = (c: ChildProfile) => Math.max(-1, ...(c.schoolYears ?? []).map((y) => y.year));

/**
 * Het einde van schooljaar Y loopt van 15 juni tot 30 september (Y+1).
 * Geeft het startjaar Y terug als de ouder nog moet kiezen, anders null.
 */
export function transitionDue(c: ChildProfile, todayIso: string): number | null {
  const m = Number(todayIso.slice(5, 7));
  const d = Number(todayIso.slice(8, 10));
  const y = Number(todayIso.slice(0, 4));
  let ending: number;
  if (m === 6 && d >= 15) ending = y - 1; // juni: schooljaar (y-1)–y eindigt
  else if (m === 7 || m === 8) ending = y - 1;
  else if (m === 9) ending = y - 1; // september: nog niet gekozen? dan nu
  else return null;
  if (decidedYear(c) >= ending) return null;
  // Net aangemaakt in deze periode? Dan koos de ouder het leerjaar al bewust.
  if ((c.createdAt ?? '') >= `${y}-06-15`) return null;
  // Leerjaar al aangepast tijdens deze periode (bv. handmatig in het profiel)? Dan niet meer vragen.
  const last = c.gradeHistory[c.gradeHistory.length - 1];
  if (last && last.from >= `${y}-06-15` && c.gradeHistory.length > 1) return null;
  return ending;
}

export function transitionText(c: ChildProfile, year: number) {
  const next = c.grade < 6 ? gradeLabel(c.grade + 1) : null;
  return {
    title: `Schooljaar ${year}–${year + 1} is voorbij`,
    question: next ? `Gaat ${c.name} na de zomer naar het ${next}?` : `${c.name} heeft de lagere school afgewerkt. Proficiat!`,
    next
  };
}

/** Bouwt het bijgewerkte profiel. Wijzigt enkel leerjaar en archieflijst. */
export function applyTransition(c: ChildProfile, year: number, choice: 'over' | 'blijft', now = new Date()): ChildProfile {
  const outcome: ArchivedYear['outcome'] = c.grade >= 6 && choice === 'over' ? 'klaar' : choice;
  const archived: ArchivedYear = { year, grade: c.grade, archivedAt: now.toISOString(), outcome };
  const grade = (choice === 'over' && c.grade < 6 ? c.grade + 1 : c.grade) as Grade;
  return { ...c, grade, schoolYears: [...(c.schoolYears ?? []).filter((y) => y.year !== year), archived] };
}

/** Het huidige schooljaar volgens de kalender (handig voor de archieflijst). */
export const currentSchoolYear = (todayIso: string) => schoolYearStart(todayIso);
