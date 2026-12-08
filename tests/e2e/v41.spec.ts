// Browsertests voor 4.1: nieuwe kindtegels, AI-beheer, testcentrum, schrijfbord met gum,
// persoonlijke herhaling en dicteeherinnering. Enkel verzonnen voorbeeldkinderen.
import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { BUILTIN_LISTS } from '../../src/spelling/builtinLists';
import { createProfile, PIN } from './helpers';

test.describe.configure({ mode: 'serial' });

async function toParent(page: Page) {
  await page.getByRole('button', { name: 'Voor ouders' }).click();
  await page.getByLabel('Pincode', { exact: true }).fill(PIN);
  await page.getByRole('button', { name: 'Openen' }).click();
  await expect(page.getByRole('heading', { name: 'Ouderdashboard' })).toBeVisible();
}

test('kinderscherm: alle tegels van 4.1', async ({ page }) => {
  await page.goto('/');
  await createProfile(page, 'Noor', 2, { firstTime: true });
  const nav = page.getByRole('navigation', { name: 'Leren en spelen' });
  for (const t of ['Rekenen', 'Nederlands', 'Wereldoriëntatie', 'Arabisch en Koran', 'Mijn spelletjes', 'Mijn beloningen', 'Mijn avontuur']) {
    await expect(nav.getByRole('button', { name: t })).toBeVisible();
  }
  await nav.getByRole('button', { name: 'Rekenen' }).click();
  await expect(page.locator('body')).toContainText(/Rekenen|rekenen/);
});

test('islamitische inhoud staat standaard uit; enkel de ouder zet het aan', async ({ page }) => {
  await page.goto('/');
  await createProfile(page, 'Mila', 2, { firstTime: true, arabic: false });
  const nav = page.getByRole('navigation', { name: 'Leren en spelen' });
  await expect(nav.getByRole('button', { name: 'Rekenen' })).toBeVisible();
  await expect(nav.getByRole('button', { name: 'Arabisch en Koran' })).toHaveCount(0);
  await nav.getByRole('button', { name: 'Mijn spelletjes' }).click();
  await expect(page.getByRole('button', { name: /Arabische/ })).toHaveCount(0);
});

