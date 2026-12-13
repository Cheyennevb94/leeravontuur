// Inclusief 8/12: openbare welkomstpagina en demo zonder account.
// Bewijst: nieuwe bezoeker → welkomstpagina; bestaande gebruiker → profielkeuze;
// de demo raakt IndexedDB, localStorage en sessionStorage niet aan, doet enkel
// verzoeken naar de eigen oorsprong en laadt geen Supabase-code.
import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync, mkdirSync } from 'node:fs';
import { createProfile, dismissToast, PIN } from './helpers';

const VERSION = (JSON.parse(readFileSync('package.json', 'utf8')) as { version: string }).version;
const SHOTS = process.env.LV_SHOTS; // map voor screenshots (optioneel)

test.describe.configure({ mode: 'serial' });

/** Volledige inhoud van alle IndexedDB-databanken (per store als JSON) + web storage. */
async function storageSnapshot(page: Page) {
  return page.evaluate(async () => {
    const out: Record<string, Record<string, string>> = {};
    const dbs = await indexedDB.databases();
    for (const d of dbs) {
      if (!d.name) continue;
      const db = await new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open(d.name!); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
      const stores: Record<string, string> = {};
      for (const s of Array.from(db.objectStoreNames)) {
        const all = await new Promise<unknown[]>((res, rej) => { const q = db.transaction(s, 'readonly').objectStore(s).getAll(); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
        stores[s] = JSON.stringify(all);
      }
      db.close();
      out[`${d.name}@${d.version}`] = stores;
    }
    const ls = Object.fromEntries(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k) ?? '']));
    const ss = Object.fromEntries(Object.keys(sessionStorage).sort().map((k) => [k, sessionStorage.getItem(k) ?? '']));
    return { idb: out, ls, ss };
  });
}

/** Opent elke demo en doet er iets in (zonder iets te bewaren). */
async function playAllDemos(page: Page, shot?: (name: string) => Promise<void>) {
  const open = async (title: string) => {
    await page.getByRole('button', { name: new RegExp(`^${title}`) }).click();
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
  };
  const back = () => page.getByRole('button', { name: 'Andere demo kiezen' }).click();

  await open('Avonturenwereld');
  await page.getByRole('button', { name: /^Week 15/ }).click();
  await expect(page.getByText('Gekozen: week 15.')).toBeVisible();
  await shot?.('wereld');
  await back();

  await open('Avatar');
  await page.getByRole('button', { name: 'Volgende kapsel' }).click();
  await page.getByRole('button', { name: 'Volgende kleur kleren' }).click();
  await shot?.('avatar');
  await back();

  await open('Rekenen');
  await page.getByRole('group', { name: '3 maal 4' }).getByRole('button', { name: '12', exact: true }).click();
  await expect(page.getByText('Juist! 3 groepjes van 4 is 12.')).toBeVisible();
  await shot?.('rekenen');
  await back();

  await open('Lezen');
  await page.getByRole('group', { name: 'Wat zoekt Noor?' }).getByRole('button', { name: 'haar sleuteltje' }).click();
  await expect(page.getByText('Juist! Dat staat in het verhaal.')).toBeVisible();
  await shot?.('lezen');
  await back();

  await open('Leesondersteuning');
  await expect(page.getByRole('heading', { name: 'Zonder hulp' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Met hulp' })).toBeVisible();
  // Lettergrepen: "wandelt" staat in twee gekleurde stukken.
  await expect(page.getByTestId('leeshulp-met').locator('.syl-a, .syl-b').first()).toBeVisible();
  await page.getByRole('button', { name: 'Regel lager' }).click();
  await shot?.('leesondersteuning');
  await page.getByLabel('Lettertype').selectOption('opendyslexic');
  await shot?.('leesondersteuning-opendyslexic');
  await back();

  await open('Spelling');
  await page.getByRole('group', { name: 'Kies' }).getByRole('button', { name: 'ei', exact: true }).click();
  await expect(page.getByText(/Juist: trein/)).toBeVisible();
  await shot?.('spelling');
  await back();

  await open('Spelletje');
  await page.getByRole('button', { name: '4 × 6' }).click();
  await expect(page.getByText('Pop! 4 × 6 = 24.')).toBeVisible();
  await shot?.('spelletje');
  await back();

  await open('Huiswerkcoach');
  await expect(page.getByText(/Geen echte AI, er wordt niets verstuurd/)).toBeVisible();
  await page.getByRole('button', { name: 'Volgende hint' }).click();
  await page.getByLabel('Mijn antwoord').fill('15');
  await page.getByRole('button', { name: 'Controleer' }).click();
  await expect(page.getByText(/Juist! 24 − 9 = 15/)).toBeVisible();
  await shot?.('huiswerkcoach');
  await back();

  await open('Arabisch');
  await page.getByRole('button', { name: 'Letter baa' }).click();
  await expect(page.getByRole('heading', { name: /baa/ })).toBeVisible();
  await expect(page.getByText(/Geen geluid in de demo/)).toBeVisible();
  await shot?.('arabisch');
  await back();

  await open('Ouderdashboard');
  await expect(page.getByText(/Fictief kind/)).toBeVisible();
  await shot?.('ouderdashboard');
  await back();
}

function watchRequests(page: Page, origin: string) {
  const foreign: string[] = [];
  const scripts: string[] = [];
  page.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith(origin) && !u.startsWith('data:') && !u.startsWith('blob:')) foreign.push(u);
  });
  page.on('response', async (r) => {
    if (r.url().endsWith('.js')) scripts.push(await r.text().catch(() => ''));
  });
  return { foreign, scripts };
}

