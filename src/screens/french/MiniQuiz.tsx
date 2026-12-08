// Eenvoudige meerkeuzequiz voor Frans en levensbeschouwing.
// Pedagogiek: na een eerste fout een tip en één keuze minder; na een tweede fout
// de uitleg. Geen tijdsdruk, geen strafpunten. Telt niet mee voor XP (zie FRENCH.md).
import { useEffect, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { LumiSays } from '../../components/art/Lumi';
import { speakFrench, useFrenchVoice } from './frenchSpeech';

export interface QuizQ {
  id: string;
  prompt: string;
  options: string[];
  answer: string;
  hint: string;
  explain: string;
  visual?: string;
  /** Franse tekst om voor te lezen (luistervraag). */
  speak?: string;
  /** 'fr' = ook de opties en uitleg mogen Frans voorgelezen worden. */
  lang?: 'fr' | 'nl';
}

type Step = { tries: number; removed: string[]; picked: string | null; state: 'vraag' | 'tip' | 'juist' | 'uitleg' };
const fresh: Step = { tries: 0, removed: [], picked: null, state: 'vraag' };

export function MiniQuiz({ title, items, onClose }: { title: string; items: QuizQ[]; onClose: () => void }) {
  const [i, setI] = useState(0);
  const [step, setStep] = useState<Step>(fresh);
  const [firstTry, setFirstTry] = useState(0);
  const q = items[i];
  const voice = useFrenchVoice();

  useEffect(() => {
    if (q?.speak && voice) {
      const t = setTimeout(() => speakFrench(q.speak!), 300);
      return () => clearTimeout(t);
    }
  }, [q?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!q) {
    return (
      <section className="card grid gap-3" aria-label="Klaar">
        <LumiSays mood="juicht">Goed gewerkt! {firstTry} van de {items.length} vragen in één keer juist.</LumiSays>
        <button className="btn justify-self-start" onClick={onClose}>Terug</button>
      </section>
    );
  }

  function choose(o: string) {
    if (step.state === 'juist' || step.state === 'uitleg') return;
    if (o === q.answer) {
      if (step.tries === 0) setFirstTry((n) => n + 1);
      setStep({ ...step, picked: o, state: 'juist' });
      return;
    }
    const tries = step.tries + 1;
    setStep({ tries, removed: [...step.removed, o], picked: o, state: tries >= 2 ? 'uitleg' : 'tip' });
  }

  function next() {
    setStep(fresh);
    setI((n) => n + 1);
  }

  const listenOnly = !!q.speak && voice;
  const showText = q.speak && !voice;

  return (
    <section className="card grid gap-4" aria-label={title}>
      <p className="text-sm font-bold">{title} · vraag {i + 1} van {items.length}</p>
      <div className="flex items-start gap-3">
        <h2 className="flex-1 text-2xl font-bold leading-snug" id={`${q.id}-prompt`}>{q.prompt}</h2>
        {q.speak && voice && (
          <button type="button" className="btn btn-soft !min-h-12 !px-3" onClick={() => speakFrench(q.speak!)} aria-label="Luister opnieuw">
            <Volume2 aria-hidden size={22} />
          </button>
        )}
      </div>
      {showText && <p className="rounded-2xl bg-soft p-3 text-2xl" lang="fr">{q.speak} <span className="block text-sm">(Er is geen Franse stem op dit toestel, daarom staat het woord er geschreven.)</span></p>}
      {q.visual && !listenOnly && <div className="text-center text-5xl" aria-hidden>{q.visual}</div>}
      <div role="group" aria-labelledby={`${q.id}-prompt`} className="grid gap-3 sm:grid-cols-2">
        {q.options.filter((o) => !step.removed.includes(o) || o === step.picked).map((o) => {
          const right = (step.state === 'juist' || step.state === 'uitleg') && o === q.answer;
          const wrong = o === step.picked && o !== q.answer;
          return (
            <button key={o} type="button" lang={q.lang === 'fr' ? 'fr' : undefined} disabled={step.state === 'juist' || step.state === 'uitleg' || (wrong && step.removed.includes(o))} aria-pressed={o === step.picked} className={`option ${right ? 'is-right' : wrong ? 'is-wrong' : ''}`} onClick={() => choose(o)}>
              {o}
            </button>
          );
        })}
      </div>
      <div aria-live="polite">
        {step.state === 'tip' && <LumiSays mood="denkt">Bijna! Tip: {q.hint}</LumiSays>}
        {step.state === 'juist' && <LumiSays mood="blij">Juist! {q.explain}</LumiSays>}
        {step.state === 'uitleg' && <LumiSays mood="rustig">Kijk mee: {q.explain}</LumiSays>}
      </div>
      {(step.state === 'juist' || step.state === 'uitleg') && <button className="btn justify-self-start" onClick={next}>Volgende</button>}
    </section>
  );
}
