// Startpakket kennis-kaartjes over godsdiensten en levensbeschouwingen.
//
// Regels (zie RELIGIONS.md en CLAUDE.md):
// - Enkel algemene, feitelijke kennis (feesten en ongeveer wanneer, gebouwen,
//   symbolen, boeken bij naam, waarden). GEEN heilige teksten, citaten,
//   gebeden, recitaties of religieuze voorschriften.
// - Neutraal en respectvol; geen vergelijking die de ene levensbeschouwing boven
//   de andere plaatst. Waar gebruiken verschillen, zeggen we dat.
// - Elk kaartje heeft needsReview: true en een bron. Kinderen zien een kaartje pas
//   nadat een leerkracht het goedkeurde via contentRepo (zie review.ts).
import type { SchoolCourseId, Worldview } from './courses';

export type CardTopic = 'feest' | 'gebouw' | 'symbool' | 'boek' | 'persoon' | 'waarde' | 'samenleven';

export interface CardQuestion {
  prompt: string;
  answer: string;
  options: string[];
  hint: string;
  explain: string;
}

export interface ReligionCard {
  id: string;
  /** Schoolvakken waarbij dit kaartje hoort. Leeg = gedeelde set 'samen leven / kennismaken'. */
  courses: SchoolCourseId[];
  worldviews: Worldview[];
  topic: CardTopic;
  title: string;
  /** Korte feitelijke uitleg voor kinderen. */
  text: string;
  question: CardQuestion;
  /** Altijd true tot een bevoegde leerkracht het kaartje goedkeurde. */
  needsReview: true;
  /** Bron of controlestatus. */
  source: string;
}

const CONCEPT = 'Concept (Mijn Leeravontuur), algemene basiskennis; na te kijken door een leerkracht van het vak. Kader: leerplan van de erkende instantie.';
const CONCEPT_SAMEN = 'Concept (Mijn Leeravontuur), levensbeschouwelijk neutraal; na te kijken door een leerkracht.';

const CHRISTELIJK: SchoolCourseId[] = ['katholiek', 'protestants', 'orthodox', 'anglicaans'];

type Def = Omit<ReligionCard, 'needsReview' | 'source'> & { source?: string };
const card = (d: Def): ReligionCard => ({ ...d, needsReview: true, source: d.source ?? (d.courses.length ? CONCEPT : CONCEPT_SAMEN) });

