# Testen – Mijn Leeravontuur 3.0

## Snel
```bash
npm install
npx vitest run           # 52 unit tests, incl. validatie van alle 2.496 vragen
npm run build
npx playwright test      # 12 browsertests (desktop, tablet, mobiel)
```
Playwright gebruikt de lokale Chrome (`/usr/bin/google-chrome`); zet `CHROME_PATH` of installeer met `npx playwright install chromium`.

## Wat getest wordt
| Eis | Test |
|---|---|
| Profielen aanmaken en wisselen | `flows.spec.ts` › meerdere profielen; `repo.test.ts` › profielen |
| Beide leerjaren | `content.test.ts` (2 en 3), e2e met profielen in 2de en 3de leerjaar |
| Alle thema's | `themes.test.ts` (WCAG-contrast AA per thema), `visual.spec.ts` (screenshot per thema × 3 formaten) |
| Arabische RTL | `flows.spec.ts` › Arabisch (direction rtl, Arabisch lettertype, controle-melding) |
| Correctheid antwoorden | `content.test.ts` (elke vraag geldig, rekenvragen onafhankelijk herberekend), `regression.test.ts` (geen hoofdletter-dubbels) |
| XP- en muntenberekening | `repo.test.ts` › XP en munten (20 levels, ≥50 badges, idempotent, munten 1×/dag, verbetering) |
| Beloningen | `repo.test.ts`, `regression.test.ts` (dubbel klikken), e2e aanvragen + goedkeuren |
| Voortgang na herstart | e2e › herladen behoudt XP/munten zonder dubbele beloning |
| Ouderbeveiliging | e2e › foute en juiste pincode; `repo.test.ts` › pincode |
| Back-up en herstel | `repo.test.ts`, `regression.test.ts` (geen pincode in back-up, ongeldige back-ups geweigerd), e2e download → wissen → herstellen |
| Offline | e2e › offline herladen na eerste bezoek |
| Mobiel/tablet | `visual.spec.ts` op 390×844 en 820×1180, controle op horizontale overloop |
| Toegankelijkheid | e2e axe (WCAG 2 A/AA, geen ernstige fouten op start- en kindscherm); tikalternatief voor slepen getest |
| PDF-export | e2e › werkboek rendert en `page.pdf()` levert een A4-PDF |
| Adaptief leren | `repo.test.ts`, `regression.test.ts` (herhaaldoos, beheerst, vermoeidheid) |

## Nog niet automatisch getest
- Spraaksynthese (afhankelijk van toestel/stemmen).
- Alle 14 spelletjes afzonderlijk (enkel sorteren in e2e; memory/winkeltje/klok handmatig nog na te lopen).
- Echte iPad/Android-toestellen en Safari/Firefox (enkel Chrome in emulatie).
- Schermlezers (VoiceOver/TalkBack) handmatig.
- Inhoudelijke juistheid door een leerkracht.