test('AI-beheer: drie standen, gebalanceerd standaard, budgetknoppen, geen cloudverkeer', async ({ page }) => {
  const external: string[] = [];
  page.on('request', (r) => { const u = new URL(r.url()); if (u.hostname !== 'localhost') external.push(u.hostname); });
  await page.goto('/');
  await createProfile(page, 'Mila', 3, { firstTime: true });
  await toParent(page);
  await page.getByRole('tab', { name: 'Ai & privacy' }).click();
  const modes = page.getByRole('radiogroup', { name: 'AI-stand' });
  await expect(modes.getByRole('radio')).toHaveCount(3);
  await expect(modes.getByRole('radio', { name: /Gebalanceerd/ })).toBeChecked();
  await modes.getByText('Zuinig', { exact: true }).click();
  await expect(modes.getByRole('radio', { name: /Zuinig/ })).toBeChecked();
  const budget = page.getByRole('group', { name: 'Maandbudget kiezen' });
  // Audit 8/12: standaard € 0, maximum € 2 per gezin per maand.
  await expect(budget.getByRole('button', { name: '€ 0', exact: true })).toHaveAttribute('aria-pressed', 'true');
  for (const b of ['€ 0', '€ 0,50', '€ 1', '€ 1,50', '€ 2', 'Eigen bedrag']) await expect(budget.getByRole('button', { name: b, exact: true })).toBeVisible();
  await expect(budget.getByRole('button', { name: '€ 5', exact: true })).toHaveCount(0);
  await budget.getByRole('button', { name: '€ 1', exact: true }).click();
  await expect(budget.getByRole('button', { name: '€ 1', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await budget.getByRole('button', { name: 'Eigen bedrag' }).click();
  await page.getByLabel('Eigen bedrag (euro, max. € 2)').fill('7.5');
  await expect(page.getByLabel('Eigen bedrag (euro, max. € 2)')).toHaveValue('2');
  await expect(page.getByRole('progressbar', { name: 'Deel van het budget gebruikt' }).first()).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious').map((v) => v.id)).toEqual([]);
  expect(external).toEqual([]);
});

test('testcentrum: hardware staat op "Nog te testen" tot het echt getest is', async ({ page }) => {
  await page.goto('/');
  await createProfile(page, 'Ilias', 2, { firstTime: true });
  await toParent(page);
  await page.getByRole('tab', { name: 'Testcentrum' }).click();
  await expect(page.getByRole('heading', { name: 'Testcentrum voor dit toestel' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'App op het startscherm zetten' })).toBeVisible();
  for (const t of ['Camera', 'Microfoon', 'S Pen']) {
    const item = page.getByRole('listitem').filter({ hasText: t }).first();
    await expect(item).toContainText('Nog te testen');
  }
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious').map((v) => v.id)).toEqual([]);
});

test('schrijfbord: pen, gum, ongedaan maken en opnieuw beginnen', async ({ page }) => {
  await page.goto('/');
  await createProfile(page, 'Sami', 2, { firstTime: true });
  const list = BUILTIN_LISTS.find((l) => l.grade === 2)!;
  await page.getByRole('button', { name: 'Mijn woordendictee' }).click();
  await page.getByText('Oefenlijsten (werken ook zonder internet)').click();
  await page.getByRole('button', { name: `${list.title} (2de lj.)` }).click();
  await page.getByRole('button', { name: /Op de tablet schrijven/ }).click();
  await page.getByRole('button', { name: /Start het dictee/ }).click();
  const pad = page.getByLabel('Schrijfbord voor het dicteewoord');
  const ink = () => pad.evaluate((c: HTMLCanvasElement) => {
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 100 && d[i + 1] < 100 && d[i + 2] < 150) n++; return n;
  });
  const box = (await pad.boundingBox())!;
  const y = box.y + box.height * 0.5;
  const draw = async () => { await page.mouse.move(box.x + 40, y); await page.mouse.down(); for (let j = 1; j <= 10; j++) await page.mouse.move(box.x + 40 + j * 12, y); await page.mouse.up(); };
  const before = await ink();
  await draw();
  const drawn = await ink();
  expect(drawn).toBeGreaterThan(before);
  await page.getByRole('button', { name: 'Gum' }).click();
  await page.mouse.move(box.x + 100, y); await page.mouse.down(); await page.mouse.move(box.x + 101, y); await page.mouse.up();
  expect(await ink()).toBeLessThan(drawn);
  await page.getByRole('button', { name: 'Ongedaan' }).click();
  expect(await ink()).toBe(drawn);
  await page.getByRole('button', { name: 'Opnieuw beginnen' }).click();
  expect(await ink()).toBe(before);
});

test('persoonlijke herhaling: enkel bevestigde fouten van deze lijst; herinnering voor dictee', async ({ page }) => {
  await page.goto('/');
  await createProfile(page, 'Amira', 2, { firstTime: true });
  const list = BUILTIN_LISTS.find((l) => l.grade === 2)!;
  await page.getByRole('button', { name: 'Mijn woordendictee' }).click();
  await page.getByText('Oefenlijsten (werken ook zonder internet)').click();
  await page.getByRole('button', { name: `${list.title} (2de lj.)` }).click();
  await page.getByRole('button', { name: 'Persoonlijke herhaling' }).click();
  await expect(page.getByText('Nog niets te herhalen bij deze lijst.')).toBeVisible();
  await expect(page.getByRole('button', { name: /Start het dictee/ })).toBeDisabled();

  await page.getByRole('button', { name: 'Losse woorden' }).click();
  await page.getByRole('button', { name: /Typen/ }).click();
  await page.getByRole('button', { name: 'Zoals op de lijst' }).click();
  await page.getByRole('button', { name: /Start het dictee/ }).click();
  for (const [k, w] of list.words.entries()) {
    await page.getByLabel('Typ wat je hoort').fill(k === 0 ? w.text + 'x' : w.text);
    await page.getByRole('button', { name: /Klaar, volgend woord/ }).click();
    if (k === 0) await page.getByRole('button', { name: /Volgend woord/ }).click();
  }
  await expect(page.getByText('Je dictee is klaar!')).toBeVisible();
  await page.getByRole('button', { name: 'Bekijk mijn woorden' }).click();
  await page.getByRole('button', { name: 'Terug', exact: true }).click();
  await page.getByRole('button', { name: 'Persoonlijke herhaling' }).click();
  await expect(page.getByText(new RegExp(`\\(1 woorden: ${list.words[0].text}\\)`))).toBeVisible();
  await expect(page.getByRole('button', { name: /Start het dictee/ })).toBeEnabled();

  // Dicteedatum morgen → herinnering in de app
  await page.getByRole('button', { name: 'Bewerk' }).first().click();
  const tomorrow = new Date(Date.now() + 86_400_000).toLocaleDateString('sv-SE');
  await page.getByLabel(/Datum van het dictee/i).fill(tomorrow);
  await page.getByRole('button', { name: /Bewaar/ }).click();
  await expect(page.getByText(/Morgen is het dictee/)).toBeVisible();
});

test('Whisper: ouder ziet uitleg, mislukte download geeft duidelijke melding, staat standaard uit', async ({ page }) => {
  await page.route(/huggingface\.co/, (r) => r.abort());
  await page.goto('/');
  await createProfile(page, 'Jonas', 2, { firstTime: true });
  await toParent(page);
  await page.getByRole('tab', { name: 'Ai & privacy' }).click();
  await expect(page.getByText(/Spraakherkenning op de tablet zelf \(Whisper\)/)).toBeVisible();
  await page.getByRole('button', { name: 'Downloaden en aanzetten' }).click();
  await expect(page.getByText(/Downloaden lukte niet/)).toBeVisible({ timeout: 60_000 });
  expect(await page.evaluate(() => localStorage.getItem('leeravontuur-whisper'))).toBeNull();
});
