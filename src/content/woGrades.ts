// Fase 8: wereldoriëntatie voor het 1ste, 4de, 5de en 6de leerjaar.
// Zelf samengestelde, feitelijk eenvoudige vragen (natuur, ruimte, tijd,
// maatschappij, techniek; geen religie). Afleiders zijn zeker fout, want elk feit
// wordt ook als "klopt dit?" gebruikt. Status: automatisch gevalideerd, nog niet
// nagekeken door een leerkracht (zie CURRICULUM.md).
import type { Grade, Question } from '../domain/types';
import { pick, type Rand } from '../domain/rng';
import { choice } from './helpers';
import { WO_FACTS, type WoTopic } from './woData';

export interface GradeFact { q: string; a: string; w: string[]; e?: string; x: string; g: 1 | 4 | 5 | 6 }

export const WO_FACTS_GRADES: Record<WoTopic, GradeFact[]> = {
  dieren: [
    { q: 'Welk dier zegt "boe"?', a: 'koe', w: ['kat', 'eend', 'hond'], e: '🐄', x: 'Een koe zegt "boe".', g: 1 },
    { q: 'Welk dier kan vliegen?', a: 'vogel', w: ['vis', 'koe', 'varken'], e: '🐦', x: 'Vogels vliegen met hun vleugels.', g: 1 },
    { q: 'Waar woont een vis?', a: 'in het water', w: ['in een boom', 'in een nest', 'in een stal'], e: '🐟', x: 'Een vis woont in het water.', g: 1 },
    { q: 'Hoeveel poten heeft een hond?', a: '4', w: ['2', '6', '8'], e: '🐕', x: 'Een hond heeft 4 poten.', g: 1 },
    { q: 'Welk dier heeft een slurf?', a: 'olifant', w: ['giraf', 'leeuw', 'zebra'], e: '🐘', x: 'Een olifant heeft een lange slurf.', g: 1 },
    { q: 'Wat komt er uit een kippenei?', a: 'een kuiken', w: ['een kalf', 'een veulen', 'een lam'], e: '🐣', x: 'Uit een kippenei komt een kuiken.', g: 1 },
    { q: 'Welk dier is een amfibie?', a: 'kikker', w: ['hagedis', 'slang', 'schildpad'], e: '🐸', x: 'Een kikker is een amfibie: hij leeft in het water en op het land. Hagedis, slang en schildpad zijn reptielen.', g: 4 },
    { q: 'Welk dier is een reptiel?', a: 'krokodil', w: ['kikker', 'salamander', 'dolfijn'], e: '🐊', x: 'Een krokodil is een reptiel met schubben.', g: 4 },
    { q: 'Hoe noem je dieren met een ruggengraat?', a: 'gewervelde dieren', w: ['ongewervelde dieren', 'insecten', 'weekdieren'], e: '🦴', x: 'Dieren met een ruggengraat zijn gewervelde dieren.', g: 4 },
    { q: 'Wat maken planten met behulp van zonlicht?', a: 'voedsel en zuurstof', w: ['steen', 'plastic', 'zout'], e: '🌿', x: 'Met zonlicht, water en koolstofdioxide maken planten voedsel (suikers) en zuurstof.', g: 4 },
    { q: 'Hoe heet het proces waarbij planten met licht hun voedsel maken?', a: 'fotosynthese', w: ['verdamping', 'vertering', 'bestuiving'], e: '🌱', x: 'Fotosynthese: planten maken voedsel met licht.', g: 5 },
    { q: 'Wat toont een voedselketen?', a: 'wie wie eet in de natuur', w: ['een rij winkels', 'hoe een ketting gemaakt wordt', 'waar planten slapen'], e: '🦊', x: 'Een voedselketen toont wie wie eet, bijvoorbeeld gras → konijn → vos.', g: 5 },
    { q: 'Welk dier is een alleseter?', a: 'varken', w: ['koe', 'konijn', 'paard'], e: '🐖', x: 'Een varken eet planten én dieren. Koe, konijn en paard zijn planteneters.', g: 5 },
    { q: 'Hoe heten organismen die dode resten afbreken, zoals schimmels?', a: 'afbrekers', w: ['producenten', 'roofdieren', 'bestuivers'], e: '🍄', x: 'Afbrekers, zoals schimmels en bacteriën, breken dode resten af.', g: 6 },
    { q: 'Waarmee ademt een walvis?', a: 'longen', w: ['kieuwen', 'vinnen', 'schubben'], e: '🐋', x: 'Een walvis is een zoogdier en ademt met longen.', g: 6 },
    { q: 'Wat is een kenmerk van zoogdieren?', a: 'de jongen drinken melk bij de moeder', w: ['ze hebben veren', 'ze ademen met kieuwen', 'ze hebben allemaal schubben'], e: '🐄', x: 'Zoogdieren zogen hun jongen: de jongen drinken melk.', g: 6 }
  ],
  natuur: [
    { q: 'Waar gooi je een papiertje?', a: 'in de vuilnisbak', w: ['op de grond', 'in de vijver', 'in de struiken'], e: '🗑️', x: 'Afval hoort in de vuilnisbak.', g: 1 },
    { q: 'Wat groeit aan een appelboom?', a: 'appels', w: ['bananen', 'noten', 'druiven'], e: '🍎', x: 'Aan een appelboom groeien appels.', g: 1 },
    { q: 'Wat heeft een bloem nodig om te groeien?', a: 'water en licht', w: ['snoep', 'limonade', 'duisternis'], e: '🌷', x: 'Een plant heeft water en licht nodig.', g: 1 },
    { q: 'Wat valt in de herfst van veel bomen?', a: 'bladeren', w: ['sneeuw', 'stenen', 'ijsjes'], e: '🍂', x: 'In de herfst vallen de bladeren van veel bomen.', g: 1 },
    { q: 'Waar maken veel vogels een nest?', a: 'in een boom', w: ['in de zee', 'in de oven', 'in de rivier'], e: '🪺', x: 'Veel vogels maken hun nest in een boom.', g: 1 },
    { q: 'Wat gebeurt er met water als je het lang kookt?', a: 'het verdampt', w: ['het bevriest', 'het wordt zand', 'het wordt zwaarder'], e: '♨️', x: 'Kokend water verdampt: het wordt waterdamp.', g: 4 },
    { q: 'Bij hoeveel graden Celsius bevriest water?', a: '0 °C', w: ['10 °C', '100 °C', '50 °C'], e: '🧊', x: 'Water bevriest bij 0 °C en kookt bij 100 °C.', g: 4 },
    { q: 'Welke energiebron raakt niet op?', a: 'zonne-energie', w: ['steenkool', 'aardolie', 'aardgas'], e: '☀️', x: 'Zon en wind raken niet op. Steenkool, aardolie en aardgas wel.', g: 4 },
    { q: 'Wat gebeurt er in de waterkringloop?', a: 'water verdampt, vormt wolken en valt terug als neerslag', w: ['water verdwijnt voor altijd', 'water wordt zand', 'wolken worden uit rook gemaakt'], e: '🌧️', x: 'Water verdampt, wordt wolken en valt als regen of sneeuw terug.', g: 5 },
    { q: 'Welk gas maken planten dat wij inademen?', a: 'zuurstof', w: ['koolstofdioxide', 'helium', 'aardgas'], e: '🌳', x: 'Planten maken zuurstof.', g: 5 },
    { q: 'Wat is biodiversiteit?', a: 'de verscheidenheid aan planten en dieren', w: ['één soort boom', 'een soort afval', 'een weerbericht'], e: '🦋', x: 'Biodiversiteit is de rijkdom aan verschillende soorten leven.', g: 5 },
    { q: 'Wat zorgt ervoor dat de aarde opwarmt?', a: 'meer broeikasgassen, zoals CO₂, in de lucht', w: ['meer sneeuw op de bergen', 'meer bomen in het bos', 'de maan die dichterbij komt'], e: '🌍', x: 'Broeikasgassen houden warmte vast. Meer CO₂ in de lucht warmt de aarde op.', g: 6 },
    { q: 'Wat betekent duurzaam leven?', a: 'zo leven dat er ook later genoeg grondstoffen zijn', w: ['zoveel mogelijk nieuwe spullen kopen', 'alles één keer gebruiken', 'zo veel mogelijk energie gebruiken'], e: '♻️', x: 'Duurzaam: zuinig met grondstoffen, zodat ook later iedereen genoeg heeft.', g: 6 }
  ],
  lichaam: [
    { q: 'Waarmee kijk je?', a: 'ogen', w: ['oren', 'neus', 'voeten'], e: '👀', x: 'Je kijkt met je ogen.', g: 1 },
    { q: 'Hoeveel vingers heb je aan één hand?', a: '5', w: ['4', '6', '10'], e: '🖐️', x: 'Aan één hand heb je 5 vingers.', g: 1 },
    { q: 'Waarmee loop je?', a: 'benen', w: ['armen', 'oren', 'haren'], e: '🦵', x: 'Je loopt met je benen.', g: 1 },
    { q: 'Waarmee hoor je muziek?', a: 'oren', w: ['ogen', 'knieën', 'tanden'], e: '👂', x: 'Je hoort met je oren.', g: 1 },
    { q: 'Waar zit je neus?', a: 'in je gezicht', w: ['aan je voet', 'op je rug', 'aan je arm'], e: '👃', x: 'Je neus zit midden in je gezicht.', g: 1 },
    { q: 'Hoeveel botten heeft een volwassen mens ongeveer?', a: 'ongeveer 206', w: ['ongeveer 20', 'ongeveer 1 000', 'ongeveer 50'], e: '🦴', x: 'Een volwassene heeft ongeveer 206 botten.', g: 4 },
    { q: 'Wat beschermt je hersenen?', a: 'de schedel', w: ['de ribben', 'de knieschijf', 'de longen'], e: '🧠', x: 'Je schedel beschermt je hersenen.', g: 4 },
    { q: 'Wat beschermen je ribben?', a: 'je hart en longen', w: ['je voeten', 'je haren', 'je tanden'], e: '🫁', x: 'Je ribben vormen een kooi rond je hart en longen.', g: 4 },
    { q: 'Waar worden voedingsstoffen uit je eten in je bloed opgenomen?', a: 'in de dunne darm', w: ['in de longen', 'in het hart', 'in de botten'], e: '🍽️', x: 'In de dunne darm gaan voedingsstoffen naar je bloed.', g: 5 },
    { q: 'Hoe heten de bloedvaten die bloed van het hart wegbrengen?', a: 'slagaders', w: ['zenuwen', 'pezen', 'spieren'], e: '❤️', x: 'Slagaders brengen bloed van het hart weg, aders brengen het terug.', g: 5 },
    { q: 'Wat doen je longen?', a: 'zuurstof opnemen en koolstofdioxide afgeven', w: ['eten verteren', 'bloed maken', 'geluid horen'], e: '🫁', x: 'Je longen nemen zuurstof op en geven koolstofdioxide af.', g: 5 },
    { q: 'Wat doen je zenuwen?', a: 'berichten doorgeven tussen je hersenen en je lichaam', w: ['eten verteren', 'bloed pompen', 'botten laten groeien'], e: '⚡', x: 'Zenuwen geven signalen door tussen hersenen en lichaam.', g: 6 },
    { q: 'Welk orgaan filtert je bloed en maakt urine?', a: 'de nieren', w: ['de longen', 'het hart', 'de hersenen'], e: '🩺', x: 'Je nieren filteren je bloed en maken urine.', g: 6 },
    { q: 'Wat verbindt spieren met botten?', a: 'pezen', w: ['zenuwen', 'aders', 'haren'], e: '💪', x: 'Pezen verbinden je spieren met je botten.', g: 6 }
  ],
  gezondheid: [
    { q: 'Wat doe je voor het slapengaan?', a: 'tanden poetsen', w: ['snoep eten', 'cola drinken', 'buiten rennen'], e: '🪥', x: 'Voor het slapengaan poets je je tanden.', g: 1 },
    { q: 'Wanneer was je je handen?', a: 'voor het eten', w: ['nooit', 'alleen op zondag', 'alleen in de zomer'], e: '🧼', x: 'Was je handen voor het eten en na het toiletbezoek.', g: 1 },
    { q: 'Wat is gezond om te drinken?', a: 'water', w: ['cola', 'limonade met veel suiker', 'energiedrank'], e: '💧', x: 'Water is de beste dorstlesser.', g: 1 },
    { q: 'Wat is een gezond tussendoortje?', a: 'een appel', w: ['een zak chips', 'een lolly', 'een blik frisdrank'], e: '🍏', x: 'Fruit is een gezond tussendoortje.', g: 1 },
    { q: 'Hoe zorg je goed voor je lichaam?', a: 'genoeg slapen', w: ['de hele nacht gamen', 'niet eten', 'nooit bewegen'], e: '😴', x: 'Genoeg slapen, gezond eten en bewegen zijn goed voor je lichaam.', g: 1 },
    { q: 'Wat drink je het meest volgens de voedingsdriehoek?', a: 'water', w: ['frisdrank', 'fruitsap', 'milkshake'], e: '💧', x: 'Water staat bovenaan in de voedingsdriehoek: daar drink je het meest van.', g: 4 },
    { q: 'Hoeveel uur slaap heeft een kind van 9 jaar ongeveer nodig?', a: '9 tot 12 uur', w: ['3 uur', '5 uur', '20 uur'], e: '🛏️', x: 'Kinderen van 6 tot 12 jaar hebben ongeveer 9 tot 12 uur slaap nodig.', g: 4 },
    { q: 'Waarom is bewegen gezond?', a: 'je hart en spieren worden sterker', w: ['je wordt er altijd ziek van', 'je botten worden zwakker', 'je hart werkt minder goed'], e: '🏃', x: 'Bewegen maakt je hart, spieren en botten sterker.', g: 4 },
    { q: 'Wat zijn vitaminen?', a: 'stoffen die je lichaam in kleine hoeveelheden nodig heeft', w: ['soorten snoep', 'kleine beestjes', 'een soort sport'], e: '🥕', x: 'Vitaminen heb je in kleine hoeveelheden nodig, bijvoorbeeld uit groenten en fruit.', g: 5 },
    { q: 'Waarom smeer je zonnecrème?', a: 'om je huid te beschermen tegen verbranding', w: ['om sneller te zwemmen', 'om warm te blijven', 'om beter te zien'], e: '🧴', x: 'Zonnecrème beschermt je huid tegen zonnebrand.', g: 5 },
    { q: 'Wat doe je eerst bij een kleine brandwonde?', a: 'afkoelen met lauw stromend water', w: ['er boter op smeren', 'er ijsblokjes op leggen', 'er meteen een pleister op plakken'], e: '🚿', x: 'Koel een brandwonde af met lauw stromend water. Bij een grote brandwonde: hulp halen.', g: 6 },
    { q: 'Waarom was je je handen met zeep?', a: 'zeep helpt bacteriën en virussen weg te spoelen', w: ['zeep maakt je handen sterker', 'zeep laat je handen groeien', 'zeep maakt je warm'], e: '🧼', x: 'Met zeep spoel je bacteriën en virussen beter weg.', g: 6 },
    { q: 'Wat is een allergie?', a: 'je lichaam reageert sterk op iets dat meestal onschuldig is', w: ['een soort vitamine', 'een besmettelijke ziekte', 'een gebroken bot'], e: '🤧', x: 'Bij een allergie reageert je lichaam sterk op iets zoals stuifmeel of nootjes.', g: 6 }
  ],
  verkeer: [
    { q: 'Bij welk licht mag je oversteken?', a: 'groen', w: ['rood', 'oranje', 'blauw'], e: '🚦', x: 'Bij groen licht mag je oversteken. Kijk toch eerst goed.', g: 1 },
    { q: 'Waar steek je het veiligst over?', a: 'op het zebrapad', w: ['tussen geparkeerde auto’s', 'in een bocht', 'achter een bus'], e: '🦓', x: 'Steek over op het zebrapad.', g: 1 },
    { q: 'Wat draag je best op de fiets?', a: 'een fietshelm', w: ['een zonnehoed', 'een badmuts', 'een kroon'], e: '⛑️', x: 'Een fietshelm beschermt je hoofd.', g: 1 },
    { q: 'Wat doe je voor je oversteekt?', a: 'links en rechts kijken', w: ['je ogen sluiten', 'lopen zonder kijken', 'rennen'], e: '👀', x: 'Kijk links, rechts en nog eens links.', g: 1 },
    { q: 'Waar wandel je als voetganger?', a: 'op het voetpad', w: ['op de rijweg', 'op de autosnelweg', 'op het fietspad'], e: '🚶', x: 'Voetgangers wandelen op het voetpad.', g: 1 },
    { q: 'Wat draag je in het donker om goed gezien te worden?', a: 'een fluohesje', w: ['zwarte kleren', 'een zonnebril', 'een masker'], e: '🦺', x: 'Een fluohesje maakt je zichtbaar.', g: 1 },
    { q: 'Wat moet een fiets in België verplicht hebben?', a: 'een bel', w: ['een bagagedrager', 'een fietstas', 'een mandje'], e: '🔔', x: 'Een fiets moet onder meer een bel, goede remmen, lichten en reflectoren hebben.', g: 4 },
    { q: 'Wat betekent een rond rood bord met een witte balk?', a: 'verboden in te rijden', w: ['hier mag je parkeren', 'je hebt voorrang', 'einde van de bebouwde kom'], e: '⛔', x: 'Rood rond bord met witte balk: verboden in te rijden.', g: 4 },
    { q: 'Wat betekent een driehoekig bord met rode rand en de punt naar boven?', a: 'opgelet, gevaar', w: ['hier mag je parkeren', 'je moet rechtsaf', 'einde van de straat'], e: '⚠️', x: 'Een driehoekig bord met de punt naar boven waarschuwt voor gevaar.', g: 4 },
    { q: 'Wat is de dode hoek?', a: 'een plek rond een vrachtwagen die de chauffeur niet kan zien', w: ['een kruispunt zonder lichten', 'een plek waar je mag parkeren', 'een fietspad in een bocht'], e: '🚛', x: 'In de dode hoek ziet de chauffeur je niet. Blijf er weg.', g: 5 },
    { q: 'Wie heeft voorrang op een kruispunt zonder borden of lichten in België?', a: 'wie van rechts komt', w: ['wie van links komt', 'wie het snelst rijdt', 'de grootste auto'], e: '➡️', x: 'Zonder borden of lichten geldt voorrang van rechts.', g: 5 },
    { q: 'Wat betekent een rond blauw verkeersbord?', a: 'een verplichting', w: ['een verbod', 'een waarschuwing voor gevaar', 'een parkeerverbod'], e: '🔵', x: 'Ronde blauwe borden zijn gebodsborden: ze zeggen wat je moet doen.', g: 5 },
    { q: 'Waarom is de remafstand langer op een nat wegdek?', a: 'de banden hebben minder grip', w: ['de remmen worden warmer', 'de auto wordt lichter', 'de weg wordt korter'], e: '🌧️', x: 'Op een nat wegdek glijden banden makkelijker: je remt minder snel af.', g: 6 },
    { q: 'Wat is een fietsstraat in België?', a: 'een straat waar auto’s fietsers niet mogen inhalen', w: ['een straat waar auto’s verboden zijn', 'een autosnelweg voor fietsen', 'een straat zonder voetpad'], e: '🚲', x: 'In een fietsstraat mogen auto’s fietsers niet inhalen en maximaal 30 km/u rijden.', g: 6 }
  ],
  tijd: [
    { q: 'Wat doe je meestal ’s morgens?', a: 'opstaan en ontbijten', w: ['avondeten', 'naar bed gaan', 'dromen'], e: '🌅', x: '’s Morgens sta je op en ontbijt je.', g: 1 },
    { q: 'Welke dag komt na zaterdag?', a: 'zondag', w: ['maandag', 'vrijdag', 'woensdag'], e: '📅', x: 'Na zaterdag komt zondag.', g: 1 },
    { q: 'Wat bestond er vroeger, toen opa klein was, nog niet?', a: 'de smartphone', w: ['het brood', 'de zon', 'de bomen'], e: '📱', x: 'Smartphones bestaan pas sinds kort.', g: 1 },
    { q: 'Waarmee kun je zien hoe laat het is?', a: 'een klok', w: ['een lepel', 'een kam', 'een bal'], e: '🕒', x: 'Een klok toont hoe laat het is.', g: 1 },
    { q: 'Wanneer is het meestal donker buiten?', a: '’s nachts', w: ['om de middag', 'als de zon hoog staat', 'tijdens het middageten'], e: '🌙', x: '’s Nachts is het donker.', g: 1 },
    { q: 'Hoe noemen we de tijd van ridders en kastelen?', a: 'de middeleeuwen', w: ['de prehistorie', 'de nieuwste tijd', 'de oudheid'], e: '🏰', x: 'Ridders en kastelen horen bij de middeleeuwen.', g: 4 },
    { q: 'Hoe noemen we de tijd voordat er schrift was?', a: 'de prehistorie', w: ['de middeleeuwen', 'de nieuwe tijd', 'de nieuwste tijd'], e: '🦣', x: 'De prehistorie is de tijd voor het schrift.', g: 4 },
    { q: 'Welk Romeins cijfer betekent 10?', a: 'X', w: ['V', 'I', 'L'], e: '🏛️', x: 'X = 10, V = 5, I = 1, L = 50.', g: 4 },
    { q: 'In welk jaar werd België onafhankelijk?', a: '1830', w: ['1914', '1945', '1958'], e: '🇧🇪', x: 'België werd onafhankelijk in 1830.', g: 5 },
    { q: 'Wie bouwden de piramiden van Gizeh?', a: 'de oude Egyptenaren', w: ['de Romeinen', 'de Vikingen', 'de ridders'], e: '🔺', x: 'De piramiden van Gizeh zijn gebouwd door de oude Egyptenaren.', g: 5 },
    { q: 'Wat is een tijdlijn?', a: 'een lijn waarop gebeurtenissen in volgorde staan', w: ['een lijn op het voetbalveld', 'een soort klok', 'een treinspoor'], e: '📏', x: 'Op een tijdlijn zet je gebeurtenissen in de juiste volgorde.', g: 5 },
    { q: 'In welk jaar begon de Eerste Wereldoorlog?', a: '1914', w: ['1830', '1940', '1989'], e: '📜', x: 'De Eerste Wereldoorlog begon in 1914 en eindigde in 1918.', g: 6 },
    { q: 'In welk jaar eindigde de Tweede Wereldoorlog?', a: '1945', w: ['1918', '1960', '1830'], e: '🕊️', x: 'De Tweede Wereldoorlog eindigde in 1945.', g: 6 },
    { q: 'Wat veranderde er tijdens de industriële revolutie?', a: 'machines en fabrieken namen veel handwerk over', w: ['mensen gingen weer in grotten wonen', 'er kwamen ridders en kastelen', 'het schrift werd uitgevonden'], e: '🏭', x: 'Tijdens de industriële revolutie kwamen er machines en fabrieken.', g: 6 },
    { q: 'Wat maakte de boekdrukkunst van Gutenberg mogelijk?', a: 'boeken veel sneller maken', w: ['foto’s maken', 'vliegen', 'telefoneren'], e: '📖', x: 'Met de drukpers konden boeken veel sneller gemaakt worden.', g: 6 }
  ],
  ruimte: [
    { q: 'Waar slaap je meestal?', a: 'in de slaapkamer', w: ['in de keuken', 'in de garage', 'in de badkamer'], e: '🛏️', x: 'Je slaapt in de slaapkamer.', g: 1 },
    { q: 'Waar leer je lezen?', a: 'op school', w: ['in de supermarkt', 'bij de kapper', 'in het zwembad'], e: '🏫', x: 'Op school leer je lezen.', g: 1 },
    { q: 'Waar koop je brood?', a: 'bij de bakker', w: ['bij de slager', 'bij de apotheker', 'bij de dokter'], e: '🥖', x: 'Brood koop je bij de bakker.', g: 1 },
    { q: 'Wat zie je ’s nachts aan de hemel?', a: 'de maan en de sterren', w: ['de zon die fel schijnt', 'vliegende vissen', 'zwemmende eenden'], e: '🌌', x: '’s Nachts zie je de maan en de sterren.', g: 1 },
    { q: 'In welk land wonen wij?', a: 'België', w: ['Frankrijk', 'Spanje', 'Italië'], e: '🇧🇪', x: 'Wij wonen in België.', g: 1 },
    { q: 'Wat is de hoofdstad van België?', a: 'Brussel', w: ['Antwerpen', 'Gent', 'Luik'], e: '🏙️', x: 'Brussel is de hoofdstad van België.', g: 4 },
    { q: 'Hoeveel provincies heeft Vlaanderen?', a: '5', w: ['3', '9', '10'], e: '🗺️', x: 'Antwerpen, Limburg, Oost-Vlaanderen, West-Vlaanderen en Vlaams-Brabant: 5 provincies.', g: 4 },
    { q: 'Welke windrichting staat tegenover het noorden?', a: 'zuiden', w: ['oosten', 'westen', 'noordoosten'], e: '🧭', x: 'Noord en zuid staan tegenover elkaar.', g: 4 },
    { q: 'Welke rivier stroomt door Antwerpen?', a: 'de Schelde', w: ['de Maas', 'de IJzer', 'de Rijn'], e: '🌊', x: 'De Schelde stroomt door Antwerpen.', g: 4 },
    { q: 'Welke drie talen zijn officiële talen in België?', a: 'Nederlands, Frans en Duits', w: ['Nederlands, Engels en Spaans', 'Frans, Italiaans en Duits', 'Engels, Frans en Nederlands'], e: '🗣️', x: 'België heeft drie officiële talen: Nederlands, Frans en Duits.', g: 5 },
    { q: 'Rond welke ster draait de aarde?', a: 'de zon', w: ['de maan', 'Mars', 'de Poolster'], e: '☀️', x: 'De aarde draait rond de zon.', g: 5 },
    { q: 'Hoelang doet de aarde over één rondje rond de zon?', a: 'ongeveer een jaar', w: ['een dag', 'een week', 'een maand'], e: '🌍', x: 'Eén rondje rond de zon duurt ongeveer 365 dagen.', g: 5 },
    { q: 'Waardoor hebben we dag en nacht?', a: 'de aarde draait om haar eigen as', w: ['de zon gaat ’s nachts uit', 'de maan schuift voor de zon', 'de aarde stopt met draaien'], e: '🌓', x: 'De aarde draait in 24 uur om haar as: de kant naar de zon heeft dag.', g: 5 },
    { q: 'Wat is het grootste werelddeel?', a: 'Azië', w: ['Europa', 'Afrika', 'Australië'], e: '🌏', x: 'Azië is het grootste werelddeel.', g: 6 },
    { q: 'Wat is de grootste oceaan?', a: 'de Stille Oceaan', w: ['de Atlantische Oceaan', 'de Indische Oceaan', 'de Noordzee'], e: '🌊', x: 'De Stille Oceaan is de grootste oceaan.', g: 6 },
    { q: 'Welke planeet staat het dichtst bij de zon?', a: 'Mercurius', w: ['Venus', 'Aarde', 'Mars'], e: '🪐', x: 'Mercurius staat het dichtst bij de zon.', g: 6 },
    { q: 'Hoeveel planeten heeft ons zonnestelsel?', a: '8', w: ['7', '9', '12'], e: '🪐', x: 'Ons zonnestelsel heeft 8 planeten.', g: 6 },
    { q: 'Wat is de evenaar?', a: 'een denkbeeldige lijn rond het midden van de aarde', w: ['een rivier in Afrika', 'de hoogste berg', 'een land in Europa'], e: '🌐', x: 'De evenaar is een denkbeeldige lijn rond het midden van de aarde.', g: 6 }
  ],
  techniek: [
    { q: 'Waarmee knip je papier?', a: 'een schaar', w: ['een lepel', 'een gom', 'een potlood'], e: '✂️', x: 'Papier knip je met een schaar.', g: 1 },
    { q: 'Wat heeft wielen?', a: 'een fiets', w: ['een boek', 'een appel', 'een kussen'], e: '🚲', x: 'Een fiets heeft twee wielen.', g: 1 },
    { q: 'Waarmee schrijf je?', a: 'een potlood', w: ['een vork', 'een sok', 'een bal'], e: '✏️', x: 'Je schrijft met een potlood of pen.', g: 1 },
    { q: 'Wat heeft een batterij nodig om te werken?', a: 'een zaklamp', w: ['een boek', 'een bal', 'een lepel'], e: '🔦', x: 'Een zaklamp werkt op batterijen.', g: 1 },
    { q: 'Wat doet een koelkast?', a: 'eten koud houden', w: ['eten warm maken', 'kleren wassen', 'muziek maken'], e: '🧊', x: 'Een koelkast houdt eten koud en vers.', g: 1 },
    { q: 'Welk materiaal geleidt elektriciteit goed?', a: 'koper', w: ['hout', 'plastic', 'rubber'], e: '🔌', x: 'Metalen zoals koper geleiden elektriciteit goed.', g: 4 },
    { q: 'Wanneer brandt een lampje in een stroomkring?', a: 'als de kring gesloten is', w: ['als de kring open is', 'als er geen batterij is', 'als de draad doorgeknipt is'], e: '💡', x: 'Stroom loopt alleen door een gesloten kring.', g: 4 },
    { q: 'Wat is een hefboom?', a: 'een staaf die draait rond een steunpunt', w: ['een soort boom', 'een lift voor auto’s', 'een kapotte schaar'], e: '⚖️', x: 'Met een hefboom (zoals een wip) til je iets makkelijker op.', g: 4 },
    { q: 'Wat trekt een magneet aan?', a: 'ijzer', w: ['hout', 'glas', 'papier'], e: '🧲', x: 'Een magneet trekt ijzer aan.', g: 5 },
    { q: 'Wat doet een tandwiel?', a: 'het geeft een draaibeweging door', w: ['het maakt licht', 'het meet de temperatuur', 'het houdt water tegen'], e: '⚙️', x: 'Tandwielen grijpen in elkaar en geven een draaibeweging door.', g: 5 },
    { q: 'Wat maakt een windturbine?', a: 'elektriciteit', w: ['benzine', 'aardgas', 'steenkool'], e: '🌬️', x: 'Een windturbine zet wind om in elektriciteit.', g: 5 },
    { q: 'Wat is een isolator?', a: 'een materiaal dat warmte of elektriciteit slecht doorlaat', w: ['een materiaal dat stroom goed geleidt', 'een soort batterij', 'een magneet'], e: '🧤', x: 'Plastic, rubber en wol zijn isolatoren.', g: 6 },
    { q: 'Wat gebeurt er in een serieschakeling als één lampje kapotgaat?', a: 'alle lampjes gaan uit', w: ['de andere lampjes branden feller', 'er verandert niets', 'de batterij laadt op'], e: '💡', x: 'In een serieschakeling is er maar één weg voor de stroom: één kapot lampje onderbreekt alles.', g: 6 },
    { q: 'Waarvoor dient een katrol?', a: 'om lasten makkelijker op te hijsen', w: ['om water te verwarmen', 'om licht te maken', 'om te meten hoe warm het is'], e: '🏗️', x: 'Met een katrol (wiel met touw) hijs je lasten makkelijker op.', g: 6 }
  ],
  maatschappij: [
    { q: 'Wie helpt je als je ziek bent?', a: 'de dokter', w: ['de bakker', 'de postbode', 'de kapper'], e: '🩺', x: 'De dokter helpt je als je ziek bent.', g: 1 },
    { q: 'Wie brengt brieven rond?', a: 'de postbode', w: ['de dokter', 'de bakker', 'de brandweer'], e: '✉️', x: 'De postbode brengt brieven en pakjes.', g: 1 },
    { q: 'Wie blust een brand?', a: 'de brandweer', w: ['de bakker', 'de juf', 'de kapper'], e: '🚒', x: 'De brandweer blust branden.', g: 1 },
    { q: 'Wat zeg je als je iets krijgt?', a: 'dank je wel', w: ['ga weg', 'nee', 'niets'], e: '🎁', x: 'Je zegt "dank je wel".', g: 1 },
    { q: 'Wat doe je als een vriend valt?', a: 'helpen en vragen of het gaat', w: ['uitlachen', 'weglopen', 'duwen'], e: '🤝', x: 'Je helpt en vraagt of het gaat.', g: 1 },
    { q: 'Welk nummer bel je in België bij nood?', a: '112', w: ['123', '999', '000'], e: '☎️', x: 'Bij nood bel je 112.', g: 1 },
    { q: 'Wie bestuurt een gemeente samen met de schepenen?', a: 'de burgemeester', w: ['de koning', 'de directeur van de school', 'de postbode'], e: '🏛️', x: 'De burgemeester en de schepenen besturen de gemeente.', g: 4 },
    { q: 'Wat zijn kinderrechten?', a: 'rechten die alle kinderen hebben, zoals onderwijs en bescherming', w: ['regels die alleen voor volwassenen gelden', 'een spel op de speelplaats', 'rechten die je moet kopen'], e: '🧒', x: 'Elk kind heeft rechten, zoals het recht op onderwijs, spelen en bescherming.', g: 4 },
    { q: 'Wat is een gemeente?', a: 'een stad of dorp met een eigen bestuur', w: ['een soort winkel', 'een land in Europa', 'een school'], e: '🏘️', x: 'Een gemeente is een stad of dorp met een eigen bestuur.', g: 4 },
    { q: 'Hoeveel gemeenschappen heeft België?', a: '3', w: ['2', '4', '10'], e: '🇧🇪', x: 'De Vlaamse, de Franse en de Duitstalige Gemeenschap.', g: 5 },
    { q: 'Met welke munt betaal je in België?', a: 'de euro', w: ['de dollar', 'het pond', 'de yen'], e: '💶', x: 'België gebruikt de euro.', g: 5 },
    { q: 'Hoe heet het verdrag van de Verenigde Naties over de rechten van kinderen?', a: 'het Kinderrechtenverdrag', w: ['het Verkeersreglement', 'de Grondwet van de school', 'het Klimaatakkoord'], e: '📜', x: 'Het Kinderrechtenverdrag beschrijft de rechten van alle kinderen.', g: 5 },
    { q: 'Wat doet het parlement?', a: 'wetten maken en de regering controleren', w: ['brood bakken', 'treinen besturen', 'scholen bouwen met de hand'], e: '🏛️', x: 'Het parlement maakt wetten en controleert de regering.', g: 6 },
    { q: 'Wat is democratie?', a: 'de inwoners kiezen wie het land bestuurt', w: ['één persoon beslist alles alleen', 'er zijn geen regels', 'alleen kinderen mogen stemmen'], e: '🗳️', x: 'In een democratie kiezen de inwoners hun vertegenwoordigers.', g: 6 },
    { q: 'Wie is het staatshoofd van België?', a: 'de koning', w: ['de burgemeester', 'de eerste minister', 'de gouverneur'], e: '👑', x: 'De koning is het staatshoofd. De eerste minister leidt de regering.', g: 6 },
    { q: 'Wat is een vluchteling?', a: 'iemand die zijn land moet ontvluchten door oorlog of vervolging', w: ['iemand die op reis gaat voor plezier', 'iemand die snel kan lopen', 'iemand die in een vliegtuig werkt'], e: '🧳', x: 'Een vluchteling moet zijn land verlaten omdat het er niet veilig is.', g: 6 }
  ],
  seizoenen: [
    { q: 'In welk seizoen sneeuwt het het vaakst?', a: 'winter', w: ['zomer', 'lente', 'herfst'], e: '❄️', x: 'In de winter sneeuwt het het vaakst.', g: 1 },
    { q: 'In welk seizoen is het meestal het warmst?', a: 'zomer', w: ['winter', 'herfst', 'lente'], e: '☀️', x: 'De zomer is meestal het warmste seizoen.', g: 1 },
    { q: 'Wat trek je aan als het regent?', a: 'een regenjas', w: ['een zwembroek', 'sandalen', 'een zonnehoed'], e: '🧥', x: 'Bij regen draag je een regenjas.', g: 1 },
    { q: 'Hoeveel seizoenen zijn er?', a: '4', w: ['2', '3', '12'], e: '🍂', x: 'Lente, zomer, herfst en winter: 4 seizoenen.', g: 1 },
    { q: 'Wanneer vallen de bladeren van veel bomen?', a: 'in de herfst', w: ['in de lente', 'in de zomer'], e: '🍁', x: 'In de herfst vallen de bladeren.', g: 1 },
    { q: 'Wat zie je soms als de zon schijnt terwijl het regent?', a: 'een regenboog', w: ['een sneeuwman', 'vuurwerk', 'sterren'], e: '🌈', x: 'Zon en regen samen geven soms een regenboog.', g: 1 },
    { q: 'Waarmee meet je de temperatuur?', a: 'een thermometer', w: ['een windwijzer', 'een regenmeter', 'een kompas'], e: '🌡️', x: 'Met een thermometer meet je de temperatuur.', g: 4 },
    { q: 'Waarmee meet je hoeveel regen er valt?', a: 'een regenmeter', w: ['een thermometer', 'een windwijzer', 'een kompas'], e: '🌧️', x: 'Een regenmeter vangt de regen op en toont hoeveel er viel.', g: 4 },
    { q: 'Wanneer begint de lente volgens de kalender?', a: 'rond 21 maart', w: ['op 1 januari', 'rond 21 juni', 'rond 21 december'], e: '🌷', x: 'De lente begint rond 21 maart.', g: 4 },
    { q: 'Waarom hebben we seizoenen?', a: 'de aardas staat schuin terwijl de aarde rond de zon draait', w: ['de aarde staat in de winter veel verder van de zon', 'de maan blokkeert in de winter de zon', 'de zon gaat in de winter minder branden'], e: '🌍', x: 'Door de schuine aardas krijgt ons halfrond in de zomer meer en in de winter minder zonlicht.', g: 5 },
    { q: 'Wanneer is bij ons de langste dag van het jaar?', a: 'rond 21 juni', w: ['rond 21 december', 'op 1 januari', 'rond 1 november'], e: '🌞', x: 'Rond 21 juni is het bij ons het langst licht.', g: 5 },
    { q: 'Wat is mist?', a: 'een wolk die laag bij de grond hangt', w: ['rook van een vuur', 'gesmolten sneeuw', 'stof uit de woestijn'], e: '🌫️', x: 'Mist is een wolk van kleine waterdruppeltjes vlak bij de grond.', g: 5 },
    { q: 'Wat is het verschil tussen weer en klimaat?', a: 'weer is nu, klimaat is het gemiddelde over vele jaren', w: ['er is geen verschil', 'klimaat is het weer van morgen', 'weer gaat over het hele jaar, klimaat over één dag'], e: '📈', x: 'Het weer verandert elke dag; het klimaat is het gemiddelde weer over vele jaren.', g: 6 },
    { q: 'Welk klimaat heeft België?', a: 'een gematigd zeeklimaat', w: ['een woestijnklimaat', 'een poolklimaat', 'een tropisch regenwoudklimaat'], e: '🌦️', x: 'België heeft een gematigd zeeklimaat: zachte winters en koele zomers.', g: 6 },
    { q: 'Waar is het klimaat het warmst?', a: 'rond de evenaar', w: ['aan de Noordpool', 'aan de Zuidpool', 'op Antarctica'], e: '🌴', x: 'Rond de evenaar valt het zonlicht het meest recht: daar is het het warmst.', g: 6 }
  ]
};

