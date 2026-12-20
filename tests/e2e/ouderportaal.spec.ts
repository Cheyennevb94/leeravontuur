// Ouderportaal (tabblad Voortgang) en demo-huiswerkhulp met voorbeeldbladen.
// Bewijst: alle onderdelen werken achter de pincode, eigen oefeningen en dagdoel komen
// bij het kind terecht, foto's enkel zolang ze bewaard blijven, en er gaat geen enkel
// verzoek naar Supabase of Anthropic (ook niet in de demo, die niets bewaart).
import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { createProfile, PIN } from './helpers';
import { findLesson } from '../../src/content/program';
import { seed } from './portalSeed';

test.describe.configure({ mode: 'serial' });

async function noSeriousAxe(page: Page) {
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(axe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
}

function watchForbidden(page: Page) {
  const bad: string[] = [];
  page.on('request', (r) => { if (/supabase|anthropic|claude\.ai|openai/i.test(r.url())) bad.push(r.url()); });
  return bad;
}

test('ouderportaal: voortgang, vaak fout, huiswerk, rapport, advies, eigen oefeningen, dagdoel, leesinstellingen', async ({ page }) => {
  const forbidden = watchForbidden(page);
  await page.goto('/');
  await createProfile(page, 'Noor', 2, { firstTime: true, arabic: false });
  await page.getByRole('button', { name: 'Ander profiel kiezen' }).click();
  await createProfile(page, 'Milan', 3, { arabic: false });
  const q = findLesson('g3-w01-l1')!.questions[0];
  await seed(page, 'Milan', { id: q.id, goal: q.goal, lessonId: 'g3-w01-l1' });
  await page.reload();

  await page.getByRole('button', { name: 'Voor ouders' }).click();
  await page.getByLabel('Pincode', { exact: true }).fill(PIN);
  await page.getByRole('button', { name: 'Openen' }).click();
  await page.getByRole('tab', { name: 'Voortgang' }).click();
  const portal = page.getByTestId('parent-portal');
  await expect(portal).toBeVisible();

  // gezinsoverzicht en kindwissel
  await expect(portal.getByRole('heading', { name: 'Gezin vandaag' })).toBeVisible();
  await portal.getByRole('button', { name: /Noor/ }).click();
  await expect(portal.getByRole('heading', { name: 'Voortgang per vak' })).toBeVisible();
  await expect(portal.getByText('Nog niet geoefend.').first()).toBeVisible();
  await portal.getByRole('button', { name: /Milan/ }).click();
  await expect(portal.getByRole('button', { name: /Milan/ })).toHaveAttribute('aria-pressed', 'true');

  // vakken
  await expect(portal.locator('[data-subject="rekenen"]')).toContainText('0% in één keer juist');
  await expect(portal.locator('[data-subject="rekenen"]')).toContainText('20% uiteindelijk juist');

  // sterk en oefenen
  await portal.getByRole('button', { name: 'Sterk en oefenen', exact: true }).click();
  await expect(portal.getByRole('heading', { name: 'Hier helpt oefenen' })).toBeVisible();
  await expect(portal.getByText('0 van 5 in één keer juist (0%), 1 met hulp')).toBeVisible();

  // vaak fout: de vraag met de juiste oplossing, spelling enkel zekere fouten
  await portal.getByRole('button', { name: 'Vaak fout', exact: true }).click();
  await expect(portal.getByText('5 van 5 vragen niet in één keer, waarvan 4 nog niet juist')).toBeVisible();
  await expect(portal.getByText(`“${q.prompt}”`, { exact: false })).toBeVisible();
  await expect(portal.getByText(/ei of ij: 2×/)).toBeVisible();
  await expect(portal.getByText(/hond/)).toHaveCount(0);

  // huiswerk: foto nog bewaard → zichtbaar; oud huiswerk zonder foto
  await portal.getByRole('button', { name: 'Huiswerk', exact: true }).click();
  await expect(portal.getByRole('heading', { name: 'Sommen tot 100' })).toBeVisible();
  await expect(portal.getByText('2 oefening(en) · 2 afgewerkt · 1 zelfstandig · 2 hint(s)')).toBeVisible();
  await expect(portal.getByRole('img', { name: 'Foto 1 van Sommen tot 100' })).toBeVisible();
  await expect(portal.getByText(/Foto niet meer bewaard/)).toBeVisible();
  await noSeriousAxe(page);

  // week- en maandrapport (afdrukbaar)
  await portal.getByRole('button', { name: 'Week- en maandrapport', exact: true }).click();
  const rep = portal.getByTestId('pp-report');
  await expect(rep.getByRole('term').filter({ hasText: 'Vragen' })).toBeVisible();
  await expect(rep.getByRole('cell', { name: 'Rekenen' })).toBeVisible();
  await expect(rep).toContainText('Huiswerk');
  await portal.getByRole('button', { name: 'Maand', exact: true }).click();
  await expect(portal.getByText(/^(januari|februari|maart|april|mei|juni|juli|augustus|september|oktober|november|december) \d{4}$/)).toBeVisible();
  await page.evaluate(() => { (window as unknown as { printed: number }).printed = 0; window.print = () => { (window as unknown as { printed: number }).printed++; }; });
  await portal.getByRole('button', { name: 'Afdrukken of PDF' }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { printed: number }).printed)).toBe(1);

  // advies
  await portal.getByRole('button', { name: 'Advies', exact: true }).click();
  await expect(portal.getByRole('heading', { name: /^Rustig oefenen:/ })).toBeVisible();
  await expect(portal.getByText(/Geen diagnose/)).toBeVisible();

  // eigen oefeningen: validatie, bewaren, meerkeuze
  await portal.getByRole('button', { name: 'Eigen oefeningen', exact: true }).click();
  await portal.getByRole('button', { name: 'Oefening bewaren' }).click();
  await expect(portal.getByRole('alert')).toContainText('Schrijf een vraag');
  await portal.getByLabel('Vraag').fill('6 × 4 = ?');
  await portal.getByLabel(/Juist antwoord/).fill('24');
  await portal.getByRole('button', { name: 'Oefening bewaren' }).click();
  await expect(portal.getByText('Oefening bewaard.')).toBeVisible();
  await portal.getByLabel('Vak').selectOption('nederlands');
  await portal.getByLabel('Vraag').fill('Welk woord schrijf je met ij?');
  await portal.getByLabel(/Juist antwoord/).fill('dijk');
  await portal.getByLabel(/Keuzes voor meerkeuze/).fill('trein\nveld');
  await portal.getByRole('button', { name: 'Oefening bewaren' }).click();
  await expect(portal.getByRole('alert')).toContainText('Het juiste antwoord moet bij de keuzes staan.');
  await portal.getByLabel(/Keuzes voor meerkeuze/).fill('trein\ndijk\nveld');
  await portal.getByRole('button', { name: 'Oefening bewaren' }).click();
  await expect(portal.getByRole('heading', { name: 'Oefeningen van thuis (2)' })).toBeVisible();
  await noSeriousAxe(page);

  // dagdoel: oefeningen
  await portal.getByRole('button', { name: 'Dagdoel', exact: true }).click();
  await portal.getByLabel('Aantal oefeningen').check();
  await portal.getByLabel(/Oefeningen per dag/).fill('3');
  await portal.getByRole('button', { name: 'Dagdoel bewaren' }).click();
  await expect(portal.getByText('Dagdoel bewaard.')).toBeVisible();
  await expect(portal.getByText(/Vandaag: 5 van 3 oefeningen ✓/)).toBeVisible();

  // leesinstellingen per kind (route leesinstellingen)
  await portal.getByRole('button', { name: 'Leesinstellingen openen' }).click();
  await expect(page.getByTestId('leesinstellingen-plaatshouder')).toContainText('Leesinstellingen van Milan');

  // het kind ziet dagdoel en oefeningen van thuis
  await page.goto('/');
  await expect(page.getByText('Hoi Milan!')).toBeVisible();
  await expect(page.getByTestId('dagdoel-kind')).toContainText('Dagdoel gehaald: 5 oefeningen. Knap gedaan!');
  await page.getByRole('button', { name: 'Oefeningen van thuis (2)' }).click();
  await page.getByRole('radio', { name: /Fris/ }).click();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Welk woord schrijf je met ij?' })).toBeVisible();
  await page.getByRole('group').getByRole('button', { name: 'dijk', exact: true }).click();
  await page.getByRole('button', { name: 'Controleer' }).click();
  await page.getByRole('button', { name: 'Volgende' }).click();
  await expect(page.getByRole('heading', { level: 2, name: '6 × 4 = ?' })).toBeVisible();
  await page.locator('input.option').fill('24');
  await page.getByRole('button', { name: 'Controleer' }).click();
  await page.getByRole('button', { name: 'Klaar' }).click();
  await expect(page.getByText('Les klaar!')).toBeVisible();

  expect(forbidden).toEqual([]);
});

