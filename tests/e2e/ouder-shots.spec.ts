// Screenshots van ouderportaal en demo op gsm, tablet en desktop (LV_PORTAL_SHOTS=map).
import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { createProfile, playLesson, PIN } from './helpers';
import { seed } from './portalSeed';
import { findLesson } from '../../src/content/program';

const DIR = process.env.LV_PORTAL_SHOTS;
const SIZES = [
  { name: 'gsm', width: 390, height: 844 },
  { name: 'tablet', width: 800, height: 1280 },
  { name: 'desktop', width: 1440, height: 900 }
];
const AFTER = !!process.env.LV_PORTAL_AFTER;

test.skip(!DIR, 'enkel met LV_PORTAL_SHOTS');
test.describe.configure({ mode: 'serial' });

for (const s of SIZES) {
  test(`screenshots ${s.name}`, async ({ page }) => {
    mkdirSync(DIR!, { recursive: true });
    await page.setViewportSize({ width: s.width, height: s.height });
    const shot = (n: string) => page.screenshot({ path: `${DIR}/${s.name}-${n}.png`, fullPage: true });
    await page.goto('/?demo=1');
    await page.waitForTimeout(800);
    await shot('demo-01-start');
    await page.goto('/');
    await createProfile(page, 'Sara', 2, { firstTime: true });
    await playLesson(page, 'g2-w01-l1');
    await page.getByRole('button', { name: 'Verder' }).click();
    if (AFTER) {
      const q = findLesson('g2-w02-l1')!.questions[0];
      await seed(page, 'Sara', { id: q.id, goal: q.goal, lessonId: 'g2-w02-l1' });
      await page.getByRole('button', { name: 'Ander profiel kiezen' }).click();
      await createProfile(page, 'Milan', 3);
    }
    await page.getByRole('button', { name: 'Voor ouders' }).click();
    await page.getByLabel('Pincode', { exact: true }).fill(PIN);
    await page.getByRole('button', { name: 'Openen' }).click();
    await expect(page.getByRole('heading', { name: 'Ouderdashboard' })).toBeVisible();
    await shot('portaal-01-overzicht');
    await page.getByRole('tab', { name: 'Huiswerk' }).click();
    await page.waitForTimeout(500);
    await shot('portaal-02-huiswerk');
    if (AFTER) {
      await page.getByRole('tab', { name: 'Voortgang' }).click();
      await expect(page.getByTestId('parent-portal')).toBeVisible();
      await page.getByTestId('parent-portal').getByRole('button', { name: /Sara/ }).click();
      const pp = page.getByTestId('parent-portal');
      await pp.getByRole('button', { name: 'Eigen oefeningen', exact: true }).click();
      await pp.getByLabel('Vraag').fill('6 × 4 = ?');
      await pp.getByLabel(/Juist antwoord/).fill('24');
      await pp.getByRole('button', { name: 'Oefening bewaren' }).click();
      await expect(pp.getByText('Oefening bewaard.')).toBeVisible();
      for (const sec of ['Vakken', 'Sterk en oefenen', 'Vaak fout', 'Huiswerk', 'Week- en maandrapport', 'Advies', 'Eigen oefeningen', 'Dagdoel']) {
        await page.getByTestId('parent-portal').getByRole('button', { name: sec, exact: true }).click();
        await page.waitForTimeout(250);
        await shot(`portaal-voortgang-${sec.toLowerCase().replace(/[^a-z]+/g, '-')}`);
      }
    }
    await page.goto('/?welkom=1');
    await page.getByRole('button', { name: /^Meer voorbeelden/ }).click();
    await page.waitForTimeout(400);
    await shot('demo-02-menu');
    await page.getByRole('button', { name: /^Huiswerk/ }).first().click();
    await page.waitForTimeout(400);
    await shot('demo-03-huiswerk');
    if (AFTER) {
      await page.getByRole('button', { name: 'Demomenu' }).click();
      await page.getByRole('button', { name: /^Huiswerkhulp/ }).click();
      await page.waitForTimeout(400);
      await shot('demo-04-huiswerkhulp-bladen');
      await page.getByRole('button', { name: /^Rekenblad/ }).click();
      await page.waitForTimeout(300);
      await shot('demo-05-huiswerkhulp-blad');
      await page.getByRole('button', { name: 'Kijk dit blad na' }).click();
      await page.locator('li[data-verdict="nog-niet"]').getByRole('button', { name: 'Stap voor stap' }).click();
      await expect(page.getByText(/Demo-resultaat/).first()).toBeVisible();
      await shot('demo-06-huiswerkhulp-resultaat');
    }
  });
}
