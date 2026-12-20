// Persoonlijke leermotor (dagelijkse oefensessies). Pure logica, zonder opslag of UI.
//
// Per onderwerp houden we bij hoe het gaat (beheersing 0..1, niveau, reeks juist,
// missers). Uitgangspunten (zie leeravontuur-pedagogiek):
// - Moeilijk? Dan eenvoudiger vragen, een andere uitleg (uitleg → voorbeeld →
//   kleine stappen → prent) en visuele hulp. De vraag komt meteen nog eens terug
//   in een gelijkaardige vorm.
// - Lukt het? Na een reeks van 3 in één keer juist wordt het één stapje moeilijker.
// - Fouten gaan in de herhaaldoos (bestaand Leitner-systeem uit adaptive.ts) en
//   komen in latere sessies terug.
// - Geen diagnoses, geen labels over het kind; enkel over oefeningen.
// - Geen tijdsdruk: de sessie toont voortgang in vragen, nooit een aftelklok.
//   Is de gekozen tijd om, dan mag het kind de vraag rustig afmaken.
//
// De motor werkt tegen een kleine interface (ItemSource). De standaardbron
// gebruikt het bestaande jaarprogramma (content/itemSource.ts); een andere
// vragenbank kan later ingeplugd worden zonder deze code te wijzigen.
import type { Attempt, Grade, Question, ReviewItem, Subject } from './types';
import { MASTERED, dueReviews, updateReview } from './adaptive';
import { hashString } from './rng';

// ---------- Bron van oefeningen ----------
export interface TopicInfo { id: string; subject: Subject; label: string }
export interface ItemSource {
  /** Onderwerpen voor dit leerjaar en deze datum; de huidige leerstof eerst. */
  topics(grade: Grade, date: Date): TopicInfo[];
  /** Eén oefening op dit niveau (1 = eenvoudigst). Zelfde seed → zelfde vraag. null = niet beschikbaar. */
  item(topicId: string, level: number, seed: number): Question | null;
  /** Aantal niveaus (minstens 2). */
  levels: number;
  /** Startniveau voor een nieuw onderwerp (standaard: midden). */
  startLevel?(topicId: string, date: Date): number;
}

// ---------- Toestand ----------
export type ExplainStyle = 'uitleg' | 'voorbeeld' | 'stappen' | 'prent';
export const EXPLAIN_ORDER: ExplainStyle[] = ['uitleg', 'voorbeeld', 'stappen', 'prent'];

export interface TopicState {
  id: string;
  subject: Subject;
  label: string;
  /** 1 = eenvoudigst; 0 = nog niet bepaald (startniveau van de bron). */
  level: number;
  /** Voortschrijdend gemiddelde van de scores (0..1). */
  mastery: number;
  /** Aantal keer na elkaar in één keer juist zonder hulp. */
  streak: number;
  /** Aantal missers sinds de laatste niveauwissel. */
  misses: number;
  attempts: number;
  firstTry: number;
  /** Volgende uitlegvorm die we proberen (index in EXPLAIN_ORDER). */
  explain: number;
  /** Visuele hulp staat aan voor dit onderwerp (na een misser; valt weg na succes). */
  visual: boolean;
  lastAt: string;
}

/** Een gemiste oefening in de herhaaldoos. Wordt opnieuw gemaakt met (topicId, level, seed). */
export interface MistakeCard {
  id: string;
  topicId: string;
  level: number;
  seed: number;
  box: number;
  due: string;
  lapses: number;
}

export interface SessionLog {
  id: string;
  day: string;
  minutes: SessionMinutes;
  items: number;
  firstTry: number;
  reviewed: number;
}

export interface LearnerState {
  v: 1;
  topics: Record<string, TopicState>;
  cards: MistakeCard[];
  sessions: SessionLog[];
}

export const SESSION_LENGTHS = [5, 10, 15, 20] as const;
export type SessionMinutes = (typeof SESSION_LENGTHS)[number];
/** Richtwaarde: ongeveer 1,2 oefening per minuut voor 6- tot 12-jarigen. */
export const itemsForMinutes = (m: SessionMinutes) => Math.round(m * 1.2);
export const STREAK_UP = 3;
export const MISSES_DOWN = 2;
const MAX_CARDS = 200;
const MAX_SESSIONS = 60;

export function emptyLearner(): LearnerState {
  return { v: 1, topics: {}, cards: [], sessions: [] };
}

