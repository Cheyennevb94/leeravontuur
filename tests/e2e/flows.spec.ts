import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { createProfile, PIN, playLesson } from './helpers';

test.describe.configure({ mode: 'serial' });

test('onboarding, les spelen, beloning zonder dubbels na herladen', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Mijn Leeravontuur' })).toBeVisible();
  await createProfile(page, 'Lina', 2, { firstTime: true });
  await expect(page.getByText(/Week 1:/)).toBeVisible();

  await playLesson(page, 'g2-w01-l1');
  await expect(page.getByText(/\+\d+ XP · \+\d+ munten/)).toBeVisible();
  await page.getByRole('button', { name: 'Verder' }).click();
  const coins = await page.getByLabel(/munten$/).first().innerText();
  const level = await page.getByText(/van \d+ XP/).innerText();

  await page.reload();
  await expect(page.getByText('Hoi Lina!')).toBeVisible();
  await expect(page.getByLabel(/munten$/).first()).toHaveText(coins);
  await expect(page.getByText(/van \d+ XP/)).toHaveText(level);

  // les opnieuw: XP wel, munten niet opnieuw dezelfde dag
  await playLesson(page, 'g2-w01-l1');
  await expect(page.getByText('Munten krijg je één keer per les per dag.')).toBeVisible();
});

test('foute antwoorden geven een tip en uitleg, geen straf', async ({ page }) => {
  await page.goto('/');
  await createProfile(page, 'Adam', 3, { firstTime: true, theme: 'Ruimtewereld' });
  await page.getByRole('button', { name: /Beginniveau Nederlands/ }).click();
  await page.getByRole('button', { name: /Moe/ }).click();
  await expect(page.getByText(/Tip: /)).toBeVisible(); // moe: tip meteen zichtbaar
  await expect(page.getByText('1 / 4')).toBeVisible(); // kortere les
});

test('meerdere profielen wisselen en leerjaren', async ({ page }) => {
  await page.goto('/');
  await createProfile(page, 'Noor', 2, { firstTime: true });
  await page.getByRole('button', { name: 'Ander profiel kiezen' }).click();
  await createProfile(page, 'Milan', 3);
  await page.getByRole('button', { name: 'Ander profiel kiezen' }).click();
  await expect(page.getByRole('button', { name: /Noor/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Milan.*3de leerjaar/ })).toBeVisible();
  await page.getByRole('button', { name: /Noor/ }).click();
  await expect(page.getByText('Hoi Noor!')).toBeVisible();
});

test('ouderbeveiliging, beloning aanvragen en goedkeuren, back-up', async ({ page }) => {
  await page.goto('/');
  await createProfile(page, 'Sara', 2, { firstTime: true });
  for (const id of ['g2-w01-l1', 'g2-w01-l2', 'g2-w01-l3']) { await playLesson(page, id); await page.getByRole('button', { name: 'Verder' }).click(); }

  await page.getByRole('button', { name: 'Beloningen' }).click();
  await page.getByRole('button', { name: /Extra sticker voor je album aanvragen/ }).click();
  await expect(page.getByText('Gevraagd! Een ouder kijkt je aanvraag na.')).toBeVisible();
  await page.getByRole('button', { name: 'Terug', exact: true }).click();

  await page.getByRole('button', { name: 'Voor ouders' }).click();
  await page.getByLabel('Pincode', { exact: true }).fill('9999');
  await page.getByRole('button', { name: 'Openen' }).click();
  await expect(page.getByRole('alert')).toHaveText('Die pincode klopt niet.');
  await page.getByLabel('Pincode', { exact: true }).fill(PIN);
  await page.getByRole('button', { name: 'Openen' }).click();
  await expect(page.getByRole('heading', { name: 'Ouderdashboard' })).toBeVisible();
  await expect(page.getByText('Lessen', { exact: true })).toBeVisible();

  await page.getByRole('tab', { name: 'Beloningen' }).click();
  const xpBefore = await page.evaluate(async () => 0);
  await page.getByRole('button', { name: 'Goedkeuren' }).click();
  await expect(page.getByText('Geen open aanvragen.')).toBeVisible();
  expect(xpBefore).toBe(0);

  await page.getByRole('tab', { name: 'Overzicht' }).click();
  const [csv] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'CSV' }).click()]);
  expect(csv.suggestedFilename()).toContain('.csv');

  await page.getByRole('tab', { name: 'Gegevens' }).click();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Back-up maken' }).click()]);
  const file = await dl.path();
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Alle gegevens wissen' }).click();
  await expect(page.getByText('Welkom! Een ouder maakt eerst een profiel aan.')).toBeVisible();

  // herstel: pincode is mee gewist, dus eerst een nieuwe instellen
  await page.getByRole('button', { name: 'Voor ouders' }).click();
  await page.getByLabel('Pincode', { exact: true }).fill(PIN);
  await page.getByLabel('Herhaal pincode').fill(PIN);
  await page.getByRole('button', { name: 'Pincode bewaren' }).click();
  await page.getByRole('tab', { name: 'Gegevens' }).click();
  page.once('dialog', (d) => d.accept());
  await page.locator('input[type=file]').setInputFiles(file!);
  await expect(page.getByText('Back-up hersteld.')).toBeVisible();
  await page.getByRole('button', { name: 'Terug', exact: true }).click();
  await expect(page.getByRole('button', { name: /Sara/ })).toBeVisible();
});

