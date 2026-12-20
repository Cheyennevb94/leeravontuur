import { expect, test, type Locator, type Page } from '@playwright/test';
import { createProfile, PIN } from './helpers';
import { sessionSource } from '../../src/content/itemSource';
import type { Question } from '../../src/domain/types';

// Dyslexievriendelijke leesinstellingen per kind + dagelijkse oefensessie met de leermotor.
const attr = (page: Page, name: string) => page.evaluate((n) => document.documentElement.getAttribute(n), name);

test('ouder past leesinstellingen aan voor één kind; ze gelden voor dat kind en niet voor het andere', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await createProfile(page, 'Anna', 2, { firstTime: true });
  await page.getByRole('button', { name: 'Ander profiel kiezen' }).click();
  await createProfile(page, 'Bram', 3);

  // Ouderomgeving (pincode) → Persoonlijke leerondersteuning → Anna → apart scherm (route leesinstellingen).
  await page.getByRole('button', { name: 'Voor ouders' }).click();
  await page.getByLabel('Pincode', { exact: true }).fill(PIN);
  await page.getByRole('button', { name: 'Openen' }).click();
  await page.getByRole('tab', { name: 'Persoonlijke leerondersteuning' }).click();
  await page.getByRole('button', { name: /Anna/, pressed: false }).click();
  await page.getByRole('button', { name: 'Leesinstellingen van Anna op een apart scherm' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Leesinstellingen van Anna' })).toBeVisible();
  await expect(page.getByTestId('leesinstellingen')).toBeVisible();

  await page.getByRole('radio', { name: 'OpenDyslexic' }).click();
  await page.getByRole('radiogroup', { name: 'Lettergrootte' }).getByRole('radio', { name: 'Groter', exact: true }).click();
  await page.getByRole('radiogroup', { name: 'Ruimte tussen regels' }).getByRole('radio', { name: 'Veel meer' }).click();
  await page.getByRole('radio', { name: 'Lichtblauw' }).click();
  await page.getByLabel(/Voorlezen met markering/).check();
  await page.getByLabel(/Lettergrepen tonen/).check();
  await page.getByLabel(/Korte opdrachten/).check();
  await page.getByLabel(/Visuele steun/).check();
  await page.getByLabel(/Hoog contrast/).check();
  await expect(page.getByTestId('stemkeuze').getByLabel('Voorleesstem')).toBeVisible();
  await page.getByRole('slider', { name: 'Voorleessnelheid' }).fill('0.6');
  await expect(page.getByText('Bewaard.')).toBeVisible();
  // In de ouderomgeving zelf verandert er niets aan de leesmodus.
  expect(await attr(page, 'data-read')).toBeNull();

  // Terug naar het dashboard blijft ontgrendeld; dan naar het kind Bram (actief profiel).
  await page.getByRole('button', { name: 'Terug', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Ouderdashboard' })).toBeVisible();
  await page.getByRole('button', { name: 'Terug', exact: true }).click();
  await expect(page.getByText('Hoi Bram!')).toBeVisible();
  expect(await attr(page, 'data-read')).toBe('off');
  expect(await attr(page, 'data-read-font')).toBe('standaard');
  expect(await attr(page, 'data-short-instr')).toBe('false');
  expect(await attr(page, 'data-high-contrast')).toBe('false');

  // Anna: alles staat aan.
  await page.getByRole('button', { name: 'Ander profiel kiezen' }).click();
  await page.getByRole('button', { name: /Anna/ }).click();
  await expect(page.getByText('Hoi Anna!')).toBeVisible();
  expect(await attr(page, 'data-read')).toBe('on');
  expect(await attr(page, 'data-read-font')).toBe('opendyslexic');
  expect(await attr(page, 'data-read-bg')).toBe('blauw');
  expect(await attr(page, 'data-short-instr')).toBe('true');
  expect(await attr(page, 'data-visual-support')).toBe('true');
  expect(await attr(page, 'data-high-contrast')).toBe('true');
  expect(await page.evaluate(() => getComputedStyle(document.body).fontFamily)).toContain('OpenDyslexic');
  expect(Number(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--rd-line')))).toBe(2.1);

  // Een les toont lettergrepen, een korte opdracht met "Meer uitleg" en voorleesknoppen.
  await page.getByTestId('verder-oefenen').click();
  await expect(page.getByRole('button', { name: 'Meer uitleg' })).toBeVisible();
  await page.getByRole('button', { name: 'Meer uitleg' }).click();
  await expect(page.getByRole('button', { name: 'Meer uitleg' })).toHaveCount(0);

  // Terug naar Bram: weer gewoon (geen lekken tussen kinderen).
  await page.getByRole('button', { name: 'Terug', exact: true }).click();
  await page.getByRole('button', { name: 'Ander profiel kiezen' }).click();
  await page.getByRole('button', { name: /Bram/ }).click();
  await expect(page.getByText('Hoi Bram!')).toBeVisible();
  expect(await attr(page, 'data-read-font')).toBe('standaard');
  expect(await attr(page, 'data-high-contrast')).toBe('false');
  expect(errors).toEqual([]);
});

// ---------- Oefensessie ----------
async function current(page: Page): Promise<{ q: Question; topic: string; level: number; box: Locator }> {
  const box = page.getByTestId('sessie-vraag');
  await expect(box).toBeVisible();
  const topic = (await box.getAttribute('data-topic'))!;
  const level = Number(await box.getAttribute('data-level'));
  const seed = Number(await box.getAttribute('data-seed'));
  const q = sessionSource.item(topic, level, seed)!;
  expect(q, `${topic} n${level} s${seed}`).toBeTruthy();
  await expect(box.locator(`[id="${q.id}-prompt"]`).or(box.getByText(q.prompt, { exact: false })).first()).toBeAttached();
  return { q, topic, level, box };
}

async function answerQ(box: Locator, q: Question, right: boolean) {
  switch (q.kind) {
    case 'choice':
    case 'listen': {
      const opt = right ? q.answer : q.options.find((o) => o !== q.answer)!;
      await box.locator(`[role="group"][aria-labelledby="${q.id}-prompt"]`).getByRole('button', { name: opt, exact: true }).click();
      break;
    }
    case 'input':
      await box.locator('input.option').fill(right ? q.answer : q.inputMode === 'numeric' ? '987654' : 'qqqq');
      break;
    case 'order': {
      const seq = right ? q.answer : [...q.answer].reverse();
      const used = new Set<number>();
      for (const tok of seq) {
        const idx = q.tokens.findIndex((t, i) => t === tok && !used.has(i));
        used.add(idx);
        const remaining = q.tokens.map((t, i) => ({ t, i })).filter((x) => !used.has(x.i) || x.i === idx);
        await box.getByTestId('order-pool').getByRole('button').nth(remaining.findIndex((x) => x.i === idx)).click();
      }
      break;
    }
    case 'clock': {
      const h = right ? q.hours % 12 : (q.hours % 12) + 1;
      for (let i = 0; i < h; i++) await box.getByRole('button', { name: 'Kleine wijzer verder' }).click();
      if (right) for (let i = 0; i < q.minutes / 5; i++) await box.getByRole('button', { name: 'Grote wijzer 5 minuten verder' }).click();
      break;
    }
    case 'numberline': {
      const target = right ? q.answer : q.answer === q.min ? q.min + q.step : q.min;
      await box.getByRole('group', { name: 'Getallenlijn' }).getByRole('button').nth((target - q.min) / q.step).click();
      break;
    }
  }
  await box.getByRole('button', { name: 'Controleer' }).click();
}

/** Twee pogingen fout (daarna toont de app de uitleg). Order-vragen die omgekeerd toevallig juist zijn, slaan we niet over: die zijn dan juist. */
async function answerWrong(page: Page) {
  const { q, box } = await current(page);
  await answerQ(box, q, false);
  await expect(box.getByText('Nog niet helemaal')).toBeVisible();
  if (q.kind === 'clock') {
    // De klok staat al verkeerd; nog eens controleren.
    await box.getByRole('button', { name: 'Kleine wijzer verder' }).click();
    await box.getByRole('button', { name: 'Controleer' }).click();
  } else await answerQ(box, q, false);
  await expect(box.getByText('Zo zit het:')).toBeVisible();
}

test('oefensessie van 5 minuten: kiest lengte, past zich aan na fouten, geen aftelklok, tijd om = vraag rustig afmaken', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.clock.install({ time: new Date('2026-12-15T09:00:00+01:00') });
  await page.goto('/');
  await createProfile(page, 'Dina', 2, { firstTime: true, start: 'schooljaar' });
  await page.getByTestId('start-sessie').click();
  await expect(page.getByRole('heading', { level: 1, name: 'Mijn oefensessie' })).toBeVisible();
  for (const m of [5, 10, 15, 20]) await expect(page.getByTestId(`sessie-${m}`)).toContainText(`${m} minuten`);
  await page.getByTestId('sessie-5').click();

  // Voortgang in oefeningen, nooit een klok die aftelt.
  await expect(page.getByRole('progressbar', { name: 'Oefeningen in deze sessie' })).toBeVisible();
  await expect(page.getByText('0 / 6')).toBeVisible();
  await expect(page.getByRole('timer')).toHaveCount(0);

  // 1ste misser: uitleg + meteen een nieuwe kans van hetzelfde onderwerp.
  const first = await current(page);
  await answerWrong(page);
  await expect(page.getByTestId('sessie-uitleg')).toBeVisible();
  await page.getByRole('button', { name: 'Volgende' }).click();
  const second = await current(page);
  expect(second.topic).toBe(first.topic);
  await expect(page.getByTestId('sessie-uitleg')).toBeVisible();

  // 2de misser: andere uitleg en daarna eenvoudiger.
  const style1 = await page.getByTestId('sessie-uitleg').getAttribute('data-stijl');
  await answerWrong(page);
  await expect(page.getByTestId('sessie-uitleg')).not.toHaveAttribute('data-stijl', style1!);
  await page.getByRole('button', { name: 'Volgende' }).click();
  const third = await current(page);
  expect(third.topic).toBe(first.topic);
  expect(third.level).toBe(second.level - 1);
  await expect(page.getByTestId('sessie-aanpassing')).toHaveAttribute('data-change', 'makkelijker');

  // Juist antwoorden gaat gewoon verder.
  await answerQ(third.box, third.q, true);
  await expect(third.box.getByRole('button', { name: /Volgende|Klaar/ })).toBeVisible();
  await page.getByRole('button', { name: 'Volgende' }).click();

  // Tijd om: melding, de huidige vraag mag af; daarna stopt de sessie.
  await page.clock.fastForward('05:05');
  await expect(page.getByTestId('sessie-tijd-om')).toBeVisible();
  const last = await current(page);
  await answerQ(last.box, last.q, true);
  await page.getByRole('button', { name: 'Klaar', exact: true }).click();
  await expect(page.getByTestId('sessie-klaar')).toBeVisible();
  await expect(page.getByTestId('sessie-klaar')).toContainText('4 oefeningen gedaan');
  await expect(page.getByTestId('sessie-klaar').getByRole('status')).toContainText('XP');

  // Volgende sessie: de gemiste oefeningen komen (morgen) terug; de voortgang is bewaard.
  const saved = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('mijn-leeravontuur'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const all = await new Promise<{ key: string; value: { cards: unknown[]; sessions: unknown[] } }[]>((res) => { const r = db.transaction('meta').objectStore('meta').getAll(); r.onsuccess = () => res(r.result); });
    const rec = all.find((x) => String(x.key).startsWith('leermotor:'));
    return rec ? { cards: rec.value.cards.length, sessions: rec.value.sessions.length } : null;
  });
  expect(saved).toEqual({ cards: 2, sessions: 1 });
  expect(errors).toEqual([]);
});

// ---------- Sessie telt mee voor de ouder; geen horizontale scroll op smalle schermen ----------
const noHorizontalScroll = (page: Page) => page.evaluate(() => ({ sw: document.scrollingElement!.scrollWidth, w: innerWidth }));

test('oefensessie: antwoorden verschijnen in het ouderportaal en de pagina scrolt nooit horizontaal op 320 en 390 px', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.install({ time: new Date('2026-12-15T09:00:00+01:00') });
  await page.goto('/');
  await createProfile(page, 'Eli', 2, { firstTime: true, start: 'schooljaar' });

  // Visuele steun aan, zodat de rekenhulp (blokjes, groepjes, getallenlijn) mee in beeld staat.
  await page.getByRole('button', { name: 'Voor ouders' }).click();
  await page.getByLabel('Pincode', { exact: true }).fill(PIN);
  await page.getByRole('button', { name: 'Openen' }).click();
  await page.getByRole('tab', { name: 'Persoonlijke leerondersteuning' }).click();
  await page.getByRole('button', { name: 'Leesinstellingen van Eli op een apart scherm' }).click();
  await page.getByLabel(/Visuele steun/).check();
  await expect(page.getByText('Bewaard.')).toBeVisible();
  await page.getByRole('button', { name: 'Terug', exact: true }).click();
  await page.getByRole('button', { name: 'Terug', exact: true }).click();
  await expect(page.getByText('Hoi Eli!')).toBeVisible();

  await page.getByTestId('start-sessie').click();
  await page.getByTestId('sessie-20').click();
  const subjects = new Map<string, number>();
  let aids = 0;
  let items = 0;
  for (let i = 0; i < 30; i++) {
    const box = page.getByTestId('sessie-vraag');
    if (!(await box.isVisible())) break;
    const { q } = await current(page);
    if (await box.getByTestId('rekenhulp').isVisible()) aids++;
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 });
      const m = await noHorizontalScroll(page);
      expect(m.sw, `${width}px, vraag "${q.prompt}" (${q.visual ?? 'geen prent'})`).toBeLessThanOrEqual(m.w);
    }
    // Eerste vraag twee keer fout (uitleg en hulp verschijnen ook), de rest juist.
    if (i === 0) {
      await answerWrong(page);
      const m = await noHorizontalScroll(page);
      expect(m.sw, 'na uitleg').toBeLessThanOrEqual(m.w);
    } else await answerQ(box, q, true);
    subjects.set(q.subject, (subjects.get(q.subject) ?? 0) + 1);
    items++;
    const next = box.getByRole('button', { name: /^(Volgende|Klaar)$/ });
    if (i === 15) {
      // Na een paar oefeningen stoppen mag altijd.
      await page.clock.fastForward('20:05');
      await expect(page.getByTestId('sessie-tijd-om')).toBeVisible();
      await next.click();
      break;
    }
    await next.click();
  }
  await expect(page.getByTestId('sessie-klaar')).toBeVisible();
  await expect(page.getByTestId('sessie-klaar')).toContainText(`${items} oefeningen gedaan`);
  expect(aids, 'rekenhulp minstens één keer getoond').toBeGreaterThan(0);

  // Elke afgehandelde oefening is een gewone poging (vaste id per sessie en plaats).
  const stored = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('mijn-leeravontuur'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    return new Promise<{ id: string; lessonId: string; subject: string }[]>((res) => { const r = db.transaction('attempts').objectStore('attempts').getAll(); r.onsuccess = () => res(r.result); });
  });
  expect(stored).toHaveLength(items);
  expect(stored.every((a) => a.lessonId.startsWith('sessie:'))).toBe(true);
  expect(new Set(stored.map((a) => a.id)).size).toBe(items);

  // Ouderportaal (Voortgang): de vakken van de sessie zijn geoefend.
  await page.getByRole('button', { name: 'Verder' }).click();
  await page.getByRole('button', { name: 'Voor ouders' }).click();
  await page.getByLabel('Pincode', { exact: true }).fill(PIN);
  await page.getByRole('button', { name: 'Openen' }).click();
  await page.getByRole('tab', { name: 'Voortgang' }).click();
  const portal = page.getByTestId('parent-portal');
  await expect(portal.getByRole('heading', { name: 'Voortgang per vak' })).toBeVisible();
  for (const [subject, n] of subjects) {
    if (subject === 'arabisch') continue;
    const row = portal.locator(`[data-subject="${subject}"]`);
    await expect(row).not.toContainText('Nog niet geoefend');
    await expect(row).toContainText(`${n} vragen`);
  }
  await expect(portal.getByTestId('pp-leermotor')).toContainText('Leermotor: niveau per onderwerp');
  await expect(portal.getByTestId('pp-leermotor')).toContainText('Niveau');
  const m = await noHorizontalScroll(page);
  expect(m.sw).toBeLessThanOrEqual(m.w);
  expect(errors).toEqual([]);
});