const num = (x: unknown, lo: number, hi: number, d: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d);
const str = (x: unknown, d = '') => (typeof x === 'string' && x.length < 200 ? x : d);
const SUBJECTS: Subject[] = ['rekenen', 'nederlands', 'wo', 'arabisch'];

/** Strikte validatie van opgeslagen gegevens (IndexedDB, back-up). */
export function sanitizeLearner(raw: unknown): LearnerState {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out = emptyLearner();
  const topics = (r.topics && typeof r.topics === 'object' ? r.topics : {}) as Record<string, unknown>;
  for (const [k, v] of Object.entries(topics).slice(0, 500)) {
    const t = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
    if (!str(k)) continue;
    out.topics[k] = {
      id: k,
      subject: SUBJECTS.includes(t.subject as Subject) ? (t.subject as Subject) : 'rekenen',
      label: str(t.label, k),
      level: Math.round(num(t.level, 0, 20, 0)),
      mastery: num(t.mastery, 0, 1, 0.5),
      streak: Math.round(num(t.streak, 0, 1000, 0)),
      misses: Math.round(num(t.misses, 0, 1000, 0)),
      attempts: Math.round(num(t.attempts, 0, 1e6, 0)),
      firstTry: Math.round(num(t.firstTry, 0, 1e6, 0)),
      explain: Math.round(num(t.explain, 0, EXPLAIN_ORDER.length - 1, 0)),
      visual: t.visual === true,
      lastAt: str(t.lastAt)
    };
  }
  if (Array.isArray(r.cards)) {
    for (const c of r.cards.slice(0, MAX_CARDS)) {
      const x = (c && typeof c === 'object' ? c : {}) as Record<string, unknown>;
      const topicId = str(x.topicId);
      if (!topicId) continue;
      const seed = Math.round(num(x.seed, 0, 2 ** 32, 0));
      out.cards.push({ id: str(x.id, `${topicId}:${seed}`), topicId, level: Math.round(num(x.level, 1, 20, 1)), seed, box: Math.round(num(x.box, 0, 4, 0)), due: str(x.due, '1970-01-01'), lapses: Math.round(num(x.lapses, 0, 1e4, 0)) });
    }
  }
  if (Array.isArray(r.sessions)) {
    for (const s of r.sessions.slice(-MAX_SESSIONS)) {
      const x = (s && typeof s === 'object' ? s : {}) as Record<string, unknown>;
      const minutes = (SESSION_LENGTHS as readonly number[]).includes(x.minutes as number) ? (x.minutes as SessionMinutes) : 5;
      out.sessions.push({ id: str(x.id), day: str(x.day), minutes, items: Math.round(num(x.items, 0, 500, 0)), firstTry: Math.round(num(x.firstTry, 0, 500, 0)), reviewed: Math.round(num(x.reviewed, 0, 500, 0)) });
    }
  }
  return out;
}

function newTopic(t: TopicInfo, level: number, at: string): TopicState {
  return { id: t.id, subject: t.subject, label: t.label, level, mastery: 0.5, streak: 0, misses: 0, attempts: 0, firstTry: 0, explain: 0, visual: false, lastAt: at };
}

/** Huidig niveau voor een onderwerp (of het startniveau van de bron). */
export function levelFor(state: LearnerState, topicId: string, source: Pick<ItemSource, 'levels' | 'startLevel'>, date: Date): number {
  const t = state.topics[topicId];
  // level 0 = nog geen niveau (enkel beheersing uit gewone lessen bekend).
  if (t && t.level >= 1) return Math.min(source.levels, Math.max(1, t.level));
  const start = source.startLevel?.(topicId, date) ?? Math.ceil(source.levels / 2);
  return Math.min(source.levels, Math.max(1, Math.round(start)));
}

// ---------- Antwoord verwerken ----------
export interface AnswerInput {
  topic: TopicInfo;
  level: number;
  seed: number;
  correct: boolean;
  /** Juist bij de eerste poging. */
  firstTry: boolean;
  /** Het kind koos zelf hulp (tip). */
  helpUsed: boolean;
  /** Deze oefening kwam uit de herhaaldoos. */
  cardId?: string;
}

export interface Adaptation {
  /** Niveau voor de volgende oefening van dit onderwerp. */
  level: number;
  change: 'makkelijker' | 'moeilijker' | 'gelijk';
  /** Andere uitleg om nu te tonen (na een misser). */
  explain: ExplainStyle | null;
  /** Toon visuele hulp bij de volgende oefening van dit onderwerp. */
  visual: boolean;
  /** Meteen nog een gelijkaardige oefening van dit onderwerp. */
  retry: boolean;
}

