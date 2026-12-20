# Changelog

## 8.0.0-alpha.1 (20 december 2026, branch claude/project-thread-989dbv)
- **Huiswerkfoto's: rekenhuiswerk wordt niet langer als taaloefening behandeld.** Oorzaak: de lokale vakherkenning telde Nederlandse stopwoorden en lange tekst mee als "Nederlands", en sommen in kolom, ontbrekende getallen, breuken, klokken en vraagstukken werden niet herkend, waarna de coach taaluitleg gaf. Nieuw: `homework/mathParse.ts` (rekenopdrachten herkennen en programmatisch oplossen), `homework/classify.ts` (10 vakken, "onbekend" in plaats van Nederlands als standaard), `homework/assist.ts` + `screens/hw/HelpCard.tsx` (hulpkaart per opdracht: opdracht, vak, onderwerp, uitleg, visuele en gesproken uitleg, tips, nagerekende oplossing pas na pogingen, gelijkaardige oefeningen, feedback), vak per blad en per opdracht aan te passen, waarschuwing bij onleesbare regels, AI-modus `huiswerk-analyse` met gevalideerde uitvoer (antwoord enkel overgenomen als de app hetzelfde berekent).
- Oefenbank `content/bank/`: 38 onderwerpen (rekenen, taal, WO, verkeer, Frans) met elk minstens 30 sjablonen in 5 niveaus; dagelijkse sessie gebruikt bank + jaarprogramma.
- Samengevoegd: leesinstellingen en leermotor, ouderportaal en demo-huiswerkhulp, avatarstijl Held en avonturenwereld, herontwerp 7.1.
- Tests: 15 huiswerkcategorieën als foto (`tests/ocr/hw`, `tests/e2e/huiswerk-vakken.spec.ts`).

## Onuitgebracht (20 december 2026: leesinstellingen per kind en leermotor)
- **Leesinstellingen per kind** (ouder, achter de pincode): eigen scherm `leesinstellingen` en uitbreiding van de tab Persoonlijke leerondersteuning met voorleesstem per kind (lijst met Nederlandse stemmen van het toestel, nl-BE vóór nl-NL, proefknop), voorleesknop bij elke vraag, hoog contrast, korte opdrachten ("Meer uitleg"), visuele steun en "geen tijdsgrens in oefensessies".
- **Woordmarkering bij voorlezen** werkt nu ook met stemmen die geen woordsignalen geven (geschat tempo als terugval; echte signalen gaan voor).
- **Dagelijkse oefensessie op maat** (5, 10, 15 of 20 minuten) met een persoonlijke leermotor: herhaling van eerdere fouten (Leitner) en huidige leerstof gemengd; na fouten een andere uitleg, visuele hulp, meteen een nieuwe kans en daarna eenvoudiger; na 3 keer na elkaar juist een stapje moeilijker. Geen aftelklok: is de tijd om, dan mag de vraag rustig af.
- Nagekeken: nergens in de app een verplichte timer (spelletjes en lessen hebben geen klok).

## Ouderportaal en demo-huiswerkhulp (20 december 2026, branch work/ouder)
- Ouderdashboard › nieuw tabblad **Voortgang**: gezinsoverzicht met dagdoel per kind, voortgang per vak (met trend), sterktes en oefenpunten per onderwerp, vaak fout (vraag + juiste oplossing; spelling enkel zekere dicteefouten), huiswerkhistoriek (vak, datum, oefeningen, hulp; foto enkel zolang bewaard), afdrukbaar week- en maandrapport, oefenadvies zonder diagnose, eigen oefeningen (invul of meerkeuze, gevalideerd, per kind), dagdoel in minuten of oefeningen, knop naar de leesinstellingen per kind (route `leesinstellingen`, voorlopig een plaatshouder).
- Kinderscherm: positief dagdoel met balk en "Oefeningen van thuis".
- Demo: nieuwe demo **Huiswerkhulp** met vier zelfgemaakte voorbeeldbladen (rekenen, spelling, klok/vormen, gemengd), vooraf berekend demo-resultaat met hints, stappen en nieuwe poging; ook als knop na de rondleiding. Werkt offline, bewaart niets, geen netwerk.
## Ontwerp-upgrade avatar en avonturenwereld (december 2026, branch work/design)
- Nieuwe avatarstijl **Held** (standaard voor nieuwe profielen; bestaande profielen houden hun stijl): eigen procedureel 3D-figuur met zachte toonshading, randlicht, contactschaduw, grote ogen met glimlichtjes, wenkbrauwen, blosjes, sproetjes (optie), lach en juichmond. Hoofd ±37 % van de hoogte met halsje; gladde haarlijn en hoofddoekopening. Ademt, knippert, wiegt; zwaaien en juichen met ellebogen. Animatie stopt buiten beeld of op een verborgen tabblad.
- Lichte 2D-versie (SVG) met dezelfde maten en lijnkleur; automatisch zonder WebGL, bij weinig geheugen of minder bewegingen; met de hand te kiezen in de kledingkast (Weergave: Automatisch / 3D / Lichte tekening).
- Kledingkast: kleur van accessoires, sproetjes, kant-en-klare looks; stijlkeuze breekt geen woorden meer af op de gsm.
- Profielschema v6 (nieuwe migratiestap): `accColor` en `freckles` aangevuld met de standaard; oude stappen ongewijzigd.
- Avonturenwereld: per maandwereld vier gebieden die opengaan door lessen (nooit door te kopen), een vondst per gebied, brons/zilver/goud per maand; op het dashboard drie missies van vandaag uit echte activiteit met vaste ledger-id's (idempotent), missiemedailles. Geen timers, kans, aankopen of ranglijsten.
- Momentopnames van avatars worden na elkaar getekend met een korte pauze: de pagina blijft reageren.

