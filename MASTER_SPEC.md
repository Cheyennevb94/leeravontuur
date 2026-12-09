# MASTER_SPEC – Mijn Leeravontuur 7.0 Ultimate

Centrale specificatie, letterlijk overgenomen uit de twee berichten van de eigenaar op 8 december 2026. Wijzig deze tekst niet; leg afwijkingen en keuzes vast in DECISIONS.md en de status in IMPLEMENTATION_STATUS.md.

---

MIJN LEERAVONTUUR 7.0 ULTIMATE

MASTERPROMPT — DEEL 1 VAN 2

BELANGRIJK: Deze opdracht bestaat uit twee delen. Bewaar dit eerste deel als projectspecificatie. Begin nog niet met implementeren. Bevestig uitsluitend dat deel 1 ontvangen is en wacht op deel 2. Beide delen vormen samen één volledige ontwikkelopdracht.

1. Project en missie

Projectnaam: Mijn Leeravontuur.
Projectmap: mijn-leeravontuur.
Slogan: Samen leren, spelen en groeien!
Regio: Vlaanderen, België.
Referentiedatum: 8 december 2026.
Schooljaar: 2026–2027.
Hoofdtaal: Nederlands met Vlaamse schoolterminologie.

Ontwikkel mijn bestaande applicatie verder tot een professioneel educatief platform voor de volledige Vlaamse lagere school, van het eerste tot het zesde leerjaar.

Combineer een interactieve 3D-avonturengame, persoonlijke AI-bijlesleerkracht, huiswerkcoach, rapportanalyse, adaptief leren, toetsvoorbereiding, talenonderwijs, educatieve spelletjes en ouderlijk beheer.

Mijn dochter is 8 jaar en zit in het derde leerjaar. Ze heeft soms moeite met motivatie, concentratie, vermoeidheid, frustratie, maaltafels, begrijpend lezen, spelling en Arabisch lezen.

Gebruik korte oefeningen, geduldige uitleg, visuele ondersteuning en positieve motivatie. Vermijd prestatiedruk, negatieve labels en medische diagnoses.

Ik ben geen programmeur. Voer technische werkzaamheden zelfstandig uit. Geef mij bij noodzakelijke handmatige acties één eenvoudige stap tegelijk, met directe link en exacte klikinstructies.

2. Behoud eerdere werkzaamheden

Ik heb vandaag al eerdere masterprompts naar Claude Code gestuurd.

Controleer daarom eerst:

- Bestaande broncode en architectuur.
- Git-status en ongecommitte wijzigingen.
- Eerdere implementaties.
- Actieve agents.
- Bestaande skills.
- Databasewijzigingen.
- Tests.
- Hosting en deployments.
- Nog openstaande werkzaamheden.

Deze tweedelige masterprompt is de nieuwe centrale specificatie.

Behoud alle correcte bestaande implementaties. Bouw niet opnieuw vanaf nul. Voer werkzaamheden niet dubbel uit.

Maak vóór ingrijpende wijzigingen een veilig Git-herstelpunt.

Verwijder geen bestaande kinderprofielen, voortgang, lessen, XP, munten, sterren, badges, kleding, mascottes, beloningen, rapporten of instellingen.

3. Bestaande infrastructuur

Gebruik mijn bestaande Supabase-project:

- Projectnaam: leeravontuur
- Project-ID: lazrrbgwkfzlwttuxzjp
- Project-URL: https://lazrrbgwkfzlwttuxzjp.supabase.co
- Regio: Frankfurt, Europa
- Laatst bekende abonnement: Free

Mijn Anthropic API-sleutel is reeds opgeslagen in Supabase Edge Function Secrets onder ANTHROPIC_API_KEY.

Vraag mij niet opnieuw om deze sleutel. Controleer de integratie zonder de sleutel zichtbaar te maken.

Gebruik mijn bestaande GitHub-koppeling en bestaande hosting indien aanwezig.

Maak geen dubbele projecten aan.

Behoud waar geschikt React, TypeScript, Vite, Tailwind CSS, Lucide, IndexedDB, Supabase, PWA, Vitest en Playwright.

4. Verplichte inzet van Claude Code Skills

Werk als een professioneel multidisciplinair ontwikkelteam.

Inventariseer alle werkelijk beschikbare:

- Claude Code Skills.
- Projectskills en gebruikersskills.
- Plugins.
- MCP-servers.
- Subagents.
- Agent Teams indien ondersteund.
- Hooks.
- Slash commands.
- Browsertools.
- Testtools.
- GitHub-integraties.
- Supabase-integraties.
- Vercel-integraties.
- Automatiseringen.

Onderzoek en gebruik relevante skills voor:

Frontend, React, TypeScript, Tailwind, softwarearchitectuur, UI/UX Pro Max indien beschikbaar, frontend-design, mobile-first, responsive design, design systems, animaties, toegankelijkheid, Three.js, React Three Fiber, Drei, WebGL, 3D-gameontwikkeling, PWA, Android, iOS, Windows, Capacitor, WebKit, IndexedDB, offline-first, Anthropic API, multimodale AI, OCR, PDF-analyse, handschriftherkenning, computer vision, speech-to-text, text-to-speech, voice AI, adaptief leren, Vlaamse onderwijsdoelen, curriculumontwikkeling, Nederlands, wiskunde, Frans, Arabisch, Koran, godsdiensten, Supabase, PostgreSQL, RLS, cloudsync, GitHub, Vercel, Playwright, Vitest, beveiliging, privacy, performance en PDF-generatie.

Dit zijn expertisegebieden en zoektermen, geen bevestigde geïnstalleerde skills.

Verzin geen bestaande skills, repositories, plugins of installatiecommando's.

Controleer externe skills op herkomst, licentie, onderhoud, rechten, veiligheid en kosten. Vraag toestemming voordat onbekende externe skills worden geïnstalleerd.

5. Maak herbruikbare projectspecifieke skills

Maak waar nodig eigen skills volgens de actuele officiële Claude Code-structuur onder .claude/skills/.

Voorgestelde skills:

- leeravontuur-orchestrator
- leeravontuur-architecture
- leeravontuur-ui-ux
- leeravontuur-design-system
- leeravontuur-mobile-first
- leeravontuur-3d-worlds
- leeravontuur-game-design
- leeravontuur-animation
- leeravontuur-pwa
- leeravontuur-cross-platform
- leeravontuur-ai-tutor
- leeravontuur-voice-ai
- leeravontuur-homework-scanner
- leeravontuur-report-analysis
- leeravontuur-document-analysis
- leeravontuur-dictation
- leeravontuur-handwriting
- leeravontuur-child-pedagogy
- leeravontuur-adaptive-learning
- leeravontuur-learning-analytics
- leeravontuur-vlaams-curriculum
- leeravontuur-mathematics
- leeravontuur-dutch
- leeravontuur-french
- leeravontuur-arabic
- leeravontuur-quran
- leeravontuur-religions
- leeravontuur-school-calendar
- leeravontuur-school-year-transition
- leeravontuur-family-auth
- leeravontuur-device-pairing
- leeravontuur-cloud-sync
- leeravontuur-offline-first
- leeravontuur-data-migration
- leeravontuur-supabase
- leeravontuur-security
- leeravontuur-privacy
- leeravontuur-performance
- leeravontuur-accessibility
- leeravontuur-testing
- leeravontuur-content-validation
- leeravontuur-pdf-workbooks
- leeravontuur-deployment
- leeravontuur-backup-recovery
- leeravontuur-code-review

