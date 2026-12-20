// Ouderportaal (tabblad "Voortgang"): pure rekenfuncties, zonder opslag of netwerk.
// Alles komt uit echte oefeningen op dit toestel. Er wordt nooit iets verzonnen:
// zonder gegevens geven de functies lege lijsten of null terug.
// Taal: neutraal en positief. Geen diagnose, geen medische of psychologische uitspraken,
// geen vergelijking met andere kinderen.
import type { Attempt, ChildProfile, Grade, Lesson, LessonResult, Question, Subject } from './types';
import { attemptCategory, goalStats, type GoalStat } from './adaptive';
import { addDays, localDay } from './dates';
import type { DictationResult, Homework, HwSubject } from '../homework/types';

export const SCHOOL_SUBJECTS: Subject[] = ['rekenen', 'nederlands', 'wo'];
export const PORTAL_SUBJECT_NAME: Record<Subject | 'onbekend', string> = { rekenen: 'Rekenen', nederlands: 'Nederlands', wo: 'Wereldoriëntatie', arabisch: 'Arabisch', onbekend: 'Ander vak' };

const dayOf = (iso: string) => localDay(new Date(iso));
const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 100) : null);

// ---------------------------------------------------------------- vakken

export interface SubjectProgress {
  subject: Subject;
  questions: number;
  /** % in één keer juist (null zonder vragen). */
  firstPct: number | null;
  /** % uiteindelijk juist (ook na nieuwe poging of met hulp). */
  solvedPct: number | null;
  lessons: number;
  minutes: number;
  lastDay: string | null;
  /** Verschil in %-punten "in één keer juist": laatste 14 dagen tegenover de 14 dagen ervoor. Null bij te weinig gegevens (< 5 vragen per helft). */
  trend: number | null;
}

export function subjectProgress(attempts: Attempt[], results: LessonResult[], today = localDay(), subjects: Subject[] = SCHOOL_SUBJECTS): SubjectProgress[] {
  const recentFrom = addDays(today, -13);
  const prevFrom = addDays(today, -27);
  return subjects.map((subject) => {
    const att = attempts.filter((a) => a.subject === subject);
    const res = results.filter((r) => r.subject === subject);
    const first = att.filter((a) => attemptCategory(a) === 'eerste').length;
    const solved = att.filter((a) => a.correct).length;
    const days = [...att.map((a) => dayOf(a.at)), ...res.map((r) => dayOf(r.at))].sort();
    const recent = att.filter((a) => dayOf(a.at) >= recentFrom);
    const prev = att.filter((a) => { const d = dayOf(a.at); return d >= prevFrom && d < recentFrom; });
    const rate = (xs: Attempt[]) => xs.filter((a) => attemptCategory(a) === 'eerste').length / xs.length;
    const trend = recent.length >= 5 && prev.length >= 5 ? Math.round((rate(recent) - rate(prev)) * 100) : null;
    return {
      subject,
      questions: att.length,
      firstPct: pct(first, att.length),
      solvedPct: pct(solved, att.length),
      lessons: new Set(res.map((r) => r.lessonId)).size,
      minutes: Math.round(res.reduce((s, r) => s + r.seconds, 0) / 60),
      lastDay: days.length ? days[days.length - 1] : null,
      trend
    };
  });
}

// ---------------------------------------------------------------- sterktes en oefenpunten

export interface TopicScore extends GoalStat {
  subject: Subject;
  /** Aandeel in één keer juist, 0..1. */
  firstRate: number;
}

/** Minimum aantal vragen per onderwerp voor we iets zeggen. */
export const MIN_TOPIC_ATTEMPTS = 4;

export function strengthsAndPractice(attempts: Attempt[], opts: { min?: number; max?: number } = {}): { strengths: TopicScore[]; practice: TopicScore[]; tooFew: number } {
  const min = opts.min ?? MIN_TOPIC_ATTEMPTS;
  const max = opts.max ?? 5;
  const subjectOf = new Map<string, Subject>();
  for (const a of attempts) subjectOf.set(a.goal, a.subject);
  const all = goalStats(attempts).map((s) => ({ ...s, subject: subjectOf.get(s.goal) ?? 'rekenen', firstRate: s.firstTry / s.attempts }));
  const enough = all.filter((s) => s.attempts >= min);
  const strengths = enough.filter((s) => s.firstRate >= 0.8).sort((a, b) => b.firstRate - a.firstRate || b.attempts - a.attempts).slice(0, max);
  const practice = enough.filter((s) => s.firstRate < 0.6).sort((a, b) => a.firstRate - b.firstRate || b.attempts - a.attempts).slice(0, max);
  return { strengths, practice, tooFew: all.length - enough.length };
}