## 7.0.0-alpha.7 (13 december 2026)
- Deelbare demolink `/?demo=1` (en `/?welkom=1` voor de welkomstpagina): opent meteen de demo met fictieve gegevens, ook op een toestel met profielen. Niets bewaard, niets verstuurd (e2e-getest).

## 7.0.0-alpha.6 (9 december 2026: inclusief leren, welkomstpagina en demo)
- Leesmodus voor het kind (ouder zet hem aan per kind): OpenDyslexic, Arial of Verdana, grotere letters, letter-, woord- en regelafstand, rustige achtergrond, leesliniaal, lettergrepen en klankgroepen, woorden aantikken, voorlezen met markering. Arabisch blijft in Noto Naskh.
- Oudertab **Persoonlijke leerondersteuning** (met live voorbeeld) en tab **Leeranalyse** (spellingregels, woorden en klanken, gebruikte hulp, oefenblad en voortgangsrapport lokaal afdrukken).
- **Lees- en spellingatelier**: 19 modules × 5 niveaus, gespreide herhaling (0-1-3-7-14 dagen), Lumi als geduldige coach (tip → andere uitleg → samen doen, pauzevoorstel).
- Hulp bij rekenen: getallenlijn, blokjes, groepjes, breukcirkel, klok- en geldkaart; beweegpauze; les pauzeren en later verder.
- 9 rustige spelletjes zonder klok of levens, elk in een maandwereld.
- Aangepaste werkboeken (grotere letters, meer schrijfruimte, lettergrepen, eigen woorden, aparte antwoordbladen, zwart-wit).
- Openbare welkomstpagina voor nieuwe toestellen en een demo met 10 onderdelen zonder account (niets bewaard, niets verstuurd). Bestaande gebruikers gaan rechtstreeks naar hun profielen.
- Zichtbaar versienummer met "Wat is er nieuw?".
- Updates gebeuren vanzelf zodra de app naar de achtergrond gaat, nooit tijdens een les; de knop "Bijwerken" blijft.
- Privacy: persoonlijke leerondersteuning en gebruikte hulp blijven op het toestel (niet naar de cloud, niet naar de AI-coach).

## 7.0.0-alpha.5 (8 december 2026, testversie: verbeterfase na audit)
- Gezin & apparaten: koppelen via QR of code, apparatenlijst, laatste synchronisatie, duidelijke foutmeldingen; huiswerk, beloningen en (optioneel) rapporten synchroniseren; verder waar je was op een ander toestel.
- 3D-avatarstudio en kledingkast met kostuums, accessoires, seizoenskleding en huisdieren; extra's met verdiende munten.
- Twaalf aparte 3D-werelden met eindmissies, avatar die meewandelt en geluidjes (standaard uit).
- Donkere modus, verfijnde Lumi, confetti, nieuwe iconen.
- Stem: tegenstrijdigheid opgelost, man/vrouw, betrouwbaar pauzeren; coach één stap tegelijk; rapport → leerplan; Start oefenen bij elke toets.
- AI standaard € 0 (max € 2). Review-fixes: toestelregistratie, back-up herstellen, gewiste rapporten, ledger-watermerk.




