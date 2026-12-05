// Flexibele weekplanning: verdeelt de 4 lessen van de week over schooldagen,
// met (optioneel) Arabisch, herhaling en een spel. Geen verplichting: het kind
// mag altijd een andere les kiezen, en een gemiste dag schuift gewoon door.
import type { Lesson, Week } from './types';

export type PlanItem =
  | { kind: 'les'; lesson: Lesson }
  | { kind: 'arabisch' }
  | { kind: 'herhaling' }
  | { kind: 'spel' }
  | { kind: 'vrij' };

export interface PlanDay { day: number; label: string; items: PlanItem[] }

export const DAY_LABELS = ['Maandag', 'Dinsdag', 'Woensdag', 'Donderdag', 'Vrijdag', 'Zaterdag', 'Zondag'];

export interface PlanOptions {
  /** Schooldagen waarop geleerd wordt (0 = maandag). Standaard ma, di, do, vr. */
  lessonDays?: number[];
  /** Dagen voor Arabisch (0 = maandag). Standaard woensdag en zaterdag. */
  arabicDays?: number[];
  arabicEnabled: boolean;
}

export function weekPlan(week: Week, opts: PlanOptions): PlanDay[] {
  const lessonDays = (opts.lessonDays?.length ? opts.lessonDays : [0, 1, 3, 4]).slice().sort((a, b) => a - b);
  const arabicDays = opts.arabicEnabled ? (opts.arabicDays ?? [2, 5]) : [];
  const days: PlanDay[] = DAY_LABELS.map((label, day) => ({ day, label, items: [] }));
  week.lessons.forEach((lesson, i) => {
    const d = lessonDays[i % lessonDays.length];
    days[d].items.push({ kind: 'les', lesson });
  });
  for (const d of arabicDays) days[d].items.push({ kind: 'arabisch' });
  // Woensdag: herhaling en een spel als er geen les staat.
  if (!days[2].items.some((x) => x.kind === 'les')) days[2].items.push({ kind: 'herhaling' }, { kind: 'spel' });
  for (const d of days) if (d.items.length === 0) d.items.push({ kind: 'vrij' });
  return days;
}

/** 0 = maandag … 6 = zondag, in lokale tijd. */
export function weekdayIndex(date = new Date()): number {
  return (date.getDay() + 6) % 7;
}

/** Eerstvolgende openstaande les: eerst die van vandaag, dan eerdere, dan latere. */
export function nextLesson(plan: PlanDay[], done: Set<string>, today: number): Lesson | undefined {
  const order = [today, ...plan.map((d) => d.day).filter((d) => d < today), ...plan.map((d) => d.day).filter((d) => d > today)];
  for (const d of order) {
    for (const it of plan[d].items) if (it.kind === 'les' && !done.has(it.lesson.id)) return it.lesson;
  }
  return undefined;
}
