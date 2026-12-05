import { defineConfig, devices } from '@playwright/test';

const chrome = { channel: undefined, launchOptions: { executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome' } };

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 90_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: { actionTimeout: 10_000, baseURL: 'http://localhost:4173', locale: 'nl-BE', serviceWorkers: 'allow', ...chrome },
  webServer: { command: 'npx vite preview --port 4173 --strictPort', url: 'http://localhost:4173', reuseExistingServer: true, timeout: 60_000 },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], ...chrome } },
    { name: 'tablet', use: { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true, ...chrome }, testMatch: /visual/ },
    { name: 'mobiel', use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, ...chrome }, testMatch: /visual/ }
  ]
});