// ---------------------------------------------------------------- vaak fout

export interface MistakeTopic {
  goal: string;
  subject: Subject;
  /** Vragen die niet in één keer lukten (nieuwe poging, hulp of nog niet juist). */
  missed: number;
  /** Waarvan uiteindelijk nog niet juist. */
  notYet: number;
  attempts: number;
  /** Vragen die het vaakst misliepen, met de juiste oplossing (uit de app, nooit verzonnen). */
  questions: { questionId: string; prompt: string | null; answer: string | null; times: number }[];
}

export function answerText(q: Question): string | null {
  switch (q.kind) {
    case 'choice':
    case 'listen':
    case 'input':
      return q.answer;
    case 'order':
      return q.answer.join(' ');
    case 'clock':
      return `${q.hours}:${String(q.minutes).padStart(2, '0')}`;
    case 'numberline':
      return String(q.answer);
  }
}

/**
 * Onderwerpen waar het kind het vaakst niet in één keer juist antwoordde.
 * De app bewaart niet wát het kind fout antwoordde, enkel dát het niet lukte; daarom
 * tonen we de vraag en de juiste oplossing, nooit een geraden fout antwoord.
 */
export function frequentMistakes(attempts: Attempt[], resolve: (questionId: string) => Question | undefined, opts: { max?: number; perTopic?: number } = {}): MistakeTopic[] {
  const by = new Map<string, MistakeTopic>();
  const qCount = new Map<string, Map<string, number>>();
  for (const a of attempts) {
    const t = by.get(a.goal) ?? { goal: a.goal, subject: a.subject, missed: 0, notYet: 0, attempts: 0, questions: [] };
    t.attempts++;
    const c = attemptCategory(a);
    if (c !== 'eerste') {
      t.missed++;
      if (c === 'fout') t.notYet++;
      const m = qCount.get(a.goal) ?? new Map<string, number>();
      m.set(a.questionId, (m.get(a.questionId) ?? 0) + 1);
      qCount.set(a.goal, m);
    }
    by.set(a.goal, t);
  }
  const out = [...by.values()].filter((t) => t.missed > 0);
  for (const t of out) {
    t.questions = [...(qCount.get(t.goal) ?? new Map()).entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, opts.perTopic ?? 3)
      .map(([questionId, times]) => { const q = resolve(questionId); return { questionId, times, prompt: q?.prompt ?? null, answer: q ? answerText(q) : null }; });
  }
  return out.sort((a, b) => b.missed - a.missed || b.notYet - a.notYet || a.goal.localeCompare(b.goal)).slice(0, opts.max ?? 6);
}

/**
 * Spellingcategorieën van woorden die bij het dictee zeker fout waren.
 * Twijfelgevallen (handschrift of spraak) tellen nooit mee: die beslist de ouder.
 */
export function spellingMistakes(dictations: DictationResult[]): { category: string; count: number; words: string[] }[] {
  const map = new Map<string, { count: number; words: Set<string> }>();
  for (const d of dictations) for (const w of d.words) {
    if (w.verdict !== 'fout') continue;
    for (const c of w.categories.length ? w.categories : ['andere']) {
      const e = map.get(c) ?? { count: 0, words: new Set<string>() };
      e.count++;
      e.words.add(w.expected);
      map.set(c, e);
    }
  }
  return [...map.entries()].map(([category, e]) => ({ category, count: e.count, words: [...e.words].slice(0, 6) })).sort((a, b) => b.count - a.count || a.category.localeCompare(b.category));
}

// ---------------------------------------------------------------- huiswerkhistoriek

export interface HomeworkEntry {
  id: string;
  title: string;
  subject: HwSubject;
  day: string;
  source: Homework['source'];
  exercises: number;
  done: number;
  solo: number;
  hints: number;
  aiCalls: number;
}

