import { gradeOrdinal } from '../domain/grades';
import { MATH_TOPIC_NAMES } from './math';
import { DUTCH_TOPIC_NAMES } from './dutch';
import { WO_TOPIC_NAMES } from './woData';
import { ARABIC_LEVELS } from './arabicData';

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
  if (goal.startsWith('wo-')) return `WO: ${goal.slice(3)}`;
  return goal;
}