test('demo: huiswerkhulp met voorbeeldblad, offline-klaar, niets bewaard, geen Supabase/Anthropic', async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const forbidden = watchForbidden(page);
  const foreign: string[] = [];
  page.on('request', (r) => { const u = r.url(); if (!u.startsWith(origin) && !u.startsWith('data:') && !u.startsWith('blob:')) foreign.push(u); });
  await page.goto('/?demo=1');
  await expect(page.getByTestId('rondleiding')).toBeVisible();
  const dbsBefore = await page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name).sort());
  const lsBefore = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }));

  await page.goto('/?welkom=1');
  await page.getByRole('button', { name: /^Meer voorbeelden/ }).click();
  await page.getByRole('button', { name: /^Huiswerkhulp/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Huiswerkhulp' })).toBeVisible();
  await expect(page.getByText(/Geen camera, geen AI, er wordt niets verstuurd/)).toBeVisible();
  for (const t of ['Rekenblad', 'Spellingblad', 'Klok- en vormenblad', 'Gemengd blad']) await expect(page.getByRole('button', { name: new RegExp(`^${t}`) })).toBeVisible();

  await page.getByRole('button', { name: /^Rekenblad/ }).click();
  const img = page.getByRole('img', { name: /Voorbeeldblad rekenen/ });
  await expect(img).toBeVisible();
  expect(await img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
  await expect(page.getByText('Vak herkend:')).toBeVisible();
  await page.getByRole('button', { name: 'Kijk dit blad na' }).click();
  const res = page.getByTestId('demo-resultaat');
  await expect(res.getByRole('heading', { name: 'Demo-resultaat' })).toBeVisible();
  await expect(res.getByText('Voorbeeld · vooraf berekend · geen echte gegevens')).toBeVisible();
  await expect(res.getByText(/4 van de 6 al juist/)).toBeVisible();
  // 38 + 25: nog eens bekijken, met stappen en een nieuwe poging
  const row = res.locator('li[data-verdict="nog-niet"]');
  await expect(row).toContainText('38 + 25 =');
  await row.getByRole('button', { name: 'Stap voor stap' }).click();
  await expect(row.getByText('58 + 5 = 63.')).toBeVisible();
  await row.getByLabel(/Probeer opnieuw/).fill('63');
  await row.getByRole('button', { name: 'Controleer' }).click();
  await expect(row.getByText('Juist! 63 klopt. Goed gedaan.')).toBeVisible();
  await noSeriousAxe(page);

  // ander blad: klok en vormen
  await page.getByRole('button', { name: 'Ander blad kiezen' }).click();
  await page.getByRole('button', { name: /^Klok- en vormenblad/ }).click();
  await page.getByRole('button', { name: 'Kijk dit blad na' }).click();
  await expect(page.getByTestId('demo-resultaat').getByText(/5 van de 7 al juist/)).toBeVisible();

  // offline: de voorbeeldbladen zitten in de precache van de service worker
  const sw = await (await page.request.get('/sw.js')).text();
  for (const f of ['rekenblad', 'spellingblad', 'klokblad', 'gemengdblad']) expect(sw).toContain(`demo/${f}.svg`);

  // niets bewaard
  expect(await page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name).sort())).toEqual(dbsBefore);
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }))).toBe(lsBefore);
  expect(foreign).toEqual([]);
  expect(forbidden).toEqual([]);
});