export const RELIGION_CARDS: readonly ReligionCard[] = [
  // ── Christendom: gedeeld door de vier christelijke vakken ──
  card({
    id: 'chr-kerstmis', courses: CHRISTELIJK, worldviews: ['christendom'], topic: 'feest',
    title: 'Kerstmis',
    text: 'Met Kerstmis vieren christenen de geboorte van Jezus. In België is dat op 25 december. Sommige orthodoxe kerken vieren Kerstmis op 7 januari.',
    question: { prompt: 'Wat vieren christenen met Kerstmis?', answer: 'De geboorte van Jezus', options: ['De geboorte van Jezus', 'Het begin van de zomer', 'Het einde van het schooljaar'], hint: 'Denk aan een baby in een stal.', explain: 'Met Kerstmis vieren christenen de geboorte van Jezus.' }
  }),
  card({
    id: 'chr-pasen', courses: CHRISTELIJK, worldviews: ['christendom'], topic: 'feest',
    title: 'Pasen',
    text: 'Met Pasen vieren christenen dat Jezus volgens hun geloof uit de dood is opgestaan. Pasen valt in de lente, elk jaar op een andere datum.',
    question: { prompt: 'In welk seizoen valt Pasen?', answer: 'In de lente', options: ['In de lente', 'In de herfst', 'In de winter'], hint: 'Dan komen de eerste bloemen.', explain: 'Pasen valt altijd in de lente, maar elk jaar op een andere datum.' }
  }),
  card({
    id: 'chr-kerk', courses: CHRISTELIJK, worldviews: ['christendom'], topic: 'gebouw',
    title: 'De kerk',
    text: 'Een kerk is een gebouw waar christenen samenkomen om te bidden, te zingen en te vieren.',
    question: { prompt: 'Hoe heet het gebouw waar christenen samenkomen?', answer: 'Kerk', options: ['Kerk', 'Synagoge', 'Gurdwara'], hint: 'Vaak heeft het gebouw een toren met klokken.', explain: 'Christenen komen samen in een kerk.' }
  }),
  card({
    id: 'chr-kruis', courses: CHRISTELIJK, worldviews: ['christendom'], topic: 'symbool',
    title: 'Het kruis',
    text: 'Het kruis is het bekendste teken van het christendom. Je ziet het in en op veel kerken.',
    question: { prompt: 'Welk teken hoort bij het christendom?', answer: 'Het kruis', options: ['Het kruis', 'De davidster', 'De menora'], hint: 'Twee lijnen die elkaar kruisen.', explain: 'Het kruis is het bekendste teken van het christendom.' }
  }),
  card({
    id: 'chr-bijbel', courses: CHRISTELIJK, worldviews: ['christendom'], topic: 'boek',
    title: 'De Bijbel',
    text: 'De Bijbel is het heilige boek van christenen. Het bestaat uit veel kleinere boeken, verdeeld over het Oude en het Nieuwe Testament.',
    question: { prompt: 'Hoe heet het heilige boek van christenen?', answer: 'De Bijbel', options: ['De Bijbel', 'De Veda’s', 'Een atlas'], hint: 'Het heeft een Oud en een Nieuw Testament.', explain: 'Het heilige boek van christenen is de Bijbel.' }
  }),
  card({
    id: 'chr-naastenliefde', courses: CHRISTELIJK, worldviews: ['christendom'], topic: 'waarde',
    title: 'Zorg voor elkaar',
    text: 'Voor christenen is naastenliefde belangrijk: goed zorgen voor andere mensen, ook voor mensen die je niet kent.',
    question: { prompt: 'Wat betekent naastenliefde?', answer: 'Goed zorgen voor andere mensen', options: ['Goed zorgen voor andere mensen', 'Altijd als eerste aan de beurt zijn', 'Alleen aan jezelf denken'], hint: 'Je naaste is de mens naast jou.', explain: 'Naastenliefde betekent: goed zorgen voor andere mensen.' }
  }),

  // ── Rooms-katholieke godsdienst ──
  card({
    id: 'kath-advent', courses: ['katholiek'], worldviews: ['christendom'], topic: 'feest',
    title: 'Advent',
    text: 'De advent is de tijd van ongeveer vier weken voor Kerstmis, met vier zondagen. Veel gezinnen steken elke zondag een kaars meer aan op een adventskrans.',
    question: { prompt: 'Hoeveel zondagen telt de advent?', answer: '4', options: ['4', '1', '10'], hint: 'Op de adventskrans staan evenveel kaarsen.', explain: 'De advent telt vier zondagen, tot Kerstmis.' }
  }),
  card({
    id: 'kath-paus', courses: ['katholiek'], worldviews: ['christendom'], topic: 'persoon',
    title: 'De paus',
    text: 'De paus is de leider van de rooms-katholieke Kerk. Hij woont in Vaticaanstad, in Rome.',
    question: { prompt: 'In welke stad woont de paus?', answer: 'Rome', options: ['Rome', 'Brussel', 'Parijs'], hint: 'Het is de hoofdstad van Italië.', explain: 'De paus woont in Vaticaanstad, midden in Rome.' }
  }),
  card({
    id: 'kath-allerheiligen', courses: ['katholiek'], worldviews: ['christendom'], topic: 'feest',
    title: 'Allerheiligen',
    text: 'Op 1 november is het Allerheiligen. Veel mensen gaan dan naar het kerkhof om te denken aan wie gestorven is. In België is het een vrije dag.',
    question: { prompt: 'Op welke datum valt Allerheiligen?', answer: '1 november', options: ['1 november', '25 december', '1 mei'], hint: 'Het valt in de herfstvakantie.', explain: 'Allerheiligen is op 1 november.' }
  }),

  // ── Protestants-evangelische godsdienst ──
  card({
    id: 'prot-luther', courses: ['protestants'], worldviews: ['christendom'], topic: 'persoon',
    title: 'Maarten Luther',
    text: 'Maarten Luther was een Duitse monnik. In 1517 schreef hij zijn ideeën op om de kerk te veranderen. Daarmee begon de Reformatie, waaruit de protestantse kerken ontstonden.',
    question: { prompt: 'Met wie begon de Reformatie in 1517?', answer: 'Maarten Luther', options: ['Maarten Luther', 'Karel de Grote', 'Pieter Bruegel'], hint: 'Hij was een monnik uit Duitsland.', explain: 'De Reformatie begon met Maarten Luther in 1517.' }
  }),
  card({
    id: 'prot-hervormingsdag', courses: ['protestants'], worldviews: ['christendom'], topic: 'feest',
    title: 'Hervormingsdag',
    text: 'Op 31 oktober denken veel protestanten terug aan het begin van de Reformatie. Die dag heet Hervormingsdag.',
    question: { prompt: 'Wanneer is Hervormingsdag?', answer: '31 oktober', options: ['31 oktober', '1 januari', '15 augustus'], hint: 'De laatste dag van oktober.', explain: 'Hervormingsdag is op 31 oktober.' }
  }),
  card({
    id: 'prot-verschillend', courses: ['protestants'], worldviews: ['christendom'], topic: 'samenleven',
    title: 'Veel kerken',
    text: 'Er zijn veel verschillende protestantse en evangelische kerken. Ze vieren op hun eigen manier, maar ze lezen allemaal de Bijbel.',
    question: { prompt: 'Welk boek lezen protestantse en evangelische kerken?', answer: 'De Bijbel', options: ['De Bijbel', 'Een kookboek', 'Een woordenboek'], hint: 'Het is het heilige boek van christenen.', explain: 'Protestantse en evangelische kerken lezen de Bijbel.' }
  }),

  // ── Orthodoxe godsdienst ──
  card({
    id: 'orth-iconen', courses: ['orthodox'], worldviews: ['christendom'], topic: 'symbool',
    title: 'Iconen',
    text: 'In orthodoxe kerken hangen veel iconen. Een icoon is een geschilderd beeld van Jezus, Maria of een heilige.',
    question: { prompt: 'Wat is een icoon in een orthodoxe kerk?', answer: 'Een geschilderd beeld van een heilige', options: ['Een geschilderd beeld van een heilige', 'Een soort klok', 'Een kerkbank'], hint: 'Je kijkt ernaar, het hangt aan de muur.', explain: 'Een icoon is een geschilderd beeld van Jezus, Maria of een heilige.' }
  }),
  card({
    id: 'orth-kerstmis', courses: ['orthodox'], worldviews: ['christendom'], topic: 'feest',
    title: 'Twee kalenders',
    text: 'Sommige orthodoxe kerken volgen een oudere kalender. Zij vieren Kerstmis op 7 januari. Andere orthodoxe kerken vieren op 25 december.',
    question: { prompt: 'Op welke datum vieren sommige orthodoxe christenen Kerstmis?', answer: '7 januari', options: ['7 januari', '7 maart', '7 juli'], hint: 'Kort na Nieuwjaar.', explain: 'Sommige orthodoxe kerken vieren Kerstmis op 7 januari, andere op 25 december.' }
  }),
  card({
    id: 'orth-pasen', courses: ['orthodox'], worldviews: ['christendom'], topic: 'feest',
    title: 'Orthodox Pasen',
    text: 'Pasen is het belangrijkste feest voor orthodoxe christenen. Omdat ze anders rekenen, valt orthodox Pasen soms op dezelfde dag als bij andere christenen en soms later.',
    question: { prompt: 'Wat is het belangrijkste feest voor orthodoxe christenen?', answer: 'Pasen', options: ['Pasen', 'Carnaval', 'Nieuwjaar'], hint: 'Het valt in de lente.', explain: 'Pasen is het belangrijkste feest voor orthodoxe christenen.' }
  }),

  // ── Anglicaanse godsdienst ──
  card({
    id: 'angl-engeland', courses: ['anglicaans'], worldviews: ['christendom'], topic: 'samenleven',
    title: 'Ontstaan in Engeland',
    text: 'De anglicaanse Kerk ontstond in Engeland. Nu zijn er anglicaanse kerken over de hele wereld, ook in België.',
    question: { prompt: 'In welk land ontstond de anglicaanse Kerk?', answer: 'Engeland', options: ['Engeland', 'Spanje', 'Griekenland'], hint: 'Het woord "anglicaans" lijkt op "Engels".', explain: 'De anglicaanse Kerk ontstond in Engeland.' }
  }),
  card({
    id: 'angl-canterbury', courses: ['anglicaans'], worldviews: ['christendom'], topic: 'persoon',
    title: 'De aartsbisschop van Canterbury',
    text: 'De aartsbisschop van Canterbury is een belangrijke leider voor anglicanen over de hele wereld. Canterbury is een stad in Engeland.',
    question: { prompt: 'Canterbury is een stad in …', answer: 'Engeland', options: ['Engeland', 'Italië', 'Nederland'], hint: 'Daar ontstond ook de anglicaanse Kerk.', explain: 'Canterbury ligt in Engeland.' }
  }),

  // ── Islamitische godsdienst (achter de ouderschakelaar) ──
  card({
    id: 'isl-moskee', courses: ['islam'], worldviews: ['islam'], topic: 'gebouw',
    title: 'De moskee',
    text: 'Een moskee is een gebouw waar moslims samenkomen om te bidden. Veel moskeeën hebben een toren: de minaret.',
    question: { prompt: 'Hoe heet de toren bij veel moskeeën?', answer: 'Minaret', options: ['Minaret', 'Belfort', 'Vuurtoren'], hint: 'Het woord begint met een m.', explain: 'De toren bij een moskee heet een minaret.' }
  }),
  card({
    id: 'isl-ramadan', courses: ['islam'], worldviews: ['islam'], topic: 'feest',
    title: 'Ramadan',
    text: 'De ramadan is de vastenmaand van de islam. Veel volwassen moslims eten en drinken dan overdag niet, van vroeg in de ochtend tot de zon ondergaat. Gewoontes verschillen van gezin tot gezin.',
    question: { prompt: 'Wat is de ramadan?', answer: 'De vastenmaand van de islam', options: ['De vastenmaand van de islam', 'Een zomervakantie', 'Een sportwedstrijd'], hint: 'Het duurt ongeveer een maand.', explain: 'De ramadan is de vastenmaand van de islam.' }
  }),
  card({
    id: 'isl-suikerfeest', courses: ['islam'], worldviews: ['islam'], topic: 'feest',
    title: 'Suikerfeest',
    text: 'Na de ramadan vieren moslims het Suikerfeest (Eid al-Fitr). Families komen samen en kinderen krijgen vaak iets lekkers of een cadeautje.',
    question: { prompt: 'Welk feest vieren moslims na de ramadan?', answer: 'Het Suikerfeest', options: ['Het Suikerfeest', 'Sinterklaas', 'Chanoeka'], hint: 'Er hoort iets zoets bij de naam.', explain: 'Na de ramadan vieren moslims het Suikerfeest.' }
  }),
  card({
    id: 'isl-offerfeest', courses: ['islam'], worldviews: ['islam'], topic: 'feest',
    title: 'Offerfeest',
    text: 'Het Offerfeest (Eid al-Adha) is een groot feest in de islam. Het valt ongeveer twee maanden na het Suikerfeest.',
    question: { prompt: 'Hoe heet het andere grote feest in de islam, na het Suikerfeest?', answer: 'Het Offerfeest', options: ['Het Offerfeest', 'Het Lentefeest', 'Pasen'], hint: 'In het Arabisch heet het Eid al-Adha.', explain: 'Het Offerfeest is het tweede grote feest in de islam.' }
  }),
  card({
    id: 'isl-maankalender', courses: ['islam'], worldviews: ['islam'], topic: 'feest',
    title: 'De maankalender',
    text: 'De islamitische kalender volgt de maan. Een jaar is daardoor ongeveer 11 dagen korter. Daarom valt de ramadan elk jaar wat vroeger.',
    question: { prompt: 'Wat volgt de islamitische kalender?', answer: 'De maan', options: ['De maan', 'De seizoenen', 'Het schooljaar'], hint: 'Je ziet ze ’s nachts aan de hemel.', explain: 'De islamitische kalender volgt de maan.' }
  }),
  card({
    id: 'isl-koran', courses: ['islam'], worldviews: ['islam'], topic: 'boek',
    title: 'De Koran',
    text: 'De Koran is het heilige boek van moslims. Het is in het Arabisch geschreven. De Koran leer je met je leerkracht; de app toont zelf geen Korantekst.',
    question: { prompt: 'In welke taal is de Koran geschreven?', answer: 'Arabisch', options: ['Arabisch', 'Frans', 'Engels'], hint: 'Die taal schrijf je van rechts naar links.', explain: 'De Koran is in het Arabisch geschreven.' }
  }),

  // ── Israëlitische godsdienst (jodendom) ──
  card({
    id: 'jod-synagoge', courses: ['israelitisch'], worldviews: ['jodendom'], topic: 'gebouw',
    title: 'De synagoge',
    text: 'Een synagoge is een gebouw waar joodse mensen samenkomen om te bidden, te leren en te vieren.',
    question: { prompt: 'Hoe heet het gebouw waar joodse mensen samenkomen?', answer: 'Synagoge', options: ['Synagoge', 'Kerk', 'Gurdwara'], hint: 'Het woord begint met een s.', explain: 'Joodse mensen komen samen in een synagoge.' }
  }),
  card({
    id: 'jod-davidster', courses: ['israelitisch'], worldviews: ['jodendom'], topic: 'symbool',
    title: 'De davidster',
    text: 'De davidster is een ster met zes punten. Het is een bekend teken van het jodendom.',
    question: { prompt: 'Hoeveel punten heeft de davidster?', answer: '6', options: ['6', '5', '8'], hint: 'Twee driehoeken over elkaar.', explain: 'De davidster heeft zes punten: twee driehoeken over elkaar.' }
  }),
  card({
    id: 'jod-sjabbat', courses: ['israelitisch'], worldviews: ['jodendom'], topic: 'feest',
    title: 'Sjabbat',
    text: 'Sjabbat is de wekelijkse rustdag in het jodendom. Hij begint op vrijdagavond en eindigt op zaterdagavond.',
    question: { prompt: 'Wanneer begint de sjabbat?', answer: 'Op vrijdagavond', options: ['Op vrijdagavond', 'Op maandagochtend', 'Op woensdagmiddag'], hint: 'Vlak voor het weekend.', explain: 'De sjabbat begint op vrijdagavond en eindigt op zaterdagavond.' }
  }),
  card({
    id: 'jod-chanoeka', courses: ['israelitisch'], worldviews: ['jodendom'], topic: 'feest',
    title: 'Chanoeka',
    text: 'Chanoeka is het joodse lichtjesfeest. Het duurt acht dagen en valt in november of december. Elke avond gaat er een lichtje meer aan.',
    question: { prompt: 'Hoeveel dagen duurt Chanoeka?', answer: '8', options: ['8', '2', '30'], hint: 'Elke avond een lichtje meer, tot er acht branden.', explain: 'Chanoeka duurt acht dagen.' }
  }),
  card({
    id: 'jod-pesach', courses: ['israelitisch'], worldviews: ['jodendom'], topic: 'feest',
    title: 'Pesach',
    text: 'Met Pesach denken joodse mensen terug aan het verhaal van de uittocht uit Egypte. Pesach valt in de lente.',
    question: { prompt: 'In welk seizoen valt Pesach?', answer: 'In de lente', options: ['In de lente', 'In de herfst', 'In de zomer'], hint: 'Rond dezelfde tijd als Pasen.', explain: 'Pesach valt in de lente.' }
  }),
  card({
    id: 'jod-thora', courses: ['israelitisch'], worldviews: ['jodendom'], topic: 'boek',
    title: 'De Thora',
    text: 'De Thora is het belangrijkste boek van het jodendom. In de synagoge staat ze geschreven op een grote rol.',
    question: { prompt: 'Hoe heet het belangrijkste boek van het jodendom?', answer: 'De Thora', options: ['De Thora', 'Het Nieuwe Testament', 'De Veda’s'], hint: 'Het staat op een grote rol.', explain: 'Het belangrijkste boek van het jodendom is de Thora.' }
  }),
  card({
    id: 'jod-rosj-hasjana', courses: ['israelitisch'], worldviews: ['jodendom'], topic: 'feest',
    title: 'Joods nieuwjaar',
    text: 'Rosj Hasjana is het joodse nieuwjaar. Het valt in september of oktober.',
    question: { prompt: 'Hoe heet het joodse nieuwjaar?', answer: 'Rosj Hasjana', options: ['Rosj Hasjana', 'Pesach', 'Sjabbat'], hint: 'Het valt in september of oktober.', explain: 'Het joodse nieuwjaar heet Rosj Hasjana.' }
  }),

  // ── Niet-confessionele zedenleer (vrijzinnig humanisme) ──
  card({
    id: 'zed-vrij-onderzoek', courses: ['zedenleer'], worldviews: ['vrijzinnig-humanisme'], topic: 'waarde',
    title: 'Zelf nadenken',
    text: 'In zedenleer leer je zelf nadenken en vragen stellen. Vrijzinnig humanisten noemen dat vrij onderzoek.',
    question: { prompt: 'Wat betekent vrij onderzoek?', answer: 'Zelf nadenken en vragen stellen', options: ['Zelf nadenken en vragen stellen', 'Nooit iets vragen', 'Altijd doen wat een ander zegt'], hint: 'Je zoekt zelf uit wat je ervan denkt.', explain: 'Vrij onderzoek betekent: zelf nadenken en vragen stellen.' }
  }),
  card({
    id: 'zed-lentefeest', courses: ['zedenleer'], worldviews: ['vrijzinnig-humanisme'], topic: 'feest',
    title: 'Lentefeest',
    text: 'Het Lentefeest is een vrijzinnig feest voor kinderen van ongeveer zes jaar. Het wordt in de lente gevierd.',
    question: { prompt: 'In welk seizoen vieren vrijzinnige kinderen het Lentefeest?', answer: 'In de lente', options: ['In de lente', 'In de winter', 'In de herfst'], hint: 'Kijk naar de naam van het feest.', explain: 'Het Lentefeest wordt in de lente gevierd.' }
  }),
  card({
    id: 'zed-fvj', courses: ['zedenleer'], worldviews: ['vrijzinnig-humanisme'], topic: 'feest',
    title: 'Feest Vrijzinnige Jeugd',
    text: 'Rond twaalf jaar, aan het einde van de lagere school, kunnen vrijzinnige kinderen het Feest Vrijzinnige Jeugd vieren.',
    question: { prompt: 'Rond welke leeftijd vieren kinderen het Feest Vrijzinnige Jeugd?', answer: 'Rond 12 jaar', options: ['Rond 12 jaar', 'Rond 2 jaar', 'Rond 40 jaar'], hint: 'Aan het einde van de lagere school.', explain: 'Het Feest Vrijzinnige Jeugd is rond twaalf jaar.' }
  }),
  card({
    id: 'zed-solidariteit', courses: ['zedenleer'], worldviews: ['vrijzinnig-humanisme'], topic: 'waarde',
    title: 'Solidariteit',
    text: 'Solidair zijn betekent: elkaar helpen en samen opkomen voor wie het moeilijk heeft.',
    question: { prompt: 'Wat betekent solidair zijn?', answer: 'Elkaar helpen', options: ['Elkaar helpen', 'Alles alleen houden', 'Anderen uitlachen'], hint: 'Samen sta je sterker.', explain: 'Solidair zijn betekent elkaar helpen.' }
  }),

  // ── Gedeelde set: samen leven en respect (voor elk kind) ──
  card({
    id: 'samen-feest-vragen', courses: [], worldviews: ['algemeen'], topic: 'samenleven',
    title: 'Een feest dat je niet kent',
    text: 'Je vriend of vriendin viert een feest dat jij niet kent. Je kunt vriendelijk vragen wat het feest betekent. Zo leer je elkaar beter kennen.',
    question: { prompt: 'Een vriendin viert een feest dat jij niet kent. Wat kun je doen?', answer: 'Vriendelijk vragen wat het feest betekent', options: ['Vriendelijk vragen wat het feest betekent', 'Zeggen dat het een raar feest is', 'Niet meer met haar spelen'], hint: 'Hoe zou jij het graag hebben?', explain: 'Vriendelijk vragen is een mooie manier om elkaar beter te leren kennen.' }
  }),
  card({
    id: 'samen-verschillend', courses: [], worldviews: ['algemeen'], topic: 'samenleven',
    title: 'Iedereen anders',
    text: 'In de klas geloven kinderen niet allemaal hetzelfde. Sommigen volgen een godsdienst, anderen niet. Je kunt toch goede vrienden zijn.',
    question: { prompt: 'Kinderen in je klas geloven niet allemaal hetzelfde. Kunnen jullie vrienden zijn?', answer: 'Ja, natuurlijk', options: ['Ja, natuurlijk', 'Nee, dat kan niet'], hint: 'Vriendschap gaat over hoe je met elkaar omgaat.', explain: 'Natuurlijk kunnen jullie vrienden zijn. Respect voor elkaar is wat telt.' }
  }),
  card({
    id: 'samen-stromingen', courses: [], worldviews: ['algemeen'], topic: 'samenleven',
    title: 'Veel manieren',
    text: 'Binnen één godsdienst doen mensen niet altijd alles op dezelfde manier. Er zijn verschillende stromingen en gewoontes. Wil je het weten? Vraag het aan de persoon zelf.',
    question: { prompt: 'Doen alle mensen van één godsdienst alles op dezelfde manier?', answer: 'Nee, er zijn verschillende gewoontes', options: ['Nee, er zijn verschillende gewoontes', 'Ja, altijd precies hetzelfde'], hint: 'Ook in jouw familie doet niet iedereen alles hetzelfde.', explain: 'Er zijn verschillende stromingen en gewoontes. Vraag het gerust aan de persoon zelf.' }
  }),
  card({
    id: 'samen-respect-gebouw', courses: [], worldviews: ['algemeen'], topic: 'samenleven',
    title: 'Op bezoek',
    text: 'Ga je met de klas op bezoek in een gebedshuis? Luister goed naar wie je rondleidt en volg de afspraken van dat huis. Dat is respect.',
    question: { prompt: 'Je bezoekt met de klas een gebedshuis. Wat doe je?', answer: 'Goed luisteren en de afspraken volgen', options: ['Goed luisteren en de afspraken volgen', 'Rondrennen en roepen', 'Overal aanzitten'], hint: 'Wat zou de juf of meester vragen?', explain: 'Goed luisteren en de afspraken volgen is een teken van respect.' }
  }),
  card({
    id: 'samen-delen', courses: [], worldviews: ['algemeen'], topic: 'waarde',
    title: 'Delen',
    text: 'In veel levensbeschouwingen is delen belangrijk: je geeft iets van wat je hebt aan iemand anders.',
    question: { prompt: 'Je hebt twee koekjes en je vriend heeft er geen. Wat kun je doen?', answer: 'Er eentje delen', options: ['Er eentje delen', 'Ze allebei verstoppen', 'Je vriend uitlachen'], hint: 'Hoe voelt je vriend zich dan?', explain: 'Delen maakt een ander blij.' }
  }),
  card({
    id: 'samen-kalender', courses: [], worldviews: ['algemeen'], topic: 'samenleven',
    title: 'Feesten op de kalender',
    text: 'Niet elk feest valt elk jaar op dezelfde datum. Sommige kalenders volgen de zon, andere de maan. Daarom schuiven sommige feesten op.',
    question: { prompt: 'Vallen alle feesten elk jaar op dezelfde datum?', answer: 'Nee, sommige schuiven op', options: ['Nee, sommige schuiven op', 'Ja, altijd'], hint: 'Denk aan Pasen: valt dat altijd op dezelfde dag?', explain: 'Sommige feesten, zoals Pasen, vallen elk jaar op een andere datum.' }
  }),

  // ── Kennismaken met andere levensbeschouwingen (geen schoolvak in Vlaanderen) ──
  card({
    id: 'ken-diwali', courses: [], worldviews: ['hindoeisme'], topic: 'feest',
    title: 'Divali',
    text: 'Divali is het lichtjesfeest van hindoes. Mensen zetten lichtjes en lampjes buiten en in huis. Het valt in oktober of november.',
    question: { prompt: 'Divali is een feest van …', answer: 'Lichtjes', options: ['Lichtjes', 'Sneeuw', 'Paaseieren'], hint: 'Denk aan kaarsjes en lampjes in het donker.', explain: 'Divali is het lichtjesfeest van hindoes.' }
  }),
  card({
    id: 'ken-boeddha', courses: [], worldviews: ['boeddhisme'], topic: 'persoon',
    title: 'Boeddha',
    text: 'Het boeddhisme gaat terug op Boeddha, een man die lang geleden in Azië leefde. Boeddhisten komen vaak samen in een tempel.',
    question: { prompt: 'Waar leefde Boeddha?', answer: 'In Azië', options: ['In Azië', 'In Zuid-Amerika', 'Op Antarctica'], hint: 'Het grootste werelddeel.', explain: 'Boeddha leefde lang geleden in Azië.' }
  }),
  card({
    id: 'ken-gurdwara', courses: [], worldviews: ['sikhisme'], topic: 'gebouw',
    title: 'De gurdwara',
    text: 'Sikhs komen samen in een gurdwara. In veel gurdwara’s mag iedereen gratis mee-eten aan een gezamenlijke maaltijd.',
    question: { prompt: 'Hoe heet het gebouw waar sikhs samenkomen?', answer: 'Gurdwara', options: ['Gurdwara', 'Synagoge', 'Kerk'], hint: 'Het woord begint met een g.', explain: 'Sikhs komen samen in een gurdwara.' }
  })
];

/** Woorden die erop wijzen dat een kaartje over de islam gaat (voor de ouderschakelaar). */
export const ISLAM_WORDS = /\b(islam\w*|moslim\w*|moskee\w*|minaret|ramadan|suikerfeest|offerfeest|koran|eid)\b/i;

export function touchesIslam(c: ReligionCard): boolean {
  return c.worldviews.includes('islam') || c.courses.includes('islam');
}
