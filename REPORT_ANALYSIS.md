# Rapportscanner en rapportanalyse (fase 7)
Voor de ouder (ouderdashboard › Rapporten): schoolrapport fotograferen, PDF of zelf invullen, nakijken, analyse en oefenvoorstel met oefeningen uit de app.

## Bestanden
- `src/homework/report.ts`: pure logica (parsen, schalen, normaliseren, analyse, evolutie, oefenvoorstel, `stripSensitive`) + `report.test.ts`
- `src/homework/reportRepo.ts`: opslag (store `meta`)
- `src/screens/hw/ReportScanner.tsx`: ouderscherm (+ `ReportScanner.test.tsx`)
- `src/db/repo.ts`: `deleteChild` wist ook de rapporten van dat kind

## Werking
1. Bron: camera, foto's (meerdere pagina's), PDF (max. 10 p.) of zelf invullen.
2. Lokale tekstherkenning (Tesseract, `src/ocr`); digitale PDF via ingebedde tekst; lage zekerheid wordt gemeld.
3. Nakijken is verplicht: foto naast de regels (vak, onderdeel, schaal, score, opmerking) en per regel een vinkje "Klopt met het rapport". Onzeker = stippellijn; onlogisch (21/20) = rood en niet te bevestigen. Zonder bevestiging wordt niets bewaard.
4. Analyse: staafjes met tekst, wat goed gaat, waar oefenen helpt, evolutie tegenover het vorige rapport, letterlijke opmerking van de leerkracht.
5. Oefenvoorstel: max. 4 onderwerpen uit `PREP_TOPICS`; de ouder keurt goed, past aan of weigert.

## Herkende vormen
18/20, 18 op 20, 7,5/10, 85%, ZG/G/V/O (ook voluit), A–D, ++/+/+/-/-/--. Niet overgenomen: klasgemiddelden, totalen, datums. OCR-verwarringen (l→1, O→0) worden omgezet maar als onzeker gemarkeerd.

## Analyse
- Niveaus: sterk (≥85%, ZG, A, ++), goed (≥70%, G, B, +), groeit nog (≥55%, V, C, +/-), extra oefenen helpt (<55%, O, D, -, --). Letterschalen krijgen geen verzonnen procent.
- Geen totaal of gemiddelde. Evolutie enkel bij hetzelfde vak en onderdeel met vergelijkbare schaal.
- Positieve taal, geen diagnoses, geen vergelijking met andere kinderen (getest).

## Opslag en privacy
Store `meta`, sleutel `schoolrapport:<kindId>:<rapportId>`; DB_VERSION blijft 3. Niet in `tests`/`homework`, want die worden gesynchroniseerd. Foto's worden niet bewaard. Alles lokaal: geen cloud-AI, geen sync. Godsdienst/zedenleer komt nooit in het oefenvoorstel; `stripSensitive()` is verplicht als gegevens ooit het toestel verlaten.

## Beperkingen
- Kolomtabellen en meerdere scores per regel: enkel de eerste score.
- Kleuren, smileys, stempels en handschrift van de leerkracht worden niet herkend; de ouder vult ze in.
- Rapporten zitten nog niet in de back-upbestand.
- Een goedgekeurd voorstel maakt nog geen oefenmissie voor het kind.
- Niet getest met een echt rapport (enkel fictieve testdata).
