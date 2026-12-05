---
name: leeravontuur-inhoud
description: Lesinhoud van Mijn Leeravontuur toevoegen of wijzigen (rekenen, Nederlands, WO, Arabisch) met validatie. Gebruik bij elke wijziging in src/content.
---

# Lesinhoud toevoegen of wijzigen

1. Lees `CURRICULUM.md` en kies het leerdoel (`g2-rek-…`, `g3-ned-…`, `g2-wo-…`, `ar-…`).
2. Rekenen: voeg een variant toe aan de generator in `src/content/math.ts`. Laat het antwoord **berekenen**, typ het nooit in.
3. Nederlands/WO: voeg items toe aan `dutchData.ts` of `woData.ts` met `grade`, uitleg (`x`) en afleiders die **zeker fout** zijn (geen bestaande woorden als "foute spelling" zonder plaatje; geen afleiders die deels waar zijn, want WO-feiten worden ook als waar/niet waar gebruikt).
4. Arabisch: enkel letters, klinkertekens en eenvoudige woorden. **Geen Koranttekst.** Zet `needsReview: true`.
5. Elke vraag heeft `prompt`, `hint` (helpt zonder te verklappen) en `explain` (vriendelijk, legt uit).
6. Draai `npx vitest run src/content src/db/regression.test.ts`. Alles moet groen zijn.
7. Noteer de wijziging en de controlestatus in `CURRICULUM.md` en `PROGRESS.md`.
