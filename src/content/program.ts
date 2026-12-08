// Bouwt het jaarprogramma: 52 weken × 4 lessen × 6 vragen per leerjaar.
// Volledig deterministisch: zelfde leerjaar → zelfde programma.
import type { ChildProfile, Grade, Lesson, Question, Subject, Week, WeekKind } from '../domain/types';
import { hashString, pick, rng, type Rand } from '../domain/rng';
import { MATH_TOPIC_NAMES, type MathTopic } from './math';
import { DUTCH_TOPIC_NAMES, type DutchTopic } from './dutch';
import { mathQuestion } from './mathGrades';
import { dutchQuestion } from './dutchGrades';
import { woQuestionGrades } from './woGrades';
import { MOVEMENT_BREAKS, WRITING_PROMPTS } from './dutchData';
import { WO_FACTS, WO_TOPIC_NAMES, type WoTopic } from './woData';
import { choice } from './helpers';
import { brusselsDay, schoolToday } from '../domain/schoolCalendar';

export const WEEKS = 52;
export const LESSONS_PER_WEEK = 4;
export const QUESTIONS_PER_LESSON = 6;
export const REVIEW_WEEKS = [9, 18, 27, 36, 45];

// Leerjaar 2 en 3: bevroren volgorde (snapshot.test.ts). Leerjaar 1 en 4–6: fase 8.
const MATH_SEQ: Record<Grade, MathTopic[]> = {
  1: ['getallen', 'splitsen', 'plusmin', 'meetkunde', 'getallen', 'geld', 'klok', 'plusmin', 'meten', 'splitsen', 'vraagstukken', 'logisch', 'plusmin', 'kalender', 'wegen', 'hoofdrekenen', 'breuken', 'vraagstukken'],
  2: ['getallen', 'plusmin', 'tafels', 'geld', 'klok', 'plusmin', 'meten', 'tafels', 'kalender', 'vraagstukken', 'meetkunde', 'getallen', 'breuken', 'wegen', 'tafels', 'logisch', 'hoofdrekenen', 'deeltafels'],
  3: ['getallen', 'hoofdrekenen', 'tafels', 'cijferen', 'deeltafels', 'klok', 'geld', 'breuken', 'meten', 'vraagstukken', 'wegen', 'cijferen', 'meetkunde', 'kalender', 'tafels', 'logisch', 'plusmin', 'deeltafels'],
  4: ['getallen', 'hoofdrekenen', 'tafels', 'deeltafels', 'cijferen', 'breuken', 'kommagetallen', 'meten', 'klok', 'oppervlakte', 'meetkunde', 'vraagstukken', 'geld', 'delers', 'inhoud', 'tafels', 'wegen', 'logisch'],
  5: ['getallen', 'cijferen', 'kommagetallen', 'breuken', 'procenten', 'hoofdrekenen', 'oppervlakte', 'meetkunde', 'vraagstukken', 'delers', 'inhoud', 'klok', 'kommagetallen', 'schaal', 'meten', 'gemiddelde', 'wegen', 'vraagstukken'],
  6: ['getallen', 'breuken', 'kommagetallen', 'procenten', 'schaal', 'inhoud', 'gemiddelde', 'cijferen', 'meetkunde', 'oppervlakte', 'vraagstukken', 'delers', 'hoofdrekenen', 'procenten', 'klok', 'meten', 'logisch', 'vraagstukken']
};
const DUTCH_SEQ_23: DutchTopic[] = ['technisch', 'spelling', 'begrijpend', 'woordenschat', 'dictee', 'zinsbouw', 'luisteren', 'grammatica', 'spelling', 'begrijpend'];
const DUTCH_SEQ_1: DutchTopic[] = ['klanken', 'technisch', 'luisteren', 'klanken', 'woordenschat', 'spelling', 'begrijpend', 'zinsbouw', 'dictee', 'grammatica'];
const DUTCH_SEQ_456: DutchTopic[] = ['spelling', 'begrijpend', 'werkwoorden', 'woordenschat', 'grammatica', 'technisch', 'zinsbouw', 'dictee', 'werkwoorden', 'begrijpend'];
const dutchSeq = (g: Grade) => (g === 1 ? DUTCH_SEQ_1 : g <= 3 ? DUTCH_SEQ_23 : DUTCH_SEQ_456);
/** Onderwerpen voor de begin- en eindevaluatie Nederlands. */
const dutchEval = (g: Grade): DutchTopic[] =>
  g === 1 ? ['klanken', 'technisch', 'begrijpend', 'woordenschat', 'zinsbouw', 'spelling'] : g <= 3 ? ['technisch', 'spelling', 'begrijpend', 'woordenschat', 'zinsbouw', 'grammatica'] : ['spelling', 'werkwoorden', 'begrijpend', 'woordenschat', 'zinsbouw', 'grammatica'];
