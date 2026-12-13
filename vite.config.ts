/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

// Zichtbaar versienummer (welkomstpagina, profielkeuze, installatiecentrum).
const APP_VERSION = (JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }).version;
// Herontwerp 13/12: bouwnummer = korte Git-commit (Vercel zet VERCEL_GIT_COMMIT_SHA). Zo zie je ook
// het verschil tussen twee publicaties met hetzelfde versienummer (oorzaak van de terugkerende melding).
function gitSha(): string {
  const env = (process.env.VERCEL_GIT_COMMIT_SHA ?? '').trim();
  if (env) return env.slice(0, 7);
  try { return execSync('git rev-parse --short=7 HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return 'lokaal'; }
}
const APP_BUILD = gitSha();

// 4.0: 'wasm-unsafe-eval' is nodig voor de lokale tekstherkenning (Tesseract,
// WebAssembly). connect-src krijgt enkel de eigen Supabase-URL als die bij het
// bouwen ingesteld is (VITE_SUPABASE_URL). Geen andere externe adressen.
const SUPABASE = (process.env.VITE_SUPABASE_URL ?? '').trim();
if (SUPABASE && !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(SUPABASE) && !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(SUPABASE)) {
  throw new Error('VITE_SUPABASE_URL moet https://<project>.supabase.co zijn');
}
// 4.1: Whisper-spraakmodel wordt één keer van Hugging Face gedownload (enkel het
// model; de stem van het kind gaat nooit naar buiten). HF stuurt door naar *.hf.co.
const HF = ['https://huggingface.co', 'https://*.huggingface.co', 'https://*.hf.co'];
const CONNECT = ["'self'", ...(SUPABASE ? [SUPABASE, SUPABASE.replace(/^http/, 'ws')] : []), ...HF].join(' ');
const CSP = `default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; script-src 'self' 'wasm-unsafe-eval'; connect-src ${CONNECT}; media-src 'self' blob:; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'none'`;

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(APP_VERSION), __APP_BUILD__: JSON.stringify(APP_BUILD) },
  plugins: [
    {
      // /version.json: welke versie de server nu aanbiedt (nooit in de cache van de service worker).
      name: 'version-json',
      apply: 'build',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version: APP_VERSION, build: APP_BUILD }) });
      }
    },
    {
      name: 'csp-in-build',
      apply: 'build',
      transformIndexHtml: (html) =>
        (() => {
          if (!/<head[^>]*>/i.test(html)) throw new Error('CSP kon niet toegevoegd worden: geen <head> gevonden');
          return html.replace(/<head[^>]*>/i, (m) => `${m}\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`);
        })()
    },
    react(),
    tailwindcss(),
    VitePWA({
      // 7.0: 'prompt' = een nieuwe versie wacht tot iemand op "Bijwerken" tikt
      // (src/pwa/update.ts). Zo wordt een kind nooit midden in een les onderbroken.
      // registerSW gebeurt in src/pwa/update.ts (virtual:pwa-register), dus geen
      // automatisch ingevoegd script.
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Mijn Leeravontuur',
        short_name: 'Leeravontuur',
        description: 'Rustig leren, oefenen en huiswerk maken voor het 1ste tot 6de leerjaar. Werkt ook zonder internet.',
        lang: 'nl-BE',
        dir: 'ltr',
        id: '/',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        display_override: ['standalone', 'minimal-ui'],
        orientation: 'any',
        categories: ['education', 'kids'],
        background_color: '#f3f7ff',
        theme_color: '#3d5afe',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }
        ],
        // Snelkoppeling bij lang drukken op het icoon. Enkel routes die via de URL
        // bestaan: ?ouder=1 opent "Ouder op gsm" (src/app/AppContext.tsx).
        shortcuts: [
          { name: 'Ouder op gsm', short_name: 'Ouder', description: 'Samenvatting, woordenlijsten en toetsen voor de ouder', url: '/?ouder=1', icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }] }
        ]
      },
      workbox: {
        // 7.0: nieuwe versie wacht op toestemming (geen skipWaiting/clientsClaim).
        // Bijwerken vervangt enkel de cache met appbestanden; IndexedDB blijft staan.
        skipWaiting: false,
        clientsClaim: false,
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,woff}'],
        // OCR (±16 MB) en PDF-lezer niet vooraf laden; wel bewaren na eerste gebruik,
        // zodat scannen en het dictee daarna ook offline werken.
        globIgnores: ['ocr/**', 'ort/**', 'pdf.worker.min.mjs'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/ocr/') || url.pathname.startsWith('/ort/') || url.pathname === '/pdf.worker.min.mjs',
            handler: 'CacheFirst',
            options: { cacheName: 'ocr-pdf', expiration: { maxEntries: 20 } }
          }
        ],
        navigateFallback: '/index.html',
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024
      }
    })
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'supabase/functions/_shared/**/*.test.ts']
  }
});
