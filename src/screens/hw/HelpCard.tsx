// Hulpkaart bij één huiswerkopdracht: vak (aanpasbaar), onderwerp, uitleg,
// tekening, voorlezen, tips van klein naar groot, nakijken, gecontroleerde
// oplossing (pas na echte pogingen) en vergelijkbare oefeningen.
import { useMemo, useState } from 'react';
import { BadgeCheck, BookOpenCheck, Eye, Lightbulb, Shuffle, Volume2 } from 'lucide-react';
import { CoachVisual } from '../../coach/Visuals';
import { ReadableText } from '../../support/ReadableText';
import { speaker } from '../../speech/tts';
import { AREA_LABEL, AREAS, type HwArea } from '../../homework/classify';
import { buildHelp, feedbackFor } from '../../homework/assist';
import type { Exercise } from '../../homework/types';

export function HelpCard({ ex, onArea, onPractice, answerBox = true, seed = 1, outsideAttempts = 0 }: {
  ex: Exercise;
  onArea: (a: HwArea) => void;
  onPractice?: (bankTopic: string) => void;
  /** Uit als de stap-voor-stap-coach hiernaast al nakijkt. */
  answerBox?: boolean;
  seed?: number;
  /** Pogingen die het kind al deed in de stap-voor-stap-coach (telt mee voor "Toon de oplossing"). */
  outsideAttempts?: number;
}) {
  const help = useMemo(() => buildHelp(ex, seed), [ex, seed]);
  const [hints, setHints] = useState(0);
  const [tries, setTries] = useState(0);
  const [given, setGiven] = useState('');
  const [fb, setFb] = useState<ReturnType<typeof feedbackFor> | null>(null);
  const [showSolution, setShowSolution] = useState(false);
  const [showSimilar, setShowSimilar] = useState<Record<number, boolean>>({});
  const solved = fb?.status === 'juist';
  // De oplossing pas na twee echte pogingen (of als het al juist is), net als bij de online coach.
  const canReveal = !!help.solution && (tries + outsideAttempts >= 2 || solved);
  const compact = !answerBox; // de coach hiernaast geeft al tips en tekeningen

  function check() {
    if (!given.trim()) return;
    const f = feedbackFor(help, given, tries);
    setFb(f);
    if (f.status === 'kijk-nog-eens') setTries((t) => t + 1);
    speaker.speak(f.say);
  }

  return (
    <section className="card grid content-start gap-3" aria-label="Hulpkaart" data-testid="hulpkaart" data-area={help.area}>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 font-bold">
          Vak
          <select className="rounded-xl border-2 p-2 font-normal" value={help.area} onChange={(e) => onArea(e.target.value as HwArea)} aria-label="Vak van deze opdracht" data-testid="vak-keuze">
            {help.area === 'onbekend' && <option value="onbekend">Kies het vak…</option>}
            {AREAS.map((a) => <option key={a} value={a}>{AREA_LABEL[a]}</option>)}
          </select>
        </label>
        <span className="rounded-full bg-soft px-3 py-1 text-sm" data-testid="onderwerp">Onderwerp: {help.topic}</span>
        {ex.areaConfirmed && <span className="text-sm">(door jou gekozen)</span>}
      </div>
      {help.area === 'onbekend' && !help.unclear && <p role="status" className="rounded-xl bg-soft p-2">Ik weet niet zeker welk vak dit is. Kies het vak hierboven, dan help ik beter.</p>}

      <div className="grid gap-1">
        <h3 className="font-bold">Uitleg</h3>
        <ReadableText text={help.explanation} />
        <button className="btn btn-soft !min-h-10 justify-self-start" onClick={() => speaker.speak(help.spoken)}><Volume2 aria-hidden size={18} /> Lees de uitleg voor</button>
      </div>

      {help.visual && !help.unclear && !compact && (
        <div className="overflow-x-auto" aria-label="Tekening bij de uitleg"><CoachVisual v={help.visual} /></div>
      )}

      {help.hints.length > 0 && !compact && (
        <div className="grid gap-2">
          <ol className="grid gap-1 list-decimal pl-6" aria-label="Tips">
            {help.hints.slice(0, hints).map((h, i) => <li key={i}><ReadableText text={h} /></li>)}
          </ol>
          {hints < help.hints.length && <button className="btn btn-soft !min-h-10 justify-self-start" onClick={() => { setHints((n) => n + 1); speaker.speak(help.hints[hints]); }}><Lightbulb aria-hidden size={18} /> {hints === 0 ? 'Geef een tip' : 'Nog een tip'}</button>}
        </div>
      )}

      {answerBox && !help.unclear && help.task && help.solution && (
        <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); check(); }}>
          <label htmlFor={`hk-${ex.id}`} className="font-bold">Jouw antwoord</label>
          <input id={`hk-${ex.id}`} className="w-40 rounded-xl border-2 p-2 text-xl" value={given} onChange={(e) => setGiven(e.target.value)} autoComplete="off" inputMode={typeof help.solution.answer === 'number' ? 'decimal' : 'text'} />
          <button className="btn" type="submit">Kijk na</button>
        </form>
      )}
      {fb && <p role="status" className={`rounded-xl p-2 ${fb.status === 'juist' ? 'bg-green-100 text-green-900' : 'bg-soft'}`} data-testid="feedback">{fb.say}</p>}

      {help.solution && !help.unclear && (
        canReveal ? (
          showSolution ? (
            <p className="rounded-xl border-2 p-2" data-testid="oplossing"><BadgeCheck aria-hidden className="inline" size={18} /> Oplossing: <b>{help.solution.expression}</b> <span className="text-sm">(door de app nagerekend)</span></p>
          ) : (
            <button className="btn btn-soft !min-h-10 justify-self-start" onClick={() => setShowSolution(true)}><Eye aria-hidden size={18} /> Toon de oplossing</button>
          )
        ) : (
          <p className="text-sm">{compact ? 'Werk eerst stap voor stap met Lumi. Na twee pogingen kan je hier de oplossing bekijken.' : 'Probeer eerst zelf. Na twee pogingen kan je de oplossing bekijken.'}</p>
        )
      )}
      {!help.solution && help.task && !help.unclear && <p className="text-sm">Deze opdracht kan de app niet zelf narekenen. Laat je antwoord nakijken door een volwassene.</p>}
      {help.suggestion && hints >= 3 && <p className="rounded-xl bg-soft p-2 text-sm">{help.suggestion}</p>}

      {help.similar.length > 0 && (
        <div className="grid gap-1">
          <h3 className="flex items-center gap-2 font-bold"><Shuffle aria-hidden size={18} /> Oefen nog eens</h3>
          <ul className="grid gap-1">
            {help.similar.map((s, i) => (
              <li key={i} className="flex flex-wrap items-center gap-2 rounded-xl border-2 p-2">
                <span className="text-lg">{s.text}</span>
                <button className="btn btn-ghost !min-h-9 text-sm" onClick={() => setShowSimilar((m) => ({ ...m, [i]: !m[i] }))} aria-expanded={!!showSimilar[i]}>{showSimilar[i] ? `Antwoord: ${s.answer}` : 'Toon antwoord'}</button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {help.bankTopic && onPractice && (
        <button className="btn btn-soft justify-self-start" onClick={() => onPractice(help.bankTopic!)} data-testid="oefen-onderwerp"><BookOpenCheck aria-hidden size={18} /> Oefen dit onderwerp ({help.topic})</button>
      )}
    </section>
  );
}
