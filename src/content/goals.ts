import { gradeOrdinal } from '../domain/grades';
import { MATH_TOPIC_NAMES } from './math';
import { DUTCH_TOPIC_NAMES } from './dutch';
import { WO_TOPIC_NAMES } from './woData';
import { ARABIC_LEVELS } from './arabicData';
import { TOPICS as BANK_TOPICS } from './bank';
import type { Subject } from '../domain/types';

const BANK_VAK: Record<string, string> = { rekenen: 'Rekenen', nederlands: 'Nederlands', wo: 'WO', frans: 'Frans' };
const BANK_BY_GOAL = new Map(BANK_TOPICS.map((t) => [t.goal, t]));
const BANK_BY_ID = new Map(BANK_TOPICS.map((t) => [t.id, t]));

/** Onderwerp uit de oefenbank bij een leerdoel (bv. 'bank-rek-tafels' van onderwerp 'rek-tafels'). */
export function bankGoalInfo(goal: string): { label: string; subject: Subject } | null {
  return bankInfo(BANK_BY_GOAL.get(goal));
}

/** Leesbaar label voor een onderwerp van de leermotor: programma ('g3-rek-tafels') of oefenbank ('rek-tafels'). */
export function sessionTopicLabel(topicId: string, fallback: string): string {
  if (/^g[1-6]-(rek|ned|wo)-/.test(topicId)) return goalLabel(topicId);
  return bankInfo(BANK_BY_ID.get(topicId))?.label ?? fallback;
}

function bankInfo(t: (typeof BANK_TOPICS)[number] | undefined): { label: string; subject: Subject } | null {
  if (!t) return null;
  return { label: `${BANK_VAK[t.subject] ?? t.subject}: ${t.title}`, subject: t.subject === 'frans' ? 'nederlands' : t.subject };
}

/** Leesbaar label voor een leerdoel-id zoals "g2-rek-tafels" of "ar-fatha". */
export function goalLabel(goal: string): string {
  const m = /^g([1-6])-(rek|ned|wo)-(.+)$/.exec(goal);
  if (m) {
    const names = m[2] === 'rek' ? MATH_TOPIC_NAMES : m[2] === 'ned' ? DUTCH_TOPIC_NAMES : WO_TOPIC_NAMES;
    const vak = m[2] === 'rek' ? 'Rekenen' : m[2] === 'ned' ? 'Nederlands' : 'WO';
    return `${vak}: ${(names as Record<string, string>)[m[3]] ?? m[3]} (${gradeOrdinal(Number(m[1]))} lj.)`;
  }
  if (goal.startsWith('ar-')) {
    const f = goal.slice(3);
    const lv = ARABIC_LEVELS.find((l) => l.focus === f);
    return `Arabisch: ${lv?.title ?? f}`;
  }
  const bank = bankGoalInfo(goal);
  if (bank) return bank.label;
  if (goal.startsWith('wo-')) return `WO: ${goal.slice(3)}`;
  return goal;
}