export function homeworkHistory(homework: Homework[]): HomeworkEntry[] {
  return homework
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((h) => {
      const p = Object.values(h.progress ?? {});
      return {
        id: h.id, title: h.title, subject: h.subject, day: dayOf(h.createdAt), source: h.source,
        exercises: h.exercises.length,
        done: p.filter((x) => x.done).length,
        solo: p.filter((x) => x.done && x.solo).length,
        hints: p.reduce((s, x) => s + (x.hints || 0), 0),
        aiCalls: p.reduce((s, x) => s + (x.aiCalls || 0), 0)
      };
    });
}

/**
 * Welke tijdelijke foto's horen bij een huiswerk? Het huiswerk verwijst niet naar
 * de scan; de foto's worden vlak vóór het huiswerk bewaard (zie ScanFlow.save).
 * We koppelen enkel foto's van hetzelfde kind, die er nog zijn (niet verlopen) en
 * binnen 10 minuten vóór het huiswerk gemaakt werden.
 */
export function photosForHomework<T extends { childId: string; scanId: string; createdAt: string; expiresAt: string; hasImage: boolean }>(hw: Pick<Homework, 'childId' | 'createdAt'>, scans: T[], now = new Date()): T[] {
  const end = new Date(hw.createdAt).getTime();
  const cands = scans.filter((s) => s.childId === hw.childId && s.hasImage && new Date(s.expiresAt).getTime() > now.getTime() && new Date(s.createdAt).getTime() <= end + 1000 && end - new Date(s.createdAt).getTime() <= 10 * 60000);
  if (!cands.length) return [];
  // De dichtstbijzijnde scan (één scan = één of meer pagina's).
  const best = cands.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0].scanId;
  return cands.filter((s) => s.scanId === best);
}

// ---------------------------------------------------------------- week- en maandrapport

export type PeriodKind = 'week' | 'maand';
export interface Period { kind: PeriodKind; from: string; to: string; label: string }

const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
const fmt = (d: string) => `${Number(d.slice(8, 10))} ${MONTHS[Number(d.slice(5, 7)) - 1]}`;

/** Periode met maandag als eerste dag. offset 0 = deze week/maand, -1 = vorige. */
export function periodFor(kind: PeriodKind, today = localDay(), offset = 0): Period {
  if (kind === 'week') {
    const dow = (new Date(today + 'T12:00:00Z').getUTCDay() + 6) % 7; // 0 = maandag
    const from = addDays(addDays(today, -dow), offset * 7);
    const to = addDays(from, 6);
    return { kind, from, to, label: `week van ${fmt(from)} tot ${fmt(to)} ${to.slice(0, 4)}` };
  }
  const y = Number(today.slice(0, 4));
  const m = Number(today.slice(5, 7)) - 1 + offset;
  const d = new Date(Date.UTC(y, m, 1));
  const from = d.toISOString().slice(0, 10);
  const to = addDays(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)).toISOString().slice(0, 10), -1);
  return { kind, from, to, label: `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}` };
}

export interface PeriodReport {
  period: Period;
  lessons: number;
  minutes: number;
  questions: number;
  firstPct: number | null;
  helpPct: number | null;
  activeDays: number;
  goalDays: number;
  subjects: SubjectProgress[];
  strengths: TopicScore[];
  practice: TopicScore[];
  homework: number;
  homeworkSolo: number;
  dictations: number;
  /** Zelfde cijfers voor de vorige periode (ter vergelijking met het kind zelf). */
  previous: { lessons: number; minutes: number; questions: number; firstPct: number | null } | null;
}

export interface PortalData {
  attempts: Attempt[];
  results: LessonResult[];
  homework: Homework[];
  dictations: DictationResult[];
}

const inPeriod = (p: Period) => (iso: string) => { const d = dayOf(iso); return d >= p.from && d <= p.to; };