const WO_SEQ: WoTopic[] = ['seizoenen', 'lichaam', 'verkeer', 'dieren', 'gezondheid', 'natuur', 'tijd', 'ruimte', 'techniek', 'maatschappij'];

/**
 * Komt dit oefenonderwerp ('rekenen:tafels', 'nederlands:spelling', 'wo:verkeer')
 * voor in het jaarprogramma van dit leerjaar? Gebruikt door het persoonlijke
 * leerplan na een schoolrapport, zodat we enkel leerstof van het eigen leerjaar voorstellen.
 */
export function gradeHasTopic(g: Grade, key: string): boolean {
  const [subject, topic] = key.split(':');
  if (subject === 'rekenen') return (MATH_SEQ[g] as string[]).includes(topic);
  if (subject === 'nederlands') return (dutchSeq(g) as string[]).includes(topic);
  if (subject === 'wo') return (WO_SEQ as string[]).includes(topic);
  return false;
}

function difficultyFor(week: number): 1 | 2 | 3 {
  return week <= 17 ? 1 : week <= 35 ? 2 : 3;
}

export function weekKind(week: number): WeekKind {
  if (week === 1) return 'start-evaluatie';
  if (week === WEEKS) return 'eind-evaluatie';
  if (REVIEW_WEEKS.includes(week)) return 'herhaling';
  return 'les';
}

export const monthOfWeek = (week: number) => Math.min(12, Math.ceil((week * 12) / WEEKS));

function woQuestion(r: Rand, g: Grade, topic: WoTopic, id: string, d: 1 | 2 | 3): Question {
  const pool = WO_FACTS[topic].filter((f) => f.g <= g);
  const f = pick(r, pool);
  const v = r();
  if (v < 0.3) {
    const shown = r() < 0.5 ? f.a : pick(r, f.w);
    const ok = shown === f.a;
    return choice(r, { id, subject: 'wo', goal: `g${g}-wo-${topic}`, difficulty: d, hint: 'Lees de vraag en het antwoord rustig.', explain: ok ? `Dat klopt! ${f.x}` : `Dat klopt niet. ${f.x}`, visual: f.e }, `Klopt dit? ${f.q} → ${shown}`, ok ? 'Dat klopt' : 'Dat klopt niet', [ok ? 'Dat klopt niet' : 'Dat klopt']);
  }
  return choice(r, { id, subject: 'wo', goal: `g${g}-wo-${topic}`, difficulty: d, hint: 'Denk aan wat je al weet of zag in de klas.', explain: f.x, visual: f.e }, f.q, f.a, f.w);
}

export type TopicRef = { subject: 'rekenen'; topic: MathTopic } | { subject: 'nederlands'; topic: DutchTopic } | { subject: 'wo'; topic: WoTopic };

export function makeQuestion(r: Rand, g: Grade, ref: TopicRef, id: string, d: 1 | 2 | 3): Question {
  if (ref.subject === 'rekenen') return mathQuestion(ref.topic, r, g, id, d);
  if (ref.subject === 'nederlands') return dutchQuestion(ref.topic, r, g, id, d);
  // 2de/3de leerjaar: bevroren WO-pool; andere leerjaren: woGrades.ts
  return g === 2 || g === 3 ? woQuestion(r, g, ref.topic, id, d) : woQuestionGrades(r, g, ref.topic, id, d);
}

/** Maakt 6 unieke vragen (op prompt) voor een les. */
function buildQuestions(r: Rand, g: Grade, lessonId: string, refs: TopicRef[], d: 1 | 2 | 3): Question[] {
  const out: Question[] = [];
  const seen = new Set<string>();
  let guard = 0;
  while (out.length < QUESTIONS_PER_LESSON && guard < 200) {
    guard++;
    const i = out.length;
    const ref = refs[i % refs.length];
    // eerste twee vragen een niveau lager: rustige opstart
    const dd = (i < 2 ? Math.max(1, d - 1) : d) as 1 | 2 | 3;
    const q = makeQuestion(r, g, ref, `${lessonId}-q${i + 1}`, dd);
    const key = q.prompt + '|' + ('answer' in q ? String(q.answer) : '') + '|' + (q.visual ?? '');
    if (seen.has(key) && guard < 150) continue;
    seen.add(key);
    out.push(q);
  }
  return out;
}