Combineer overlappende skills. Maak alleen skills die daadwerkelijk meerwaarde bieden.

Iedere skill bevat een doel, toepassingsgebied, werkwijze, veiligheidsregels, kwaliteitscriteria en testvereisten.

Gebruik progressive disclosure en voorkom onnodig contextverbruik.

Gebruik de skills daadwerkelijk en documenteer dit in SKILLS_USED.md.

6. Gespecialiseerde agents

Gebruik beschikbare subagents en Agent Teams indien ondersteund.

Verdeel verantwoordelijkheden over:

- Lead architect en projectmanager.
- Frontend- en backendontwikkelaars.
- UI/UX-designer.
- Mobile-, Android-, iOS- en Windows-specialisten.
- 3D-gameontwikkelaar.
- Educational game designer.
- AI-engineer.
- Voice AI-specialist.
- Computer vision- en OCR-specialist.
- Rapportanalyse-specialist.
- Vlaamse curriculum-specialist.
- Onderwijsspecialist.
- Wiskunde-, Nederlands-, Frans- en Arabisch-specialisten.
- Godsdienst- en Koraninhoudspecialisten.
- Adaptief-leren-specialist.
- Supabase- en database-engineers.
- Synchronisatiespecialist.
- Security- en privacy-engineers.
- Accessibility- en performance-specialisten.
- QA-engineer.
- Onafhankelijke reviewer.

Gebruik alleen agents die aantoonbaar meerwaarde bieden.

Voorkom conflicterende wijzigingen aan dezelfde bestanden. Laat een onafhankelijke reviewer belangrijke implementaties controleren.

AI-agents vervangen geen bevoegde menselijke leerkrachten of religieuze deskundigen.

7. Volledige projectaudit

Controleer broncode, routes, schermen, knoppen, database, authenticatie, Edge Functions, PWA, offline opslag, leerinhoud, tests, synchronisatie en deployments.

Mijn bekende problemen uit praktijktests:

- Stem klinkt robotachtig en onduidelijk.
- Uitleg bij huiswerkfoto's is onvoldoende begrijpelijk.
- Avonturenkaart is te eenvoudig.
- Op smartphones staan elementen over elkaar.
- Weeknummers, maandnamen en mascotte overlappen.
- Avonturenkaart volgt het echte schooljaar onvoldoende.
- Toetsvoorbereiding mist een duidelijke startknop.
- Bij begrijpend lezen is de vraag niet altijd zichtbaar.

Gebruik eerdere screenshots indien beschikbaar.

Maak een overzicht van bestaande, ontbrekende, defecte en onvoldoende geteste functionaliteiten.

8. Professionele mobiele vormgeving

Herstel de volledige applicatie volgens mobile-first principes.

Test schermbreedtes van 320, 360, 375, 390, 412, 430, 480, 600, 768, 820, 1024, 1280, 1440 en 1920 CSS-pixels.

Ondersteun Android, Samsung-tablets, iPhone, iPad, Windows, portretmodus, landschapsmodus, touchscreens, muis, toetsenbord, Samsung S Pen en Apple Pencil waar ondersteund.

Gebruik CSS Grid, Flexbox, container queries, responsive breakpoints, clamp, dynamische viewport-eenheden en safe-area-insets.

Voorkom overlappende elementen, afgesneden tekst, horizontale scroll, onbereikbare knoppen en problemen met mobiele toetsenborden.

Gebruik grote aanraakbare knoppen van 44–48 CSS-pixels waar praktisch haalbaar.

Maak een eigen geschikte smartphone-indeling.

Ontwikkel een professioneel design system met kleuren, typografie, spacing, schaduwen, afgeronde kaarten, 3D-achtige knoppen, originele illustraties, consistente navigatie en rustige animaties.

Maak de uitstraling leeftijdsgeschikt voor kinderen van ongeveer 6 tot 12 jaar.

Laat kinderen thema's kiezen onafhankelijk van geslacht.

Streef naar WCAG 2.2 AA, voldoende contrast, toetsenbordbediening, schermlezers, grote letters en verminderde beweging.

9. Professioneel kinderdashboard

Toon een persoonlijke begroeting, avatar, mascotte, level, XP, sterren, munten, dagelijkse missie, volgende toets, aanbevolen oefening en huidige avonturenwereld.

Maak duidelijke onderdelen:

- Verder leren.
- Mijn avontuur.
- Help met mijn huiswerk.
- Praat met mijn coach.
- Mijn woordendictee.
- Oefen voor mijn toets.
- Mijn schoolvakken.
- Arabische lessen.
- Koranlessen.
- Spelletjes.
- Verzameling.
- Kledingkast.
- Beloningen.

Gebruik overzichtelijke categorieën in plaats van één lange onoverzichtelijke lijst.

10. Professionele interactieve 3D-avonturenkaart

Vervang de eenvoudige kaart met grijze cirkels door een hoogwaardige interactieve gamewereld.

Onderzoek Three.js, React Three Fiber, Drei, WebGL, low-poly 3D en isometrische 2.5D.

Maak eerst een technisch prototype en meet prestaties.

Mijn voorkeur is echte interactieve 3D wanneer dit soepel werkt. Gebruik anders een hoogwaardige isometrische fallback.

Maak originele of correct gelicentieerde landschappen met kronkelende paden, bruggen, rivieren, watervallen, bergen, kastelen, bomen, dieren, wolken, schatkisten, sterren, vlaggen, mascottes en interactieve leerlocaties.

Ondersteun:

- In- en uitzoomen.
- Verschuiven.
- Automatisch centreren.
- Huidige wereld en week openen.
- Wereldselectie.
- Maandselectie.
- Persoonlijke leerroute.
- Eerdere lessen herhalen.
- Interactieve locaties aantikken.
- Bewegende mascotte.
- Schatkisten.
- Eindmissies.

Toon standaard alleen de relevante wereld.

Maak toegankelijke HTML-bediening en een eenvoudige lijstweergave als alternatief.

Laat labels nooit overlappen. Blokkeer noodzakelijke leerstof niet achter spelbeloningen.

Gebruik lazy loading, geoptimaliseerde modellen, gecomprimeerde textures, beperkte schaduwen, adaptieve grafische kwaliteit en energiezuinige rendering.

Pauzeer rendering wanneer de kaart niet zichtbaar is.

