// Oefenscherm van het atelier: één opdracht tegelijk, eigen tempo, geen klok.
// Lumi helpt (LumiCoach). Moeilijke opdrachten komen later in de sessie terug.
// Tikken of slepen; alles werkt ook met het toetsenbord (gewone knoppen).
import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { ArrowRight, Eraser, Volume2 } from 'lucide-react';
import { LumiCoach } from '../../components/LumiCoach';
import { ReadableText } from '../../support/ReadableText';
import { useSupport } from '../../support/store';
import { speaker } from '../../speech/tts';
import { checkAnswer, explainCard } from '../../literacy/tasks';
import { coachAfterWrong, praise, START_MESSAGE, type CoachStep } from '../../literacy/coach';
import { syllables } from '../../literacy/syllables';
import type { AtelierLevel, AtelierTask, ModuleId } from '../../literacy/types';
import type { Grade } from '../../domain/types';

export interface PracticeOutcome {
  /** Opdrachten die in één keer of na een nieuwe poging lukten (zonder samen doen). */
  solved: number;
  /** Aantal verschillende opdrachten. */
  total: number;
}

interface Props {
  module: ModuleId;
  level: AtelierLevel;
  grade: Grade;
  tasks: AtelierTask[];
  startIndex?: number;
  /** Eerste poging van een opdracht (voor de herhaling). */
  onFirstTry: (taskId: string, correct: boolean) => void;
  onPause: (taskIds: string[], index: number) => void;
  onFinish: (o: PracticeOutcome) => void;
}

type Status = 'bezig' | 'juist' | 'samen';

