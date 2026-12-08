// Handmatig samengestelde taaldata voor het 2de en 3de leerjaar.
// Elke lijst is nagekeken op spelling (Groene Boekje / woordenlijst.org).
// Vragen die hieruit gemaakt worden, worden in content.test.ts gevalideerd.
import type { Grade } from '../domain/types';
import { READING_TEXTS_GRADES } from './dutchGradesData';

/** Woorden met hun klankgroep voor spelling (ei/ij, au/ou, ...). */
export const SPELLING_PAIRS: { word: string; wrong: string; rule: string; emoji: string; grade: 2 | 3 }[] = [
  { word: 'ijs', wrong: 'eis', rule: 'ij (lange ij)', emoji: '🍦', grade: 2 },
  { word: 'trein', wrong: 'trijn', rule: 'ei (korte ei)', emoji: '🚆', grade: 2 },
  { word: 'ei', wrong: 'ij', rule: 'ei (korte ei)', emoji: '🥚', grade: 2 },
  { word: 'fiets', wrong: 'fits', rule: 'ie', emoji: '🚲', grade: 2 },
  { word: 'muis', wrong: 'mois', rule: 'ui', emoji: '🐭', grade: 2 },
  { word: 'huis', wrong: 'hois', rule: 'ui', emoji: '🏠', grade: 2 },
  { word: 'koe', wrong: 'kou', rule: 'oe', emoji: '🐄', grade: 2 },
  { word: 'boek', wrong: 'bouk', rule: 'oe', emoji: '📕', grade: 2 },
  { word: 'deur', wrong: 'duer', rule: 'eu', emoji: '🚪', grade: 2 },
  { word: 'neus', wrong: 'nues', rule: 'eu', emoji: '👃', grade: 2 },
  { word: 'auto', wrong: 'outo', rule: 'au', emoji: '🚗', grade: 2 },
  { word: 'blauw', wrong: 'blouw', rule: 'au', emoji: '🔵', grade: 2 },
  { word: 'goud', wrong: 'gaud', rule: 'ou', emoji: '🥇', grade: 2 },
  { word: 'hout', wrong: 'haut', rule: 'ou', emoji: '🪵', grade: 2 },
  { word: 'zout', wrong: 'zaut', rule: 'ou', emoji: '🧂', grade: 2 },
  { word: 'pauw', wrong: 'pouw', rule: 'au', emoji: '🦚', grade: 2 },
  { word: 'kaas', wrong: 'kas', rule: 'aa (lange klank)', emoji: '🧀', grade: 2 },
  { word: 'maan', wrong: 'man', rule: 'aa (lange klank)', emoji: '🌙', grade: 2 },
  { word: 'boom', wrong: 'bom', rule: 'oo (lange klank)', emoji: '🌳', grade: 2 },
  { word: 'vuur', wrong: 'vur', rule: 'uu (lange klank)', emoji: '🔥', grade: 2 },
  { word: 'been', wrong: 'ben', rule: 'ee (lange klank)', emoji: '🦵', grade: 2 },
  { word: 'ring', wrong: 'rink', rule: 'ng', emoji: '💍', grade: 2 },
  { word: 'bank', wrong: 'bang', rule: 'nk', emoji: '🏦', grade: 2 },
  { word: 'slang', wrong: 'slank', rule: 'ng', emoji: '🐍', grade: 2 },
  { word: 'hond', wrong: 'hont', rule: 'd achteraan (honden)', emoji: '🐕', grade: 2 },
  { word: 'paard', wrong: 'paart', rule: 'd achteraan (paarden)', emoji: '🐴', grade: 2 },
  { word: 'bed', wrong: 'bet', rule: 'd achteraan (bedden)', emoji: '🛏️', grade: 2 },
  { word: 'kat', wrong: 'kad', rule: 't achteraan (katten)', emoji: '🐈', grade: 2 },
  { word: 'school', wrong: 'skool', rule: 'sch', emoji: '🏫', grade: 2 },
  { word: 'vis', wrong: 'fis', rule: 'v vooraan', emoji: '🐟', grade: 2 },
  { word: 'zon', wrong: 'son', rule: 'z vooraan', emoji: '☀️', grade: 2 },
  { word: 'licht', wrong: 'ligt', rule: 'cht', emoji: '💡', grade: 2 },
  { word: 'nacht', wrong: 'nagt', rule: 'cht', emoji: '🌃', grade: 2 },
  { word: 'eend', wrong: 'eent', rule: 'd achteraan (eenden)', emoji: '🦆', grade: 2 },
  { word: 'brood', wrong: 'broot', rule: 'd achteraan (broden)', emoji: '🍞', grade: 2 },
  { word: 'reis', wrong: 'rijs', rule: 'ei (korte ei)', emoji: '🧳', grade: 3 },
  { word: 'klein', wrong: 'klijn', rule: 'ei (korte ei)', emoji: '🐜', grade: 3 },
  { word: 'wijn', wrong: 'wein', rule: 'ij (lange ij)', emoji: '🍇', grade: 3 },
  { word: 'tijger', wrong: 'teiger', rule: 'ij (lange ij)', emoji: '🐯', grade: 3 },
  { word: 'kijken', wrong: 'keiken', rule: 'ij (lange ij)', emoji: '👀', grade: 3 },
  { word: 'schaap', wrong: 'sgaap', rule: 'sch', emoji: '🐑', grade: 3 },
  { word: 'schoen', wrong: 'sgoen', rule: 'sch', emoji: '👟', grade: 3 },
  { word: 'mensen', wrong: 'mense', rule: 'meervoud -en', emoji: '👨‍👩‍👧', grade: 3 },
  { word: 'giraf', wrong: 'gieraf', rule: 'i in open lettergreep', emoji: '🦒', grade: 3 },
  { word: 'bomen', wrong: 'boomen', rule: 'open lettergreep: één o', emoji: '🌳', grade: 3 },
  { word: 'manen', wrong: 'maanen', rule: 'open lettergreep: één a', emoji: '🌙', grade: 3 },
  { word: 'bakker', wrong: 'baker', rule: 'gesloten lettergreep: dubbele medeklinker', emoji: '🥖', grade: 3 },
  { word: 'kippen', wrong: 'kipen', rule: 'gesloten lettergreep: dubbele medeklinker', emoji: '🐔', grade: 3 },
  { word: 'stoel', wrong: 'stoul', rule: 'oe', emoji: '🪑', grade: 3 },
  { word: 'sneeuw', wrong: 'sneuw', rule: 'eeuw', emoji: '❄️', grade: 3 },
  { word: 'nieuw', wrong: 'niew', rule: 'ieuw', emoji: '✨', grade: 3 },
  { word: 'leeuw', wrong: 'leuw', rule: 'eeuw', emoji: '🦁', grade: 3 },
  { word: 'duif', wrong: 'duiv', rule: 'f achteraan (duiven)', emoji: '🕊️', grade: 3 },
  { word: 'web', wrong: 'wep', rule: 'b achteraan (webben)', emoji: '🕸️', grade: 3 },
  { word: 'vogel', wrong: 'fogel', rule: 'v vooraan', emoji: '🐦', grade: 3 },
  { word: 'appel', wrong: 'apel', rule: 'gesloten lettergreep: dubbele medeklinker', emoji: '🍎', grade: 3 },
  { word: 'regen', wrong: 'reegen', rule: 'open lettergreep: één e', emoji: '🌧️', grade: 3 },
  { word: 'tafel', wrong: 'taafel', rule: 'open lettergreep: één a', emoji: '🍽️', grade: 3 }
];

