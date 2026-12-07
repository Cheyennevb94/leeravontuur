---
name: leeravontuur-handschrift
description: Handschriftherkenning, schrijfbord (S Pen) en het nakijken van dictees in Mijn Leeravontuur wijzigen. Gebruik bij wijzigingen in src/dictation, WritingPad, Dictation.tsx of de AI-modus handschrift.
---

# Handschrift

## Drie statussen
- `juist` (Correct): enkel als de gelezen tekst exact overeenkomt.
- `mogelijk-fout`: de herkenning leest duidelijk een andere spelling. Nog te bevestigen door kind of ouder.
- `twijfel` (Onzeker, oudercontrole nodig): slecht leesbaar of lage zekerheid.
Onzeker telt nooit automatisch als spelfout. Pas na bevestiging (`decide`) wordt iets `fout` en gaat het naar de spellingtrainer. De ouder kan typen wat er echt staat (`ParentFix`).

## Herkenning
1. Lokaal Tesseract per vak (`recognizePads`) of per regel op een foto.
2. Online (enkel met toestemming + `photosToAi` + internet): AI-modus `handschrift`, één samengestelde afbeelding (`stackPads`). Server-side `checkWords` forceert de regels (case-verschil = mogelijk-fout, leeg = onzeker).
3. `mergeAiCheck` combineert; de voorzichtigste status wint.
Foto's enkel tijdelijk bewaren (store `scans`, vervalt automatisch).

## Schrijfbord
Lijnen, pen, gum (verwijdert lijnen binnen 16 px), ongedaan maken, opnieuw beginnen. Palmafwijzing: enkel pen of één vinger. S Pen-gumknop: `button === 5` of `buttons & 32`. Echt testen kan alleen op de Samsung-tablet (Testcentrum).

## Testen
`npx vitest run src/dictation` en de dictee-flows in `tests/e2e`.