export function AtelierPractice({ module, level, grade, tasks: initial, startIndex = 0, onFirstTry, onPause, onFinish }: Props) {
  const [queue, setQueue] = useState<AtelierTask[]>(initial);
  const [index, setIndex] = useState(startIndex);
  const [wrong, setWrong] = useState(0);
  const [status, setStatus] = useState<Status>('bezig');
  const [step, setStep] = useState<CoachStep>({ mood: 'blij', message: START_MESSAGE });
  const [removed, setRemoved] = useState<string[]>([]);
  const [placed, setPlaced] = useState<number[]>([]);
  const [typedValue, setTypedValue] = useState('');
  const [round, setRound] = useState(1);
  const [showSyl, setShowSyl] = useState(false);
  const solvedRef = useRef(new Set<string>());
  const togetherRef = useRef(new Set<string>());
  const answeredRef = useRef(new Set<string>());
  const headingRef = useRef<HTMLHeadingElement>(null);
  const support = useSupport();
  const task = queue[index];
  const card = useMemo(() => explainCard(module, level, grade), [module, level, grade]);

  useEffect(() => {
    headingRef.current?.focus();
    return () => speaker.stop();
  }, [index]);

  if (!task) return null;

  function firstTry(correct: boolean) {
    if (answeredRef.current.has(task.id)) return;
    answeredRef.current.add(task.id);
    onFirstTry(task.id, correct);
  }

  function right() {
    firstTry(wrong === 0);
    if (!togetherRef.current.has(task.id)) solvedRef.current.add(task.id);
    setStatus('juist');
    setStep({ mood: 'juicht', message: `${praise(index + wrong, wrong > 0)} ${task.explain}` });
  }

  function notYet(given?: string) {
    firstTry(false);
    const n = wrong + 1;
    setWrong(n);
    const s = coachAfterWrong(task, n);
    setStep(s);
    if (task.kind === 'choice' && s.reduce && given) {
      const left = task.options.filter((o) => o !== task.answer && !removed.includes(o) && o !== given);
      setRemoved((r) => [...r, given, ...(n >= 2 && left.length > 1 ? [left[0]] : [])]);
    }
    if (task.kind === 'build') {
      // De juiste stukjes vooraan blijven liggen; de rest gaat terug.
      let keep = 0;
      while (keep < placed.length && task.tiles[placed[keep]] === task.answer[keep]) keep++;
      setPlaced(placed.slice(0, keep));
    }
    if (s.together) together();
  }

  function together() {
    togetherRef.current.add(task.id);
    solvedRef.current.delete(task.id);
    firstTry(false);
    setStatus('samen');
    setStep({ mood: 'rustig', message: `We doen het samen. ${task.explain} Straks oefenen we dit nog een keer.` });
    // Moeilijke opdracht later in deze sessie nog eens (één keer).
    setQueue((q) => (q.slice(index + 1).some((t) => t.id === task.id) || q.filter((t) => t.id === task.id).length > 1 ? q : [...q, task]));
  }

  function next() {
    speaker.stop();
    if (index + 1 >= queue.length) {
      const ids = new Set(queue.map((t) => t.id));
      onFinish({ solved: [...ids].filter((id) => solvedRef.current.has(id)).length, total: ids.size });
      return;
    }
    setIndex(index + 1);
    setWrong(0); setStatus('bezig'); setRemoved([]); setPlaced([]); setTypedValue(''); setRound(1);
    setStep({ mood: 'blij', message: START_MESSAGE });
  }

  // ---------- Kaartjes (bouwen) ----------
  function place(i: number) {
    if (task.kind !== 'build' || status !== 'bezig' || placed.includes(i)) return;
    const p = [...placed, i];
    setPlaced(p);
    if (p.length === task.answer.length) {
      if (checkAnswer(task, p.map((k) => task.tiles[k]))) right(); else notYet();
    }
  }
  const onDrop = (e: DragEvent) => { e.preventDefault(); const i = Number(e.dataTransfer.getData('text/plain')); if (Number.isInteger(i)) place(i); };

  const done = status !== 'bezig';
  const isRead = task.kind === 'read';
  const sylSettings = { ...support.settings, reading: { ...support.settings.reading, syllables: true } };

  return (
    <div className="grid gap-4" data-testid="atelier-oefening">
      <p className="text-sm font-bold" aria-live="polite">Opdracht {index + 1} van {queue.length}</p>
      <section className="card grid gap-4" aria-labelledby="atelier-opdracht">
        <div className="flex items-start gap-3">
          <h2 id="atelier-opdracht" ref={headingRef} tabIndex={-1} className="display flex-1 text-2xl">{task.prompt}</h2>
          <button type="button" className="btn btn-soft !min-h-12 !px-3" onClick={() => speaker.speak(task.speak, { lang: 'nl-BE' })} aria-label="Lees de opdracht voor"><Volume2 aria-hidden size={22} /></button>
        </div>

        {task.kind === 'choice' && task.passage && (
          <article className="rounded-2xl bg-soft p-4" aria-label={`Tekst: ${task.passage.title}`}>
            <h3 className="text-xl font-bold">{task.passage.title}</h3>
            <ReadableText text={task.passage.lines.join(' ')} controls settings={showSyl ? sylSettings : undefined} />
          </article>
        )}

        {(task.visual || (task.kind === 'choice' && task.display)) && (
          <div className="flex flex-wrap items-center justify-center gap-4">
            {task.visual && <span className="text-7xl" role="img" aria-label="prent">{task.visual}</span>}
            {task.kind === 'choice' && task.display && (
              <p className="text-5xl font-bold tracking-wide" data-testid="atelier-woord" aria-label={task.display.replace(/_/g, ' … ')}>
                {task.display.split(/(_)/).map((p, i) => (p === '_' ? <span key={i} className="mx-1 inline-block min-w-12 border-b-4 text-center">{status === 'bezig' ? ' ' : task.answer}</span> : <span key={i}>{showSyl && !p.includes(' ') ? syllables(p).join('·') : p}</span>))}
              </p>
            )}
          </div>
        )}
        {task.kind === 'choice' && task.mirrorHelp && <p className="text-center">🛏️ Denk aan het bed: <b>b</b> eerst de stok, <b>d</b> eerst het buikje.</p>}

        {task.kind === 'choice' && (
          <div className={`grid gap-3 ${task.options.some((o) => o.length > 12) ? '' : 'grid-cols-2 sm:grid-cols-3'}`} role="group" aria-label="Kies een antwoord">
            {task.options.filter((o) => !removed.includes(o)).map((o) => (
              <button key={o} type="button" className={`option text-2xl ${done && o === task.answer ? 'ring-4' : ''}`} disabled={done} onClick={() => (o === task.answer ? right() : notYet(o))}>{o}</button>
            ))}
          </div>
        )}

        {task.kind === 'build' && (
          <>
            <div className="flex min-h-20 flex-wrap items-center gap-2 rounded-2xl border-2 border-dashed p-3" onDragOver={(e) => e.preventDefault()} onDrop={onDrop} aria-label="Jouw antwoord" data-testid="atelier-antwoordvak">
              {placed.length === 0 && !done && <span className="opacity-70">Tik of sleep de kaartjes hierheen.</span>}
              {(status === 'samen' ? task.answer : placed.map((k) => task.tiles[k])).map((t, i) => (
                <button key={i} type="button" className="option !min-h-14 text-2xl" disabled={done} onClick={() => setPlaced(placed.filter((_, j) => j !== i))} aria-label={`${t}, tik om terug te leggen`}>{t}</button>
              ))}
            </div>
            {status !== 'samen' && <div className="flex flex-wrap gap-2" role="group" aria-label="Kaartjes">
              {task.tiles.map((t, i) => (
                <button key={i} type="button" draggable={!done && !placed.includes(i)} onDragStart={(e) => e.dataTransfer.setData('text/plain', String(i))} className="option !min-h-14 text-2xl" disabled={done || placed.includes(i)} onClick={() => place(i)}>{t}</button>
              ))}
              {!done && placed.length > 0 && <button type="button" className="btn btn-ghost" onClick={() => setPlaced([])}><Eraser aria-hidden size={18} /> Opnieuw</button>}
            </div>}
          </>
        )}

        {task.kind === 'type' && (
          <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); if (done || !typedValue.trim()) return; if (checkAnswer(task, typedValue)) right(); else notYet(); }}>
            <p className="text-xl">{task.sentence.split('___').map((p, i, a) => (<span key={i}>{p}{i < a.length - 1 && <b className="mx-1 inline-block min-w-16 border-b-4 text-center">{done ? task.answer : ' '}</b>}</span>))}</p>
            <label className="grid gap-1 font-bold">Schrijf het woord
              <input className="rounded-2xl border-2 p-3 text-3xl" value={typedValue} onChange={(e) => setTypedValue(e.target.value)} disabled={done} autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} lang="nl-BE" data-testid="atelier-invoer" />
            </label>
            {!done && <button type="submit" className="btn justify-self-start">Klaar</button>}
          </form>
        )}

        {isRead && (
          <div className="grid gap-3">
            <h3 className="text-xl font-bold">{task.title}{task.rounds > 1 && <span className="ml-2 text-base font-normal">Ronde {Math.min(round, task.rounds)} van {task.rounds}</span>}</h3>
            {task.module === 'technisch'
              ? <ul className="flex flex-wrap gap-3">{task.lines.map((w) => <li key={w}><button type="button" className="option !min-h-14 text-3xl" onClick={() => speaker.speak(w, { lang: 'nl-BE' })} aria-label={`${w}, tik om te luisteren`}>{showSyl ? syllables(w).join('·') : w}</button></li>)}</ul>
              : <div className="rounded-2xl bg-soft p-4 text-2xl"><ReadableText text={task.lines.join(' ')} controls settings={showSyl ? sylSettings : undefined} /></div>}
            {!done && <button type="button" className="btn justify-self-start" onClick={() => (round >= task.rounds ? right() : setRound(round + 1))}>{round >= task.rounds ? 'Ik heb het gelezen' : `Ronde ${round} gelezen`}</button>}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn btn-ghost" aria-pressed={showSyl} onClick={() => setShowSyl(!showSyl)}>👏 Lettergrepen {showSyl ? 'uit' : 'aan'}</button>
          {done && <button type="button" className="btn btn-start ml-auto" onClick={next} data-testid="atelier-volgende">{index + 1 >= queue.length ? 'Klaar' : 'Volgende'} <ArrowRight aria-hidden size={20} /></button>}
        </div>
      </section>

      <LumiCoach task={task} step={step} card={card} onPause={() => onPause(queue.map((t) => t.id), index)} onTogether={done || isRead ? undefined : together} />
    </div>
  );
}
