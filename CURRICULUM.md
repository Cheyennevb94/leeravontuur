# Curriculum – Mijn Leeravontuur 3.1

## Bronnen
- Vlaamse overheid, *Nieuwe minimumdoelen basisonderwijs* – https://www.vlaanderen.be/onderwijsprofessionals/lesgeven-en-begeleiden/opleidingsinhouden/opleidingsinhouden-basisonderwijs/nieuwe-minimumdoelen-basisonderwijs (geraadpleegd december 2026).
- Decreet en bijlage minimumdoelen basisonderwijs (PDF, via bovenstaande pagina).
- Zoekfunctie onderwijsdoelen: https://onderwijsdoelen.be

- Vlaamse overheid, *Nieuwe minimumdoelen in het basisonderwijs* – https://www.vlaanderen.be/onderwijs-en-vorming/leerstof/onderwijsdoelen/nieuwe-minimumdoelen-in-het-basisonderwijs (opnieuw geraadpleegd 5 december 2026 voor 3.1).

### A. Wat officieel is (uit de bronnen, samengevat)
- Nieuwe minimumdoelen voor o.a. Nederlands, wiskunde, wetenschap en techniek, Frans, ICT, geschiedenis, aardrijkskunde, LO, muzische vorming en attitudes.
- 2025-2026: overal nog de oude eindtermen (nieuwe doelen optioneel als schooldoelen).
- **2026-2027 (dit schooljaar): 1ste–3de leerjaar verplicht voor Nederlands, wiskunde en wetenschap en techniek.** Vanaf 2027-2028 alle nieuwe minimumdoelen in het 1ste–3de leerjaar.
- Minimumdoelen gelden op ankerpunten (einde kleuter, **einde 4de leerjaar**, einde lager). Er zijn **geen officiële doelen per leerjaar**; de verdeling per leerjaar gebeurt via het leerplan van de onderwijsverstrekker. Wereldoriëntatie mag als leergebied blijven.

### B. Wat onze eigen keuze is
**Gevolg voor deze app:** de verdeling over het 2de en 3de leerjaar hieronder is een eigen, gangbare leerlijn naar het ankerpunt "einde 4de leerjaar". Ze is **niet** gekoppeld aan specifieke minimumdoelcodes en moet afgestemd worden op het leerplan van de school (bv. Katholiek Onderwijs Vlaanderen, GO!, OVSG). Status: *nog te controleren door een leerkracht*.

Alles onder "Opbouw per leerjaar" en "Leerdoelen" hieronder is deel B: een eigen verdeling, geen officiële tekst. De app noemt nergens een minimumdoelcode, omdat we die koppeling niet per doel hebben kunnen nakijken.

## Opbouw per leerjaar
- 52 weken × 4 lessen × 6 vragen = 208 lessen en 1.248 vragen per leerjaar (416 / 2.496 totaal; automatisch getest).
- Week 1: beginniveau (4 lessen). Week 52: eindniveau. Herhalingsweken: 9, 18, 27, 36, 45.
- Gewone week: les 1 rekenen (5 vragen nieuw onderwerp + 1 herhaling vorig onderwerp), les 2 Nederlands, les 3 WO, les 4 afwisselend rekenen of Nederlands.
- Moeilijkheid: niveau 1 (week 1–17), 2 (18–35), 3 (36–52). Eerste twee vragen van elke les een niveau lager.
- Lessen duren 6–8 minuten. Bewegings- en creatieve opdrachten bij een deel van de lessen.
- Maanddoelen worden per programmamaand afgeleid; het programma start op elke datum; ouders pauzeren vakantie- en rustweken.
- **Eerst uitleg, dan oefenen (3.1):** elke gewone les start met een korte uitleg, een uitgewerkt voorbeeld en een tip voor het onderwerp (`src/content/guides.ts`). Pas daarna komen de vragen, en de eerste twee vragen zijn een niveau makkelijker.
- **Weekplanning (3.1):** standaard lessen op maandag, dinsdag, donderdag en vrijdag; woensdag herhalen en een spel; Arabisch op woensdag en zaterdag. Ouders kiezen de dagen zelf. Het is een voorstel: het kind kiest altijd vrij, gemiste dagen schuiven door (`src/domain/planning.ts`).
- **Leercoach (3.1):** tip, kleine stappen, minder keuzes, voorbeeld, maximaal 3 pogingen, daarna uitleg en een gelijkaardige oefenvraag die niet meetelt. Oefenstanden rustig (4 vragen), normaal (6), extra uitdaging (6 + 2 bonusvragen, niet meegeteld in de statistiek).

