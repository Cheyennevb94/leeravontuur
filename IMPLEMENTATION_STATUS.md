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
| D1 §7 Stem robotachtig | Gepland (fase 6) | `speech/` | – |
| D1 §7 Uitleg huiswerkfoto onvoldoende | Gepland (fase 6) | `coach/`, `screens/hw/CoachScreen.tsx` | – |
| D1 §8 Mobile-first hele app | In ontwikkeling | kaart, toets en lezen klaar; rest van de schermen nog te controleren op 320 px | `v70.spec.ts` |
| D1 §9 Kinderdashboard met categorieën | Gedeeltelijk (4.1-tegels; wereld van de maand toegevoegd) | `screens/ChildHome.tsx` | `v41.spec.ts` |
| D1 §10 3D-avonturenkaart | Gepland (fase 5); 2D-kaart per maand is de terugval | – | – |
| D1 §11 Twaalf maandwerelden | Geïmplementeerd (kaart en kleuren); eigen landschappen/missies in 3D: gepland | `domain/worlds.ts` | `schoolCalendar.test.ts` |
| D1 §12 Vlaamse schoolkalender, vakanties, studiedagen | Automatisch getest (2026–27, 2027–28 gecontroleerd) | `domain/schoolCalendar.ts`, `screens/SchoolCalendarSettings.tsx`, `SCHOOL_CALENDAR.md` | `schoolCalendar.test.ts` |
| D1 §13 Schooljaarovergang | Gepland (fase 4b) | – | – |
| D1 §14–15 Leerjaar 1 t.e.m. 6 | Gepland (fase 8); nu 2de en 3de leerjaar (2 × 1.248 vragen) | `content/` | `content.test.ts` |
| D1 §16 Adaptieve motor | Gedeeltelijk (Leitner, moeilijke doelen) | `domain/adaptive.ts` | unit |
| D1 §17–18 Rapportscanner en -analyse | Gepland (fase 7) | – | – |
| D1 §19–20 Huiswerkscanner, bijlesleerkracht | Gedeeltelijk (4.0/4.1), verbetering fase 6 | `screens/hw/ScanFlow.tsx`, `CoachScreen.tsx` | `huiswerk.spec.ts` |
| D1 §21 Natuurlijke stem, stemstudio | Gepland (fase 6), betaalde stem enkel met toestemming | – | – |
| D1 §22 Dictee en handschrift | Geïmplementeerd (4.1); fysiek niet getest | `screens/hw/Dictation.tsx` | e2e 4.1 |
| D1 §24 Toetsvoorbereiding (start, vak, onderwerp, datum, voortgang, planning, proeftoets) | Automatisch getest; toets via foto/PDF: gepland | `homework/testPrep.ts`, `TestPrep` | `testPrep.test.ts`, `v70.spec.ts` |
| D1 §25 Frans | Gepland (fase 9) | – | – |
| D1 §26–27 Arabisch, Baghdadi, Koran | Bestaand (4.1), uitbreiding fase 9; menselijke inhoudscontrole vereist | `content/arabic*` | unit |
| D1 §28 Godsdiensten en levensbeschouwing | Gepland (fase 9); menselijke inhoudscontrole vereist | – | – |
| D2 §1 Ouderaccount met wachtwoord, verificatie, herstel | Geïmplementeerd (registreren, bevestigingsmail, aanmelden, wachtwoord vergeten/instellen; aanmeldlink blijft als alternatief). Live nog niet getest | `ai/cloud.ts`, `screens/family/FamilyCenter.tsx` | `password.test.ts` |
| D2 §2 Volledige sync van voortgang | Automatisch getest (nagebootste cloud + lokale Postgres); live: wacht op SQL in Supabase | `sync/records.ts`, `sync/sync.ts`, migratie 7.0 | `records.test.ts`, `rls-test-70.sql` |
| D2 §3 Apparaatkoppeling | 8-cijferige code met rate limiting (live 7/12); apparatenlijst met laatste synchronisatie, hernoemen, ontkoppelen: geïmplementeerd; QR: gepland | `FamilyCenter.tsx`, migratie 7.0 | `rls-test-70.sql` |
| D2 §4 Migratie lokale gegevens | Geïmplementeerd: back-up vooraf, nooit overschrijven, geen dubbels | `DATA_MIGRATION.md`, `repo.keepSafetyBackup` | `records.test.ts` |
| D2 §5–6 Installatie en installatiecentrum | Gedeeltelijk (PWA + installatiekaart 4.1) | `pwa/`, `TestCenter.tsx` | – |
| D2 §7 Offline leren | Gedeeltelijk (PWA-precache, lokale lessen) | `vite.config.ts` | – |
| D2 §8 Ouderdashboard | Gedeeltelijk; schoolkalender en leerweek-keuze toegevoegd | `screens/ParentDashboard.tsx` | – |
| D2 §9–10 Spelletjes, mascottes, beloningen | Bestaand (15 spelletjes, 20 levels, 59 badges); uitbreiding fase 10 | `games/`, `domain/gamification.ts` | `games.spec.ts` |
| D2 §11 Werkboeken 1–6 | Gepland (fase 10); nu 8 werkboeken 2de/3de | `print/` | – |
| D2 §12–13 AI-architectuur en kosten | Bestaand (4.1, budget server-side); budget €5 opnieuw te bevestigen door eigenaar | `supabase/functions/coach` | unit |
| D2 §14 Beveiliging en privacy | Bestaand; volledige audit fase 11 | `SECURITY.md`, `PRIVACY.md` | – |
| D2 §15 Back-up en herstel | Bestaand (lokale back-up); centrum fase 10 | – | – |
| D2 §16–17 Tests | Chromium: ja. Firefox/WebKit: niet geïnstalleerd (toestemming nodig) | `tests/e2e/` | – |
| D2 §18 Fysiek testcentrum | Bestaand (4.1); 3D/sync/updates toe te voegen | `TestCenter.tsx` | – |
| D2 §20 Preview en productie | Preview via branch `claude/project-thread-lewwe1`; productie enkel na toestemming | – | – |