Voorzie automatische, energiezuinige, normale, hoge en eenvoudige 2D-grafische modi.

Meet laadtijd, framerate, assetgrootte en geheugengebruik waar mogelijk. Streef naar minimaal 30 FPS op geschikte gewone mobiele toestellen.

11. Twaalf kalendergestuurde avonturenwerelden

Maak twaalf unieke werelden:

- September: magisch leerbos.
- Oktober: drakenland.
- November: dinosauruswereld.
- December: sneeuwkoninkrijk.
- Januari: ruimteavontuur.
- Februari: betoverd kasteel.
- Maart: wilde safari.
- April: onderwaterwereld.
- Mei: wolkenrijk.
- Juni: kampioenenrijk.
- Juli: zomers schateiland.
- Augustus: vakantieavontuur.

Iedere wereld heeft eigen landschappen, kleuren, decoraties, missies, beloningen, leerlocaties en afsluitende uitdagingen.

Maak thema's aanpasbaar per kind.

12. Echte Vlaamse schoolkalender

De avonturenkaart moet in september beginnen en niet in januari of op de installatiedatum.

Gebruik de actuele datum en tijdzone Europe/Brussels.

Controleer officiële Vlaamse schoolkalenders en ondersteun:

- Schooljaren.
- Schoolweken.
- Schoolmaanden.
- Herfstvakantie.
- Kerstvakantie.
- Krokusvakantie.
- Paasvakantie.
- Zomervakantie.
- Officiële vrije dagen.
- Pedagogische studiedagen.
- Facultatieve vrije dagen.

Laat ouders schoolspecifieke afwijkingen toevoegen.

Gebruik 8 december 2026 als expliciet testscenario. Verwacht schooljaar 2026–2027 en december als huidige wereld.

Hardcode deze datum niet permanent.

Scheid kalenderweek, persoonlijke leerweek, afgewerkte lessen en werkelijke beheersing.

Markeer september, oktober en november niet automatisch als afgewerkt wanneer een kind in december begint.

Laat kinderen bij de huidige schoolperiode starten, eerdere leerstof herhalen of een persoonlijk oefenpad volgen.

Behoud de oorspronkelijke 52 pedagogische weekeenheden waar nuttig, zonder de werkelijke kalender te vervormen.

Tijdens vakanties zijn oefeningen optioneel. Gebruik geen straf of verlies van beloningen wegens vakantie.

13. Schooljaarovergang

Laat de ouder aan het einde van het schooljaar bevestigen dat het kind naar het volgende leerjaar overgaat.

Archiveer het vorige schooljaar.

Behoud alle profielen, XP, munten, sterren, badges, kleding, mascottes, rapporten, beloningen en leerresultaten.

Laat eerdere leerstof toegankelijk blijven.

Arabische en Koranvoortgang blijven onafhankelijk van het gewone schoolleerjaar.

14. Volledige lagere school

Ondersteun het eerste tot en met het zesde leerjaar.

Controleer actuele officiële Vlaamse onderwijsdoelen, minimumdoelen, toepasselijke leerplannen, onderwijsnetten en overgangsregelingen.

Documenteer bronnen, publicatiedatums en curriculumversies.

Verzin geen officiële leerdoelen.

Ondersteun alle relevante vakken:

Wiskunde, Nederlands, lezen, begrijpend lezen, spelling, schrijven, taalbeschouwing, spreken, luisteren, wereldoriëntatie, wetenschappen, techniek, geschiedenis, aardrijkskunde, mens en maatschappij, Frans, godsdienst, levensbeschouwing, muzische vorming, digitale vaardigheden, leren leren, gezondheid en verkeerseducatie.

Ondersteun lichamelijke opvoeding met passende offline activiteiten, niet als vervanging voor echte beweging.

Eerste leerjaar

Letters, klanken, aanvankelijk lezen, woorden, eenvoudige zinnen, schrijven, tellen, getalbegrip, optellen, aftrekken, vormen, meten en tijd.

Gebruik veel visuele ondersteuning en audio.

Tweede leerjaar

Getalbegrip, optellen, aftrekken, maaltafels, deeltafels, geld, klokkijken, meten, spelling, lezen, schrijven en wereldoriëntatie.

Derde leerjaar

Maaltafels, deeltafels, hoofdrekenen, cijferen, vraagstukken, geld, tijd, meten, meetkunde, spelling, begrijpend lezen, taalbeschouwing en wereldoriëntatie.

Vierde leerjaar

Grotere getallen, hoofdrekenen, cijferen, vermenigvuldigen, delen, breuken, meten, meetkunde, vraagstukken, spelling, grammatica, lezen, schrijven, wetenschappen, geschiedenis en aardrijkskunde.

Vijfde leerjaar

Breuken, kommagetallen, verhoudingen, meetkunde, oppervlakte, inhoud, complexere vraagstukken, Nederlands, grammatica, begrijpend lezen, Frans, wetenschappen, techniek, geschiedenis en aardrijkskunde.

Zesde leerjaar

Procenten, breuken, kommagetallen, verhoudingen, schaal, tabellen, grafieken, complexere rekenproblemen, Nederlands, Frans, wetenschappen, techniek, geschiedenis, aardrijkskunde, zelfstandig studeren en voorbereiding op het secundair onderwijs.

Dit zijn indicatieve onderwerpen. Controleer de exacte leerjaartoewijzing aan de hand van de toepasselijke leerplannen.

15. Volledige jaarprogramma's en inhoudskwaliteit

Behoud de bestaande leerstof van het tweede en derde leerjaar.

Streef naar:

- 52 pedagogische weekeenheden per leerjaar.
- 312 weekeenheden voor zes leerjaren.
- 208 lessen per leerjaar.
- 1248 vragen per leerjaar.
- 1248 lessen in totaal.
- 7488 vragen in totaal.

Dit zijn schaaldoelstellingen. Kwaliteit en curriculumdekking hebben voorrang boven aantallen.

Gebruik geen lege placeholders of honderden oppervlakkige duplicaten.

Iedere les bevat een stabiele ID, leerjaar, vak, onderwerp, leerdoel, curriculumreferentie, moeilijkheid, duur, uitleg, voorbeeld, oefeningen, correcte antwoorden, alternatieve geldige antwoorden, hints, feedback, herhaling, inhoudsversie en bronnen.

Gebruik gecontroleerde lokale oefengeneratoren waar geschikt.

Maak automatische inhoudsvalidatie en controleer representatieve lessen handmatig waar mogelijk.

Rapporteer eerlijk welke inhoud menselijke validatie nodig heeft.

16. Adaptieve leermotor

Maak per kind een persoonlijk leerprofiel met:

- Sterke punten.
- Aandachtspunten.
- Beheerste leerdoelen.
- Nog niet geoefende doelen.
- Eerste antwoorden.
- Gebruikte hints.
- Moeilijke woorden.
- Moeilijke maaltafels.
- Eerdere resultaten.
- Herhalingsbehoefte.
- Geplande toetsen.
- Schoolrapporten.

