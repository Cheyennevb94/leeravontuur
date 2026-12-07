// Spraak-naar-tekst met druk-om-te-praten. De microfoon staat enkel aan zolang
// het kind de knop indrukt of tot er één zin herkend is; nooit op de achtergrond.
// Lokale herkenning (processLocally) als de browser dat kan; online herkenning
// (audio naar de spraakdienst van de browser, bij Chrome Google) enkel als de
// ouder dat toestaat. Er wordt niets opgenomen of bewaard.

export interface SttResult {
  text: string;
  confidence: number; // 0..1 volgens de browser (vaak onbetrouwbaar bij kinderstemmen)
  alternatives: string[];
}
export type SttAvailability = 'lokaal' | 'online' | 'niet-beschikbaar' | 'niet-toegestaan';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyRec = any;
function ctor(): AnyRec | null {
  if (typeof window === 'undefined') return null;
  const w = window as AnyRec;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** Kijkt of spraakherkenning kan, en of het lokaal kan. */
export async function sttAvailability(lang: string, allowOnline: boolean): Promise<SttAvailability> {
  const C = ctor();
  if (!C) return 'niet-beschikbaar';
  if (typeof C.available === 'function') {
    try {
      const a = await C.available({ langs: [lang], processLocally: true });
      if (a === 'available') return 'lokaal';
      if (a === 'downloadable' && typeof C.install === 'function') {
        // Taalpakket installeren gebeurt door de browser zelf (gratis, op het toestel).
        const ok = await C.install({ langs: [lang], processLocally: true }).catch(() => false);
        if (ok) return 'lokaal';
      }
    } catch {
      /* oudere browser */
    }
  }
  return allowOnline ? 'online' : 'niet-toegestaan';
}

export interface Listening {
  stop: () => void; // klaar met praten: verwerk wat er gezegd is
  abort: () => void; // annuleer zonder resultaat
  result: Promise<SttResult | null>;
}

export function listen(opts: { lang: string; local: boolean; onInterim?: (t: string) => void; maxMs?: number }): Listening | null {
  const C = ctor();
  if (!C) return null;
  const rec = new C();
  rec.lang = opts.lang;
  rec.continuous = false;
  rec.interimResults = !!opts.onInterim;
  rec.maxAlternatives = 3;
  if (opts.local && 'processLocally' in rec) rec.processLocally = true;
  let best: SttResult | null = null;
  let done = false;
  const result = new Promise<SttResult | null>((resolve) => {
    rec.onresult = (e: AnyRec) => {
      const r = e.results[e.results.length - 1];
      const alts: string[] = [];
      for (let i = 0; i < r.length; i++) alts.push(r[i].transcript.trim());
      if (r.isFinal) best = { text: alts[0] ?? '', confidence: r[0]?.confidence ?? 0, alternatives: alts };
      else opts.onInterim?.(alts[0] ?? '');
    };
    rec.onerror = () => {
      if (!done) { done = true; resolve(null); }
    };
    rec.onend = () => {
      if (!done) { done = true; resolve(best); }
    };
  });
  // Veiligheid: nooit langer dan maxMs luisteren.
  const timer = setTimeout(() => rec.stop(), opts.maxMs ?? 15000);
  result.finally(() => clearTimeout(timer));
  try {
    rec.start();
  } catch {
    return null;
  }
  return { stop: () => rec.stop(), abort: () => rec.abort(), result };
}
