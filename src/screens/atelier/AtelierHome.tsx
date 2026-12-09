// Lees- en spellingatelier: overzicht met tegels, niveau en voortgang per module,
// dan een uitlegkaartje en een korte oefensessie (zie AtelierPractice).
import { useEffect, useMemo, useState } from 'react';
import { Lock, Play } from 'lucide-react';
import { useApp } from '../../app/AppContext';
import { Page, TopBar } from '../../components/ui';
import { LumiSays } from '../../components/art/Lumi';
import { localDay } from '../../domain/dates';
import { LEVELS, type AtelierLevel, type AtelierTask, type ModuleId } from '../../literacy/types';
import { moduleById, modulesForGrade } from '../../literacy/modules';
import { explainCard, taskById, tasksFor } from '../../literacy/tasks';
import { applyAnswer, buildSession, dueCount, dueIds, emptyProgress, finishSession, moduleProgress, type AtelierProgress } from '../../literacy/progress';
import { loadProgress, rewardAtelier, saveProgress } from '../../literacy/atelierRepo';
import { PAUSE_MESSAGE } from '../../literacy/coach';
import { AtelierPractice, type PracticeOutcome } from './AtelierPractice';

type View =
  | { name: 'overzicht'; note?: string }
  | { name: 'module'; module: ModuleId; level: AtelierLevel }
  | { name: 'oefenen'; module: ModuleId; level: AtelierLevel; tasks: AtelierTask[]; start: number; sessionId: string }
  | { name: 'klaar'; module: ModuleId; level: AtelierLevel; outcome: PracticeOutcome; xp: number; coins: number; unlocked: AtelierLevel | null };