/** Meervouden. */
export const PLURALS: { one: string; many: string; grade: 2 | 3 }[] = [
  { one: 'boek', many: 'boeken', grade: 2 }, { one: 'auto', many: "auto's", grade: 3 }, { one: 'kat', many: 'katten', grade: 2 },
  { one: 'hond', many: 'honden', grade: 2 }, { one: 'appel', many: 'appels', grade: 2 }, { one: 'tafel', many: 'tafels', grade: 2 },
  { one: 'bal', many: 'ballen', grade: 2 }, { one: 'vis', many: 'vissen', grade: 2 }, { one: 'boom', many: 'bomen', grade: 3 },
  { one: 'raam', many: 'ramen', grade: 3 }, { one: 'been', many: 'benen', grade: 3 }, { one: 'muur', many: 'muren', grade: 3 },
  { one: 'kind', many: 'kinderen', grade: 2 }, { one: 'ei', many: 'eieren', grade: 3 }, { one: 'koe', many: 'koeien', grade: 3 },
  { one: 'lepel', many: 'lepels', grade: 2 }, { one: 'oma', many: "oma's", grade: 3 }, { one: 'fiets', many: 'fietsen', grade: 2 },
  { one: 'brief', many: 'brieven', grade: 3 }, { one: 'huis', many: 'huizen', grade: 3 }, { one: 'pen', many: 'pennen', grade: 2 },
  { one: 'stoel', many: 'stoelen', grade: 2 }, { one: 'deur', many: 'deuren', grade: 2 }, { one: 'jongen', many: 'jongens', grade: 2 }
];

/** Verkleinwoorden. */
export const DIMINUTIVES: { word: string; small: string }[] = [
  { word: 'boom', small: 'boompje' }, { word: 'huis', small: 'huisje' }, { word: 'bal', small: 'balletje' }, { word: 'raam', small: 'raampje' },
  { word: 'stoel', small: 'stoeltje' }, { word: 'kat', small: 'katje' }, { word: 'vis', small: 'visje' }, { word: 'koning', small: 'koninkje' },
  { word: 'bloem', small: 'bloempje' }, { word: 'deur', small: 'deurtje' }, { word: 'boek', small: 'boekje' }, { word: 'ei', small: 'eitje' },
  { word: 'ring', small: 'ringetje' }, { word: 'man', small: 'mannetje' }, { word: 'tafel', small: 'tafeltje' }, { word: 'kip', small: 'kippetje' }
];

