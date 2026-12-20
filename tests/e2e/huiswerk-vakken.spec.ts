// 20/12: huiswerkfoto's van alle soorten door de ECHTE app (lokale OCR, geen AI).
// Controleert vooral dat rekenhuiswerk nooit meer als Nederlandse taaloefening
// verwerkt wordt, en dat een onleesbare foto geen verzonnen opdrachten geeft.
import { expect, test, type Page } from '@playwright/test';
import { createProfile } from './helpers';

test.describe.configure({ mode: 'serial' });

const AREA_BUTTON: Record<string, string> = { rekenen: 'Rekenen', meetkunde: 'Meetkunde', spelling: 'Spelling', dictee: 'Dictee', 'begrijpend-lezen': 'Begrijpend lezen', wo: 'Wereldoriëntatie' };

async function scan(page: Page, file: string) {
  await page.getByRole('button', { name: 'Help met mijn huiswerk' }).click();
  await page.getByTestId('foto-input').setInputFiles(`tests/ocr/hw/${file}.png`);
  await expect(page.getByRole('heading', { name: /Jouw bladen \(1\)/ })).toBeVisible();
  await page.getByRole('button', { name: 'Lees de tekst' }).click();
  await expect(page.getByRole('heading', { name: 'Klopt de tekst?' })).toBeVisible({ timeout: 120_000 });
}

const CASES: { file: string; area: string; math: boolean }[] = [
  { file: 'optellen', area: 'rekenen', math: true },
  { file: 'aftrekken', area: 'rekenen', math: true },
  { file: 'tafels', area: 'rekenen', math: true },
  { file: 'deelsommen', area: 'rekenen', math: true },
  { file: 'breuken', area: 'rekenen', math: true },
  { file: 'klok', area: 'rekenen', math: true },
  { file: 'geld', area: 'rekenen', math: true },
  { file: 'meetkunde', area: 'meetkunde', math: true },
  { file: 'vraagstuk', area: 'rekenen', math: true },
  { file: 'handgeschreven', area: 'rekenen', math: true },
  { file: 'spelling', area: 'spelling', math: false },
  { file: 'dictee', area: 'dictee', math: false },
  { file: 'lezen', area: 'begrijpend-lezen', math: false }
];

test.beforeEach(async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto('/');
  await createProfile(page, 'Yara', 3, { firstTime: true });
});

for (const c of CASES) {
  test(`foto ${c.file}: vak ${c.area}${c.math ? ', nooit taaloefening' : ''}`, async ({ page }) => {
    await scan(page, c.file);
    await expect(page.getByTestId('vak-blad').getByRole('button', { name: AREA_BUTTON[c.area], exact: true })).toHaveAttribute('aria-pressed', 'true');
    if (c.math) {
      for (const t of await page.getByTestId('oef-vak').allInnerTexts()) expect(t).not.toMatch(/Nederlands|Spelling|Begrijpend|Dictee/);
    }
    await page.getByRole('button', { name: 'Start met de coach' }).click();
    const card = page.getByTestId('hulpkaart');
    await expect(card).toBeVisible();
    const area = await card.getAttribute('data-area');
    if (c.math) {
      expect(['rekenen', 'meetkunde']).toContain(area);
      // De oude fout: rekenhuiswerk kreeg een taaluitleg ("zin per zin", "belangrijkste woord").
      await expect(page.getByRole('region', { name: 'Gesprek met Lumi' })).not.toContainText(/zin per zin|belangrijkste woord/);
    } else expect(area).toBe(c.area);
  });
}

test('gemengd werkblad: rekenen, spelling en WO per opdracht', async ({ page }) => {
  await scan(page, 'gemengd');
  const vakken = (await page.getByTestId('oef-vak').allInnerTexts()).join(' | ');
  expect(vakken).toMatch(/Rekenen/);
  expect(vakken).toMatch(/Spelling/);
  expect(vakken).toMatch(/Wereldoriëntatie/);
});

test('onleesbare foto: niets verzinnen, betere foto vragen, vak moet gekozen worden', async ({ page }) => {
  await scan(page, 'onleesbaar');
  await expect(page.getByText('Ik ga niets verzinnen.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Welke oefeningen wil je doen?' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Neem een betere foto' })).toBeVisible();
});

test('rekenen: kind verbetert een verkeerd geraden vak, hulpkaart met tips, nakijken en oplossing pas na pogingen', async ({ page }) => {
  await page.getByRole('button', { name: 'Help met mijn huiswerk' }).click();
  await page.getByRole('button', { name: 'Zelf typen' }).click();
  await page.getByRole('textbox', { name: 'Tekst' }).fill('Vul aan.\n7 x __ = 42');
  await expect(page.getByTestId('vak-blad').getByRole('button', { name: 'Rekenen', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Start met de coach' }).click();
  const card = page.getByTestId('hulpkaart');
  await expect(card.getByTestId('onderwerp')).toContainText('ontbrekend getal');
  await card.getByRole('button', { name: 'Geef een tip' }).click();
  await expect(card.getByRole('list', { name: 'Tips' })).toContainText('hoeveel');
  await expect(card.getByRole('button', { name: 'Toon de oplossing' })).toHaveCount(0);
  await card.getByLabel('Jouw antwoord').fill('5');
  await card.getByRole('button', { name: 'Kijk na' }).click();
  await expect(card.getByTestId('feedback')).toContainText('Nog niet');
  await expect(card.getByTestId('feedback')).not.toContainText('6');
  await card.getByLabel('Jouw antwoord').fill('7');
  await card.getByRole('button', { name: 'Kijk na' }).click();
  await card.getByRole('button', { name: 'Toon de oplossing' }).click();
  await expect(card.getByTestId('oplossing')).toContainText('7 × 6 = 42');
  await card.getByLabel('Jouw antwoord').fill('6');
  await card.getByRole('button', { name: 'Kijk na' }).click();
  await expect(card.getByTestId('feedback')).toContainText('Juist');
  // vak handmatig aanpassen blijft bewaard
  await card.getByTestId('vak-keuze').selectOption('meetkunde');
  await expect(page.getByTestId('hulpkaart')).toHaveAttribute('data-area', 'meetkunde');
  // verder oefenen met de oefenbank
  await page.getByTestId('hulpkaart').getByTestId('vak-keuze').selectOption('rekenen');
  await page.getByTestId('oefen-onderwerp').click();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});
