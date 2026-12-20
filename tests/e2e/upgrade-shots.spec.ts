// Screenshots voor/na de avatar- en wereld-upgrade (gsm, tablet, desktop).
// SHOT_DIR=screenshots/voor-upgrade npx playwright test upgrade-shots --project desktop
import { expect, test } from '@playwright/test';
import { createProfile, dismissToast } from './helpers';

const DIR = process.env.SHOT_DIR || 'screenshots/na-upgrade';
const SIZES = [
  { name: 'gsm', width: 390, height: 844 },
  { name: 'tablet', width: 800, height: 1280 },
  { name: 'desktop', width: 1440, height: 900 }
];

test('screenshots avatarstudio, dashboard en kaart', async ({ page }) => {
  test.setTimeout(240_000);
  await page.clock.setFixedTime(new Date('2026-12-08T09:00:00+01:00'));
  await page.addInitScript(() => { localStorage.setItem('lv-avatar-modus', '3d'); localStorage.setItem('lv-kaart-modus', '3d'); });
  await page.goto('/');
  await createProfile(page, 'Noor', 3, { firstTime: true, arabic: false, start: 'schooljaar' });
  for (const s of SIZES) {
    await page.setViewportSize({ width: s.width, height: s.height });
    await page.goto('/');
    await page.getByRole('button', { name: /Noor/ }).first().click().catch(() => undefined);
    await expect(page.getByText('Hoi Noor!')).toBeVisible();
    await dismissToast(page);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${DIR}/home-${s.name}.png` });
    const map = page.locator('#trailtitle').locator('..');
    await map.scrollIntoViewIfNeeded();
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${DIR}/kaart-${s.name}.png` });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.getByRole('button', { name: 'Kledingkast' }).first().click();
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${DIR}/studio-${s.name}.png` });
    await page.getByRole('button', { name: 'Terug' }).first().click();
  }
});
