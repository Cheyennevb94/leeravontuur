// Dagelijkse oefensessie (5, 10, 15 of 20 minuten) met de persoonlijke leermotor.
// - Het kind kiest de lengte. De sessie mengt herhaling van eerdere fouten met
//   de huidige leerstof (domain/learner.ts › planSession).
// - Geen aftelklok: bovenaan staat enkel hoeveel oefeningen al gedaan zijn.
//   Is de gekozen tijd om, dan mag het kind de huidige vraag rustig afmaken.
// - Moeilijk? Andere uitleg, visuele hulp, eenvoudiger vragen en meteen een
//   nieuwe kans. Lukt het? Stapje voor stapje moeilijker.
// - Alles blijft lokaal (IndexedDB: leermotor in 'meta', elke afgehandelde oefening
//   ook als gewone Attempt in 'attempts' voor ouderportaal, missies en rapporten); geen netwerk.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Clock3, Footprints, Lightbulb, Sparkles, Star, TrendingDown, TrendingUp } from 'lucide-react';
import { useApp } from '../../app/AppContext';
import { Meter, Page, TopBar, speak } from '../../components/ui';
import { QuestionView, type Answer } from '../../components/QuestionView';
import { Lumi, LumiSays } from '../../components/art/Lumi';
import { isCorrect } from '../../content/helpers';
import { guideFor } from '../../content/guides';
import { PRAISE, smallSteps } from '../../content/coach';
import { sessionSource } from '../../content/itemSource';
import { localDay } from '../../domain/dates';
import { hashString, uid } from '../../domain/rng';
import { sanitizeSupport, shortInstruction, type MathSupport } from '../../domain/support';
import type { Grade, Question } from '../../domain/types';
import {
  SESSION_LENGTHS, emptyLearner, insertRetry, itemsForMinutes, levelFor, logSession, planSession, recordAnswer, sessionAttempt, sessionFinished, timeIsUp,
  type Adaptation, type ExplainStyle, type ItemSource, type LearnerState, type SessionMinutes, type Slot, type TopicInfo
} from '../../domain/learner';
import { loadLearnerWithLessons, rewardSession, saveLearner } from '../../db/learnerRepo';
import { recordAttempt } from '../../db/repo';
import { MathAids } from '../../support/MathAids';
import { ReadableText } from '../../support/ReadableText';

const MAX_TRIES = 2;
const ALL_AIDS: MathSupport = { numberLine: true, blocks: true, timesTables: true, fractions: true, clock: true, money: true, stepByStep: false };
const EXPLAIN_TITLE: Record<ExplainStyle, string> = { uitleg: 'Lumi legt het uit', voorbeeld: 'Kijk naar een voorbeeld', stappen: 'In kleine stappen', prent: 'Met een prent' };

interface Current { slot: Slot; topic: TopicInfo; level: number; q: Question }

/** Uitleg die bij een misser getoond wordt; telkens een andere vorm. */
function Explanation({ style, q, grade, short }: { style: ExplainStyle; q: Question; grade: number; short: boolean }) {
  const guide = guideFor(q.goal, grade as Grade);
  const [more, setMore] = useState(false);
  let body: React.ReactNode;
  if (style === 'uitleg') {
    const s = shortInstruction(guide.uitleg);
    body = (
      <>
        <ReadableText text={short && !more ? s.short : guide.uitleg} className="text-lg" />
        {short && s.rest && !more && <button type="button" className="btn btn-soft lv-more justify-self-start" onClick={() => setMore(true)}>Meer uitleg</button>}
      </>
    );
  } else if (style === 'voorbeeld') {
    body = <ol className="ml-6 list-decimal text-lg">{guide.voorbeeld.map((v, k) => <li key={k}><ReadableText as="span" text={v} /></li>)}</ol>;
  } else if (style === 'stappen') {
    const steps = smallSteps(q);
    body = steps.length ? <ol className="ml-6 list-decimal text-lg">{steps.map((v, k) => <li key={k}><ReadableText as="span" text={v} /></li>)}</ol> : <ReadableText text={guide.tip} className="text-lg" />;
  } else {
    body = (
      <>
        {q.visual && !q.visual.includes(':') && <p className="q-visual text-center text-6xl" aria-hidden>{q.visual}</p>}
        <MathAids q={q} m={ALL_AIDS} />
        <ReadableText text={guide.tip} className="text-lg" />
      </>
    );
  }
  return (
    <section className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2 rounded-2xl bg-soft p-3" aria-label={EXPLAIN_TITLE[style]} data-testid="sessie-uitleg" data-stijl={style}>
      <p className="flex items-center gap-2 font-bold"><Sparkles aria-hidden size={18} className="text-accent" /> {EXPLAIN_TITLE[style]}</p>
      {body}
    </section>
  );
}

