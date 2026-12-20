# Voortgang – Mijn Leeravontuur 7.0

**20 december 2026, 8.0.0-alpha.1 (branch claude/project-thread-989dbv):** alle werkbranches samengevoegd + nieuwe huiswerkassistent (zie CHANGELOG). Tests: tsc ok, Vitest 75 bestanden / 1.223 tests groen, Playwright alle projecten 114 groen / 4 overgeslagen, build ok. Open: Edge Function `coach` met modus `huiswerk-analyse` nog niet gedeployed (app valt terug op `foto-lezen`), echte handschriftfoto's en toestellen niet getest, alle bankinhoud `needsReview`, dagsessie schrijft nog geen LessonResult, tabbladen ouderdashboard druk op gsm.

**20 december 2026 (branch work/dyslexie):** leesinstellingen per kind (route `leesinstellingen`, stem per kind, hoog contrast, korte opdrachten, visuele steun, woordmarkering met terugval) en leermotor + dagelijkse oefensessies (`domain/learner.ts`, `content/itemSource.ts`, `db/learnerRepo.ts`, `screens/session/DailySession.tsx`). Opslag in store `meta` (`leermotor:<kind>:staat`), geen nieuwe DB-versie, geen profielmigratie (nieuwe velden zitten in `support`, gevalideerd door `sanitizeSupport`). Unit + e2e (`tests/e2e/leesinstellingen-sessie.spec.ts`) groen. Open: leermotor-gegevens nog niet in back-up/sync; vragenbank `src/content/bank/` nog in te pluggen via `ItemSource`.

**20 december 2026 (branch work/ouder): ouderportaal en demo-huiswerkhulp.** Tab Voortgang (`src/screens/parent/ParentPortal.tsx`, logica `src/domain/parentPortal.ts`, opslag `src/homework/portalRepo.ts` in store `meta`, geen DB-sprong, geen profielmigratie), `ChildGoalCard` op het kinderscherm, demo `HomeworkDemo` met `public/demo/*.svg` (gemaakt met `scripts/make-demo-sheets.py`). Tests: tsc ok, 822 unit tests groen (63 bestanden), Playwright `ouderportaal.spec.ts` (2) + flows, layout, v70, welcome-demo, support, huiswerk, gezin, atelier, v41, avatar-stijl groen. `install.spec.ts` faalt enkel op een andere poort dan 4173 (QR-adres hard gecodeerd). Open: echt leesinstellingenscherm (plaatshouder), ouder verlaat het dashboard bij "Leesinstellingen openen" (pincode opnieuw nodig).
**Ontwerp-upgrade december 2026 (branch work/design):** avatarstijl Held (3D + 2D), avonturenwereld (gebieden, vondsten, medailles, dagmissies), profielschema v6. Getest: tsc, 815 unit tests, Playwright desktop `held-avontuur`, `avatar-stijl`, `flows`, `layout`, `welcome-demo` groen. Screenshots: `screenshots/voor-upgrade/` en `screenshots/na-upgrade/` (gsm 390×844, tablet 800×1280, desktop 1440×900). Open: echte toestellen (GPU, trage Android), visuele review door kinderen, tablet/gsm-projecten van Playwright niet gedraaid voor deze specs.

Laatste update: 9 december 2026 (7.0.0-alpha.6, inclusieve fase: leesmodus, atelier, spelletjes, leeranalyse, aangepaste werkboeken, welkomstpagina, demo, automatische updates). Zie VERSLAG_INCLUSIEF_9DEC.md.

Laatste update vorige fase: 8 december 2026. Centrale matrix: **IMPLEMENTATION_STATUS.md**. Specificatie: **MASTER_SPEC.md**.

