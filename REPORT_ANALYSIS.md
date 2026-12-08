# Rapportscanner en rapportanalyse (fase 7)
Voor de ouder (ouderdashboard › Rapporten): schoolrapport fotograferen, PDF of zelf invullen, nakijken, analyse en oefenvoorstel met oefeningen uit de app.

## Bestanden
- `src/homework/report.ts`: pure logica (parsen, schalen, normaliseren, analyse, evolutie, oefenvoorstel, `stripSensitive`) + `report.test.ts`
- `src/homework/reportRepo.ts`: opslag (store `meta`)
- `src/screens/hw/ReportScanner.tsx`: ouderscherm (+ `ReportScanner.test.tsx`)
- `src/homework/learningPlan.ts`: persoonlijk leerplan, oefenblad en voortgang over rapporten (pure functies) + `learningPlan.test.ts`
- `src/screens/hw/ReportPlan.tsx`: leerplan met startknoppen, voortgangsgrafiek, afdrukbaar overzicht en oefenblad
- `src/content/program.ts › gradeHasTopic`: zit een onderwerp in het jaarprogramma van dit leerjaar?
- `src/db/repo.ts`: `deleteChild` wist ook de rapporten van dat kind

## Werking
1. Bron: camera, foto's (meerdere pagina's), PDF (max. 10 p.) of zelf invullen.
2. Lokale tekstherkenning (Tesseract, `src/ocr`); digitale PDF via ingebedde tekst; lage zekerheid wordt gemeld.
3. Nakijken is verplicht: foto naast de regels (vak, onderdeel, schaal, score, opmerking) en per regel een vinkje "Klopt met het rapport". Onzeker = stippellijn; onlogisch (21/20) = rood en niet te bevestigen. Zonder bevestiging wordt niets bewaard.
4. Analyse: staafjes met tekst, wat goed gaat, waar oefenen helpt, evolutie tegenover het vorige rapport, letterlijke opmerking van de leerkracht.
5. Oefenvoorstel: max. 4 onderwerpen uit `PREP_TOPICS`; de ouder keurt goed, past aan of weigert.

## Herkende vormen
18/20, 18 op 20, 7,5/10, 85%, ZG/G/V/O (ook voluit), A–D, ++/+/+/-/-/--, competenties ("Ik kan … beheerst", in ontwikkeling, gedeeltelijk beheerst, werkpunt, nog niet beheerst). Niet overgenomen: klasgemiddelden, totalen, datums. OCR-verwarringen (l→1, O→0) worden omgezet maar als onzeker gemarkeerd. Elke onzekere regel krijgt een reden voor de ouder (slecht leesbaar, vak niet herkend, meerdere scores op één regel, score groter dan maximum). "Alles klopt" bevestigt enkel de zekere regels; onzekere regels moet de ouder één voor één nakijken.

## Analyse
- Niveaus: sterk (≥85%, ZG, A, ++), goed (≥70%, G, B, +), groeit nog (≥55%, V, C, +/-), extra oefenen helpt (<55%, O, D, -, --). Letterschalen krijgen geen verzonnen procent.
- Geen totaal of gemiddelde. Evolutie enkel bij hetzelfde vak en onderdeel met vergelijkbare schaal.
- Positieve taal, geen diagnoses, geen vergelijking met andere kinderen (getest).

## Persoonlijk leerplan (audit 8/12, punt 7)
- `buildLearningPlan(rapport, alleRapporten, leerjaar, gekozen)`: enkel bevestigde, volledige regels; niet-nagekeken regels tellen niet mee (en dat staat erbij).
- Enkel onderwerpen uit `PREP_TOPICS` die in het jaarprogramma van het eigen leerjaar zitten (`gradeHasTopic`); anders een eerlijke notitie ("vraag de leerkracht").
- Prioriteit: eerst wat "extra oefenen helpt" is of terugkomt van het vorige rapport, of wat de leerkracht vermeldt; daarna "groeit nog"; algemene vakscores alleen als korte verkenning.
- 5 min (1ste–2de leerjaar) of 10 min per keer, hoogstens één onderwerp per schooldag, weekend vrij.
- Elke regel heeft een knop "Start een oefening": een les uit de bestaande generatoren (`buildPrepLesson`).
- Voortgang: per onderdeel een kleine lijn over de rapporten heen, enkel binnen dezelfde schaal, met de score als tekst en een tabelweergave.
- Afdrukken: persoonlijk overzicht (geen totaal of gemiddelde) en een oefenblad met oefeningen uit de app en apart de oplossingen. Opmerking van de leerkracht enkel als de ouder dat aanvinkt; godsdienst/zedenleer nooit.

## Opslag en privacy
Store `meta`, sleutel `schoolrapport:<kindId>:<rapportId>`; DB_VERSION blijft 3. Niet in `tests`/`homework`, want die worden gesynchroniseerd. Foto's worden niet bewaard. Alles lokaal: geen cloud-AI, geen sync. Godsdienst/zedenleer komt nooit in het oefenvoorstel; `stripSensitive()` is verplicht als gegevens ooit het toestel verlaten.

## Beperkingen
- Kolomtabellen en meerdere scores per regel: enkel de eerste score.
- Kleuren, smileys, stempels en handschrift van de leerkracht worden niet herkend; de ouder vult ze in.
- Rapporten zitten nog niet in de back-upbestand.
- Een goedgekeurd voorstel maakt nog geen automatische missie op het kinderscherm; de ouder start een oefening vanuit het leerplan.
- Niet getest met een echt rapport (enkel fictieve testdata).
