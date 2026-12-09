// Lumi als geduldige coach (Deel 4, punt 3). Toont één boodschap tegelijk en
// wacht: geen klok, geen automatisch doorgaan. Voorlezen, moeilijke woorden
// uitleggen, een voorbeeld tonen, samen doen, een andere uitlegmethode na de
// tweede poging en een pauzevoorstel bij "Ik ben moe" of "Ik vind het moeilijk".
// Logica en teksten: src/literacy/coach.ts (getest op negatieve woorden).
import { useState } from 'react';
import { BookOpen, Coffee, HandHelping, Lightbulb, Volume2 } from 'lucide-react';
import { Lumi, type LumiMood } from './art/Lumi';
import { speaker } from '../speech/tts';
import { wordInfo } from '../support/wordInfo';
import { HARD_MESSAGE, TIRED_MESSAGE, type CoachStep } from '../literacy/coach';
import { wordParts } from '../literacy/tasks';
import type { AtelierTask, ExplainCard } from '../literacy/types';

export interface LumiCoachProps {
  task: AtelierTask;
  /** Wat Lumi nu zegt. */
  step: CoachStep;
  card: ExplainCard;
  /** Kind wil pauzeren: voortgang bewaren en terug naar het overzicht. */
  onPause: () => void;
  /** Samen doen (antwoord tonen en later nog eens oefenen). */
  onTogether?: () => void;
  /** Lumi leest voor. */
  onRead?: () => void;
}

type Panel = null | 'woord' | 'voorbeeld' | 'moe' | 'moeilijk';

export function LumiCoach({ task, step, card, onPause, onTogether, onRead }: LumiCoachProps) {
  const [panel, setPanel] = useState<Panel>(null);
  const info = task.focusWord ? wordInfo(task.focusWord) : null;
  const mood: LumiMood = panel === 'moe' || panel === 'moeilijk' ? 'rustig' : step.mood;
  const message = panel === 'moe' ? TIRED_MESSAGE : panel === 'moeilijk' ? HARD_MESSAGE : step.message;
  const read = () => { speaker.speak(task.speak, { lang: 'nl-BE' }); onRead?.(); };
  const toggle = (p: Panel) => setPanel((cur) => (cur === p ? null : p));

  return (
    <section className="card grid gap-3" aria-label="Lumi helpt">
      <div className="flex items-end gap-3">
        <Lumi mood={mood} size={64} />
        <p className="bubble flex-1 rounded-3xl rounded-bl-md bg-surface p-3 text-lg" role="status" aria-live="polite" data-testid="lumi-bericht">{message}</p>
      </div>

      {step.method && task.focusWord && step.method !== 'beeld' && (
        <div className="flex flex-wrap items-center gap-2" aria-label={step.method === 'klanken' ? 'Het woord in klanken' : 'Het woord in lettergrepen'} data-testid="lumi-methode">
          {wordParts(task.focusWord, step.method).map((p, i) => (
            <span key={i} className={`rounded-xl px-3 py-1 text-2xl font-bold ${i % 2 ? 'bg-soft' : 'bg-surface border'}`}>{p}</span>
          ))}
        </div>
      )}
      {(step.method === 'beeld' || panel === 'voorbeeld') && (
        <div className="flex items-center gap-3 rounded-2xl bg-soft p-3" data-testid="lumi-voorbeeld">
          <span className="text-4xl" aria-hidden>{card.visual}</span>
          <div><p className="font-bold">{card.title}</p><p>{card.example}</p></div>
        </div>
      )}
      {panel === 'woord' && task.focusWord && (
        <div className="flex items-center gap-3 rounded-2xl bg-soft p-3" data-testid="lumi-woord">
          <span className="text-4xl" aria-hidden>{info?.emoji ?? task.visual ?? '🔤'}</span>
          <div>
            <p className="text-xl font-bold">{wordParts(task.focusWord, 'lettergrepen').join('-')}</p>
            {info ? <p>{info.uitleg}</p> : <p>Luister naar het woord en kijk naar de prent.</p>}
          </div>
          <button type="button" className="btn btn-soft !min-h-12 !px-3" onClick={() => speaker.speak(task.focusWord!, { lang: 'nl-BE' })} aria-label={`Zeg het woord ${task.focusWord}`}><Volume2 aria-hidden size={20} /></button>
        </div>
      )}

      {(panel === 'moe' || panel === 'moeilijk') && (
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn" onClick={onPause} data-testid="pauze-nemen"><Coffee aria-hidden size={20} /> Pauze nemen</button>
          {panel === 'moeilijk' && onTogether && <button type="button" className="btn btn-soft" onClick={() => { setPanel(null); onTogether(); }}><HandHelping aria-hidden size={20} /> Samen doen</button>}
          <button type="button" className="btn btn-soft" onClick={() => setPanel(null)}>Nog even verder</button>
        </div>
      )}

      <div className="flex flex-wrap gap-2" role="group" aria-label="Hulp van Lumi">
        <button type="button" className="btn btn-soft" onClick={read}><Volume2 aria-hidden size={20} /> Lees voor</button>
        {task.focusWord && <button type="button" className="btn btn-soft" aria-pressed={panel === 'woord'} onClick={() => toggle('woord')}><BookOpen aria-hidden size={20} /> Wat betekent het woord?</button>}
        <button type="button" className="btn btn-soft" aria-pressed={panel === 'voorbeeld'} onClick={() => toggle('voorbeeld')}><Lightbulb aria-hidden size={20} /> Voorbeeld</button>
        {onTogether && !step.together && <button type="button" className="btn btn-soft" onClick={onTogether}><HandHelping aria-hidden size={20} /> Samen doen</button>}
        <button type="button" className="btn btn-ghost" aria-pressed={panel === 'moe'} onClick={() => toggle('moe')}>Ik ben moe</button>
        <button type="button" className="btn btn-ghost" aria-pressed={panel === 'moeilijk'} onClick={() => toggle('moeilijk')}>Ik vind het moeilijk</button>
      </div>
    </section>
  );
}