const subjectOf = (ref: TopicRef): Subject => ref.subject;

function lesson(g: Grade, week: number, index: number, refs: TopicRef[], title: string, extra?: string): Lesson {
  const id = `g${g}-w${String(week).padStart(2, '0')}-l${index}`;
  const r = rng(hashString(id));
  const d = difficultyFor(week);
  const questions = buildQuestions(r, g, id, refs, d);
  const main = refs[0];
  return {
    id,
    grade: g,
    week,
    index,
    subject: subjectOf(main),
    title,
    goals: [...new Set(refs.map((x) => `g${g}-${x.subject === 'rekenen' ? 'rek' : x.subject === 'nederlands' ? 'ned' : 'wo'}-${x.topic}`))],
    minutes: refs.length > 1 ? 8 : 6,
    intro: `Vandaag: ${title.toLowerCase()}. Neem je tijd. Een hint vragen mag altijd.`,
    questions,
    creative: extra
  };
}

const M = (topic: MathTopic): TopicRef => ({ subject: 'rekenen', topic });
const N = (topic: DutchTopic): TopicRef => ({ subject: 'nederlands', topic });
const W = (topic: WoTopic): TopicRef => ({ subject: 'wo', topic });

export function buildProgram(g: Grade): Week[] {
  const weeks: Week[] = [];
  let mi = 0;
  let ni = 0;
  let wi = 0;
  const covered: { m: MathTopic[]; n: DutchTopic[]; w: WoTopic[] } = { m: [], n: [], w: [] };
  for (let w = 1; w <= WEEKS; w++) {
    const kind = weekKind(w);
    const month = monthOfWeek(w);
    let lessons: Lesson[];
    let title: string;
    let weekGoal: string;
    if (kind === 'start-evaluatie' || kind === 'eind-evaluatie') {
      const mAll = MATH_SEQ[g].slice(0, 6).map(M);
      const nAll = dutchEval(g).map(N);
      const wAll = WO_SEQ.slice(0, 6).map(W);
      const label = kind === 'start-evaluatie' ? 'Beginniveau' : 'Eindniveau';
      lessons = [
        lesson(g, w, 1, mAll, `${label} rekenen`),
        lesson(g, w, 2, nAll, `${label} Nederlands`),
        lesson(g, w, 3, wAll, `${label} wereldoriëntatie`),
        lesson(g, w, 4, [mAll[3], nAll[2], wAll[1], mAll[4], nAll[3], wAll[2]], `${label} mix`)
      ];
      title = kind === 'start-evaluatie' ? 'Startweek: wat kan je al?' : 'Eindweek: kijk hoe ver je staat!';
      weekGoal = kind === 'start-evaluatie' ? 'Rustig laten zien wat je al kan. Fouten zijn helemaal oké.' : 'Vergelijk met de start van het jaar.';
    } else if (kind === 'herhaling') {
      const rm = covered.m.slice(-6).map(M);
      const rn = covered.n.slice(-6).map(N);
      const rw = covered.w.slice(-6).map(W);
      lessons = [
        lesson(g, w, 1, rm.slice(0, 3), 'Herhaling rekenen 1', pick(rng(w), MOVEMENT_BREAKS)),
        lesson(g, w, 2, rn.slice(0, 3), 'Herhaling Nederlands'),
        lesson(g, w, 3, rw, 'Herhaling wereldoriëntatie'),
        lesson(g, w, 4, rm.slice(3).concat(rm.slice(0, 1)), 'Herhaling rekenen 2')
      ];
      title = `Herhalingsweek`;
      weekGoal = 'Oefenen wat al geleerd is. Herhalen maakt sterk.';
    } else {
      const seq = MATH_SEQ[g];
      const ma = seq[mi % seq.length];
      const mb = seq[(mi + 1) % seq.length];
      const DUTCH_SEQ = dutchSeq(g);
      const na = DUTCH_SEQ[ni % DUTCH_SEQ.length];
      const nb = DUTCH_SEQ[(ni + 1) % DUTCH_SEQ.length];
      const wt = WO_SEQ[wi % WO_SEQ.length];
      const extraMath = w % 2 === 0;
      const prevM = covered.m[covered.m.length - 1];
      lessons = [
        lesson(g, w, 1, prevM ? [M(ma), M(ma), M(ma), M(ma), M(ma), M(prevM)] : [M(ma)], MATH_TOPIC_NAMES[ma], pick(rng(w * 7), MOVEMENT_BREAKS)),
        lesson(g, w, 2, [N(na)], DUTCH_TOPIC_NAMES[na]),
        lesson(g, w, 3, [W(wt)], WO_TOPIC_NAMES[wt], w % 3 === 0 ? 'Creatief: maak een tekening over wat je vandaag leerde.' : undefined),
        extraMath
          ? lesson(g, w, 4, [M(mb)], MATH_TOPIC_NAMES[mb])
          : lesson(g, w, 4, [N(nb)], DUTCH_TOPIC_NAMES[nb], pick(rng(w * 13), WRITING_PROMPTS))
      ];
      covered.m.push(ma);
      if (extraMath) covered.m.push(mb);
      covered.n.push(na);
      if (!extraMath) covered.n.push(nb);
      covered.w.push(wt);
      mi += extraMath ? 2 : 1;
      ni += extraMath ? 1 : 2;
      wi += 1;
      title = `${MATH_TOPIC_NAMES[ma]} en ${DUTCH_TOPIC_NAMES[na].toLowerCase()}`;
      weekGoal = `Ik oefen ${MATH_TOPIC_NAMES[ma].toLowerCase()}, ${DUTCH_TOPIC_NAMES[na].toLowerCase()} en ${WO_TOPIC_NAMES[wt].toLowerCase()}.`;
    }
    weeks.push({ grade: g, week: w, kind, month, title, weekGoal, lessons });
  }
  return weeks;
}

