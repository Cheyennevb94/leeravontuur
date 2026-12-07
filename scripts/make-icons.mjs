// Maakt PNG-iconen (192, 512, maskable, apple-touch) uit public/icon.svg met Chrome.
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const svg = readFileSync('public/icon.svg', 'utf8');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome' });
const page = await browser.newPage();
const shots = [
  { file: 'public/icon-192.png', size: 192, pad: 0 },
  { file: 'public/icon-512.png', size: 512, pad: 0 },
  { file: 'public/icon-maskable-512.png', size: 512, pad: 0.12 },
  { file: 'public/apple-touch-icon.png', size: 180, pad: 0.06 }
];
for (const s of shots) {
  await page.setViewportSize({ width: s.size, height: s.size });
  const inner = Math.round(s.size * (1 - 2 * s.pad));
  await page.setContent(`<html><body style="margin:0;background:#3d5afe;display:grid;place-items:center;width:${s.size}px;height:${s.size}px">
    <div style="width:${inner}px;height:${inner}px">${svg.replace('<svg', `<svg width="${inner}" height="${inner}"`)}</div></body></html>`);
  await page.screenshot({ path: s.file, omitBackground: false });
}
await browser.close();
console.log('iconen gemaakt');
