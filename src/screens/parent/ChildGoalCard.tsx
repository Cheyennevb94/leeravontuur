// Kinderscherm: dagdoel (positief, zonder druk of timer) en "Oefeningen van thuis"
// die een ouder in het ouderportaal maakte. Enkel lezen; niets wordt hier bewaard.
import { useEffect, useState } from 'react';
import { House, Sparkles } from 'lucide-react';
import { useApp } from '../../app/AppContext';
import * as repo from '../../db/repo';
import { getDailyGoal, listCustomExercises } from '../../homework/portalRepo';
import { customLesson, dailyGoalProgress, type CustomExercise, type DailyGoal } from '../../domain/parentPortal';
import type { Attempt, ChildProfile, LessonResult } from '../../domain/types';
import { Meter } from '../../components/ui';

export function ChildGoalCard({ child, results }: { child: ChildProfile; results: LessonResult[] }) {
  const { go } = useApp();
  const [st, setSt] = useState<{ goal: DailyGoal; attempts: Attempt[]; custom: CustomExercise[] } | null>(null);
  useEffect(() => {
    let live = true;
    Promise.all([getDailyGoal(child.id), repo.byChild('attempts', child.id), listCustomExercises(child.id)])
      .then(([goal, attempts, custom]) => { if (live) setSt({ goal, attempts, custom }); })
      .catch(() => undefined);
    return () => { live = false; };
  }, [child.id, results]);
  if (!st) return null;
  const p = dailyGoalProgress(st.goal, child.dailyMinutesGoal, st.attempts, results);
  const lesson = customLesson(st.custom, child);
  return (
    <section className="mt-6 grid gap-3" aria-label="Dagdoel" data-testid="dagdoel-kind">
      <div className="grid gap-2">
        <p className="flex items-center gap-2 text-sm font-bold"><Sparkles aria-hidden size={16} /> {p.childText}</p>
        <div className="max-w-sm"><Meter value={p.ratio} label="Mijn dagdoel" /></div>
      </div>
      {lesson && (
        <button type="button" className="tile dash-chip justify-self-start" onClick={() => go({ name: 'lesson', lesson })}>
          <House aria-hidden className="tile-icon" /> Oefeningen van thuis ({lesson.questions.length})
        </button>
      )}
    </section>
  );
}
