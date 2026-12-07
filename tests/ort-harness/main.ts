// Test: laadt de rekenkern van Whisper (onnxruntime) onder dezelfde CSP als de app,
// met een klein nepmodel (sigmoid). Faalt als de rekenkern via blob: geladen wordt.
import * as t from '@huggingface/transformers';
import { configureOrt } from '../../src/speech/whisper';
const out = document.getElementById('out')!;
const variant = new URLSearchParams(location.search).get('v') ?? 'fix';
(async () => {
  t.env.allowLocalModels = false;
  if (variant === 'fix') configureOrt(t);
  else t.env.backends.onnx.wasm!.wasmPaths = { mjs: '/ort/ort-wasm-simd-threaded.asyncify.mjs', wasm: '/ort/ort-wasm-simd-threaded.asyncify.wasm' };
  try {
    const m = await t.AutoModel.from_pretrained('test/sigmoid', { device: 'wasm', dtype: 'fp32' });
    const sess = (m as unknown as { sessions: Record<string, { run: (f: Record<string, unknown>) => Promise<Record<string, { data: Float32Array }>> }> }).sessions;
    const s = Object.values(sess)[0];
    const x = new t.Tensor('float32', new Float32Array(60).fill(0), [3, 4, 5]);
    const r = await s.run({ x });
    out.textContent = 'OK ' + Object.values(r)[0].data[0];
  } catch (e) {
    out.textContent = 'FOUT ' + (e instanceof Error ? e.message : String(e));
  }
})();