export function DailySession({ source = sessionSource }: { source?: ItemSource }) {
  const { child, go, refreshBalance } = useApp();
  const sup = useMemo(() => sanitizeSupport(child?.support), [child?.support]);
  const [phase, setPhase] = useState<'kies' | 'bezig' | 'klaar'>('kies');
  const [sessionId] = useState(() => uid());
  const [minutes, setMinutes] = useState<SessionMinutes>(sup.comfort.shorterSessions ? 5 : 10);
  const [learner, setLearner] = useState<LearnerState>(emptyLearner());
  const [loaded, setLoaded] = useState(false);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [target, setTarget] = useState(0);
  const [index, setIndex] = useState(0);
  const [value, setValue] = useState<Answer>(null);
  const [tries, setTries] = useState(0);
  const [helpUsed, setHelpUsed] = useState(false);
  const [feedback, setFeedback] = useState<'right' | 'wrong' | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [adapt, setAdapt] = useState<(Adaptation & { topicId: string }) | null>(null);
  const [explainNow, setExplainNow] = useState<{ topicId: string; style: ExplainStyle } | null>(null);
  const [timeUp, setTimeUp] = useState(false);
  const [stats, setStats] = useState({ items: 0, firstTry: 0, reviewed: 0 });
  const [reward, setReward] = useState<{ xp: number; coins: number } | null>(null);
  const startedAt = useRef(0);
  const qStarted = useRef(0);
  const finishing = useRef(false);
  const today = localDay();
  const topics = useMemo(() => (child ? source.topics(child.grade, new Date()) : []), [child, source]);

  useEffect(() => {
    if (!child) return;
    loadLearnerWithLessons(child.id, topics).then((s) => { setLearner(s); setLoaded(true); }).catch(() => setLoaded(true));
  }, [child?.id, topics]); // eslint-disable-line react-hooks/exhaustive-deps

  // Zachte tijdsgrens: geen zichtbare klok; enkel een melding als de tijd om is.
  useEffect(() => {
    if (phase !== 'bezig' || timeUp) return;
    const t = setInterval(() => { if (timeIsUp(startedAt.current, Date.now(), minutes, sup.comfort.noTimers)) setTimeUp(true); }, 2000);
    return () => clearInterval(t);
  }, [phase, timeUp, minutes, sup.comfort.noTimers]);

  const current: Current | null = useMemo(() => {
    if (phase !== 'bezig' || !child) return null;
    for (let i = index; i < slots.length; i++) {
      const slot = slots[i];
      const topic = topics.find((t) => t.id === slot.topicId) ?? (learner.topics[slot.topicId] ? { id: slot.topicId, subject: learner.topics[slot.topicId].subject, label: learner.topics[slot.topicId].label } : null);
      if (!topic) continue;
      const level = slot.kind === 'herhaling' ? slot.level : levelFor(learner, slot.topicId, source, new Date());
      const q = source.item(slot.topicId, level, slot.seed);
      if (q) return { slot, topic, level, q };
    }
    return null;
    // Het niveau wordt bepaald zodra de vraag verschijnt; een aanpassing geldt voor de volgende vraag
    // (daarom niet opnieuw berekenen als de toestand of de lijst tijdens deze vraag verandert).
  }, [phase, index]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setValue(current?.q.kind === 'clock' ? { h: 12, m: 0 } : null);
    setTries(0); setHelpUsed(false); setFeedback(null); setRevealed(false);
    qStarted.current = Date.now();
  }, [current?.q.id, index]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!child) return null;
  const back = () => go({ name: 'home' });

  function start(m: SessionMinutes) {
    const plan = planSession(learner, topics, m, today, hashString(sessionId));
    setMinutes(m);
    setSlots(plan.slots);
    setTarget(plan.target);
    setIndex(0);
    startedAt.current = Date.now();
    setPhase('bezig');
  }

  async function finish(st = stats, state = learner) {
    if (finishing.current) return;
    finishing.current = true;
    const next = logSession(state, { id: sessionId, day: today, minutes, items: st.items, firstTry: st.firstTry, reviewed: st.reviewed });
    setLearner(next);
    setPhase('klaar');
    try {
      await saveLearner(child!.id, next);
      setReward(await rewardSession(child!.id, sessionId, today, st.items));
      await refreshBalance();
    } catch { setReward({ xp: 0, coins: 0 }); }
  }

  async function settle(correct: boolean, nextTries: number) {
    if (!current) return;
    const firstTry = correct && nextTries === 1 && !helpUsed;
    const r = recordAnswer(learner, {
      topic: current.topic, level: current.level, seed: current.slot.seed, correct, firstTry, helpUsed,
      cardId: current.slot.kind === 'herhaling' ? current.slot.cardId : undefined
    }, source.levels, today);
    setLearner(r.state);
    setAdapt({ ...r.adapt, topicId: current.topic.id });
    setStats((s) => ({ items: s.items + 1, firstTry: s.firstTry + (firstTry ? 1 : 0), reviewed: s.reviewed + (current.slot.kind === 'herhaling' ? 1 : 0) }));
    if (r.adapt.retry) {
      setSlots((sl) => insertRetry(sl, slots.indexOf(current.slot), current.topic.id, current.slot.seed));
      if (r.adapt.explain) setExplainNow({ topicId: current.topic.id, style: r.adapt.explain });
    }
    // Ook als gewone poging bewaren (vaste id: sessie + plaats), zodat ouderportaal,
    // dagmissies en rapporten de sessie meetellen. Zelfde categorielogica als de lessen.
    const at = new Date().toISOString();
    await recordAttempt(sessionAttempt({
      childId: child!.id, sessionId, index: slots.indexOf(current.slot), topic: current.topic, level: current.level, seed: current.slot.seed,
      q: current.q, correct, tries: nextTries, helpUsed, ms: Date.now() - qStarted.current, at
    }), { review: false }).catch(() => undefined);
    await saveLearner(child!.id, r.state).catch(() => undefined);
  }

  async function check() {
    if (!current || value === null || value === '') return;
    const ok = isCorrect(current.q, value);
    const n = tries + 1;
    setTries(n);
    if (ok) {
      setFeedback('right');
      if (child!.a11y.readAloud) speak(PRAISE[(index + n) % PRAISE.length]);
      await settle(true, n);
    } else {
      setFeedback('wrong');
      if (n >= MAX_TRIES) { setRevealed(true); await settle(false, n); }
    }
  }

  function nextItem() {
    if (!current) return void finish();
    const at = slots.indexOf(current.slot);
    if (sessionFinished({ index: at, slots: slots.length, timeUp })) return void finish();
    // Uitleg blijft staan bij de nieuwe kans van hetzelfde onderwerp, daarna weg.
    const nextTopic = slots[at + 1]?.topicId;
    if (explainNow && nextTopic !== explainNow.topicId) setExplainNow(null);
    if (adapt && nextTopic !== adapt.topicId) setAdapt(null);
    setIndex(at + 1);
  }

  // ---------- Kiezen ----------
  if (phase === 'kies') {
    return (
      <>
        <TopBar title="Mijn oefensessie" onBack={back} />
        <Page>
          <div className="mx-auto grid max-w-2xl gap-4">
            <LumiSays mood="zwaait">Hoelang wil je vandaag oefenen? Ik kies oefeningen die bij jou passen. Er is geen klok die aftelt.</LumiSays>
            <div className="grid gap-3 sm:grid-cols-2" role="group" aria-label="Lengte van de sessie">
              {SESSION_LENGTHS.map((m) => (
                <button key={m} type="button" className="option text-left" disabled={!loaded || topics.length === 0} onClick={() => start(m)} data-testid={`sessie-${m}`}>
                  <span className="flex items-center gap-2 text-2xl font-bold"><Clock3 aria-hidden /> {m} minuten</span>
                  <span className="block text-base">ongeveer {itemsForMinutes(m)} oefeningen</span>
                </button>
              ))}
            </div>
            {!loaded && <p>Even laden…</p>}
            {loaded && topics.length === 0 && <p className="card">Er zijn nu geen oefeningen voor je leerjaar. Kies een les op je startscherm.</p>}
            <p className="text-sm">Stoppen mag altijd. Wat je oefende, blijft bewaard.</p>
          </div>
        </Page>
      </>
    );
  }

  // ---------- Klaar ----------
  if (phase === 'klaar' || !current) {
    if (phase !== 'klaar') { void finish(); return null; }
    return (
      <>
        <TopBar title="Sessie klaar!" />
        <Page>
          <div className="card pop mx-auto grid max-w-xl gap-4 text-center" data-testid="sessie-klaar">
            <Lumi mood="juicht" size={96} className="mx-auto" />
            <h2 className="display text-3xl">Goed gewerkt, {child.name}!</h2>
            <ul className="mx-auto grid gap-1 text-left text-lg">
              <li><Footprints aria-hidden className="inline text-primary" /> {stats.items} oefeningen gedaan</li>
              <li><Star aria-hidden className="inline text-accent" fill="currentColor" /> {stats.firstTry} in één keer juist</li>
              {stats.reviewed > 0 && <li><Sparkles aria-hidden className="inline text-primary" /> {stats.reviewed} van vroeger opnieuw geoefend</li>}
            </ul>
            <p>Elke oefening maakt je sterker. Moeilijke oefeningen komen later nog eens terug.</p>
            {reward && reward.xp > 0 && <p className="reward-pill mx-auto text-xl font-bold" role="status">+{reward.xp} XP{reward.coins > 0 ? ` en +${reward.coins} munten` : ''}</p>}
            <button type="button" className="btn justify-self-center" onClick={back}>Verder</button>
          </div>
        </Page>
      </>
    );
  }

  // ---------- Bezig ----------
  const { q, topic } = current;
  const tState = learner.topics[topic.id];
  const showVisual = sup.focus.visualSupport || (adapt?.topicId === topic.id && adapt.visual) || (!!tState?.visual && feedback === null && tries === 0);
  const open = feedback !== 'right' && !revealed;
  const done = stats.items;
  const lastOne = timeUp || slots.indexOf(current.slot) + 1 >= slots.length;
  return (
    <>
      <TopBar title="Mijn oefensessie" onBack={back} right={<span className="whitespace-nowrap rounded-full bg-surface px-3 py-1 font-bold" aria-live="polite">{done} / {Math.max(target, done)}</span>} />
      <Page>
        <div className="mb-4"><Meter value={done / Math.max(1, target)} label="Oefeningen in deze sessie" /></div>
        {timeUp && (
          <div className="card mb-4 grid gap-2" role="status" data-testid="sessie-tijd-om">
            <p className="text-lg font-bold">Je {minutes} minuten zijn om. Maak deze oefening rustig af, daarna stoppen we.</p>
            <button type="button" className="btn btn-soft justify-self-start" onClick={() => void finish()}>Nu stoppen</button>
          </div>
        )}
        <div className="card grid grid-cols-[minmax(0,1fr)] gap-5" dir="ltr" data-testid="sessie-vraag" data-topic={topic.id} data-level={current.level} data-seed={current.slot.seed} data-kind={current.slot.kind}>
          <p className="text-sm font-bold opacity-80">{current.slot.kind === 'herhaling' ? 'Van vroeger: nog eens oefenen' : topic.label}</p>
          {adapt && adapt.topicId === topic.id && adapt.change !== 'gelijk' && open && tries === 0 && (
            <p className="flex items-center gap-2 rounded-2xl bg-soft p-3 text-lg" role="status" data-testid="sessie-aanpassing" data-change={adapt.change}>
              {adapt.change === 'makkelijker'
                ? <><TrendingDown aria-hidden className="shrink-0 text-primary" /> We oefenen even met iets eenvoudigere vragen. Zo bouw je het rustig op.</>
                : <><TrendingUp aria-hidden className="shrink-0 text-primary" /> Knap! De vragen worden een klein beetje moeilijker.</>}
            </p>
          )}
          {explainNow && explainNow.topicId === topic.id && (open || revealed) && <Explanation style={explainNow.style} q={q} grade={child.grade} short={sup.focus.shortInstructions} />}
          <QuestionView q={q} value={value} onChange={(v) => { setValue(v); if (feedback === 'wrong' && !revealed) setFeedback(null); }} feedback={feedback} readAloud={child.a11y.readAloud} />
          {open && showVisual && <MathAids q={q} m={ALL_AIDS} />}
          {open && (helpUsed || (feedback === 'wrong' && tries > 0)) && (
            <p className="flex items-start gap-2 rounded-2xl bg-soft p-3 text-lg" role="status"><Lightbulb aria-hidden className="shrink-0 text-accent" /> Tip: {q.hint}</p>
          )}
          <div role="status">{feedback === 'wrong' && !revealed && <LumiSays mood="denkt" size={56}>Nog niet helemaal. Kijk naar de tip en probeer nog eens.</LumiSays>}</div>
          {revealed && (
            <div className="rounded-2xl border-2 border-dashed p-3 text-lg" role="status">
              <p className="font-bold">Zo zit het:</p>
              <p>{q.explain}</p>
              <p className="mt-1 text-base">Geen probleem: we oefenen dit meteen nog eens op een andere manier.</p>
            </div>
          )}
          {feedback === 'right' && (
            <div className="pop flex items-center gap-3" role="status">
              <Lumi mood="juicht" size={56} />
              <p className="text-xl font-bold">{PRAISE[(index + tries) % PRAISE.length]} {q.explain}</p>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-end gap-3">
            {open && !helpUsed && feedback !== 'wrong' && <button type="button" className="btn btn-soft mr-auto" onClick={() => setHelpUsed(true)}><Lightbulb aria-hidden /> Tip</button>}
            {feedback === 'right' || revealed ? (
              <button type="button" className="btn" onClick={nextItem} autoFocus>{lastOne ? 'Klaar' : 'Volgende'}</button>
            ) : (
              <button type="button" className="btn" onClick={() => void check()} disabled={value === null || value === '' || (Array.isArray(value) && value.length === 0)}>Controleer</button>
            )}
          </div>
        </div>
      </Page>
    </>
  );
}
