// Toetsvoorbereiding (7.0): elke toets krijgt een duidelijke "Start oefenen",
// een proeftoets en een oefenplanning tot de toetsdatum. Alle vragen worden
// lokaal en deterministisch gemaakt (geen betaalde AI), antwoorden berekend.
import type { Grade, Lesson, Question } from '../domain/types';
import { hashString, int, pick, rng, type Rand } from '../domain/rng';
import { choice, input } from '../content/helpers';
import { makeQuestion, type TopicRef } from '../content/program';
import { MATH_TOPIC_NAMES, type MathTopic } from '../content/math';
import { DUTCH_TOPIC_NAMES, type DutchTopic } from '../content/dutch';
import { WO_TOPIC_NAMES, type WoTopic } from '../content/woData';
import { addDays } from '../domain/dates';
import { daysBetween, schoolToday, weekday, type Period } from '../domain/schoolCalendar';
import type { PlannedTest } from './types';

export type PrepMode = 'oefen' | 'proef';

/** Leerstof die je bij een toets kan kiezen. Sleutel = 'vak:onderwerp'. */
export const PREP_TOPICS: { key: string; label: string; subject: 'rekenen' | 'nederlands' | 'wo' }[] = [
  ...Object.entries(MATH_TOPIC_NAMES).map(([k, v]) => ({ key: `rekenen:${k}`, label: v, subject: 'rekenen' as const })),
  ...Object.entries(DUTCH_TOPIC_NAMES).filter(([k]) => k !== 'luisteren').map(([k, v]) => ({ key: `nederlands:${k}`, label: v, subject: 'nederlands' as const })),
  ...Object.entries(WO_TOPIC_NAMES).map(([k, v]) => ({ key: `wo:${k}`, label: v, subject: 'wo' as const }))
];

/** Haalt tafels uit een titel als "Toets tafel van 2 en 5" of "tafels 6, 7 en 8". */
export function tablesFromTitle(title: string): number[] {
  if (!/tafel/i.test(title)) return [];
  const after = title.slice(title.search(/tafel/i));
  const nums = [...after.matchAll(/\b(\d{1,2})\b/g)].map((m) => Number(m[1])).filter((n) => n >= 1 && n <= 10);
  return [...new Set(nums)].sort((a, b) => a - b);
}

export const isDivisionTitle = (title: string) => /deel/i.test(title);

/** Welke leerstof hoort bij deze toets? */
export function prepTopic(t: Pick<PlannedTest, 'title' | 'subject' | 'topic' | 'tables'>): { tables: number[]; division: boolean } | { ref: TopicRef } | null {
  const tables = t.tables?.length ? t.tables : tablesFromTitle(t.title);
  if (tables.length) return { tables, division: isDivisionTitle(t.title) || t.topic === 'rekenen:deeltafels' };
  if (t.topic) {
    const [subject, topic] = t.topic.split(':');
    if (subject === 'rekenen' && topic in MATH_TOPIC_NAMES) return { ref: { subject, topic: topic as MathTopic } };
    if (subject === 'nederlands' && topic in DUTCH_TOPIC_NAMES) return { ref: { subject, topic: topic as DutchTopic } };
    if (subject === 'wo' && topic in WO_TOPIC_NAMES) return { ref: { subject, topic: topic as WoTopic } };
  }
  return null;
}

function tableQuestion(r: Rand, g: Grade, id: string, tables: number[], division: boolean, d: 1 | 2 | 3): Question {
  const t = pick(r, tables);
  const n = int(r, 1, 10);
  const ans = t * n;
  // Visueel: n groepjes van t (bv. 3 × 5 = drie groepjes van vijf).
  const groups = n <= 5 && t <= 10 ? Array(n).fill('●'.repeat(t)).join('  ') : undefined;
  if (division && r() < 0.5) {
    const m = { id, subject: 'rekenen' as const, goal: `g${g}-rek-deeltafels`, difficulty: d, hint: `Denk aan de tafel van ${t}: hoeveel keer ${t} is ${ans}?`, explain: `${ans} : ${t} = ${n}, want ${n} × ${t} = ${ans}.`, visual: groups };
    return r() < 0.5 ? input(m, `${ans} : ${t} = ?`, n) : choice(r, m, `${ans} : ${t} = ?`, n, [n + 1, Math.max(1, n - 1), n + 2].filter((x) => x !== n));
  }
  const m = { id, subject: 'rekenen' as const, goal: `g${g}-rek-tafels`, difficulty: d, hint: `Tel telkens ${t} verder: ${t}, ${2 * t}, ${3 * t}…`, explain: `${n} × ${t} = ${ans}. Dat zijn ${n} groepjes van ${t}.`, visual: groups };
  const v = int(r, 0, 2);
  if (v === 0) return input(m, `${n} × ${t} = ?`, ans);
  if (v === 1) return choice(r, m, `${n} × ${t} = ?`, ans, [ans + t, Math.max(0, ans - t), ans + 1]);
  return input({ ...m, explain: `${n} × ${t} = ${ans}, dus het ontbrekende getal is ${n}.` }, `… × ${t} = ${ans}`, n);
}