export function periodReport(data: PortalData, period: Period, goal: DailyGoal, minutesGoal: number): PeriodReport {
  const inP = inPeriod(period);
  const att = data.attempts.filter((a) => inP(a.at));
  const res = data.results.filter((r) => inP(r.at));
  const hw = data.homework.filter((h) => inP(h.createdAt));
  const days = new Set([...att.map((a) => dayOf(a.at)), ...res.map((r) => dayOf(r.at))]);
  const goalDays = [...days].filter((d) => dailyGoalProgress(goal, minutesGoal, data.attempts, data.results, d).reached).length;
  const first = att.filter((a) => attemptCategory(a) === 'eerste').length;
  const help = att.filter((a) => attemptCategory(a) === 'hulp').length;
  const prevP: Period = period.kind === 'week' ? periodFor('week', addDays(period.from, -1)) : periodFor('maand', addDays(period.from, -1));
  const inPrev = inPeriod(prevP);
  const pAtt = data.attempts.filter((a) => inPrev(a.at));
  const pRes = data.results.filter((r) => inPrev(r.at));
  const school = att.filter((a) => a.subject !== 'arabisch');
  const st = strengthsAndPractice(school, { max: 3 });
  return {
    period,
    lessons: res.length,
    minutes: Math.round(res.reduce((s, r) => s + r.seconds, 0) / 60),
    questions: att.length,
    firstPct: pct(first, att.length),
    helpPct: pct(help, att.length),
    activeDays: days.size,
    goalDays,
    subjects: subjectProgress(att, res, period.to).filter((s) => s.questions > 0 || s.lessons > 0),
    strengths: st.strengths,
    practice: st.practice,
    homework: hw.length,
    homeworkSolo: homeworkHistory(hw).reduce((s, h) => s + h.solo, 0),
    dictations: data.dictations.filter((d) => inP(d.at)).length,
    previous: pAtt.length || pRes.length ? {
      lessons: pRes.length,
      minutes: Math.round(pRes.reduce((s, r) => s + r.seconds, 0) / 60),
      questions: pAtt.length,
      firstPct: pct(pAtt.filter((a) => attemptCategory(a) === 'eerste').length, pAtt.length)
    } : null
  };
}

// ---------------------------------------------------------------- dagdoel

export interface DailyGoal { kind: 'minuten' | 'oefeningen'; exercises: number }
export const DEFAULT_DAILY_GOAL: DailyGoal = { kind: 'minuten', exercises: 12 };
export const GOAL_LIMITS = { minuten: { min: 5, max: 60 }, oefeningen: { min: 3, max: 60 } } as const;

export function sanitizeDailyGoal(raw: unknown): DailyGoal {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const kind = o.kind === 'oefeningen' ? 'oefeningen' : 'minuten';
  const n = Math.round(Number(o.exercises));
  const exercises = Number.isFinite(n) ? Math.min(GOAL_LIMITS.oefeningen.max, Math.max(GOAL_LIMITS.oefeningen.min, n)) : DEFAULT_DAILY_GOAL.exercises;
  return { kind, exercises };
}

export interface GoalProgress { kind: DailyGoal['kind']; done: number; target: number; reached: boolean; ratio: number; childText: string }

/** Dagdoel van één dag. Tekst voor het kind: positief, zonder druk, stoppen mag altijd. */
export function dailyGoalProgress(goal: DailyGoal, minutesGoal: number, attempts: Attempt[], results: LessonResult[], day = localDay()): GoalProgress {
  const target = goal.kind === 'minuten' ? Math.max(1, minutesGoal) : Math.max(1, goal.exercises);
  const done = goal.kind === 'minuten'
    ? Math.round(results.filter((r) => dayOf(r.at) === day).reduce((s, r) => s + r.seconds, 0) / 60)
    : attempts.filter((a) => dayOf(a.at) === day).length;
  const reached = done >= target;
  const unit = goal.kind === 'minuten' ? 'minuten' : 'oefeningen';
  const childText = reached
    ? `Dagdoel gehaald: ${done} ${unit}. Knap gedaan! Meer mag, rusten ook.`
    : done === 0
      ? `Dagdoel: ${target} ${unit}. Begin wanneer je wil. Stoppen mag altijd.`
      : `Al ${done} van ${target} ${unit}. Goed bezig! Stoppen mag altijd, je voortgang blijft bewaard.`;
  return { kind: goal.kind, done, target, reached, ratio: Math.min(1, done / target), childText };
}

// ---------------------------------------------------------------- oefenadvies

export interface Advice { id: string; title: string; text: string; goal?: string }

/**
 * Persoonlijk oefenadvies, enkel afgeleid van oefeningen in de app.
 * Nooit een diagnose of uitspraak over gezondheid, gedrag of gevoelens.
 */