/** Lidwoorden. */
export const ARTICLES: { word: string; art: 'de' | 'het' }[] = [
  { word: 'huis', art: 'het' }, { word: 'boek', art: 'het' }, { word: 'kind', art: 'het' }, { word: 'paard', art: 'het' },
  { word: 'raam', art: 'het' }, { word: 'water', art: 'het' }, { word: 'konijn', art: 'het' }, { word: 'brood', art: 'het' },
  { word: 'schaap', art: 'het' }, { word: 'bed', art: 'het' }, { word: 'meisje', art: 'het' }, { word: 'varken', art: 'het' },
  { word: 'hond', art: 'de' }, { word: 'kat', art: 'de' }, { word: 'tafel', art: 'de' }, { word: 'stoel', art: 'de' },
  { word: 'zon', art: 'de' }, { word: 'maan', art: 'de' }, { word: 'fiets', art: 'de' }, { word: 'deur', art: 'de' },
  { word: 'school', art: 'de' }, { word: 'boom', art: 'de' }, { word: 'jongen', art: 'de' }, { word: 'appel', art: 'de' }
];

/** Woordenschat: synoniemen en tegenstellingen. */
export const SYNONYMS: [string, string][] = [
  ['blij', 'vrolijk'], ['groot', 'reusachtig'], ['snel', 'vlug'], ['mooi', 'prachtig'], ['bang', 'angstig'],
  ['praten', 'spreken'], ['kijken', 'zien'], ['stil', 'rustig'], ['moe', 'vermoeid'], ['lekker', 'smakelijk'],
  ['beginnen', 'starten'], ['klein', 'piepklein'], ['boos', 'kwaad'], ['slim', 'verstandig']
];
export const OPPOSITES: [string, string][] = [
  ['groot', 'klein'], ['warm', 'koud'], ['snel', 'traag'], ['hoog', 'laag'], ['dag', 'nacht'], ['open', 'dicht'],
  ['blij', 'verdrietig'], ['licht', 'donker'], ['vol', 'leeg'], ['nat', 'droog'], ['oud', 'jong'], ['zwaar', 'licht'],
  ['vroeg', 'laat'], ['binnen', 'buiten'], ['boven', 'onder'], ['lang', 'kort']
];

/** Zinnen voor zinsbouw (woorden in de juiste volgorde zetten). */
export const SENTENCES: { words: string[]; grade: 2 | 3 }[] = [
  { words: ['De', 'kat', 'slaapt', 'op', 'de', 'bank.'], grade: 2 },
  { words: ['Ik', 'fiets', 'naar', 'school.'], grade: 2 },
  { words: ['Mama', 'bakt', 'een', 'taart.'], grade: 2 },
  { words: ['De', 'zon', 'schijnt', 'vandaag.'], grade: 2 },
  { words: ['Wij', 'spelen', 'in', 'het', 'park.'], grade: 2 },
  { words: ['De', 'hond', 'blaft', 'naar', 'de', 'postbode.'], grade: 2 },
  { words: ['Opa', 'leest', 'een', 'boek', 'voor.'], grade: 2 },
  { words: ['Het', 'regent', 'al', 'de', 'hele', 'dag.'], grade: 2 },
  { words: ['Lina', 'eet', 'een', 'boterham', 'met', 'kaas.'], grade: 2 },
  { words: ['De', 'vogel', 'zingt', 'in', 'de', 'boom.'], grade: 2 },
  { words: ['Morgen', 'gaan', 'we', 'naar', 'de', 'zee.'], grade: 3 },
  { words: ['In', 'de', 'winter', 'vallen', 'er', 'sneeuwvlokken.'], grade: 3 },
  { words: ['Na', 'school', 'maak', 'ik', 'mijn', 'huiswerk.'], grade: 3 },
  { words: ['De', 'juf', 'vertelt', 'een', 'spannend', 'verhaal.'], grade: 3 },
  { words: ['Waarom', 'is', 'de', 'lucht', 'blauw?'], grade: 3 },
  { words: ['Op', 'zaterdag', 'zwem', 'ik', 'in', 'het', 'zwembad.'], grade: 3 },
  { words: ['De', 'bakker', 'verkoopt', 'vers', 'brood.'], grade: 3 },
  { words: ['Mijn', 'broer', 'speelt', 'graag', 'voetbal.'], grade: 3 },
  { words: ['Wie', 'heeft', 'mijn', 'pennenzak', 'gezien?'], grade: 3 },
  { words: ['Gisteren', 'bezochten', 'we', 'de', 'dierentuin.'], grade: 3 }
];

/** Technisch lezen: woord bij plaatje. */
export const READ_WORDS: { word: string; emoji: string; grade: 2 | 3 }[] = [
  { word: 'kip', emoji: '🐔', grade: 2 }, { word: 'vis', emoji: '🐟', grade: 2 }, { word: 'boom', emoji: '🌳', grade: 2 },
  { word: 'maan', emoji: '🌙', grade: 2 }, { word: 'zon', emoji: '☀️', grade: 2 }, { word: 'muis', emoji: '🐭', grade: 2 },
  { word: 'fiets', emoji: '🚲', grade: 2 }, { word: 'appel', emoji: '🍎', grade: 2 }, { word: 'bloem', emoji: '🌸', grade: 2 },
  { word: 'koe', emoji: '🐄', grade: 2 }, { word: 'trein', emoji: '🚆', grade: 2 }, { word: 'ster', emoji: '⭐', grade: 2 },
  { word: 'olifant', emoji: '🐘', grade: 3 }, { word: 'vlinder', emoji: '🦋', grade: 3 }, { word: 'schildpad', emoji: '🐢', grade: 3 },
  { word: 'paraplu', emoji: '☂️', grade: 3 }, { word: 'aardbei', emoji: '🍓', grade: 3 }, { word: 'raket', emoji: '🚀', grade: 3 },
  { word: 'kasteel', emoji: '🏰', grade: 3 }, { word: 'pinguïn', emoji: '🐧', grade: 3 }, { word: 'regenboog', emoji: '🌈', grade: 3 },
  { word: 'helikopter', emoji: '🚁', grade: 3 }, { word: 'sneeuwman', emoji: '⛄', grade: 3 }, { word: 'dinosaurus', emoji: '🦕', grade: 3 }
];