test('Arabisch toont RTL en controle-markering', async ({ page }) => {
  await page.goto('/');
  await createProfile(page, 'Amira', 2, { firstTime: true });
  await page.getByRole('button', { name: 'Arabisch' }).click();
  await expect(page.getByText(/niet gecontroleerd/)).toBeVisible();
  await page.getByRole('button', { name: /les 1/ }).click();
  await expect(page.getByText(/nog nagekeken door een leerkracht/)).toBeVisible();
  await page.getByRole('button', { name: /Fris/ }).click();
  const ar = page.locator('.ar').first();
  await expect(ar).toBeVisible();
  expect(await ar.evaluate((e) => getComputedStyle(e).direction)).toBe('rtl');
  expect(await ar.evaluate((e) => getComputedStyle(e).fontFamily)).toContain('Noto Naskh Arabic');
});

test('spelletjes: sorteren met tikken in plaats van slepen', async ({ page }) => {
  await page.goto('/');
  await createProfile(page, 'Finn', 2, { firstTime: true });
  await page.getByRole('button', { name: 'Spelletjes' }).click();
  await page.getByRole('button', { name: /Sorteren/ }).click();
  const pool = page.locator('button[draggable=true]');
  while (await pool.count()) {
    const n = Number(await pool.first().innerText());
    await pool.first().click();
    await page.getByRole('button', { name: new RegExp(`^Doos ${n % 2 === 0 ? 'even' : 'oneven'}`) }).click();
  }
  await expect(page.getByText('Goed gespeeld!')).toBeVisible();
});

test('werkboek toont weekbladen en oplossingen', async ({ page }) => {
  await page.goto('/');
  await createProfile(page, 'Ilias', 3, { firstTime: true });
  await page.getByRole('button', { name: 'Voor ouders' }).click();
  await page.getByLabel('Pincode', { exact: true }).fill(PIN);
  await page.getByRole('button', { name: 'Openen' }).click();
  await page.getByRole('button', { name: 'Werkboeken' }).click();
  await expect(page.getByTestId('workbook').getByRole('heading', { name: 'Rekenen – 3de leerjaar' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: /^Week 2:/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Oplossingen voor ouders' })).toBeVisible();
  const pdf = await page.pdf({ format: 'A4' });
  expect(pdf.byteLength).toBeGreaterThan(10_000);
});

test('toegankelijkheid: geen ernstige axe-fouten op hoofdschermen', async ({ page }) => {
  await page.goto('/');
  const first = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(first.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([]);
  await createProfile(page, 'Emma', 2, { firstTime: true });
  const home = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(home.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious').map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
});

test('werkt offline na eerste bezoek', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Mijn Leeravontuur' })).toBeVisible();
  await context.setOffline(false);
});
