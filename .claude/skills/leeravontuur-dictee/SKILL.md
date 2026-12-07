---
name: leeravontuur-dictee
description: Woordendictee en spellingtrainer van Mijn Leeravontuur wijzigen (woordenlijsten, dicteemodi, proef/oefen, typen/schrijfbord/papier, nakijken, Leitner-herhaling). Gebruik bij wijzigingen in src/screens/hw/Dictation, src/dictation, src/spelling.
---

# Woordendictee en spelling

## Vaste regels
- Het kind beslist wanneer het volgende woord komt (knop, nooit een timer).
- Proefdictee: geen tips, spelling nergens zichtbaar tot het einde (e2e controleert dit).
- Oefendictee: tips (aantal letters, eerste letter, spellingregel) en meteen feedback.
- Handschrift (schrijfbord of foto van het schrift) wordt NOOIT automatisch fout gerekend: `judgeHandwriting` geeft enkel `juist` (zekerheid ≥ 75 én exact) of `twijfel`. Twijfel bij een proefdictee beslist een ouder (ouderdashboard → Huiswerk → Na te kijken); bij oefenen mag het kind zelf bevestigen.
- Getypte antwoorden: `judgeTyped` (hoofdletters/leestekens tellen mee waar de categorie dat vraagt).
- Fouten krijgen een categorie (`classifyError`: ei/ij, au/ou, klinkers, dubbel, d/t, verkleinwoord, meervoud, hoofdletter, leesteken) en een korte regel.
- Herhaling: Leitner-dozen (`BOX_INTERVAL_DAYS`), "gekend" = 3 keer juist op verschillende dagen.
- Ingebouwde lijsten (`builtinLists.ts`) zijn eigen selecties; leerkrachtcontrole staat open in CURRICULUM.md.

## Testen
`npx vitest run src/dictation src/spelling` en de dicteetests in tests/e2e/huiswerk.spec.ts.
