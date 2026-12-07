---
name: leeravontuur-qa
description: Volledige kwaliteitscontrole van Mijn Leeravontuur draaien (types, unit tests, build, Playwright op desktop/tablet/mobiel, axe, screenshots). Gebruik voor een release of na grote wijzigingen.
---

# Kwaliteitscontrole

1. `npx tsc -b --noEmit` – geen typefouten.
2. `npx vitest run` – unit tests en inhoudsvalidatie.
3. `npm run build`.
4. `npx playwright test` – flows (desktop) en visuele test op desktop, tablet (820×1180) en mobiel (390×844). Screenshots komen in `screenshots/`.
5. Bekijk minstens `*-02-home.png`, `*-03-les.png`, `*-04-arabisch.png` en `*-06-hoogcontrast.png` per formaat. Let op horizontale overloop, overlappende knoppen en leesbaarheid.
6. Faalt een test: los op, draai enkel de falende test opnieuw, en daarna één keer de volledige suite.
7. Database: `sudo pg_ctlcluster 16 main start` en `bash scripts/test-db.sh` → "RLS-TEST GESLAAGD".
8. `npm audit --omit=dev` en (indien Supabase-tools beschikbaar) security- en performance-advisors.
9. Hardware (camera, microfoon, S Pen, stemmen, installatie) enkel via het Testcentrum op het echte toestel. Nooit als geslaagd noteren zonder echte test.
10. Er is geen ESLint ingesteld; `tsc` met strikte opties is de lint-stap.
11. Werk `PROGRESS.md` en `TESTING.md` bij met resultaat en datum. Geen verzonnen resultaten.