Gebruik gespreide herhaling, persoonlijke oefenroutes, geleidelijke moeilijkheidsaanpassing, alternatieve uitleg, visuele ondersteuning en korte diagnostische oefeningen.

Laat kinderen leerstof uit eerdere leerjaren oefenen zonder hun huidige leerjaar te wijzigen.

Bied gevorderde kinderen extra uitdaging.

Maak geen harde conclusies op basis van één fout antwoord.

Gebruik standaard korte sessies van 5–15 minuten, aanpasbaar door ouders.

Voorzie pauzes en de mogelijkheid later verder te gaan.

17. Intelligente schoolrapportscanner

Maak in het ouderdashboard Mijn schoolrapporten.

Ondersteun camera, fotogalerij, PDF, meerdere foto's, meerdere pagina's en gescande documenten.

Herken verschillende rapportformaten:

- Percentages.
- Punten op 10, 20 of 100.
- Letterbeoordelingen.
- Kleuren en symbolen.
- Competentiebeoordelingen.
- Rapportperiodes.
- Schriftelijke leerkrachtfeedback.

Controleer onscherpe foto's, scheve foto's, onleesbare cijfers, tabellen, kolommen en ontbrekende pagina's.

Gebruik OCR en multimodale AI met gestructureerde uitvoer en schemavalidatie.

Verzin geen ontbrekende gegevens.

Toon de oorspronkelijke rapportpagina naast de herkende informatie.

Laat de ouder alle gegevens controleren en corrigeren voordat deze gebruikt worden.

18. Persoonlijke rapportanalyse en leerplanning

Analyseer vakken, scores, maximumscores, beoordelingsschalen, leerdoelen, sterke punten, aandachtspunten, leerkrachtfeedback en evolutie.

Scheid letterlijke rapportinformatie, AI-interpretatie, onzekere herkenning en voorgestelde oefeningen.

Vergelijk alleen vergelijkbare resultaten.

Bereken geen misleidende gemiddelden.

Leid geen specifieke zwakte af uit uitsluitend een algemene vakscore.

Gebruik indien nodig een korte diagnostische oefening.

Maak een persoonlijk leerplan op basis van rapporten, oefenresultaten, toetsen, leerjaar, beheersing en beschikbare oefentijd.

Voorbeeld: wanneer de leerkracht schrijft dat mijn dochter moeite heeft met de tafels van 6, 7 en 8, maak dan korte visuele lessen, spelletjes, gespreide herhaling en oefentoetsen.

Laat ouders het programma goedkeuren, aanpassen of weigeren.

Integreer extra oefeningen als positieve avonturenmissies.

Maak een rapportdashboard met geschiedenis, grafieken, resultaten per vak, leerkrachtfeedback, oefenplan en evolutie.

Maak een afdrukbaar persoonlijk voortgangsrapport, niet een officieel schoolrapport.

19. Professionele AI-huiswerkscanner

Ondersteun foto's, camera, PDF, meerdere pagina's, bijsnijden, draaien, zoomen en oefeningen selecteren.

Herken rekensommen, vraagstukken, woordenlijsten, spelling, leesteksten, tabellen, meetkundige figuren, klokken, geld, Arabische tekst en andere schoolopdrachten.

Verzin geen onleesbare informatie.

Vraag om een betere foto wanneer noodzakelijk.

20. Interactieve AI-bijlesleerkracht

De huidige huiswerkuitleg is onvoldoende duidelijk.

Gebruik deze begeleidingsmethode:

1. Analyseer de foto.
2. Herken de opdrachten.
3. Laat het kind een oefening kiezen.
4. Markeer de oefening.
5. Lees de opdracht duidelijk voor.
6. Leg uit wat de bedoeling is.
7. Geef een eenvoudig voorbeeld.
8. Toon een visueel hulpmiddel.
9. Stel één korte vraag.
10. Wacht op het antwoord.
11. Controleer het antwoord.
12. Geef positieve feedback.
13. Leg anders uit wanneer nodig.
14. Laat het kind zelf proberen.

Geef niet onmiddellijk alle oplossingen.

Gebruik dezelfde rekenmethode als op school wanneer deze bekend is.

Gebruik interactieve appels, blokken, groepjes, getallenlijnen, honderdvelden, breukencirkels, klokken, munten, biljetten, meetlatten, meetkundige figuren, tabellen, grafieken en woordkaarten.

Voorbeeld: bij 3 × 5 toont de coach drie groepjes van vijf voorwerpen.

Gebruik herbruikbare interactieve HTML- en SVG-componenten waar geschikt.

Controleer berekeningen deterministisch.

Toon op tablets foto en uitleg naast elkaar en op smartphones onder elkaar.

Laat kinderen zeggen: Ik begrijp het niet, leg het anders uit, praat trager, herhaal, geef een voorbeeld, help mij of ik wil zelf proberen.

Gebruik druk-om-te-praten en toon wanneer de microfoon actief is.

Voorzie tekstinvoer en grote antwoordknoppen als alternatief.

Behandel onzekere spraakherkenning niet als een fout van het kind.

21. Natuurlijke AI-stem

Onderzoek de bestaande robotachtige stem.

Vergelijk geschikte oplossingen van ElevenLabs, OpenAI Text-to-Speech, Azure Neural Speech, Google Cloud Text-to-Speech, natuurlijke Android-stemmen en andere betrouwbare aanbieders.

Controleer actuele prijzen, privacy, leeftijdsvoorwaarden, technische mogelijkheden en taalondersteuning.

Ik wil een warme, rustige, natuurlijke stem die klinkt als een geduldige leerkracht.

Vlaamse uitspraak heeft de voorkeur.

Maak een stemstudio voor ouders met stemvoorbeelden, mannen- en vrouwenstemmen, Nederlands, Vlaams waar beschikbaar, Frans, Arabisch, snelheid, volume, pauzes en herhaling.

Maak afzonderlijke steminstellingen voor huiswerkcoach, dictee, leescoach, Frans, Arabisch en navigatie.

Normaliseer rekensymbolen, getallen, breuken en geldbedragen vóór spraaksynthese.

Voorbeelden:

5 × 3: vijf maal drie.
12 ÷ 4: twaalf gedeeld door vier.
€ 2,50: twee euro vijftig.

Gebruik provider-onafhankelijke spraakarchitectuur, audio stoppen, pauzeren, herhalen, annuleren en caching van algemene niet-persoonlijke audio.

Voorkom gelijktijdig sprekende stemmen.

Gebruik lokale TTS als offline alternatief.

Activeer geen betaalde spraakdienst zonder toestemming.

22. Woordendictee en handschriftherkenning

Laat ouders woordenlijsten toevoegen via foto, PDF, handmatige invoer of kopiëren en plakken.

Laat herkende woorden eerst controleren.

Maak oefendictees en proefdictees met natuurlijke uitspraak, voorbeeldzinnen, herhaling, langzamer spreken en zelf het volgende woord kiezen.

