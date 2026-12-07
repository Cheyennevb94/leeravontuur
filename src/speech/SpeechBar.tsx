// Bediening voor voorlezen: afspelen, pauzeren, stoppen, herhalen, snelheid,
// en de tekst zelf (met de zin die nu voorgelezen wordt gemarkeerd).
import { useEffect, useState } from 'react';
import { Pause, Play, Repeat, Square, Volume2 } from 'lucide-react';
import { speaker, type SpeakState } from './tts';

export function useSpeaker() {
  const [snap, setSnap] = useState<{ state: SpeakState; sentence: number; sentences: string[] }>(speaker.snapshot());
  useEffect(() => speaker.subscribe(setSnap), []);
  useEffect(() => () => speaker.stop(), []);
  return snap;
}

export function SpeechControls({ text, rate, onRate, showText = true, label = 'Lees voor' }: { text: string; rate?: number; onRate?: (r: number) => void; showText?: boolean; label?: string }) {
  const snap = useSpeaker();
  const mine = snap.sentences.join(' ') === text.replace(/\s+/g, ' ').trim() || (snap.sentences.length > 0 && text.includes(snap.sentences[0]));
  const state = mine ? snap.state : 'stil';
  if (!speaker.supported) return <p className="text-sm">Voorlezen werkt niet in deze browser.</p>;
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Voorlezen">
        {state === 'stil' && <button className="btn" onClick={() => speaker.speak(text)}><Volume2 aria-hidden /> {label}</button>}
        {state === 'spreekt' && <button className="btn" onClick={() => speaker.pause()}><Pause aria-hidden /> Pauze</button>}
        {state === 'gepauzeerd' && <button className="btn" onClick={() => speaker.resume()}><Play aria-hidden /> Verder</button>}
        {state !== 'stil' && <button className="btn btn-soft" onClick={() => speaker.stop()}><Square aria-hidden /> Stop</button>}
        <button className="btn btn-soft" onClick={() => (mine ? speaker.repeat() : speaker.speak(text))} aria-label="Herhaal"><Repeat aria-hidden /> Nog eens</button>
        {onRate && (
          <label className="flex items-center gap-2 text-sm font-bold">
            Snelheid
            <input type="range" min={0.5} max={1.3} step={0.05} value={rate ?? 0.85} onChange={(e) => onRate(Number(e.target.value))} aria-valuetext={rate && rate < 0.75 ? 'traag' : rate && rate > 1 ? 'snel' : 'gewoon'} />
          </label>
        )}
      </div>
      {showText && mine && snap.sentences.length > 1 && (
        <p className="rounded-2xl bg-soft p-3 text-lg leading-relaxed" aria-live="off">
          {snap.sentences.map((s, i) => (
            <button key={i} className={`mr-1 rounded px-0.5 text-left ${i === snap.sentence && state !== 'stil' ? 'bg-primary text-primary-ink' : ''}`} onClick={() => speaker.goTo(i)}>{s}</button>
          ))}
        </p>
      )}
    </div>
  );
}
