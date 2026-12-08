// 7.0: schoolkalender (8 december 2026), avonturenkaart zonder overlap,
// begrijpend lezen met zichtbare vraag, toetsvoorbereiding met Start oefenen.
import { expect, test, type Page } from '@playwright/test';
import { createProfile, dismissToast, PIN, startLesson } from './helpers';

const WIDTHS = [320, 360, 375, 390, 412, 430, 480, 600, 768, 820, 1024, 1280, 1440, 1920];

async function fixDate(page: Page) {
  await page.clock.setFixedTime(new Date('2026-12-08T09:00:00+01:00'));
}

/** Geen enkel paar elementen mag overlappen; geen horizontale scroll. */
async function assertNoOverlap(page: Page, selector: string) {
  const boxes = await page.locator(selector).evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, t: (e.textContent ?? '').slice(0, 30) }; }));
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    const overlap = a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1;
    expect(overlap, `overlap: "${a.t}" en "${b.t}"`).toBe(false);
  }
}
async function assertNoHorizontalScroll(page: Page) {
  const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  expect(sw, 'horizontale scroll').toBeLessThanOrEqual(iw + 1);
}

test('8 december 2026: schooljaar 2026–2027, december is de huidige wereld, eerdere maanden niet afgewerkt', async ({ page }) => {
  await fixDate(page);
  await page.goto('/');
  await createProfile(page, 'Mila', 3, { firstTime: true, arabic: false, start: 'schooljaar' });
  await expect(page.getByText(/Schooljaar 2026–2027 · nu: december/)).toBeVisible();
  await expect(page.getByRole('heading', { name: /Het sneeuwkoninkrijk/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Week 15, 7 dec tot 13 dec: 0 van 4 lessen, deze week/ })).toHaveAttribute('aria-current', 'step');
  await expect(page.getByRole('heading', { name: /^Week 15:/ })).toBeVisible();
  // kerstvakantie zichtbaar als vakantieweek
  await expect(page.getByRole('button', { name: /Week 17, .*Kerstvakantie/ })).toBeVisible();
  // september: niets automatisch afgewerkt
  await page.getByRole('button', { name: /^september/ }).click();
  await expect(page.getByRole('heading', { name: /Het magische leerbos/ })).toBeVisible();
  const sept = page.locator('.adv-stone');
  const n = await sept.count();
  expect(n).toBeGreaterThanOrEqual(4);
  for (let i = 0; i < n; i++) await expect(sept.nth(i)).not.toHaveAttribute('data-state', 'done');
  await expect(page.getByText(/0 van \d+ lessen van september gedaan/)).toBeVisible();
  await page.getByRole('button', { name: 'Terug naar december' }).click();
  await expect(page.getByRole('heading', { name: /Het sneeuwkoninkrijk/ })).toBeVisible();
});

test('avonturenkaart en startscherm: geen overlap en geen horizontale scroll op 14 breedtes', async ({ page }) => {
  await fixDate(page);
  await page.goto('/');
  await createProfile(page, 'Mila', 3, { firstTime: true, arabic: false, start: 'schooljaar' });
  for (const w of WIDTHS) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.locator('#trailtitle').scrollIntoViewIfNeeded();
    await assertNoHorizontalScroll(page);
    await assertNoOverlap(page, '.adv-stone, .adv-card');
    await assertNoOverlap(page, '.adv-month');
    // alle maandknoppen en stenen zijn minstens 44 px groot
    for (const box of await page.locator('.adv-stone, .adv-month').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => Math.min(r.width, r.height)))) expect(box).toBeGreaterThanOrEqual(44);
    if ([320, 390, 820, 1280].includes(w)) await page.screenshot({ path: `screenshots/7.0/kaart-${w}.png`, fullPage: true });
  }
});

