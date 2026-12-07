// Lokale spraakherkenning met Whisper (transformers.js). De stem blijft op de
// tablet: enkel het model wordt één keer gedownload (Hugging Face) en daarna
// bewaard in de browser. Microfoon enkel na een tik, max. 15 s, niets bewaard.
import type { Listening, SttResult } from './stt';

export const WHISPER_MODEL = 'onnx-community/whisper-base';
const KEY = 'leeravontuur-whisper';
type Asr = (audio: Float32Array, o: Record<string, unknown>) => Promise<{ text: string } | { text: string }[]>;
let pipe: Promise<Asr> | null = null;

export type WhisperState = 'uit' | 'aan';
export const whisperEnabled = () => typeof localStorage !== 'undefined' && localStorage.getItem(KEY) === 'aan';
export const setWhisperEnabled = (on: boolean) => localStorage.setItem(KEY, on ? 'aan' : 'uit');
export const whisperSupported = () => typeof window !== 'undefined' && 'WebAssembly' in window && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';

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

/** Laadt (en downloadt de eerste keer) het model. onProgress krijgt 0..100. */
export function loadWhisper(onProgress?: (pct: number) => void): Promise<Asr> {
  if (pipe) return pipe;
  pipe = (async () => {
    const t = await import('@huggingface/transformers');
    t.env.allowLocalModels = false;
    // Rekenkern van onze eigen website, niet van een CDN.
    configureOrt(t);
    const files = new Map<string, { loaded: number; total: number }>();
    const gpu = 'gpu' in navigator && !!(await (navigator as unknown as { gpu: { requestAdapter: () => Promise<unknown> } }).gpu.requestAdapter().catch(() => null));
    const progress_callback = (p: { status: string; file?: string; loaded?: number; total?: number }) => {
      if (p.status === 'progress' && p.file && p.total) {
        files.set(p.file, { loaded: p.loaded ?? 0, total: p.total });
        const all = [...files.values()];
        onProgress?.(Math.round((100 * all.reduce((s, f) => s + f.loaded, 0)) / all.reduce((s, f) => s + f.total, 0)));
      }
    };
    const make = (useGpu: boolean) => t.pipeline('automatic-speech-recognition', WHISPER_MODEL, {
      device: useGpu ? 'webgpu' : 'wasm',
      dtype: useGpu ? { encoder_model: 'fp32', decoder_model_merged: 'q4' } : 'q8',
      progress_callback
    });
    let asr;
    try {
      asr = await make(gpu);
    } catch (e) {
      if (!gpu) throw e;
      // WebGPU lukt niet op dit toestel: gewoon op de processor (trager, maar werkt).
      files.clear();
      asr = await make(false);
    }
    onProgress?.(100);
    return asr as unknown as Asr;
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
    const out = await asr(audio, { language: 'dutch', task: 'transcribe', chunk_length_s: 30 });
    const text = cleanTranscript((Array.isArray(out) ? out[0] : out).text ?? '');
    // Whisper geeft geen betrouwbare zekerheid: altijd laten nakijken (0,5 < 0,6-drempel).
    return text ? { text, confidence: 0.5, alternatives: [] } : null;
  })().catch(() => null);
  return { stop: stopAll, abort: () => { aborted = true; stopAll(); }, result };
}
