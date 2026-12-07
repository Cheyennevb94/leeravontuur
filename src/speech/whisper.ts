// Lokale spraakherkenning met Whisper (transformers.js). De stem blijft op de
// tablet: enkel het model wordt één keer gedownload (Hugging Face) en daarna
// bewaard in de browser. Microfoon enkel na een tik, max. 15 s, niets bewaard.
import type { Listening, SttResult } from './stt';

const KEY = 'leeravontuur-whisper';
const BUSY = 'leeravontuur-whisper-bezig'; // staat aan tijdens laden/herkennen; blijft staan na een crash
type Asr = (audio: Float32Array, o: Record<string, unknown>) => Promise<{ text: string } | { text: string }[]>;
let pipe: Promise<Asr> | null = null;

/** Toestel-inschatting. Chrome geeft deviceMemory afgerond (0.25..8 GB). */
export function deviceInfo() {
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
  const cores = navigator.hardwareConcurrency || 0;
  // 'sterk': het grotere model (base, ±80 MB); 'zwak': het kleine model (tiny, ±40 MB); 'te-zwak': afraden.
  const level: 'sterk' | 'zwak' | 'te-zwak' = mem === undefined ? 'zwak' : mem >= 6 && cores >= 6 ? 'sterk' : mem >= 2 ? 'zwak' : 'te-zwak';
  return { mem, cores, level };
}
export const modelFor = (level: 'sterk' | 'zwak' | 'te-zwak') => (level === 'sterk' ? 'onnx-community/whisper-base' : 'onnx-community/whisper-tiny');
export const WHISPER_MODEL = modelFor(typeof navigator === 'undefined' ? 'zwak' : deviceInfo().level);

export type WhisperState = 'uit' | 'aan' | 'crash';
export const whisperState = (): WhisperState => {
  if (typeof localStorage === 'undefined') return 'uit';
  const v = localStorage.getItem(KEY);
  return v === 'aan' || v === 'crash' ? v : 'uit';
};
export const whisperEnabled = () => whisperState() === 'aan';
export const setWhisperEnabled = (on: boolean) => localStorage.setItem(KEY, on ? 'aan' : 'uit');
export const whisperSupported = () => typeof window !== 'undefined' && 'WebAssembly' in window && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';

/**
 * Bij het opstarten: stond de 'bezig'-vlag nog, dan is de pagina tijdens Whisper gecrasht
 * (meestal te weinig geheugen). Zet Whisper dan uit en onthoud dat, zodat het nooit
 * vanzelf opnieuw geprobeerd wordt. Geeft true terug als er een crash was.
 */
export function checkWhisperCrash(): boolean {
  if (typeof localStorage === 'undefined' || !localStorage.getItem(BUSY)) return false;
  localStorage.removeItem(BUSY);
  localStorage.setItem(KEY, 'crash');
  return true;
}
const markBusy = () => localStorage.setItem(BUSY, String(Date.now()));
const clearBusy = () => localStorage.removeItem(BUSY);

/** Zet de rekenkern (onnxruntime) zo dat ze werkt binnen onze CSP. Ook gebruikt in tests. */
export function configureOrt(t: typeof import('@huggingface/transformers')) {
  // useWasmCache=false: anders laadt transformers.js de rekenkern via een blob:-adres,
  // wat onze beveiliging (CSP) terecht blokkeert. De service worker bewaart /ort/ al.
  t.env.useWasmCache = false;
  const wasm = t.env.backends.onnx.wasm!;
  wasm.wasmPaths = { mjs: `${location.origin}/ort/ort-wasm-simd-threaded.asyncify.mjs`, wasm: `${location.origin}/ort/ort-wasm-simd-threaded.asyncify.wasm` };
  // Zonder cross-origin-isolatie kan de browser geen threads gebruiken.
  if (!globalThis.crossOriginIsolated) wasm.numThreads = 1;
  wasm.proxy = false;
}

/**
 * Laadt (en downloadt de eerste keer) het model. onProgress krijgt 0..100.
 * Altijd op de processor (WASM, 8-bit): WebGPU deed goedkope tablets crashen.
 */
