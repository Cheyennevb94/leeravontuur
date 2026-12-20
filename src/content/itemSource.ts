// Standaardbron voor de leermotor (domain/learner.ts) met de BESTAANDE inhoud:
// de generatoren van het jaarprogramma (antwoorden berekend, zelfde validatie als
// de lessen). Een latere vragenbank kan dezelfde ItemSource-interface invullen.
//
// Onderwerp-id = leerdoel-id uit het programma: 'g3-rek-tafels', 'g2-ned-spelling',
// 'g2-wo-verkeer'. Zo passen ze ook bij Attempt.goal van gewone lessen.
//
// Niveaus (4):
//   1 = eenvoudig (moeilijkheid 1) en hoogstens 2 keuzes bij meerkeuze
//   2 = moeilijkheid 1, 3 = moeilijkheid 2, 4 = moeilijkheid 3
// Startniveau = moeilijkheid van de huidige programmaweek + 1, zodat er altijd
// een eenvoudiger stap bestaat.
import type { Grade, Question } from '../domain/types';
import type { ItemSource, TopicInfo } from '../domain/learner';
import { hashString, rng } from '../domain/rng';
import { getProgram, makeQuestion, type TopicRef } from './program';
import { MATH_TOPIC_NAMES } from './math';
import { DUTCH_TOPIC_NAMES } from './dutch';
import { WO_TOPIC_NAMES } from './woData';
import { fewerOptions } from './coach';
import { brusselsDay, schoolToday } from '../domain/schoolCalendar';

const VAK = { rek: 'rekenen', ned: 'nederlands', wo: 'wo' } as const;
const VAK_LABEL = { rek: 'Rekenen', ned: 'Nederlands', wo: 'WO' } as const;
const TOPIC_RE = /^g([1-6])-(rek|ned|wo)-([a-z]+)$/;

export function parseTopic(id: string): { grade: Grade; ref: TopicRef; label: string } | null {
  const m = TOPIC_RE.exec(id);
  if (!m) return null;
  const grade = Number(m[1]) as Grade;
  const short = m[2] as keyof typeof VAK;
  const names = (short === 'rek' ? MATH_TOPIC_NAMES : short === 'ned' ? DUTCH_TOPIC_NAMES : WO_TOPIC_NAMES) as Record<string, string>;
  if (!(m[3] in names)) return null;
  return { grade, ref: { subject: VAK[short], topic: m[3] } as TopicRef, label: `${VAK_LABEL[short]}: ${names[m[3]]}` };
}

const difficultyOfWeek = (week: number): 1 | 2 | 3 => (week <= 17 ? 1 : week <= 35 ? 2 : 3);
const weekOf = (date: Date) => Math.max(1, Math.min(52, schoolToday(brusselsDay(date)).week || 1));

/** Hoeveel weken terug we leerstof meenemen in een sessie. */
export const LOOKBACK_WEEKS = 6;

export const programSource: ItemSource = {
  levels: 4,
  topics(grade: Grade, date: Date): TopicInfo[] {
    const program = getProgram(grade);
    const week = weekOf(date);
    const out: TopicInfo[] = [];
    const seen = new Set<string>();
    for (let w = week; w >= Math.max(1, week - LOOKBACK_WEEKS); w--) {
      for (const l of program[w - 1]?.lessons ?? []) {
        for (const g of l.goals) {
          const p = parseTopic(g);
          if (!p || seen.has(g)) continue;
          seen.add(g);
          out.push({ id: g, subject: p.ref.subject, label: p.label });
        }
      }
    }
    return out;
  },
  item(topicId: string, level: number, seed: number): Question | null {
    const p = parseTopic(topicId);
    if (!p) return null;
    const lv = Math.max(1, Math.min(4, Math.round(level)));
    const d = (lv <= 2 ? 1 : lv - 1) as 1 | 2 | 3;
    const id = `sessie-${topicId}-n${lv}-${seed >>> 0}`;
    const q = makeQuestion(rng(hashString(topicId) ^ (seed >>> 0)), p.grade, p.ref, id, d);
    if (lv === 1 && (q.kind === 'choice' || q.kind === 'listen')) {
      const fewer = fewerOptions(q, seed);
      if (fewer) return { ...q, options: fewer };
    }
    return q;
  },
  startLevel(_topicId: string, date: Date): number {
    return difficultyOfWeek(weekOf(date)) + 1;
  }
};
