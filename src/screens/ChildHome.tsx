import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Coins, Gamepad2, Gift, Moon, Repeat, Settings, Sparkles, Star, Users } from 'lucide-react';
import { useApp } from '../app/AppContext';
import * as repo from '../db/repo';
import { currentWeek, getProgram, monthGoals } from '../content/program';
import { resolveQuestion } from '../content/resolve';
import { levelForXp } from '../domain/gamification';
import { dueReviews } from '../domain/adaptive';
import type { Lesson, LessonResult, ReviewItem } from '../domain/types';
import { Avatar, Meter, Page } from '../components/ui';
import { localDay } from '../domain/dates';
import { getTheme } from '../themes/themes';

const SUBJECT_LABEL = { rekenen: 'Rekenen', nederlands: 'Nederlands', wo: 'Wereldoriëntatie', arabisch: 'Arabisch' } as const;
const SUBJECT_ICON = { rekenen: '🔢', nederlands: '📖', wo: '🌍', arabisch: '🌙' } as const;

export function ChildHome() {
  const { child, balance, go, selectChild } = useApp();
  const [results, setResults] = useState<LessonResult[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [viewWeek, setViewWeek] = useState<number | null>(null);

  useEffect(() => {
    if (!child) return;
    repo.byChild('results', child.id).then(setResults);
    repo.dueReviewItems(child.id).then(setReviews);
  }, [child]);

  const program = useMemo(() => (child ? getProgram(child.grade) : []), [child]);
  if (!child) return null;
  const nowWeek = currentWeek(child.programStart, child.pausedWeeks);
  const shownWeek = viewWeek ?? nowWeek;
  const week = program[shownWeek - 1];
  const done = new Set(results.map((r) => r.lessonId));
  const lvl = levelForXp(balance.xp);
  const theme = getTheme(child.theme);
  const today = localDay();
  const due = dueReviews(reviews, today);
  const goals = monthGoals(program);
  const weekDone = week.lessons.filter((l) => done.has(l.id)).length;
  const minutesToday = Math.round(results.filter((r) => localDay(new Date(r.at)) === today).reduce((s, r) => s + r.seconds, 0) / 60);
  const simple = child.a11y.simpleScreens;

  function startReview() {
    const questions = due
      .map((d) => resolveQuestion(d.questionId))
      .filter((q): q is NonNullable<typeof q> => !!q && (child!.arabicEnabled || q.subject !== 'arabisch'));
    if (!questions.length) return;
    const lesson: Lesson = { id: `review-${today}`, grade: child!.grade, week: 0, index: 0, subject: questions[0].subject, title: 'Herhaling van vroeger', goals: [], minutes: 5, intro: 'Deze vragen waren eerder lastig. Nu lukt het vast beter!', questions };
    go({ name: 'lesson', lesson });
  }

  return (
    <Page>
      <header className="flex flex-wrap items-center gap-4">
        <Avatar child={child} size={72} />
        <div className="min-w-48 flex-1">
          <p className="text-2xl font-bold">Hoi {child.name}! <span aria-hidden>{theme.motifs.slice(0, Math.min(theme.motifs.length, 1 + Math.floor(lvl.level / 4))).join(' ')}</span></p>
          <p>Level {lvl.level}: {lvl.name}</p>
          <Meter value={lvl.progress} label={`Voortgang naar level ${Math.min(20, lvl.level + 1)}`} />
          <p className="text-sm">{lvl.next ? `${balance.xp} van ${lvl.next} XP` : `${balance.xp} XP, hoogste level!`}</p>
        </div>
        <div className="flex items-center gap-2 rounded-2xl bg-soft px-4 py-2 text-xl font-bold" aria-label={`${balance.coins} munten`}>
          <Coins aria-hidden className="text-accent" /> {balance.coins}
        </div>
        <button className="btn btn-ghost" onClick={() => { selectChild(null); go({ name: 'pick' }); }} aria-label="Ander profiel kiezen">
          <Users aria-hidden />
        </button>
      </header>

      <section className="card mt-6" aria-labelledby="weektitle">
        <div className="flex flex-wrap items-baseline gap-2">
          <h2 id="weektitle" className="flex-1 text-2xl font-bold">
            Week {shownWeek}: {week.title}
          </h2>
          {viewWeek && viewWeek !== nowWeek && <button className="btn btn-soft !min-h-10" onClick={() => setViewWeek(null)}>Naar deze week</button>}
        </div>
        <p className="mt-1">{week.weekGoal}</p>
        <div className="mt-3 flex items-center gap-3">
          <span className="font-bold">Weekdoel</span>
          <div className="flex-1"><Meter value={weekDone / 4} label="Lessen deze week" /></div>
          <span>{weekDone}/4</span>
        </div>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {week.lessons.map((l) => (
            <li key={l.id}>
              <button className="option flex w-full items-center gap-3 text-left" onClick={() => go({ name: 'lesson', lesson: l })}>
                <span className="text-3xl" aria-hidden>{done.has(l.id) ? '✅' : SUBJECT_ICON[l.subject]}</span>
                <span className="flex-1">
                  <span className="block">{l.title}</span>
                  <span className="block text-sm font-normal">{SUBJECT_LABEL[l.subject]} · ongeveer {l.minutes} minuten</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        {due.length > 0 && (
          <button className="btn btn-soft mt-4" onClick={startReview}>
            <Repeat aria-hidden /> Herhaal {due.length} {due.length === 1 ? 'vraag' : 'vragen'} van vroeger
          </button>
        )}
      </section>

      {!simple && (
        <section className="mt-6" aria-labelledby="trailtitle">
          <h2 id="trailtitle" className="text-xl font-bold">Jouw pad door het jaar</h2>
          <p className="mb-3 text-sm">{goals[week.month - 1].goal} Gestippelde stenen zijn herhalingsweken.</p>
          <ol className="trail">
            {program.map((w) => {
              const complete = w.lessons.every((l) => done.has(l.id));
              const state = complete ? 'done' : w.week === nowWeek ? 'now' : 'todo';
              return (
                <li key={w.week}>
                  <button className="stone w-full" data-state={state} data-kind={w.kind} aria-current={w.week === nowWeek ? 'step' : undefined}
                    aria-label={`Week ${w.week}${complete ? ', klaar' : ''}${w.week === nowWeek ? ', deze week' : ''}`} onClick={() => setViewWeek(w.week)}>
                    {complete ? '★' : w.week}
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <nav className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3" aria-label="Meer">
        <button className="card flex items-center gap-3 text-lg font-bold" onClick={() => go({ name: 'games' })}><Gamepad2 aria-hidden /> Spelletjes</button>
        {child.arabicEnabled && <button className="card flex items-center gap-3 text-lg font-bold" onClick={() => go({ name: 'arabic' })}><Moon aria-hidden /> Arabisch</button>}
        <button className="card flex items-center gap-3 text-lg font-bold" onClick={() => go({ name: 'shop' })}><Gift aria-hidden /> Beloningen</button>
        <button className="card flex items-center gap-3 text-lg font-bold" onClick={() => go({ name: 'collection' })}><Star aria-hidden /> Verzameling</button>
        <button className="card flex items-center gap-3 text-lg font-bold" onClick={() => go({ name: 'settings' })}><Settings aria-hidden /> Mijn wereld</button>
        <button className="card flex items-center gap-3 text-lg font-bold" onClick={() => go({ name: 'parentGate', next: 'parent' })}><BookOpen aria-hidden /> Voor ouders</button>
      </nav>
      <p className="mt-6 flex items-center gap-2 text-sm">
        <Sparkles aria-hidden size={16} /> Vandaag {minutesToday} van {child.dailyMinutesGoal} minuten geoefend. Stoppen mag altijd, je voortgang blijft bewaard.
      </p>
    </Page>
  );
}
