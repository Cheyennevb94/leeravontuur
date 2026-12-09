import { expect, test, type Page } from '@playwright/test';
import { createProfile } from './helpers';
import { tasksFor } from '../../src/literacy/tasks';
import { modulesForGrade } from '../../src/literacy/modules';
import type { AtelierTask } from '../../src/literacy/types';

// Lees- en spellingatelier (Inclusief 8/12, punt 2 en 3).
const SHOTS = process.env.ATELIER_SHOTS;
const shot = async (page: Page, name: string) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true }); };

async function openAtelier(page: Page, errors: string[], grade: 3 | 4 = 3) {
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await createProfile(page, 'Lezer', grade, { firstTime: true, arabic: false });
  await page.getByTestId('tegel-atelier').click();
  await expect(page.getByRole('navigation', { name: 'Onderdelen van het atelier' })).toBeVisible();
}

/** Zoek de opdracht die nu op het scherm staat (b/d niveau 1: elk woord heeft een eigen gat). */
async function currentBd(page: Page): Promise<AtelierTask & { kind: 'choice' }> {
  const shown = (await page.getByTestId('atelier-woord').getAttribute('aria-label'))!.replace(' … ', '_');
  const t = tasksFor('bd', 1, 3).find((x) => x.kind === 'choice' && x.display === shown);
  if (!t || t.kind !== 'choice') throw new Error(`Onbekende opdracht ${shown}`);
  return t;
}

test('overzicht, uitleg, oefenen met Lumi, pauze en verder, beloning', async ({ page }) => {
  const errors: string[] = [];
  await openAtelier(page, errors);
  const nav = page.getByRole('navigation', { name: 'Onderdelen van het atelier' });
  await expect(nav.getByRole('button')).toHaveCount(modulesForGrade(3).length);
  await expect(page.getByText(/te controleren door een leerkracht of logopedist/)).toBeVisible();
  await shot(page, 'atelier-overzicht');

  await nav.locator('[data-module="bd"]').click();
  await expect(page.getByTestId('atelier-uitleg')).toContainText('Voorbeeld');
  await expect(page.getByRole('button', { name: /Niveau 2/ })).toBeDisabled();
  await page.getByTestId('atelier-start').click();
  await expect(page.getByText('Opdracht 1 van 6')).toBeVisible();
  await expect(page.getByTestId('lumi-bericht')).toContainText('Neem je tijd');
  await shot(page, 'atelier-opdracht');

  // Eerste opdracht: eerst het verkeerde kaartje → tip, één keuze minder, geen straf.
  const t1 = await currentBd(page);
  const wrong = t1.options.find((o) => o !== t1.answer)!;
  await page.getByRole('group', { name: 'Kies een antwoord' }).getByRole('button', { name: wrong, exact: true }).click();
  await expect(page.getByTestId('lumi-bericht')).toContainText('Bijna');
  await expect(page.getByRole('group', { name: 'Kies een antwoord' }).getByRole('button', { name: wrong, exact: true })).toHaveCount(0);
  await page.getByRole('group', { name: 'Kies een antwoord' }).getByRole('button', { name: t1.answer, exact: true }).click();
  await expect(page.getByTestId('lumi-bericht')).toContainText(/Goed|Knap|doorgezet|Stap/);
  await page.getByTestId('atelier-volgende').click();

  // "Ik ben moe" → pauzevoorstel → pauze; voortgang bewaard → verder waar je was.
  await page.getByRole('button', { name: 'Ik ben moe' }).click();
  await expect(page.getByTestId('lumi-bericht')).toContainText('pauzeren');
  await shot(page, 'atelier-lumi-pauze');
  await page.getByTestId('pauze-nemen').click();
  await expect(page.getByText('Je pauze is bewaard')).toBeVisible();
  await page.reload();
  await page.getByTestId('tegel-atelier').click();
  await expect(page.getByText(/Verder waar je was/)).toContainText('opdracht 2');
  await page.getByTestId('atelier-verder').click();
  await expect(page.getByText('Opdracht 2 van 6')).toBeVisible();

  // Rest juist beantwoorden (eventuele herhaling van opdracht 1 komt achteraan).
  for (;;) {
    const t = await currentBd(page);
    await page.getByRole('group', { name: 'Kies een antwoord' }).getByRole('button', { name: t.answer, exact: true }).click();
    const btn = page.getByTestId('atelier-volgende');
    const last = (await btn.innerText()).includes('Klaar');
    await btn.click();
    if (last) break;
  }
  await expect(page.getByTestId('atelier-klaar')).toContainText('Goed gewerkt');
  await expect(page.getByTestId('atelier-klaar')).toContainText('10 XP');
  await expect(page.getByTestId('atelier-klaar')).toContainText('Niveau 2 staat nu open');
  await page.getByRole('button', { name: 'Naar het atelier' }).click();
  await expect(page.getByRole('navigation', { name: 'Onderdelen van het atelier' }).locator('[data-module="bd"]')).toContainText('Niveau 2');
  expect(errors).toEqual([]);
});

