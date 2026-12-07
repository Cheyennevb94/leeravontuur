import { expect, test } from '@playwright/test';
import { createProfile } from './helpers';
import { GAMES, ROUNDS_PER_GAME } from '../../src/games/games';

// Elk spel apart: openen, spelen (rondespellen helemaal uit), geen consolefouten.
for (const g of GAMES) {
  test(`spel: ${g.title}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await createProfile(page, 'Speler', 2, { firstTime: true });
    await page.getByRole('button', { name: 'Mijn spelletjes' }).click();
    await page.getByRole('button', { name: new RegExp(g.title) }).click();
    await expect(page.getByRole('heading', { level: 1, name: new RegExp(g.title) })).toBeVisible();

    if (g.kind === 'rounds') {
      for (let i = 0; i < ROUNDS_PER_GAME; i++) {
        await page.getByRole('button', { name: 'Toon antwoord' }).click();
        await page.getByRole('button', { name: i + 1 < ROUNDS_PER_GAME ? 'Volgende' : 'Klaar', exact: true }).click();
      }
      await expect(page.getByRole('heading', { name: 'Goed gespeeld!' })).toBeVisible();
    } else if (g.kind === 'memory') {
      const closed = page.getByRole('button', { name: 'Gesloten kaart' });
      await expect(closed).toHaveCount(12);
      await closed.nth(0).click();
      await expect(page.getByRole('button', { name: 'Gesloten kaart' })).toHaveCount(11);
    } else if (g.kind === 'shop') {
      await expect(page.getByText(/kost/)).toBeVisible();
      await page.getByRole('button', { name: /^Leg / }).first().click();
      await expect(page.getByLabel('Betaalde munten').getByRole('button')).toHaveCount(1);
    } else if (g.kind === 'sort') {
      const pool = page.locator('button[draggable]');
      const n = await pool.count();
      await pool.first().click();
      await page.getByRole('button', { name: /^Doos / }).first().click();
      await expect(page.getByRole('status')).not.toBeEmpty();
      expect(n).toBeGreaterThan(0);
    } else if (g.kind === 'connect') {
      await page.getByRole('button', { name: /Arabische letter/ }).first().click();
      await page.locator('main button:not(.ar):not([disabled])').last().click();
      await expect(page.getByRole('status')).not.toBeEmpty();
    }
    expect(errors, errors.join('\n')).toEqual([]);
  });
}
