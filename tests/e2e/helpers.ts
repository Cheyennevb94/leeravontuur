import { expect, type Page } from '@playwright/test';
import { findLesson } from '../../src/content/program';
import type { Question } from '../../src/domain/types';

export const PIN = '2580';

export async function createProfile(page: Page, name: string, grade: 1 | 2 | 3 | 4 | 5 | 6 = 2, opts: { firstTime?: boolean; theme?: string; arabic?: boolean; start?: 'schooljaar' | 'eigen' } = {}) {
  // Inclusief 8/12: een nieuw toestel start op de welkomstpagina ("Profiel aanmaken" = nieuw profiel).
  const fresh = page.getByRole('button', { name: 'Profiel aanmaken' }).first();
  await expect(page.getByRole('button', { name: 'Nieuw profiel' }).or(fresh).first()).toBeVisible();
  if (await fresh.isVisible()) await fresh.click();
  else await page.getByRole('button', { name: 'Nieuw profiel' }).click();
  const pin = page.getByLabel('Pincode', { exact: true });
  await pin.fill(PIN);
  if (opts.firstTime) await page.getByLabel('Herhaal pincode').fill(PIN);
  await page.getByRole('button', { name: opts.firstTime ? 'Pincode bewaren' : 'Openen' }).click();
  await page.getByLabel(/Hoe noemen we je/).fill(name);
  await page.getByRole('button', { name: 'Volgende' }).click();
  await page.getByRole('button', { name: `${grade}${grade === 1 ? 'ste' : 'de'} leerjaar`, exact: true }).click();
  await page.getByRole('button', { name: 'Volgende' }).click();
  await page.getByRole('button', { name: 'Volgende' }).click();
  await page.getByRole('button', { name: opts.theme ?? 'Oceaanwereld' }).click();
  await page.getByRole('button', { name: 'Volgende' }).click();
  // 7.0: oudere tests beginnen bij de startweek (eigen tempo); nieuwe tests kiezen 'schooljaar'.
  if ((opts.start ?? 'eigen') === 'eigen') await page.getByLabel(/Bij de startweek/).check();
  // Arabisch en islamitische inhoud staan standaard uit; de meeste tests zetten het aan.
  if (opts.arabic ?? true) await page.getByLabel(/Arabisch en islamitische inhoud tonen/).check();
  await page.getByRole('button', { name: 'Profiel maken' }).click();
  await expect(page.getByText(`Hoi ${name}!`)).toBeVisible();
  await dismissToast(page);
}

/** Sluit de offline-melding als die er staat (die verdwijnt ook vanzelf). */
export async function dismissToast(page: Page) {
  const close = page.getByRole('button', { name: 'Sluiten', exact: true });
  if (await close.isVisible().catch(() => false)) await close.click({ timeout: 3000 }).catch(() => undefined);
}

export async function answer(page: Page, q: Question) {
  switch (q.kind) {
    case 'choice':
    case 'listen':
      await page.getByRole('group').getByRole('button', { name: q.answer, exact: true }).click();
      break;
    case 'input':
      await page.locator('input.option').fill(q.answer);
      break;
    case 'order': {
      const used = new Set<number>();
      for (const tok of q.answer) {
        const idx = q.tokens.findIndex((t, i) => t === tok && !used.has(i));
        used.add(idx);
        // de nog niet gekozen tokens staan in de onderste rij, in oorspronkelijke volgorde
        const remaining = q.tokens.map((t, i) => ({ t, i })).filter((x) => !used.has(x.i) || x.i === idx);
        const pos = remaining.findIndex((x) => x.i === idx);
        await page.getByTestId('order-pool').getByRole('button').nth(pos).click();
      }
      break;
    }
    case 'clock': {
      const hBtn = page.getByRole('button', { name: 'Kleine wijzer verder' });
      for (let i = 0; i < q.hours % 12; i++) await hBtn.click();
      const mBtn = page.getByRole('button', { name: 'Grote wijzer 5 minuten verder' });
      for (let i = 0; i < q.minutes / 5; i++) await mBtn.click();
      break;
    }
    case 'numberline': {
      const i = (q.answer - q.min) / q.step;
      await page.getByRole('group', { name: 'Getallenlijn' }).getByRole('button').nth(i).click();
      break;
    }
  }
}

/** Speelt een les volledig juist uit. */
export async function playLesson(page: Page, lessonId: string, tired = 'Fris') {
  const lesson = findLesson(lessonId)!;
  await page.getByRole('button', { name: new RegExp(lesson.title) }).first().click();
  await startLesson(page, tired);
  for (const [i, q] of lesson.questions.entries()) {
    await expect(page.getByRole('heading', { level: 2, name: q.prompt })).toBeVisible();
    await answer(page, q);
    await page.getByRole('button', { name: 'Controleer' }).click();
    await page.getByRole('button', { name: i + 1 < lesson.questions.length ? 'Volgende' : 'Klaar' }).click();
  }
  await expect(page.getByText('Les klaar!')).toBeVisible();
}

/** Startscherm van een les: gevoel kiezen (en eventueel stand), dan Start. */
export async function startLesson(page: Page, tired = 'Fris', mode?: 'Rustig' | 'Normaal' | 'Extra uitdaging') {
  await page.getByRole('radio', { name: new RegExp(tired) }).click();
  if (mode) await page.getByRole('radio', { name: new RegExp(mode) }).click();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
}