test('woordkaartjes met het toetsenbord; na drie pogingen doen we het samen', async ({ page }) => {
  const errors: string[] = [];
  await openAtelier(page, errors);
  await page.locator('[data-module="zinsbouw"]').click();
  await page.getByTestId('atelier-start').click();
  const tiles = page.getByRole('group', { name: 'Kaartjes' });
  const shown = await tiles.getByRole('button').filter({ hasNotText: 'Opnieuw' }).allInnerTexts();
  const t = tasksFor('zinsbouw', 1, 3).find((x) => x.kind === 'build' && [...x.tiles].sort().join('|') === [...shown].map((s) => s.trim()).sort().join('|'));
  if (!t || t.kind !== 'build') throw new Error('zin niet gevonden');

  // Toetsenbord: Tab naar het kaartje en Enter.
  for (const word of t.answer) {
    const b = tiles.getByRole('button', { name: word, exact: true }).and(page.locator(':not([disabled])')).first();
    await b.focus();
    await page.keyboard.press('Enter');
  }
  await expect(page.getByTestId('lumi-bericht')).toContainText(/Goed|Knap|klopt|Mooi|Super|Netjes/);
  await shot(page, 'atelier-zinsbouw');
  await page.getByTestId('atelier-volgende').click();

  // Volgende zin drie keer verkeerd leggen → Lumi legt anders uit → samen doen.
  const shown2 = (await tiles.getByRole('button').filter({ hasNotText: 'Opnieuw' }).allInnerTexts()).map((s) => s.trim());
  const t2 = tasksFor('zinsbouw', 1, 3).find((x) => x.kind === 'build' && [...x.tiles].sort().join('|') === [...shown2].sort().join('|'));
  if (!t2 || t2.kind !== 'build') throw new Error('zin 2 niet gevonden');
  const wrongOrder = [...t2.answer].reverse();
  for (let attempt = 1; attempt <= 3; attempt++) {
    for (const word of wrongOrder) {
      const b = tiles.getByRole('button', { name: word, exact: true }).and(page.locator(':not([disabled])')).first();
      if (await b.count()) await b.click();
    }
    if (attempt === 2) await expect(page.getByTestId('lumi-bericht')).toContainText('andere manier');
  }
  await expect(page.getByTestId('lumi-bericht')).toContainText('samen');
  await expect(page.getByTestId('atelier-antwoordvak')).toContainText(t2.answer.join(''));
  await shot(page, 'atelier-samen');
  expect(errors).toEqual([]);
});

test('begrijpend lezen met de vraag boven de antwoorden; dictee typen zonder straf', async ({ page }) => {
  const errors: string[] = [];
  await openAtelier(page, errors, 4);
  await page.locator('[data-module="begrijpend"]').click();
  await page.getByTestId('atelier-start').click();
  const passage = page.getByRole('article');
  await expect(passage).toBeVisible();
  // De vraag staat boven de antwoorden.
  const qBox = await page.locator('#atelier-opdracht').boundingBox();
  const aBox = await page.getByRole('group', { name: 'Kies een antwoord' }).boundingBox();
  expect(qBox!.y).toBeLessThan(aBox!.y);
  await shot(page, 'atelier-begrijpend');

  await page.goto('/');
  await page.getByTestId('tegel-atelier').click();
  await page.locator('[data-module="dictee"]').click();
  await page.getByTestId('atelier-start').click();
  const sentence = await page.locator('form p').first().innerText();
  const t = tasksFor('dictee', 1, 4).find((x) => x.kind === 'type' && x.sentence.replace('___', '').replace(/\s+/g, ' ').trim() === sentence.replace(/\s+/g, ' ').trim());
  if (!t || t.kind !== 'type') throw new Error(`dictee niet gevonden: ${sentence}`);
  await page.getByTestId('atelier-invoer').fill(`${t.answer}x`);
  await page.getByRole('button', { name: 'Klaar', exact: true }).click();
  await expect(page.getByTestId('lumi-bericht')).toContainText('Bijna');
  await page.getByTestId('atelier-invoer').fill(t.answer.toUpperCase());
  await page.getByRole('button', { name: 'Klaar', exact: true }).click();
  await expect(page.getByTestId('atelier-volgende')).toBeVisible();
  expect(errors).toEqual([]);
});
