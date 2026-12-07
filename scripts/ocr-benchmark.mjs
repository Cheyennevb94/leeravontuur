// Meet de lokale tekstherkenning (Tesseract) op nagemaakte huiswerkbladen:
// gedrukt Nederlands, sommen, Arabisch met harakat, en 'foto'-vervorming.
// Draait in Node met Chrome voor het renderen. Resultaat: tests/ocr/report.json
import { chromium } from '@playwright/test';
import { createWorker } from 'tesseract.js';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
const require = createRequire(import.meta.url);
const root = join(dirname(new URL(import.meta.url).pathname), '..');
const out = join(root, 'tests', 'ocr');
mkdirSync(out, { recursive: true });
const naskh = readFileSync(join(dirname(require.resolve('@fontsource/noto-naskh-arabic/package.json')), 'files', 'noto-naskh-arabic-arabic-400-normal.woff2')).toString('base64');

const cases = [
  { id: 'nl-gedrukt', lang: 'nld', font: 'Liberation Sans', size: 34, text: 'Lees de zin en schrijf het meervoud.\nDe kat slaapt op de bank.\n1. boek\n2. tafel\n3. trein\n4. ijsje', distort: false },
  { id: 'nl-foto', lang: 'nld', font: 'Liberation Serif', size: 32, text: 'Omcirkel het juiste woord.\nDe hond blaft naar de buren.\nIk eet een ei bij het ontbijt.', distort: true },
  { id: 'rekenen', lang: 'nld', font: 'Liberation Sans', size: 40, text: 'Reken uit.\n23 + 45 =\n8 + 5 =\n63 - 21 =\n7 x 6 =\n42 : 6 =', distort: false },
  { id: 'rekenen-foto', lang: 'nld', font: 'DejaVu Sans', size: 38, text: 'Reken uit.\n34 + 25 =\n13 - 5 =\n9 x 8 =', distort: true },
  { id: 'arabisch-harakat', lang: 'ara', font: 'Naskh', size: 56, text: 'بَابٌ\nكِتَابٌ\nقَلَمٌ', distort: false, rtl: true },
  { id: 'arabisch-zonder', lang: 'ara', font: 'Naskh', size: 56, text: 'باب\nكتاب\nقلم\nبيت', distort: false, rtl: true }
];

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
const report = [];
for (const c of cases) {
  const html = `<html><head><style>@font-face{font-family:Naskh;src:url(data:font/woff2;base64,${naskh})}
  body{margin:0;background:${c.distort ? '#d9d4c7' : '#fff'}}
  #p{margin:40px;padding:40px;background:${c.distort ? 'linear-gradient(120deg,#f4efe2,#cfc8b6)' : '#fff'};font:${c.size}px '${c.font}';line-height:1.6;white-space:pre-wrap;color:#222;
  ${c.rtl ? 'direction:rtl;' : ''}${c.distort ? 'transform:rotate(-2.5deg) skewX(2deg);filter:blur(0.7px);' : ''}}</style></head>
  <body><div id="p">${c.text}</div></body></html>`;
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  const file = join(out, `${c.id}.png`);
  await page.screenshot({ path: file, fullPage: true });
  const lang = dirname(require.resolve(`@tesseract.js-data/${c.lang}/package.json`));
  const w = await createWorker(c.lang, 1, { langPath: join(lang, '4.0.0_best_int'), cachePath: join(out, '.cache') });
  if (c.lang === 'ara') await w.setParameters({ tessedit_pageseg_mode: '4' });
  const { data } = await w.recognize(file, {}, { text: true, blocks: true });
  await w.terminate();
  const SUM = /(\d{1,4})[ \t]*([+\-x:])[ \t]*(\d{1,4})[ \t]*=/g;
  const sums = (t) => [...t.matchAll(SUM)].map((m) => `${m[1]}${m[2]}${m[3]}`);
  const expSums = sums(c.text);
  const gotSums = sums(data.text);
  const expectedWords = c.text.split(/\s+/).filter(Boolean);
  const got = data.text.split(/\s+/).filter(Boolean);
  const hit = expectedWords.filter((e) => got.includes(e)).length;
  report.push({ id: c.id, lang: c.lang, fotoVervorming: c.distort, verwacht: c.text, herkend: data.text.trim(), woordenJuist: `${hit}/${expectedWords.length}`, ...(expSums.length ? { sommenJuist: `${expSums.filter((x) => gotSums.includes(x)).length}/${expSums.length}` } : {}), nauwkeurigheid: Math.round((hit / expectedWords.length) * 100), gemiddeldVertrouwen: Math.round(data.confidence) });
  console.log(c.id, `${hit}/${expectedWords.length}`, expSums.length ? `sommen ${expSums.filter((x) => gotSums.includes(x)).length}/${expSums.length}` : '', Math.round(data.confidence));
}
await browser.close();
writeFileSync(join(out, 'report.json'), JSON.stringify({ gemeten: new Date().toISOString(), opmerking: 'Nagemaakte bladen, geen echte foto\'s en geen echt handschrift.', resultaten: report }, null, 2));