/** Score van één antwoord: eerlijk zoals attemptCategory (eerste / poging / hulp / fout). */
export function answerScore(a: Pick<AnswerInput, 'correct' | 'firstTry' | 'helpUsed'>): number {
  if (!a.correct) return 0;
  if (a.helpUsed) return 0.4;
  return a.firstTry ? 1 : 0.6;
}

export function recordAnswer(state: LearnerState, a: AnswerInput, levels: number, today: string, at = new Date().toISOString()): { state: LearnerState; adapt: Adaptation } {
  const prev = state.topics[a.topic.id] ?? newTopic(a.topic, a.level, at);
  const t: TopicState = { ...prev, level: prev.level >= 1 ? prev.level : a.level, label: a.topic.label, subject: a.topic.subject, lastAt: at };
  const score = answerScore(a);
  t.attempts++;
  t.mastery = Math.round((t.mastery * 0.7 + score * 0.3) * 1000) / 1000;
  let change: Adaptation['change'] = 'gelijk';
  let explain: ExplainStyle | null = null;
  let retry = false;
  // Enkel het niveau van een gewone oefening telt voor de reeks (herhaling heeft een eigen niveau).
  if (score === 1) {
    t.firstTry++;
    t.streak++;
    t.misses = 0;
    if (t.streak >= 2) t.visual = false;
    if (t.streak >= STREAK_UP && t.level < levels) { t.level++; t.streak = 0; change = 'moeilijker'; }
  } else if (score === 0) {
    t.streak = 0;
    t.misses++;
    explain = EXPLAIN_ORDER[t.explain % EXPLAIN_ORDER.length];
    t.explain = (t.explain + 1) % EXPLAIN_ORDER.length;
    t.visual = true;
    retry = true;
    if (t.misses >= MISSES_DOWN && t.level > 1) { t.level--; t.misses = 0; change = 'makkelijker'; }
  } else {
    // Juist na nog eens proberen of met hulp: geen reeks, wel geen misser.
    t.streak = 0;
  }
  t.level = Math.min(levels, Math.max(1, t.level));

  // Herhaaldoos (Leitner uit adaptive.ts): fout of met hulp → erin; later in één keer juist → doos hoger.
  let cards = state.cards;
  const cardId = a.cardId ?? `${a.topic.id}:${a.level}:${a.seed}`;
  const old = cards.find((c) => c.id === cardId);
  const asReview = (c: MistakeCard): ReviewItem => ({ id: c.id, childId: '', questionId: c.id, lessonId: c.topicId, box: c.box, due: c.due, lapses: c.lapses });
  const next = updateReview(old ? asReview(old) : undefined, { childId: '', questionId: cardId, lessonId: a.topic.id, correct: a.correct, firstTry: a.firstTry, hintsUsed: a.helpUsed ? 1 : 0 }, today);
  if (next) {
    const card: MistakeCard = { id: cardId, topicId: a.topic.id, level: old?.level ?? Math.max(1, Math.min(a.level, t.level)), seed: old?.seed ?? a.seed, box: next.box, due: next.due, lapses: next.lapses };
    cards = old ? cards.map((c) => (c.id === cardId ? card : c)) : [...cards, card];
    // Beheerste kaarten en een te volle doos opruimen (oudste beheerste eerst).
    cards = cards.filter((c) => c.due !== MASTERED).slice(-MAX_CARDS);
  }
  return {
    state: { ...state, topics: { ...state.topics, [t.id]: t }, cards },
    adapt: { level: t.level, change, explain, visual: t.visual, retry }
  };
}

/**
 * Neemt resultaten van gewone lessen mee in de beheersing (niet in het niveau):
 * zo start een sessie bij een onderwerp dat in de lessen moeilijk ging met meer hulp.
 */
export function absorbLessonAttempts(state: LearnerState, attempts: { goal: string; correct: boolean; firstTry: boolean; hintsUsed: number; at: string; lessonId?: string }[], topics: TopicInfo[], since: string): LearnerState {
  const known = new Map(topics.map((t) => [t.id, t]));
  const topicsOut = { ...state.topics };
  // Pogingen uit de sessie zelf zitten al in de toestand (recordAnswer): niet dubbel tellen.
  for (const a of [...attempts].filter((x) => x.at > since && !isSessionAttempt(x)).sort((x, y) => x.at.localeCompare(y.at))) {
    const info = known.get(a.goal);
    if (!info) continue;
    const t = { ...(topicsOut[a.goal] ?? newTopic(info, 0, a.at)) };
    const s = answerScore({ correct: a.correct, firstTry: a.firstTry, helpUsed: a.hintsUsed > 0 });
    t.mastery = Math.round((t.mastery * 0.8 + s * 0.2) * 1000) / 1000;
    topicsOut[a.goal] = t;
  }
  return { ...state, topics: topicsOut };
}

