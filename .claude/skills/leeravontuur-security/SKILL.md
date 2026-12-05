---
name: leeravontuur-security
description: Beveiliging en privacy van Mijn Leeravontuur controleren of wijzigen (pincode, back-up, CSP, opslag, invoer, afhankelijkheden). Gebruik voor een release en bij wijzigingen aan ouderfuncties of opslag.
---

# Beveiliging en privacy

## Model
- Alles lokaal in IndexedDB; geen server, geen tracking, geen externe verbindingen met kindgegevens.
- Ouderpincode: PBKDF2-SHA256, 150.000 iteraties, zout, vergelijking in constante tijd, 5 pogingen en dan 5 minuten slot. Pincode zit nooit in een back-up.
- CSP in de build (`vite.config.ts`): enkel `self`, plus `blob:` voor afbeeldingen en geluid.
- Back-up herstellen valideert alles (`validateBackup`, `sanitizeProfile`); CSV-export beschermt tegen formule-injectie.
- Geluidsbestanden: enkel audio-MIME, maximaal 15 MB.

## Checklist
1. `npm audit --omit=dev` en `npm audit`.
2. Zoek naar `dangerouslySetInnerHTML`, `eval`, `innerHTML`: niet toegestaan.
3. Controleer dat nieuwe velden in profiel of back-up door `sanitizeProfile`/`validateBackup` gaan.
4. Controleer dat kindgegevens nooit in een URL, log of externe aanvraag komen.
5. Noteer bevindingen in AUDIT.md.