## Leerdoelen (ids)
### Rekenen (`g2-rek-*`, `g3-rek-*`)
| Domein | 2de leerjaar | 3de leerjaar |
|---|---|---|
| getallen | tot 100: tellen, vergelijken, T/E, getallenlijn, ordenen | tot 1000: H/T/E, getallenlijn |
| plusmin | tot 20 (brug), tot 100 | tot 1000 |
| tafels | 2, 5, 10 → 3, 4 | alle tafels 2–9 |
| deeltafels | 2, 5, 10, verdelen | alle deeltafels |
| hoofdrekenen | tientallen | H+T, H−H, ×10/×100 |
| cijferen | – (nog niet) | optellen/aftrekken onder elkaar tot 1000 |
| breuken | helft, kwart | 1/2, 1/3, 1/4, 1/5, 1/10, deel van hoeveelheid |
| geld | munten/briefjes samentellen, teruggeven | met centen |
| klok | uur, half, kwart | per 5 minuten, digitaal |
| kalender | dagen, maanden | + dagen per maand |
| meten | m/cm, schatten | mm, km, l/dl |
| wegen | kg/g kiezen, optellen | kg ↔ g |
| meetkunde | vlakke figuren, hoeken | + ruimtefiguren, omtrek |
| vraagstukken | 10 soorten: erbij, eraf, keer, verdelen, tijd, wisselgeld, vergelijken, twee stappen, meten, groepjes | idem, grotere getallen, groepjes met rest |
| logisch | reeksen, patronen | idem |

### Nederlands (`g*-ned-*`)
technisch lezen, begrijpend lezen (28 eigen leesteksten, waaronder een brief, een recept en informatieve teksten), spelling (klankgroepen, ei/ij, au/ou, d/t, sch, open/gesloten lettergreep, eeuw/ieuw), dictee (voorgelezen), woordenschat (synoniemen/tegenstellingen), zinsbouw (woordvolgorde), grammatica (lidwoord, verkleinwoord; 3de lj. ook werkwoordsvorm en werkwoord herkennen), luisteren. Schrijf- en creatieve opdrachten (18) zijn open opdrachten zonder automatische beoordeling; ze verschijnen bij een deel van de lessen en in de werkboeken met schrijfruimte.

### Wereldoriëntatie (`g*-wo-*`)
dieren en planten, natuur en milieu, menselijk lichaam, gezondheid, verkeer, tijd en geschiedenis, ruimte en aardrijkskunde (België/Vlaanderen), techniek, maatschappij, seizoenen en weer. ±115 handgeschreven feiten, als meerkeuze of "klopt dit?".

### Arabisch (`ar-*`) – onafhankelijk niveausysteem (15 niveaus)
Baghdadi-opbouw: letters (3 niveaus) → fatha → kasra → damma → samen → tanwin → lange klinkers → sukun → shadda → verbonden letters → woordjes → korte zinnen (+ omgangsvormen) → voorbereiding Koranlezen (enkel soera-namen, Nederlandse namen, aantal verzen).