export function practiceAdvice(input: { data: PortalData; goal: DailyGoal; minutesGoal: number; today?: string; label: (goal: string) => string; spellingLabel?: (c: string) => string }): Advice[] {
  const today = input.today ?? localDay();
  const { attempts, results, dictations } = input.data;
  const school = attempts.filter((a) => a.subject !== 'arabisch');
  if (school.length < 6 && results.length === 0 && dictations.length === 0) {
    return [{ id: 'weinig', title: 'Nog te weinig oefeningen', text: 'Er zijn nog te weinig oefeningen om goed advies te geven. Na een paar lessen verschijnt hier een persoonlijk voorstel.' }];
  }
  const out: Advice[] = [];
  const { strengths, practice } = strengthsAndPractice(school, { max: 3 });
  for (const p of practice.slice(0, 2)) {
    out.push({ id: `oefen-${p.goal}`, goal: p.goal, title: `Rustig oefenen: ${input.label(p.goal)}`, text: `${p.firstTry} van ${p.attempts} vragen lukten in één keer. Oefen dit een paar dagen kort (5 minuten), met kleine stappen. Laat je kind zelf een tip kiezen als het vastloopt.` });
  }
  const sp = spellingMistakes(dictations)[0];
  if (sp && sp.count >= 2) out.push({ id: `spelling-${sp.category}`, title: `Spelling: ${input.spellingLabel?.(sp.category) ?? sp.category}`, text: `Bij het dictee liep dit ${sp.count} keer mis (bijvoorbeeld: ${sp.words.slice(0, 3).join(', ')}). De spellingtrainer herhaalt deze woorden vanzelf op latere dagen.` });
  const last7 = new Set(results.filter((r) => dayOf(r.at) >= addDays(today, -6)).map((r) => dayOf(r.at))).size;
  if (results.length > 0 && last7 <= 1) out.push({ id: 'ritme', title: 'Kort en vaak werkt het best', text: 'De laatste week werd er weinig geoefend. Een vast moment van 5 tot 10 minuten, enkele dagen per week, helpt meer dan één lange keer.' });
  const help = school.filter((a) => attemptCategory(a) === 'hulp').length;
  if (school.length >= 10 && help / school.length >= 0.3) out.push({ id: 'hulp', title: 'Hulp gebruiken is goed', text: 'Je kind kiest geregeld zelf een tip of kleine stappen. Dat is een goede strategie. Moedig aan om eerst zelf te proberen en dan pas hulp te kiezen.' });
  const goalDays = [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(today, -i)).filter((d) => dailyGoalProgress(input.goal, input.minutesGoal, attempts, results, d).reached).length;
  if (goalDays >= 4) out.push({ id: 'doel', title: 'Dagdoel vaak gehaald', text: `Het dagdoel werd ${goalDays} van de laatste 7 dagen gehaald. Mooi ritme! Je kan het zo laten; een hoger doel is niet nodig.` });
  if (strengths[0]) out.push({ id: `sterk-${strengths[0].goal}`, goal: strengths[0].goal, title: `Sterk in: ${input.label(strengths[0].goal)}`, text: 'Dit gaat vlot. Laat je kind hier af en toe een uitdaging kiezen, of het zelf aan iemand uitleggen.' });
  if (!out.length) out.push({ id: 'goed', title: 'Alles loopt rustig', text: 'Er vallen geen onderwerpen op. Blijf kort en regelmatig oefenen volgens het weekplan.' });
  return out;
}

// ---------------------------------------------------------------- eigen oefeningen

