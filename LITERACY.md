# Lees- en spellingatelier (Inclusief 8/12, punten 2 en 3)

Status: **concept**. Alle inhoud staat op `needsReview: true` en moet nagekeken worden door een leerkracht of logopedist voordat ze als "gecontroleerd" mag gelden. De app stelt geen diagnose en vervangt geen school, CLB of logopedist. Lettertypes, kleuren en hulpmiddelen worden niet voorgesteld als bewezen behandeling.

## Waar staat wat
- `src/literacy/types.ts` – types (opdrachten `choice`, `build`, `type`, `read`; uitlegkaartje).
- `src/literacy/modules.ts` – 19 modules, per module 5 niveaus met een kort uitlegkaartje (regel + voorbeeld + prent). `DT_FROM_GRADE = 4`.
- `src/literacy/tasks.ts` – deterministische opdrachten per module/niveau/leerjaar; antwoorden berekend.
- `src/literacy/rules.ts` – meervoud, verkleinwoord, stam en tegenwoordige tijd (met uitzonderingslijsten).
- `src/literacy/syllables.ts` – lettergrepen en klankgroepen (heuristiek; hulp, nooit beoordeling).
- `src/literacy/wordbank.ts`, `texts.ts` – handmatige woordenlijsten en leesteksten (zelf geschreven).
- `src/literacy/progress.ts` – voortgang, gespreide herhaling, sessies, beloning (puur). `atelierRepo.ts` – opslag in store `meta`, sleutel `atelier:<kind>:voortgang` (geen nieuwe DB-versie). Wordt mee gewist bij "kind verwijderen".
- `src/literacy/coach.ts` + `src/components/LumiCoach.tsx` – Lumi als geduldige coach.
- `src/screens/atelier/AtelierHome.tsx` (overzicht, niveaukeuze, uitleg, verder waar je was) en `AtelierPractice.tsx` (één opdracht tegelijk). Route `atelier`, tegel op het kindscherm.

## Modules en aantal opdrachten (leerjaar 3; niveau 1/2/3/4/5)
| Module | Opdrachten |
|---|---|
| Letters herkennen | 8/15/17/10/13 |
| Klank en letter | 17/17/18/14/12 |
| Hakken en plakken | 18/18/14/14/7 |
| Lettergrepen | 18/26/14/12/26 |
| Woorden bouwen | 18/14/17/21/7 |
| Korte en lange klinkers | 32/32/14/13/14 |
| Dubbele medeklinkers | 18/6/18/7/18 |
| ei of ij | 6/6/6/9/9 |
| au of ou | 6/6/4/8/8 |
| eu, ui, oe | 6/6/6/9/9 |
| b of d | 6/6/6/9/9 |
| Spellingregels (meervoud -en, meervoud -s, verkleinwoord, -ig/-lijk, niveau 5) | 24/13/20/12/12 (vanaf het 4de leerjaar is niveau 5 d/t: 30) |
| Moeilijke woorden (ng/nk, sch, cht, eeuw/ieuw/uw, aai/ooi/oei) | 8/8/8/8/8 |
| Technisch lezen (woordrijen, zonder score) | 3/3/3/3/3 |
| Begrijpend lezen (10 teksten, vraag boven de antwoorden) | 4/5/5/5/5 |
| Woordenschat | 10/10/10/10/10 |
| Herhaald lezen (3 rondes, zonder klok of score) | 2/2/2/2/2 |
| Dictee (luisteren en typen) | 18/14/17/9/12 |
| Zinnen bouwen (woordkaartjes) | 4/4/4/4/4 |

Totaal ± 1.000 opdrachten (leerjaar 3), ± 1.020 vanaf het 4de leerjaar.

