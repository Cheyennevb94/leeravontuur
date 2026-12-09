// Maakt de 16 PDF-werkboeken met Chrome (Playwright). Chrome vormt Arabische
// letters correct (verbonden vormen), wat eenvoudige PDF-bibliotheken niet doen.
// Gebruik: npm run build && node scripts/make-pdfs.mjs [uitvoermap]
// CHROME_PATH mag naar een eigen Chrome wijzen; anders de Playwright-Chromium.
// Aangepaste (leesvriendelijke) versies: node scripts/make-pdfs.mjs <map> --inclusief
//   → grote letters, regelafstand, korte instructies, lettergrepen, aparte antwoordbladen, zwart-wit,
//     lettertype OpenDyslexic (lokaal) en een blad met voorbeeldwoorden (geen kindgegevens).
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const args = process.argv.slice(2);
const INCLUSIEF = args.includes('--inclusief');
const OUT = resolve(args.find((a) => !a.startsWith('--')) ?? 'werkboeken');
// Voorbeeldwoorden voor het blad "Mijn eigen woorden" (algemene oefenwoorden, geen kindgegevens).
const DEMO_WORDS = 'trein,klein,koud,bakker,vlinder,boterham,regenboog,schoen';
const ADAPT = INCLUSIEF ? `&aangepast=1&font=opendyslexic&woorden=${encodeURIComponent(DEMO_WORDS)}` : '';
const WEEKS = INCLUSIEF ? '&van=1&tot=4' : '&van=1&tot=52';
const PORT = Number(process.env.PDF_PORT ?? 4175);
const BOOKS = [
  ['rek2', 'Rekenen-2de-leerjaar'], ['ned2', 'Nederlands-2de-leerjaar'], ['wo2', 'Wereldorientatie-2de-leerjaar'], ['ar1', 'Arabisch-startniveau'],
  ['rek3', 'Rekenen-3de-leerjaar'], ['ned3', 'Nederlands-3de-leerjaar'], ['wo3', 'Wereldorientatie-3de-leerjaar'], ['ar2', 'Arabisch-vervolgniveau'],
  ['rek1', 'Rekenen-1ste-leerjaar'], ['ned1', 'Nederlands-1ste-leerjaar'], ['rek4', 'Rekenen-4de-leerjaar'], ['ned4', 'Nederlands-4de-leerjaar'],
  ['rek5', 'Rekenen-5de-leerjaar'], ['ned5', 'Nederlands-5de-leerjaar'], ['rek6', 'Rekenen-6de-leerjaar'], ['ned6', 'Nederlands-6de-leerjaar']
];
mkdirSync(OUT, { recursive: true });

// PDF_DIST: eigen build-map (bv. naast een andere preview-server); dan ook de vite-preview-lock omzeilen.
const OUT_DIR = process.env.PDF_DIST ? ['--outDir', process.env.PDF_DIST, '--bypass-lock'] : [];
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', ...OUT_DIR], { stdio: 'ignore', detached: process.platform !== 'win32', shell: process.platform === 'win32' });
const wait = async () => {
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(`http://localhost:${PORT}/`)).ok) return; } catch { /* nog niet klaar */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('preview-server start niet');
};
try {
  await wait();
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const page = await browser.newPage();
  const only = process.env.PDF_BOOKS ? process.env.PDF_BOOKS.split(',') : null;
  for (const [id, name] of BOOKS.filter(([id]) => !only || only.includes(id))) {
    await page.goto(`http://localhost:${PORT}/?werkboek=${id}${WEEKS}${ADAPT}`);
    await page.waitForSelector('[data-pages-ready="true"]');
    await page.evaluate(() => document.fonts.ready);
    const file = `${OUT}/Leeravontuur-${name}${INCLUSIEF ? '-aangepast' : ''}.pdf`;
    await page.pdf({ path: file, format: 'A4', printBackground: true, preferCSSPageSize: true, tagged: true, outline: true });
    console.log('klaar:', file);
  }
  await browser.close();
} finally {
  // hele procesgroep stoppen (npx start vite als kindproces)
  try { if (process.platform === 'win32') spawn('taskkill', ['/pid', String(server.pid), '/T', '/F']); else process.kill(-server.pid); } catch { server.kill(); }
}