- Fase 0 (audit), fase 1 (smartphone, begrijpend lezen, toetsvoorbereiding) en fase 4-kalender: klaar en automatisch getest.
- Tests 8/12: tsc ok, 171 unit tests, 55 Playwright (desktop) + 12 visueel (tablet/gsm) groen. Firefox/WebKit niet geïnstalleerd.
- **Fase 8 (leerjaar 1–6):**
  - Het 1ste, 4de, 5de en 6de leerjaar hebben elk een volledig jaarprogramma (208 lessen en 1.248 vragen per leerjaar), getest in `content.test.ts`.
  - Het 2de en 3de leerjaar zijn ongewijzigd: dat is bevestigd met een hashtest.
  - Aangepast voor leerjaar 1–6:
    - de schermen voor profiel, onboarding, ouderdashboard en werkboeken (leeftijd 5–13)
    - de spellen
  - Inhoud nog niet nagekeken door een leerkracht.
  - Bouw en Playwright zijn niet gedraaid in deze fase.
  - Zie CURRICULUM.md (7.0 leerjaar 1-6) en CURRICULUM_SOURCES.md.
- Volgende: fase 2 (ouderaccount met wachtwoord, sync van voortgang), daarna fase 5 (3D-kaart).

---

## Archief 4.1

Laatste update: 7 december 2026 (4.1). Legenda: ✅ klaar en getest · 🟡 klaar, test op het toestel of in de cloud nodig · ⬜ niet gedaan

| Onderdeel 4.1 | Status | Opmerking |
|---|---|---|
| Alle 4.0-functies behouden | ✅ | 153 unit + 50 browsertests groen |
| AI-beheer: standen, budget, kosten per model/onderdeel/kind | ✅ | e2e + unit; echte kosten pas na live gebruik |
| Server-side budget, gelijktijdigheid, rate limit, ledger | ✅ | lokale Postgres-test "RLS-TEST GESLAAGD" |
| Supabase-project leeravontuur: tabellen + Edge Functions | 🟡 | migraties wachten op bevestiging in Supabase |
| Anthropic live | 🟡 | sleutel staat volgens de eigenaar als secret; betaalde test enkel met toestemming |
| Handschrift drie statussen, ouder corrigeert | ✅/🟡 | logica getest; echt handschrift op de tablet nog testen |
| Arabisch met harakat via AI | 🟡 | niet live getest (betaald) |
| Scanner uitsnijden, wazig-check | ✅ | unit-tests op beeldfuncties |
| Pratende coach, intenties, pauze | ✅/🟡 | logica getest; kinderspraak op toestel testen |
| Dictee persoonlijke herhaling, herinneringen, gum/ongedaan | ✅ | e2e |
| Testcentrum, installatiekaart | ✅ | hardware zelf enkel op het toestel |
| PWA-iconen, manifest | ✅ | build + screenshots |
| APK (Capacitor) | ⬜ | Android SDK niet geïnstalleerd (toestemming nodig); PWA volstaat |
| GitHub privé-repo | ⬜ | geen repo zichtbaar; koppeling nodig |
| Vercel HTTPS-link | ⬜ | account nog aan te maken |

---

## Archief 4.0

Laatste update: 7 december 2026 (4.0: huiswerkcoach, spraak en dictee).

Legenda: ✅ klaar en getest · 🟡 klaar, maar menselijke controle of testen op het toestel nodig · ⬜ niet gedaan