## Pedagogische keuzes
- **Expliciet en systematisch**: elk niveau start met een uitlegkaartje (regel + voorbeeld), daarna korte sessies van 6 opdrachten (lezen: 3). Leerlijn van letters → klanken → hakken/plakken → lettergrepen → spelling → lezen → zinnen.
- **Eigen tempo, geen tijdsdruk**: geen klok, Lumi wacht; "Volgende" drukt het kind zelf.
- **Gespreide herhaling**: een opdracht die niet in één keer lukt, komt in vak 1 (nog dezelfde dag) en keert terug na 1, 3, 7 en 14 dagen (Leitner-idee, zoals elders in de app). Na samen doen komt de opdracht later in dezelfde sessie nog eens terug.
- **Niveaus**: niveau n+1 gaat open als minstens 60 % van de sessie zelfstandig lukte (leesmodules: na elke sessie). Het kind kiest zelf een open niveau.
- **Lumi**: 1ste poging niet juist → tip + één keuze minder; 2de → andere uitlegmethode (klanken, lettergrepen of prent); 3de → samen doen. Knoppen "Ik ben moe" en "Ik vind het moeilijk" → pauzevoorstel; pauze bewaart de sessie ("Verder waar je was"). Geen negatieve woorden, strafpunten, vergelijkingen of zinnen die afhankelijk maken (getest met `NEVER_SAY`).
- **Beloning voor inzet**: 10 XP per afgewerkte sessie (max 6 sessies per dag met XP) en 2 munten per module per dag, via de ledger met deterministische ids (`atelier:<kind>:<module>:<niveau>:<sessie>`, `ateliercoins:<kind>:<module>:<dag>`). Nooit aftrek.
- **d/t-werkwoordspelling pas vanaf het 4de leerjaar**: eigen keuze, in lijn met de gebruikelijke opbouw in Vlaamse taalmethodes; geen officiële minimumdoelcode geclaimd. Voor jongere kinderen is niveau 5 van "Spellingregels" het verkleinwoord schrijven.
- **Afleiders**: zeker fout; is een afleider toch een bestaand woord (bv. *rink*, *bommen*), dan staat er altijd een prent bij die het juiste woord aanwijst. Prenten die het antwoord verklappen worden weggelaten (begrijpend lezen, plakken) – getest.

## Validatie (automatisch)
`npx vitest run src/literacy`: meervoud en verkleinwoord van elk lijstwoord tegen een handmatig nagekeken tabel, werkwoordvormen, kort/lang per woord, elke voorbeeldzin bevat het woord, unieke prenten per lijst, letterlijke antwoorden staan in de tekst (afleiders niet), zinsbouw eenduidig (één hoofdletterkaartje, leesteken achteraan), alle ids uniek en terug te vinden, meerkeuze/kaartjes/typen geldig, d/t nooit vóór het 4de leerjaar, herhaling en beloning idempotent.

## Bronnen
- Team Taaladvies (Vlaamse overheid), spellingregels meervouden: https://www.vlaanderen.be/team-taaladvies/spellingregels/zelfstandige-naamwoorden/zelfstandige-naamwoorden-2-spelling-van-meervouden
- Team Taaladvies, verkleinwoorden: https://www.vlaanderen.be/team-taaladvies/taaladviezen/spelling/verkleinwoorden
- National Reading Panel (2000), *Teaching Children to Read* – systematische instructie in klankbewustzijn, klank-tekenkoppeling en vloeiend lezen (o.a. herhaald hardop lezen met begeleiding): https://www.nichd.nih.gov/publications/pubs/nrp/findings
- Cepeda, Pashler, Vul, Wixted & Rohrer (2006), *Distributed practice in verbal recall tasks: A review and quantitative synthesis*, Psychological Bulletin – gespreide herhaling: https://pubmed.ncbi.nlm.nih.gov/16719566/
- Universiteit Antwerpen (ASOE), fiche "Hoe maak je van vlotte lezers vloeiende lezers" – herhaald lezen in de Vlaamse context: https://medialibrary.uantwerpen.be/formulieren/asoe/Fiche%2012%20Hoe%20maak%20je%20van%20vlotte%20lezers%20vloeiende%20lezers.pdf

De bronnen onderbouwen de aanpak (expliciete instructie, herhaald lezen, gespreide herhaling) en de spellingregels; ze zeggen niets over de effectiviteit van deze app.

## Beperkingen / open punten
- Inhoud nog niet nagekeken door een leerkracht of logopedist (alles `needsReview`).
- Lettergrepen zijn een heuristiek (`syllables.ts`); de atelierlijsten gebruiken een nagekeken splitsing.
- Uitspraak via de computerstem van het toestel; zonder Nederlandse stem werken luisteropdrachten (letters niveau 1–2, dictee) minder goed.
- Atelier-voortgang zit (nog) niet in de JSON-back-up; XP en munten wel (ledger).
- Geen spraakherkenning bij technisch/herhaald lezen: het kind meldt zelf dat het gelezen heeft (bewust: geen automatische beoordeling).
