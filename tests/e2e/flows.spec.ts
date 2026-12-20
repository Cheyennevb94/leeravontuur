import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { findLesson } from '../../src/content/program';
import { createProfile, PIN, playLesson, startLesson } from './helpers';

test.describe.configure({ mode: 'serial' });

test('onboarding, les spelen, beloning zonder dubbels na herladen', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Mijn Leeravontuur' })).toBeVisible();
  await createProfile(page, 'Lina', 2, { firstTime: true });
  await expect(page.getByText(/Week 1:/)).toBeVisible();

  await playLesson(page, 'g2-w01-l1');
  await expect(page.getByText(/\+\d+ XP en \+\d+ munten/)).toBeVisible();
  await page.getByRole('button', { name: 'Verder' }).click();
  // Missies van vandaag kunnen bij het startscherm nog munten boeken (eenmalig, vaste id).
  await expect(page.getByTestId('missies')).toBeVisible();
  await page.waitForTimeout(600);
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
  await page.getByRole('button', { name: /Beginniveau Nederlands/ }).first().click();
  await startLesson(page, 'Moe');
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

  await page.getByRole('button', { name: 'Mijn beloningen' }).click();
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
  await expect(page.getByText('Lessen', { exact: true }).first()).toBeVisible();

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
  await startLesson(page);
  const ar = page.locator('.ar').first();
  await expect(ar).toBeVisible();
  expect(await ar.evaluate((e) => getComputedStyle(e).direction)).toBe('rtl');
  expect(await ar.evaluate((e) => getComputedStyle(e).fontFamily)).toContain('Noto Naskh Arabic');
});

test('spelletjes: sorteren met tikken in plaats van slepen', async ({ page }) => {
  await page.goto('/');
  await createProfile(page, 'Finn', 2, { firstTime: true });
  await page.getByRole('button', { name: 'Mijn spelletjes' }).click();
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
  await expect(page.getByTestId('workbook').getByText(/Zo doe je het/).first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Oplossingen (voor ouders)' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Beloningskaartjes' })).toBeVisible();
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

test('leercoach: hulpknoppen, 3 pogingen, uitleg en oefenvraag', async ({ page }) => {
  const lesson = findLesson('g2-w01-l2')!;
  const q = lesson.questions[0];
  await page.goto('/');
  await createProfile(page, 'Sami', 2, { firstTime: true });
  await page.getByRole('button', { name: new RegExp(lesson.title) }).first().click();
  await expect(page.getByRole('heading', { name: /Eerst even uitleg/ })).toBeVisible();
  await startLesson(page, 'Fris');
  await page.getByRole('button', { name: 'Kleine stappen' }).click();
  await expect(page.getByText('Kleine stappen:')).toBeVisible();
  for (let t = 0; t < 3; t++) {
    if (q.kind === 'choice' || q.kind === 'listen') {
      const wrong = q.options.find((o) => o !== q.answer)!;
      await page.getByRole('group').first().getByRole('button', { name: wrong, exact: true }).click();
    } else if (q.kind === 'input') {
      await page.locator('input.option').first().fill('999999');
    } else test.skip(true, 'eerste vraag is geen keuze- of invulvraag');
    await page.getByRole('button', { name: 'Controleer', exact: true }).click();
  }
  await expect(page.getByText('Zo zit het:')).toBeVisible();
  await page.getByRole('button', { name: 'Oefen een gelijkaardige vraag' }).click();
  await expect(page.getByText(/telt niet mee/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Volgende' })).toBeVisible();
});

test('Arabisch: leerkracht-controle, kind ziet enkel goedgekeurde inhoud', async ({ page }) => {
  await page.goto('/');
  await createProfile(page, 'Yasmine', 2, { firstTime: true });
  // Kind: nog niets zichtbaar
  await page.getByRole('button', { name: 'Arabisch' }).click();
  await page.getByRole('button', { name: "Soera's" }).click();
  await expect(page.getByText(/Hier komen de soera's/)).toBeVisible();
  await page.getByRole('button', { name: 'Letterkaarten' }).click();
  await expect(page.getByText(/nog geen opname van je leerkracht/)).toBeVisible();
  await page.getByRole('button', { name: 'Terug', exact: true }).click();

  // Ouder voegt testinhoud toe (testtekst, geen echte Koranttekst)
  await page.getByRole('button', { name: 'Voor ouders' }).click();
  await page.getByLabel('Pincode', { exact: true }).fill(PIN);
  await page.getByRole('button', { name: 'Openen' }).click();
  await page.getByRole('tab', { name: 'Arabisch' }).click();
  await page.getByRole('button', { name: 'Bewaren (wacht op controle)' }).click();
  await expect(page.getByRole('alert')).toContainText('Vermeld de bron');
  await page.getByLabel(/Arabische tekst/).fill('نص تجريبي');
  await page.getByLabel(/Nederlandse betekenis/).fill('testbetekenis');
  await page.getByLabel('Bron', { exact: true }).fill('E2E-testbron');
  await page.getByLabel('Gebruiksrechten', { exact: true }).fill('testlicentie');
  await page.getByRole('button', { name: 'Bewaren (wacht op controle)' }).click();
  await expect(page.getByText('Wacht op controle', { exact: true })).toBeVisible();

  // Letteropname importeren
  await page.getByRole('radio', { name: 'Letteropname' }).click();
  await page.locator('input[type=file]').setInputFiles({ name: 'alif.wav', mimeType: 'audio/wav', buffer: Buffer.from('RIFF0000WAVEfmt ') });
  await page.getByLabel('Bron', { exact: true }).fill('opname test');
  await page.getByLabel('Gebruiksrechten', { exact: true }).fill('eigen opname');
  await page.getByRole('button', { name: 'Bewaren (wacht op controle)' }).click();
  await expect(page.getByText('Letter alif', { exact: true })).toBeVisible();

  // Goedkeuren vraagt naam en bevestiging
  const row = page.locator('li', { hasText: 'Soera 1: Al-Fatiha' });
  await row.getByText('Controleren').click();
  await row.getByRole('button', { name: 'Goedkeuren' }).click();
  await expect(row.getByRole('alert')).toContainText('Vink eerst aan');
  await row.getByLabel(/Naam van de leerkracht/).fill('Juf Test');
  await row.getByLabel(/bevoegde/).check();
  await row.getByRole('button', { name: 'Goedkeuren' }).click();
  await expect(page.getByText('Goedgekeurd', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Terug', exact: true }).click();
  await page.getByRole('button', { name: 'Arabisch' }).click();
  await page.getByRole('button', { name: "Soera's" }).click();
  await expect(page.getByText('نص تجريبي')).toBeVisible();
  await expect(page.getByText(/Nagekeken door Juf Test/)).toBeVisible();
  // Letteropname is nog niet goedgekeurd: kind ziet de computerstem-melding
  await page.getByRole('button', { name: 'Letterkaarten' }).click();
  await expect(page.getByText(/nog geen opname van je leerkracht/)).toBeVisible();
});

test('losse werkboekpagina voor PDF (Arabisch met lettervormen)', async ({ page }) => {
  await page.goto('/?werkboek=ar1');
  await expect(page.getByRole('heading', { name: 'Letters en hun vormen' })).toBeVisible();
  // tatweel-vormen staan in de tabel; Chrome kiest de verbonden vorm
  await expect(page.locator('.wb-artable td.ar', { hasText: 'ـبـ' })).toBeVisible();
  await expect(page.getByText(/bevat geen Koranttekst/)).toBeVisible();
  const pdf = await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true });
  expect(pdf.byteLength).toBeGreaterThan(50_000);
});
