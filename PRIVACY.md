# Privacy – Mijn Leeravontuur 4.1

Geschreven voor ouders, in gewone taal.

## Wat blijft op het toestel
Alles werkt zonder account: profielen, lessen, dictees, foto's van huiswerk en de herkenning van tekst (Tesseract) gebeuren op de tablet zelf.

### Ouderportaal (tabblad Voortgang)
Voortgang per vak, sterktes en oefenpunten, vaak fout, huiswerkhistoriek, week- en maandrapport en oefenadvies worden op het toestel berekend uit echte oefeningen. Eigen oefeningen en het dagdoel staan in IndexedDB (store `meta`, sleutels `ouderportaal:<kind>:…`): niet gesynchroniseerd, nooit naar de AI, wel in de back-up, en gewist samen met het kind. Huiswerkfoto's verschijnen in de historiek enkel zolang de gekozen bewaartermijn loopt; ze worden nooit geüpload. Afdrukken of PDF gebeurt lokaal via de browser.

## Wat gaat naar de cloud (enkel als jij koppelt)
Zonder koppeling gaat er niets naar het internet. Koppel je toestellen (Ouder › Gezin & apparaten), dan gaat dit naar jullie afgeschermde gezinsruimte bij Supabase (servers in Frankfurt). Elk gezin ziet enkel zijn eigen gegevens (rijbeveiliging per gezin, getest).

- **Altijd na koppelen:** voornaam of bijnaam en leerjaar van elk kind, woordenlijsten, geplande toetsen (titel, datum, leerstof, tafels), huiswerk dat je op de gsm toevoegt, XP en munten, en een samenvatting met cijfers voor je gsm.
- **Enkel als je "Voortgang synchroniseren" aanzet (per toestel):** profiel (thema, avatar en kleren, instellingen), lesresultaten en antwoorden per vraag, herhaling, badges en kledingkast, spelling, dictees (getypte woorden), leesbeurten, huiswerk (enkel de nagekeken tekst), beloningsaanvragen en je beloningenlijst. Zo kan je kind op een ander toestel verder waar het was.
- **Enkel als je daarbovenop "Ook schoolrapporten synchroniseren" aanzet (standaard uit):** de nagekeken punten en beoordelingen per vak. Godsdienst/zedenleer, de opmerking van de leerkracht en de herkende tekst blijven altijd op het toestel. Zet je het uit, dan kan je de rapporten in de cloud wissen.
- **Apparatenlijst:** per toestel een willekeurige id, de naam die jij kiest, de soort toestel (bv. Android) en het tijdstip van de laatste synchronisatie. Geen kindgegevens, geen vingerafdruk van het toestel.
- **Nooit:** foto's (huiswerk, dictee, rapport), stemopnames, gesprekken met de coach, de pincode en het levensbeschouwelijk vak.
- Geen echte namen nodig: gebruik een bijnaam.
- Vóór de eerste volledige synchronisatie maakt de app een lokale veiligheidskopie. Een synchronisatie wist nooit iets op het toestel.

## Wat gaat naar de AI (enkel als jij het aanzet)
- Standaard staat de AI-coach uit en staat het budget op € 0. Jij geeft toestemming in Ouder › AI & privacy en kiest zelf een budget (maximum € 2 per gezin per maand; de server dwingt dat af).
- Foto's gaan enkel naar de AI als je ook "Foto's naar de AI" aanzet.
- Namen, school, adres, e-mail, telefoon, rijksregisternummer en rekeningnummers worden vóór verzending weggemaskeerd.
- Aanbieder: Anthropic (Claude). Anthropic laat gebruik door minderjarigen toe in apps met extra waarborgen. De app bewaart enkel hoeveel tokens en euro het kostte, niet wat er gevraagd werd.
- Niet gekozen: Google Gemini (voorwaarden verbieden gebruik voor wie jonger is dan 18) en OpenAI (vraagt een speciale regeling voor kinderen onder 13).

## Spraak
- De microfoon werkt enkel als je kind op de knop drukt, en stopt vanzelf. Er wordt niets opgenomen of bewaard.
- Online spraakherkenning in Chrome stuurt audio naar Google. Die staat standaard uit.

## Handschrift
- Foto's van dictees worden tijdelijk bewaard en daarna automatisch gewist. Onzekere herkenning telt nooit als fout.

## Leeftijd en toestemming
In België beslist de ouder voor kinderen onder 13 jaar (art. 7 Wet van 30 juli 2018). Jij kan alles wissen: lokaal via Ouder › Gegevens, één kind in de cloud via "Dit kind uit de cloud wissen" (Ouder op gsm), en het hele gezin via Gezin & apparaten › "Gezin in de cloud wissen".

## Ontwikkeling
Voor tests worden enkel verzonnen voorbeeldkinderen gebruikt, nooit gegevens van echte kinderen.

## Demo zonder account (welkomstpagina, december 2026)
- De welkomstpagina en de demo ("Gratis uitproberen") vragen geen registratie en geen persoonsgegevens.
- De demo gebruikt enkel verzonnen voorbeelden ("Voorbeeld met fictieve gegevens"): fictieve kinderen, een zelfgeschreven verhaal en een fictief ouderdashboard.
- Alles leeft in het geheugen van de pagina. De demo schrijft en leest niets in IndexedDB of sessionStorage en bewaart niets in localStorage (enige uitzondering: zet je zelf het geluid van de 3D-kaart aan of uit, dan onthoudt het toestel die keuze, zonder gegevens over het kind). De demo ziet geen echte profielen, rapporten of oudergegevens. Sluit je de demo, dan is alles weg.
- Geen verbinding met de cloud: de demo laadt de Supabase-code (`src/ai/cloud.ts`) niet en roept geen AI aan. De huiswerkcoach in de demo is een vooraf geschreven voorbeeld, duidelijk gemarkeerd als demo.
- Geen uploads (geen camera, geen bestanden), geen tracking, geen advertenties.
- Arabisch in de demo: enkel losse letters met Nederlandse uitleg, geen Koranttekst en geen computerstem als recitatie.
- Huiswerkhulp in de demo: vier zelfgemaakte voorbeeldbladen (`public/demo/*.svg`, fictieve naam) met een vooraf klaargezet resultaat, duidelijk gemarkeerd als demo. Geen camera, geen tekstherkenning, geen AI; de bladen zitten in de offline-cache. Bewijs: `tests/e2e/ouderportaal.spec.ts` (geen verzoek naar Supabase of Anthropic, IndexedDB en web storage ongewijzigd) en `src/demo/worksheets.test.ts` (blad en resultaat kloppen).
- Bewijs: `tests/e2e/welcome-demo.spec.ts` vergelijkt alle IndexedDB-stores en web storage vóór en na alle tien demo's (identiek), controleert dat alle verzoeken naar de eigen oorsprong gaan en dat er geen supabase-js geladen wordt, en dat een bestaand profiel onaangeroerd blijft.