test('begrijpend lezen: de vraag staat in een kader vlak boven de antwoorden', async ({ page }) => {
  await fixDate(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await createProfile(page, 'Mila', 3, { firstTime: true, arabic: false, start: 'schooljaar' });
  await page.getByRole('button', { name: /^Week 16,/ }).click();
  await page.getByRole('button', { name: /Begrijpend lezen/ }).first().click();
  await startLesson(page);
  const box = page.getByRole('region', { name: 'De vraag' });
  await expect(box).toBeVisible();
  await expect(box.getByText('Vraag', { exact: true })).toBeVisible();
  // de tekst staat vóór de vraag, de antwoorden in het kader
  const textY = await page.locator('article.card').boundingBox();
  const boxY = await box.boundingBox();
  expect(textY!.y).toBeLessThan(boxY!.y);
  await expect(box.getByRole('group')).toBeVisible();
  await page.getByRole('link', { name: 'Naar de vraag ↓' }).click();
  await expect(box.locator('h2')).toBeInViewport();
  await page.screenshot({ path: 'screenshots/7.0/lezen-390.png', fullPage: true });
  await page.setViewportSize({ width: 1280, height: 800 });
  await assertNoHorizontalScroll(page);
  await page.screenshot({ path: 'screenshots/7.0/lezen-1280.png', fullPage: true });
});

test('toets tafel van 2 en 5: duidelijke Start oefenen, proeftoets en oefenplan', async ({ page }) => {
  await fixDate(page);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  await createProfile(page, 'Mila', 3, { firstTime: true, arabic: false, start: 'schooljaar' });
  await page.getByRole('button', { name: 'Oefen voor mijn toets' }).click();
  await page.getByRole('button', { name: 'Toets toevoegen' }).click();
  await page.getByLabel('Wat voor toets?').fill('Toets tafel van 2 en 5');
  await page.getByLabel('Datum').fill('2026-12-11');
  await page.getByRole('button', { name: 'Bewaar' }).click();
  await expect(page.getByText(/Leerstof: tafels van 2 en 5/)).toBeVisible();
  await expect(page.getByText(/nog 3 dagen/)).toBeVisible();
  await expect(page.getByText('Proeftoets', { exact: true }).last()).toBeVisible();
  await assertNoHorizontalScroll(page);
  await page.screenshot({ path: 'screenshots/7.0/toets-360.png', fullPage: true });
  const start = page.getByRole('button', { name: 'Start oefenen' });
  await expect(start).toBeVisible();
  const b = await start.boundingBox();
  expect(b!.height).toBeGreaterThanOrEqual(48);
  await start.click();
  await expect(page.getByText(/Oefenen: Toets tafel van 2 en 5/).first()).toBeVisible();
  await dismissToast(page);
});

test('Frans en Samen leven en geloven: Frans voor het 3de leerjaar, levensbeschouwing pas na controle', async ({ page }) => {
  await fixDate(page);
  await page.goto('/');
  await createProfile(page, 'Mila', 3, { firstTime: true, arabic: false, start: 'schooljaar' });
  await dismissToast(page);
  await page.getByRole('button', { name: 'Frans' }).click();
  await expect(page.getByRole('heading', { name: 'Frans' }).first()).toBeVisible();
  await page.getByRole('button', { name: /terug/i }).first().click();
  await page.getByRole('button', { name: 'Samen leven en geloven' }).click();
  await expect(page.getByText('Hier komen kaartjes over het vak')).toBeVisible();
});

for (const grade of [1, 4, 6] as const) {
  test(`leerjaar ${grade}: profiel, les starten en avonturenkaart zonder overlap`, async ({ page }) => {
    await fixDate(page);
    await page.goto('/');
    await createProfile(page, 'Noor', grade, { firstTime: true, arabic: false, start: 'schooljaar' });
    await assertNoHorizontalScroll(page);
    await expect(page.locator('.adv-stone').first()).toBeVisible();
    await assertNoOverlap(page, '.adv-stone, .adv-card');
  });
}

test('rapportanalyse: ouder vult een rapport zelf in, niets bewaard zonder bevestiging', async ({ page }) => {
  await page.goto('/');
  await createProfile(page, 'Mila', 3, { firstTime: true, arabic: false });
  await page.getByRole('button', { name: 'Voor ouders' }).click();
  await page.getByLabel('Pincode', { exact: true }).fill(PIN);
  await page.getByRole('button', { name: 'Openen' }).click();
  await page.getByRole('button', { name: 'Schoolrapport toevoegen' }).click();
  await expect(page.getByRole('tab', { name: 'Schoolrapporten' })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('button', { name: 'Nieuw rapport' }).click();
  await page.getByRole('button', { name: /Zelf invullen/ }).click();
  await expect(page.getByRole('heading', { name: 'Kijk de resultaten na' })).toBeVisible();
  const score = page.getByLabel('Score regel 1');
  if (await score.isVisible().catch(() => false)) {
    await score.fill('7');
    await page.getByLabel('Maximum regel 1').fill('10');
  }
  await page.getByRole('button', { name: 'Bewaar en analyseer' }).click();
  await expect(page.getByRole('heading', { name: 'Kijk de resultaten na' })).toBeVisible();
  await page.getByLabel('Klopt met het rapport').first().check();
  await page.getByRole('button', { name: 'Bewaar en analyseer' }).click();
  await expect(page.getByRole('heading', { name: 'Oefenvoorstel' })).toBeVisible();
});

test('nieuw schooljaar: ouder bevestigt de overgang, alles blijft bewaard en het vorige leerjaar blijft te herhalen', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-05-03T10:00:00+02:00'));
  await page.goto('/');
  await createProfile(page, 'Mila', 3, { firstTime: true, arabic: false });
  // Eind juni: de ouder krijgt de vraag
  await page.clock.setFixedTime(new Date('2027-06-20T10:00:00+02:00'));
  await page.reload();
  await page.getByRole('button', { name: /Mila/ }).first().click().catch(() => {});
  await page.getByRole('button', { name: 'Voor ouders' }).click();
  await page.getByLabel('Pincode', { exact: true }).fill(PIN);
  await page.getByRole('button', { name: 'Openen' }).click();
  const banner = page.getByRole('region', { name: 'Nieuw schooljaar voor Mila' });
  await expect(banner.getByText('Gaat Mila na de zomer naar het 4de leerjaar?')).toBeVisible();
  await banner.getByRole('button', { name: 'Ja, naar het 4de leerjaar' }).click();
  await expect(banner).toHaveCount(0);
  await page.getByRole('button', { name: 'Terug' }).first().click();
  await expect(page.getByRole('button', { name: 'Herhaal 3de leerjaar' })).toBeVisible();
  await page.getByRole('button', { name: 'Herhaal 3de leerjaar' }).click();
  await expect(page.getByRole('button', { name: 'Herhaal 3de leerjaar' })).toHaveAttribute('aria-pressed', 'true');
});

test('3D-werelden: missiekaart, eindmissie, vorige/volgende wereld en geluid standaard uit', async ({ page }) => {
  await fixDate(page);
  await page.addInitScript(() => localStorage.setItem('lv-kaart-modus', '3d'));
  await page.goto('/');
  await createProfile(page, 'Mila', 3, { firstTime: true, arabic: false, start: 'schooljaar' });
  const map = page.getByTestId('kaart-3d');
  await expect(map).toHaveAttribute('data-world', 'sneeuwrijk');
  await expect(map).toHaveAttribute('data-loading', 'false', { timeout: 20000 });
  // huidige week automatisch gekozen, missie van deze week
  await expect(page.locator('.adv-3d-mission')).toContainText('Missie van deze week · week 15');
  await expect(page.getByRole('button', { name: 'Geluid uit' })).toHaveAttribute('aria-pressed', 'false');
  // weeklabels overlappen niet
  const boxes = await map.locator('.adv-3d-label').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => ({ x: r.left, y: r.top, w: r.width, h: r.height })));
  expect(boxes.length).toBeGreaterThanOrEqual(5);
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    expect(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h).toBe(false);
  }
  // eerdere week: herhaalmissie, opent dezelfde week als de knoppen eronder
  await map.locator('.adv-3d-label', { hasText: 'Week 14' }).click();
  await expect(page.locator('.adv-3d-mission')).toContainText('Herhaalmissie · week 14');
  await page.locator('.adv-3d-mission').getByRole('button', { name: 'Open week 14' }).click();
  await expect(page.getByRole('button', { name: /^Week 14,/ })).toHaveAttribute('aria-pressed', 'true');
  // eindmissie
  await map.locator('.adv-3d-label.is-finale').click();
  await expect(page.locator('.adv-3d-mission')).toContainText('Zet de sterren op de toren van het ijspaleis.');
  // volgende wereld
  await page.getByRole('button', { name: 'Wereld van januari' }).click();
  await expect(map).toHaveAttribute('data-world', 'ruimte');
  await expect(map).toHaveAttribute('data-loading', 'false', { timeout: 20000 });
  await expect(page.getByRole('heading', { name: /Het ruimteavontuur/ })).toBeVisible();
  await page.getByRole('button', { name: 'Wereld van december' }).click();
  await expect(map).toHaveAttribute('data-world', 'sneeuwrijk');
});