// ---------- Sessie plannen ----------
export type Slot =
  | { kind: 'herhaling'; cardId: string; topicId: string; level: number; seed: number }
  | { kind: 'oefenen'; topicId: string; seed: number };

export interface SessionPlan {
  minutes: SessionMinutes;
  /** Richtaantal oefeningen (voortgangsbalk). */
  target: number;
  slots: Slot[];
}

/**
 * Mengt herhaling van eerdere fouten (hoogstens ~1 op 3) met de huidige leerstof.
 * Onderwerpen met een lagere beheersing komen vaker aan bod; de huidige leerstof
 * (eerst in de lijst van de bron) gaat voor bij gelijke stand. Deterministisch per seed.
 */
export function planSession(state: LearnerState, topics: TopicInfo[], minutes: SessionMinutes, today: string, seed: number): SessionPlan {
  const target = itemsForMinutes(minutes);
  const topicIds = new Set(topics.map((t) => t.id));
  const reviewMax = Math.floor(target / 3);
  const due = dueReviews(
    state.cards.filter((c) => topicIds.has(c.topicId)).map((c) => ({ id: c.id, childId: '', questionId: c.id, lessonId: c.topicId, box: c.box, due: c.due, lapses: c.lapses })),
    today,
    reviewMax
  ).map((r) => state.cards.find((c) => c.id === r.id)!);
  // Behoefte per onderwerp: lage beheersing eerst; nieuwe onderwerpen = 0,5; huidige leerstof krijgt voorrang.
  const ranked = topics
    .map((t, i) => ({ t, need: 1 - (state.topics[t.id]?.mastery ?? 0.5) + Math.max(0, 0.25 - i * 0.05) }))
    .sort((a, b) => b.need - a.need || a.t.id.localeCompare(b.t.id));
  // Hoogstens 4 onderwerpen in één sessie: minder wisselen, meer focus.
  const pool = ranked.slice(0, Math.min(4, ranked.length));
  const practice: Slot[] = [];
  const count = new Map<string, number>();
  for (let k = 0; practice.length < target - due.length && pool.length; k++) {
    // Gewogen beurtrol: het onderwerp met de grootste nood komt het vaakst, nooit drie keer na elkaar (als er keuze is).
    const [a, b] = [practice.at(-1)?.topicId, practice.at(-2)?.topicId];
    const options = pool.length > 1 && a && a === b ? pool.filter((p) => p.t.id !== a) : pool;
    const pick = options.reduce((best, p) => ((p.need + 0.1) / ((count.get(p.t.id) ?? 0) + 1) > (best.need + 0.1) / ((count.get(best.t.id) ?? 0) + 1) ? p : best));
    count.set(pick.t.id, (count.get(pick.t.id) ?? 0) + 1);
    practice.push({ kind: 'oefenen', topicId: pick.t.id, seed: hashString(`${seed}:${pick.t.id}:${k}`) });
  }
  // Herhaling verspreiden: na elke 2 gewone oefeningen één herhaling (eerste vraag = gewone oefening, rustige start).
  const slots: Slot[] = [];
  const reviews: Slot[] = due.map((c) => ({ kind: 'herhaling', cardId: c.id, topicId: c.topicId, level: c.level, seed: c.seed }));
  let ri = 0;
  for (let i = 0; i < practice.length; i++) {
    slots.push(practice[i]);
    if (i % 2 === 1 && ri < reviews.length) slots.push(reviews[ri++]);
  }
  while (ri < reviews.length) slots.push(reviews[ri++]);
  return { minutes, target, slots: slots.slice(0, Math.max(target, slots.length)) };
}

/** Na een misser: meteen een gelijkaardige oefening van hetzelfde onderwerp (eenmaal per vraag). */
export function insertRetry(slots: Slot[], index: number, topicId: string, seed: number): Slot[] {
  const nextSlot = slots[index + 1];
  if (nextSlot && nextSlot.topicId === topicId && nextSlot.kind === 'oefenen') return slots;
  return [...slots.slice(0, index + 1), { kind: 'oefenen', topicId, seed: hashString(`retry:${seed}:${index}`) }, ...slots.slice(index + 1)];
}