const newSessionId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export function AtelierHome() {
  const { child, go, refreshBalance } = useApp();
  const [progress, setProgress] = useState<AtelierProgress>(emptyProgress());
  const [view, setView] = useState<View>({ name: 'overzicht' });
  const [loaded, setLoaded] = useState(false);
  const day = localDay();

  useEffect(() => {
    if (!child) return;
    loadProgress(child.id).then((p) => { setProgress(p); setLoaded(true); });
  }, [child]);

  const modules = useMemo(() => (child ? modulesForGrade(child.grade) : []), [child]);
  if (!child) return null;
  const grade = child.grade;

  async function update(p: AtelierProgress) {
    setProgress(p);
    await saveProgress(child!.id, p);
  }

  function start(module: ModuleId, level: AtelierLevel) {
    const due = dueIds(progress, module, day).map((id) => taskById(id, grade)).filter((t): t is AtelierTask => !!t);
    const sessionId = newSessionId();
    const tasks = buildSession(tasksFor(module, level, grade), due, `${child!.id}:${module}:${level}:${sessionId}`);
    setView({ name: 'oefenen', module, level, tasks, start: 0, sessionId });
  }

  function resume() {
    const p = progress.paused;
    if (!p) return;
    const tasks = p.taskIds.map((id) => taskById(id, grade)).filter((t): t is AtelierTask => !!t);
    if (!tasks.length) { void update({ ...progress, paused: undefined }); return; }
    setView({ name: 'oefenen', module: p.module, level: p.level, tasks, start: Math.min(p.index, tasks.length - 1), sessionId: newSessionId() });
  }

  if (view.name === 'oefenen') {
    const def = moduleById(view.module);
    return (
      <>
        <TopBar title={`${def.title} · niveau ${view.level}`} onBack={() => setView({ name: 'module', module: view.module, level: view.level })} />
        <Page>
          <AtelierPractice
            key={view.sessionId}
            module={view.module} level={view.level} grade={grade} tasks={view.tasks} startIndex={view.start}
            onFirstTry={(id, ok) => setProgress((p) => { const n = applyAnswer(p, id, ok, localDay()); void saveProgress(child.id, n); return n; })}
            onPause={(ids, index) => {
              setProgress((p) => { const n = { ...p, paused: { module: view.module, level: view.level, taskIds: ids.slice(0, 20), index, at: new Date().toISOString() } }; void saveProgress(child.id, n); return n; });
              setView({ name: 'overzicht', note: PAUSE_MESSAGE });
            }}
            onFinish={async (outcome) => {
              const { progress: n, unlockedNow } = finishSession(progress, view.module, view.level, outcome.solved, outcome.total, def.practiceOnly);
              // Laatste herhalingsstappen staan al in `progress` (functionele updates hierboven).
              await update(n);
              const r = await rewardAtelier(child.id, view.module, view.level, view.sessionId);
              await refreshBalance();
              setView({ name: 'klaar', module: view.module, level: view.level, outcome, xp: r.xp, coins: r.coins, unlocked: unlockedNow });
            }}
          />
        </Page>
      </>
    );
  }

  if (view.name === 'klaar') {
    const def = moduleById(view.module);
    return (
      <>
        <TopBar title="Lees- en spellingatelier" onBack={() => setView({ name: 'overzicht' })} />
        <Page>
          <section className="card grid gap-3" data-testid="atelier-klaar">
            <LumiSays mood="juicht">Goed gewerkt! Je oefende {view.outcome.total} {view.outcome.total === 1 ? 'opdracht' : 'opdrachten'} bij {def.title.toLowerCase()}.</LumiSays>
            {(view.xp > 0 || view.coins > 0) && <p className="text-lg font-bold">Je verdiende {view.xp > 0 ? `${view.xp} XP` : ''}{view.xp > 0 && view.coins > 0 ? ' en ' : ''}{view.coins > 0 ? `${view.coins} munten` : ''}.</p>}
            {view.unlocked && <p className="text-lg">Niveau {view.unlocked} staat nu open. 🎉</p>}
            <p>Opdrachten die nog wat moeilijk waren, komen later vanzelf terug om te herhalen.</p>
            <div className="flex flex-wrap gap-2">
              <button className="btn" onClick={() => setView({ name: 'module', module: view.module, level: view.unlocked ?? view.level })}>Nog eens oefenen</button>
              <button className="btn btn-soft" onClick={() => setView({ name: 'overzicht' })}>Naar het atelier</button>
            </div>
          </section>
        </Page>
      </>
    );
  }

  if (view.name === 'module') {
    const def = moduleById(view.module);
    const mp = moduleProgress(progress, view.module);
    const card = explainCard(view.module, view.level, grade);
    const due = dueCount(progress, view.module, day);
    return (
      <>
        <TopBar title={def.title} onBack={() => setView({ name: 'overzicht' })} />
        <Page>
          <div className="grid gap-4">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Kies een niveau">
              {LEVELS.map((l) => {
                const open = l <= mp.unlocked;
                return (
                  <button key={l} type="button" className={`btn ${l === view.level ? '' : 'btn-soft'}`} aria-pressed={l === view.level} disabled={!open} onClick={() => setView({ ...view, level: l })}>
                    {!open && <Lock aria-hidden size={16} />} Niveau {l}{open ? '' : ' (nog dicht)'}
                  </button>
                );
              })}
            </div>
            <section className="card grid gap-2" aria-label="Uitleg" data-testid="atelier-uitleg">
              <div className="flex items-center gap-3">
                <span className="text-5xl" aria-hidden>{card.visual}</span>
                <h2 className="display text-2xl">{card.title}</h2>
              </div>
              <p className="text-lg">{card.rule}</p>
              <p className="rounded-2xl bg-soft p-3 text-xl"><b>Voorbeeld:</b> {card.example}</p>
            </section>
            {due > 0 && <p className="font-bold">🔁 {due} {due === 1 ? 'opdracht' : 'opdrachten'} om te herhalen. Die komen eerst.</p>}
            <button className="btn btn-start justify-self-start text-xl" onClick={() => start(view.module, view.level)} data-testid="atelier-start"><Play aria-hidden size={22} /> Start</button>
            <p className="text-sm">Geen klok, geen haast. Je kunt altijd pauzeren.</p>
          </div>
        </Page>
      </>
    );
  }

  const paused = progress.paused;
  return (
    <>
      <TopBar title="Lees- en spellingatelier" onBack={() => go({ name: 'home' })} wide />
      <Page wide>
        <div className="grid gap-4">
          <LumiSays mood={view.note ? 'rustig' : 'zwaait'}>{view.note ?? 'Welkom in het atelier! Kies wat je wilt oefenen. Je kiest zelf je tempo.'}</LumiSays>
          {loaded && paused && (
            <section className="card flex flex-wrap items-center gap-3" aria-label="Verder waar je was">
              <span className="text-3xl" aria-hidden>{moduleById(paused.module).emoji}</span>
              <p className="flex-1 text-lg">Verder waar je was: <b>{moduleById(paused.module).title}</b>, niveau {paused.level}, opdracht {paused.index + 1}.</p>
              <button className="btn" onClick={resume} data-testid="atelier-verder">Verder oefenen</button>
            </section>
          )}
          <nav className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4" aria-label="Onderdelen van het atelier">
            {modules.map((m) => {
              const mp = moduleProgress(progress, m.id);
              const due = dueCount(progress, m.id, day);
              return (
                <button key={m.id} type="button" className="tile !min-h-32 flex-col !items-start text-left" onClick={() => setView({ name: 'module', module: m.id, level: mp.unlocked })} data-module={m.id}>
                  <span className="text-4xl" aria-hidden>{m.emoji}</span>
                  <span className="text-lg font-bold">{m.title}</span>
                  <span className="text-sm">{m.blurb}</span>
                  <span className="flex items-center gap-1 text-sm" aria-label={`Niveau ${mp.unlocked} van 5`}>
                    {LEVELS.map((l) => <span key={l} aria-hidden className={`inline-block h-3 w-3 rounded-full ${l <= mp.unlocked ? 'bg-primary' : 'border'}`} />)}
                    <span className="ml-1">Niveau {mp.unlocked}</span>
                  </span>
                  {due > 0 && <span className="text-sm font-bold">🔁 {due} om te herhalen</span>}
                </button>
              );
            })}
          </nav>
          <p className="text-sm opacity-80">Alle oefeningen in het atelier zijn nog te controleren door een leerkracht of logopedist. De app stelt geen diagnose.</p>
        </div>
      </Page>
    </>
  );
}
