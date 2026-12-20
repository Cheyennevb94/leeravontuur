// Herontwerp 13/12: nieuwe avatarstijl kiezen in de kledingkast (opt-in per profiel).
// Bewijst: kiezen, terugzien op het dashboard, bewaard na herladen, kleren blijven,
// terug naar klassiek kan, en de uitleg op het dashboard (Verder oefenen, Huiswerkhulp, Mijn avontuur).
import { expect, test } from '@playwright/test';
import { createProfile, dismissToast } from './helpers';

test('avatarstijl kiezen, bewaren en terugzien op het dashboard', async ({ page }) => {
  await page.goto('/');
  await createProfile(page, 'Yara', 3, { firstTime: true, arabic: false });
  // dashboard: één hoofdactie en de twee vaste plekken
  await expect(page.getByTestId('verder-oefenen')).toContainText('Verder oefenen');
  await expect(page.getByRole('heading', { name: 'Huiswerkhulp' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Mijn avontuur' })).toBeVisible();
  // upgrade dec 2026: een nieuw profiel start met de stijl 'Held'
  await expect(page.locator('[data-stijl-2d="held"]').first()).toBeVisible();

  await page.getByRole('button', { name: 'Kledingkast' }).first().click();
  await expect(page.getByText('Stijl van je figuur')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Held', exact: true })).toHaveAttribute('aria-pressed', 'true');
  // eerst een kleur van de kleren kiezen (moet blijven na de stijlwissel)
  await page.getByRole('tab', { name: /Kleren/ }).click();
  await page.getByRole('button', { name: /Kleur van je bovenstuk: roze|bovenstuk.*roze/i }).first().click().catch(() => undefined);
  const before = await page.evaluate(async () => new Promise<string>((res) => { const r = indexedDB.open('mijn-leeravontuur'); r.onsuccess = () => { const q = r.result.transaction('profiles').objectStore('profiles').getAll(); q.onsuccess = () => res(JSON.stringify(q.result[0].avatar.look)); }; }));

  await page.getByRole('button', { name: 'Cartoon', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Cartoon', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Terug' }).first().click();
  await dismissToast(page);
  // dashboard toont de nieuwe stijl (2D onder geautomatiseerde tests)
  await expect(page.locator('[data-stijl-2d="cartoon"]').first()).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: /Yara/ }).first().click().catch(() => undefined);
  await expect(page.locator('[data-stijl-2d="cartoon"]').first()).toBeVisible();
  const after = await page.evaluate(async () => new Promise<{ look: string; style: string }>((res) => { const r = indexedDB.open('mijn-leeravontuur'); r.onsuccess = () => { const q = r.result.transaction('profiles').objectStore('profiles').getAll(); q.onsuccess = () => res({ look: JSON.stringify(q.result[0].avatar.look), style: q.result[0].avatar.style }); }; }));
  expect(after.style).toBe('cartoon');
  expect(after.look).toBe(before);

  // terug naar klassiek
  await page.getByRole('button', { name: 'Kledingkast' }).first().click();
  await page.getByRole('button', { name: 'Klassiek', exact: true }).click();
  await page.getByRole('button', { name: 'Terug' }).first().click();
  await expect(page.locator('[data-stijl-2d]')).toHaveCount(0);
});