export function loadWhisper(onProgress?: (pct: number) => void): Promise<Asr> {
  if (pipe) return pipe;
  pipe = (async () => {
    const t = await import('@huggingface/transformers');
    t.env.allowLocalModels = false;
    configureOrt(t);
    const files = new Map<string, { loaded: number; total: number }>();
    markBusy();
    try {
      const asr = await t.pipeline('automatic-speech-recognition', WHISPER_MODEL, {
        device: 'wasm',
        dtype: 'q8',
        progress_callback: (p: { status: string; file?: string; loaded?: number; total?: number }) => {
          if (p.status === 'progress' && p.file && p.total) {
            files.set(p.file, { loaded: p.loaded ?? 0, total: p.total });
            const all = [...files.values()];
            onProgress?.(Math.round((100 * all.reduce((s, f) => s + f.loaded, 0)) / all.reduce((s, f) => s + f.total, 0)));
          }
        }
      });
      onProgress?.(100);
      return asr as unknown as Asr;
    } finally {
      clearBusy();
    }
  })();
  pipe.catch(() => { pipe = null; });
  return pipe;
}

/** Zet een opname om naar 16 kHz mono, zoals Whisper verwacht. */
export async function toMono16k(blob: Blob): Promise<Float32Array> {
  const ctx = new AudioContext({ sampleRate: 16000 });
  try {
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
    if (buf.numberOfChannels === 1) return buf.getChannelData(0);
    const a = buf.getChannelData(0), b = buf.getChannelData(1), out = new Float32Array(a.length);
    for (let i = 0; i < a.length; i++) out[i] = (a[i] + b[i]) / 2;
    return out;
  } finally {
    ctx.close();
  }
}

/** Haalt herhalingen en ruis-uitvoer weg die Whisper soms geeft bij stilte. */
export function cleanTranscript(t: string): string {
  const s = t.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  if (/^(ondertiteling|ondertiteld|bedankt voor het kijken|tv gelderland|amara\.org)/i.test(s)) return '';
  return s;
}

/** Druk-om-te-praten met Whisper. Zelfde vorm als listen() uit stt.ts. */
export function listenWhisper(opts: { maxMs?: number; onStatus?: (s: string) => void } = {}): Listening | null {
  if (!whisperSupported()) return null;
  let rec: MediaRecorder | null = null;
  let stream: MediaStream | null = null;
  let aborted = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const chunks: Blob[] = [];
  const stopAll = () => { clearTimeout(timer); if (rec && rec.state !== 'inactive') rec.stop(); stream?.getTracks().forEach((t) => t.stop()); };
  const result = (async (): Promise<SttResult | null> => {
    const asrP = loadWhisper();
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } });
    } catch {
      return null;
    }
    if (aborted) { stream.getTracks().forEach((t) => t.stop()); return null; }
    rec = new MediaRecorder(stream);
    const done = new Promise<void>((res) => { rec!.onstop = () => res(); });
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    rec.start();
    timer = setTimeout(stopAll, opts.maxMs ?? 15000);
    await done;
    stream.getTracks().forEach((t) => t.stop());
    if (aborted || !chunks.length) return null;
    opts.onStatus?.('Even denken…');
    const audio = await toMono16k(new Blob(chunks, { type: rec.mimeType }));
    if (audio.length < 16000 * 0.3) return null; // korter dan 0,3 s
    const asr = await asrP;
    markBusy();
    let out;
    try {
      out = await asr(audio, { language: 'dutch', task: 'transcribe', chunk_length_s: 30 });
    } finally {
      clearBusy();
    }
    const text = cleanTranscript((Array.isArray(out) ? out[0] : out).text ?? '');
    // Whisper geeft geen betrouwbare zekerheid: altijd laten nakijken (0,5 < 0,6-drempel).
    return text ? { text, confidence: 0.5, alternatives: [] } : null;
  })().catch(() => null);
  return { stop: stopAll, abort: () => { aborted = true; stopAll(); }, result };
}
