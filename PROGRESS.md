# Voortgang – Mijn Leeravontuur 3.0

Laatste update: 5 december 2026 (eerste bouwsessie).

## Stand van zaken
Legenda: ✅ klaar en getest · 🟡 klaar, deels getest of nog te controleren · ⬜ nog niet gedaan

| Onderdeel | Status | Opmerking |
|---|---|---|
| Architectuur (Vite, React, TS, Tailwind, IndexedDB, migraties) | ✅ | DB v1, profiel-schema v1 |
| Onboarding (naam, leeftijd, leerjaar, avatar, kleuren, werelden, Arabisch startniveau + korte check) | ✅ | pincode eerst bij nieuw profiel |
| Meerdere kinderen, eigen voortgang, leerjaarwissel behoudt resultaten | ✅ | |
| 9 thema's, grote tekst, hoog contrast, minder animatie, eenvoudige schermen | ✅ | thema's voor iedereen beschikbaar |
| Jaarprogramma 2 × 208 lessen, 2 × 1.248 vragen, begin/eind/herhaling, start op elke datum, pauzeweken | ✅ | inhoud 🟡: leerkrachtcontrole nodig |
| Rekenen, Nederlands, WO (alle gevraagde domeinen) | 🟡 | zie CURRICULUM.md |
| Lesspeler: hints, uitleg na fout, geen timer, vermoeidheidsmodus | ✅ | |
| Gespreide herhaling (Leitner) en moeilijke onderwerpen | ✅ | |
| 14 spelletjes (memory, tafels, sorteren met slepen/tikken, woorden bouwen, letters, getallenlijn, klok, winkeltje, dieren, verhalenquiz, puzzel, luisteren, Arabische letters verbinden, Arabische klanken) | 🟡 | sorteren e2e getest, rest via screenshots/handmatig |
| XP (20 levels), munten, 53 badges, trofeeën, stickers, accessoires, week-/maanddoelen | ✅ | idempotent, XP daalt nooit |
| Beloningswinkel met aanvragen, goedkeuring, prijzen, historiek | ✅ | |
| Ouderdashboard: periodes, per vak/leerdoel, eerste poging, na hint, oefentijd, moeilijk, herhaling, historiek, instellingen, CSV, PDF (afdrukken), back-up/herstel, wissen | ✅ | |
| Arabisch: 15 niveaus Baghdadi-opbouw, RTL | 🟡 | **nog niet gecontroleerd door bevoegde leerkracht** |
| Koranteksten, recitaties, profetenverhalen | ⬜ | bewust niet gegenereerd; bron + controle nodig |
| 8 werkboeken + losse weekbladen (A4, oplossingen apart) | 🟡 | via afdrukvenster; illustraties zijn emoji |
| PWA en offline | ✅ | |
| Privacy (lokaal, geen tracking, CSP, geen pincode in back-up) | ✅ | |

## Testresultaten (5 dec 2026)
- Unit: 52/52 groen (`npx vitest run`).
- E2E: 12/12 groen (`npx playwright test`) op desktop, tablet 820×1180 en mobiel 390×844.
- axe: geen ernstige of kritieke WCAG A/AA-fouten op start- en kindscherm.
- Onafhankelijke codereview (subagent) vond 15 punten; verwerkt: back-upvalidatie en geen pincode in back-up, atomaire beloningen, badge-farming, vermoeidheidsmodus telde hints verkeerd, tijdzones, Nederlandse fout in kalenderuitleg, dubbelzinnige afleiders (spelling, WO, Arabisch, soera-namen), lege startdatum, ouderslot na afdrukken, dubbele pincode-invoer, beheerste herhaalvragen. Regressietests in `src/db/regression.test.ts`.
- Zelf gevonden: mobiele layoutfout (keuzelijst te breed) en hint niet zichtbaar in vermoeidheidsmodus; opgelost.

## Bekende beperkingen / volgende sessie
1. Inhoudelijke controle door leerkracht (Vlaams leerplan) en door bevoegde Arabisch-/Koranleerkracht.
2. Meer handgeschreven inhoud (leesteksten, WO-feiten) en eigen illustraties.
3. Specifieke minimumdoelcodes koppelen (onderwijsdoelen.be).
4. E2E-tests voor elk spel afzonderlijk; Safari/Firefox; echte tablets.
5. Profielen hebben nog geen aparte "uitdaging"-knop voor kinderen (supportMode ondersteunt het al).
6. Werkboek-PDF gebeurt via het afdrukvenster van de browser (geen aparte PDF-bibliotheek).
