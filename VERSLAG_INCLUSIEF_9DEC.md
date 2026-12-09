# Verslag inclusieve fase – 7.0.0-alpha.6 (9 december 2026)

## Wat is nieuw
- **Leesmodus** per kind (ouder kiest): OpenDyslexic/Arial/Verdana, grotere letters, meer afstand, rustige achtergrond, leesliniaal, lettergrepen en klankgroepen, woorden aantikken, voorlezen met markering. Arabisch blijft Noto Naskh.
- **Persoonlijke leerondersteuning** (oudertab) met live voorbeeld: lezen, rekenhulp, prikkels (minder animaties, 2D, geluid uit), focus, korte oefeningen, beweegpauze.
- **Lees- en spellingatelier**: 19 modules × 5 niveaus (± 1.000 opdrachten voor het 3de leerjaar), gespreide herhaling, Lumi helpt in drie stappen en stelt een pauze voor. Bronnen in LITERACY.md.
- **9 rustige spelletjes** zonder klok, levens of "game over".
- **Leeranalyse** voor ouders met oefenblad en voortgangsrapport (lokaal afdrukken of als PDF).
- **Aangepaste werkboeken** (voorbeeld-PDF's in de projectbestanden).
- **Welkomstpagina** voor nieuwe toestellen en een **demo zonder account** (10 onderdelen, verzonnen gegevens, niets bewaard of verstuurd; getest).
- **Versienummer + "Wat is er nieuw?"** op profielkeuze, installatiecentrum en testcentrum.
- **Automatische updates**: vanzelf wanneer de app naar de achtergrond gaat, nooit tijdens een les. Terugdraaien: DEPLOYMENT.md §5.

## Privacy en veiligheid
- Leerondersteuning en gebruikte hulp blijven op het toestel: niet naar de cloud-sync, niet naar de AI-coach (getest).
- Geen label of diagnose zichtbaar bij het kind; de app vervangt geen school of logopedist.
- Onafhankelijke review: geen kritieke punten; 4 belangrijke punten opgelost (sync van leerondersteuning, atelier zonder leesmodus, laadscherm bij onleesbare database).
- Geen nieuwe pakketten behalve OpenDyslexic (OFL, goedgekeurd). Geen databasewijziging (DB_VERSION 3, geen nieuwe SQL).

## Tests
Zie TESTING.md: tsc 0 fouten, 791 unit tests, 85 Playwright-tests geslaagd.

## Eerlijke grenzen
- Inhoud van atelier, spelletjes en welkomstpagina is niet nagekeken door een leerkracht of logopedist (`needsReview`).
- Niet getest op de echte tablet/iPhone en met echte kinderen.
- Atelier-voortgang zit nog niet in de JSON-back-up.
- Woordmarkering bij voorlezen hangt af van de stem op het toestel.
