import { useEffect, useMemo, useRef, useState } from 'react';
import { Footprints, Lightbulb, ListChecks, Repeat, Rocket, Sparkles, Shuffle, Star } from 'lucide-react';
import { useApp } from '../app/AppContext';
import * as repo from '../db/repo';
import type { Unlock } from '../db/db';
import type { Lesson, LedgerEntry, PracticeMode, Question } from '../domain/types';
import { isCorrect } from '../content/helpers';
import { QuestionView, type Answer } from '../components/QuestionView';
import { Meter, Page, TopBar, speak } from '../components/ui';
import { uid } from '../domain/rng';
import { lessonIdOfQuestion, lessonKind } from '../content/resolve';
import { BADGES, TROPHIES } from '../domain/gamification';
import { guideFor } from '../content/guides';
import { ENCOURAGEMENTS, PRAISE, fewerOptions, similarQuestion, smallSteps } from '../content/coach';
import { MOVEMENT_BREAKS } from '../content/dutchData';
import { Lumi, LumiSays } from '../components/art/Lumi';
import { Celebration } from '../components/Celebration';
import { sanitizeSupport, shortInstruction } from '../domain/support';
import { resetSupportUses, supportUsesNow, noteSupport } from '../support/store';
import { MathAids } from '../support/MathAids';
import { clearPause, loadPause, savePause } from '../support/lessonPause';

type Tired = 'fris' | 'beetje-moe' | 'moe';
type Help = 'tip' | 'stappen' | 'minder' | 'voorbeeld';
const MAX_TRIES = 3;
const MODES: { id: PracticeMode; label: string; emoji: string; uitleg: string }[] = [
  { id: 'rustig', label: 'Rustig', emoji: '🐢', uitleg: '4 vragen, tip meteen zichtbaar' },
  { id: 'normaal', label: 'Normaal', emoji: '🚶', uitleg: '6 vragen' },
  { id: 'uitdaging', label: 'Extra uitdaging', emoji: '🚀', uitleg: '6 vragen + 2 bonusvragen' }
];

