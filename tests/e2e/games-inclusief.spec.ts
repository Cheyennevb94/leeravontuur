import { expect, test } from '@playwright/test';
import { createProfile } from './helpers';
import { INCLUSIVE_GAMES, INCLUSIVE_ROUNDS } from '../../src/games/inclusive/data';

// Inclusieve spelletjes (fase 8 december): rustig, zonder klok, met tip en voorlezen.
async function openGames(page: import('@playwright/test').Page, errors: string[]) {
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await createProfile(page, 'Rustig', 2, { firstTime: true });
  await page.getByRole('button', { name: 'Mijn spelletjes' }).click();
  await expect(page.getByRole('heading', { name: 'Rustige spelletjes' })).toBeVisible();
}

test('alle rustige spelletjes staan naast de bestaande en zijn speelbaar tot het einde', async ({ page }) => {
  const errors: string[] = [];
  await openGames(page, errors);
  const list = page.getByTestId('inclusive-games');
  await expect(list.getByRole('button')).toHaveCount(INCLUSIVE_GAMES.length);
  await expect(page.getByRole('button', { name: /Memory/ }).first()).toBeVisible(); // bestaande spelletjes blijven

  for (const g of INCLUSIVE_GAMES.filter((x) => x.id !== 'woordgeheugen')) {
    await page.getByTestId('inclusive-games').getByRole('button', { name: new RegExp(g.title) }).click();
    await expect(page.getByRole('heading', { level: 1, name: new RegExp(g.title) })).toBeVisible();
    for (let i = 0; i < INCLUSIVE_ROUNDS; i++) {
      await expect(page.getByText(`Ronde ${i + 1} van ${INCLUSIVE_ROUNDS}`)).toBeVisible();
      await page.getByRole('button', { name: 'Toon antwoord' }).click();
      await page.getByRole('button', { name: i + 1 < INCLUSIVE_ROUNDS ? 'Volgende' : 'Klaar', exact: true }).click();
    }
    await expect(page.getByRole('heading', { name: 'Goed gewerkt!' })).toBeVisible();
    await expect(page.getByTestId('inclusive-finished').getByRole('status')).toContainText('XP');
    await page.getByRole('button', { name: 'Andere spelletjes' }).click();
  }
  expect(errors).toEqual([]);
});

test('rekenblokjes: juist antwoord met toetsenbord, fout geeft een tip zonder straf', async ({ page }) => {
  const errors: string[] = [];
  await openGames(page, errors);
  await page.getByTestId('inclusive-games').getByRole('button', { name: /Rekenblokjesavontuur/ }).click();
  const prompt = await page.getByText(/^Bouw het getal \d+\.$/).textContent();
  const n = Number(/(\d+)/.exec(prompt!)![1]);
  // Eerst fout: één blokje te weinig of te veel → tip, geen game over.
  await page.getByRole('button', { name: 'Leg een blokje bij' }).focus();
  await page.keyboard.press('Enter');
  if (n !== 1) {
    await page.getByRole('button', { name: 'Controleer' }).click();
    await expect(page.getByText(/Nog niet\. Probeer het nog eens/)).toBeVisible();
    await page.getByRole('button', { name: 'Neem een blokje weg' }).click();
  }
  for (let t = 0; t < Math.floor(n / 10); t++) await page.getByRole('button', { name: 'Leg een staaf van 10 bij' }).click();
  for (let e = 0; e < n % 10; e++) await page.getByRole('button', { name: 'Leg een blokje bij' }).click();
  await expect(page.getByText(`Je bouwde: ${n}`)).toBeVisible();
  await page.getByRole('button', { name: 'Controleer' }).click();
  await expect(page.getByText(/^Juist!/)).toBeVisible();
  expect(errors).toEqual([]);
});

test('woordgeheugen zonder klok: niet-passende kaarten blijven open tot je verder kiest', async ({ page }) => {
  const errors: string[] = [];
  await openGames(page, errors);
  await page.getByTestId('inclusive-games').getByRole('button', { name: /Woordgeheugen/ }).click();
  const closed = page.getByRole('button', { name: /dicht$/ });
  await expect(closed).toHaveCount(12);
  await closed.nth(0).click();
  await expect(page.getByRole('button', { name: /dicht$/ })).toHaveCount(11);
  await page.waitForTimeout(1500); // niets draait vanzelf om
  await expect(page.getByRole('button', { name: /dicht$/ })).toHaveCount(11);
  expect(errors).toEqual([]);
});

test('360 px breed: geen horizontaal scrollen in een spel', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const errors: string[] = [];
  await openGames(page, errors);
  for (const name of [/Klankentrein/, /Getallenjacht/, /Rekenblokjesavontuur/]) {
    await page.getByTestId('inclusive-games').getByRole('button', { name }).click();
    await expect(page.getByTestId('inclusive-round')).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    await page.screenshot({ path: `test-results/inclusief-${String(name).replace(/\W/g, '')}-360.png` });
    await page.getByRole('button', { name: /Terug/ }).first().click();
  }
});

test('aangepast werkboek: leesvriendelijke versie met eigen woorden en aparte antwoordbladen', async ({ page }) => {
  await page.goto('/?werkboek=ned2&van=1&tot=2&aangepast=1&font=opendyslexic&woorden=boterham,trein');
  await expect(page.getByTestId('wb-adapted')).toBeVisible();
  await expect(page.getByTestId('wb-personal')).toContainText('bo·ter·ham');
  await expect(page.getByTestId('wb-answer-sheet')).toHaveCount(2);
  const font = await page.locator('.wb-adapt').evaluate((el) => getComputedStyle(el).fontFamily);
  expect(font).toContain('OpenDyslexic');
});