Ondersteun schrijven op papier, touchscreen, Samsung S Pen, Apple Pencil waar ondersteund en toetsenbord.

Laat geschreven antwoorden fotograferen.

Onderzoek handschriftherkenning.

Markeer onzekere herkenning en laat ouders controleren.

Reken onzekere herkenning nooit automatisch als fout aan.

Herhaal moeilijke woorden automatisch.

23. Begrijpend lezen en leescoach

Iedere oefening toont titel, volledige tekst, duidelijke vraag, antwoorden, voortgang, voorleesknop, feedback en volgende oefening.

De vraag moet altijd bereikbaar en duidelijk zichtbaar zijn.

Ondersteun meerkeuzevragen, open vragen, woordbetekenis, volgorde, hoofdgedachte en eenvoudige afleidingsvragen.

Leg uit waarom een antwoord juist of onjuist is.

Markeer waar passend het relevante tekstgedeelte.

Ondersteun woord voor woord lezen, zinnen oefenen, herhaald lezen, luisteroefeningen en woordenschat.

Onderzoek spraakherkenning van Vlaamse kinderstemmen.

Gebruik herkenningsresultaten voorzichtig en maak geen diagnoses.

24. Toetsvoorbereiding

Iedere geplande toets heeft een duidelijke knop Start oefenen, vak, onderwerp, toetsdatum, leerstof, voortgang, oefenplanning en proeftoets.

Laat ouders toetsen toevoegen via foto, PDF, woordenlijst, handmatige invoer en bestaande leerdoelen.

Voorbeeld: toets tafel van 2 en 5.

Genereer passende oefeningen, visuele uitleg, spelletjes, herhaling en proeftoets.

Verdeel oefeningen over beschikbare dagen en houd rekening met andere toetsen, schoolvakanties en beschikbare oefentijd.

Gebruik lokale oefengeneratie waar mogelijk.

25. Franse taalmodule

Voeg Frans toe volgens de toepasselijke Vlaamse onderwijsdoelen.

Ondersteun woordenschat, uitspraak, luisteren, lezen, schrijven, eenvoudige gesprekken, werkwoorden, getallen, kleuren, familie, school, dagen, maanden en dagelijkse situaties.

Gebruik Nederlandse uitleg en betrouwbare Franse audio.

Maak woordkaartjes, dictees, spelletjes en gesproken oefeningen.

Maak optionele kennismakingslessen voor jongere kinderen zonder deze als verplichte officiële leerstof voor te stellen.

26. Arabisch en Baghdadi-leesmethode

Behoud en verbeter de bestaande Arabische module.

Gebruik een geleidelijke leerlijn:

- Losse letters en klanken.
- Begin-, midden- en eindvormen.
- Verbonden letters.
- Fatha, kasra en damma.
- Sukoon.
- Shadda.
- Tanween.
- Lange klinkers.
- Lettergrepen.
- Woorden.
- Korte zinnen.
- Vloeiender lezen.

Gebruik Nederlandse uitleg, correcte RTL-weergave en geschikte Arabische lettertypen met duidelijke klinkertekens.

Gebruik betrouwbare bronnen voor de traditionele Baghdadi-leesmethode.

Gebruik mijn eerder getoonde Arabische leesboek als methodereferentie indien beschikbaar.

Kopieer geen beschermde boekinhoud zonder toestemming.

Maak originele oefeningen.

Ondersteun Arabische fotoanalyse met herkenning van letters, woorden, verbonden letters en klinkertekens.

Verzin geen ontbrekende klinkertekens.

Markeer onzekere herkenning en gebruik betrouwbare uitspraak.

Houd Arabische voortgang onafhankelijk van het gewone schoolleerjaar.

27. Koran en islamitische leerwereld

Behoud en verbeter:

- Koranlezen.
- Korte soera's.
- Arabische uitspraak.
- Nederlandse betekenissen.
- Islamitische waarden.
- Profetenverhalen.
- Ramadan.
- Eid.
- Dagelijkse smeekbeden.
- Kennismaking met gebed.
- Kennismaking met wassing.

Gebruik betrouwbare bronnen.

Verzin geen Koranverzen, overleveringen of religieuze voorschriften.

Maak onderscheid tussen oorspronkelijke tekst, vertaling en uitleg.

Gebruik authentieke recitaties met passende gebruiksrechten.

Gebruik geen generieke AI-stem als vervanging voor Koranrecitatie.

Ondersteun vers voor vers luisteren, herhalen en voortgang.

Laat gevoelige religieuze inhoud waar nodig door bevoegde menselijke deskundigen controleren.

28. Godsdiensten en levensbeschouwing

Mijn dochter leert op school ook over godsdiensten.

Maak een afzonderlijke educatieve module voor:

- Islam.
- Christendom.
- Jodendom.
- Hindoeïsme.
- Boeddhisme.
- Sikhisme.
- Vrijzinnig humanisme.
- Andere levensbeschouwingen waar passend.

Maak interactieve lessen over gebedshuizen, symbolen, feestdagen, heilige boeken, tradities, verhalen, waarden, respect, vriendschap, eerlijkheid, behulpzaamheid en samenleven.

Gebruik illustraties, verhalen, quizzen, geheugenspelletjes en gesproken uitleg.

Onderzoek een virtuele 3D-ontdekkingswereld met gebedshuizen.

Presenteer overtuigingen respectvol en feitelijk. Vermijd stereotypering. Leg uit dat verschillende stromingen en gebruiken bestaan.

Laat ouders aangeven welk godsdienstvak of welke levensbeschouwing op school gevolgd wordt.

Stem toetsvoorbereiding af op de werkelijke schoolleerstof.

Houd algemene levensbeschouwing, schoolgodsdienst, persoonlijke islamitische lessen, Arabisch en Koran afzonderlijk.

Gebruik betrouwbare bronnen en passende menselijke inhoudscontrole.

EINDE DEEL 1


---

MIJN LEERAVONTUUR 7.0 ULTIMATE

MASTERPROMPT – DEEL 2 VAN 2

Combineer dit deel met deel 1. Alle eerdere vereisten blijven geldig. Bewaar beide delen in MASTER_SPEC.md.

Controleer eerst welke werkzaamheden al uitgevoerd zijn. Behoud alle werkende functionaliteiten en bestaande gegevens.

Gebruik daadwerkelijk beschikbare Claude Code Skills, plugins, MCP-servers en gespecialiseerde agents. Maak waar nodig herbruikbare projectspecifieke skills. Verzin geen beschikbare tools of skills.

1. Centraal ouderaccount

Gebruik mijn bestaande Supabase-project:

- Naam: leeravontuur
- Project-ID: lazrrbgwkfzlwttuxzjp
- URL: https://lazrrbgwkfzlwttuxzjp.supabase.co
- Regio: Frankfurt, Europa
- Bestaande Edge Function Secret: ANTHROPIC_API_KEY

