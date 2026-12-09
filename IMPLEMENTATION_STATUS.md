# Implementatiestatus 7.0 (voortgangsmatrix)

Laatste update: 8 december 2026. Statussen volgens MASTER_SPEC deel 2 §22: Gepland · In ontwikkeling · Geïmplementeerd · Automatisch getest · Live getest · Fysiek getest · Menselijke inhoudscontrole vereist · Geblokkeerd.
"D1 §n" = deel 1 hoofdstuk n, "D2 §n" = deel 2 hoofdstuk n.

| Vereiste | Status | Bestanden | Tests |
|---|---|---|---|
| D1 §2 Behoud bestaand werk, herstelpunt | Automatisch getest | git-tag `herstelpunt-voor-7.0`, `db/migrations.ts` v3 | `repo.test.ts`, alle 4.1-tests groen |
| D1 §7 Audit | Geïmplementeerd | dit document, `AUDIT.md` (3.1/4.1) | – |
| D1 §7 Weeknummers/maandnamen/mascotte overlappen | Automatisch getest | `components/AdventureMap.tsx`, `styles/index.css` (.adv-*) | `v70.spec.ts` overlap op 14 breedtes |
| D1 §7 Kaart volgt schooljaar niet | Automatisch getest | `domain/schoolCalendar.ts`, `content/program.ts › childWeek` | `schoolCalendar.test.ts`, `v70.spec.ts` |
| D1 §7 Toetsvoorbereiding zonder startknop | Automatisch getest | `screens/hw/Practice.tsx › TestPrep`, `homework/testPrep.ts` | `testPrep.test.ts`, `v70.spec.ts` |
| D1 §7/§23 Vraag bij begrijpend lezen niet zichtbaar | Automatisch getest | `components/QuestionView.tsx` | `v70.spec.ts` |
| D1 §7 Stem robotachtig | Automatisch getest (uitspraaknormalisatie, stemrangschikking); klank enkel fysiek te testen | `speech/normalize.ts`, `speech/tts.ts` | unit |
| D1 §7 Uitleg huiswerkfoto onvoldoende | Automatisch getest: tips van klein naar groot, Volgende stap, uitleg stap voor stap, breuken, verdeel-tekeningen | `coach/`, `screens/hw/CoachScreen.tsx` | unit |
| D1 §8 Mobile-first hele app | In ontwikkeling | kaart, toets en lezen klaar; rest van de schermen nog te controleren op 320 px | `v70.spec.ts` |
| D1 §9 Kinderdashboard met categorieën | Gedeeltelijk (4.1-tegels; wereld van de maand toegevoegd) | `screens/ChildHome.tsx` | `v41.spec.ts` |
| D1 §10 3D-avonturenkaart | Automatisch getest: 3D-eiland per maandwereld (Three.js 0.187, MIT, lokaal, pas geladen bij gebruik), tik op een steen, draaien, zuinig (geen schaduwen, max. pixelratio 1,5, enkel tekenen bij verandering); 2D-kaart als reserve en bij geen WebGL. Fysiek te testen op de Samsung-tablet | `components/map3d/` | `layout.test.ts`, `v70.spec.ts` |
| D1 §11 Twaalf maandwerelden | Geïmplementeerd (kaart en kleuren); eigen landschappen/missies in 3D: gepland | `domain/worlds.ts` | `schoolCalendar.test.ts` |
| D1 §12 Vlaamse schoolkalender, vakanties, studiedagen | Automatisch getest (2026–27, 2027–28 gecontroleerd) | `domain/schoolCalendar.ts`, `screens/SchoolCalendarSettings.tsx`, `SCHOOL_CALENDAR.md` | `schoolCalendar.test.ts` |
| D1 §13 Schooljaarovergang | Automatisch getest: ouder bevestigt vanaf 15 juni, archief per schooljaar, niets gewist, vorig leerjaar te herhalen op de kaart | `domain/transition.ts`, `ParentDashboard.tsx`, `ChildHome.tsx` | unit, `v70.spec.ts` |
| D1 §14–15 Leerjaar 1 t.e.m. 6 | Automatisch getest: 6 × 52 weken × 4 lessen × 6 vragen (7.488); 2de/3de bewezen onveranderd (hash); menselijke inhoudscontrole vereist. AI-coach behandelt 1 als 2 en 4–6 als 3 (Edge Function nog aan te passen) | `content/*Grades*.ts`, `domain/grades.ts`, `CURRICULUM_SOURCES.md` | `content.test.ts`, `snapshot.test.ts`, `v70.spec.ts` |
| D1 §16 Adaptieve motor | Gedeeltelijk (Leitner, moeilijke doelen) | `domain/adaptive.ts` | unit |
| D1 §17–18 Rapportscanner en -analyse | Automatisch getest (fictieve rapporten); lokaal, nakijken verplicht, godsdienstscore nooit in voorstel; niet getest met een echt rapport | `homework/report.ts`, `screens/hw/ReportScanner.tsx`, `REPORT_ANALYSIS.md` | unit, `v70.spec.ts` |
| D1 §19–20 Huiswerkscanner, bijlesleerkracht | Gedeeltelijk (4.0/4.1), verbetering fase 6 | `screens/hw/ScanFlow.tsx`, `CoachScreen.tsx` | `huiswerk.spec.ts` |
| D1 §21 Natuurlijke stem, stemstudio | Geïmplementeerd (ouder › Stem); gratis toestelstemmen; betaalde stem niet actief (prijzen in VOICE_SETUP.md) | `screens/VoiceStudio.tsx` | unit |
| D1 §22 Dictee en handschrift | Geïmplementeerd (4.1); fysiek niet getest | `screens/hw/Dictation.tsx` | e2e 4.1 |
| D1 §24 Toetsvoorbereiding (start, vak, onderwerp, datum, voortgang, planning, proeftoets) | Automatisch getest; toets via foto/PDF: gepland | `homework/testPrep.ts`, `TestPrep` | `testPrep.test.ts`, `v70.spec.ts` |
| D1 §25 Frans | Automatisch getest; 134 woorden, leerjaar 3–6; menselijke inhoudscontrole vereist; telt nog niet mee voor XP | `content/french/`, `screens/french/` | unit, `v70.spec.ts` |
| D1 §26–27 Arabisch, Baghdadi, Koran | Bestaand (4.1), uitbreiding fase 9; menselijke inhoudscontrole vereist | `content/arabic*` | unit |
| D1 §28 Godsdiensten en levensbeschouwing | Geïmplementeerd: 7 erkende vakken + neutrale kaartjes (43); kinderen zien enkel nagekeken kaartjes; vak blijft lokaal (geen sync). Menselijke inhoudscontrole vereist | `content/religions/`, `screens/religions/` | unit, `v70.spec.ts` |
| D2 §1 Ouderaccount met wachtwoord, verificatie, herstel | Geïmplementeerd (registreren, bevestigingsmail, aanmelden, wachtwoord vergeten/instellen; aanmeldlink blijft als alternatief). Live nog niet getest | `ai/cloud.ts`, `screens/family/FamilyCenter.tsx` | `password.test.ts` |
| D2 §2 Volledige sync van voortgang | Automatisch getest (nagebootste cloud + lokale Postgres); live: wacht op SQL in Supabase | `sync/records.ts`, `sync/sync.ts`, migratie 7.0 | `records.test.ts`, `rls-test-70.sql` |
| D2 §3 Apparaatkoppeling | 8-cijferige code met rate limiting (live 7/12) + QR-code op de ouder-gsm (code wordt ingevuld op de tablet, pincode blijft nodig); apparatenlijst, hernoemen, ontkoppelen | `FamilyCenter.tsx`, `ParentHw.tsx`, `main.tsx` | `rls-test-70.sql` |
| D2 §4 Migratie lokale gegevens | Geïmplementeerd: back-up vooraf, nooit overschrijven, geen dubbels | `DATA_MIGRATION.md`, `repo.keepSafetyBackup` | `records.test.ts` |
| D2 §5–6 Installatie en installatiecentrum | Automatisch getest: installatiecentrum (Android/iOS/Windows, eigen QR), iOS-meta, safe-area, veilige updates nooit tijdens een les. Fysiek te testen | `pwa/`, `screens/InstallCenter.tsx` | unit, `install.spec.ts` |
| D2 §7 Offline leren | Gedeeltelijk (PWA-precache, lokale lessen) | `vite.config.ts` | – |
| D2 §8 Ouderdashboard | Gedeeltelijk; schoolkalender en leerweek-keuze toegevoegd | `screens/ParentDashboard.tsx` | – |
| D2 §9–10 Spelletjes, mascottes, beloningen | Bestaand (15 spelletjes, 20 levels, 59 badges); uitbreiding fase 10 | `games/`, `domain/gamification.ts` | `games.spec.ts` |
| D2 §11 Werkboeken 1–6 | Geïmplementeerd: 16 PDF-werkboeken gemaakt (rekenen + taal per leerjaar, WO 2de/3de, Arabisch 2); steekproef bekeken | `print/`, `scripts/make-pdfs.mjs` | – |
| D2 §12–13 AI-architectuur en kosten | Bestaand (4.1, budget server-side). Coach-functie in de code klaar voor leerjaar 1–6 (nog niet gedeployd: productie); budget €5 opnieuw te bevestigen door eigenaar | `supabase/functions/coach` | unit |
| D2 §14 Beveiliging en privacy | Bestaand; volledige audit fase 11 | `SECURITY.md`, `PRIVACY.md` | – |
| D2 §15 Back-up en herstel | Lokale back-up nu met schoolrapporten; veiligheidskopie vóór sync; herstel samenvoegen of vervangen (pincode nooit in back-up) | `db/repo.ts` | `repo.test.ts` |
| D2 §16–17 Tests | Chromium: ja. Firefox/WebKit: niet geïnstalleerd (toestemming nodig) | `tests/e2e/` | – |
| D2 §18 Fysiek testcentrum | Uitgebreid met 3D-kaart, blijvende opslag en veilige updates; resultaten blijven 'Nog te testen' tot echt getest | `TestCenter.tsx` | `v41.spec.ts` |
| D2 §20 Preview en productie | Preview via branch `claude/project-thread-lewwe1`; productie enkel na toestemming | – | – |


