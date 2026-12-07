// Druk-om-te-praten. Microfoon enkel aan zolang de knop ingedrukt is (of tot
// één zin herkend is). Tekstvak blijft altijd beschikbaar als alternatief.
import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { listen, sttAvailability, type Listening, type SttAvailability, type SttResult } from './stt';
import { speaker } from './tts';
import { listenWhisper, whisperEnabled, whisperSupported } from './whisper';

/**
 * autoListen: in gespreksmodus verhoogt de coach dit getal na een antwoord;
 * de microfoon gaat dan één keer open (max. 15 s) nadat het voorlezen klaar is.
 */
export function TalkButton({ onResult, allowOnline, lang = 'nl-BE', label = 'Houd ingedrukt en praat', autoListen = 0 }: { onResult: (r: SttResult) => void; allowOnline: boolean; lang?: string; label?: string; autoListen?: number }) {
  const [avail, setAvail] = useState<SttAvailability | 'whisper' | null>(null);
  const [active, setActive] = useState(false);
  const [interim, setInterim] = useState('');
  const cur = useRef<Listening | null>(null);
  useEffect(() => {
    if (lang.startsWith('nl') && whisperEnabled() && whisperSupported()) { setAvail('whisper'); return; }
    sttAvailability(lang, allowOnline).then(setAvail);
  }, [lang, allowOnline]);
  useEffect(() => () => cur.current?.abort(), []);
  const startRef = useRef<() => void>(() => {});
  useEffect(() => {
    if (!autoListen) return;
    let cancelled = false;
    speaker.whenDone().then(() => { if (!cancelled) startRef.current(); });
    return () => { cancelled = true; };
  }, [autoListen]);

  if (avail === null) return null;
  if (avail === 'niet-beschikbaar') return <p className="text-sm"><MicOff aria-hidden className="inline" size={16} /> Praten werkt niet in deze browser. Typ je vraag maar.</p>;
  if (avail === 'niet-toegestaan') return <p className="text-sm"><MicOff aria-hidden className="inline" size={16} /> Praten staat uit. Een ouder kan het aanzetten bij Voor ouders. Typ je vraag maar.</p>;

  const start = () => {
    if (cur.current) return;
    speaker.stop(); // onderbreek de uitleg als het kind begint te praten
    setInterim('');
    const l = avail === 'whisper' ? listenWhisper({ onStatus: setInterim }) : listen({ lang, local: avail === 'lokaal', onInterim: setInterim });
    if (!l) return;
    cur.current = l;
    setActive(true);
    l.result.then((r) => {
      cur.current = null;
      setActive(false);
      setInterim('');
      if (r && r.text) onResult(r);
    });
  };
  startRef.current = start;
  const stop = () => cur.current?.stop();
  return (
    <div className="grid gap-1">
      <button
        className={`btn text-xl ${active ? 'ring-4 ring-accent' : ''}`}
        onPointerDown={(e) => { e.preventDefault(); start(); }}
        onPointerUp={stop}
        onPointerLeave={() => active && stop()}
        onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) start(); }}
        onKeyUp={(e) => { if (e.key === ' ' || e.key === 'Enter') stop(); }}
        aria-pressed={active}
      >
        <Mic aria-hidden /> {active ? 'Ik luister…' : label}
      </button>
      {active && <button className="btn btn-ghost !min-h-10 justify-self-start" onClick={() => cur.current?.abort()}>Stop met luisteren</button>}
      {interim && <p className="text-sm italic" role="status">{avail === 'whisper' ? interim : `“${interim}”`}</p>}
      <p className="text-xs">{avail === 'whisper' ? 'Spraak wordt op dit toestel herkend (Whisper). Je stem verlaat de tablet niet.' : avail === 'lokaal' ? 'Spraak wordt op dit toestel herkend.' : 'Spraak wordt herkend door de spraakdienst van de browser (online). Niets wordt bewaard.'}</p>
    </div>
  );
}