**3.1: module met leerkracht-controle.** Letterkaarten tonen elke letter alleen, vooraan, midden en achteraan (vormen via de tatweel, zodat de browser de echte verbonden vorm kiest). Klank: een opname van de leerkracht (pas na goedkeuring) of, alleen voor losse letters, een duidelijk gemarkeerde computerstem. Soerateksten, recitaties en profetenverhalen zitten **niet** in de app: een ouder of leerkracht voegt ze toe met bron en gebruiksrechten, ze starten als "wacht op controle", en kinderen zien ze pas na goedkeuring met naam van de controleur. Elke wijziging zet de status terug. Er zijn 5 korte conceptverhalen (Nuh, Ibrahim, Yunus, Yusuf, Muhammad) die als concept geladen kunnen worden; ze zijn niet gecontroleerd en blijven verborgen tot een leerkracht ze goedkeurt. Een computerstem wordt nooit gebruikt voor Koranrecitatie.

## Controle en eerlijke status
| Onderdeel | Automatisch gecontroleerd | Menselijke controle |
|---|---|---|
| Rekenen | antwoorden berekend én onafhankelijk herberekend in tests | nog te doen (leerkracht) |
| Nederlands | spelling/meervouden/verkleinwoorden handmatig nagekeken; tests op structuur | nog te doen |
| WO | structuur; feiten zijn basiskennis | nog te doen |
| Arabisch | 28 letters, 6 niet-verbindende letters, structuur | **verplicht**: bevoegde Arabisch-/Koranleerkracht |
| Koranteksten | n.v.t. – bewust niet opgenomen | aan te leveren uit gecontroleerde bron (bv. Tanzil met bronvermelding) |
| Profetenverhalen | 5 conceptteksten, verborgen tot goedkeuring | **verplicht**: nalezen, aanpassen en goedkeuren door leerkracht |
| Letteropnames | bestandstype en grootte | opname door leerkracht, goedkeuren in de app |

Uniciteit (3.0-meting): leerjaar 2 had ±680 en leerjaar 3 ±800 verschillende vraagstellingen op 1.248 vragen; de rest zijn bewuste herhalingen (gespreide herhaling) met andere afleiders. Meer handgeschreven inhoud verhoogt dit.

## 4.0: woordenlijsten en spellingregels
- `src/spelling/builtinLists.ts`: 9 eigen oefenlijsten (2de lj.: korte/lange klanken, ei-ij, au-ou, verkleinwoorden; 3de lj.: dubbele medeklinkers, d/t, meervoud, hoofdletters), elk woord met voorbeeldzin. Status: **concept, leerkrachtcontrole nodig**.
- `src/spelling/spelling.ts`: korte regels per categorie in kindertaal. Status: concept.
- Rekencoach (`src/coach/localCoach.ts`): strategieën brug over het tiental, splitsen in T en E, terugtellen, maal via 5×, delen via de tafel.

## 7.0 leerjaar 1-6
Status: **automatisch gevalideerd, nog niet nagekeken door een leerkracht.** Bronnen en datums staan in `CURRICULUM_SOURCES.md`. De verdeling over de leerjaren is een eigen keuze (deel B).

- Elk leerjaar (1 tot 6) heeft 52 weken × 4 lessen × 6 vragen, dus 208 lessen en 1.248 vragen. In totaal zijn dat 7.488 vragen.
- **2de en 3de leerjaar zijn ongewijzigd.** Ze gebruiken dezelfde generatoren (`math.ts`, `dutch.ts`, `woQuestion`). Een hash van het volledige programma (lokale test, niet ingecheckt) bevestigt dit.
- Nieuwe code:
  - rekenen: `src/content/mathGrades.ts`
  - taal: `dutchGrades.ts` en `dutchGradesData.ts`
  - WO: `woGrades.ts`
  - leerjaarhulpjes: `src/domain/grades.ts`
- Doelen: `g1-*`, `g4-*`, `g5-*` en `g6-*` (rek, ned, wo), met hetzelfde patroon als hierboven.

