// Upgrade december 2026: de 'Held'-avatar en de avonturenwereld.
// Bewijst: aanpassen in de kledingkast (kapsel, huid, sproetjes) wordt bewaard,
// de lichte 2D-weergave is met de hand te kiezen, en het dashboard en de kaart
// tonen missies, gebieden en medailles (zonder iets te kopen).
import { expect, test, type Page } from '@playwright/test';
import { createProfile, dismissToast } from './helpers';

const readAvatar = (page: Page) => page.evaluate(async () => new Promise<{ look: Record<string, unknown>; style?: string }>((res) => {
  const r = indexedDB.open('mijn-leeravontuur');
  r.onsuccess = () => { const q = r.result.transaction('profiles').objectStore('profiles').getAll(); q.onsuccess = () => res(q.result[0].avatar); };
}));

test('kledingkast: held aanpassen en bewaren', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-08T09:00:00+01:00'));
  await page.goto('/');
  await createProfile(page, 'Amal', 3, { firstTime: true, arabic: false, start: 'schooljaar' });
  await page.getByRole('button', { name: 'Kledingkast' }).first().click();
  await expect(page.getByRole('button', { name: 'Held', exact: true })).toHaveAttribute('aria-pressed', 'true');

  // gezicht: heel donkere huid en sproetjes
  const skins = page.getByRole('button', { name: /^Huidskleur:/ });
  expect(await skins.count()).toBeGreaterThanOrEqual(8);
  await skins.last().click();
  await page.getByRole('button', { name: 'Met sproetjes' }).click();
  // haar: afro, daarna hoofddoek (inclusieve keuzes)
  await page.getByRole('tab', { name: /Haar/ }).click();
  await page.getByRole('button', { name: 'Afro', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Afro', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Hoofddoek', exact: true }).click();

  await expect.poll(async () => (await readAvatar(page)).look.hair).toBe('hoofddoek');
  const saved = await readAvatar(page);
  expect(saved.look.freckles).toBe(true);
  expect(saved.style).toBe('held');

  // na herladen nog steeds zo, op het dashboard als held
  await page.reload();
  await page.getByRole('button', { name: /Amal/ }).first().click().catch(() => undefined);
  await expect(page.getByText('Hoi Amal!')).toBeVisible();
  await expect(page.locator('[data-stijl-2d="held"]').first()).toBeVisible();
  expect((await readAvatar(page)).look.hair).toBe('hoofddoek');
});

test('lichte 2D-weergave met de hand kiezen', async ({ page }) => {
  await page.goto('/');
  // start in 3D (zoals op een gewoon toestel), daarna met de hand naar 2D
  await page.evaluate(() => localStorage.setItem('lv-avatar-modus', '3d'));
  await page.reload();
  await createProfile(page, 'Bo', 2, { firstTime: true, arabic: false });
  await page.getByRole('button', { name: 'Kledingkast' }).first().click();
  const group = page.getByRole('group', { name: 'Weergave van je avatar' });
  // zonder WebGL (sommige testtoestellen) is er geen keuze: dan is 2D al de standaard
  if (await group.isVisible().catch(() => false)) {
    await group.getByRole('button', { name: 'Lichte tekening' }).click();
    await expect(group.getByRole('button', { name: 'Lichte tekening' })).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => localStorage.getItem('lv-avatar-modus'))).toBe('2d');
  }
  await expect(page.locator('[data-stijl-2d="held"]').first()).toBeVisible();
  await page.getByRole('button', { name: 'Terug' }).first().click();
  await dismissToast(page);
  // dashboard: 2D-held en geen WebGL-canvas in de avatarknop
  const hero = page.getByRole('button', { name: 'Mijn avatar aanpassen' });
  await expect(hero.locator('[data-stijl-2d="held"]')).toBeVisible();
  await expect(hero.locator('canvas')).toHaveCount(0);
});

test('avonturenwereld: missies, gebieden en medailles', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-08T09:00:00+01:00'));
  await page.goto('/');
  await createProfile(page, 'Mila', 3, { firstTime: true, arabic: false, start: 'schooljaar' });
  // drie missies van vandaag, nog niets klaar, geen timer of aankoop
  const missions = page.getByTestId('missies');
  await expect(missions.getByRole('heading', { name: 'Missies van vandaag' })).toBeVisible();
  await expect(missions.locator('.mission')).toHaveCount(3);
  await expect(missions.getByLabel('0 van 3 missies klaar')).toBeVisible();
  await expect(missions).not.toContainText(/kopen|koop/i);
  // dashboard: de vaste labels blijven
  await expect(page.getByRole('heading', { name: 'Huiswerkhulp' })).toBeVisible();
  // kaart: vier gebieden, het eerste open, de rest op slot tot je lessen maakt
  const areas = page.getByTestId('gebieden');
  await areas.scrollIntoViewIfNeeded();
  await expect(areas.locator('.area')).toHaveCount(4);
  await expect(areas.locator('.area[data-open="true"]')).toHaveCount(1);
  await expect(areas.locator('.area').nth(1)).toContainText(/Nog \d+ less?en?/);
  await expect(areas.getByLabel('Brons: nog niet')).toBeVisible();
});
