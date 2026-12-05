# Audit – Mijn Leeravontuur 3.1 (5 december 2026)

## 1. Gevonden en opgelost
| # | Bevinding | Ernst | Oplossing | Test |
|---|---|---|---|---|
| 1 | Herhaling met Arabische vragen: `findLesson` kende `ar-…`-lessen niet | hoog | `resolve.ts` als enige resolver | `resolve.test.ts` |
| 2 | `currentWeek` kon een dag verschuiven rond zomer-/wintertijd | middel | UTC-datumverschil | `resolve.test.ts` |
| 3 | Back-up "vervangen" wiste de ouderpincode | hoog | parent-store niet wissen, pincode eerst lezen | `regression.test.ts` |
| 4 | "Juist na hint" mengde nieuwe poging en hulp | middel (rapport klopte niet met label) | `attemptCategory`, aparte kolommen | `report.test.ts` |
| 5 | Rustige stand telde elke vraag als "met hulp" → valse "moeilijke onderwerpen" | middel | open tip in rustige stand telt niet als hulp | review + uitleg in dashboard |
| 6 | Resultaat ging verloren als bewaren mislukte | middel | try/catch, opnieuw proberen mogelijk | handmatig nagelopen |
| 7 | Snelle klikken in kledingkast/stickerbord konden elkaar overschrijven | laag | `patchProfile` in één transactie | `regression.test.ts` |
| 8 | Microfoon bleef aan als het formulier sloot tijdens opname | laag (privacy) | opname stoppen bij sluiten | handmatig nagelopen |
| 9 | Vervangen opnames bleven in de database staan | laag | oude media opruimen | `contentRepo.test.ts` |
| 10 | `rewardsBought` telde openstaande aanvragen | laag | enkel goedgekeurde | – |
| 11 | Herstel liet willekeurige avatarvelden door | laag | `sanitizeParts`, accessoires gefilterd | `regression.test.ts` |
| 12 | CSP-injectie kon stil mislukken | laag | luide fout in build | build |
| 13 | Toegankelijkheid: accessoireknoppen zonder naam, statusmeldingen niet aangekondigd, knopnaam ≠ zichtbare tekst, onvolledig tabpatroon, focusstops zonder naam in grafieken | middel | opgelost | axe e2e |
| 14 | Hero liet lege ruimte in hoog contrast / eenvoudige schermen | laag | padding aangepast | screenshot |

## 2. Beveiliging en privacy
- Geen netwerkcode in `src/` (geen fetch/XHR/beacons); geen `dangerouslySetInnerHTML`, `eval` of `innerHTML`.
- CSP: `default-src 'self'`, `media-src 'self' blob:`, `form-action 'none'`, `object-src 'none'`.
- Pincode: PBKDF2-SHA256, 150.000 iteraties, slot na 5 pogingen; nooit in back-up; blijft bij herstel.
- Geluidsimport: enkel audio-types, max. 15 MB, afgespeeld via `blob:`.
- `?werkboek=`-pagina: vaste lijst werkboeken, weken begrensd, opent de database niet.
- Religieuze inhoud: kinderen lezen enkel via de index `goedgekeurd`; elke wijziging zet terug naar concept; goedkeuren vraagt naam en bevestiging.

## 3. Afhankelijkheden
- `npm audit --omit=dev`: 0 kwetsbaarheden.
- `npm audit`: 4 × matig (glob, minimatch, workbox-build, vite-plugin-pwa) – alleen bouwgereedschap, niet in de app. De voorgestelde "fix" is een downgrade van vite-plugin-pwa naar 1.1.0 (brekend); niet uitgevoerd. Opvolgen bij een nieuwe versie.

## 4. Statistieken: meten ze wat er staat?
| Label | Definitie | Bron |
|---|---|---|
| In één keer juist | eerste poging juist, geen gekozen hulp | `attemptCategory` |
| Juist na nog eens proberen | juist na 2 of 3 pogingen, geen gekozen hulp | idem |
| Juist met hulp | juist nadat het kind tip, stappen, minder keuzes of voorbeeld koos | idem |
| Nog niet juist | na 3 pogingen niet juist | idem |
| Begin/eind | aandeel "in één keer juist" bij de eerste keer week 1 / week 52; leeg als niet gemaakt | `beginEnd` |
| Moeilijk onderwerp | ≥ 4 vragen en < 60 % in één keer juist; geen diagnose | `difficultGoals` |
Bonusvragen en oefenvragen na uitleg tellen nergens mee. Er worden nergens voorbeeldcijfers getoond.
Beperking: oefeningen uit 3.0 met fout-dan-juist staan onder "met hulp" (toen verscheen de tip automatisch).

## 5. Wat menselijke controle nodig heeft
1. Alle lesinhoud door een leerkracht (Vlaams leerplan van de school).
2. Alle Arabische oefeningen en de 5 conceptverhalen door een bevoegde Arabisch-/Koranleerkracht.
3. Koranteksten en recitaties: invoeren uit een gecontroleerde bron (bv. Tanzil.net, met bron en licentie) en goedkeuren. De cloudomgeving kon Tanzil, quran.com en everyayah niet bereiken; er is niets van die bronnen opgenomen.
4. Werkboeken op papier afdrukken en nakijken.
5. Firefox, Safari, echte tablets en schermlezers.
