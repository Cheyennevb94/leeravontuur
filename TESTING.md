# Testen – Mijn Leeravontuur 4.1

## Resultaat 9 december 2026, inclusieve fase 7.0.0-alpha.6 (cloud, Linux, Chrome)
- Typecheck 0 fouten, build geslaagd.
- Vitest: 791 tests geslaagd.
- Playwright (volledige suite, desktop + layout op gsm/tablet-breedtes): 85 geslaagd, 1 overgeslagen (screenshots enkel met `LV_SHOTS`). Na de reviewfixes opnieuw: atelier, support, welcome-demo, install, layout, flows: 24 geslaagd.
- Niet getest: echte toestellen (Samsung-tablet, iPhone), echte kinderstem, inhoudscontrole door leerkracht/logopedist.

## Resultaat 7 december 2026 (cloud, Linux, Chrome)
- `tsc -b --noEmit`: geen fouten. Geen aparte ESLint ingesteld; strikte TypeScript is de lint-stap.
- Vitest: 153 tests groen (nieuw: budget, intenties, persoonlijke herhaling/herinneringen, handschrift-statussen, auto-uitsnijden, modelkeuze en woordcontrole server-side).
- Playwright: 50 tests groen, plus de screenshotreeks 4.1 op desktop/tablet/gsm. Nieuw: kindtegels, AI-beheer (+axe, geen extern verkeer), testcentrum (+axe), schrijfbord pen/gum/ongedaan/opnieuw, persoonlijke herhaling + herinnering.
- Database: `bash scripts/test-db.sh` → RLS-TEST GESLAAGD (toestel kan niet reserveren, reservering telt mee in budget, AI uit blokkeert, grootboek zonder dubbels en onveranderbaar).
- `npm audit --omit=dev`: 0 kwetsbaarheden.

## Niet getest (eerlijk)
- Echte Anthropic-oproepen (betaald, wacht op toestemming), echte Supabase-cloud (migraties nog niet toegepast), Vercel.
- Camera, microfoon, S Pen, stemmen, installatie op de Samsung-tablet: via het Testcentrum op het toestel zelf.
- Firefox/Safari: niet geïnstalleerd (toestemming nodig).

---

## Resultaat 8 december 2026, verbeterfase (cloud, Linux, Chrome)
- Typecheck 0 fouten, build geslaagd.
- Vitest: 45 bestanden, 475 tests geslaagd.
- Playwright: 71 geslaagd (desktop + visueel tablet/gsm), incl. `layout.spec.ts` (geen horizontale scroll, licht/donker) en de 3D-wereldtest.
- `scripts/test-db.sh`: RLS 4.x, 7.0, 7.0b en audit geslaagd.
- 3D/avatar-screenshots met SwiftShader: forceer 3D met `?avatar=3d` of localStorage `lv-avatar-modus=3d` / `lv-kaart-modus`.

## Archief 4.0

## Resultaat 7 december 2026 (cloud, Linux, Chrome)
- `tsc -b --noEmit`: geen fouten. `npx tsc -p supabase/functions`: geen fouten.
- Vitest: 128 tests groen (o.a. analyse, spelling, coach, privacy-masker, spraak, beeld, dictee-beoordeling, lezen, server-logica coach-core, DB-migratie v1 → v3).
- Playwright: 46 tests groen (33 uit 3.1 + 9 huiswerktests + 3 screenshotreeksen 4.0 op desktop/tablet/gsm + 1 extra).
  - Scanner met echte lokale OCR op een nagemaakte foto, tekstcontrole, coach geeft niet meteen het antwoord.
  - Verbeteren: juist / kijk nog eens / onleesbaar telt niet als fout, antwoord niet verklapt.
  - Dictee typen met feedback; proefdictee toont de woorden nergens; ouder beslist twijfelgevallen.
  - Schrijfbord: krabbel wordt nooit "fout".
  - AI & privacy: alles standaard uit, geen enkele externe netwerkaanvraag.
  - Offline na eerste bezoek; axe zonder ernstige fouten op scanner, coach, dictee, ouder-privacy.
- Database: `bash scripts/test-db.sh` (Postgres 16 lokaal, auth-shim) → RLS-TEST GESLAAGD.
- OCR-meting: `node scripts/ocr-benchmark.mjs` → `tests/ocr/report.json`.

## Toesteltest (nog te doen op de Samsung-tablet en Android-gsm)
| Test | Hoe | Verwacht |
|---|---|---|
| Camera | Help met mijn huiswerk › Maak een foto | achtercamera opent, foto verschijnt |
| Handschrift | dictee in schrift, foto | duidelijke woorden "juist", rest twijfel, nooit fout |
| S Pen | dictee op de tablet | lijnen volgen de pen, hand op scherm tekent niet |
| Stemmen | Lees de opdracht voor | Nederlandse (bij voorkeur Vlaamse) stem; snelheid werkt |
| Microfoon | Praat met mijn coach (AI aan) › microfoonknop | luistert enkel tijdens het indrukken |
| Offline | vliegtuigmodus | scanner, coach-sommen, dictee werken |
| Sync | koppelcode, lijst op gsm toevoegen | lijst verschijnt op tablet na sync |
| Kostenlimiet | budget € 0 zetten | coach meldt dat het budget op is |

## Niet automatisch getest (eerlijk)
- Echt handschrift, echte foto's van de tablet, Android-stemmen, spraakherkenning van kinderen.
- Online AI-coach (geen sleutel in de testomgeving); foute AI-antwoorden worden beperkt door de nabewerking, maar niet uitgesloten.
- Firefox/WebKit (niet geïnstalleerd).


## 3.1 (archief)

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

- `bash scripts/test-ort.sh`: Whisper-rekenkern laadt onder de CSP (nepmodel, geen internet). Reproduceert de blob:-fout van 7/12 en bewijst de oplossing.