test('3D-eiland: laadt, toont de wereld van december en de weekknoppen blijven werken', async ({ page }) => {
  await fixDate(page);
  await page.addInitScript(() => localStorage.setItem('lv-kaart-modus', '3d'));
  await page.goto('/');
  await createProfile(page, 'Mila', 3, { firstTime: true, arabic: false, start: 'schooljaar' });
  const map = page.getByTestId('kaart-3d');
  await expect(map.locator('canvas')).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('button', { name: '3D-eiland' })).toHaveAttribute('aria-pressed', 'true');
  await map.scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  await map.screenshot({ path: 'screenshots/7.0/kaart-3d-desktop.png' });
  await expect(map).not.toHaveAttribute('data-failed', 'true');
  expect(await map.locator('canvas').evaluate((c: HTMLCanvasElement) => c.width * c.height)).toBeGreaterThan(10000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(500);
  await map.scrollIntoViewIfNeeded();
  await map.screenshot({ path: 'screenshots/7.0/kaart-3d-gsm.png' });
  await assertNoHorizontalScroll(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.getByRole('button', { name: /^Week 16,/ }).click();
  await expect(page.getByRole('button', { name: /^Week 16,/ })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Gewone kaart' }).click();
  await expect(map).toHaveCount(0);
  await assertNoHorizontalScroll(page);
});
