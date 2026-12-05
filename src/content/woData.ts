// Wereldoriëntatie: zelf samengestelde, feitelijk eenvoudige vragen.
// Alle feiten zijn algemeen gekende basiskennis; laat ze toch nakijken door
// een leerkracht (zie CURRICULUM.md, sectie "Controle").
export type WoTopic = 'dieren' | 'natuur' | 'lichaam' | 'gezondheid' | 'verkeer' | 'tijd' | 'ruimte' | 'techniek' | 'maatschappij' | 'seizoenen';

export const WO_TOPIC_NAMES: Record<WoTopic, string> = {
  dieren: 'Dieren en planten',
  natuur: 'Natuur en milieu',
  lichaam: 'Menselijk lichaam',
  gezondheid: 'Gezondheid',
  verkeer: 'Verkeer',
  tijd: 'Tijd en geschiedenis',
  ruimte: 'Ruimte en aardrijkskunde',
  techniek: 'Techniek',
  maatschappij: 'Maatschappij',
  seizoenen: 'Seizoenen en weer'
};

export interface Fact { q: string; a: string; w: string[]; e?: string; x: string; g: 2 | 3 }

export const WO_FACTS: Record<WoTopic, Fact[]> = {
  dieren: [
    { q: 'Welk dier legt eieren?', a: 'kip', w: ['koe', 'hond', 'paard'], e: '🥚', x: 'Een kip legt eieren. Koeien, honden en paarden krijgen jongen.', g: 2 },
    { q: 'Hoe heet een jonge kat?', a: 'kitten', w: ['veulen', 'kalf', 'lam'], e: '🐈', x: 'Een jonge kat is een kitten (of katje).', g: 2 },
    { q: 'Hoe heet een jong paard?', a: 'veulen', w: ['kalf', 'big', 'lam'], e: '🐴', x: 'Een jong paard is een veulen.', g: 2 },
    { q: 'Hoe heet een jong schaap?', a: 'lam', w: ['veulen', 'kuiken', 'big'], e: '🐑', x: 'Een jong schaap is een lam.', g: 2 },
    { q: 'Welk dier heeft veren?', a: 'vogel', w: ['vis', 'kikker', 'slang'], e: '🐦', x: 'Vogels hebben veren.', g: 2 },
    { q: 'Waarmee ademt een vis?', a: 'kieuwen', w: ['longen', 'oren', 'vinnen'], e: '🐟', x: 'Vissen ademen met kieuwen.', g: 3 },
    { q: 'Wat wordt een rups later?', a: 'vlinder', w: ['bij', 'mier', 'spin'], e: '🐛', x: 'Een rups verpopt en wordt een vlinder.', g: 2 },
    { q: 'Wat wordt een kikkervisje later?', a: 'kikker', w: ['vis', 'salamander', 'eend'], e: '🐸', x: 'Een kikkervisje groeit uit tot een kikker.', g: 2 },
    { q: 'Hoeveel poten heeft een insect?', a: '6', w: ['4', '8', '10'], e: '🐞', x: 'Insecten hebben 6 poten. Spinnen hebben er 8 en zijn geen insecten.', g: 3 },
    { q: 'Hoeveel poten heeft een spin?', a: '8', w: ['6', '4', '10'], e: '🕷️', x: 'Een spin heeft 8 poten.', g: 2 },
    { q: 'Wat heeft een plant nodig om te groeien?', a: 'water en licht', w: ['snoep', 'alleen zand', 'duisternis'], e: '🌱', x: 'Planten hebben water, licht en lucht nodig.', g: 2 },
    { q: 'Welk deel van de plant zit in de grond?', a: 'wortel', w: ['bloem', 'blad', 'vrucht'], e: '🌿', x: 'De wortels zitten in de grond en nemen water op.', g: 2 },
    { q: 'Welk dier houdt een winterslaap?', a: 'egel', w: ['kip', 'koe', 'hond'], e: '🦔', x: 'Een egel houdt een winterslaap.', g: 3 },
    { q: 'Welk dier is een zoogdier?', a: 'walvis', w: ['haai', 'krokodil', 'pinguïn'], e: '🐋', x: 'Een walvis drinkt als jong melk bij de moeder: het is een zoogdier.', g: 3 },
    { q: 'Wat maakt een bij?', a: 'honing', w: ['melk', 'zijde', 'inkt'], e: '🐝', x: 'Bijen maken honing.', g: 2 },
    { q: 'Welk dier is een planteneter?', a: 'konijn', w: ['vos', 'uil', 'leeuw'], e: '🐰', x: 'Een konijn eet planten. Vos, uil en leeuw eten vlees.', g: 3 }
  ],
  natuur: [
    { q: 'In welke vuilnisbak gooi je een lege plastic fles?', a: 'PMD', w: ['GFT', 'papier en karton', 'glas'], e: '♻️', x: 'Plastic flessen gaan bij PMD.', g: 2 },
    { q: 'Waar gooi je een bananenschil?', a: 'GFT of compost', w: ['PMD', 'glas', 'papier'], e: '🍌', x: 'Groente-, fruit- en tuinafval gaat bij GFT of op de compost.', g: 2 },
    { q: 'Waar gooi je een oude krant?', a: 'papier en karton', w: ['PMD', 'GFT', 'glas'], e: '📰', x: 'Kranten gaan bij papier en karton.', g: 2 },
    { q: 'Hoe kun je water besparen?', a: 'de kraan dichtdraaien bij het tandenpoetsen', w: ['lang douchen', 'de kraan laten lopen', 'elke dag in bad'], e: '🚰', x: 'Draai de kraan dicht als je hem niet gebruikt.', g: 2 },
    { q: 'Wat is zwerfvuil?', a: 'afval dat op straat of in de natuur ligt', w: ['afval in de vuilnisbak', 'een soort plant', 'een dier'], e: '🗑️', x: 'Zwerfvuil is afval dat op de verkeerde plek ligt.', g: 3 },
    { q: 'Waarom zijn bomen belangrijk?', a: 'ze maken zuurstof', w: ['ze maken lawaai', 'ze maken vuil', 'ze eten dieren'], e: '🌳', x: 'Bomen maken zuurstof die wij inademen.', g: 2 },
    { q: 'Hoe spaar je energie thuis?', a: 'het licht uitdoen als je weggaat', w: ['alle lampen aanlaten', 'de tv altijd aanlaten', 'het raam openzetten met de verwarming aan'], e: '💡', x: 'Licht uit als je de kamer verlaat spaart energie.', g: 2 },
    { q: 'Wat is een bos?', a: 'een plek met veel bomen', w: ['een plek met veel huizen', 'een grote rivier', 'een woestijn'], e: '🌲', x: 'Een bos is een gebied met veel bomen.', g: 2 },
    { q: 'Wat kun je met glazen flessen doen?', a: 'naar de glasbak brengen', w: ['in het bos gooien', 'bij GFT gooien', 'begraven'], e: '🍾', x: 'Glas kan gerecycleerd worden via de glasbak.', g: 3 },
    { q: 'Wat betekent recycleren?', a: 'van oud afval iets nieuws maken', w: ['afval verbranden', 'afval verstoppen', 'nieuwe dingen kopen'], e: '♻️', x: 'Recycleren: oud materiaal opnieuw gebruiken.', g: 3 },
    { q: 'Welke dieren helpen bloemen bestuiven?', a: 'bijen en vlinders', w: ['vissen', 'koeien', 'mollen'], e: '🦋', x: 'Bijen en vlinders brengen stuifmeel van bloem naar bloem.', g: 3 },
    { q: 'Waar leeft een vis?', a: 'in het water', w: ['in een boom', 'onder de grond', 'in de lucht'], e: '🐠', x: 'Vissen leven in het water.', g: 2 }
  ],
  lichaam: [
    { q: 'Waarmee ruik je?', a: 'neus', w: ['oren', 'ogen', 'handen'], e: '👃', x: 'Je ruikt met je neus.', g: 2 },
    { q: 'Waarmee hoor je?', a: 'oren', w: ['neus', 'tong', 'voeten'], e: '👂', x: 'Je hoort met je oren.', g: 2 },
    { q: 'Waarmee proef je?', a: 'tong', w: ['oren', 'haren', 'knieën'], e: '👅', x: 'Je proeft met je tong.', g: 2 },
    { q: 'Hoeveel zintuigen heb je?', a: '5', w: ['3', '7', '10'], e: '🖐️', x: 'Zien, horen, ruiken, proeven en voelen: 5 zintuigen.', g: 2 },
    { q: 'Wat pompt bloed door je lichaam?', a: 'hart', w: ['maag', 'longen', 'hersenen'], e: '❤️', x: 'Je hart pompt het bloed rond.', g: 3 },
    { q: 'Waarmee adem je?', a: 'longen', w: ['maag', 'hart', 'botten'], e: '🫁', x: 'Je ademt met je longen.', g: 3 },
    { q: 'Wat beschermt je hersenen?', a: 'schedel', w: ['ribben', 'knie', 'elleboog'], e: '💀', x: 'Je schedel is een stevig bot rond je hersenen.', g: 3 },
    { q: 'Waar begint de vertering van eten?', a: 'in je mond', w: ['in je voeten', 'in je longen', 'in je oren'], e: '😋', x: 'Kauwen in je mond is de eerste stap van vertering.', g: 3 },
    { q: 'Hoeveel vingers heb je samen aan twee handen?', a: '10', w: ['8', '5', '12'], e: '🙌', x: '5 + 5 = 10 vingers.', g: 2 },
    { q: 'Wat houdt je lichaam rechtop?', a: 'je skelet', w: ['je haren', 'je nagels', 'je huid'], e: '🦴', x: 'Je botten samen vormen je skelet.', g: 3 },
    { q: 'Welk deel buigt in het midden van je been?', a: 'knie', w: ['elleboog', 'pols', 'nek'], e: '🦵', x: 'De knie is het gewricht in je been.', g: 2 },
    { q: 'Welk zintuig gebruik je bij voelen?', a: 'huid', w: ['oren', 'neus', 'tong'], e: '✋', x: 'Met je huid voel je warm, koud, zacht en ruw.', g: 2 }
  ],
  gezondheid: [
    { q: 'Hoe vaak poets je best je tanden?', a: '2 keer per dag', w: ['1 keer per week', 'nooit', '1 keer per maand'], e: '🪥', x: "Poets 's ochtends en 's avonds.", g: 2 },
    { q: 'Wat is een gezond tussendoortje?', a: 'een stuk fruit', w: ['chips', 'snoep', 'frisdrank'], e: '🍏', x: 'Fruit is een gezond tussendoortje.', g: 2 },
    { q: 'Wat drink je best als je dorst hebt?', a: 'water', w: ['frisdrank', 'siroop met veel suiker', 'energiedrank'], e: '💧', x: 'Water is de beste dorstlesser.', g: 2 },
    { q: 'Wanneer was je je handen?', a: 'na het toiletbezoek en voor het eten', w: ['alleen op zondag', 'nooit', 'alleen in de zomer'], e: '🧼', x: 'Handen wassen houdt bacteriën weg.', g: 2 },
    { q: 'Waarom is slapen belangrijk?', a: 'je lichaam rust uit en groeit', w: ['het is saai', 'om minder te eten', 'het is niet belangrijk'], e: '😴', x: 'Tijdens het slapen rust je lichaam en je hoofd.', g: 2 },
    { q: 'Wat doe je als je moet niezen?', a: 'in je elleboog niezen', w: ['in je handen en dan iemand aanraken', 'naar iemand toe niezen', 'niets'], e: '🤧', x: 'In je elleboog niezen verspreidt minder bacteriën.', g: 2 },
    { q: 'Waarom bewegen we elke dag?', a: 'het houdt je lichaam sterk', w: ['om moe te worden van verveling', 'het is verplicht', 'het maakt je ziek'], e: '🏃', x: 'Bewegen maakt je spieren en hart sterk.', g: 2 },
    { q: 'Wat beschermt je huid tegen de zon?', a: 'zonnecrème en een pet', w: ['een ijsje', 'een sjaal in de winter', 'niets'], e: '🧴', x: 'Zonnecrème en een pet beschermen je tegen zonnebrand.', g: 3 },
    { q: 'Wie kan je helpen als je ziek bent?', a: 'een dokter', w: ['een bakker', 'een piloot', 'een postbode'], e: '🩺', x: 'Een dokter onderzoekt je als je ziek bent.', g: 2 },
    { q: 'Welk noodnummer bel je bij een ongeval in België?', a: '112', w: ['911', '123', '000'], e: '🚑', x: 'In België (en heel Europa) bel je 112.', g: 3 }
  ],
  verkeer: [
    { q: 'Wat betekent een rood licht voor voetgangers?', a: 'wachten', w: ['oversteken', 'lopen', 'rennen'], e: '🚦', x: 'Rood betekent stoppen en wachten.', g: 2 },
    { q: 'Waar steek je best over?', a: 'aan het zebrapad', w: ['tussen geparkeerde auto’s', 'in een bocht', 'waar het druk is'], e: '🦓', x: 'Het zebrapad is de veiligste plek om over te steken.', g: 2 },
    { q: 'Wat draag je best op de fiets?', a: 'een fietshelm', w: ['slippers', 'een zonnebril in het donker', 'niets'], e: '🚴', x: 'Een fietshelm beschermt je hoofd.', g: 2 },
    { q: 'Waarom draag je een fluohesje?', a: 'zodat anderen je goed zien', w: ['omdat het warm is', 'om sneller te fietsen', 'omdat het moet in de zomer'], e: '🦺', x: 'Fluo valt op, zeker als het donker of mistig is.', g: 2 },
    { q: 'Wat kijk je eerst voor je oversteekt?', a: 'links, rechts en nog eens links', w: ['alleen naar boven', 'nergens', 'alleen achter je'], e: '👀', x: 'Kijk links, rechts en opnieuw links.', g: 2 },
    { q: 'Waar loop je als voetganger?', a: 'op het voetpad', w: ['op de rijbaan', 'op het fietspad', 'op de tramsporen'], e: '🚶', x: 'Voetgangers gebruiken het voetpad.', g: 2 },
    { q: 'Wat moet in orde zijn aan je fiets?', a: 'remmen en lichten', w: ['een radio', 'een spiegel in goud', 'niets'], e: '🔦', x: 'Goede remmen en lichten zijn verplicht en veilig.', g: 3 },
    { q: 'Welke vorm heeft een stopbord?', a: 'achthoek', w: ['cirkel', 'driehoek', 'vierkant'], e: '🛑', x: 'Het stopbord is een rode achthoek.', g: 3 },
    { q: 'Waar zit je in de auto als kind?', a: 'achteraan met gordel of autostoel', w: ['op schoot vooraan', 'zonder gordel', 'in de koffer'], e: '🚗', x: 'Kinderen zitten veilig achteraan met gordel of in een kinderzitje.', g: 2 },
    { q: 'Wat betekent een groen licht voor fietsers?', a: 'je mag rijden als het veilig is', w: ['je moet stoppen', 'je moet afstappen', 'je moet omkeren'], e: '🟢', x: 'Groen: rijden, maar blijf opletten.', g: 3 }
  ],
  tijd: [
    { q: 'Wat gebruikten mensen vroeger om licht te maken, voor er elektriciteit was?', a: 'kaarsen en olielampen', w: ['ledlampen', 'zaklampen met batterijen', 'tv'], e: '🕯️', x: 'Voor elektriciteit gebruikte men kaarsen en olielampen.', g: 2 },
    { q: 'Wat is ouder?', a: 'een ridderkasteel', w: ['een smartphone', 'een elektrische auto', 'een tablet'], e: '🏰', x: 'Ridderkastelen zijn honderden jaren oud.', g: 2 },
    { q: 'Hoe heet een tijdlijn?', a: 'een lijn met gebeurtenissen in volgorde', w: ['een waslijn', 'een vislijn', 'een rekenlijn'], e: '📏', x: 'Op een tijdlijn zet je gebeurtenissen van vroeger naar nu.', g: 3 },
    { q: 'Wie was er eerst?', a: 'je grootouders', w: ['jij', 'je kleine broer', 'je kinderen later'], e: '👵', x: 'Je grootouders werden eerst geboren, dan je ouders, dan jij.', g: 2 },
    { q: 'Hoeveel jaar is een eeuw?', a: '100', w: ['10', '1000', '50'], e: '⏳', x: 'Een eeuw is 100 jaar.', g: 3 },
    { q: 'Hoe reisden mensen vroeger meestal?', a: 'te voet of met paard en kar', w: ['met het vliegtuig', 'met de elektrische step', 'met de metro'], e: '🐎', x: 'Vroeger ging men te voet of met paard en kar.', g: 2 },
    { q: 'Wat leefde er heel lang geleden, nog voor de mensen?', a: 'dinosaurussen', w: ['ridders', 'piraten', 'astronauten'], e: '🦕', x: 'Dinosaurussen leefden miljoenen jaren voor de mensen.', g: 2 },
    { q: 'Waar kun je oude voorwerpen bekijken?', a: 'in een museum', w: ['in een supermarkt', 'in een zwembad', 'in een garage'], e: '🏛️', x: 'In een museum zie je dingen van vroeger.', g: 2 },
    { q: 'Wat betekent "vroeger"?', a: 'lang geleden', w: ['morgen', 'nu', 'volgend jaar'], e: '📜', x: 'Vroeger is in het verleden.', g: 2 },
    { q: 'Hoe schreven kinderen vroeger op school?', a: 'met een griffel op een lei', w: ['op een tablet', 'met een laptop', 'met een smartphone'], e: '✍️', x: 'Vroeger gebruikten kinderen een griffel en een lei.', g: 3 }
  ],
  ruimte: [
    { q: 'Wat is de hoofdstad van België?', a: 'Brussel', w: ['Antwerpen', 'Gent', 'Luik'], e: '🇧🇪', x: 'Brussel is de hoofdstad van België.', g: 2 },
    { q: 'Welke taal spreekt men in Vlaanderen?', a: 'Nederlands', w: ['Frans', 'Duits', 'Engels'], e: '🗣️', x: 'In Vlaanderen is Nederlands de officiële taal.', g: 2 },
    { q: 'Hoeveel provincies heeft Vlaanderen?', a: '5', w: ['3', '10', '7'], e: '🗺️', x: 'Antwerpen, Limburg, Oost-Vlaanderen, Vlaams-Brabant en West-Vlaanderen.', g: 3 },
    { q: 'Aan welke zee ligt België?', a: 'de Noordzee', w: ['de Middellandse Zee', 'de Zwarte Zee', 'de Rode Zee'], e: '🌊', x: 'De Belgische kust ligt aan de Noordzee.', g: 2 },
    { q: 'Wat toont een kaart?', a: 'een plaats van bovenaf getekend', w: ['een foto van een persoon', 'een recept', 'een liedje'], e: '🗺️', x: 'Een kaart toont een gebied van bovenaf.', g: 2 },
    { q: 'Welke windrichting is tegenover het noorden?', a: 'zuiden', w: ['oosten', 'westen', 'noordoosten'], e: '🧭', x: 'Noord en zuid liggen tegenover elkaar.', g: 3 },
    { q: 'Welke rivier stroomt door Antwerpen?', a: 'de Schelde', w: ['de Maas', 'de IJzer', 'de Rijn'], e: '🏞️', x: 'De Schelde stroomt door Antwerpen.', g: 3 },
    { q: 'Welke planeet is onze thuis?', a: 'de aarde', w: ['Mars', 'de maan', 'de zon'], e: '🌍', x: 'Wij wonen op de aarde.', g: 2 },
    { q: 'Wat is de zon?', a: 'een ster', w: ['een planeet', 'een maan', 'een komeet'], e: '☀️', x: 'De zon is een ster.', g: 3 },
    { q: 'Wat draait rond de aarde?', a: 'de maan', w: ['de zon', 'Mars', 'alle sterren'], e: '🌙', x: 'De maan draait rond de aarde.', g: 3 },
    { q: 'Hoe heet het grootste land van de wereld?', a: 'Rusland', w: ['België', 'Nederland', 'Luxemburg'], e: '🌐', x: 'Rusland is het grootste land qua oppervlakte.', g: 3 },
    { q: 'Welk land is een buurland van België?', a: 'Nederland', w: ['Spanje', 'Italië', 'Zweden'], e: '🗺️', x: 'Nederland, Duitsland, Luxemburg en Frankrijk zijn buurlanden.', g: 2 }
  ],
  techniek: [
    { q: 'Wat zit er in een zaklamp om licht te geven?', a: 'een batterij en een lampje', w: ['water', 'zand', 'een plant'], e: '🔦', x: 'De batterij geeft stroom aan het lampje.', g: 2 },
    { q: 'Welk voorwerp is een hefboom?', a: 'een wip', w: ['een bal', 'een boek', 'een kussen'], e: '⚖️', x: 'Een wip werkt als hefboom.', g: 3 },
    { q: 'Wat drijft op water?', a: 'een kurk', w: ['een steen', 'een sleutel', 'een munt'], e: '🛟', x: 'Kurk is licht en drijft.', g: 2 },
    { q: 'Wat trekt een magneet aan?', a: 'een ijzeren nagel', w: ['een houten blok', 'een plastic beker', 'papier'], e: '🧲', x: 'Magneten trekken ijzer aan.', g: 2 },
    { q: 'Waarvoor dient een schaar?', a: 'om te knippen', w: ['om te plakken', 'om te meten', 'om te kleuren'], e: '✂️', x: 'Met een schaar knip je.', g: 2 },
    { q: 'Waarmee meet je hoe warm het is?', a: 'thermometer', w: ['weegschaal', 'meetlat', 'klok'], e: '🌡️', x: 'Een thermometer meet de temperatuur.', g: 2 },
    { q: 'Waarom heeft een fiets een ketting?', a: 'om het trappen naar het wiel te brengen', w: ['als versiering', 'om te remmen', 'om licht te maken'], e: '🚲', x: 'De ketting brengt de kracht van de pedalen naar het achterwiel.', g: 3 },
    { q: 'Wat gebeurt er met ijs in de zon?', a: 'het smelt', w: ['het wordt harder', 'het groeit', 'er gebeurt niets'], e: '🧊', x: 'Door warmte smelt ijs tot water.', g: 2 },
    { q: 'Welk materiaal is doorzichtig?', a: 'glas', w: ['hout', 'steen', 'karton'], e: '🪟', x: 'Door glas kun je kijken.', g: 2 },
    { q: 'Wat heb je nodig voor een stroomkring met een lampje?', a: 'batterij, draadjes en lampje', w: ['alleen een lampje', 'water en zand', 'een magneet'], e: '💡', x: 'Een gesloten kring met batterij en draden laat het lampje branden.', g: 3 }
  ],
  maatschappij: [
    { q: 'Wie is het hoofd van een gemeente?', a: 'de burgemeester', w: ['de koning', 'de juf', 'de dokter'], e: '🏛️', x: 'Een gemeente wordt geleid door de burgemeester en schepenen.', g: 3 },
    { q: 'Wat doe je als iemand verdrietig is?', a: 'vragen wat er is en helpen', w: ['uitlachen', 'weglopen', 'negeren'], e: '🤗', x: 'Vriendelijk vragen en helpen maakt iemand blij.', g: 2 },
    { q: 'Wat doet een brandweerman?', a: 'branden blussen en mensen redden', w: ['brood bakken', 'brieven brengen', 'haren knippen'], e: '🚒', x: 'De brandweer blust branden en helpt bij ongelukken.', g: 2 },
    { q: 'Wie brengt brieven en pakjes?', a: 'de postbode', w: ['de bakker', 'de piloot', 'de tandarts'], e: '📬', x: 'De postbode brengt de post.', g: 2 },
    { q: 'Wat is een regel in de klas?', a: 'je vinger opsteken als je iets wil zeggen', w: ['door elkaar roepen', 'rennen in de klas', 'spullen afpakken'], e: '✋', x: 'Afspraken in de klas helpen iedereen.', g: 2 },
    { q: 'Wie is het staatshoofd van België?', a: 'de koning', w: ['de burgemeester', 'de juf', 'de president'], e: '👑', x: 'België is een koninkrijk: de koning is het staatshoofd.', g: 3 },
    { q: 'Wat betekent "respect"?', a: 'anderen vriendelijk en eerlijk behandelen', w: ['altijd winnen', 'alles alleen doen', 'luid roepen'], e: '🤝', x: 'Respect: rekening houden met anderen.', g: 2 },
    { q: 'Waar kun je gratis boeken lenen?', a: 'in de bibliotheek', w: ['in de bakkerij', 'in de garage', 'in de apotheek'], e: '📚', x: 'In de bib leen je boeken.', g: 2 },
    { q: 'Wat doe je met geld dat je spaart?', a: 'je houdt het opzij voor later', w: ['je gooit het weg', 'je geeft het meteen uit', 'je verstopt het in de grond'], e: '🐷', x: 'Sparen: geld opzij zetten voor later.', g: 3 },
    { q: 'Wat is een feest dat veel families in België vieren op 6 december?', a: 'Sinterklaas', w: ['Pasen', 'Halloween', 'Nieuwjaar'], e: '🎁', x: 'Sinterklaas wordt gevierd op 6 december.', g: 2 }
  ],
  seizoenen: [
    { q: 'In welk seizoen vallen de bladeren van de bomen?', a: 'herfst', w: ['lente', 'zomer', 'winter'], e: '🍂', x: 'In de herfst vallen de bladeren.', g: 2 },
    { q: 'In welk seizoen beginnen de eerste bloemen na de winter weer te bloeien?', a: 'lente', w: ['herfst', 'winter'], e: '🌷', x: 'In de lente beginnen planten weer te groeien en te bloeien.', g: 2 },
    { q: 'In welk seizoen is het meestal het warmst?', a: 'zomer', w: ['winter', 'herfst', 'lente'], e: '☀️', x: 'De zomer is het warmste seizoen.', g: 2 },
    { q: 'Hoeveel seizoenen zijn er?', a: '4', w: ['2', '3', '12'], e: '🗓️', x: 'Lente, zomer, herfst en winter.', g: 2 },
    { q: 'Welk seizoen komt na de winter?', a: 'lente', w: ['herfst', 'zomer', 'winter'], e: '🌱', x: 'Na de winter komt de lente.', g: 2 },
    { q: 'Wat meet je met een regenmeter?', a: 'hoeveel regen er valt', w: ['hoe hard de wind waait', 'hoe warm het is', 'hoe laat het is'], e: '🌧️', x: 'Een regenmeter vangt regen op.', g: 3 },
    { q: 'Wat zie je soms als de zon schijnt terwijl het regent?', a: 'een regenboog', w: ['sneeuw', 'mist', 'een maansverduistering'], e: '🌈', x: 'Zonlicht door regendruppels maakt een regenboog.', g: 2 },
    { q: 'Wanneer begint de winter?', a: 'rond 21 december', w: ['rond 21 juni', 'rond 1 april', 'rond 15 augustus'], e: '❄️', x: 'De winter begint rond 21 december.', g: 3 },
    { q: 'Wat is mist?', a: 'een wolk dicht bij de grond', w: ['rook van een vuur', 'sneeuw die smelt', 'een soort wind'], e: '🌫️', x: 'Mist is een wolk vlak bij de grond.', g: 3 },
    { q: 'Wat trek je aan als het vriest?', a: 'een warme jas, muts en handschoenen', w: ['een zwembroek', 'sandalen', 'een T-shirt'], e: '🧤', x: 'Bij vriesweer kleed je je warm aan.', g: 2 }
  ]
};