| Onderdeel | Status | Opmerking |
|---|---|---|
| Alle 3.1-functies behouden (profielen, jaarprogramma, XP, badges, spelletjes, Arabisch, ouderdashboard) | ✅ | DB v2 → v3 getest; 33 oude browsertests groen |
| Zes grote knoppen op het kinderscherm | ✅ | e2e + screenshots tablet/gsm |
| Huiswerkscanner: camera, galerij (meerdere bladen), PDF, draaien/bijsnijden/verbeteren/zwart-wit, naam verbergen | ✅/🟡 | e2e met echte lokale OCR; camera op Samsung nog niet getest |
| OCR gedrukte tekst NL, sommen | ✅ | 100% op nagemaakte bladen, sommen 7/8 (`x` soms fout) |
| OCR Arabisch | 🟡 | zonder harakat bruikbaar; met harakat onbruikbaar (0/3) |
| OCR handschrift | 🟡 | niet betrouwbaar en niet met echt handschrift getest; app rekent twijfel nooit fout |
| Tekst controleren vóór gebruik, vak raden, oefeningen kiezen, betere foto vragen | ✅ | |
| Coach: stap voor stap, tip, "ik snap het niet", nooit meteen het antwoord, gelijkaardige oefening, visuele uitleg (MAB, splitsbeen, getallenlijn, groepjes) | ✅ | lokaal voor sommen; online AI voor andere vragen |
| Online AI-coach (Anthropic via Supabase Edge Function) | 🟡 | code + 10 unit tests; nog niet live getest (geen sleutel) |
| Voorlezen (zin per zin, pauze/stop/herhaal, snelheid) | ✅/🟡 | stemkeuze en klank enkel op het toestel te beoordelen |
| Spraakherkenning push-to-talk, gespreksmodus (1 beurt) | 🟡 | niet testbaar in de cloud; kinderstemmen worden vaak slecht herkend |
| Woordendictee: lijsten (foto/PDF/typen/gsm), week, datum, 4 modi, proef/oefen, typen/tablet/papier, volgorde | ✅ | e2e: proefdictee toont geen spelling; krabbel = twijfel, nooit fout |
| Nakijken papier/schrijfbord + ouder beslist twijfel | ✅/🟡 | flow getest; herkenning echt handschrift niet |
| Spellingtrainer (9 categorieën, regels, Leitner, gekend = 3× op verschillende dagen) | ✅ | ingebouwde lijsten: leerkrachtcontrole nodig |
| Leescoach (foto, voorlezen per zin, moeilijke woorden, vragen, zelf voorlezen met "misschien"-markering) | ✅/🟡 | voorleesherkenning op het toestel testen |
| Toetsvoorbereiding | ✅ | |
| Ouderdashboard: tab Huiswerk (cijfers, na te kijken, lijsten, toetsen) en AI & privacy | ✅ | e2e + axe |
| Gsm-scherm voor ouders, koppelcode, sync, RLS per gezin | ✅/🟡 | RLS getest op lokale Postgres; live Supabase: zie hieronder |
| Supabase-project "leeravontuur" (gratis, Frankfurt) | 🟡 | aangemaakt 7/12 met toestemming; tabellen nog toe te passen (bevestiging nodig) |
| Deploy op Vercel (gratis) | ⬜ | toestemming voor gratis gegeven; nog niet gedaan |
| Arabisch & Koran: lettervormen/harakat uitleggen, geen AI-recitatie, enkel goedgekeurde inhoud | ✅/🟡 | bevoegde leerkracht moet nakijken |

## Volgende stappen 4.0
1. Op de Samsung-tablet testen: camera, echt handschrift, S Pen, stemmen, microfoon (zie TESTING.md › Toesteltest).
2. Supabase-tabellen toepassen, Edge Functions uitrollen, `ANTHROPIC_API_KEY` als secret zetten (door de eigenaar), modelkeuze maken (Haiku 5.5 goedkoop, Opus 5.5 sterker).
3. Leerkracht kijkt ingebouwde woordenlijsten en spellingregels na.


## Stand 3.1 (archief)

Laatste update: 5 december 2026 (3.1: audit, verbeteringen en afwerking).

Legenda: ✅ klaar en getest · 🟡 klaar, maar menselijke controle of meer testen nodig · ⬜ niet gedaan