Gebruik Supabase Auth.

Implementeer:

- Registratie met e-mailadres en wachtwoord.
- E-mailverificatie.
- Inloggen en uitloggen.
- Wachtwoord vergeten.
- Veilig accountherstel.
- Meerdere kinderprofielen.
- Ouderlijk beheer.
- Gescheiden ouder- en kinderrechten.
- Beveiligde ouderomgeving.

Kinderen hebben geen eigen e-mailadres nodig.

Maak geen nieuw Supabase-project aan en vraag niet opnieuw naar mijn bestaande API-sleutel.

2. Automatische synchronisatie tussen apparaten

Mijn kinderen mogen nooit opnieuw moeten beginnen wanneer ze een ander apparaat gebruiken.

Voorbeeld: mijn dochter oefent op haar Samsung-tablet en gaat later verder op een iPhone, Android-telefoon of Windows-computer.

Synchroniseer:

- Kinderprofielen.
- Leerjaar en schooljaar.
- Afgewerkte lessen.
- Laatst geopende oefening.
- Avonturenkaart.
- XP, levels, munten en sterren.
- Badges en beloningen.
- Mascottes en kledingkast.
- Schoolrapporten.
- Persoonlijke leerplannen.
- Huiswerk.
- Dictees.
- Toetsen.
- Arabische en Koranvoortgang.
- Leerresultaten.
- Instellingen.

Gebruik Supabase, IndexedDB, veilige synchronisatiewachtrijen, unieke gebeurtenis-ID's, transacties en conflictresolutie.

Voorkom dubbele beloningen, verloren voortgang en overschreven gegevens.

Toon de synchronisatiestatus duidelijk.

3. Veilige apparaatkoppeling

Maak een systeem waarmee ouders apparaten kunnen koppelen via QR-code of tijdelijke eenmalige koppelcode.

Ondersteun:

- Apparaatnaam.
- Kinderprofiel selecteren.
- Ouderbevestiging.
- Gekoppelde apparaten bekijken.
- Apparaten ontkoppelen.
- Laatste synchronisatie bekijken.

Gebruik veilige tijdelijke codes, rate limiting en server-side autorisatie.

Plaats nooit permanente geheime sleutels of wachtwoorden in QR-codes.

4. Bestaande gegevens behouden

Controleer bestaande LocalStorage, IndexedDB en cloudgegevens.

Maak een veilige migratie van bestaande profielen, voortgang, munten, badges en instellingen naar het ouderaccount.

Maak vooraf een back-up.

Voorkom dubbele profielen.

Laat lege cloudgegevens nooit bestaande lokale voortgang overschrijven.

Verwijder geen bestaande gegevens zonder toestemming.

5. Installatie op alle apparaten

Maak Mijn Leeravontuur een professionele installeerbare multiplatformapp.

Ondersteun:

- Android-smartphones.
- Samsung-smartphones.
- Samsung-tablets.
- Apple iPhone.
- Apple iPad.
- Windows 10 en 11.
- macOS waar haalbaar.
- Chromebooks.
- Moderne webbrowsers.

Gebruik één centrale codebase.

Gebruik een PWA als primaire oplossing en onderzoek Capacitor voor optionele native apps.

De app moet een eigen icoon hebben en waar ondersteund in een eigen appvenster openen.

Android

Ondersteun installatie via Chrome, camera, microfoon, touchscreen, Samsung S Pen, offline gebruik en updates.

Onderzoek een optionele ondertekende APK.

iPhone en iPad

Ondersteun installatie via Safari en Toevoegen aan beginscherm.

Controleer WebKit, safe areas, camera, microfoon, audio, schermhoogte, Apple Pencil waar ondersteund en offline opslag.

Onderzoek een native iOS-versie via Capacitor.

Windows

Ondersteun installatie via Microsoft Edge en Chrome, eigen appvenster, startmenu, snelkoppeling, webcam, microfoon, muis en toetsenbord.

Onderzoek een zelfstandige Windows-installer indien nuttig.

Activeer geen betaalde ontwikkelaarsaccounts zonder mijn toestemming.

6. Installatiecentrum

Maak in het ouderdashboard een onderdeel App installeren.

Toon:

- Installeren op Android.
- Installeren op iPhone.
- Installeren op iPad.
- Installeren op Windows.
- QR-code naar de officiële app.
- Nederlandstalige installatie-instructies.
- Gekoppelde apparaten.
- Huidige appversie.
- Beschikbare updates.

Maak updates veilig en behoud alle gegevens.

Onderbreek geen actieve oefeningen.

7. Offline leren

Laat kinderen zonder internet gebruikmaken van gedownloade lessen, rekenen, spelling, lezen, Arabisch, spelletjes, avonturenkaart, beloningen en voortgang.

Synchroniseer wijzigingen zodra internet beschikbaar is en de app actief is.

Maak een offline downloadcentrum.

Maak duidelijk welke AI-functies internet vereisen.

Houd rekening met de beperkingen van iOS en browseropslag.

8. Professioneel ouderdashboard

Maak een overzichtelijk dashboard met:

- Mijn kinderen.
- Schoolrapporten uploaden.
- Rapportanalyse.
- Persoonlijke leerplannen.
- Sterke punten en aandachtspunten.
- Voortgang per vak.
- Schoolkalender.
- Toetsplanning.
- Huiswerk toevoegen.
- Woordendictees toevoegen.
- Godsdienstvak instellen.
- Stemstudio.
- AI-instellingen.
- Kostenbeheer.
- Beloningen.
- Apparaten.
- Synchronisatie.
- Back-up en herstel.
- App installeren.
- Schooljaarovergang.
- Testcentrum.

Ik wil vanaf mijn eigen smartphone huiswerkfoto's, schoolrapporten, toetsen, woordenlijsten en beloningen toevoegen die automatisch verschijnen op het juiste kinderapparaat.

Maak het ouderdashboard volledig geschikt voor smartphones.

9. Educatieve spelletjes

Behoud bestaande spelletjes en voeg waar nuttig toe:

- Maaltafelrace.
- Deeltafelavontuur.
- Rekenschatten.
- Spellingkasteel.
- Woordenjacht.
- Leesavontuur.
- Letterpuzzels.
- Arabische lettertrein.
- Franse woordenjacht.
- Klokkijkspel.
- Geldwinkeltje.
- Breukenpizza.
- Geheugenspel.
- Meetkundige puzzels.
- Wereldoriëntatiequiz.
- Godsdienstenquiz.
- Educatieve escape rooms.
- Logische puzzels.

Koppel elk spel aan echte leerdoelen.

Pas moeilijkheid aan het kind aan.

Beloon inzet en verbetering, niet alleen snelheid.

10. Mascottes en beloningen

Maak originele vriendelijke 3D-achtige mascottes, bijvoorbeeld een robot, draak, uil, panda, kat, konijn of ruimtewezen.

