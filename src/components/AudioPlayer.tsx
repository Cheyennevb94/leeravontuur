import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Repeat, RotateCcw } from 'lucide-react';
import { getMedia } from '../db/contentRepo';

/** Afspeler voor goedgekeurde opnames: herhalen, trager, opnieuw. Geen automatisch afspelen. */
export function AudioPlayer({ mediaId, label }: { mediaId: string; label: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loop, setLoop] = useState(false);
  const [rate, setRate] = useState(1);
  const ref = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    let u: string | null = null;
    let active = true;
    getMedia(mediaId).then((m) => {
      if (m && active) { u = URL.createObjectURL(m.blob); setUrl(u); }
    });
    return () => { active = false; if (u) URL.revokeObjectURL(u); };
  }, [mediaId]);

  useEffect(() => { if (ref.current) { ref.current.playbackRate = rate; ref.current.loop = loop; } }, [rate, loop, url]);

  if (!url) return <p className="text-sm">Opname laden…</p>;
  const toggle = () => {
    const a = ref.current!;
    if (a.paused) void a.play(); else a.pause();
  };
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={`Opname: ${label}`}>
      <audio ref={ref} src={url} preload="metadata" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />
      <button className="btn !min-h-12" onClick={toggle} aria-label={playing ? `Pauzeer ${label}` : `Speel ${label}`}>{playing ? <Pause aria-hidden /> : <Play aria-hidden />}</button>
      <button className="btn btn-soft !min-h-12" onClick={() => { const a = ref.current!; a.currentTime = 0; void a.play(); }} aria-label={`Opnieuw vanaf het begin: ${label}`}><RotateCcw aria-hidden /></button>
      <button className="btn btn-soft !min-h-12" aria-pressed={loop} onClick={() => setLoop(!loop)}><Repeat aria-hidden /> Herhalen</button>
      <button className="btn btn-soft !min-h-12" aria-pressed={rate < 1} onClick={() => setRate(rate < 1 ? 1 : 0.75)}>{rate < 1 ? 'Trager: aan' : 'Trager'}</button>
    </div>
  );
}
