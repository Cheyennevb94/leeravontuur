// Leestekst bij begrijpend lezen. Zonder leesondersteuning: precies de oude
// weergave. Met leesondersteuning: leesbare tekst (lettergrepen, focus, ...)
// en de keuze "Ik lees zelf" of "Lees voor". Die keuze wordt bij de poging
// geregistreerd ('zelf-gelezen' / 'voorgelezen'), enkel ter info voor de ouder:
// zelf lezen en voorgelezen worden even goed beloond.
import { useEffect, useState } from 'react';
import { BookOpen, Volume2 } from 'lucide-react';
import { SpeakButton } from '../components/ui';
import { readingActive } from '../domain/support';
import { speaker } from '../speech/tts';
import { ReadableText, textModel } from './ReadableText';
import { noteSupport, useSupport } from './store';

export function ReadingPassage({ title, text, emoji }: { title: string; text: string; emoji?: string }) {
  const st = useSupport();
  const on = !!st.childId && (readingActive(st.settings.reading) || st.calmReading);
  const [choice, setChoice] = useState<'zelf' | 'voorlezen' | null>(null);
  useEffect(() => setChoice(null), [text]);

  if (!on) {
    return (
      <article className="card text-left">
        <div className="mb-2 flex items-center gap-2">
          {emoji && <span className="text-3xl" aria-hidden>{emoji}</span>}
          <h3 className="flex-1 text-xl font-bold">{title}</h3>
          <SpeakButton text={`${title}. ${text}`} label="Lees de tekst voor" />
        </div>
        <p className="text-xl leading-loose">{text}</p>
      </article>
    );
  }

  const readAloud = () => {
    setChoice('voorlezen');
    noteSupport('voorgelezen');
    // Zelfde stukken als ReadableText, zodat de markering meeloopt.
    speaker.speak(textModel(text).chunks, { rate: st.settings.reading.rate });
  };

  return (
    <article className="card grid gap-3 text-left" data-testid="leespassage">
      <div className="flex items-center gap-2">
        {emoji && <span className="text-3xl" aria-hidden>{emoji}</span>}
        <h3 className="flex-1 text-xl font-bold">{title}</h3>
      </div>
      {choice === null && (
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Hoe lees je deze tekst?">
          <span className="font-bold">Hoe lees je deze tekst?</span>
          <button type="button" className="btn btn-soft" onClick={() => { setChoice('zelf'); noteSupport('zelf-gelezen'); }}><BookOpen aria-hidden /> Ik lees zelf</button>
          <button type="button" className="btn btn-soft" onClick={readAloud}><Volume2 aria-hidden /> Lees voor</button>
        </div>
      )}
      <ReadableText text={text} className="text-xl leading-loose" controls={choice === 'voorlezen'} />
    </article>
  );
}
