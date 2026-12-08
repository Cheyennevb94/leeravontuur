// Audit 8/12 punt 4: geen horizontale paginascroll en geen knoppen die buiten beeld vallen,
// op 360, 390, 800 en 1440 px breed, op de belangrijkste schermen (licht en donker).
import { expect, test, type Page } from '@playwright/test';
import { createProfile, PIN, startLesson } from './helpers';

const WIDTHS = [360, 390, 800, 1440];

/** Meet per breedte: paginaoverloop en bedieningselementen die buiten het scherm uitsteken. */
async function checkWidths(page: Page, screen: string) {
  for (const w of WIDTHS) {
    await page.setViewportSize({ width: w, height: w < 700 ? 800 : 1000 });
    await page.waitForTimeout(250);
    const r = await page.evaluate(() => {
      const vw = window.innerWidth;
      const scrollW = document.documentElement.scrollWidth;
      // Elementen in een eigen horizontale scroller (bv. de maandenstrook) tellen niet mee.
      const inScroller = (el: Element) => {
        for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
          const ox = getComputedStyle(p).overflowX;
          if (ox === 'auto' || ox === 'scroll' || ox === 'hidden' || ox === 'clip') return true;
        }
        return false;
      };
      const out: string[] = [];
      for (const el of document.querySelectorAll('button, a[href], input, select, textarea, [role="tab"], h1, h2')) {
        const b = el.getBoundingClientRect();
        if (!b.width || !b.height || getComputedStyle(el).visibility === 'hidden') continue;
        if ((b.left < -1 || b.right > vw + 1) && !inScroller(el)) out.push(`${el.tagName.toLowerCase()} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 40)}" ${Math.round(b.left)}–${Math.round(b.right)}`);
      }
      return { vw, scrollW, out };
    });
    expect.soft(r.scrollW, `${screen} @${w}px: paginabreedte ${r.scrollW} > ${r.vw}`).toBeLessThanOrEqual(r.vw);
    expect.soft(r.out, `${screen} @${w}px: buiten beeld`).toEqual([]);
  }
  await page.setViewportSize({ width: 1280, height: 800 });
}

async function tour(page: Page, label: string) {
  await expect(page.getByText('Hoi Mila!')).toBeVisible();
  await checkWidths(page, `${label} kinddashboard`);
  await page.getByRole('button', { name: 'Ander profiel kiezen' }).click();
  await checkWidths(page, `${label} profielkeuze`);
  await page.getByRole('button', { name: /Mila/ }).first().click();
  await page.getByRole('button', { name: /Start de volgende les/ }).click();
  await checkWidths(page, `${label} les (start)`);
  await startLesson(page);
  await checkWidths(page, `${label} les (vraag)`);
  await page.getByRole('button', { name: 'Terug', exact: true }).click();
  await page.getByRole('button', { name: 'Mijn spelletjes' }).click();
  await checkWidths(page, `${label} spelletjes`);
  await page.getByRole('button', { name: 'Terug', exact: true }).click();
  await page.getByRole('button', { name: 'Kledingkast', exact: true }).click();
  await checkWidths(page, `${label} kledingkast`);
  await page.getByRole('button', { name: 'Terug', exact: true }).click();
  await page.getByRole('button', { name: 'Mijn wereld' }).click();
  await checkWidths(page, `${label} mijn wereld`);
  await page.getByRole('button', { name: 'Terug', exact: true }).click();
  await page.getByRole('button', { name: 'Voor ouders' }).click();
  await page.getByLabel('Pincode', { exact: true }).fill(PIN);
  await page.getByRole('button', { name: 'Openen' }).click();
  await expect(page.getByRole('tab', { name: 'Overzicht' })).toBeVisible();
  await checkWidths(page, `${label} ouderdashboard`);
  for (const tab of ['Gezin & apparaten', 'Schoolrapporten', 'Stem', 'Profielen']) {
    await page.getByRole('tab', { name: tab, exact: true }).click();
    await expect(page.getByRole('tab', { name: tab, exact: true })).toHaveAttribute('aria-selected', 'true');
    await page.waitForTimeout(500);
    await checkWidths(page, `${label} ouder › ${tab}`);
  }
  await page.getByRole('button', { name: 'Terug', exact: true }).first().click();
}

test('geen horizontale scroll of uitstekende knoppen op gsm, tablet en desktop (licht en donker)', async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto('/');
  await checkWidths(page, 'start zonder profiel');
  await createProfile(page, 'Mila', 2, { firstTime: true });
  await tour(page, 'licht');
  await page.getByRole('button', { name: 'Mijn wereld' }).click();
  await page.getByLabel('Donkere modus').click();
  await expect(page.getByLabel('Donkere modus')).toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-dark', 'true');
  await page.getByRole('button', { name: 'Terug', exact: true }).click();
  await tour(page, 'donker');
});
