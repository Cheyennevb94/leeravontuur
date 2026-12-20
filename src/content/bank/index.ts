// Oefenbank – publieke API.
//
//   TOPICS                               alle onderwerpen
//   bankItem(topicId, level, seed)       één deterministische oefening
//   pickFresh(topicId, recentKeys, …)    oefening die niet in de laatste 200 zat
//   bankLesson(grade, topicId, level, seed)  les van 6 vragen voor de LessonPlayer
//   topicsForGradeAndPeriod(grade, date) wat past bij leerjaar en schoolperiode
//
// Alles is deterministisch: dezelfde invoer geeft altijd dezelfde vraag.
// program.ts wordt NIET gebruikt of gewijzigd (de hash van leerjaar 2/3 blijft gelijk).
import { hashString, rng } from '../../domain/rng';
import type { Grade, Lesson, Question, Subject } from '../../domain/types';
import { brusselsDay } from '../../domain/schoolCalendar';
import { TOPICS } from './registry';
import type { BankItem, Level, SchoolPeriod, Template, Topic } from './types';
import { difficultyOf } from './util';

export { TOPICS };
export type { BankItem, BankSubject, Level, SchoolPeriod, Topic, Template, Check } from './types';

const BY_ID = new Map(TOPICS.map((t) => [t.id, t]));

export function getTopic(id: string): Topic {
  const t = BY_ID.get(id);
  if (!t) throw new Error(`Onbekend topic: ${id}`);
  return t;
}

export function templatesFor(topic: Topic, level: Level): Template[] {
  return topic.templates.filter((t) => (t.minLevel ?? 1) <= level && level <= (t.maxLevel ?? 5));
}

/** Vak van de vraag in het bestaande schema. Frans bestaat daar (nog) niet: telt als taal. */
export function questionSubject(s: Topic['subject']): Subject {
  return s === 'frans' ? 'nederlands' : s;
}

function keyOf(topicId: string, templateId: string, q: Question): string {
  const ans = 'answer' in q ? JSON.stringify(q.answer) : `${q.hours}:${q.minutes}`;
  const sig = `${q.prompt}§${ans}§${q.visual ?? ''}§${q.speak ?? ''}`;
  return `${topicId}:${templateId}:${hashString(sig).toString(36)}`;
}

export const clampLevel = (l: number): Level => Math.min(5, Math.max(1, Math.round(l))) as Level;

/** Eén oefening. Het sjabloon volgt uit de seed (seed mod aantal), de getallen uit een afgeleide generator. */
export function bankItem(topicId: string, level: number, seed: number): BankItem {
  const topic = getTopic(topicId);
  const L = clampLevel(level);
  const avail = templatesFor(topic, L);
  const s = seed >>> 0;
  const tpl = avail[s % avail.length];
  const r = rng(hashString(`${topicId}|${L}|${s}`));
  const d = tpl.make(r, L);
  const partial = { ...d.q, subject: questionSubject(topic.subject), goal: topic.goal, difficulty: difficultyOf(L), ...(topic.needsReview ? { needsReview: true } : {}) };
  const key = keyOf(topic.id, tpl.id, { ...partial, id: '' } as Question);
  const question = { ...partial, id: `bank-${topic.id}-${key.split(':')[2]}` } as Question;
  return { key, topicId: topic.id, templateId: tpl.id, level: L, seed: s, subject: topic.subject, question, check: d.check };
}

export const RECENT_WINDOW = 200;

/**
 * Kies een oefening die niet in de laatste `window` sleutels van dit topic zat.
 * Probeert een reeks afgeleide seeds; lukt het niet (kleine databank), dan de
 * oefening die het langst geleden kwam (of nooit).
 */
export function pickFresh(topicId: string, recentKeys: readonly string[], opts: { level?: number; seed?: number; window?: number; tries?: number } = {}): BankItem {
  const level = opts.level ?? 3;
  const base = opts.seed ?? 0;
  const window = opts.window ?? RECENT_WINDOW;
  const recent = recentKeys.filter((k) => k.startsWith(`${topicId}:`)).slice(-window);
  const lastSeen = new Map<string, number>();
  recent.forEach((k, i) => lastSeen.set(k, i));
  const tries = opts.tries ?? 600;
  let best: BankItem | null = null;
  let bestAge = Infinity;
  for (let i = 0; i < tries; i++) {
    const item = bankItem(topicId, level, hashString(`${topicId}#${base}#${i}`));
    const seen = lastSeen.get(item.key);
    if (seen === undefined) return item;
    if (seen < bestAge) {
      bestAge = seen;
      best = item;
    }
  }
  return best!;
}

/** Schoolperiode van een datum (Europe/Brussels). Juli en augustus → 3 (vakantieherhaling). */
export function schoolPeriodOf(date: Date | string = new Date()): SchoolPeriod {
  const iso = typeof date === 'string' ? date : brusselsDay(date);
  const m = Number(iso.slice(5, 7));
  if (m >= 9) return 1;
  if (m <= 3) return 2;
  return 3;
}

export function topicsForGradeAndPeriod(grade: Grade, date: Date | string = new Date()): Topic[] {
  const p = schoolPeriodOf(date);
  return TOPICS.filter((t) => t.grades[0] <= grade && grade <= t.grades[1] && t.periods[0] <= p && p <= t.periods[1]);
}

/** Aangeraden niveaus per leerjaar: de bank is geschreven voor het 3de leerjaar. */
export function levelRangeFor(grade: Grade): [Level, Level] {
  if (grade <= 2) return [1, 2];
  if (grade === 3) return [1, 5];
  return [3, 5];
}

/**
 * Les van 6 vragen. De eerste twee zijn een niveau makkelijker (pedagogiek).
 * Optioneel `recentKeys`: vermijdt oefeningen die het kind recent kreeg.
 */
export function bankLesson(grade: Grade, topicId: string, level: number, seed: number, recentKeys: readonly string[] = []): Lesson & { items: BankItem[] } {
  const topic = getTopic(topicId);
  const [lo, hi] = levelRangeFor(grade);
  const L = clampLevel(Math.min(hi, Math.max(lo, level)));
  const items: BankItem[] = [];
  const used = [...recentKeys];
  for (let i = 0; i < 6; i++) {
    const lv = i < 2 ? clampLevel(Math.max(lo, L - 1)) : L;
    const it = pickFresh(topicId, used, { level: lv, seed: hashString(`${grade}|${seed}|${i}`) });
    items.push(it);
    used.push(it.key);
  }
  return {
    id: `bank-${topicId}-g${grade}-L${L}-${(seed >>> 0).toString(36)}`,
    grade,
    week: 0,
    index: 0,
    subject: questionSubject(topic.subject),
    title: topic.title,
    goals: [topic.goal],
    minutes: 7,
    intro: topic.intro,
    questions: items.map((x) => x.question),
    items
  };
}