test('nieuwe bezoeker ziet de welkomstpagina met versie, knoppen en uitleg', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Mijn Leeravontuur' })).toBeVisible();
  await expect(page.getByText('Samen leren, spelen en groeien!')).toBeVisible();
  await expect(page.getByTestId('app-versie')).toHaveText(`Versie ${VERSION}`);
  for (const b of ['Gratis uitproberen', 'Account aanmaken', 'Aanmelden']) await expect(page.getByRole('button', { name: b }).first()).toBeVisible();
  await expect(page.getByText(/leesmoeilijkheden zoals dyslexie/)).toBeVisible();
  await expect(page.getByText(/vervangt geen school of logopedist/)).toBeVisible();
  await expect(page.getByText(/maximum € 2 per maand per gezin/)).toBeVisible();
  await expect(page.getByText(/Geen tracking, geen advertenties/).first()).toBeVisible();
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(axe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ') + ' ' + (n.failureSummary ?? '').slice(0, 160)).join(' | ')}`)).toEqual([]);
  // Aanmelden → bestaande ouder-aanmelding/koppelen
  await page.getByRole('button', { name: 'Aanmelden' }).first().click();
  await expect(page.getByRole('heading', { name: /Ouder op gsm/ }).first()).toBeVisible();
  // Account aanmaken → profiel maken (eerst de pincode van de ouder)
  await page.goto('/');
  await page.getByRole('button', { name: 'Account aanmaken' }).first().click();
  await expect(page.getByLabel('Pincode', { exact: true })).toBeVisible();
});

test('demo: 10 demo’s, niets in IndexedDB of web storage, enkel eigen oorsprong, geen Supabase', async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const net = watchRequests(page, origin);
  await page.goto('/');
  await page.getByRole('button', { name: 'Gratis uitproberen' }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'Probeer Mijn Leeravontuur' })).toBeVisible();
  await expect(page.getByText('Voorbeeld met fictieve gegevens')).toBeVisible();
  const before = await storageSnapshot(page);

  // Leerjaarkeuze met voorbeeldoefeningen uit het programma
  for (const g of ['1ste leerjaar', '6de leerjaar', '3de leerjaar']) {
    await page.getByRole('button', { name: g, exact: true }).click();
    await expect(page.getByText(new RegExp(`programma van het ${g}`))).toBeVisible();
  }
  await expect(page.locator('.demo-tile')).toHaveCount(10);
  await playAllDemos(page);

  const after = await storageSnapshot(page);
  expect(after).toEqual(before);
  // Geen profielen aangemaakt
  const profiles = Object.entries(after.idb).flatMap(([, s]) => (s.profiles ? JSON.parse(s.profiles) : []));
  expect(profiles).toEqual([]);
  expect(net.foreign).toEqual([]);
  // Supabase-code (supabase-js via src/ai/cloud.ts) is niet geladen
  expect(net.scripts.length).toBeGreaterThan(0);
  expect(net.scripts.some((t) => /supabase-js|GoTrueClient/.test(t))).toBe(false);

  await page.getByRole('button', { name: 'Account aanmaken' }).click();
  await expect(page.getByLabel('Pincode', { exact: true })).toBeVisible();
});