export type CustomSubject = 'rekenen' | 'nederlands' | 'wo';
export interface CustomExercise {
  id: string;
  childId: string;
  subject: CustomSubject;
  topic: string;
  question: string;
  /** Eerste = getoonde oplossing; de rest wordt ook als juist aanvaard. */
  answers: string[];
  /** Leeg = invulvraag; 2–4 opties = meerkeuze (de oplossing zit erbij). */
  options: string[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
}
export interface CustomDraft { subject: string; topic: string; question: string; answers: string; options: string }

export const CUSTOM_LIMITS = { question: 200, topic: 40, answer: 60, answers: 5, options: 4, perChild: 200 } as const;
// eslint-disable-next-line no-control-regex
const CTRL = /[\u0000-\u001f\u007f<>]/;
const clean = (s: string) => s.normalize('NFC').replace(/\s+/g, ' ').trim();
const splitList = (s: string) => [...new Set(s.split(/[\n;|]+/).map(clean).filter(Boolean))];

export function validateCustomExercise(d: CustomDraft): { ok: true; value: Pick<CustomExercise, 'subject' | 'topic' | 'question' | 'answers' | 'options'> } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const subject = (['rekenen', 'nederlands', 'wo'] as const).find((s) => s === d.subject);
  if (!subject) errors.push('Kies een vak.');
  const question = clean(d.question ?? '');
  const topic = clean(d.topic ?? '') || 'Eigen oefening';
  const answers = splitList(d.answers ?? '');
  const options = splitList(d.options ?? '');
  if (question.length < 3) errors.push('Schrijf een vraag (minstens 3 tekens).');
  if (question.length > CUSTOM_LIMITS.question) errors.push(`De vraag is te lang (max. ${CUSTOM_LIMITS.question} tekens).`);
  if (topic.length > CUSTOM_LIMITS.topic) errors.push(`Het onderwerp is te lang (max. ${CUSTOM_LIMITS.topic} tekens).`);
  if (!answers.length) errors.push('Geef minstens één juist antwoord.');
  if (answers.length > CUSTOM_LIMITS.answers) errors.push(`Hoogstens ${CUSTOM_LIMITS.answers} juiste antwoorden.`);
  if (answers.some((a) => a.length > CUSTOM_LIMITS.answer)) errors.push(`Een antwoord is te lang (max. ${CUSTOM_LIMITS.answer} tekens).`);
  if ([question, topic, ...answers, ...options].some((s) => CTRL.test(s))) errors.push('Gebruik geen < of > of speciale tekens.');
  if (options.length) {
    if (options.length < 2 || options.length > CUSTOM_LIMITS.options) errors.push(`Meerkeuze: geef 2 tot ${CUSTOM_LIMITS.options} keuzes.`);
    if (answers.length && !options.some((o) => o.toLowerCase() === answers[0].toLowerCase())) errors.push('Het juiste antwoord moet bij de keuzes staan.');
    if (options.some((o) => o.length > CUSTOM_LIMITS.answer)) errors.push(`Een keuze is te lang (max. ${CUSTOM_LIMITS.answer} tekens).`);
  }
  if (errors.length || !subject) return { ok: false, errors };
  // Meerkeuze: de oplossing exact zoals ze bij de keuzes staat.
  const fixed = options.length ? [options.find((o) => o.toLowerCase() === answers[0].toLowerCase())!, ...answers.slice(1)] : answers;
  return { ok: true, value: { subject, topic, question, answers: fixed, options } };
}

export const CUSTOM_GOAL_PREFIX = 'eigen-';
export const customQuestionId = (e: Pick<CustomExercise, 'id'>) => `eigen-${e.id}`;

export function customQuestion(e: CustomExercise): Question {
  const base = { id: customQuestionId(e), subject: e.subject, goal: `${CUSTOM_GOAL_PREFIX}${e.subject}`, prompt: e.question, hint: 'Lees de vraag nog eens rustig. Je mag het ook aan je ouder vragen.', explain: `De oplossing is: ${e.answers[0]}.`, difficulty: 1 as const };
  if (e.options.length >= 2) return { ...base, kind: 'choice', options: e.options, answer: e.answers[0] };
  const numeric = e.answers.every((a) => /^-?\d+([.,]\d+)?$/.test(a));
  return { ...base, kind: 'input', answer: e.answers[0], accept: e.answers.slice(1), inputMode: numeric ? 'numeric' : 'text' };
}

/** Les met de actieve eigen oefeningen (max. 8, nieuwste eerst). Null als er geen zijn. */
export function customLesson(exercises: CustomExercise[], child: Pick<ChildProfile, 'id' | 'grade'>, day = localDay(), max = 8): Lesson | null {
  const act = exercises.filter((e) => e.active && e.childId === child.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, max);
  if (!act.length) return null;
  const questions = act.map(customQuestion);
  const subjects = [...new Set(act.map((e) => e.subject))];
  return {
    id: `eigen-${day}`,
    grade: child.grade as Grade,
    week: 0,
    index: 0,
    subject: subjects.length === 1 ? subjects[0] : 'rekenen',
    title: 'Oefeningen van thuis',
    goals: [...new Set(questions.map((q) => q.goal))],
    minutes: 5,
    intro: 'Deze oefeningen maakte je ouder speciaal voor jou. Veel plezier!',
    questions
  };
}

export function portalGoalLabel(goal: string, base: (g: string) => string): string {
  if (goal.startsWith(CUSTOM_GOAL_PREFIX)) return `Eigen oefeningen (${PORTAL_SUBJECT_NAME[goal.slice(CUSTOM_GOAL_PREFIX.length) as Subject] ?? 'thuis'})`;
  return base(goal);
}