/** Is de gekozen tijd om? Bij "geen tijdsgrens" (comfort.noTimers) nooit. */
export function timeIsUp(startMs: number, nowMs: number, minutes: SessionMinutes, noTimers = false): boolean {
  return !noTimers && nowMs - startMs >= minutes * 60_000;
}

/** Stopt de sessie na deze oefening? Ofwel alle oefeningen gedaan, ofwel tijd om (de huidige vraag mag eerst af). */
export function sessionFinished(o: { index: number; slots: number; timeUp: boolean }): boolean {
  return o.index + 1 >= o.slots || o.timeUp;
}

export function logSession(state: LearnerState, log: SessionLog): LearnerState {
  if (state.sessions.some((s) => s.id === log.id)) return state;
  return { ...state, sessions: [...state.sessions, log].slice(-MAX_SESSIONS) };
}

/**
 * Beloningen voor een sessie, met idempotente ids (zie leeravontuur-gamification):
 * XP voor inzet (2 per oefening, min. 5) per sessie; munten één keer per dag.
 */
export function sessionAwards(childId: string, sessionId: string, day: string, items: number, at: string) {
  if (items <= 0) return [];
  return [
    { id: `sessie:${childId}:${sessionId}`, childId, kind: 'xp' as const, amount: Math.max(5, items * 2), reason: 'Oefensessie', at },
    { id: `sessiecoins:${childId}:${day}`, childId, kind: 'coins' as const, amount: 5, reason: 'Oefensessie', at }
  ];
}

// ---------- Pogingen voor statistiek (ouderportaal, missies, rapporten) ----------
/** Lesid van een sessiepoging: `sessie:<sessie-id>`. Geen echte les (geen resultaat, geen lesbeloning). */
export const SESSION_LESSON_PREFIX = 'sessie:';
export const sessionLessonId = (sessionId: string) => `${SESSION_LESSON_PREFIX}${sessionId}`;
export const isSessionAttempt = (a: { lessonId?: string }) => !!a.lessonId?.startsWith(SESSION_LESSON_PREFIX);

/** Vraag-id van een sessie-oefening: herleidbaar (onderwerp, niveau, seed), zodat de ouder de vraag kan terugzien. */
export const sessionQuestionId = (topicId: string, level: number, seed: number) => `sessie:${topicId}:n${level}:${seed >>> 0}`;
export function parseSessionQuestionId(id: string): { topicId: string; level: number; seed: number } | null {
  const m = /^sessie:([a-z0-9-]+):n(\d+):(\d+)$/.exec(id);
  return m ? { topicId: m[1], level: Number(m[2]), seed: Number(m[3]) } : null;
}

/**
 * Eén afgehandelde sessie-oefening als gewone Attempt (zelfde velden en categorieën
 * als in de LessonPlayer: eerste / poging / hulp / fout via attemptCategory).
 * Vaste id per sessie en plaats in de sessie: opnieuw bewaren overschrijft, nooit dubbel.
 */
export function sessionAttempt(o: {
  childId: string; sessionId: string; index: number; topic: Pick<TopicInfo, 'id' | 'subject'>; level: number; seed: number;
  q: Pick<Question, 'subject' | 'goal'>; correct: boolean; tries: number; helpUsed: boolean; ms: number; at: string;
}): Attempt {
  return {
    id: `${o.childId}:${sessionLessonId(o.sessionId)}:${o.index}`,
    childId: o.childId,
    lessonId: sessionLessonId(o.sessionId),
    questionId: sessionQuestionId(o.topic.id, o.level, o.seed),
    subject: o.q.subject,
    goal: o.q.goal || o.topic.id,
    correct: o.correct,
    firstTry: o.correct && o.tries === 1 && !o.helpUsed,
    hintsUsed: o.helpUsed ? 1 : 0,
    tries: o.tries,
    ms: Math.max(0, Math.round(o.ms)),
    at: o.at
  };
}

/** Korte overzichten per onderwerp voor de ouder (geen labels over het kind). */
export function topicOverview(state: LearnerState): { id: string; label: string; level: number; mastery: number; attempts: number; dueCards: number }[] {
  return Object.values(state.topics)
    .filter((t) => t.attempts > 0)
    .map((t) => ({ id: t.id, label: t.label, level: t.level, mastery: t.mastery, attempts: t.attempts, dueCards: state.cards.filter((c) => c.topicId === t.id).length }))
    .sort((a, b) => a.mastery - b.mastery);
}
