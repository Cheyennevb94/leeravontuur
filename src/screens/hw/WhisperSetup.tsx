import { useState } from 'react';
import { Download } from 'lucide-react';
import { loadWhisper, setWhisperEnabled, whisperEnabled, whisperSupported } from '../../speech/whisper';

/** Ouder zet lokale Whisper aan: één keer downloaden (±80 MB), daarna op de tablet. */
export function WhisperSetup() {
  const [on, setOn] = useState(whisperEnabled());
  const [pct, setPct] = useState<number | null>(null);
  const [msg, setMsg] = useState('');
  if (!whisperSupported()) return <p className="text-sm">Spraakherkenning op de tablet (Whisper) werkt niet in deze browser.</p>;
  const enable = async () => {
    setMsg(''); setPct(0);
    try {
      await loadWhisper(setPct);
      setWhisperEnabled(true); setOn(true);
      setMsg('Klaar. Je kind kan nu praten met de microfoonknop. De stem blijft op de tablet.');
    } catch (e) {
      const why = e instanceof Error ? e.message : String(e);
      const hint = /fetch|network|Failed|Load failed|CSP|security/i.test(why) ? 'Het model kon niet opgehaald worden.'
        : /memory|Memory|allocation|RangeError/i.test(why) ? 'De tablet heeft te weinig geheugen vrij. Sluit andere apps en probeer opnieuw.'
        : 'Er ging iets mis bij het laden.';
      setMsg(`Downloaden lukte niet. ${hint} (Technische melding: ${why.slice(0, 160)})`);
    } finally { setPct(null); }
  };
  return (
    <div className="grid gap-2 rounded-xl border-2 p-3">
      <p><b>Spraakherkenning op de tablet zelf (Whisper).</b> Gratis. De stem van je kind verlaat de tablet niet. Eén keer downloaden (ongeveer 80 MB, liefst via wifi), daarna werkt het ook zonder internet. Kinderstemmen blijven moeilijk: je kind kan wat herkend is altijd verbeteren.</p>
      {on ? (
        <button className="btn btn-soft justify-self-start" onClick={() => { setWhisperEnabled(false); setOn(false); setMsg('Whisper staat uit. De gewone spraakherkenning wordt gebruikt.'); }}>Whisper uitzetten</button>
      ) : (
        <button className="btn justify-self-start" disabled={pct !== null} onClick={enable}><Download aria-hidden /> Downloaden en aanzetten</button>
      )}
      {pct !== null && <div role="progressbar" aria-label="Whisper downloaden" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="h-3 w-full overflow-hidden rounded-full bg-soft"><div className="h-full bg-primary" style={{ width: `${pct}%` }} /></div>}
      {msg && <p role="status">{msg}</p>}
    </div>
  );
}