/** Werkwoorden voor zinsbouw/grammatica in het 3de leerjaar (tegenwoordige tijd). */
export const VERBS: { stem: string; inf: string }[] = [
  { stem: 'loop', inf: 'lopen' }, { stem: 'speel', inf: 'spelen' }, { stem: 'werk', inf: 'werken' }, { stem: 'zwem', inf: 'zwemmen' },
  { stem: 'lees', inf: 'lezen' }, { stem: 'fiets', inf: 'fietsen' }, { stem: 'teken', inf: 'tekenen' }, { stem: 'drink', inf: 'drinken' },
  { stem: 'zing', inf: 'zingen' }, { stem: 'kook', inf: 'koken' }
];

export interface ReadingText {
  id: string;
  grade: Grade;
  title: string;
  emoji: string;
  text: string;
  questions: { q: string; a: string; wrong: string[] }[];
}

/** Korte leesteksten voor begrijpend lezen (zelf geschreven, AVI-indicatief M3–E4). */
const READING_TEXTS_23: ReadingText[] = [
  {
    id: 'r2-01', grade: 2, title: 'Max zoekt zijn bal', emoji: '⚽',
    text: 'Max speelt in de tuin. Zijn rode bal rolt weg. Max kijkt onder de struik. Daar ligt de bal niet. Dan ziet hij de bal bij de vijver. Max is blij.',
    questions: [
      { q: 'Welke kleur heeft de bal?', a: 'rood', wrong: ['blauw', 'geel'] },
      { q: 'Waar ligt de bal?', a: 'bij de vijver', wrong: ['onder de struik', 'in het huis'] },
      { q: 'Hoe voelt Max zich op het einde?', a: 'blij', wrong: ['boos', 'bang'] }
    ]
  },
  {
    id: 'r2-02', grade: 2, title: 'De markt', emoji: '🧺',
    text: 'Op zaterdag gaat Noor met oma naar de markt. Ze kopen appels en kaas. Oma betaalt met een briefje van tien euro. Noor draagt de tas naar huis.',
    questions: [
      { q: 'Wanneer gaan ze naar de markt?', a: 'op zaterdag', wrong: ['op maandag', 'op zondag'] },
      { q: 'Wat kopen ze?', a: 'appels en kaas', wrong: ['brood en melk', 'bloemen'] },
      { q: 'Wie draagt de tas?', a: 'Noor', wrong: ['oma', 'de verkoper'] }
    ]
  },
  {
    id: 'r2-03', grade: 2, title: 'Een nieuw konijn', emoji: '🐰',
    text: 'Adam krijgt een konijn. Het konijn is wit met bruine vlekken. Adam noemt het Wolkje. Wolkje eet graag wortels en sla. Elke dag geeft Adam vers water.',
    questions: [
      { q: 'Hoe heet het konijn?', a: 'Wolkje', wrong: ['Vlekje', 'Adam'] },
      { q: 'Wat eet Wolkje graag?', a: 'wortels en sla', wrong: ['vlees', 'snoep'] },
      { q: 'Wat geeft Adam elke dag?', a: 'vers water', wrong: ['melk', 'een bal'] }
    ]
  },
  {
    id: 'r2-04', grade: 2, title: 'Regen', emoji: '🌧️',
    text: 'Het regent hard. Lars trekt zijn laarzen en zijn regenjas aan. Hij springt in de plassen. Plets! Zijn broek wordt toch een beetje nat. Thuis drinkt hij warme chocomelk.',
    questions: [
      { q: 'Wat trekt Lars aan?', a: 'laarzen en een regenjas', wrong: ['sandalen', 'een zwembroek'] },
      { q: 'Wat doet Lars buiten?', a: 'in de plassen springen', wrong: ['voetballen', 'slapen'] },
      { q: 'Wat drinkt hij thuis?', a: 'warme chocomelk', wrong: ['limonade', 'koud water'] }
    ]
  },
  {
    id: 'r2-05', grade: 2, title: 'Het verjaardagsfeest', emoji: '🎂',
    text: 'Amira wordt acht jaar. Ze nodigt vier vrienden uit. Papa bakt een taart met aardbeien. Ze spelen stoelendans. Iedereen zingt een lied voor Amira.',
    questions: [
      { q: 'Hoe oud wordt Amira?', a: 'acht jaar', wrong: ['zeven jaar', 'negen jaar'] },
      { q: 'Wie bakt de taart?', a: 'papa', wrong: ['mama', 'Amira'] },
      { q: 'Welk spel spelen ze?', a: 'stoelendans', wrong: ['verstoppertje', 'voetbal'] }
    ]
  },
  {
    id: 'r2-06', grade: 2, title: 'In het bos', emoji: '🌲',
    text: 'De klas wandelt in het bos. De juf wijst naar een eekhoorn in een boom. Finn vindt een dennenappel. Sara hoort een specht kloppen. Het is een fijne dag.',
    questions: [
      { q: 'Wat ziet de juf in de boom?', a: 'een eekhoorn', wrong: ['een uil', 'een kat'] },
      { q: 'Wat vindt Finn?', a: 'een dennenappel', wrong: ['een veer', 'een steen'] },
      { q: 'Wat hoort Sara?', a: 'een specht', wrong: ['een hond', 'een trein'] }
    ]
  },
  {
    id: 'r2-07', grade: 2, title: 'Naar de bib', emoji: '📚',
    text: 'Op woensdag gaat Ilias naar de bibliotheek. Hij leent twee boeken over dinosaurussen en één strip. Na drie weken brengt hij de boeken terug.',
    questions: [
      { q: 'Hoeveel boeken over dinosaurussen leent Ilias?', a: 'twee', wrong: ['één', 'drie'] },
      { q: 'Wanneer gaat hij naar de bib?', a: 'op woensdag', wrong: ['op vrijdag', 'op zondag'] },
      { q: 'Wanneer brengt hij de boeken terug?', a: 'na drie weken', wrong: ['na een dag', 'nooit'] }
    ]
  },
  {
    id: 'r2-08', grade: 2, title: 'De sneeuwman', emoji: '⛄',
    text: 'Het heeft gesneeuwd. Emma en haar broer maken een sneeuwman. Hij krijgt een wortel als neus en twee knopen als ogen. Ze geven hem een sjaal van papa.',
    questions: [
      { q: 'Wat is de neus van de sneeuwman?', a: 'een wortel', wrong: ['een knoop', 'een steen'] },
      { q: 'Met wie maakt Emma de sneeuwman?', a: 'met haar broer', wrong: ['met mama', 'alleen'] },
      { q: 'Van wie is de sjaal?', a: 'van papa', wrong: ['van Emma', 'van de buren'] }
    ]
  },
  {
    id: 'r3-01', grade: 3, title: 'De verloren sleutel', emoji: '🔑',
    text: 'Toen Yasmine thuiskwam, kon ze haar sleutel niet vinden. Ze zocht in haar boekentas en in haar jaszakken. Uiteindelijk belde ze bij de buurvrouw aan. Die had een reservesleutel, want mama had die vorige week bij haar gelegd.',
    questions: [
      { q: 'Waar zocht Yasmine eerst?', a: 'in haar boekentas', wrong: ['onder de mat', 'in de brievenbus'] },
      { q: 'Waarom had de buurvrouw een sleutel?', a: 'mama had die bij haar gelegd', wrong: ['ze had hem gevonden', 'ze woont er ook'] },
      { q: 'Wat betekent "reservesleutel"?', a: 'een extra sleutel', wrong: ['een kapotte sleutel', 'een grote sleutel'] }
    ]
  },
  {
    id: 'r3-02', grade: 3, title: 'Bijen in de tuin', emoji: '🐝',
    text: 'Bijen vliegen van bloem naar bloem. Ze verzamelen nectar en stuifmeel. Zo helpen ze de bloemen om vruchten te maken. Zonder bijen zouden er veel minder appels en peren zijn. Daarom zaaien sommige mensen bloemen voor de bijen.',
    questions: [
      { q: 'Wat verzamelen bijen?', a: 'nectar en stuifmeel', wrong: ['water en zand', 'blaadjes'] },
      { q: 'Waarom zijn bijen belangrijk?', a: 'ze helpen bloemen vruchten te maken', wrong: ['ze maken de bloemen kapot', 'ze eten appels'] },
      { q: 'Wat doen sommige mensen voor de bijen?', a: 'bloemen zaaien', wrong: ['nesten weghalen', 'bomen omzagen'] }
    ]
  },
  {
    id: 'r3-03', grade: 3, title: 'Een brief aan opa', emoji: '✉️',
    text: 'Milan schrijft een brief aan zijn opa, die in Gent woont. Hij vertelt over zijn nieuwe fiets en over zijn zwemdiploma. Op de envelop kleeft hij een postzegel. Drie dagen later belt opa: hij is heel trots.',
    questions: [
      { q: 'Waar woont opa?', a: 'in Gent', wrong: ['in Brugge', 'bij Milan'] },
      { q: 'Wat kleeft Milan op de envelop?', a: 'een postzegel', wrong: ['een sticker', 'een foto'] },
      { q: 'Hoe voelt opa zich?', a: 'trots', wrong: ['boos', 'verdrietig'] }
    ]
  },
  {
    id: 'r3-04', grade: 3, title: 'De moestuin', emoji: '🥕',
    text: 'In de lente zaait de klas wortelen, radijsjes en sla in de schooltuin. Elke week gieten twee kinderen de planten. De radijsjes zijn als eerste klaar, al na vier weken. De wortelen hebben meer tijd nodig.',
    questions: [
      { q: 'Wanneer zaait de klas?', a: 'in de lente', wrong: ['in de winter', 'in de herfst'] },
      { q: 'Welke groente is als eerste klaar?', a: 'de radijsjes', wrong: ['de wortelen', 'de sla'] },
      { q: 'Wat betekent "gieten"?', a: 'water geven', wrong: ['plukken', 'zaaien'] }
    ]
  },
  {
    id: 'r3-05', grade: 3, title: 'Het voetbaltoernooi', emoji: '🏆',
    text: 'Op het toernooi speelde het team van Nora drie wedstrijden. De eerste verloren ze, maar daarna wonnen ze twee keer. De trainer zei dat ze goed hadden samengewerkt. Op de terugweg zongen ze in de bus.',
    questions: [
      { q: 'Hoeveel wedstrijden speelde het team?', a: 'drie', wrong: ['twee', 'vier'] },
      { q: 'Hoeveel keer wonnen ze?', a: 'twee keer', wrong: ['één keer', 'drie keer'] },
      { q: 'Wat zei de trainer?', a: 'dat ze goed samenwerkten', wrong: ['dat ze te traag waren', 'niets'] }
    ]
  },
  {
    id: 'r3-06', grade: 3, title: 'De vuurtoren', emoji: '🗼',
    text: 'Een vuurtoren staat aan de kust. Zijn sterke lamp draait rond in het donker. Zo zien schepen waar de kust is en botsen ze niet tegen de rotsen. Vroeger woonde er een vuurtorenwachter in de toren. Nu werken de meeste lampen automatisch.',
    questions: [
      { q: 'Waar staat een vuurtoren?', a: 'aan de kust', wrong: ['in de stad', 'op een berg in het bos'] },
      { q: 'Waarom is de lamp belangrijk?', a: 'schepen zien waar de kust is', wrong: ['om te lezen', 'om vissen te lokken'] },
      { q: 'Hoe werken de meeste lampen nu?', a: 'automatisch', wrong: ['met kaarsen', 'niet meer'] }
    ]
  },
  {
    id: 'r3-07', grade: 3, title: 'Een ruzie oplossen', emoji: '🤝',
    text: 'Sara en Finn wilden allebei met de groene bal spelen. Ze begonnen te roepen. De juf vroeg wat er aan de hand was. Samen bedachten ze een plan: om de beurt mocht iemand tien minuten met de bal spelen. Daarna speelden ze samen.',
    questions: [
      { q: 'Waarom hadden ze ruzie?', a: 'ze wilden allebei de bal', wrong: ['ze waren moe', 'de bal was kapot'] },
      { q: 'Wat was het plan?', a: 'om de beurt spelen', wrong: ['de bal weggooien', 'niet meer spelen'] },
      { q: 'Hoe eindigt het verhaal?', a: 'ze spelen samen', wrong: ['ze gaan naar huis', 'ze huilen'] }
    ]
  },
  {
    id: 'r3-08', grade: 3, title: 'De egel', emoji: '🦔',
    text: 'In de herfst eet de egel heel veel slakken, wormen en kevers. Zo wordt hij dik genoeg voor zijn winterslaap. Hij maakt een nest van bladeren onder een struik. Daar slaapt hij tot het in de lente weer warmer wordt.',
    questions: [
      { q: 'Wat eet de egel?', a: 'slakken, wormen en kevers', wrong: ['gras en hooi', 'appels en peren'] },
      { q: 'Waarom eet hij zoveel in de herfst?', a: 'voor zijn winterslaap', wrong: ['omdat hij verveeld is', 'om te groeien'] },
      { q: 'Waarvan maakt hij een nest?', a: 'van bladeren', wrong: ['van stenen', 'van papier'] }
    ]
  },
  // v3.1: extra handgeschreven teksten
  {
    id: 'r2-09', grade: 2, title: 'De nieuwe fiets', emoji: '🚲',
    text: 'Sem krijgt een blauwe fiets voor zijn verjaardag. Eerst valt hij een paar keer. Papa houdt het zadel vast. Na drie dagen kan Sem alleen fietsen. Hij fietst trots naar de bakker.',
    questions: [
      { q: 'Welke kleur heeft de fiets?', a: 'blauw', wrong: ['groen', 'rood'] },
      { q: 'Wie helpt Sem?', a: 'papa', wrong: ['oma', 'de juf'] },
      { q: 'Na hoeveel dagen kan Sem alleen fietsen?', a: 'drie', wrong: ['één', 'tien'] }
    ]
  },
  {
    id: 'r2-10', grade: 2, title: 'Regen', emoji: '🌧️',
    text: 'Het regent hard. Lotte trekt haar laarzen en haar gele regenjas aan. Ze springt in elke plas. Thuis zijn haar sokken toch nat. Mama lacht en geeft haar warme chocolademelk.',
    questions: [
      { q: 'Wat trekt Lotte aan?', a: 'laarzen en een regenjas', wrong: ['sandalen en een pet', 'een badpak'] },
      { q: 'Wat doet Lotte buiten?', a: 'in plassen springen', wrong: ['zwemmen', 'slapen'] },
      { q: 'Wat krijgt Lotte thuis?', a: 'warme chocolademelk', wrong: ['een ijsje', 'een nieuwe jas'] }
    ]
  },
  {
    id: 'r2-11', grade: 2, title: 'De zieke kat', emoji: '🐈',
    text: 'Poes Mimi wil niet eten. Ze ligt de hele dag in haar mand. Kato gaat met mama naar de dierenarts. De dierenarts geeft Mimi een pilletje. Twee dagen later speelt Mimi weer met een bolletje wol.',
    questions: [
      { q: 'Wat is er met Mimi?', a: 'ze is ziek', wrong: ['ze is weggelopen', 'ze heeft honger'] },
      { q: 'Wie helpt Mimi beter worden?', a: 'de dierenarts', wrong: ['de bakker', 'de buurman'] },
      { q: 'Waarmee speelt Mimi op het einde?', a: 'een bolletje wol', wrong: ['een bal', 'een muis'] }
    ]
  },
  {
    id: 'r2-12', grade: 2, title: 'Zandkasteel', emoji: '🏖️',
    text: 'Aan zee bouwen Ilias en zijn zus een groot zandkasteel. Ze maken een gracht en vier torens. Op de hoogste toren zetten ze een schelp. Dan komt de zee dichterbij. De gracht loopt vol water.',
    questions: [
      { q: 'Hoeveel torens heeft het kasteel?', a: 'vier', wrong: ['twee', 'zes'] },
      { q: 'Wat staat er op de hoogste toren?', a: 'een schelp', wrong: ['een vlag', 'een steen'] },
      { q: 'Waarmee loopt de gracht vol?', a: 'water', wrong: ['zand', 'bladeren'] }
    ]
  },
  {
    id: 'r2-13', grade: 2, title: 'Samen opruimen', emoji: '🧸',
    text: 'De klas is een rommel. Juf zegt: "Wie helpt?" Iedereen helpt mee. Yara zet de boeken in de kast. Tom raapt papiertjes op. In vijf minuten is alles netjes. Samen gaat het snel.',
    questions: [
      { q: 'Wat doet Yara?', a: 'boeken in de kast zetten', wrong: ['papiertjes oprapen', 'de bord poetsen'] },
      { q: 'Hoe lang duurt het opruimen?', a: 'vijf minuten', wrong: ['een uur', 'een dag'] },
      { q: 'Wat leren we uit dit verhaal?', a: 'samen gaat het sneller', wrong: ['alleen gaat het sneller', 'opruimen is niet nodig'] }
    ]
  },
  {
    id: 'r2-14', grade: 2, title: 'De sneeuwman', emoji: '⛄',
    text: 'Het heeft gesneeuwd. Fien en Bram rollen twee grote ballen. Ze zetten de kleine bal op de grote. Een wortel wordt de neus. Twee steentjes zijn de ogen. Bram geeft de sneeuwman zijn sjaal.',
    questions: [
      { q: 'Wat is de neus van de sneeuwman?', a: 'een wortel', wrong: ['een steentje', 'een tak'] },
      { q: 'Waarmee maken ze de ogen?', a: 'steentjes', wrong: ['knopen', 'bladeren'] },
      { q: 'Wat geeft Bram aan de sneeuwman?', a: 'zijn sjaal', wrong: ['zijn muts', 'zijn handschoenen'] }
    ]
  },
  {
    id: 'r3-09', grade: 3, title: 'Het geheim van de bijen', emoji: '🐝',
    text: 'Een bij die bloemen met veel nectar vindt, vliegt terug naar de korf. Daar maakt ze een soort dansje. Door de richting en de snelheid van de dans weten de andere bijen waar de bloemen zijn. Zo vinden ze samen genoeg voedsel. Van de nectar maken de bijen honing.',
    questions: [
      { q: 'Waarom maakt de bij een dansje?', a: 'om te tonen waar de bloemen zijn', wrong: ['omdat ze blij is', 'om warm te worden'] },
      { q: 'Wat maken de bijen van nectar?', a: 'honing', wrong: ['was', 'stuifmeel'] },
      { q: 'Wat vertelt de richting van de dans?', a: 'waar de bloemen zijn', wrong: ['hoe oud de bij is', 'hoe laat het is'] }
    ]
  },
  {
    id: 'r3-10', grade: 3, title: 'De verloren sleutel', emoji: '🔑',
    text: 'Na school kan Nora de voordeur niet openen: haar sleutel is weg. Ze denkt na. In de turnles had ze haar jas uitgedaan. Ze loopt terug naar school. De conciërge heeft een sleutel met een roze hanger gevonden. Het is die van Nora! Voortaan hangt ze haar sleutel aan een koord.',
    questions: [
      { q: 'Waar was Nora haar sleutel kwijtgeraakt?', a: 'op school', wrong: ['in de winkel', 'in het park'] },
      { q: 'Hoe herkent Nora haar sleutel?', a: 'aan de roze hanger', wrong: ['aan de kleur van de deur', 'aan haar naam'] },
      { q: 'Wat doet Nora voortaan?', a: 'de sleutel aan een koord hangen', wrong: ['de deur openlaten', 'geen sleutel meer meenemen'] }
    ]
  },
  {
    id: 'r3-11', grade: 3, title: 'Van zaadje tot zonnebloem', emoji: '🌻',
    text: 'In april plant Lars een zonnebloempit in een potje aarde. Hij geeft elke dag een beetje water. Na een week piept er een groen kiemplantje boven. In mei zet hij de plant in de tuin. In augustus is de zonnebloem groter dan Lars zelf. De bloem draait mee met de zon.',
    questions: [
      { q: 'Wanneer plant Lars de pit?', a: 'in april', wrong: ['in augustus', 'in december'] },
      { q: 'Wat zie je na een week?', a: 'een kiemplantje', wrong: ['een grote bloem', 'niets'] },
      { q: 'Wat doet de bloem met de zon?', a: 'ze draait mee', wrong: ['ze verstopt zich', 'ze wordt kleiner'] }
    ]
  },
  {
    id: 'r3-12', grade: 3, title: 'Een brief aan oma', emoji: '✉️',
    text: 'Lieve oma, vorige week was ik op schoolreis naar de zoo. Ik zag een olifant die zich waste met zijn slurf. Het mooiste vond ik de pinguïns: ze gleden op hun buik in het water. Kom je zondag op bezoek? Dan toon ik je mijn foto\'s. Veel kusjes van Amira.',
    questions: [
      { q: 'Wat voor tekst is dit?', a: 'een brief', wrong: ['een recept', 'een gedicht'] },
      { q: 'Wat vond Amira het mooiste?', a: 'de pinguïns', wrong: ['de olifant', 'de leeuwen'] },
      { q: 'Wat vraagt Amira aan oma?', a: 'of ze zondag op bezoek komt', wrong: ['of ze naar de zoo gaat', 'of ze foto\'s stuurt'] }
    ]
  },
  {
    id: 'r3-13', grade: 3, title: 'Hoe maak je pannenkoeken?', emoji: '🥞',
    text: 'Je hebt bloem, melk, eieren en een snuifje zout nodig. Doe de bloem in een kom. Breek de eieren erboven. Giet er al roerend langzaam melk bij, tot het beslag glad is. Vraag een volwassene om de pan heet te maken. Bak de pannenkoek tot beide kanten goudbruin zijn.',
    questions: [
      { q: 'Wat doe je eerst in de kom?', a: 'de bloem', wrong: ['de melk', 'het zout'] },
      { q: 'Wanneer is het beslag goed?', a: 'als het glad is', wrong: ['als het koud is', 'als het zwart is'] },
      { q: 'Wie maakt de pan heet?', a: 'een volwassene', wrong: ['het kind alleen', 'niemand'] }
    ]
  },
  {
    id: 'r3-14', grade: 3, title: 'De trein van zeven uur', emoji: '🚆',
    text: 'Elke ochtend neemt mama de trein van zeven uur naar Gent. Vandaag heeft de trein tien minuten vertraging door een defecte wissel. Mama stuurt een bericht naar haar werk. Ze leest intussen een boek op het perron. Om tien over zeven rijdt de trein eindelijk binnen.',
    questions: [
      { q: 'Waarom heeft de trein vertraging?', a: 'door een defecte wissel', wrong: ['door sneeuw', 'door een staking'] },
      { q: 'Wat doet mama terwijl ze wacht?', a: 'een boek lezen', wrong: ['koffie drinken', 'slapen'] },
      { q: 'Hoe laat komt de trein aan?', a: 'om tien over zeven', wrong: ['om zeven uur', 'om half acht'] }
    ]
  }
];