test('bestaande gebruiker: rechtstreeks naar de profielkeuze; demo laat het profiel en de gegevens ongemoeid', async ({ page }) => {
  await page.goto('/');
  await createProfile(page, 'Yara', 3, { firstTime: true });
  await page.evaluate(() => sessionStorage.clear());
  await page.reload();
  await expect(page.getByText('Wie gaat er op avontuur?')).toBeVisible();
  await expect(page.getByText('Samen leren, spelen en groeien!')).toHaveCount(0);
  await expect(page.getByTestId('app-versie')).toHaveText(`Versie ${VERSION}`);

  const before = await storageSnapshot(page);
  await page.getByRole('button', { name: 'Over Mijn Leeravontuur' }).click();
  await expect(page.getByText('Samen leren, spelen en groeien!')).toBeVisible();
  await page.getByRole('button', { name: 'Gratis uitproberen' }).first().click();
  await playAllDemos(page);
  expect(await storageSnapshot(page)).toEqual(before);
  await page.getByRole('button', { name: 'Terug' }).click();
  await page.getByRole('button', { name: 'Terug naar de profielen' }).click();
  await expect(page.getByRole('button', { name: /Yara/ })).toBeVisible();

  // Versienummer ook in het installatiecentrum en het testcentrum
  await page.getByRole('button', { name: 'Voor ouders' }).click();
  await page.getByLabel('Pincode', { exact: true }).fill(PIN);
  await page.getByRole('button', { name: 'Openen' }).click();
  await page.getByRole('tab', { name: 'App installeren' }).click();
  await expect(page.getByTestId('app-versie')).toHaveText(`Versie ${VERSION}`);
  await page.getByRole('tab', { name: 'Testcentrum' }).click();
  await expect(page.getByTestId('app-versie').first()).toHaveText(`Versie ${VERSION}`);
});

test('deelbare demolink ?demo=1: opent meteen de demo, ook op een toestel met profielen, zonder iets te bewaren', async ({ page }) => {
  await page.goto('/');
  await createProfile(page, 'Noor', 2, { firstTime: true });
  const before = await storageSnapshot(page);
  await page.goto('/?demo=1');
  await expect(page.getByText('Voorbeeld met fictieve gegevens').first()).toBeVisible();
  await playAllDemos(page);
  expect(await storageSnapshot(page)).toEqual(before);
});

test('screenshots welkomstpagina en demo’s (enkel met LV_SHOTS)', async ({ browser }) => {
  test.skip(!SHOTS, 'Zet LV_SHOTS=<map> om screenshots te maken.');
  test.setTimeout(300_000);
  mkdirSync(SHOTS!, { recursive: true });
  for (const vp of [{ w: 390, h: 844, n: 'gsm' }, { w: 800, h: 1280, n: 'tablet' }, { w: 1440, h: 900, n: 'desktop' }]) {
    const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, locale: 'nl-BE', deviceScaleFactor: 1, hasTouch: vp.w < 1000 });
    const page = await ctx.newPage();
    await page.goto('/');
    await expect(page.getByText('Samen leren, spelen en groeien!')).toBeVisible();
    await page.waitForTimeout(1500);
    await dismissToast(page);
    await page.screenshot({ path: `${SHOTS}/welkom-${vp.n}-${vp.w}x${vp.h}.png`, fullPage: true });
    await page.screenshot({ path: `${SHOTS}/welkom-${vp.n}-${vp.w}x${vp.h}-boven.png` });
    const scroll = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(scroll, `horizontale scroll op ${vp.w}px`).toBeLessThanOrEqual(0);
    await page.getByRole('button', { name: 'Gratis uitproberen' }).first().click();
    await expect(page.getByRole('heading', { level: 1, name: 'Probeer Mijn Leeravontuur' })).toBeVisible();
    await dismissToast(page);
    await page.screenshot({ path: `${SHOTS}/demo-${vp.n}-${vp.w}x${vp.h}-menu.png`, fullPage: true });
    await playAllDemos(page, async (name) => {
      await page.waitForTimeout(name === 'wereld' ? 2500 : 150);
      const s = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(s, `horizontale scroll in demo ${name} op ${vp.w}px`).toBeLessThanOrEqual(0);
      await page.screenshot({ path: `${SHOTS}/demo-${vp.n}-${vp.w}x${vp.h}-${name}.png`, fullPage: true });
    });
    await ctx.close();
  }
});