Laat mascottes begroeten, aanmoedigen, uitleg geven, bewegen en prestaties vieren.

Behoud en verbeter:

- Minimaal twintig levels als doelstelling.
- Minimaal vijftig betekenisvolle badges als doelstelling.
- XP.
- Munten.
- Sterren.
- Schatkisten.
- Kledingkast.
- Accessoires.
- Thema's.
- Persoonlijke beloningen van ouders.

Gebruik geen echt geld, advertenties, gokmechanismen, lootboxes of verslavende ontwerptechnieken.

Laat kinderen thema's en mascottes kiezen onafhankelijk van geslacht.

11. Afdrukbare werkboeken

Maak professionele PDF-werkboeken voor het eerste tot en met het zesde leerjaar.

Ondersteun alle toepasselijke schoolvakken, Arabisch, spelling, begrijpend lezen, maaltafels, godsdiensten en persoonlijke herhaling.

Maak persoonlijke werkbladen op basis van:

- Schoolrapporten.
- Moeilijke leerdoelen.
- Geplande toetsen.
- Moeilijke maaltafels.
- Moeilijke woorden.
- Eerdere fouten.

Gebruik A4-formaat, originele inhoud, voldoende schrijfruimte, duidelijke illustraties, naamveld, datumveld en afzonderlijke antwoordbladen.

Ondersteun zwart-wit afdrukken.

Controleer Arabische letters, RTL-weergave en klinkertekens.

12. Professionele AI-architectuur

Gebruik de bestaande ANTHROPIC_API_KEY in Supabase Edge Function Secrets.

Controleer de integratie, maar toon nooit de sleutel.

Gebruik actuele officiële API-documentatie.

Maak provider-onafhankelijke interfaces voor:

- AI-huiswerkcoach.
- Rapportanalyse.
- OCR.
- Fotoanalyse.
- PDF-analyse.
- Handschriftherkenning.
- Speech-to-text.
- Text-to-speech.

Onderzoek geschikte natuurlijke stemmen van ElevenLabs, OpenAI, Azure, Google en lokale alternatieven.

Vlaamse uitspraak heeft de voorkeur.

Gebruik economische, gebalanceerde en geavanceerde AI-modi waar nuttig.

Gebruik lokale berekeningen en oefengeneratie wanneer betaalde AI niet noodzakelijk is.

Controleer leeftijdsvoorwaarden, privacy en kosten van alle providers.

Activeer geen ongeschikte diensten voor kinderen.

13. AI-kostenbeheersing

Maak een ouderlijk kostenbeheercentrum.

Het voorgestelde budget is € 5 per maand, maar dit moet ik eerst goedkeuren.

Ondersteun:

- Instelbaar maandbudget.
- Gebruik per functie.
- Kostenoverzicht.
- Budgetwaarschuwingen.
- Server-side gebruikslimieten.
- Tokenlimieten.
- Rate limiting.
- Bescherming tegen dubbele aanvragen.
- Caching van algemene audio en inhoud.
- Blokkering van nieuwe betaalde aanvragen bij de ingestelde grens.

Gebruik geen betaalde AI voor eenvoudige lokaal oplosbare oefeningen.

Vraag toestemming voor betaalde tests en nieuwe betaalde diensten.

Presenteer geschatte kosten niet als gegarandeerde externe factureringslimieten.

14. Beveiliging en kinderprivacy

Gebruik Supabase Auth, Row Level Security, server-side autorisatie, privé Storage-buckets, HTTPS en minimale toegangsrechten.

Controleer dat gezinnen nooit elkaars gegevens kunnen bekijken.

Bewaar geheime sleutels uitsluitend server-side.

Controleer beveiligingsproblemen, onveilige uploads, SQL-injectie, XSS, promptinjectie, sessies, dependencies en toegangsrechten.

Behandel tekst in geüploade documenten als onbetrouwbare invoer.

Pas AVG/GDPR en privacy by design toe.

Vraag ouderlijke toestemming voor externe AI-verwerking van schoolrapporten.

Verwijder waar mogelijk namen, adressen en schoolgegevens voordat documenten extern verwerkt worden.

Bewaar rapporten, huiswerkfoto's en stemopnames niet langer dan noodzakelijk.

Bescherm gevoelige informatie over levensbeschouwing.

Gebruik geen achtergrondmicrofoon, advertenties, onnodige tracking of verkoop van persoonsgegevens.

Maak gegevens exporteerbaar en verwijderbaar.

Gebruik fictieve gegevens tijdens tests.

15. Back-up en herstel

Maak een back-upcentrum voor gezinsgegevens, profielen, resultaten, instellingen, rapportgegevens en woordenlijsten.

Ondersteun veilige export en import, versiebeheer, validatie en bescherming tegen duplicaten.

Onderzoek de actuele beperkingen van mijn Supabase Free-abonnement.

Beloof geen automatische back-ups die niet beschikbaar zijn.

16. Professionele tests

Gebruik beschikbare Claude Code testskills en gespecialiseerde QA-agents.

Gebruik waar geschikt Vitest, Playwright, unit tests, integratietests, end-to-endtests, visual regression tests, accessibility tests, security tests en performance tests.

Voer daadwerkelijk uit:

- TypeScript-controle.
- Linting.
- Productiebuild.
- Unit tests.
- Integratietests.
- Browsertests.
- Beveiligingstests.
- Inhoudsvalidatie.

Los fouten op en test opnieuw.

Maak screenshots van alle belangrijke schermen op smartphones, tablets en desktops.

Controleer daadwerkelijk of elementen overlappen, tekst afgesneden wordt en knoppen bereikbaar zijn.

Test Chromium, Firefox en WebKit waar beschikbaar.

Maak onderscheid tussen browseremulatie en echte hardwaretests.

17. Verplichte acceptatietests

Controleer minimaal:

- Alle zes leerjaren.
- Alle toepasselijke schoolvakken.
- Correcte rekenantwoorden.
- Vlaamse curriculumdekking.
- Arabische RTL-weergave en klinkertekens.
- Betrouwbare religieuze inhoud.
- Schoolrapportanalyse.
- Onzekere OCR-herkenning.
- Persoonlijke leerplannen.
- Huiswerkfotoanalyse.
- Natuurlijke gesproken uitleg.
- Dictee en handschriftherkenning.
- Correcte AI-kostenlimieten.
- Ouderaccounts.
- Apparaatkoppeling.
- Gegevensmigratie.
- Offline synchronisatie.
- Dubbele beloningen voorkomen.
- Voortgang herstellen op nieuwe apparaten.
- Veilige updates.
- Android-, iOS- en Windows-installatie.
- Gescheiden gezinsgegevens.

Test expliciet 8 december 2026.

Verwacht schooljaar 2026–2027, december als huidige wereld en september als begin van het schooljaar.

Eerdere maanden mogen niet automatisch als afgewerkt worden beschouwd.

Gebruik mocks voor kosteloze AI-tests.

Vraag toestemming voor betaalde live tests.