## Verbeterfase na audit (8 december 2026, avond)
Opdracht: `AUDIT_FASE_8DEC.md`. Volledig verslag: `VERSLAG_AUDIT_8DEC.md`.

| Auditpunt | Status | Bestanden | Tests |
|---|---|---|---|
| 1 Gezin, apparaten, sync | Automatisch getest; live na plakken audit-SQL | `screens/family/FamilyDevices.tsx`, `FamilyCenter.tsx`, `sync/*`, `supabase/migrations/20261208180000_*` | `sync/audit.test.ts`, `resume.test.ts`, `regression.test.ts`, `rls-test-audit.sql`, `gezin.spec.ts` |
| 2 3D-avatarstudio | Automatisch getest; fysiek te testen | `components/avatar3d/*`, `domain/avatar.ts`, `screens/Wardrobe.tsx`, migratie v5 | `avatar.test.ts`, `migration.test.ts`, `visual.spec.ts` |
| 3 Twaalf 3D-werelden | Automatisch getest; fysiek te testen | `components/map3d/**` | `layout.test.ts`, `v70.spec.ts` |
| 4 Premium UI, donkere modus | Automatisch getest | `themes/themes.ts`, `styles/index.css`, `Lumi.tsx`, `Celebration.tsx` | `themes.test.ts`, `layout.spec.ts` |
| 5 Stem en coach | Automatisch getest (nepstemmen); klank fysiek te testen | `speech/*`, `VoiceStudio.tsx`, `coach/*` | `voices.test.ts`, `normalize.test.ts`, `stepwise.test.tsx` |
| 6 AI-kosten | Automatisch getest; Edge-fix nog te deployen | `ai/*`, `AiPanel.tsx`, `supabase/functions/*` | `budget.test.ts`, `coach-core.test.ts` |
| 7 Rapport → leerplan | Automatisch getest (fictieve rapporten) | `homework/report.ts`, `learningPlan.ts`, `ReportPlan.tsx` | `learningPlan.test.ts`, `ReportScanner.test.tsx` |
| 8 Lezen, dictee, toetsen | Automatisch getest | `testPrep.ts`, `Practice.tsx`, `Dictation.tsx` | `testPrep.test.ts`, `v70.spec.ts` |
| 9–11 Arabisch, werkboeken, installatie | Ongewijzigd t.o.v. alpha.4; menselijke inhoudscontrole en fysieke test vereist | – | bestaande tests groen |

