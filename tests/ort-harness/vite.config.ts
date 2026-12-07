import { defineConfig } from 'vite';
export default defineConfig({ root: import.meta.dirname, base: '/', build: { outDir: '/tmp/ort-harness-dist', emptyOutDir: true }, logLevel: 'error' });