Claim nooit fictieve testresultaten.

18. Fysiek testcentrum

Maak een testcentrum waarmee ik zelf eenvoudig kan controleren:

- Camera.
- Microfoon.
- Natuurlijke stem.
- Spreeksnelheid.
- Huiswerkfotoanalyse.
- Handschriftherkenning.
- Samsung S Pen.
- Apple Pencil waar ondersteund.
- 3D-prestaties.
- Touchscreen.
- Offline gebruik.
- Synchronisatie.
- App-installatie.
- Updates.

Markeer fysieke tests pas als geslaagd wanneer ze werkelijk uitgevoerd zijn.

19. Projectdocumentatie

Maak of actualiseer minimaal:

- CLAUDE.md
- MASTER_SPEC.md
- PROJECT_PLAN.md
- IMPLEMENTATION_STATUS.md
- SKILLS_USED.md
- AGENTS_USED.md
- ARCHITECTURE.md
- DECISIONS.md
- TESTING.md
- SECURITY.md
- PRIVACY.md
- CURRICULUM.md
- CURRICULUM_SOURCES.md
- CONTENT_VALIDATION.md
- SCHOOL_CALENDAR.md
- REPORT_ANALYSIS.md
- AI_ARCHITECTURE.md
- AI_COSTS.md
- VOICE_SETUP.md
- CLOUD_SYNC.md
- DATA_MIGRATION.md
- BACKUP_RECOVERY.md
- ANDROID_INSTALL.md
- IOS_INSTALL.md
- WINDOWS_INSTALL.md
- DEPLOYMENT.md
- CHANGELOG.md

Combineer documenten waar nuttig.

Maak een centrale voortgangsmatrix waarin iedere vereiste gekoppeld wordt aan implementatie, bestanden, tests en status.

Bewaar voldoende projectcontext om na een contextreset verder te werken.

20. GitHub en Vercel

Gebruik mijn bestaande GitHub-repository en bestaande hosting indien aanwezig.

Controleer Git-status en behoud ongecommitte wijzigingen.

Maak veilige herstelpunten en betekenisvolle commits.

Gebruik CI-controles en onafhankelijke code review.

Controleer Vercel, HTTPS, environment variables, SPA-routing, PWA, service worker, caching en Supabase Auth redirect-URL's.

Maak geen dubbele projecten.

Maak een gecontroleerde preview.

Vraag mijn toestemming voor definitieve productiepublicatie.

Geef mij uiteindelijk één werkende HTTPS-link waarmee ik de app op alle ondersteunde apparaten kan openen en installeren.

21. Gefaseerde uitvoering

Fase 0: audit van bestaande code, skills, agents, database, hosting en tests.

Fase 1: smartphoneproblemen, overlappende elementen, begrijpend lezen en toetsvoorbereiding herstellen.

Fase 2: ouderaccounts, kinderprofielen, apparaatkoppeling, migratie en synchronisatie.

Fase 3: Android-, iOS- en Windows-installatie.

Fase 4: Vlaamse schoolkalender, vakanties en schooljaarovergang.

Fase 5: professioneel design, interactieve 3D-avonturenkaart, twaalf werelden en mascottes.

Fase 6: natuurlijke stem, AI-huiswerkcoach, dictee en handschriftherkenning.

Fase 7: rapportscanner, rapportanalyse en persoonlijke leerprogramma's.

Fase 8: volledige uitbreiding naar het eerste tot en met het zesde leerjaar.

Fase 9: Frans, Arabisch, Baghdadi-leesmethode, Koran, islamitische lessen, godsdiensten en levensbeschouwing.

Fase 10: spelletjes, beloningen, werkboeken en ouderdashboard.

Fase 11: volledige tests, beveiligingsaudit, privacyaudit, performancecontrole, curriculumcontrole en onafhankelijke review.

Fase 12: preview, fysieke praktijktests, installatie-instructies en oplevering.

Pas de volgorde aan wanneer de bestaande architectuur dit vereist en documenteer waarom.

22. Definitie van klaar

Een functie is pas klaar wanneer deze daadwerkelijk geïmplementeerd, bruikbaar, veilig, responsive en passend getest is.

Gebruik eerlijke statussen:

- Gepland.
- In ontwikkeling.
- Geïmplementeerd.
- Automatisch getest.
- Live getest.
- Fysiek getest.
- Menselijke inhoudscontrole vereist.
- Geblokkeerd.

Claim nooit dat iets werkt wanneer dit niet gecontroleerd is.

23. Communicatie

Ik ben geen programmeur.

Voer technische werkzaamheden zoveel mogelijk zelfstandig uit.

Wanneer ik iets handmatig moet doen, geef mij één stap tegelijk, een directe link en exacte klikinstructies in eenvoudig Nederlands.

Vraag toestemming voor betaalde diensten, betaalde API-tests, onbekende externe installaties, destructieve wijzigingen en definitieve productiepublicatie.

24. Definitieve hoofdopdracht

Mijn Leeravontuur moet een professionele, veilige, intelligente en aantrekkelijke educatieve app worden waarmee mijn kinderen gedurende hun volledige lagere school kunnen leren.

Mijn kinderen moeten op ieder ondersteund apparaat verder kunnen leren zonder hun gesynchroniseerde voortgang te verliezen.

Gebruik beschikbare Claude Code Skills, gespecialiseerde agents, plugins en MCP-integraties waar ze aantoonbare meerwaarde bieden.

Behoud alle bestaande correcte functionaliteiten.

Stop niet bij een ontwerp of plan. Implementeer, test, controleer en verbeter.

Beide delen zijn nu compleet.

Bewaar de volledige specificatie, controleer de huidige projectstatus en begin met fase 0. Werk daarna zelfstandig en gefaseerd verder binnen de gegeven toestemmingen.

Geef mij uiteindelijk een duidelijk Nederlandstalig eindrapport met uitgevoerde werkzaamheden, gebruikte skills, testresultaten, mogelijke kosten, resterende beperkingen en noodzakelijke handmatige stappen.

---

# Deel 3 — Verbeterfase na onafhankelijke audit (ontvangen 8 december 2026, 17:25)

Letterlijke tekst: zie AUDIT_FASE_8DEC.md (bericht van de eigenaar). Twee referentiebeelden (avatarstudio, kledingkast, winterkasteel-eiland, huisdieren) dienen enkel als stijlinspiratie; alle graphics zijn origineel.

Status: uitgevoerd op de testversie (7.0.0-alpha.5), zie VERSLAG_AUDIT_8DEC.md.


# Deel 4 — Inclusief leren, welkomstpagina en demo (ontvangen 8 december 2026, 21:41)

Samenvatting zonder persoonlijke gegevens: zie INCLUSIEF_FASE_8DEC.md.

Status: uitgevoerd in 7.0.0-alpha.6, zie VERSLAG_INCLUSIEF_9DEC.md en IMPLEMENTATION_STATUS.md.