/** Alle leesteksten: 2de/3de leerjaar hierboven, 1ste en 4de–6de in dutchGradesData.ts (fase 8). */
export const READING_TEXTS: ReadingText[] = [...READING_TEXTS_23, ...READING_TEXTS_GRADES];

/** Schrijf- en creatieve opdrachten (open, niet automatisch beoordeeld). */
export const WRITING_PROMPTS: string[] = [
  'Schrijf drie zinnen over je lievelingsdier.',
  'Teken je kamer en schrijf er vijf woorden bij.',
  'Schrijf een kaartje voor iemand die je graag ziet.',
  'Bedenk een nieuw einde voor het verhaal van vandaag.',
  'Schrijf een boodschappenlijstje met vijf dingen.',
  'Wat deed je vorig weekend? Schrijf twee zinnen.',
  'Maak een tekening van een monster en geef het een naam.',
  'Schrijf een raadsel over een dier.',
  'Maak een stripje van drie vakjes over je ochtend.',
  'Schrijf een recept voor een gekke soep.',
  'Teken een kaart van je straat met drie dingen erop.',
  'Bedenk een nieuw spel voor op de speelplaats en schrijf de regels.',
  'Schrijf vijf woorden die rijmen op "maan".',
  'Interview iemand thuis: stel drie vragen en schrijf de antwoorden op.',
  'Maak een affiche voor een verzonnen voorstelling.',
  'Schrijf wat je zou doen als je een dag onzichtbaar was.',
  'Verzamel vijf blaadjes en sorteer ze van klein naar groot.',
  'Schrijf een bedankkaartje voor iemand op school.'
];

export const MOVEMENT_BREAKS: string[] = [
  'Sta op en spring 10 keer als een kikker. 🐸',
  'Strek je armen hoog als een boom en tel tot 5. 🌳',
  'Loop 5 stappen als een olifant en 5 als een muis. 🐘🐭',
  'Draai 3 rondjes en ga dan rustig zitten. 🌀',
  'Adem diep in en blaas langzaam uit, 3 keer. 🌬️',
  'Klap de tafel van 2: klap bij elk getal. 👏'
];