## Inclusieve fase (deel 4, 9 december 2026) – 7.0.0-alpha.6
Opdracht: `INCLUSIEF_FASE_8DEC.md`. Verslag: `VERSLAG_INCLUSIEF_9DEC.md`.

| Punt | Status | Bestanden | Tests |
|---|---|---|---|
| 1 Leesmodus | Automatisch getest | `support/*`, `domain/support.ts` | `support.test.ts(x)`, `support.spec.ts` |
| 2 Lees- en spellingatelier | Automatisch getest; inhoud `needsReview` (leerkracht/logopedist) | `literacy/*`, `screens/atelier/*`, `LITERACY.md` | `atelier.test.ts`, `rules.test.ts`, `progress.test.ts`, `atelier.spec.ts` |
| 3 Lumi geduldige coach | Automatisch getest | `literacy/coach.ts`, `components/LumiCoach.tsx` | `atelier.test.ts` (geen negatieve zinnen) |
| 4 Ondersteuning per vak | Automatisch getest | `support/MathAids.tsx`, `LessonPlayer.tsx`, `lessonPause.ts` | `support.test.tsx`, `numberWords.test.ts` |
| 5 Oudertab | Automatisch getest | `screens/support/*` | `support.spec.ts` |
| 6 Nieuwe spelletjes | Automatisch getest | `games/inclusive/*` | `inclusive.test.ts`, `games-inclusief.spec.ts` |
| 7 Ouderanalyse | Unit getest | `domain/learningAnalysis.ts`, `screens/parent/LearningAnalysis.tsx` | `learningAnalysis.test.ts`, `LearningAnalysis.test.tsx` |
| 8 Aangepaste werkboeken | Automatisch getest, PDF bekeken | `print/adapt.ts`, `WorkbookDocument.tsx`, `make-pdfs.mjs --inclusief` | `adapt.test.ts`, `workbookAdapt.test.tsx` |
| 9–11 Welkomstpagina, demo, demoveiligheid | Automatisch getest (opslag en netwerk identiek voor/na) | `screens/welcome/*`, `demo/*`, `app/welcome.ts` | `welcome.test.ts`, `welcome-demo.spec.ts` |
| 12–13 Kwaliteit, versienummer, automatische updates | Automatisch getest | `components/VersionLine.tsx`, `pwa/releaseNotes.ts`, `pwa/update.ts` | `pwa.test.tsx` |
