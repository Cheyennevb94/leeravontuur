import { expect, test } from '@playwright/test';
import { createProfile, PIN, playLesson, startLesson } from './helpers';
import { THEMES } from '../../src/themes/themes';

test('screenshots van alle thema’s en schermen', async ({ page }, info) => {
  await page.goto('/');
  await page.screenshot({ path: `screenshots/${info.project.name}-01-start.png`, fullPage: true });
  await createProfile(page, 'Lina', 2, { firstTime: true });
  await page.screenshot({ path: `screenshots/${info.project.name}-02-home.png`, fullPage: true });
  for (const t of THEMES) {
    await page.getByRole('button', { name: 'Mijn wereld' }).click();
    await page.getByRole('button', { name: t.name }).click();
    await page.getByRole('button', { name: 'Terug', exact: true }).click();
    await expect(page.getByText('Hoi Lina!')).toBeVisible();
    await page.screenshot({ path: `screenshots/${info.project.name}-thema-${t.id}.png` });
  }
  await page.getByRole('button', { name: /Beginniveau rekenen/ }).first().click();
  await page.screenshot({ path: `screenshots/${info.project.name}-03a-les-start.png`, fullPage: true });
  await startLesson(page);
  await page.screenshot({ path: `screenshots/${info.project.name}-03-les.png`, fullPage: true });
  await page.getByRole('button', { name: 'Terug', exact: true }).click();
  await page.getByRole('button', { name: 'Arabisch' }).click();
  await page.getByRole('button', { name: /les 1/ }).click();
  await startLesson(page);
  await page.screenshot({ path: `screenshots/${info.project.name}-04-arabisch.png`, fullPage: true });
  await page.getByRole('button', { name: 'Terug', exact: true }).click();
  await page.getByRole('button', { name: 'Letterkaarten' }).click();
  await page.getByRole('button', { name: 'Letter baa' }).click();
  await page.screenshot({ path: `screenshots/${info.project.name}-04b-letterkaart.png`, fullPage: true });
  await page.getByRole('button', { name: 'Terug', exact: true }).click();
  await page.getByRole('button', { name: 'Spelletjes' }).click();
  await page.getByRole('button', { name: /Klok instellen/ }).click();
  await page.screenshot({ path: `screenshots/${info.project.name}-05-klokspel.png`, fullPage: true });
  await page.getByRole('button', { name: 'Terug', exact: true }).click();
  await page.getByRole('button', { name: 'Terug', exact: true }).click();
  await page.getByRole('button', { name: 'Kledingkast' }).click();
  await page.getByRole('button', { name: 'Krullen' }).click();
  await page.screenshot({ path: `screenshots/${info.project.name}-07-kledingkast.png`, fullPage: true });
  await page.getByRole('button', { name: 'Terug', exact: true }).click();
  await page.getByRole('button', { name: 'Verzameling' }).click();
  await page.screenshot({ path: `screenshots/${info.project.name}-08-verzameling.png`, fullPage: true });
  await page.getByRole('button', { name: 'Terug', exact: true }).click();
  await page.getByRole('button', { name: 'Mijn wereld' }).click();
  await page.getByLabel('Grote letters').click();
  await expect(page.getByLabel('Grote letters')).toBeChecked();
  await page.getByLabel('Hoog contrast').click();
  await expect(page.getByLabel('Hoog contrast')).toBeChecked();
  await page.getByRole('button', { name: 'Terug', exact: true }).click();
  await page.screenshot({ path: `screenshots/${info.project.name}-06-hoogcontrast.png`, fullPage: true });
  // geen horizontale scroll
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test('screenshot ouderdashboard met echte oefendata', async ({ page }, info) => {
  await page.goto('/');
  await createProfile(page, 'Omar', 2, { firstTime: true });
  for (const id of ['g2-w01-l1', 'g2-w01-l2']) { await playLesson(page, id); await page.getByRole('button', { name: 'Verder' }).click(); }
  await page.getByRole('button', { name: 'Voor ouders' }).click();
  await page.getByLabel('Pincode', { exact: true }).fill(PIN);
  await page.getByRole('button', { name: 'Openen' }).click();
  await expect(page.getByText(/Beginniveau en eindniveau/)).toBeVisible();
  await page.screenshot({ path: `screenshots/${info.project.name}-09-ouderdashboard.png`, fullPage: true });
  await page.getByRole('tab', { name: 'Arabisch' }).click();
  await page.screenshot({ path: `screenshots/${info.project.name}-10-arabisch-controle.png`, fullPage: true });
});