| Onderdeel | Status | Opmerking |
|---|---|---|
| Bestaande profielen, voortgang, XP, munten, beloningen behouden | ✅ | DB v1 → v2 en profiel-schema 1 → 2, getest met echte v1-database |
| Bug: herhaling met Arabische vragen (startReview/findLesson) | ✅ | centrale `resolve.ts`, regressietests |
| Weeknummer bij zomer-/wintertijd | ✅ | UTC-datumverschil, getest |
| Leercoach Lumi (uitleg vooraf, tip, kleine stappen, minder keuzes, voorbeeld, 3 pogingen, oefenvraag, pauze) | ✅ | e2e getest |
| Oefenstanden rustig / normaal / extra uitdaging | ✅ | rustig telt niet als hulp |
| Statistiek: in één keer / na nieuwe poging / met hulp / nog niet | ✅ | één categorie per vraag, getest |
| Ontwerp: startscherm met wereld, Lumi, weekplanning, avonturenkaart, tegels | ✅ | screenshots bekeken in 9 werelden × 3 formaten |
| Avatar-bouwer, kledingkast (16 accessoires: level of munten), stickerbord, trofeeën per vak, mijlpalen | ✅ | |
| 59 badges (53 behouden + doorzetten en beter doen) | ✅ | |
| Jaarprogramma: 2 × 52 weken, 2 × 208 lessen, 2 × 1.248 vragen | ✅/🟡 | 10 soorten vraagstukken, 28 leesteksten, 18 creatieve opdrachten; leerkrachtcontrole nodig |
| Weekplanning (instelbaar, met Arabisch) | ✅ | |
| Arabisch: letterkaarten met vormen, opname of computerstem (enkel letters), Arabische memory | ✅/🟡 | inhoud nog na te kijken |
| Leerkracht-controle voor soera's, recitaties, verhalen, letteropnames | ✅ | kind ziet enkel goedgekeurd; e2e getest |
| Koranteksten en recitaties in de app | ⬜ (bewust) | in te voeren door ouder/leerkracht uit gecontroleerde bron |
| 5 conceptverhalen over profeten | 🟡 | verborgen tot goedkeuring |
| Ouderdashboard: grafieken, begin/eind, per leerdoel, aanbevelingen, weekplan, maandrapport, jaaroverzicht, Arabisch apart | ✅ | dataviz-skill, palet gevalideerd |
| 8 PDF-werkboeken | ✅/🟡 | Chrome-PDF, beelden bekeken; nog niet op papier afgedrukt |
| 15 spelletjes | ✅ | elk apart in e2e (zie TESTING.md voor de grenzen) |
| QA (npm ci, tsc, vitest 85, build, playwright 33, axe, audit, codereview) | ✅ | Firefox/WebKit niet (niet geïnstalleerd) |

## Volgende stappen
1. Leerkracht laat de lesinhoud nakijken; bevoegde Arabisch-/Koranleerkracht kijkt de Arabische oefeningen en conceptverhalen na en voert gecontroleerde teksten en opnames in.
2. Met toestemming: Firefox en WebKit installeren en de tests daar draaien; testen op een echte tablet en met een schermlezer.
3. Werkboeken een keer op papier afdrukken en bijsturen.
4. vite-plugin-pwa opvolgen voor een versie zonder de matige kwetsbaarheden in bouwgereedschap.

## 20 december 2026 – Oefenbank (branch work/inhoud)
- Af: `src/content/bank/` met 38 topics (rekenen 19, Nederlands 14, WO 4, Frans 1). Daarbij: `pickFresh` (geen herhaling binnen 200 oefeningen per topic), `bankLesson`, `bankItem`, `topicsForGradeAndPeriod`.
- Getest: `bank.test.ts`. Per topic en per niveau 200 oefeningen, met de antwoorden onafhankelijk nagerekend of opgezocht (`refs.testutil.ts`).
- Open: de bank aansluiten op de interface; nakijken door een leerkracht (`needsReview`); de verkeersvragen opnieuw nakijken na de nieuwe wegcode van 1 juni 2027. Zie `CONTENT_BANK.md`.
