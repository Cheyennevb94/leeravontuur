// Keuze van de voorleesstem per kind (leesinstellingen). Toont de Nederlandse
// stemmen van DIT toestel, de beste eerst (lokaal, nl-BE vóór nl-NL, natuurlijk).
// Online stemmen sturen de voorgelezen tekst naar de maker van de stem: dat staat erbij.
import { useEffect, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { loadVoices, onVoicesChanged, rankVoices, speaker, type RankedVoice } from '../../speech/tts';

const SAMPLE = 'Hallo! Zo klink ik als ik voorlees.';

export function voiceLabel(r: RankedVoice): string {
  const bits = [r.region === 'Vlaams' ? 'Vlaams' : r.region === 'Nederlands' ? 'Nederlands' : r.voice.lang];
  if (r.quality === 'natuurlijk') bits.push('natuurlijk');
  if (r.quality === 'robot') bits.push('robotstem');
  if (r.online) bits.push('online: tekst gaat naar de stemdienst');
  return `${r.voice.name} (${bits.join(', ')})`;
}

export function VoicePicker({ value, rate, onChange }: { value?: string; rate: number; onChange: (voiceURI: string | undefined) => void }) {
  const [voices, setVoices] = useState<RankedVoice[] | null>(null);
  useEffect(() => {
    let live = true;
    const refresh = (v: SpeechSynthesisVoice[]) => { if (live) setVoices(rankVoices(v, 'nl-BE')); };
    loadVoices().then(refresh);
    const off = onVoicesChanged(() => refresh(window.speechSynthesis.getVoices()));
    return () => { live = false; off(); };
  }, []);
  const missing = !!value && voices !== null && !voices.some((r) => r.voice.voiceURI === value);
  return (
    <div className="grid gap-2" data-testid="stemkeuze">
      <label className="grid gap-1">
        <span className="font-bold">Voorleesstem</span>
        <select className="option !min-h-12 text-left" value={missing ? '' : value ?? ''} onChange={(e) => onChange(e.target.value || undefined)} aria-label="Voorleesstem">
          <option value="">Automatisch: beste Vlaamse stem, anders Nederlandse</option>
          {(voices ?? []).map((r) => <option key={r.voice.voiceURI} value={r.voice.voiceURI}>{voiceLabel(r)}</option>)}
        </select>
      </label>
      {voices === null && <p className="text-sm">Stemmen van dit toestel laden…</p>}
      {voices?.length === 0 && <p className="text-sm">Dit toestel heeft (nog) geen Nederlandse stem. Installeer er een via de instellingen van het toestel (Spraakuitvoer of Tekst-naar-spraak).</p>}
      {missing && <p className="text-sm">De gekozen stem staat niet op dit toestel; de app kiest hier automatisch.</p>}
      <p className="text-sm opacity-80">De stem hoort bij dit profiel. Op een ander toestel kiest de app de beste stem die daar staat.</p>
      <button type="button" className="btn btn-soft justify-self-start" onClick={() => speaker.speak([SAMPLE], { voiceURI: value, rate })} disabled={!speaker.supported}>
        <Volume2 aria-hidden /> Probeer de stem
      </button>
    </div>
  );
}
