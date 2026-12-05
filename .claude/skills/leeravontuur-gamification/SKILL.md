---
name: leeravontuur-gamification
description: XP, munten, levels, badges, trofeeën, stickers, accessoires of de beloningswinkel van Mijn Leeravontuur wijzigen. Gebruik bij elke wijziging aan beloningen.
---

# Gamification

## Regels
- XP daalt nooit; munten uitgeven raakt XP en level nooit.
- Elke beloning heeft een idempotente ledger-id (`xp:`, `coins:`, `spend:`, `spend:acc:`, `game:` …): dezelfde gebeurtenis levert nooit twee keer op.
- Munten één keer per les per dag; XP altijd (herhaling 60%).
- Beloon inzet en groei: badges voor doorzetten (`doorzet-*`) en beter doen dan vorige keer (`beter-*`).
- Geen strafpunten, geen verplichte reeksen ("streaks"), geen kansspel, geen lootboxen, geen echt geld, geen ranglijsten.
- Echte beloningen vragen goedkeuring van een ouder; digitale accessoires mag het kind zelf kopen.

## Controle
`src/db/repo.test.ts` en `src/db/regression.test.ts` dekken dubbele beloningen, aankopen en XP. Voeg bij elke nieuwe beloning een test toe.
