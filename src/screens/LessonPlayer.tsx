import { useEffect, useMemo, useRef, useState } from 'react';
import { Lightbulb } from 'lucide-react';
import { useApp } from '../app/AppContext';
import * as repo from '../db/repo';
import type { Unlock } from '../db/db';
import type { Lesson, LedgerEntry, Question } from '../domain/types';
import { isCorrect } from '../content/helpers';
import { QuestionView, type Answer } from '../components/QuestionView';
import { Meter, Page, TopBar, speak } from '../components/ui';
import { uid } from '../domain/rng';
import { BADGES, TROPHIES } from '../domain/gamification';

type Tired = 'fris' | 'beetje-moe' | 'moe';
const PRAISE = ['Goed gedaan!', 'Super!', 'Knap gewerkt!', 'Dat klopt!', 'Prima!', 'Top!'];
const ENCOURAGE = ['Bijna! Probeer het nog eens.', 'Nog niet helemaal. Kijk naar de tip.', 'Goed geprobeerd! Nog een keer?'];

export function LessonPlayer({ lesson }: { lesson: Lesson }) {
  const { child, go, refreshBalance } = useApp();
  const sessionId = useMemo(() => uid(), []);
  const [tired, setTired] = useState<Tired | null>(null);
  const [i, setI] = useState(0);
  const [value, setValue] = useState<Answer>(null);
  const [tries, setTries] = useState(0);
  const [hints, setHints] = useState(0);
  const [feedback, setFeedback] = useState<'right' | 'wrong' | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [stats, setStats] = useState({ first: 0, afterHint: 0 });
  const [done, setDone] = useState<{ awarded: LedgerEntry[]; unlocks: Unlock[] } | null>(null);
  const started = useRef(Date.now());
  const qStarted = useRef(Date.now());
  const saved = useRef(false);

  const questions: Question[] = useMemo(() => (tired === 'moe' ? lesson.questions.slice(0, 4) : lesson.questions), [lesson, tired]);
  const q = questions[i];
  const small = tired === 'moe';

  useEffect(() => {
    qStarted.current = Date.now();
    setValue(q?.kind === 'clock' ? { h: 12, m: 0 } : null);
    setTries(0);
    setHints(0);
    setFeedback(null);
    setRevealed(false);
  }, [i, q?.id, small]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!child) return null;

  async function check() {
    if (!q || value === null || value === '') return;
    const ok = isCorrect(q, value);
    const nextTries = tries + 1;
    setTries(nextTries);
    if (ok) {
      setFeedback('right');
      const firstTry = nextTries === 1 && hints === 0;
      setStats((s) => (firstTry ? { ...s, first: s.first + 1 } : { ...s, afterHint: s.afterHint + 1 }));
      if (child!.a11y.readAloud) speak(PRAISE[(i + nextTries) % PRAISE.length]);
      await repo.recordAttempt({ id: `${child!.id}:${lesson.id}:${q.id}:${sessionId}`, childId: child!.id, lessonId: lesson.id.startsWith('review-') ? findOrigin(q.id) : lesson.id, questionId: q.id, subject: q.subject, goal: q.goal, correct: true, firstTry, hintsUsed: hints, tries: nextTries, ms: Date.now() - qStarted.current, at: new Date().toISOString() });
    } else {
      setFeedback('wrong');
      if (nextTries === 1) setHints((h) => Math.max(h, 1));
      if (nextTries >= 2) {
        setRevealed(true);
        await repo.recordAttempt({ id: `${child!.id}:${lesson.id}:${q.id}:${sessionId}`, childId: child!.id, lessonId: lesson.id.startsWith('review-') ? findOrigin(q.id) : lesson.id, questionId: q.id, subject: q.subject, goal: q.goal, correct: false, firstTry: false, hintsUsed: hints, tries: nextTries, ms: Date.now() - qStarted.current, at: new Date().toISOString() });
      }
    }
  }

  async function next() {
    if (i + 1 < questions.length) {
      setI(i + 1);
      return;
    }
    if (saved.current) return;
    saved.current = true;
    const res = await repo.saveResult({
      id: `${child!.id}:${lesson.id}:${sessionId}`, childId: child!.id, lessonId: lesson.id, subject: lesson.subject, sessionId,
      correctFirstTry: stats.first, correctAfterHint: stats.afterHint, total: questions.length,
      seconds: Math.round((Date.now() - started.current) / 1000), tiredness: tired ?? undefined, at: new Date().toISOString()
    });
    await refreshBalance();
    setDone({ awarded: res.awarded, unlocks: res.newUnlocks });
  }

  const back = () => go(lesson.subject === 'arabisch' ? { name: 'arabic' } : { name: 'home' });

  if (!tired) {
    return (
      <>
        <TopBar title={lesson.title} onBack={back} />
        <Page>
          <div className="card mx-auto grid max-w-xl gap-4 text-center">
            <p className="text-xl">{lesson.intro}</p>
            {lesson.questions.some((x) => x.needsReview) && (
              <p className="rounded-xl bg-soft p-3 text-sm">Deze les wordt nog nagekeken door een leerkracht. Twijfel je? Vraag het aan je juf, meester of ouder.</p>
            )}
            <h2 className="text-2xl font-bold">Hoe voel je je nu?</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <button className="option" onClick={() => setTired('fris')}>😀 Fris</button>
              <button className="option" onClick={() => setTired('beetje-moe')}>🙂 Een beetje moe</button>
              <button className="option" onClick={() => setTired('moe')}>😴 Moe</button>
            </div>
            <p className="text-sm">Ben je moe? Dan krijg je een kortere les met meteen een tip.</p>
          </div>
        </Page>
      </>
    );
  }

  if (done) {
    const xp = done.awarded.filter((e) => e.kind === 'xp').reduce((s, e) => s + e.amount, 0);
    const coins = done.awarded.filter((e) => e.kind === 'coins').reduce((s, e) => s + e.amount, 0);
    const names = done.unlocks.map((u) => BADGES.find((b) => b.id === u.itemId) ?? TROPHIES.find((t) => t.id === u.itemId)).filter(Boolean);
    return (
      <>
        <TopBar title="Les klaar!" />
        <Page>
          <div className="card pop mx-auto grid max-w-xl gap-4 text-center">
            <p className="text-6xl" aria-hidden>🎉</p>
            <h2 className="text-3xl font-bold">Goed gewerkt, {child.name}!</h2>
            <p className="text-xl">{stats.first} in één keer juist, {stats.afterHint} juist met hulp. Elke poging telt.</p>
            <p className="text-xl font-bold">+{xp} XP{coins > 0 ? ` · +${coins} munten` : ''}</p>
            {coins === 0 && <p className="text-sm">Munten krijg je één keer per les per dag. XP krijg je altijd.</p>}
            {names.length > 0 && (
              <div className="rounded-2xl bg-soft p-3">
                <p className="font-bold">Nieuw verdiend:</p>
                <ul>{names.map((b) => <li key={b!.id}>{b!.emoji} {b!.title}</li>)}</ul>
              </div>
            )}
            {lesson.creative && <p className="rounded-2xl border-2 border-dashed p-3">Extra opdracht: {lesson.creative}</p>}
            {tired !== 'fris' && <p>Tijd voor een pauze? Even bewegen of iets drinken doet deugd.</p>}
            <button className="btn" onClick={back}>Verder</button>
          </div>
        </Page>
      </>
    );
  }

  return (
    <>
      <TopBar title={lesson.title} onBack={back} right={<span className="font-bold" aria-live="polite">{i + 1} / {questions.length}</span>} />
      <Page>
        <div className="mb-4"><Meter value={i / questions.length} label="Voortgang in de les" /></div>
        <div className="card grid gap-5" dir="ltr">
          <QuestionView q={q} value={value} onChange={(v) => { setValue(v); if (feedback === 'wrong' && !revealed) setFeedback(null); }} feedback={feedback} readAloud={child.a11y.readAloud} />

          {(hints > 0 || small) && !revealed && feedback !== 'right' && (
            <p className="flex items-start gap-2 rounded-2xl bg-soft p-3 text-lg" role="status"><Lightbulb aria-hidden className="shrink-0 text-accent" /> Tip: {q.hint}</p>
          )}
          {feedback === 'wrong' && !revealed && <p className="text-lg font-bold" role="status">{ENCOURAGE[tries % ENCOURAGE.length]}</p>}
          {revealed && (
            <div className="rounded-2xl border-2 border-dashed p-3 text-lg" role="status">
              <p className="font-bold">Zo zit het:</p>
              <p>{q.explain}</p>
              {small || <p className="mt-1 text-base">Deze vraag komt later nog eens terug om te oefenen.</p>}
            </div>
          )}
          {feedback === 'right' && <p className="pop text-xl font-bold" role="status">{PRAISE[(i + tries) % PRAISE.length]} {q.explain}</p>}

          <div className="flex flex-wrap justify-end gap-3">
            {feedback !== 'right' && !revealed && hints === 0 && !small && <button className="btn btn-soft" onClick={() => setHints(1)}><Lightbulb aria-hidden /> Tip</button>}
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

/** Herhaalvragen horen bij hun oorspronkelijke les: g2-w03-l1-q4 → g2-w03-l1 */
function findOrigin(questionId: string) {
  return questionId.replace(/-q\d+$/, '');
}
