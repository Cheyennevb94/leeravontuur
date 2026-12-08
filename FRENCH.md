# Frans

Status: **concept**, nog niet nagekeken door een leerkracht Frans. Niet-religieuze inhoud; vragen hebben `needsReview: true` als markering, maar zijn wel zichtbaar.

## Wat er is

| Bestand | Inhoud |
|---|---|
| `src/content/french/frenchData.ts` | 134 woorden in 10 thema's (begroeten, kleuren, dagen, maanden, school, familie, dieren, eten, lichaam, weer), met lidwoord, geslacht bij `l'`, Nederlandse vertaling met de/het en emoji. Ook berekende getalnamen 0..100 (`frenchNumber`, Belgisch Frans) en `frenchNumberFrance` |
| `src/content/french/french.ts` | niveaus per leerjaar (3 tot 6), deterministische vraaggenerator en lessen |
| `src/screens/french/FrenchHome.tsx` | woordkaartjes per thema met Franse uitspraak, plus oefenlessen |
| `src/screens/french/MiniQuiz.tsx`, `frenchSpeech.ts` | quiz (tip, één keuze minder, uitleg) en Franse stem (`fr-BE`) |

Vraagtypes: NL→FR, FR→NL, luisteren (Franse stem, het kind kiest de betekenis), lidwoord (le/la/les) en getallen (cijfer→woord en woord→cijfer).

| Leerjaar | Niveau | Thema's | Getallen | Types | Lessen / vragen |
|---|---|---|---|---|---|
| 3 | kennismaking (niet verplicht) | begroeten, getallen, kleuren, dieren | 0..10 | NL↔FR | 10 / 60 |
| 4 | kennismaking (niet verplicht) | + dagen, school, familie, lichaam | 0..20 | + luisteren | 18 / 108 |
| 5 | officieel | + maanden, eten, weer | 0..60 | + lidwoord | 24 / 144 |
| 6 | officieel | alle | 0..100 | idem | 24 / 144 |

Per thema 2 lessen en per leerjaar 2 herhalingslessen, telkens 6 vragen. De eerste 2 vragen van een les zijn makkelijker.

## Correctheid

- Antwoorden komen altijd uit de woordenlijst of uit `frenchNumber`. Een test controleert per vraag dat het paar vraag-antwoord in de lijst staat, en dat geen enkele foute keuze toch een juiste vertaling is. Synoniemen (`group`, bv. bonjour/salut, mère/maman) verschijnen nooit samen als keuze.
- Lidwoorden: `l'` enkel voor een klinker of h, met het geslacht erbij. `le`/`la` nooit voor een klinker.
- Getallen: Belgische vormen **septante** (70) en **nonante** (90); 80 = quatre-vingts. In de uitleg staat ook de vorm uit Frankrijk (soixante-dix, quatre-vingt-dix). Vraag de school welke vorm in de klas gebruikt wordt. Een test controleert de vaste vormen (21 vingt et un, 71 septante et un, 81 quatre-vingt-un, ...).
- Kleur bruin = `brun`. In Frankrijk is `marron` gebruikelijker; beide zijn juist.

## Uitspraak

Er wordt enkel voorgelezen met een **Franse** systeemstem (fr-BE, of een andere stem die met `fr` begint). Heeft het toestel geen Franse stem, dan lezen we niet voor met een Nederlandse stem. Bij luistervragen staat het woord dan geschreven. Let op: `QuestionView` leest `listen`-vragen voor in nl-BE. Gebruik daarom `FrenchHome`/`MiniQuiz`, tot `QuestionView` een taalveld krijgt (zie integratie).

## Leerlijn en bronnen (geraadpleegd op 2026-12-08)

- Frans is verplicht in het 5de en 6de leerjaar. Vanaf het 3de leerjaar mag een school Frans aanbieden, als de leerlingen het Nederlands voldoende beheersen. In Brussel mag dat vanaf het 1ste leerjaar. Bron: Eurydice, Vlaamse Gemeenschap, lager onderwijs: <https://eurydice.eacea.ec.europa.eu/nl/eurypedia/belgium-flemish-community/belgie-vlaamse-gemeenschaponderwijzen-en-leren-het-lager>
- Nieuwe minimumdoelen basisonderwijs: Frans hoort bij de "overige" doelen die later instromen. Rond 2030-2031 zijn ze in alle leerjaren verplicht; tot dan gelden de oude eindtermen. Bron: <https://www.vlaanderen.be/onderwijs-en-vorming/leerstof/onderwijsdoelen/nieuwe-minimumdoelen-in-het-basisonderwijs>
- Visie Frans van Katholiek Onderwijs Vlaanderen (Opstap): <https://pro.katholiekonderwijs.vlaanderen/download/content/910370cb-a1b9-40d3-82f5-a3c48bae43e4/attachments/Opstap_visie-Frans.pdf> (niet in detail verwerkt)

We noemen geen codes van eindtermen of minimumdoelen. De thema's zijn een eigen keuze die past bij gangbare Vlaamse methodes voor de 3de graad. Ze zijn geen officiële lijst.

## Hoe een leerkracht nakijkt

1. Lees `frenchData.ts`. Per woord staan het Franse woord, het lidwoord en de vertaling op één regel.
2. Een fout? Pas de regel aan en draai `npx vitest run src/content/french`.
3. Noteer de controle (naam, datum) in deze file onder Controlestatus.

## Controlestatus

| Onderdeel | Status |
|---|---|
| Woordenlijst (134) | concept, door de ontwikkelaar gecontroleerd, niet door een leerkracht Frans |
| Getalnamen 0..100 | berekend en getest tegen vaste vormen |
| Leerlijn per leerjaar | eigen keuze, gebaseerd op de bronnen hierboven |

## Beperkingen

- Nog geen werkwoorden, zinnen, schrijven of dictee Frans (MASTER_SPEC §25). Volgende stap: de bestaande dicteemodule hergebruiken met een Franse woordenlijst.
- De quiz telt niet mee voor XP of statistiek, tot `Subject` uitgebreid is.
- De stemkwaliteit hangt af van het toestel.