export function LessonPlayer({ lesson }: { lesson: Lesson }) {
  const { child, go, refreshBalance } = useApp();
  // Deel 4: persoonlijke leerondersteuning (alles standaard uit).
  const sup = useMemo(() => sanitizeSupport(child?.support), [child?.support]);
  // Gepauzeerde les ("pauze en later verder"): enkel de plaats in de les, lokaal.
  const [paused, setPaused] = useState(() => (child ? loadPause(child.id, lesson.id) : null));
  const [sessionId, setSessionId] = useState(() => uid());
  const [tired, setTired] = useState<Tired | null>(null);
  const [mode, setMode] = useState<PracticeMode>(sup.focus.shortExercises ? 'rustig' : child?.practiceMode ?? 'normaal');
  const [moveBreak, setMoveBreak] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [moreInfo, setMoreInfo] = useState(false);
  const [started, setStarted] = useState(false);
  const [i, setI] = useState(0);
  const [value, setValue] = useState<Answer>(null);
  const [tries, setTries] = useState(0);
  const [help, setHelp] = useState<Help[]>([]);
  const [feedback, setFeedback] = useState<'right' | 'wrong' | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [practice, setPractice] = useState<Question | null>(null);
  const [practiceFeedback, setPracticeFeedback] = useState<'right' | 'wrong' | null>(null);
  const [practiceValue, setPracticeValue] = useState<Answer>(null);
  const [revealedCount, setRevealedCount] = useState(0);
  const [pauseOffered, setPauseOffered] = useState(false);
  const [stats, setStats] = useState({ first: 0, retry: 0, hint: 0 });
  const [bonusRight, setBonusRight] = useState(0);
  const [saveError, setSaveError] = useState(false);
  const [done, setDone] = useState<{ awarded: LedgerEntry[]; unlocks: Unlock[] } | null>(null);
  const startedAt = useRef(Date.now());
  const qStarted = useRef(Date.now());
  const saved = useRef(false);

  const isReview = lessonKind(lesson.id) === 'herhaling';
  const guide = useMemo(() => (isReview ? null : guideFor(lesson.goals[0] ?? '', child?.grade ?? 2)), [lesson, isReview, child?.grade]);
  const graded: Question[] = useMemo(() => (mode === 'rustig' ? lesson.questions.slice(0, 4) : lesson.questions), [lesson, mode]);
  // Bonusvragen bij "extra uitdaging": nieuwe oefeningen, tellen niet mee in statistieken of herhaling.
  const bonus: Question[] = useMemo(() => {
    if (mode !== 'uitdaging') return [];
    const out: Question[] = [];
    for (let k = 0; k < lesson.questions.length && out.length < 2; k++) {
      const base = lesson.questions[lesson.questions.length - 1 - k];
      const s = similarQuestion({ ...base, difficulty: 3 }, 100 + k, child?.grade ?? 2, child?.arabicLevel ?? 0);
      if (s) out.push({ ...s, id: `${base.id}-bonus-${k}` });
    }
    return out;
  }, [lesson, mode, child?.grade, child?.arabicLevel]);
  const questions = useMemo(() => [...graded, ...bonus], [graded, bonus]);
  const isBonus = i >= graded.length;
  const q = questions[i];
  const tipAlways = mode === 'rustig';
  // Hulp = hulp die het kind zelf koos (tip, stappen, minder keuzes, voorbeeld).
  // De tip die in de rustige stand standaard openstaat telt niet als hulp: anders
  // zou elke rustige les (ook bij vermoeidheid) als 'met hulp' en 'moeilijk' verschijnen.

  useEffect(() => {
    qStarted.current = Date.now();
    setValue(q?.kind === 'clock' ? { h: 12, m: 0 } : null);
    setTries(0);
    setHelp([]);
    setFeedback(null);
    setRevealed(false);
    setPractice(null);
    setPracticeFeedback(null);
    setHelpOpen(false);
    resetSupportUses();
  }, [i, q?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const shownQ: Question = useMemo(() => {
    if (!q) return q;
    if (help.includes('minder')) {
      const fewer = fewerOptions(q, 1);
      if (fewer && (q.kind === 'choice' || q.kind === 'listen')) return { ...q, options: fewer };
    }
    return q;
  }, [q, help]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!child) return null;
  const back = () => go(lesson.subject === 'arabisch' ? { name: 'arabic' } : { name: 'home' });

  const helpUsed = help.length > 0;

  function addHelp(h: Help) {
    setHelp((cur) => (cur.includes(h) ? cur : [...cur, h]));
    if (h === 'minder' && Array.isArray(value)) return;
    if (h === 'minder') setValue(null);
  }

  async function record(correct: boolean, nextTries: number, firstTry: boolean) {
    if (isBonus) return;
    await repo.recordAttempt({
      id: `${child!.id}:${lesson.id}:${q.id}:${sessionId}`, childId: child!.id,
      lessonId: isReview ? lessonIdOfQuestion(q.id) : lesson.id,
      questionId: q.id, subject: q.subject, goal: q.goal, correct, firstTry,
      hintsUsed: help.length, tries: nextTries, ms: Date.now() - qStarted.current, at: new Date().toISOString(),
      // Deel 4: gebruikte ondersteuning, enkel ter info (telt niet mee voor XP, munten of juist/fout).
      ...(() => { const u = supportUsesNow(); return u.length ? { support: u } : {}; })()
    });
  }

  async function check() {
    if (!q || value === null || value === '') return;
    const ok = isCorrect(q, value);
    const nextTries = tries + 1;
    setTries(nextTries);
    if (ok) {
      setFeedback('right');
      const firstTry = nextTries === 1 && !helpUsed;
      if (isBonus) setBonusRight((b) => b + 1);
      else setStats((s) => (firstTry ? { ...s, first: s.first + 1 } : helpUsed ? { ...s, hint: s.hint + 1 } : { ...s, retry: s.retry + 1 }));
      if (child!.a11y.readAloud) speak(PRAISE[(i + nextTries) % PRAISE.length]);
      await record(true, nextTries, firstTry);
    } else {
      setFeedback('wrong');
      if (nextTries >= MAX_TRIES) {
        setRevealed(true);
        const rc = revealedCount + 1;
        setRevealedCount(rc);
        if (rc >= 2 && !pauseOffered) setPauseOffered(true);
        await record(false, nextTries, false);
      }
    }
  }

  function startPractice() {
    const s = similarQuestion(q, tries + i + 1, child!.grade, child!.arabicLevel);
    if (s) {
      setPractice(s);
      setPracticeFeedback(null);
      setPracticeValue(s.kind === 'clock' ? { h: 12, m: 0 } : null);
    }
  }

  async function next() {
    if (i + 1 < questions.length) {
      // Deel 4: korte beweegpauze na elke 3 vragen (als de ouder dat aanzette). Overslaan mag.
      if (sup.focus.movementBreaks && (i + 1) % 3 === 0) setMoveBreak(true);
      setI(i + 1);
      return;
    }
    if (saved.current) return;
    saved.current = true;
    let res: Awaited<ReturnType<typeof repo.saveResult>>;
    try {
      res = await repo.saveResult(
      {
        id: `${child!.id}:${lesson.id}:${sessionId}`, childId: child!.id, lessonId: lesson.id, subject: lesson.subject, sessionId,
        correctFirstTry: stats.first, correctAfterRetry: stats.retry, correctAfterHint: stats.hint, total: graded.length, mode,
        seconds: Math.round((Date.now() - startedAt.current) / 1000), tiredness: tired ?? undefined, at: new Date().toISOString()
      },
      { challengeBonus: mode === 'uitdaging' && bonus.length > 0 && bonusRight > 0 }
      );
    } catch {
      saved.current = false;
      setSaveError(true);
      return;
    }
    setSaveError(false);
    clearPause(child!.id, lesson.id);
    await refreshBalance();
    setDone({ awarded: res.awarded, unlocks: res.newUnlocks });
  }

  // ---------- Startscherm: uitleg, gevoel en modus ----------
  if (!started) {
    return (
      <>
        <TopBar title={lesson.title} onBack={back} />
        <Page>
          <div className="mx-auto grid max-w-2xl gap-4">
            <LumiSays mood="zwaait">{lesson.intro}</LumiSays>
            {paused && (
              <section className="card grid gap-3" aria-labelledby="pauze-h" data-testid="les-hervatten">
                <h2 id="pauze-h" className="display text-2xl">Welkom terug!</h2>
                <p className="text-lg">Je nam een pauze bij vraag {paused.i + 1}. Wil je daar verder doen?</p>
                <div className="flex flex-wrap gap-2">
                  <button className="btn" onClick={() => {
                    setSessionId(paused.sessionId); setI(paused.i); setMode(paused.mode); setTired(paused.tired ?? 'fris');
                    setStats(paused.stats); setBonusRight(paused.bonusRight); startedAt.current = Date.now(); setStarted(true);
                  }}>Verder waar ik was</button>
                  <button className="btn btn-soft" onClick={() => { clearPause(child.id, lesson.id); setPaused(null); }}>Opnieuw beginnen</button>
                </div>
              </section>
            )}
            {lesson.questions.some((x) => x.needsReview) && (
              <p className="rounded-xl bg-soft p-3 text-sm">Deze les wordt nog nagekeken door een leerkracht. Twijfel je? Vraag het aan je juf, meester of ouder.</p>
            )}
            {guide && (
              <section className="card grid gap-2" aria-labelledby="uitleg-h">
                <h2 id="uitleg-h" className="display text-2xl">Eerst even uitleg: {guide.title}</h2>
                {sup.focus.shortInstructions && !moreInfo && shortInstruction(guide.uitleg).rest
                  ? <p className="text-lg">{shortInstruction(guide.uitleg).short} <button type="button" className="btn btn-soft lv-more !min-h-11" onClick={() => setMoreInfo(true)}>Meer uitleg</button></p>
                  : <p className="text-lg">{guide.uitleg}</p>}
                <ol className="ml-6 list-decimal text-lg">{guide.voorbeeld.map((s, k) => <li key={k}>{s}</li>)}</ol>
                <p className="flex items-start gap-2 rounded-2xl bg-soft p-3"><Lightbulb aria-hidden className="shrink-0 text-accent" /> {guide.tip}</p>
              </section>
            )}
            <section className="card grid gap-3" aria-labelledby="gevoel-h">
              <h2 id="gevoel-h" className="display text-2xl">Hoe voel je je nu?</h2>
              <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Hoe voel je je?">
                {([['fris', '😀 Fris'], ['beetje-moe', '🙂 Een beetje moe'], ['moe', '😴 Moe']] as const).map(([id, label]) => (
                  <button key={id} role="radio" aria-checked={tired === id} className={`option ${tired === id ? 'ring-4 ring-primary' : ''}`}
                    onClick={() => { setTired(id); if (id === 'moe') setMode('rustig'); }}>{label}</button>
                ))}
              </div>
              {tired === 'moe' && <p className="rounded-2xl bg-soft p-3">Je bent moe. Misschien eerst even pauzeren? {MOVEMENT_BREAKS[lesson.week % MOVEMENT_BREAKS.length]} Wil je toch oefenen, dan zet ik de les op rustig.</p>}
            </section>
            <section className="card grid gap-3" aria-labelledby="modus-h">
              <h2 id="modus-h" className="display text-2xl">Hoe wil je oefenen?</h2>
              <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Oefenstand">
                {MODES.map((m) => (
                  <button key={m.id} role="radio" aria-checked={mode === m.id} className={`option text-left ${mode === m.id ? 'ring-4 ring-primary' : ''}`} onClick={() => setMode(m.id)}>
                    <span className="block text-xl font-bold">{m.emoji} {m.label}</span>
                    <span className="block text-sm">{m.uitleg}</span>
                  </button>
                ))}
              </div>
            </section>
            <button className="btn justify-self-center text-2xl" disabled={!tired} onClick={() => { startedAt.current = Date.now(); setStarted(true); }}>Start</button>
            {!tired && <p className="text-center text-sm">Kies eerst hoe je je voelt.</p>}
          </div>
        </Page>
      </>
    );
  }

  // ---------- Eindscherm ----------
  if (done) {
    const xp = done.awarded.filter((e) => e.kind === 'xp').reduce((s, e) => s + e.amount, 0);
    const coins = done.awarded.filter((e) => e.kind === 'coins').reduce((s, e) => s + e.amount, 0);
    const names = done.unlocks.map((u) => BADGES.find((b) => b.id === u.itemId) ?? TROPHIES.find((t) => t.id === u.itemId)).filter(Boolean);
    return (
      <>
        <TopBar title="Les klaar!" />
        <Page>
          <div className="card pop mx-auto grid max-w-xl gap-4">
            <Celebration title={`Goed gewerkt, ${child.name}!`}>
              <ul className="celebration-stats mx-auto mt-3 grid max-w-sm gap-2 text-left text-lg">
                <li><Star aria-hidden className="text-accent" fill="currentColor" /> {stats.first} in één keer juist</li>
                <li><Repeat aria-hidden className="text-primary" /> {stats.retry} juist na nog eens proberen</li>
                <li><Lightbulb aria-hidden className="text-primary" /> {stats.hint} juist met hulp</li>
                {bonus.length > 0 && <li><Rocket aria-hidden className="text-primary" /> {bonusRight} van {bonus.length} bonusvragen juist</li>}
              </ul>
              <p className="mt-2">Elke poging telt. Zo leer je!</p>
            </Celebration>
            <p className="reward-pill mx-auto text-center text-xl font-bold">+{xp} XP{coins > 0 ? ` en +${coins} munten` : ''}</p>
            {coins === 0 && <p className="text-center text-sm">Munten krijg je één keer per les per dag. XP krijg je altijd.</p>}
            {names.length > 0 && (
              <div className="rounded-2xl bg-soft p-3">
                <p className="font-bold">Nieuw verdiend:</p>
                <ul>{names.map((b) => <li key={b!.id}>{b!.emoji} {b!.title}</li>)}</ul>
              </div>
            )}
            {lesson.creative && <p className="rounded-2xl border-2 border-dashed p-3">Extra opdracht: {lesson.creative}</p>}
            {tired !== 'fris' && <p>Tijd voor een pauze? {MOVEMENT_BREAKS[(lesson.week + 3) % MOVEMENT_BREAKS.length]}</p>}
            <button className="btn justify-self-center" onClick={back}>Verder</button>
          </div>
        </Page>
      </>
    );
  }

  const pauseLesson = () => {
    savePause(child.id, lesson.id, { sessionId, i: feedback === 'right' || revealed ? Math.min(i + 1, questions.length - 1) : i, mode, tired: tired ?? undefined, stats, bonusRight });
    back();
  };

  // Deel 4: beweegpauze tussen de vragen.
  if (moveBreak) {
    return (
      <>
        <TopBar title={lesson.title} onBack={back} />
        <Page>
          <div className="card mx-auto grid max-w-xl gap-4 text-center" data-testid="beweegpauze">
            <h2 className="display text-3xl">Even bewegen! 🤸</h2>
            <p className="text-xl">{MOVEMENT_BREAKS[(i + lesson.week) % MOVEMENT_BREAKS.length]}</p>
            <p>Klaar? Dan gaan we rustig verder.</p>
            <div className="flex flex-wrap justify-center gap-2">
              <button className="btn" autoFocus onClick={() => { noteSupport('beweegpauze'); setMoveBreak(false); }}>Verder oefenen</button>
              {sup.comfort.pauseButton && <button className="btn btn-soft" onClick={() => { setMoveBreak(false); pauseLesson(); }}>Later verder</button>}
            </div>
          </div>
        </Page>
      </>
    );
  }

  // Stap voor stap (rekenhulp van de ouder) staat meteen open en telt niet als gekozen hulp.
  const autoSteps = sup.math.stepByStep && q.subject === 'rekenen';
  const steps = help.includes('stappen') || autoSteps ? smallSteps(q) : [];
  const canFewer = (q.kind === 'choice' || q.kind === 'listen') && q.options.length > 2;
  const open = feedback !== 'right' && !revealed;

  return (
    <>
      <TopBar title={lesson.title} onBack={back} right={<span className="whitespace-nowrap rounded-full bg-surface px-3 py-1 font-bold" aria-live="polite">{isBonus ? `Bonus ${i - graded.length + 1}` : `${i + 1} / ${graded.length}`}</span>} />
      <Page>
        <div className="mb-4"><Meter value={i / questions.length} label="Voortgang in de les" /></div>
        <div className="card grid gap-5" dir="ltr">
          {isBonus && <p className="rounded-2xl bg-soft p-2 text-center font-bold">🚀 Bonusvraag: extra uitdaging</p>}
          <QuestionView q={shownQ} value={value} onChange={(v) => { setValue(v); if (feedback === 'wrong' && !revealed) setFeedback(null); }} feedback={feedback} readAloud={child.a11y.readAloud} />
          {open && <MathAids q={shownQ} m={sup.math} />}

          {open && (help.includes('tip') || tipAlways) && (
            <p className="flex items-start gap-2 rounded-2xl bg-soft p-3 text-lg" role="status"><Lightbulb aria-hidden className="shrink-0 text-accent" /> Tip: {q.hint}</p>
          )}
          {open && steps.length > 0 && (
            <div className="rounded-2xl bg-soft p-3 text-lg">
              <p className="font-bold">Kleine stappen:</p>
              <ol className="ml-6 list-decimal">{steps.map((s, k) => <li key={k}>{s}</li>)}</ol>
            </div>
          )}
          {open && help.includes('voorbeeld') && guide && (
            <div className="rounded-2xl bg-soft p-3 text-lg">
              <p className="font-bold">Voorbeeld:</p>
              <ol className="ml-6 list-decimal">{guide.voorbeeld.map((s, k) => <li key={k}>{s}</li>)}</ol>
            </div>
          )}
          {saveError && <p role="alert" className="rounded-2xl border-2 p-3 font-bold">Bewaren lukte niet. Probeer nog eens op Klaar te tikken. Je antwoorden zijn niet weg.</p>}
          <div role="status">{feedback === 'wrong' && !revealed && (
            <LumiSays mood="denkt" size={56}>{ENCOURAGEMENTS[(tries + i) % ENCOURAGEMENTS.length]}{sup.comfort.positiveFeedback ? ' Je mag het rustig nog eens proberen.' : ` Je hebt nog ${MAX_TRIES - tries} ${MAX_TRIES - tries === 1 ? 'poging' : 'pogingen'}.`}</LumiSays>
          )}</div>
          {revealed && (
            <div className="rounded-2xl border-2 border-dashed p-3 text-lg" role="status">
              <p className="font-bold">Zo zit het:</p>
              <p>{q.explain}</p>
              {!isBonus && <p className="mt-1 text-base">Deze vraag komt later nog eens terug om te oefenen.</p>}
            </div>
          )}
          {feedback === 'right' && (
            <div className="pop flex items-center gap-3" role="status">
              <Lumi mood="juicht" size={56} />
              <p className="text-xl font-bold">{PRAISE[(i + tries) % PRAISE.length]} {q.explain}</p>
            </div>
          )}

          {revealed && practice && (
            <div className="grid gap-3 rounded-2xl border-2 p-3">
              <p className="font-bold">Oefen een gelijkaardige vraag (telt niet mee):</p>
              <QuestionView q={practice} value={practiceValue} onChange={(v) => { setPracticeValue(v); setPracticeFeedback(null); }} feedback={practiceFeedback} readAloud={child.a11y.readAloud} />
              {practiceFeedback === 'right' && <p className="font-bold" role="status">Ja! Nu snap je het. {practice.explain}</p>}
              {practiceFeedback === 'wrong' && <p role="status">Nog niet. Tip: {practice.hint}</p>}
              <button className="btn btn-soft justify-self-end" disabled={practiceValue === null || practiceValue === ''}
                onClick={() => setPracticeFeedback(isCorrect(practice, practiceValue!) ? 'right' : 'wrong')}>Controleer oefening</button>
            </div>
          )}

          {revealed && pauseOffered && revealedCount === 2 && (
            <LumiSays mood="rustig" size={56}>
              Dit is best moeilijk vandaag. Even pauzeren mag altijd. {MOVEMENT_BREAKS[(i + lesson.week) % MOVEMENT_BREAKS.length]}
              <span className="mt-2 flex flex-wrap gap-2">
                <button className="btn btn-soft" onClick={back}>Pauze nemen</button>
                <button className="btn btn-soft" onClick={() => setRevealedCount(3)}>Verder oefenen</button>
              </span>
            </LumiSays>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3">
            {sup.comfort.pauseButton && <button className="btn btn-soft" onClick={pauseLesson}>⏸️ Pauze, later verder</button>}
            {open && sup.focus.oneAtATime && !helpOpen && (
              <button className="btn btn-soft mr-auto" onClick={() => setHelpOpen(true)}><Lightbulb aria-hidden /> Ik wil hulp</button>
            )}
            {open && (!sup.focus.oneAtATime || helpOpen) && (
              <div className="mr-auto flex flex-wrap gap-2" aria-label="Hulp van Lumi">
                {!tipAlways && !help.includes('tip') && <button className="btn btn-soft" onClick={() => addHelp('tip')}><Lightbulb aria-hidden /> Tip</button>}
                {!help.includes('stappen') && !autoSteps && <button className="btn btn-soft" onClick={() => addHelp('stappen')}><Footprints aria-hidden /> Kleine stappen</button>}
                {canFewer && !help.includes('minder') && <button className="btn btn-soft" onClick={() => addHelp('minder')}><ListChecks aria-hidden /> Minder keuzes</button>}
                {guide && !help.includes('voorbeeld') && <button className="btn btn-soft" onClick={() => addHelp('voorbeeld')}><Sparkles aria-hidden /> Voorbeeld</button>}
              </div>
            )}
            {revealed && !practice && <button className="btn btn-soft" onClick={startPractice}><Shuffle aria-hidden /> Oefen een gelijkaardige vraag</button>}
            {feedback === 'right' || revealed ? (
              <button className="btn" onClick={next} autoFocus>{i + 1 < questions.length ? 'Volgende' : 'Klaar'}</button>
            ) : (
              <button className="btn" onClick={check} disabled={value === null || value === '' || (Array.isArray(value) && value.length === 0)}>Controleer</button>
            )}
          </div>
        </div>
      </Page>
    </>
  );
}
