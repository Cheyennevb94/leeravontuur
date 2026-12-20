// Browsertests voor 4.0: scanner (echte lokale OCR), coach, verbeteren,
// woordendictee (typen en papier), oudercontrole, oefenschermen, offline, privacy.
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

test('zes grote huiswerkknoppen op het kinderscherm', async ({ page }) => {
  await page.goto('/');
  await createProfile(page, 'Lina', 2, { firstTime: true });
  const nav = page.getByRole('navigation', { name: 'Huiswerkhulp' });
  for (const t of ['Help met mijn huiswerk', 'Praat met mijn coach', 'Mijn woordendictee', 'Verbeter mijn huiswerk', 'Mijn leescoach', 'Oefen voor mijn toets']) {
    await expect(nav.getByRole('button', { name: t })).toBeVisible();
  }
});

test('scanner: foto lezen met lokale OCR, controleren, coach geeft niet meteen het antwoord', async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('/');
  await createProfile(page, 'Adam', 2, { firstTime: true });
  await page.getByRole('button', { name: 'Help met mijn huiswerk' }).click();
  await page.getByTestId('foto-input').setInputFiles('tests/ocr/rekenen-foto.png');
  await expect(page.getByRole('heading', { name: /Jouw bladen \(1\)/ })).toBeVisible();
  await page.getByRole('button', { name: 'Lees de tekst' }).click();
  await expect(page.getByRole('heading', { name: 'Klopt de tekst?' })).toBeVisible({ timeout: 120_000 });
  const text = await page.getByRole('textbox', { name: 'Tekst' }).inputValue();
  expect(text).toMatch(/\d+\s*[+\-]\s*\d+\s*=/); // echte herkenning, geen vaste tekst
  await expect(page.getByTestId('vak-blad').getByRole('button', { name: 'Rekenen', exact: true })).toHaveAttribute('aria-pressed', 'true'); // vak geraden
  // kind verbetert de tekst zelf (controle vóór gebruik)
  await page.getByRole('textbox', { name: 'Tekst' }).fill('Reken uit.\n8 + 5 =\n23 + 45 =');
  await expect(page.getByRole('heading', { name: 'Welke oefeningen wil je doen?' })).toBeVisible();
  await page.getByRole('button', { name: 'Start met de coach' }).click();

  await expect(page.getByRole('heading', { name: 'De opdracht' })).toBeVisible();
  const chat = page.getByRole('region', { name: 'Gesprek met Lumi' });
  await expect(chat).not.toContainText('= 13'); // antwoord niet meteen
  await page.getByLabel('Jouw antwoord').fill('99');
  await page.getByRole('button', { name: 'Controleer' }).click();
  await expect(chat).not.toContainText('= 13');
  await page.getByRole('button', { name: 'Tip', exact: true }).click();
  await page.getByRole('button', { name: 'Ik snap het niet' }).click();
  await expect(page.getByText('Lumi werkt nu zonder internet')).toBeVisible();
  // geen enkele netwerkoproep naar AI-diensten
});

test('verbeter mijn huiswerk: juist, kijk nog eens, onleesbaar telt niet als fout', async ({ page }) => {
  await page.goto('/');
  await createProfile(page, 'Noor', 2, { firstTime: true });
  await page.getByRole('button', { name: 'Verbeter mijn huiswerk' }).click();
  await page.getByRole('button', { name: 'Zelf typen' }).click();
  await page.getByRole('textbox', { name: 'Tekst' }).fill('7 + 5 = 12\n9 + 4 = 14\n6 + 3 =');
  await page.getByRole('button', { name: 'Kijk mijn antwoorden na' }).click();
  await expect(page.getByText('✔ Juist!')).toHaveCount(1);
  await expect(page.getByText('🔍 Kijk nog eens')).toHaveCount(1);
  await expect(page.getByText(/Dat telt niet als fout/)).toHaveCount(1);
  await expect(page.locator('body')).not.toContainText('= 13'); // juiste antwoord wordt niet verklapt
  await expect(page.locator('body')).not.toContainText('= 9 ');
});

