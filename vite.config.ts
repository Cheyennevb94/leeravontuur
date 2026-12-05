/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

const CSP = "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; script-src 'self'; connect-src 'self'; media-src 'self' blob:; worker-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'";

export default defineConfig({
  plugins: [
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
      registerType: 'prompt',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Mijn Leeravontuur',
        short_name: 'Leeravontuur',
        description: 'Rustig leren en spelen voor het 2de en 3de leerjaar.',
        lang: 'nl-BE',
        start_url: '/',
        display: 'standalone',
        background_color: '#f3f7ff',
        theme_color: '#3d5afe',
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff2,woff}'],
        navigateFallback: '/index.html',
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024
      }
    })
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    include: ['src/**/*.test.{ts,tsx}']
  }
});