| Leerjaar | Rekenen | Nederlands | WO |
|---|---|---|---|
| 1ste | getallen tot 20, splitsen, + en − tot 20 (ook over 10 in niveau 3), geld tot 20 euro, klok (uur, half), meten, vormen, kalender, wegen, eenvoudige vraagstukken, helften | klanken hakken en plakken, technisch lezen (korte klankzuivere woorden), luisteren, rijmen, meervoud, eenvoudige zinnen, korte leesteksten | eigen feiten 1ste leerjaar (seizoenen, lichaam, verkeer, dieren, natuur, tijd, ruimte, techniek, samenleving) |
| 4de | getallen tot 10 000, tafels en deeltafels, deling met rest, cijferen, breuken (gelijke noemers, deel van een getal), kommagetallen (tienden), oppervlakte van een rechthoek, inhoud (l/dl/cl), delers en deelbaarheid, klok tot op 5 min | spelling (ei/ij, au/ou, lettergrepen), werkwoordspelling tegenwoordige tijd (stam + t), woordenschat, woordsoorten, zinsdelen (pv, ow), leesteksten | feiten 3de en 4de leerjaar |
| 5de | getallen tot 1 000 000 en een miljard, kommagetallen (honderdsten), breuken (gelijknamig maken), procenten (inleiding), cijferend vermenigvuldigen en delen, oppervlakte, inhoud, schaal (inleiding), gemiddelde, priemgetallen | werkwoorden: verleden tijd en voltooid deelwoord ('t kofschip), sterke werkwoorden, synoniemen, uitdrukkingen, voegwoorden, leesteksten | feiten 4de en 5de leerjaar |
| 6de | grote getallen, bewerkingen met breuken, kommagetallen en procenten, schaal, inhoud en volume, gemiddelde, ggd/kgv, cijferen | werkwoordspelling met inversie, alle tijden, zinsontleding, woordenschat, langere leesteksten | feiten 4de tot 6de leerjaar |

**Validatie (`src/content/content.test.ts`):**
- Alle zes leerjaren worden getest.
- Rekenen: antwoorden worden opnieuw berekend, met aparte blokken voor kommagetallen, breuken, procenten, "deel van" en priemgetallen.
- Nederlands:
  - de 't kofschip-regel bij zwakke werkwoorden
  - klanken die samen het woord vormen
  - unieke plaatjes
  - spellingparen
  - rijmgroepen
  - minstens 6 leesteksten per nieuw leerjaar
- WO: minstens 5 feiten per onderwerp, zonder religieuze inhoud.
- Elk doel heeft een label.

**Beperkingen:**
- Het 1ste leerjaar heeft minder unieke vragen (ongeveer 650 van de 1.248).
- WO in het 4de leerjaar gebruikt ook de feiten van het 3de leerjaar.
- Geschiedenis en aardrijkskunde komen maar kort aan bod.
- Frans valt buiten dit jaarprogramma (aparte module vanaf het 3de leerjaar).
- De AI-coach (Edge Function) aanvaardt nog alleen leerjaar 2 en 3. De app stuurt daarom leerjaar 1 door als 2 en leerjaar 4–6 als 3 (`coachGrade`). De Edge Function moet nog aangepast worden.

**Werkboeken:** rekenen en Nederlands voor het 1ste, 4de, 5de en 6de leerjaar (`rek1`…`ned6`) staan in `src/print/WorkbookDocument.tsx` en `scripts/make-pdfs.mjs`, samen 16 werkboeken. De PDF's zijn nog niet opnieuw gemaakt (geen build in deze fase).

## Oefenbank 3de leerjaar (20 december 2026)
Er is een aparte oefenbank in `src/content/bank/` met 38 topics: 19 voor rekenen, 14 voor Nederlands, 4 voor WO en 1 voor Frans. Elk topic heeft minstens 30 sjablonen en niveaus 1–5. Rekenantwoorden worden berekend. Taal en WO komen uit een nagekeken databank en worden onafhankelijk gecontroleerd. Status: automatisch gevalideerd. Alle taal- en WO-inhoud heeft `needsReview: true`. Details staan in `CONTENT_BANK.md`, bronnen en periodes in `CURRICULUM_SOURCES.md`. `program.ts` is niet gewijzigd.