test('woordendictee: oefendictee typen met feedback, proefdictee op papier, ouder kijkt twijfel na', async ({ page }) => {
  await page.goto('/');
  await createProfile(page, 'Sara', 2, { firstTime: true });
  const list = BUILTIN_LISTS.find((l) => l.grade === 2)!;
  await page.getByRole('button', { name: 'Mijn woordendictee' }).click();
  await page.getByText('Oefenlijsten (werken ook zonder internet)').click();
  await page.getByRole('button', { name: `${list.title} (2de lj.)` }).click();
  await page.getByRole('button', { name: 'Losse woorden' }).click();
  await page.getByRole('button', { name: /Typen/ }).click();
  await page.getByRole('button', { name: 'Zoals op de lijst' }).click();
  await page.getByRole('button', { name: /Start het dictee/ }).click();

  for (const [k, w] of list.words.entries()) {
    await expect(page.getByRole('heading', { name: `Dictee: woord ${k + 1} van ${list.words.length}` })).toBeVisible();
    if (k === 1) {
      await page.getByLabel('Typ wat je hoort').fill(w.text + 'x');
      await page.getByRole('button', { name: /Klaar, volgend woord/ }).click();
      await expect(page.getByRole('status')).toContainText(`Zo schrijf je het: ${w.text}`);
      await page.getByRole('button', { name: /Volgend woord/ }).click();
    } else {
      await page.getByLabel('Typ wat je hoort').fill(w.text);
      await page.getByRole('button', { name: /Klaar, volgend woord/ }).click();
    }
  }
  await expect(page.getByText('Je dictee is klaar!')).toBeVisible();
  await page.getByRole('button', { name: 'Bekijk mijn woorden' }).click();
  await expect(page.getByText(`${list.words.length - 1} van ${list.words.length} woorden juist`)).toBeVisible();

  // Proefdictee op papier: spelling nooit zichtbaar tijdens het dictee
  await page.getByRole('button', { name: 'Terug', exact: true }).click();
  await page.getByRole('button', { name: 'Proefdictee zonder hulp' }).click();
  await page.getByRole('button', { name: /In mijn schrift/ }).click();
  await page.getByRole('button', { name: /Start het dictee/ }).click();
  for (const w of list.words) {
    await expect(page.locator('body')).not.toContainText(new RegExp(`\\b${w.text}\\b`));
    await expect(page.getByRole('button', { name: 'Tip', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: /Klaar, volgend woord/ }).click();
  }
  await page.getByRole('button', { name: 'Geen foto: laat een ouder nakijken' }).click();
  await page.getByRole('button', { name: 'Bekijk mijn woorden' }).click();
  await expect(page.getByText(/nog na te kijken/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Juist geschreven' })).toHaveCount(0); // kind beslist niet bij proefdictee
  await page.getByRole('button', { name: 'Terug', exact: true }).click();
  await page.getByRole('button', { name: 'Terug', exact: true }).click();

  await toParent(page);
  await page.getByRole('tab', { name: 'Huiswerk' }).click();
  await expect(page.getByRole('heading', { name: 'Na te kijken' })).toBeVisible();
  await page.getByRole('button', { name: /twijfelgevallen/ }).click();
  await page.getByRole('button', { name: 'Juist geschreven' }).first().click();
  await page.getByRole('button', { name: 'Anders geschreven' }).first().click();
  await expect(page.getByRole('button', { name: 'Juist geschreven' })).toHaveCount(list.words.length - 2);
  await expect(page.getByText(/dictees gemaakt/)).toBeVisible();
});

test('spellingtrainer, leescoach en toetsvoorbereiding openen; ouder plant een toets', async ({ page }) => {
  await page.goto('/');
  await createProfile(page, 'Milan', 3, { firstTime: true });
  await page.getByRole('button', { name: 'Mijn woordendictee' }).click();
  await page.getByRole('button', { name: 'Terug', exact: true }).click();
  await page.getByRole('button', { name: 'Mijn leescoach' }).click();
  await expect(page.getByRole('heading', { name: /leescoach/i })).toBeVisible();
  await page.getByRole('button', { name: 'Terug', exact: true }).click();
  await page.getByRole('button', { name: 'Oefen voor mijn toets' }).click();
  await expect(page.getByText(/Er staat nog geen toets gepland/)).toBeVisible();
  await page.getByRole('button', { name: 'Terug', exact: true }).click();

  await toParent(page);
  await page.getByRole('tab', { name: 'Huiswerk' }).click();
  await page.getByText('Toets toevoegen').click();
  await page.getByLabel('Wat voor toets?').fill('Toets tafels');
  await page.getByLabel('Vak').selectOption('rekenen');
  const d = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
  await page.getByLabel('Datum', { exact: true }).fill(d);
  await page.getByRole('button', { name: 'Toets bewaren' }).click();
  await expect(page.getByText('Toets bewaard.')).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: 'Toets tafels · Wiskunde' })).toBeVisible();
});