export const QUESTIONS_FOR: Record<PrepMode, number> = { oefen: 8, proef: 12 };

/**
 * Maakt een oefenles of proeftoets. `seed` maakt elke sessie anders maar
 * herhaalbaar (bv. de datum). Geeft null als de leerstof onbekend is.
 */
export function buildPrepLesson(t: PlannedTest, grade: Grade, mode: PrepMode, seed: string): Lesson | null {
  const what = prepTopic(t);
  if (!what) return null;
  const id = `toets-${t.id}-${mode}-${seed}`;
  const r = rng(hashString(id));
  const n = QUESTIONS_FOR[mode];
  const out: Question[] = [];
  const seen = new Set<string>();
  let guard = 0;
  while (out.length < n && guard < 300) {
    guard++;
    const i = out.length;
    const d = (mode === 'oefen' && i < 3 ? 1 : 2) as 1 | 2;
    const qid = `${id}-q${i + 1}`;
    const q = 'tables' in what ? tableQuestion(r, grade, qid, what.tables, what.division, d) : makeQuestion(r, grade, what.ref, qid, d);
    const key = q.prompt + '|' + ('answer' in q ? String(q.answer) : '');
    if (seen.has(key) && guard < 250) continue;
    seen.add(key);
    out.push(q);
  }
  const subject = 'tables' in what ? 'rekenen' : what.ref.subject;
  return {
    id,
    grade,
    week: 0,
    index: 0,
    subject,
    title: mode === 'proef' ? `Proeftoets: ${t.title}` : `Oefenen: ${t.title}`,
    goals: [...new Set(out.map((q) => q.goal))],
    minutes: mode === 'proef' ? 10 : 5,
    intro: mode === 'proef'
      ? 'Dit is een proeftoets. Doe het rustig, net zoals op school. Fouten mogen: zo weet je wat je nog oefent.'
      : 'Korte oefening voor je toets. Neem je tijd. Lukt het niet meteen? Vraag een tip.',
    questions: out
  };
}

export interface PrepDay { date: string; kind: 'oefen' | 'proef' | 'toets' | 'rust'; note?: string }

/**
 * Oefenplanning van vandaag tot de toets: elke dag een korte oefening, de dag
 * vóór de toets een proeftoets. Zondag is rust. In vakanties mag oefenen,
 * maar het hoeft niet. Houdt rekening met andere toetsen op dezelfde dag.
 */
export function prepPlan(today: string, testDate: string, others: { date: string; title: string }[] = [], extra: Period[] = []): PrepDay[] {
  const out: PrepDay[] = [];
  const span = Math.min(14, daysBetween(today, testDate));
  if (span < 0) return out;
  for (let i = 0; i <= span; i++) {
    const date = addDays(today, i);
    if (date === testDate) { out.push({ date, kind: 'toets' }); continue; }
    const st = schoolToday(date, extra);
    const busy = others.filter((o) => o.date === addDays(date, 1));
    const kind = date === addDays(testDate, -1) ? 'proef' : 'oefen';
    if (kind === 'oefen' && weekday(date) === 6) { out.push({ date, kind: 'rust' }); continue; }
    const notes = [st.holiday ? `${st.holiday.name}: mag, hoeft niet` : '', busy.length ? `morgen ook: ${busy.map((b) => b.title).join(', ')}` : ''].filter(Boolean);
    out.push({ date, kind, note: notes.join(' · ') || undefined });
  }
  return out;
}

/**
 * Waar brengt de knop "Start oefenen" het kind naartoe? Elke geplande toets
 * krijgt die knop (audit 8/12, punt 8), ook als er nog geen leerstof gekozen is:
 * - 'les': een oefenles uit de bestaande generatoren (tafels of gekozen leerstof)
 * - 'dictee': een woordenlijst hoort bij de toets
 * - 'huiswerk': gescand huiswerk van hetzelfde vak, met de coach
 * - 'kies-leerstof': de app kan oefeningen maken voor dit vak, maar weet nog niet welke leerstof
 * - 'coach': vak zonder eigen oefeningen (bv. Frans): de coach helpt met wat het kind intypt
 */
export type StartTarget = 'les' | 'dictee' | 'huiswerk' | 'kies-leerstof' | 'coach';
export function startTarget(o: { subject: string; hasLesson: boolean; hasWordList: boolean; hasHomework: boolean }): StartTarget {
  if (o.hasLesson) return 'les';
  if (o.hasWordList) return 'dictee';
  if (o.hasHomework) return 'huiswerk';
  return PREP_TOPICS.some((x) => x.subject === o.subject) ? 'kies-leerstof' : 'coach';
}
