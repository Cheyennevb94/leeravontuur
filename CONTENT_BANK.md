# Oefenbank (3de leerjaar eerst)

`src/content/bank/` is een bank met oefeningen die door generatoren met een seed gemaakt worden. Ze komt **naast** het jaarprogramma: `program.ts` is niet gewijzigd. Alle vragen gebruiken het bestaande `Question`-type (choice, listen, input, order, clock, numberline), zodat de LessonPlayer ze zonder aanpassing toont.

## API (`src/content/bank/index.ts`)
- `TOPICS`: alle onderwerpen, met vak, leerjaren, schoolperiodes, intro, uitleg per niveau en `needsReview`.
- `bankItem(topicId, level, seed)` geeft één deterministische oefening met een stabiele `key` (`topic:sjabloon:hash`).
- `pickFresh(topicId, recentKeys, { level, seed })` geeft een oefening die niet bij de laatste 200 sleutels van dat topic zat.
- `bankLesson(grade, topicId, level, seed, recentKeys?)` geeft een les van 6 vragen. De eerste 2 zijn een niveau makkelijker.
- `topicsForGradeAndPeriod(grade, datum)` geeft de topics voor dat leerjaar en die schoolperiode (Europe/Brussels).
- Niveaus 1–5. Per leerjaar aangeraden: 2de lj 1–2, 3de lj 1–5, 4de lj 3–5.

## Hoe een topic werkt
- **Rekenen:** elk sjabloon rekent het antwoord uit. Bij de oefening hoort een `Check` (een uitdrukking en een vorm). `bank.test.ts` rekent die opnieuw uit met een eigen parser en eigen opmaak, dus niet met de generator.
- **Nederlands, WO, Frans:** sjabloon = vraagvorm × thema uit een databank (`taal/frame.ts`, `facts.ts`). De controle staat in `refs.testutil.ts`:
  - met **eigen regels** worden nagerekend: verkleinwoorden (de regel wordt ook naast de databank gelegd), open en gesloten klankgroepen, lange of korte klank, eindletter d/t via het verlengde woord, tellingen, rijm en beginklank, alfabet, samenstellingen, zinsoort volgens het leesteken, en de juiste of foute versie van een zin;
  - via een **woordenlijst**: een juiste spelling staat in de lijst, een foute spelling (afleider) niet;
  - bij **begrijpend lezen**: het antwoord staat letterlijk in de tekst en geen enkele afleider staat erin; volgordestukjes staan in de volgorde van de tekst;
  - **feiten** (WO, Frans, woordsoorten, verbindingswoorden) worden vergeleken met de databank (`FACT_DB`, `TAAL_DB`). Elke afleider moet uit de lijst van zeker foute antwoorden komen.

## Topics en sjablonen
Sjablonen = totaal; "L1/L5" = beschikbaar op niveau 1 en niveau 5. Periodes: 1 = sept–dec, 2 = jan–mrt, 3 = apr–jun.

| id | titel | vak | leerjaren | periodes | sjablonen | L1/L5 | needsReview |
|---|---|---|---|---|---|---|---|
| `rek-plusmin` | Optellen en aftrekken tot 1000 | rekenen | 2–4 | 1–3 | 37 | 37/37 | nee |
| `rek-cijferen` | Cijferend optellen en aftrekken | rekenen | 3–4 | 2–3 | 31 | 31/31 | nee |
| `rek-tafels` | Maaltafels 1 tot 10 | rekenen | 2–4 | 1–3 | 35 | 35/35 | nee |
| `rek-deeltafels` | Deeltafels | rekenen | 2–4 | 1–3 | 31 | 31/31 | nee |
| `rek-maaldeel` | Vermenigvuldigen en delen | rekenen | 3–4 | 2–3 | 37 | 31/37 | nee |
| `rek-getallenkennis` | Getallen tot 1000 | rekenen | 2–4 | 1–3 | 33 | 33/33 | nee |
| `rek-getallenlijn` | De getallenlijn | rekenen | 2–4 | 1–3 | 30 | 30/30 | nee |
| `rek-breuken` | Breuken | rekenen | 2–4 | 2–3 | 31 | 31/31 | nee |
| `rek-klok` | Kloklezen | rekenen | 2–4 | 1–3 | 31 | 31/31 | nee |
| `rek-kalender` | Kalender en tijdsduur | rekenen | 2–4 | 1–3 | 30 | 30/30 | nee |
| `rek-geld` | Rekenen met geld | rekenen | 2–4 | 1–3 | 31 | 31/31 | nee |
| `rek-lengte` | Lengtematen | rekenen | 2–4 | 1–3 | 32 | 32/32 | nee |
| `rek-gewicht` | Gewichtsmaten | rekenen | 2–4 | 2–3 | 32 | 32/32 | nee |
| `rek-inhoud` | Inhoudsmaten | rekenen | 2–4 | 2–3 | 31 | 31/31 | nee |
| `rek-meetkunde` | Figuren, hoeken en lijnen | rekenen | 2–4 | 1–3 | 30 | 30/30 | ja |
| `rek-symmetrie` | Symmetrie | rekenen | 2–4 | 2–3 | 30 | 30/30 | ja |
| `rek-omtrek` | Omtrek | rekenen | 3–4 | 2–3 | 30 | 30/30 | nee |
| `rek-grafieken` | Tabellen en grafieken | rekenen | 2–4 | 2–3 | 36 | 36/36 | nee |
| `rek-vraagstukken` | Vraagstukken | rekenen | 3–4 | 1–3 | 34 | 34/34 | nee |
| `nl-eiij` | ei of ij | nederlands | 2–4 | 1–3 | 32 | 32/32 | ja |
| `nl-auou` | au of ou | nederlands | 2–4 | 1–3 | 32 | 32/32 | ja |
| `nl-gch` | g of ch achteraan | nederlands | 3–4 | 1–2 | 36 | 36/36 | ja |
| `nl-dt` | d of t achteraan | nederlands | 2–4 | 1–2 | 36 | 36/36 | ja |
| `nl-verkleinwoord` | Verkleinwoorden | nederlands | 2–4 | 1–3 | 32 | 32/32 | ja |
| `nl-meervoud` | Meervoud | nederlands | 2–4 | 1–3 | 32 | 32/32 | ja |
| `nl-klankgroepen` | Open en gesloten klankgroepen | nederlands | 3–4 | 1–3 | 32 | 32/32 | ja |
| `nl-hoofdletters` | Hoofdletters en leestekens | nederlands | 2–4 | 1–3 | 32 | 32/32 | ja |
| `nl-dictee` | Dictee-woorden | nederlands | 2–4 | 1–3 | 42 | 42/42 | ja |
| `nl-begrijpend-lezen` | Begrijpend lezen | nederlands | 2–4 | 1–3 | 33 | 33/33 | ja |
| `nl-technisch-lezen` | Technisch lezen | nederlands | 2–3 | 1–3 | 32 | 32/32 | ja |
| `nl-woordsoorten` | Woordsoorten | nederlands | 3–4 | 1–3 | 40 | 40/40 | ja |
| `nl-zinnen` | Zinnen | nederlands | 2–4 | 1–3 | 35 | 35/35 | ja |
| `nl-woordenschat` | Woordenschat | nederlands | 2–4 | 1–3 | 31 | 31/31 | ja |
| `wo-verkeer` | Verkeer | wo | 2–4 | 1–3 | 30 | 30/30 | ja |
| `wo-natuur` | Natuur | wo | 2–4 | 1–3 | 30 | 30/30 | ja |
| `wo-lichaam` | Mijn lichaam | wo | 2–4 | 1–3 | 30 | 30/30 | ja |
| `wo-tijdruimte` | Tijd en ruimte | wo | 2–4 | 1–3 | 30 | 30/30 | ja |
| `fr-kennismaking` | Frans: eerste woordjes | frans | 3–4 | 1–3 | 30 | 30/30 | ja |
**38 topics**, elk met minstens 30 sjablonen op elk niveau.