export function monthGoals(weeks: Week[]): { month: number; goal: string }[] {
  const out: { month: number; goal: string }[] = [];
  for (let m = 1; m <= 12; m++) {
    const ws = weeks.filter((w) => w.month === m);
    const topics = [...new Set(ws.flatMap((w) => w.lessons.map((l) => l.title)).filter((t) => !t.startsWith('Herhaling') && !t.includes('niveau')))].slice(0, 4);
    out.push({ month: m, goal: topics.length ? `Deze maand: ${topics.join(', ').toLowerCase()}.` : 'Deze maand: herhalen en kijken hoe ver je staat.' });
  }
  return out;
}

const cache = new Map<Grade, Week[]>();
export function getProgram(g: Grade): Week[] {
  if (!cache.has(g)) cache.set(g, buildProgram(g));
  return cache.get(g)!;
}

export function findLesson(lessonId: string): Lesson | undefined {
  const m = /^g([1-6])-w/.exec(lessonId);
  if (!m) return undefined;
  for (const w of getProgram(Number(m[1]) as Grade)) for (const l of w.lessons) if (l.id === lessonId) return l;
  return undefined;
}

/** Kalenderweek (1 = eerste 7 dagen) sinds de startdatum, ongevoelig voor zomer-/wintertijd. */
export function calendarWeekSince(programStart: string, today = new Date()): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(programStart);
  if (!m) return 1;
  const startUtc = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.floor(Math.max(0, Math.round((todayUtc - startUtc) / 86400000)) / 7) + 1;
}

/** Huidige programmaweek op basis van startdatum en gepauzeerde (vakantie)weken. */
export function currentWeek(programStart: string, pausedWeeks: number[], today = new Date()): number {
  // Kalenderdagen tellen in UTC op basis van de lokale datum: zomer- en
  // wintertijd (23- of 25-uursdagen) verschuiven de week dan niet.
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(programStart);
  if (!m) return 1;
  const startUtc = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  if (isNaN(startUtc)) return 1;
  const days = Math.round((todayUtc - startUtc) / 86400000);
  const calendarWeek = Math.floor(Math.max(0, days) / 7) + 1;
  const paused = pausedWeeks.filter((w) => w < calendarWeek).length;
  return Math.min(WEEKS, Math.max(1, calendarWeek - paused));
}

/**
 * Leerweek van een kind. In de stand 'schooljaar' (standaard sinds 7.0) is dat
 * de week van het Vlaamse schooljaar (week 1 = week van 1 september), in de
 * stand 'eigen' telt het programma vanaf de startdatum met gepauzeerde weken.
 * Let op: de leerweek zegt niets over wat afgewerkt of beheerst is.
 */
export function childWeek(c: Pick<ChildProfile, 'weekMode' | 'programStart' | 'pausedWeeks' | 'schoolDays'>, today = new Date()): number {
  if (c.weekMode === 'eigen') return currentWeek(c.programStart, c.pausedWeeks, today);
  return schoolToday(brusselsDay(today), c.schoolDays ?? []).week;
}
