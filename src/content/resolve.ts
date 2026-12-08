// Centrale resolver voor alle lesidentificaties.
//   Schoollessen:  g2-w03-l1     vragen: g2-w03-l1-q4   (leerjaar 1–6)
//   Arabisch:      ar-l03-2      vragen: ar-l03-2-q4
//   Herhaling:     review-YYYY-MM-DD (samengesteld, niet opvraagbaar)
import type { Lesson, Question } from '../domain/types';
import { findLesson } from './program';
import { arabicLesson, ARABIC_LESSONS_PER_LEVEL } from './arabic';
import { ARABIC_LEVELS } from './arabicData';

export type LessonKind = 'school' | 'arabisch' | 'herhaling' | 'onbekend';

export function lessonKind(id: string): LessonKind {
  if (/^g[1-6]-w\d{2}-l[1-4]$/.test(id)) return 'school';
  if (/^ar-l\d{2}-\d+$/.test(id)) return 'arabisch';
  if (id.startsWith('review-')) return 'herhaling';
  return 'onbekend';
}

export function resolveLesson(id: string): Lesson | undefined {
  switch (lessonKind(id)) {
    case 'school':
      return findLesson(id);
    case 'arabisch': {
      const m = /^ar-l(\d{2})-(\d+)$/.exec(id)!;
      const level = Number(m[1]);
      const n = Number(m[2]);
      if (level >= ARABIC_LEVELS.length || n < 1 || n > ARABIC_LESSONS_PER_LEVEL) return undefined;
      return arabicLesson(level, n);
    }
    default:
      return undefined;
  }
}

/** Lesid waartoe een vraag hoort: g2-w03-l1-q4 → g2-w03-l1, ar-l03-2-q4 → ar-l03-2. */
export function lessonIdOfQuestion(questionId: string): string {
  return questionId.replace(/-q\d+$/, '');
}

export function resolveQuestion(questionId: string): Question | undefined {
  return resolveLesson(lessonIdOfQuestion(questionId))?.questions.find((q) => q.id === questionId);
}