## 7.0.0-alpha.4 (8 december 2026, testversie)
- 3D-avonturenkaart: elke maand een eigen eiland met een pad van weekstenen, Lumi bij de huidige week en een schatkist. Draaien met de vinger, tikken op een steen. De gewone kaart blijft beschikbaar.
- Overgang naar een nieuw schooljaar: de ouder bevestigt, alles blijft bewaard, het vorige leerjaar blijft te herhalen.
- Na een onafhankelijke controle: veiligere synchronisatie, een kind wissen in de cloud, updates nooit tijdens een les in een ander tabblad.
## 7.0.0-alpha.3 (8 december 2026, testversie)
- Leerjaar 1 tot 6: elk een volledig jaarprogramma (rekenen, Nederlands, WO) en werkboeken. 2de en 3de leerjaar ongewijzigd.
- Rapportscanner: rapport fotograferen of zelf invullen, verplicht nakijken, analyse en oefenvoorstel. Blijft op het toestel.
## 7.0.0-alpha.2 (8 december 2026, testversie)
- Installatiecentrum voor Android, iPhone/iPad en Windows met QR-code; updates wachten tot er geen les bezig is.
- Natuurlijkere voorleesstem: juiste uitspraak van ×, :, €, breuken en tijden; Stemstudio voor ouders.
- Huiswerkcoach: tips van klein naar groot, knop Volgende stap, uitleg stap voor stap, breuken.
- Frans (3de–6de leerjaar) en Samen leven en geloven (alle erkende levensbeschouwelijke vakken, pas zichtbaar na controle door een leerkracht).
- Profielschema v4: levensbeschouwelijk vak (blijft op het toestel).
## 7.0.0-alpha.1 – 8 december 2026 (fase 0, 1 en 4)
### Nieuw
- MASTER_SPEC.md: de tweedelige masterprompt 7.0 letterlijk bewaard.
- Vlaamse schoolkalender (Europe/Brussels): schooljaar vanaf 1 september, officiële vakanties en feestdagen 2026–2027 en 2027–2028, schoolspecifieke vrije dagen door de ouder.
- Leerweek volgt het echte schooljaar (8/12/2026 = leerweek 15, december). Keuze bij nieuw profiel; ouder kan terug naar eigen tempo.
- Twaalf maandwerelden (leerbos … vakantieavontuur); het startscherm toont de wereld van deze maand.
- Avonturenkaart per maand met maandkeuze, datums per week, vakantieweken, "Hier ben je!", eindmissie met schatkist. Eerdere maanden nooit automatisch afgewerkt.
- Toetsvoorbereiding: grote knop **Start oefenen**, vak, leerstof, datum, voortgang, proeftoets en oefenplan tot de toets (vakanties en andere toetsen in rekening). Tafels worden uit de titel gehaald ("tafel van 2 en 5"); ouder kan leerstof kiezen.
### Opgelost
- Avonturenkaart: maandlabels, weeknummers en Lumi overlapten op smartphones. Nu vaste rijen zonder overlap (getest op 14 breedtes van 320 tot 1920 px).
- Begrijpend lezen: de vraag stond boven een lange tekst en verdween uit beeld. Nu eerst de tekst, dan de vraag in een opvallend kader vlak boven de antwoorden; op brede schermen naast elkaar met vaste vraag.
- Toetsen zonder woordenlijst of huiswerkfoto hadden geen startknop.

## 4.1.0 – 7 december 2026
### Nieuw
- AI-beheer met drie standen (Zuinig, Gebalanceerd standaard, Extra ondersteuning), budgetknoppen €0/5/10/15/20/eigen bedrag, daglimiet, waarschuwingen bij 50/75/90 %, kosten per model, per onderdeel en per kind, geschat tegenover gefactureerd.
- Server-side budgetreservering (`reserve_ai_call`/`finish_ai_call`) met slot per gezin tegen gelijktijdige aanvragen; max. 8 per minuut; maand en dag in Belgische tijd.
- Gratis AI-controle `{check:true}` zonder oproep naar Anthropic; kindvriendelijke foutcodes (sleutel, tegoed op, druk).
- Handschrift: drie statussen (juist, mogelijk fout, onzeker), AI-modus `handschrift`, ouder typt wat er echt staat.
- Arabisch lezen via AI-modus `arabisch-lezen` (letterlijk, geen harakat verzinnen), foto naast de tekst.
- Scanner: automatisch blad uitsnijden, waarschuwing bij wazige of donkere foto, klokken/breuken/vormen/tabellen beschrijven.
- Pratende coach: lokale intenties (moe → pauze, trager, sneller, herhaal, voorbeeld, snap het niet, tip, stop), coach spreekt terug als het kind sprak, gespreksmodus met zichtbare stopknop, herkenning verbeteren vóór verzenden.
- Dictee: persoonlijke herhaling, herinnering in de app voor dicteedatum, gum en S Pen-gum, ongedaan maken (ook van gommen), opnieuw beginnen.
- Testcentrum in het ouderdashboard (17 tests, enkel "Werkt" na echte test op het toestel), installatiekaart met Nederlandse stappen.
- Kinderscherm: tegels Rekenen, Nederlands, Wereldoriëntatie, Arabisch en Koran, Mijn spelletjes, Mijn beloningen, Mijn avonturenwereld.
- Gsm: uitgebreide leerstatistiek; beloningen via onveranderbaar grootboek zonder dubbels.
- PWA: PNG-iconen (192, 512, maskable, apple-touch), manifest-id, installatieknop.
- Documenten: SECURITY, PRIVACY, AI_SETUP, ANDROID_INSTALL, DEPLOYMENT. Projectskills: handschrift, android, deployment, voice-ai, ai-security.
### Verbeterd
- Instellingen tonen een wijziging meteen (voorheen pas na het bewaren).

