---
name: leeravontuur-pdf
description: De afdrukbare werkboeken en weekbladen van Mijn Leeravontuur maken of aanpassen, of de 8 PDF's opnieuw genereren.
---

# Werkboeken en PDF

- Opmaak: `src/print/WorkbookDocument.tsx` en de `.wb-*`-stijlen in `src/styles/index.css`. A4, marges 12–13 mm.
- Elk werkboek: omslag met wereld en Lumi, uitleg voor ouders, per week uitleg en voorbeeld, oefeningen met schrijfruimte, creatieve opdracht, zelfevaluatie, oplossingen apart, beloningskaartjes. Arabisch: lettervormen-tabel en overtrekblad.
- Losse weekbladen: in de app bij Werkboeken één week kiezen, of `/?werkboek=rek2&van=5&tot=5`.
- Alle 8 PDF's: `npm run build && npm run pdf` (Chrome via Playwright; `CHROME_PATH` optioneel). Uitvoer in `werkboeken/`.
- Controle: `pdftoppm -r 50 -png -f 1 -l 6 bestand.pdf uit` en de beelden echt bekijken, zeker de Arabische pagina's (verbonden letters, geen losse vierkantjes, niets over de rand).
