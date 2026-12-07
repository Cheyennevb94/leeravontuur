const { chromium } = require('playwright');
const fs = require('fs');
const SIGMOID = process.env.SIGMOID_ONNX || require('child_process').execSync("python3 -c \"import onnxruntime,os;print(os.path.join(os.path.dirname(onnxruntime.__file__),'datasets','sigmoid.onnx'))\"").toString().trim();
let ok = false;
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--enable-unsafe-webgpu'] });
  for (const v of ['oud', 'fix']) {
    const p = await b.newPage();
    const msgs = [];
    p.on('console', m => msgs.push(m.text()));
    await p.route('https://huggingface.co/**', async (r) => {
      const u = r.request().url();
      if (u.endsWith('config.json')) return r.fulfill({ json: { model_type: 'bert' } });
      if (u.endsWith('.onnx')) return r.fulfill({ body: fs.readFileSync(SIGMOID), contentType: 'application/octet-stream' });
      return r.fulfill({ status: 404, body: '' });
    });
    await p.goto('http://127.0.0.1:4599/?v=' + v);
    await p.waitForFunction(() => document.getElementById('out').textContent !== 'bezig', null, { timeout: 60000 }).catch(() => {});
    const res = await p.textContent('#out');
    console.log(v, '=>', res);
    if (v === 'fix') ok = res.startsWith('OK');
    console.log('  csp:', msgs.filter(m => /Content Security|blob/i.test(m)).slice(0, 2).join(' | ').slice(0, 300));
  }
  await b.close();
  if (!ok) { console.error('ORT-TEST MISLUKT'); process.exit(1); } else console.log('ORT-TEST GESLAAGD');
})();
