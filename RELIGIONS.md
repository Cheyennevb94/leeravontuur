# Levensbeschouwing en godsdiensten

Status: **concept**. Alle kaartjes wachten op controle door een leerkracht van het vak. Kinderen zien niets tot een kaartje goedgekeurd is.

## Wat er is

| Bestand | Inhoud |
|---|---|
| `src/content/religions/courses.ts` | `SchoolCourse`, `SchoolCourseId`, `CourseChoice` (vak, `vrijstelling` of `onbekend`), de 7 levensbeschouwelijke vakken met neutrale omschrijving en officiële bron-URL's |
| `src/content/religions/cards.ts` | 43 kennis-kaartjes met één meerkeuzevraag per kaartje |
| `src/content/religions/review.ts` | zichtbaarheid (`cardsForChild`, `approvedCards`), nakijken (`reviewDraft`, `reviewState`), quiz (`quizItem`) |
| `src/screens/religions/ReligionHome.tsx` | kindscherm: tabbladen *mijn vak*, *samen leven* en *kennismaken*, plus een quiz |
| `src/screens/religions/ReligionReview.tsx` | ouder/leerkracht: kaartjes klaarzetten en goed- of afkeuren |
| `src/screens/french/MiniQuiz.tsx` | gedeelde, eenvoudige quiz (ook voor Frans) |

Kaartjes per groep:
- 6 gedeeld door de vier christelijke vakken
- vakspecifiek: katholiek 3, protestants 3, orthodox 3, anglicaans 2, islam 6, Israëlitisch 7, zedenleer 4
- 6 *samen leven* voor elk kind, levensbeschouwelijk neutraal
- 3 *kennismaken* (hindoeïsme, boeddhisme, sikhisme), want het masterplan vraagt ook levensbeschouwingen die geen schoolvak zijn

De onderwerpen zijn feesten en ongeveer wanneer ze vallen, gebouwen, symbolen, heilige boeken (enkel de naam), personen en waarden zoals delen en zorg.

## Harde regels

- Geen heilige teksten, citaten, gebeden of recitaties, en ook geen religieuze voorschriften. Een test controleert op aanhalingstekens en verwijzingen naar verzen.
- Neutraal en feitelijk. Geen enkele levensbeschouwing staat boven een andere. Waar gebruiken verschillen, staat dat er (bv. de kerstdatum bij orthodoxe kerken, of het kaartje *Veel manieren*).
- Elk kaartje heeft `needsReview: true` en een `source`.
- Islam-inhoud zit achter een ouderschakelaar. Nu is dat `child.arabicEnabled`; voorstel voor later: een aparte schakelaar (zie integratie). Een test controleert dat islamgerelateerde woorden enkel in kaartjes staan die achter de schakelaar zitten.
- De gekozen levensbeschouwing is een gevoelig gegeven (AVG art. 9; MASTER_SPEC deel 2 §1). Bewaar ze enkel lokaal. Zet ze niet in de sync, niet in rapporten of export voor derden, en niet in AI-verzoeken.

## Hoe een leerkracht nakijkt (via contentRepo)

1. Een ouder opent *Levensbeschouwing nakijken* (achter de oudergate) en kiest **Alle kaartjes klaarzetten**. Elk kaartje gaat dan met `saveDraft()` naar de store `content`, met id `lbv-<kaartje-id>`, status `concept` en in `text` de volledige leesbare inhoud: uitleg, vraag, juist antwoord, andere keuzes, hint en uitleg.
2. Een leerkracht van het vak leest elk kaartje. Daarna vult die de naam in, vinkt de bevestiging aan en kiest **Goedkeuren** of **Afkeuren**. Dat gebeurt met `setReviewStatus()`.
3. Het kindscherm haalt `approvedContent()` op. `approvedCards()` toont een kaartje enkel als er een goedgekeurd record bestaat waarvan `text` exact overeenkomt met de huidige inhoud van het kaartje.
4. Verandert een kaartje in een nieuwe appversie, dan klopt de tekst niet meer. Het kaartje verdwijnt dan voor het kind en het nakijkscherm toont *Gewijzigd sinds controle*. Dat volgt dezelfde regel als in contentRepo: een wijziging zet de status terug op concept.

Getest in `src/content/religions/religions.test.ts` (pure logica) en `reviewFlow.test.ts` (echte contentRepo met fake-indexeddb).

## Bronnen (gecontroleerd op 2026-12-08)

- Keuze levensbeschouwelijk vak in het officieel onderwijs (katholieke, orthodoxe, protestantse, anglicaanse, joodse of islamitische godsdienst, of niet-confessionele zedenleer; daarnaast vrijstelling): <https://www.vlaanderen.be/onderwijs-en-vorming/organisatie-van-het-onderwijs/officieel-en-vrij-onderwijs-onderwijsnetten-en-koepels>
- Officiële vaknamen op een keuzeformulier (stedelijk onderwijs Gent): <https://scholen.stad.gent/sites/default/files/document_files/Keuzeformulier%20LBV.pdf>
- Inspectie en erkende instantie per vak: <https://www.vlaanderen.be/onderwijsinspectie/inspectie-levensbeschouwelijke-vakken/adresgegevens-levensbeschouwelijke-inspectie> (per vak een subpagina; de links staan in `courses.ts`)
- Interlevensbeschouwelijke competenties: <https://www.vlaanderen.be/onderwijsinspectie/inspectie-levensbeschouwelijke-vakken/samenwerking-interlevensbeschouwelijke-competenties>

In katholieke scholen volgen alle leerlingen rooms-katholieke godsdienst. Andere vrije scholen kunnen een eigen aanbod hebben.

Let op: er loopt een politiek debat over de hervorming van de levensbeschouwelijke vakken (regeerakkoord 2024). Controleer de lijst bij elke release.

## Controlestatus

| Onderdeel | Status |
|---|---|
| Lijst vakken en bron-URL's | gecontroleerd op officiële sites (2026-12-08) |
| Kaartjes (43) | **concept**, niet nagekeken door een leerkracht van het vak |
| Islam-kaartjes | concept; ook laten nakijken door een bevoegde leerkracht islamitische godsdienst |

## Bekende beperkingen

- De kaartjes volgen niet het leerplan per leerjaar. Ze zijn algemene basiskennis. Toetsvoorbereiding op de echte schoolleerstof hoort bij de toetsplanner (4.0).
- Geen illustraties of 3D-wereld; enkel emoji per onderwerp.
- De quiz telt niet mee voor XP of statistiek. Integratie met `LessonPlayer` vraagt een nieuw `Subject`.