## 4.0.0 – 7 december 2026
### Nieuw
- Huiswerkscanner (camera, galerij, meerdere bladen, PDF), beeldbewerker, lokale tekstherkenning NL/AR (Tesseract.js), tekstcontrole, vak raden, oefeningen kiezen.
- Huiswerkcoach Lumi: stap-voor-stap rekenhulp offline, tips, uitgewerkt voorbeeld met andere som, gelijkaardige oefeningen, visuele uitleg; optionele online AI-coach via eigen Supabase Edge Function.
- Voorlezen met zin-markering en snelheid; push-to-talk spraakherkenning; optionele gespreksmodus.
- Woordendictee met 4 modi, proef- en oefendictee, typen / schrijfbord / schrift + foto; nakijken waarbij twijfel nooit fout telt.
- Spellingtrainer, leescoach, toetsvoorbereiding.
- Ouderdashboard: tabs Huiswerk en AI & privacy; scherm "Ouder op gsm"; koppelcode en sync.
- Supabase-schema met RLS per gezin, Edge Functions `coach` en `account`.
### Verbeterd
- Opdrachtzin ("Reken uit.") hoort bij de sommen in plaats van een aparte oefening.
- Toegankelijkheid: tablist in ouderdashboard bevat enkel tabs.
- Nieuwste woordenlijst staat meteen klaar in het dictee.


## 3.1.0 – 5 december 2026
### Opgelost
- Herhaling met Arabische vragen werkte niet (lessen werden niet gevonden): centrale lesresolver `src/content/resolve.ts`.
- Weeknummer kon verspringen bij de overgang zomer-/wintertijd.
- Ouderpincode verdween bij "back-up herstellen: vervangen" (gevonden in codereview).
- "Juist na hint" telde ook "juist na nog eens proberen" mee; nu apart.
- Profielwijzigingen konden verloren gaan bij snelle klikken (nu atomisch).
- `rewardsBought` telde ook nog niet goedgekeurde aanvragen.
### Nieuw
- Leercoach Lumi met uitleg vóór de les, tip, kleine stappen, minder keuzes, voorbeeld, oefenvraag en pauzevoorstel; oefenstanden rustig, normaal en extra uitdaging.
- Nieuw startscherm: wereldillustratie, Lumi, weekplanning per dag, interactieve avonturenkaart, grote tegels.
- Avatar-bouwer en kledingkast (alle kapsels en kleren voor iedereen, 16 accessoires), stickerbord, trofeeën per vak, mijlpalen, 6 nieuwe badges voor inzet en groei.
- Arabisch: letterkaarten met vier vormen, opnames van de leerkracht, Arabische memory, tabbladen voor soera's en verhalen.
- Leerkracht-controle: soerateksten, recitaties, verhalen en letteropnames toevoegen met bron en licentie; zichtbaar voor kinderen pas na goedkeuring.
- Ouderdashboard met grafieken, begin- en eindniveau, per leerdoel, aanbevelingen, weekplan, maandrapport, jaaroverzicht en apart Arabisch.
- 8 PDF-werkboeken via Chrome (`npm run pdf`) met omslag, uitleg, schrijfruimte, oplossingen apart en beloningskaartjes.
- Meer inhoud: 10 soorten vraagstukken, 12 nieuwe leesteksten, 10 creatieve opdrachten.
- Projectskills: design, pedagogiek, arabisch, gamification, security, pdf.
### Technisch
- IndexedDB versie 2 (stores `content` en `media`), profiel-schema 2. Bestaande gegevens blijven behouden.
- CSP ook voor `media-src blob:`; CSP-injectie faalt luid als ze niet lukt.
- `engines` en `.nvmrc` (Node 22).

## 3.0.0 – 5 december 2026
Eerste versie: profielen, 9 werelden, jaarprogramma 2de en 3de leerjaar, Arabisch (15 niveaus), 14 spelletjes, XP/munten/53 badges, beloningswinkel, ouderdashboard, werkboeken, PWA.
