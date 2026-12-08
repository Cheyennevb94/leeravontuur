# Mijn Leeravontuur 7.0 – werkafspraken voor Claude

Educatieve PWA voor kinderen van 7–9 jaar (2de en 3de leerjaar, Vlaanderen). Alles is Nederlandstalig (Vlaamse varianten: juf, meester, boterham, leerjaar).

## Eerst lezen
0. `MASTER_SPEC.md` (de opdracht 7.0, letterlijk) en `IMPLEMENTATION_STATUS.md` (wat af is per vereiste), `DECISIONS.md`.
1. `PROGRESS.md` – wat af is, wat getest is, wat nog openstaat. Werk dit bij na elke sessie.
2. `PROJECT_PLAN.md` – fasen en architectuur.
3. `CURRICULUM.md` – leerlijnen, bronnen en controlestatus van de inhoud.
4. `TESTING.md` – hoe je test.
5. `AUDIT.md` – bevindingen van de 3.1-audit en wat nog openstaat.
6. `CHANGELOG.md` en `SKILLS_USED.md`.

## Commando's
- `npm run dev` – ontwikkelserver
- `npm test` – unit tests (Vitest), inclusief validatie van alle 2.496 vragen
- `npm run build` – typecheck + productiebuild (+ service worker)
- `npm run test:e2e` – Playwright (bouw eerst; gebruikt `vite preview` op poort 4173). Zet `CHROME_PATH` als Chrome elders staat.
- `npm run pdf` – de 8 werkboeken als PDF in `werkboeken/` (na `npm run build`).
- `npm run test:all` – typecheck, unit, build en Playwright na elkaar.
- Node: zie `.nvmrc` (22) en `engines` in package.json (20.19+ of 22.12+).

## Architectuur in het kort
- `src/domain/` pure logica: types, gamification (XP/munten/badges), adaptief leren (Leitner), pincode (PBKDF2), datums.
- `src/db/` IndexedDB via `idb`. `DB_VERSION` + `upgrade` in `db.ts` voor schemawijzigingen; `migrations.ts` voor recordmigraties van profielen. **Nooit een bestaande migratiestap wijzigen; altijd een nieuwe toevoegen.**
- `src/content/` deterministische lesgeneratoren + handmatige databanken. `program.ts` bouwt per leerjaar 52 weken × 4 lessen × 6 vragen.
- `src/screens/`, `src/games/`, `src/components/` UI (React 19, Tailwind 4, Lucide).
- `src/themes/` 9 werelden via CSS-variabelen, contrast getest.
- 3.1: `src/content/resolve.ts` (centrale lesresolver, ook Arabisch en herhaling), `guides.ts` en `coach.ts` (leercoach Lumi), `domain/planning.ts` (weekplanning), `domain/report.ts` (dashboardcijfers), `db/contentRepo.ts` (leerkracht-controle voor religieuze inhoud, stores `content` en `media`, DB v2), `print/WorkbookDocument.tsx` + `scripts/make-pdfs.mjs` (werkboeken), `components/art/*` (Lumi, avatars, werelden).
- Statistiek: één categorie per vraag via `attemptCategory` (eerste / poging / hulp / fout). "Hulp" = door het kind gekozen hulp.

- 4.0: `src/homework/` (types, hwRepo, analyze, hwStats; DB v3 met stores scans, homework, wordLists, dictations, spelling, reading, tests, coach, aiUsage), `src/ocr/` (Tesseract.js lokaal, beeldbewerking, PDF), `src/coach/` (lokale rekencoach), `src/speech/` (TTS/STT), `src/dictation/`, `src/spelling/`, `src/reading/`, `src/ai/` (privacy-masker, Supabase-client), `src/sync/`, `src/screens/hw/*`, `supabase/` (migratie, Edge Functions coach en account; gedeelde logica in `_shared/` met unit tests).

- 7.0: `domain/schoolCalendar.ts` (Vlaamse kalender, Europe/Brussels, `schoolToday`, `calendarWeeks`), `domain/worlds.ts` (12 maandwerelden), `content/program.ts › childWeek` (leerweek per kind: 'schooljaar' of 'eigen'), `homework/testPrep.ts` (oefenles, proeftoets, oefenplan). Profielschema v3 (`weekMode`, `schoolDays`). Test met vaste datum: `page.clock.setFixedTime`.

## Harde regels
- Geen netwerkverkeer met kindgegevens, behalve (4.0) na uitdrukkelijke toestemming van de ouder: gemaskeerde tekst naar de eigen Edge Function, en sync van woordenlijsten/toetsen/samenvatting met RLS per gezin. Geen geheime sleutels in de frontend; geen betaalde resources zonder toestemming van de eigenaar.
- Handschrift en spraak nooit automatisch fout rekenen; twijfel → ouder. Geen analytics, advertenties, ranglijsten, sociale functies, lootboxes, aankopen of verplichte timers.
- Elke boeking in de ledger heeft een deterministische id (idempotent). XP mag nooit dalen; munten uitgeven raakt XP niet.
- Toon geen verzonnen leerresultaten in echte profielen.
- Arabisch/Koran: **geen Koranttekst genereren of overtypen**, geen uitspraakbeoordeling, geen computerstem als recitatie. Religieuze inhoud enkel via `contentRepo` (status concept → goedgekeurd door een bevoegde leerkracht); kinderen zien enkel `approvedContent()`. Alle Arabische vragen hebben `needsReview: true` tot een bevoegde leerkracht ze nakijkt. Koranttekst enkel uit een gecontroleerde bron met bronvermelding en na goedkeuring.
- Nieuwe vragen: antwoord laten berekenen of uit een nagekeken databank halen, en `npm test` moet groen blijven (`src/content/content.test.ts`).
- Geen medische of psychologische uitspraken op basis van appgebruik.
- Kindvriendelijke taal: kort, positief, nooit bestraffend.

## Projectskills (`.claude/skills/`)
leeravontuur-inhoud, -qa, -design, -pedagogiek, -arabisch, -gamification, -security, -pdf, -huiswerkcoach, -dictee, -voice-ai, -ai-security, -handschrift, -android, -deployment. Lees ook SECURITY.md, PRIVACY.md, AI_SETUP.md en DEPLOYMENT.md. Gebruik de passende skill vóór je aan dat onderdeel werkt.