## Tests (`src/content/bank/bank.test.ts`)
Per topic en per niveau worden 200 oefeningen gemaakt. Telkens wordt gecontroleerd:
- het antwoord, onafhankelijk nagerekend of opgezocht;
- de keuzes zijn uniek, bevatten het antwoord en er is geen tweede juiste keuze;
- `isCorrect` aanvaardt het antwoord;
- er zijn minstens 30 verschillende sjablonen gebruikt;
- er staat niets leeg in de tekst en geen NaN of undefined;
- de getallen passen bij het leerjaar (`maxNumber`).

Verder: de oefeningen zijn deterministisch met stabiele sleutels, `pickFresh` herhaalt niets binnen 200 oefeningen per topic, `bankLesson` geeft 6 geldige vragen, en de schoolperiodes kloppen.

## Wat een leerkracht nog moet nakijken (`needsReview: true`)
- **Alle Nederlandse databanken:** woordkeuze en niveau voor het 3de leerjaar, de foute spellingen (geen bestaande woorden), de woordsoorten en de zinnen. Kijk vooral naar `nl-hoofdletters` (zinnen met namen), `nl-woordsoorten` (een woord kan soms tot meer soorten behoren, bv. "rood") en `nl-zinnen` (verbindingswoorden: alleen zeker foute keuzes staan als afleider).
- **Begrijpend lezen:** 33 eigen korte teksten met invulplekken (namen, dieren, kleuren, steden). Kijk na of alle combinaties natuurlijk klinken.
- **WO – verkeer:** volgens de Belgische regels in december 2026. **Op 1 juni 2027 verandert de wegcode** (onder meer fietsen op het voetpad tot en met 11 jaar). De vraag daarover is zo gesteld dat ze onder beide regels juist is (een kind van 8 jaar), maar kijk de verkeersvragen na die datum opnieuw na.
- **WO – lichaam, natuur, tijd en ruimte:** algemene feiten in eigen woorden (bv. 20 melktanden, 5 zintuigen, 100 graden kookpunt). Het lichaam wordt beschreven zonder medische uitspraken.
- **Frans:** Belgisch Frans, alleen kennismaking. Frans is in deze leeftijdsgroep een **vrijblijvende kennismaking**: in Vlaanderen start het formele Frans pas in het 5de leerjaar. Het onderwerp is dus geen verplichte leerstof voor het 2de of 3de leerjaar en telt niet mee als achterstand. Synoniemen (bonjour/salut) staan nooit samen als keuze.
- **Rekenen – meetkunde en symmetrie** (al gemarkeerd in deel 1).
- **Geen Arabisch of Koran** in de bank.

## Open punten
- De bank wordt nog nergens in de interface gebruikt. Dat moet nog: een scherm of de resolver laat `bankLesson` kiezen op basis van `topicsForGradeAndPeriod`, en de laatste sleutels worden per kind bewaard.
- Frans heeft in het bestaande `Subject`-type geen eigen vak. Het telt nu als `nederlands` (`questionSubject`).
- Er zijn geen codes van minimumdoelen gekoppeld (niet nagekeken per doel, zie CURRICULUM_SOURCES.md).
