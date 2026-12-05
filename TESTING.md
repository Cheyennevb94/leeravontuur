# Testen – Mijn Leeravontuur 3.1

## Installatie
- Node 22 (zie `.nvmrc`; minimaal 20.19 of 22.12). npm 10+.
- `npm ci` (getest: 436 pakketten, ±8 s, met de meegeleverde package-lock.json).
- Playwright gebruikt een lokale Chrome via `CHROME_PATH` (in de bouwomgeving `/usr/bin/google-chrome`), of `npx playwright install chromium`.

## Alles in één keer
```bash
npm ci
npm run test:all        # tsc + vitest + build + playwright
npm run pdf             # 8 werkboeken in werkboeken/
```

## Resultaat 5 december 2026 (cloud, Linux, Node 22.23, Chrome)
| Stap | Resultaat |
|---|---|
| `npx tsc -b --noEmit` | geen fouten |
| `npx vitest run` | **85/85** geslaagd (10 testbestanden) |
| `npm run build` | geslaagd, service worker gegenereerd, CSP in index.html |
| `npx playwright test` | **33/33** geslaagd: 13 flows + 15 spelletjes (desktop Chrome) en schermafbeeldingen op desktop, tablet (820×1180) en mobiel (390×844) |
| `npm audit --omit=dev` | 0 kwetsbaarheden in wat de app meelevert |
| `npm audit` (alles) | 4 × matig in bouwgereedschap (glob/minimatch via vite-plugin-pwa → workbox-build); enkel tijdens het bouwen, zie AUDIT.md |
| PDF's | 8 bestanden gemaakt (20–117 pagina's), pagina's omgezet naar PNG en bekeken, ook Arabisch |

## Wat getest wordt
| Eis | Test |
|---|---|
| Lesresolver, Arabische herhaling, zomer-/wintertijd | `resolve.test.ts` |
| Leercoach: hulpknoppen, 3 pogingen, uitleg, oefenvraag | e2e `leercoach` |
| Statistiek meet wat het label zegt | `report.test.ts` (categorieën, begin/eind, maandrapport, aanbevelingen) |
| Weekplanning | `planning.test.ts` |
| Databasemigratie 3.0 → 3.1 | `migration.test.ts` (echte v1-database met XP, munten, resultaten, pincode) |
| Leerkracht-controle religieuze inhoud | `contentRepo.test.ts` + e2e `leerkracht-controle` (kind ziet niets tot goedkeuring, naam + bevestiging verplicht) |
| Arabische lettervormen | `arabicForms.test.ts`, e2e losse werkboekpagina, PDF-beelden |
| Vraagstukken | `content.test.ts`: elke rekenstap in de uitleg nagerekend, eindigt bij het antwoord |
| 15 spelletjes apart | `games.spec.ts` (rondespellen volledig uitgespeeld; memory, winkeltje, sorteren en verbinden: openen en interactie), zonder consolefouten |
| Accessoires kopen, geen dubbele afboeking | `regression.test.ts` |
| Pincode blijft bij "back-up vervangen" | `regression.test.ts` (codereview 3.1) |
| Profielwijzigingen niet verloren bij snelle klikken | `regression.test.ts` › patchProfile |
| Alle 3.0-tests | blijven groen (profielen, XP/munten, beloningen, back-up, offline, axe, thema-contrast) |

## Niet automatisch getest (eerlijk)
- **Firefox en WebKit/Safari**: de browsers zijn niet geïnstalleerd in de bouwomgeving; installeren is een externe download (`npx playwright install firefox webkit`) waarvoor eerst toestemming gevraagd wordt.
- Echte toestellen (iPad, Android-tablet), schermlezers (VoiceOver, TalkBack) en microfoonopname in een echte browser.
- Memory, winkeltje, sorteren en letters verbinden worden niet helemaal uitgespeeld in e2e (enkel geopend en bediend).
- Spraaksynthese (hangt af van de stemmen op het toestel).
- Inhoudelijke juistheid door een leerkracht, en de Arabische inhoud door een bevoegde Arabisch- of Koranleerkracht.
