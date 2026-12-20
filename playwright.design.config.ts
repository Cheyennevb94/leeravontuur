// Eigen poort voor de ontwerp-worktree: zo botst Playwright niet met andere
// worktrees die tegelijk `vite preview` op 4173 draaien.
// PW_PORT=4185 PW_SERVER="npx vite --port 4185 --strictPort" npx playwright test -c playwright.design.config.ts …
import base from './playwright.config';
import { defineConfig } from '@playwright/test';

const port = Number(process.env.PW_PORT || 4183);
export default defineConfig({
  ...base,
  use: { ...base.use, baseURL: `http://localhost:${port}` },
  webServer: { command: process.env.PW_SERVER || `npx vite preview --port ${port} --strictPort`, url: `http://localhost:${port}`, reuseExistingServer: true, timeout: 60_000 }
});
