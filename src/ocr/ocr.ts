// Lokale tekstherkenning met Tesseract.js (op de tablet zelf, geen netwerk
// behalve het eenmalig laden van de eigen bestanden in /ocr/).
import type { OcrResult, OcrWord } from '../homework/types';

type Lang = 'nld' | 'ara' | 'nld+ara';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TWorker = any;
const workers = new Map<Lang, Promise<TWorker>>();

async function getWorker(lang: Lang, onProgress?: (p: number) => void): Promise<TWorker> {
  let w = workers.get(lang);
  if (!w) {
    w = (async () => {
      const T = await import('tesseract.js');
      return T.createWorker(lang.split('+'), 1, {
        workerPath: '/ocr/worker.min.js',
        corePath: '/ocr/core',
        langPath: '/ocr/lang',
        gzip: true,
        workerBlobURL: false,
        logger: (m: { status: string; progress: number }) => {
          if (m.status === 'recognizing text') onProgress?.(m.progress);
        }
      });
    })();
    workers.set(lang, w);
    w.catch(() => workers.delete(lang));
  }
  return w;
}

/** Herkent tekst. `mode: 'woord'` is voor één geschreven woord (dictee). */
export async function recognize(image: Blob | HTMLCanvasElement | string, opts: { lang?: Lang; mode?: 'pagina' | 'woord' | 'regel'; onProgress?: (p: number) => void } = {}): Promise<OcrResult> {
  const lang = opts.lang ?? 'nld';
  const worker = await getWorker(lang, opts.onProgress);
  // PSM: 3 = automatisch, 7 = één regel, 8 = één woord
  // Arabisch: PSM 4 (één kolom) gaf in onze meting betere resultaten dan 3.
  await worker.setParameters({ tessedit_pageseg_mode: opts.mode === 'woord' ? '8' : opts.mode === 'regel' ? '7' : lang === 'ara' ? '4' : '3', preserve_interword_spaces: '1' });
  const { data } = await worker.recognize(image, {}, { text: true, blocks: true });
  return toResult(data, lang);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function toResult(data: any, lang: string): OcrResult {
  const words: OcrWord[] = [];
  for (const b of data.blocks ?? [])
    for (const p of b.paragraphs ?? [])
      for (const l of p.lines ?? [])
        for (const w of l.words ?? []) if (w.text?.trim()) words.push({ text: w.text, conf: Math.round(w.confidence), bbox: w.bbox });
  const confidence = words.length ? Math.round(words.reduce((s, w) => s + w.conf, 0) / words.length) : 0;
  return { text: (data.text ?? '').replace(/\n{3,}/g, '\n\n').trim(), confidence, words, lang, engine: 'tesseract' };
}

export async function terminateOcr() {
  for (const w of workers.values()) (await w.catch(() => null))?.terminate();
  workers.clear();
}
