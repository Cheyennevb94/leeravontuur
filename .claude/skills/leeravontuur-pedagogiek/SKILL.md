---
name: leeravontuur-pedagogiek
description: Lesinhoud, leerlijnen, uitleg of de leercoach van Mijn Leeravontuur maken of wijzigen. Gebruik bij nieuwe oefeningen, uitleg of aanpassingen aan het jaarprogramma.
---

# Pedagogiek

## Principes
- Eerst uitleg en voorbeeld (`src/content/guides.ts`), dan oefenen. Eerste vragen van een les een niveau makkelijker.
- Leercoach: tip, kleine stappen, minder keuzes, voorbeeld, maximaal 3 pogingen, daarna uitleg en een niet-meetellende oefenvraag. Na 2 moeilijke vragen een pauzevoorstel.
- Statistiek eerlijk: in één keer juist, na nieuwe poging (zonder hulp), met hulp, nog niet juist (`attemptCategory`).
- Geen diagnoses, geen labels zoals "zwak" of "traag". Spreek over oefeningen, niet over het kind.
- Fouten zijn normaal; nooit strafpunten.
- Onzekere herkenning (handschrift, spraak) telt nooit als fout: status `onzeker` of `mogelijk-fout` tot een ouder bevestigt.
- Pauze voorstellen als het kind zegt dat het moe is; niets medisch of psychologisch concluderen.
- De coach geeft geen kant-en-klare antwoorden van huiswerk, wel tips en tussenstappen.

## Officieel tegenover eigen keuze
Vlaamse minimumdoelen gelden op ankerpunten (einde 4de leerjaar). De verdeling over het 2de en 3de leerjaar is onze keuze en staat zo in CURRICULUM.md. Noem geen minimumdoelcode zonder bron.

## Inhoud toevoegen
1. Antwoorden berekenen, nooit hardcoderen; uitleg moet rekenstappen tonen die tests kunnen narekenen.
2. Afleiders aannemelijk maar fout, geen dubbels.
3. Teksten zelf schrijven, kort, Vlaams, zonder merknamen of stereotypen.
4. Draai `npx vitest run src/content` en werk CURRICULUM.md bij.