/** Feiten voor een leerjaar: 1ste lj. eigen feiten; 4de–6de lj. alles van 4 tot het eigen leerjaar (4de lj. ook de 3de-leerjaarsfeiten). */
export function woPool(g: Grade, topic: WoTopic): { q: string; a: string; w: string[]; e?: string; x: string }[] {
  if (g <= 1) return WO_FACTS_GRADES[topic].filter((f) => f.g === 1);
  const own = WO_FACTS_GRADES[topic].filter((f) => f.g >= 4 && f.g <= Math.max(4, g));
  return g <= 4 ? [...own, ...WO_FACTS[topic].filter((f) => f.g === 3)] : own;
}

/** WO-vraag voor het 1ste en 4de–6de leerjaar (zelfde vorm als het 2de/3de: meerkeuze of "klopt dit?"). */
export function woQuestionGrades(r: Rand, g: Grade, topic: WoTopic, id: string, d: 1 | 2 | 3): Question {
  const f = pick(r, woPool(g, topic));
  if (r() < 0.3) {
    const shown = r() < 0.5 ? f.a : pick(r, f.w);
    const ok = shown === f.a;
    return choice(r, { id, subject: 'wo', goal: `g${g}-wo-${topic}`, difficulty: d, hint: 'Lees de vraag en het antwoord rustig.', explain: ok ? `Dat klopt! ${f.x}` : `Dat klopt niet. ${f.x}`, visual: f.e }, `Klopt dit? ${f.q} → ${shown}`, ok ? 'Dat klopt' : 'Dat klopt niet', [ok ? 'Dat klopt niet' : 'Dat klopt']);
  }
  return choice(r, { id, subject: 'wo', goal: `g${g}-wo-${topic}`, difficulty: d, hint: 'Denk aan wat je al weet of zag in de klas.', explain: f.x, visual: f.e }, f.q, f.a, f.w);
}