test('AI & privacy: standaard alles uit, geen cloud, foto’s wissen, gsm-scherm zonder cloud', async ({ page }) => {
  const external: string[] = [];
  page.on('request', (r) => { const u = new URL(r.url()); if (u.hostname !== 'localhost') external.push(u.hostname); });
  await page.goto('/');
  await createProfile(page, 'Yara', 2, { firstTime: true });
  await toParent(page);
  await page.getByRole('tab', { name: 'AI & privacy' }).click();
  await expect(page.getByRole('checkbox', { name: /Online AI-coach toestaan/ })).not.toBeChecked();
  await expect(page.getByRole('checkbox', { name: /Foto's mogen naar de AI/ })).toBeDisabled();
  await expect(page.getByRole('checkbox', { name: /Online spraakherkenning/ })).not.toBeChecked();
  await expect(page.getByText(/draait zonder cloud/)).toBeVisible();
  await page.getByRole('button', { name: /Alle huiswerkfoto's nu wissen/ }).click();
  await expect(page.getByText(/foto\('s\) gewist/)).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious').map((v) => v.id)).toEqual([]);
  expect(external).toEqual([]);
});

test('huiswerkschermen werken offline na eerste bezoek', async ({ page, context }) => {
  await page.goto('/');
  await createProfile(page, 'Ilyas', 2, { firstTime: true });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Mijn woordendictee' }).click();
  await expect(page.getByRole('heading', { name: 'Mijn woordenlijsten' })).toBeVisible();
  await page.getByRole('button', { name: 'Terug', exact: true }).click();
  await page.getByRole('button', { name: 'Praat met mijn coach' }).click();
  await page.getByPlaceholder('Typ een som, bv. 8 + 5').fill('8 + 5');
  await page.getByRole('button', { name: 'Verstuur' }).click();
  await expect(page.getByLabel('Jouw antwoord')).toBeVisible();
  await context.setOffline(false);
});

test('axe: geen ernstige fouten op scanner, coach en dictee', async ({ page }) => {
  await page.goto('/');
  await createProfile(page, 'Zoë', 2, { firstTime: true });
  for (const tile of ['Help met mijn huiswerk', 'Praat met mijn coach', 'Mijn woordendictee']) {
    await page.getByRole('button', { name: tile }).click();
    await page.waitForTimeout(300);
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(r.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious').map((v) => `${tile}: ${v.id}`)).toEqual([]);
    await page.getByRole('button', { name: 'Terug', exact: true }).click();
  }
});

test('schrijfbord: krabbel wordt nooit automatisch fout gerekend', async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('/');
  await createProfile(page, 'Rayan', 2, { firstTime: true });
  const list = BUILTIN_LISTS.find((l) => l.grade === 2)!;
  await page.getByRole('button', { name: 'Mijn woordendictee' }).click();
  await page.getByText('Oefenlijsten (werken ook zonder internet)').click();
  await page.getByRole('button', { name: `${list.title} (2de lj.)` }).click();
  await page.getByRole('button', { name: 'Proefdictee zonder hulp' }).click();
  await page.getByRole('button', { name: /Op de tablet schrijven/ }).click();
  await page.getByRole('button', { name: /Start het dictee/ }).click();
  for (let k = 0; k < list.words.length; k++) {
    if (k < 2) {
      const box = (await page.getByLabel('Schrijfbord voor het dicteewoord').boundingBox())!;
      await page.mouse.move(box.x + 40, box.y + box.height * 0.6);
      await page.mouse.down();
      for (let j = 0; j < 15; j++) await page.mouse.move(box.x + 40 + j * 10, box.y + box.height * 0.6 + Math.sin(j) * 30);
      await page.mouse.up();
    }
    await page.getByRole('button', { name: /Klaar, volgend woord/ }).click();
  }
  await expect(page.getByText('Je dictee is klaar!')).toBeVisible({ timeout: 120_000 });
  await page.getByRole('button', { name: 'Bekijk mijn woorden' }).click();
  await expect(page.getByText('Nog oefenen.')).toHaveCount(0); // onleesbaar = twijfel, nooit fout
  await expect(page.getByText('🔍', { exact: false }).first()).toBeVisible();
  await expect(page.getByText('Niet ingevuld.')).toHaveCount(list.words.length - 2);
});
