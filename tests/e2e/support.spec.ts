import { expect, test, type Page } from '@playwright/test';
import { answer, createProfile, PIN } from './helpers';
import { findLesson } from '../../src/content/program';

// Deel 4: persoonlijke leerondersteuning (leesmodus, rustig lezen, registratie per poging).
const SHOTS = process.env.SUPPORT_SHOTS;
const shot = async (page: Page, name: string) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: false }); };

async function openParentTab(page: Page) {
  await page.getByRole('button', { name: 'Voor ouders' }).click();
  await page.getByLabel('Pincode', { exact: true }).fill(PIN);
  await page.getByRole('button', { name: 'Openen' }).click();
  await expect(page.getByRole('heading', { name: 'Ouderdashboard' })).toBeVisible();
  await page.getByRole('tab', { name: 'Persoonlijke leerondersteuning' }).click();
  await expect(page.getByTestId('leerondersteuning')).toBeVisible();
}

const attr = (page: Page, name: string) => page.evaluate((n) => document.documentElement.getAttribute(n), name);

test('zonder leerondersteuning verandert er niets', async ({ page }) => {
  await page.goto('/');
  await createProfile(page, 'Lotte', 2, { firstTime: true });
  expect(await attr(page, 'data-read')).toBe('off');
  await expect(page.getByRole('button', { name: /Rustig lezen/ })).toHaveCount(0);
  await expect(page.getByTestId('leesliniaal')).toHaveCount(0);
});

test('ouder zet leesondersteuning aan: leesmodus in de hele app, Arabisch blijft gewoon, hulp wordt geregistreerd', async ({ page }) => {
  await page.goto('/');
  await createProfile(page, 'Noor', 2, { firstTime: true });
  await openParentTab(page);
  await expect(page.getByText(/geen behandeling/)).toBeVisible();
  await expect(page.getByText(/werken niet voor iedereen/)).toBeVisible();
  await expect(page.getByText(/dyslexie/i)).toHaveCount(0);

  await page.getByRole('radio', { name: 'OpenDyslexic' }).click();
  await page.getByRole('radiogroup', { name: 'Ruimte tussen letters' }).getByRole('radio', { name: 'Veel meer' }).click();
  await page.getByRole('radio', { name: 'Crème' }).click();
  await page.getByLabel(/Lettergrepen tonen/).check();
  await page.getByLabel(/Moeilijke woorden aantikken/).check();
  await page.getByLabel(/Leesliniaal/).check();
  await page.getByLabel(/Getallenlijn/).check();
  await expect(page.getByText('Bewaard.')).toBeVisible();
  const preview = page.getByTestId('voorbeeld-ondersteuning');
  await expect(preview.locator('figure').nth(1)).toContainText('bo·ter·ham');
  await expect(preview.locator('figure').nth(0)).toContainText('boterham');
  await shot(page, '1-oudertab-leerondersteuning');
  // In de ouderomgeving zelf verandert de leesmodus niets.
  expect(await attr(page, 'data-read')).toBeNull();

  await page.getByRole('button', { name: 'Terug', exact: true }).click();
  await expect(page.getByText('Hoi Noor!')).toBeVisible();
  expect(await attr(page, 'data-read')).toBe('on');
  expect(await attr(page, 'data-read-font')).toBe('opendyslexic');
  expect(await page.evaluate(() => getComputedStyle(document.body).fontFamily)).toContain('OpenDyslexic');
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(251, 246, 233)');
  // Lettertype komt van de eigen site (geen CDN).
  await page.evaluate(() => document.fonts.load('16px OpenDyslexic'));
  const fontUrls = await page.evaluate(() => performance.getEntriesByType('resource').map((e) => e.name).filter((n) => /opendyslexic/i.test(n)));
  expect(fontUrls.length).toBeGreaterThan(0);
  for (const u of fontUrls) expect(new URL(u).origin).toBe(new URL(page.url()).origin);

  // Rustig lezen
  const calm = page.getByRole('button', { name: /Rustig lezen/ });
  await calm.click();
  await expect(calm).toHaveAttribute('aria-pressed', 'true');
  expect(await attr(page, 'data-calm')).toBe('true');

  // Les: lettergrepen in de vraag, liniaal zichtbaar, pogingen registreren de hulp.
  const lesson = findLesson('g2-w01-l1')!;
  await page.getByRole('button', { name: new RegExp(lesson.title) }).first().click();
  await page.getByRole('radio', { name: /Fris/ }).click();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByTestId('leesliniaal')).toBeVisible();
  await expect(page.locator('h2.rt').first()).toBeVisible();
  await page.mouse.move(400, 300);
  await shot(page, '2-les-met-leesmodus');
  // Liniaal wegklikken en terugzetten.
  await page.getByRole('button', { name: /Liniaal weg/ }).click();
  await expect(page.getByTestId('leesliniaal')).toHaveCount(0);
  await page.getByRole('button', { name: 'Liniaal terug' }).click();
  await expect(page.getByTestId('leesliniaal')).toBeVisible();

  // Eerste vraag beantwoorden en kijken wat er bij de poging bewaard werd.
  await answer(page, lesson.questions[0]);
  await page.getByRole('button', { name: 'Controleer' }).click();
  await expect(page.getByRole('button', { name: 'Volgende' })).toBeVisible();
  const support = await page.evaluate(() => new Promise<string[] | undefined>((res, rej) => {
    const r = indexedDB.open('mijn-leeravontuur');
    r.onerror = () => rej(r.error);
    r.onsuccess = () => {
      const g = r.result.transaction('attempts').objectStore('attempts').getAll();
      g.onsuccess = () => { res((g.result as { support?: string[] }[])[0]?.support); r.result.close(); };
    };
  }));
  expect(support).toEqual(expect.arrayContaining(['lettertype', 'lettergrepen', 'leesliniaal', 'rustig-lezen', 'achtergrond', 'afstand']));

  // Arabisch schrift: nooit OpenDyslexic en geen extra letterafstand.
  await page.getByRole('button', { name: 'Terug', exact: true }).click();
  await page.getByRole('button', { name: 'Arabisch' }).click();
  await page.getByRole('button', { name: /les 1/ }).click();
  await page.getByRole('radio', { name: /Fris/ }).click();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  const ar = page.locator('.ar').first();
  await expect(ar).toBeVisible();
  expect(await ar.evaluate((e) => getComputedStyle(e).fontFamily)).toContain('Noto Naskh Arabic');
  expect(await ar.evaluate((e) => getComputedStyle(e).fontFamily)).not.toContain('OpenDyslexic');
  expect(await ar.evaluate((e) => getComputedStyle(e).letterSpacing)).toBe('normal');
});

test('kind past de leeshulp zelf aan en tikt een woord aan', async ({ page }) => {
  await page.goto('/');
  await createProfile(page, 'Mats', 2, { firstTime: true });
  await page.getByRole('button', { name: 'Mijn wereld' }).click();
  await page.getByRole('button', { name: 'Leeshulp aanpassen' }).click();
  await page.getByRole('radio', { name: 'Verdana' }).click();
  await expect.poll(() => attr(page, 'data-read-font')).toBe('verdana');
  await page.getByLabel(/Moeilijke woorden aantikken/).check();
  await page.getByRole('button', { name: /bos: tik voor uitleg/ }).click();
  await expect(page.getByTestId('woordkaart')).toContainText('Een plek met heel veel bomen.');
  await shot(page, '3-kind-leeshulp-woordkaart');
  // Rustig lezen verschijnt zodra er leeshulp aanstaat.
  await expect(page.getByRole('button', { name: /Rustig lezen/ })).toBeVisible();
});
