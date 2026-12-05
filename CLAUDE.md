# Mijn Leeravontuur 3.0 – werkafspraken voor Claude

Educatieve PWA voor kinderen van 7–9 jaar (2de en 3de leerjaar, Vlaanderen). Alles is Nederlandstalig (Vlaamse varianten: juf, meester, boterham, leerjaar).

## Eerst lezen
1. `PROGRESS.md` – wat af is, wat getest is, wat nog openstaat. Werk dit bij na elke sessie.
2. `PROJECT_PLAN.md` – fasen en architectuur.
3. `CURRICULUM.md` – leerlijnen, bronnen en controlestatus van de inhoud.
4. `TESTING.md` – hoe je test.

## Commando's
- `npm run dev` – ontwikkelserver
- `npm test` – unit tests (Vitest), inclusief validatie van alle 2.496 vragen
- `npm run build` – typecheck + productiebuild (+ service worker)
- `npm run test:e2e` – Playwright (bouw eerst; gebruikt `vite preview` op poort 4173). Zet `CHROME_PATH` als Chrome elders staat.

## Architectuur in het kort
- `src/domain/` pure logica: types, gamification (XP/munten/badges), adaptief leren (Leitner), pincode (PBKDF2), datums.
- `src/db/` IndexedDB via `idb`. `DB_VERSION` + `upgrade` in `db.ts` voor schemawijzigingen; `migrations.ts` voor recordmigraties van profielen. **Nooit een bestaande migratiestap wijzigen; altijd een nieuwe toevoegen.**
- `src/content/` deterministische lesgeneratoren + handmatige databanken. `program.ts` bouwt per leerjaar 52 weken × 4 lessen × 6 vragen.
- `src/screens/`, `src/games/`, `src/components/` UI (React 19, Tailwind 4, Lucide).
- `src/themes/` 9 werelden via CSS-variabelen, contrast getest.

## Harde regels
- Geen netwerkverkeer met kindgegevens. Geen analytics, advertenties, ranglijsten, sociale functies, lootboxes, aankopen of verplichte timers.
- Elke boeking in de ledger heeft een deterministische id (idempotent). XP mag nooit dalen; munten uitgeven raakt XP niet.
- Toon geen verzonnen leerresultaten in echte profielen.
- Arabisch/Koran: **geen Koranttekst genereren of overtypen**, geen uitspraakbeoordeling. Alle Arabische vragen hebben `needsReview: true` tot een bevoegde leerkracht ze nakijkt. Koranttekst enkel uit een gecontroleerde bron met bronvermelding en na goedkeuring.
- Nieuwe vragen: antwoord laten berekenen of uit een nagekeken databank halen, en `npm test` moet groen blijven (`src/content/content.test.ts`).
- Geen medische of psychologische uitspraken op basis van appgebruik.
- Kindvriendelijke taal: kort, positief, nooit bestraffend.

## Projectskills
- `.claude/skills/leeravontuur-inhoud` – inhoud toevoegen of aanpassen.
- `.claude/skills/leeravontuur-qa` – volledige kwaliteitscontrole draaien.
