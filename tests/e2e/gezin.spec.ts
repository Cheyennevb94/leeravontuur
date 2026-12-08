// Audit 8/12 (punt 1 en 6): tab "Gezin & apparaten" en AI-budget standaard € 0.
import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { createProfile, PIN } from './helpers';

async function toParent(page: Page) {
  await page.getByRole('button', { name: 'Voor ouders' }).click();
  await page.getByLabel('Pincode', { exact: true }).fill(PIN);
  await page.getByRole('button', { name: 'Openen' }).click();
  await expect(page.getByRole('heading', { name: 'Ouderdashboard' })).toBeVisible();
}

test('Gezin & apparaten: eigen tab, zonder cloud duidelijke uitleg, geen netwerkverkeer', async ({ page }) => {
  const external: string[] = [];
  page.on('request', (r) => { const u = new URL(r.url()); if (u.hostname !== 'localhost') external.push(u.hostname); });
  await page.goto('/');
  await createProfile(page, 'Noor', 3, { firstTime: true });
  await toParent(page);
  await page.getByRole('tab', { name: 'Gezin & apparaten' }).click();
  await expect(page.getByRole('heading', { name: 'Gezin & apparaten' })).toBeVisible();
  await expect(page.getByText(/draait zonder cloud/)).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious').map((v) => v.id)).toEqual([]);
  // AI-tab verwijst naar het nieuwe tabblad en het budget staat op € 0
  await page.getByRole('tab', { name: 'Ai & privacy' }).click();
  await expect(page.getByRole('group', { name: 'Maandbudget kiezen' }).getByRole('button', { name: '€ 0', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText(/Maximum: € 2 per gezin per maand/)).toBeVisible();
  expect(external).toEqual([]);
});
