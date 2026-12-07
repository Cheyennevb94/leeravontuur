// Kopieert de OCR- en PDF-bestanden naar public/ zodat ze van de eigen
// website komen (CSP 'self', werkt offline na eerste gebruik). Geen CDN.
import { cpSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const root = join(dirname(new URL(import.meta.url).pathname), '..');
const out = join(root, 'public', 'ocr');
mkdirSync(join(out, 'core'), { recursive: true });
mkdirSync(join(out, 'lang'), { recursive: true });
const tjs = dirname(require.resolve('tesseract.js/package.json'));
const core = dirname(require.resolve('tesseract.js-core/package.json'));
cpSync(join(tjs, 'dist', 'worker.min.js'), join(out, 'worker.min.js'));
// Enkel de LSTM-varianten: we gebruiken altijd OEM 1 (LSTM_ONLY).
for (const f of ['tesseract-core-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js', 'tesseract-core-relaxedsimd-lstm.wasm.js']) {
  if (existsSync(join(core, f))) cpSync(join(core, f), join(out, 'core', f));
}
for (const lang of ['nld', 'ara']) {
  const p = dirname(require.resolve(`@tesseract.js-data/${lang}/package.json`));
  // 'best_int': nauwkeuriger en toch klein genoeg voor een tablet.
  cpSync(join(p, '4.0.0_best_int', `${lang}.traineddata.gz`), join(out, 'lang', `${lang}.traineddata.gz`));
}
const pdf = dirname(require.resolve('pdfjs-dist/package.json'));
cpSync(join(pdf, 'build', 'pdf.worker.min.mjs'), join(root, 'public', 'pdf.worker.min.mjs'));
// Rekenkern voor lokale Whisper (spraakherkenning op de tablet), van de eigen website i.p.v. een CDN.
const ort = join(root, 'node_modules', 'onnxruntime-web');
mkdirSync(join(root, 'public', 'ort'), { recursive: true });
for (const f of ['ort-wasm-simd-threaded.asyncify.mjs', 'ort-wasm-simd-threaded.asyncify.wasm']) cpSync(join(ort, 'dist', f), join(root, 'public', 'ort', f));
console.log('OCR-, PDF- en Whisper-bestanden klaar in public/');
