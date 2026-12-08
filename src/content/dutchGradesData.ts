// Fase 8: handmatig samengestelde taaldata voor het 1ste, 4de, 5de en 6de leerjaar.
// Spelling volgens de officiële woordenlijst (Groene Boekje / woordenlijst.org) en
// de spellingregels van Team Taaladvies (vlaanderen.be/taaladvies). Teksten zijn
// zelf geschreven. Regels die te berekenen zijn (klanken, lettergrepen, 't kofschip)
// worden in content.test.ts nagerekend. Status: nog niet nagekeken door een leerkracht.
import type { ReadingText } from './dutchData';

// ---------- 1ste leerjaar ----------

/** Klankzuivere woorden: klanken aan elkaar geplakt geven het woord (getest). */
export const G1_WORDS: { word: string; emoji: string; sounds: string[] }[] = [
  { word: 'kip', emoji: '🐔', sounds: ['k', 'i', 'p'] },
  { word: 'vis', emoji: '🐟', sounds: ['v', 'i', 's'] },
  { word: 'maan', emoji: '🌙', sounds: ['m', 'aa', 'n'] },
  { word: 'boom', emoji: '🌳', sounds: ['b', 'oo', 'm'] },
  { word: 'zon', emoji: '☀️', sounds: ['z', 'o', 'n'] },
  { word: 'roos', emoji: '🌹', sounds: ['r', 'oo', 's'] },
  { word: 'bal', emoji: '⚽', sounds: ['b', 'a', 'l'] },
  { word: 'pen', emoji: '🖊️', sounds: ['p', 'e', 'n'] },
  { word: 'muis', emoji: '🐭', sounds: ['m', 'ui', 's'] },
  { word: 'huis', emoji: '🏠', sounds: ['h', 'ui', 's'] },
  { word: 'koe', emoji: '🐄', sounds: ['k', 'oe'] },
  { word: 'boek', emoji: '📕', sounds: ['b', 'oe', 'k'] },
  { word: 'neus', emoji: '👃', sounds: ['n', 'eu', 's'] },
  { word: 'ijs', emoji: '🍦', sounds: ['ij', 's'] },
  { word: 'vuur', emoji: '🔥', sounds: ['v', 'uu', 'r'] },
  { word: 'jas', emoji: '🧥', sounds: ['j', 'a', 's'] },
  { word: 'bus', emoji: '🚌', sounds: ['b', 'u', 's'] },
  { word: 'kaas', emoji: '🧀', sounds: ['k', 'aa', 's'] },
  { word: 'deur', emoji: '🚪', sounds: ['d', 'eu', 'r'] },
  { word: 'been', emoji: '🦵', sounds: ['b', 'ee', 'n'] },
  { word: 'vos', emoji: '🦊', sounds: ['v', 'o', 's'] },
  { word: 'wiel', emoji: '🛞', sounds: ['w', 'ie', 'l'] },
  { word: 'zeep', emoji: '🧼', sounds: ['z', 'ee', 'p'] },
  { word: 'kat', emoji: '🐱', sounds: ['k', 'a', 't'] },
  { word: 'duif', emoji: '🕊️', sounds: ['d', 'ui', 'f'] },
  { word: 'geit', emoji: '🐐', sounds: ['g', 'ei', 't'] },
  { word: 'mug', emoji: '🦟', sounds: ['m', 'u', 'g'] },
  { word: 'lamp', emoji: '💡', sounds: ['l', 'a', 'm', 'p'] },
  { word: 'vlag', emoji: '🚩', sounds: ['v', 'l', 'a', 'g'] },
  { word: 'slak', emoji: '🐌', sounds: ['s', 'l', 'a', 'k'] },
  { word: 'trein', emoji: '🚆', sounds: ['t', 'r', 'ei', 'n'] },
  { word: 'fiets', emoji: '🚲', sounds: ['f', 'ie', 't', 's'] },
  { word: 'bloem', emoji: '🌸', sounds: ['b', 'l', 'oe', 'm'] },
  { word: 'melk', emoji: '🥛', sounds: ['m', 'e', 'l', 'k'] },
  { word: 'ster', emoji: '⭐', sounds: ['s', 't', 'e', 'r'] }
];

/** Rijmgroepen: woorden binnen een groep rijmen, woorden uit verschillende groepen niet. */
export const G1_RHYMES: string[][] = [
  ['maan', 'baan', 'kraan', 'haan'],
  ['huis', 'muis', 'thuis', 'kruis'],
  ['beer', 'peer', 'keer', 'veer'],
  ['zon', 'ton', 'bon'],
  ['kip', 'schip', 'wip', 'lip'],
  ['bal', 'val', 'stal', 'wal'],
  ['boek', 'hoek', 'koek', 'doek'],
  ['bed', 'net', 'pet']
];

/** Spelling met plaatje: het foute woord is fout geschreven voor dit plaatje. */
export const G1_SPELLING: { word: string; wrong: string; rule: string; emoji: string }[] = [
  { word: 'vis', wrong: 'fis', rule: 'v vooraan', emoji: '🐟' },
  { word: 'zon', wrong: 'son', rule: 'z vooraan', emoji: '☀️' },
  { word: 'maan', wrong: 'man', rule: 'lange aa', emoji: '🌙' },
  { word: 'boom', wrong: 'bom', rule: 'lange oo', emoji: '🌳' },
  { word: 'kip', wrong: 'kiep', rule: 'korte i', emoji: '🐔' },
  { word: 'muis', wrong: 'mois', rule: 'ui', emoji: '🐭' },
  { word: 'vuur', wrong: 'vur', rule: 'lange uu', emoji: '🔥' },
  { word: 'boek', wrong: 'bouk', rule: 'oe', emoji: '📕' },
  { word: 'neus', wrong: 'nues', rule: 'eu', emoji: '👃' },
  { word: 'trein', wrong: 'trijn', rule: 'ei', emoji: '🚆' },
  { word: 'fiets', wrong: 'fits', rule: 'ie', emoji: '🚲' },
  { word: 'bus', wrong: 'buss', rule: 'één s achteraan', emoji: '🚌' },
  { word: 'lamp', wrong: 'lanp', rule: 'm voor de p', emoji: '💡' },
  { word: 'slak', wrong: 'slac', rule: 'k achteraan', emoji: '🐌' },
  { word: 'bloem', wrong: 'blom', rule: 'oe', emoji: '🌸' },
  { word: 'kaas', wrong: 'kas', rule: 'lange aa', emoji: '🧀' },
  { word: 'geit', wrong: 'gijt', rule: 'ei', emoji: '🐐' },
  { word: 'duif', wrong: 'dijf', rule: 'ui', emoji: '🕊️' }
];

export const G1_PLURALS: { one: string; many: string }[] = [
  { one: 'boek', many: 'boeken' }, { one: 'bal', many: 'ballen' }, { one: 'kip', many: 'kippen' }, { one: 'vis', many: 'vissen' },
  { one: 'pen', many: 'pennen' }, { one: 'deur', many: 'deuren' }, { one: 'fiets', many: 'fietsen' }, { one: 'bus', many: 'bussen' },
  { one: 'ster', many: 'sterren' }, { one: 'lamp', many: 'lampen' }, { one: 'vlag', many: 'vlaggen' }, { one: 'jas', many: 'jassen' }
];

/** Korte zinnen (3–5 woorden). Hoofdletter vooraan, punt achteraan. */
export const G1_SENTENCES: string[][] = [
  ['Ik', 'zie', 'de', 'zon.'],
  ['De', 'kat', 'is', 'zwart.'],
  ['Mama', 'leest', 'een', 'boek.'],
  ['Wij', 'gaan', 'naar', 'huis.'],
  ['De', 'vis', 'zwemt.'],
  ['Ik', 'eet', 'een', 'appel.'],
  ['Papa', 'fietst', 'snel.'],
  ['Het', 'is', 'koud.'],
  ['De', 'hond', 'rent', 'weg.'],
  ['Ik', 'heb', 'een', 'bal.'],
  ['Oma', 'bakt', 'een', 'taart.'],
  ['Kijk', 'naar', 'de', 'maan.']
];

export const G1_OPPOSITES: [string, string][] = [
  ['groot', 'klein'], ['warm', 'koud'], ['dag', 'nacht'], ['vol', 'leeg'], ['nat', 'droog'], ['open', 'dicht'], ['boven', 'onder'], ['lang', 'kort']
];

// ---------- 4de, 5de en 6de leerjaar ----------

/** Spelling: het foute woord is geen bestaand woord (of een duidelijk foute schrijfwijze). */
export const SPELLING_UPPER: { word: string; wrong: string; rule: string; grade: 4 | 5 | 6 }[] = [
  { word: 'lopen', wrong: 'loopen', rule: 'open lettergreep: één o', grade: 4 },
  { word: 'bomen', wrong: 'boomen', rule: 'open lettergreep: één o', grade: 4 },
  { word: 'zomer', wrong: 'zommer', rule: 'open lettergreep: zo-mer', grade: 4 },
  { word: 'bakker', wrong: 'baker', rule: 'gesloten lettergreep: bak-ker', grade: 4 },
  { word: 'vrolijk', wrong: 'vrolek', rule: '-lijk klinkt als "luk"', grade: 4 },
  { word: 'eindelijk', wrong: 'eindelek', rule: '-lijk klinkt als "luk"', grade: 4 },
  { word: 'gelukkig', wrong: 'gelukkich', rule: '-ig klinkt als "ug"', grade: 4 },
  { word: 'prachtig', wrong: 'prachtich', rule: '-ig klinkt als "ug"', grade: 4 },
  { word: 'reiger', wrong: 'rijger', rule: 'korte ei', grade: 4 },
  { word: 'flauw', wrong: 'flouw', rule: 'lange au', grade: 4 },
  { word: 'koud', wrong: 'kaud', rule: 'korte ou', grade: 4 },
  { word: 'hand', wrong: 'hant', rule: 'd achteraan (handen)', grade: 4 },
  { word: 'hoed', wrong: 'hoet', rule: 'd achteraan (hoeden)', grade: 4 },
  { word: 'wereld', wrong: 'werelt', rule: 'd achteraan (werelden)', grade: 4 },
  { word: 'chocolade', wrong: 'sjokolade', rule: 'ch klinkt als sj', grade: 4 },
  { word: 'politie', wrong: 'polietsie', rule: '-tie klinkt als "tsie"', grade: 5 },
  { word: 'vakantie', wrong: 'vakansie', rule: '-tie klinkt als "sie"', grade: 5 },
  { word: "auto's", wrong: 'autos', rule: "meervoud met 's na een lange klinker", grade: 5 },
  { word: "menu's", wrong: 'menus', rule: "meervoud met 's na een lange klinker", grade: 5 },
  { word: 'ruïne', wrong: 'ruine', rule: 'trema: ru-ï-ne', grade: 5 },
  { word: 'België', wrong: 'Belgie', rule: 'trema: Bel-gi-ë', grade: 5 },
  { word: 'koninkje', wrong: 'koningje', rule: 'verkleinwoord: ng wordt nk', grade: 5 },
  { word: 'pannenkoek', wrong: 'pannekoek', rule: 'tussen-n: meervoud pannen', grade: 5 },
  { word: 'boekenkast', wrong: 'boekekast', rule: 'tussen-n: meervoud boeken', grade: 5 },
  { word: 'logisch', wrong: 'logies', rule: '-isch klinkt als "ies"', grade: 5 },
  { word: 'fantastisch', wrong: 'fantasties', rule: '-isch klinkt als "ies"', grade: 5 },
  { word: 'cadeau', wrong: 'kado', rule: 'leenwoord uit het Frans', grade: 5 },
  { word: 'theater', wrong: 'teater', rule: 'th klinkt als t', grade: 5 },
  { word: 'ideeën', wrong: 'ideeen', rule: 'trema: i-dee-en', grade: 6 },
  { word: 'zeeën', wrong: 'zeeen', rule: 'trema: zee-en', grade: 6 },
  { word: 'beïnvloeden', wrong: 'beinvloeden', rule: 'trema: be-in-vloe-den', grade: 6 },
  { word: 'onmiddellijk', wrong: 'onmiddelijk', rule: 'middel + lijk: twee keer l', grade: 6 },
  { word: 'handdoek', wrong: 'handoek', rule: 'samenstelling: hand + doek', grade: 6 },
  { word: 'zakdoek', wrong: 'zagdoek', rule: 'samenstelling: zak + doek', grade: 6 },
  { word: 'aardrijkskunde', wrong: 'aardrijksskunde', rule: 'samenstelling: aardrijks + kunde', grade: 6 },
  { word: 'ingewikkeld', wrong: 'ingewikkelt', rule: "'t kofschip: wikkelen → -d", grade: 6 },
  { word: "hobby's", wrong: 'hobbies', rule: "meervoud op -y: 's", grade: 6 },
  { word: "baby's", wrong: 'babies', rule: "meervoud op -y: 's", grade: 6 },
  { word: 'enthousiast', wrong: 'entoesiast', rule: 'leenwoord: th en ou', grade: 6 },
  { word: 'bureau', wrong: 'buro', rule: 'leenwoord uit het Frans: eau', grade: 6 },
  { word: 'jaloers', wrong: 'jaloors', rule: 'oe', grade: 6 }
];

/** Lettergrepen (klankgroepen). Aan elkaar geplakt geven ze het woord (getest). */
export const SYLLABLES: { parts: string[]; grade: 4 | 5 | 6 }[] = [
  { parts: ['ka', 'ter'], grade: 4 },
  { parts: ['hon', 'ger'], grade: 4 },
  { parts: ['tij', 'ger'], grade: 4 },
  { parts: ['ap', 'pel'], grade: 4 },
  { parts: ['va', 'kan', 'tie'], grade: 4 },
  { parts: ['o', 'li', 'fant'], grade: 4 },
  { parts: ['ver', 'jaar', 'dag'], grade: 4 },
  { parts: ['boe', 'ken', 'kast'], grade: 4 },
  { parts: ['pa', 'ra', 'plu'], grade: 4 },
  { parts: ['te', 'le', 'foon'], grade: 4 },
  { parts: ['ka', 'bou', 'ter'], grade: 4 },
  { parts: ['te', 'ke', 'nen'], grade: 4 },
  { parts: ['cho', 'co', 'la', 'de'], grade: 4 },
  { parts: ['wis', 'kun', 'de'], grade: 5 },
  { parts: ['ge', 'schie', 'de', 'nis'], grade: 5 },
  { parts: ['ge', 'zond', 'heid'], grade: 5 },
  { parts: ['bi', 'bli', 'o', 'theek'], grade: 5 },
  { parts: ['zon', 'ne', 'bloem'], grade: 5 },
  { parts: ['aard', 'rijks', 'kun', 'de'], grade: 6 },
  { parts: ['mu', 'ziek', 'in', 'stru', 'ment'], grade: 6 },
  { parts: ['ver', 'ant', 'woor', 'de', 'lijk'], grade: 6 },
  { parts: ['in', 'ter', 'na', 'ti', 'o', 'naal'], grade: 6 }
];

/**
 * Werkwoorden. stem = ik-vorm. ovt = verleden tijd enkelvoud, vd = voltooid deelwoord.
 * Zwakke werkwoorden worden in content.test.ts nagerekend met 't kofschip.
 */
export interface UpperVerb { inf: string; stem: string; ovt: string; vd: string; strong?: boolean; aux?: 'heb' | 'ben'; ctx: string }
export const VERBS_UPPER: UpperVerb[] = [
  { inf: 'werken', stem: 'werk', ovt: 'werkte', vd: 'gewerkt', ctx: 'in de tuin' },
  { inf: 'fietsen', stem: 'fiets', ovt: 'fietste', vd: 'gefietst', ctx: 'naar school' },
  { inf: 'spelen', stem: 'speel', ovt: 'speelde', vd: 'gespeeld', ctx: 'met de bal' },
  { inf: 'wonen', stem: 'woon', ovt: 'woonde', vd: 'gewoond', ctx: 'in Gent' },
  { inf: 'antwoorden', stem: 'antwoord', ovt: 'antwoordde', vd: 'geantwoord', ctx: 'op de vraag' },
  { inf: 'praten', stem: 'praat', ovt: 'praatte', vd: 'gepraat', ctx: 'met de juf' },
  { inf: 'reizen', stem: 'reis', ovt: 'reisde', vd: 'gereisd', ctx: 'naar Spanje' },
  { inf: 'leven', stem: 'leef', ovt: 'leefde', vd: 'geleefd', ctx: 'gezond' },
  { inf: 'verhuizen', stem: 'verhuis', ovt: 'verhuisde', vd: 'verhuisd', aux: 'ben', ctx: 'naar een ander huis' },
  { inf: 'beloven', stem: 'beloof', ovt: 'beloofde', vd: 'beloofd', ctx: 'het aan mama' },
  { inf: 'maken', stem: 'maak', ovt: 'maakte', vd: 'gemaakt', ctx: 'een tekening' },
  { inf: 'hopen', stem: 'hoop', ovt: 'hoopte', vd: 'gehoopt', ctx: 'op mooi weer' },
  { inf: 'dansen', stem: 'dans', ovt: 'danste', vd: 'gedanst', ctx: 'op het feest' },
  { inf: 'kloppen', stem: 'klop', ovt: 'klopte', vd: 'geklopt', ctx: 'op de deur' },
  { inf: 'poetsen', stem: 'poets', ovt: 'poetste', vd: 'gepoetst', ctx: 'de tanden' },
  { inf: 'zetten', stem: 'zet', ovt: 'zette', vd: 'gezet', ctx: 'de beker op tafel' },
  { inf: 'wachten', stem: 'wacht', ovt: 'wachtte', vd: 'gewacht', ctx: 'op de bus' },
  { inf: 'wensen', stem: 'wens', ovt: 'wenste', vd: 'gewenst', ctx: 'iedereen een fijne dag' },
  { inf: 'bouwen', stem: 'bouw', ovt: 'bouwde', vd: 'gebouwd', ctx: 'een kamp' },
  { inf: 'schudden', stem: 'schud', ovt: 'schudde', vd: 'geschud', ctx: 'de fles' },
  { inf: 'tekenen', stem: 'teken', ovt: 'tekende', vd: 'getekend', ctx: 'een kasteel' },
  { inf: 'rennen', stem: 'ren', ovt: 'rende', vd: 'gerend', ctx: 'naar het park' },
  { inf: 'vinden', stem: 'vind', ovt: 'vond', vd: 'gevonden', strong: true, ctx: 'de sleutel' },
  { inf: 'lopen', stem: 'loop', ovt: 'liep', vd: 'gelopen', strong: true, ctx: 'naar de bakker' },
  { inf: 'worden', stem: 'word', ovt: 'werd', vd: 'geworden', strong: true, aux: 'ben', ctx: 'tien jaar' },
  { inf: 'rijden', stem: 'rijd', ovt: 'reed', vd: 'gereden', strong: true, ctx: 'met de auto' },
  { inf: 'schrijven', stem: 'schrijf', ovt: 'schreef', vd: 'geschreven', strong: true, ctx: 'een brief' },
  { inf: 'zwemmen', stem: 'zwem', ovt: 'zwom', vd: 'gezwommen', strong: true, ctx: 'in het zwembad' },
  { inf: 'lezen', stem: 'lees', ovt: 'las', vd: 'gelezen', strong: true, ctx: 'een strip' },
  { inf: 'zingen', stem: 'zing', ovt: 'zong', vd: 'gezongen', strong: true, ctx: 'een liedje' },
  { inf: 'vergeten', stem: 'vergeet', ovt: 'vergat', vd: 'vergeten', strong: true, ctx: 'de boekentas' },
  { inf: 'houden', stem: 'houd', ovt: 'hield', vd: 'gehouden', strong: true, ctx: 'van chocolade' }
];

export const SYNONYMS_UPPER: [string, string][] = [
  ['dapper', 'moedig'], ['eerlijk', 'oprecht'], ['nauwkeurig', 'precies'], ['kalm', 'rustig'], ['woedend', 'razend'],
  ['gigantisch', 'reusachtig'], ['vertrekken', 'weggaan'], ['beslissen', 'besluiten'], ['verdrietig', 'droevig'],
  ['vreemd', 'raar'], ['beroemd', 'bekend'], ['gevaarlijk', 'riskant'], ['plots', 'opeens'], ['ontdekken', 'vinden']
];
export const OPPOSITES_UPPER: [string, string][] = [
  ['optimistisch', 'pessimistisch'], ['verdedigen', 'aanvallen'], ['vertrekken', 'aankomen'], ['winnen', 'verliezen'],
  ['moedig', 'laf'], ['geduldig', 'ongeduldig'], ['verleden', 'toekomst'], ['minimum', 'maximum'], ['vergroten', 'verkleinen'],
  ['stijgen', 'dalen'], ['bevriezen', 'ontdooien'], ['invoer', 'uitvoer'], ['zuinig', 'verkwistend'], ['ondiep', 'diep']
];

/** Uitdrukkingen: de foute betekenissen zijn duidelijk fout (vaak de letterlijke lezing). */
export const EXPRESSIONS: { e: string; a: string; w: string[]; grade: 4 | 5 | 6 }[] = [
  { e: 'Iemand een hart onder de riem steken', a: 'iemand moed geven', w: ['iemand pijn doen', 'iemand een riem geven', 'iemand laten schrikken'], grade: 4 },
  { e: 'Met de deur in huis vallen', a: 'meteen zeggen waar het om gaat', w: ['struikelen bij het binnenkomen', 'een deur kapotmaken', 'te laat thuiskomen'], grade: 4 },
  { e: 'De kat uit de boom kijken', a: 'eerst afwachten wat er gebeurt', w: ['een kat redden', 'in een boom klimmen', 'naar dieren kijken'], grade: 4 },
  { e: 'Twee vliegen in één klap slaan', a: 'twee dingen tegelijk bereiken', w: ['vliegen vangen', 'hard op tafel slaan', 'twee keer proberen'], grade: 4 },
  { e: 'Het hoofd koel houden', a: 'rustig blijven', w: ['een muts dragen', 'een ijsje eten', 'je haar wassen'], grade: 4 },
  { e: 'Iets onder de knie hebben', a: 'iets goed kunnen', w: ['op je knieën zitten', 'pijn aan je knie hebben', 'iets verstoppen'], grade: 5 },
  { e: 'Een appeltje met iemand te schillen hebben', a: 'nog iets met iemand uit te praten hebben', w: ['samen fruit eten', 'iemand een appel geven', 'samen koken'], grade: 5 },
  { e: 'Iemand in de maling nemen', a: 'iemand voor de gek houden', w: ['iemand meenemen naar de molen', 'iemand helpen', 'iemand een cadeau geven'], grade: 5 },
  { e: 'Water bij de wijn doen', a: 'een beetje toegeven', w: ['drank verdunnen', 'de planten water geven', 'gaan zwemmen'], grade: 5 },
  { e: 'De koe bij de horens vatten', a: 'een moeilijke zaak meteen aanpakken', w: ['een koe melken', 'op een boerderij werken', 'een dier vangen'], grade: 6 },
  { e: 'Uit de lucht vallen', a: 'heel verrast zijn omdat je van niets wist', w: ['uit een vliegtuig springen', 'van een ladder vallen', 'ziek worden'], grade: 6 },
  { e: 'Zijn beste beentje voorzetten', a: 'heel erg zijn best doen', w: ['snel lopen', 'op één been staan', 'nieuwe schoenen kopen'], grade: 6 },
  { e: 'Een oogje in het zeil houden', a: 'goed opletten', w: ['gaan zeilen', 'één oog dichtdoen', 'een boot herstellen'], grade: 6 },
  { e: 'Door de mand vallen', a: 'betrapt worden', w: ['in een mand springen', 'een mand laten vallen', 'boodschappen doen'], grade: 6 }
];

/** Woordsoorten (losse woorden zonder dubbele betekenis). */
export const WORD_CLASSES: { w: string; c: 'zelfstandig naamwoord' | 'werkwoord' | 'bijvoeglijk naamwoord' | 'lidwoord' }[] = [
  { w: 'tafel', c: 'zelfstandig naamwoord' }, { w: 'olifant', c: 'zelfstandig naamwoord' }, { w: 'vriendschap', c: 'zelfstandig naamwoord' },
  { w: 'kasteel', c: 'zelfstandig naamwoord' }, { w: 'rivier', c: 'zelfstandig naamwoord' }, { w: 'schrijven', c: 'werkwoord' },
  { w: 'springen', c: 'werkwoord' }, { w: 'denken', c: 'werkwoord' }, { w: 'vertellen', c: 'werkwoord' }, { w: 'zwemmen', c: 'werkwoord' },
  { w: 'groen', c: 'bijvoeglijk naamwoord' }, { w: 'vrolijk', c: 'bijvoeglijk naamwoord' }, { w: 'zwaar', c: 'bijvoeglijk naamwoord' },
  { w: 'dapper', c: 'bijvoeglijk naamwoord' }, { w: 'slim', c: 'bijvoeglijk naamwoord' }, { w: 'het', c: 'lidwoord' }, { w: 'een', c: 'lidwoord' }
];

/** Zinnen met zinsdelen voor grammatica en zinsbouw. pv = persoonsvorm, ow = onderwerp. */
export const TAGGED: { s: string; pv: string; ow: string; delen: string[]; bn?: string; zn?: string }[] = [
  { s: 'De kleine hond blaft naar de postbode.', pv: 'blaft', ow: 'De kleine hond', delen: ['naar de postbode', 'de postbode'], bn: 'kleine', zn: 'hond' },
  { s: 'Gisteren kocht mama een nieuwe fiets.', pv: 'kocht', ow: 'mama', delen: ['Gisteren', 'een nieuwe fiets'], bn: 'nieuwe', zn: 'fiets' },
  { s: 'Mijn broer speelt elke zaterdag voetbal.', pv: 'speelt', ow: 'Mijn broer', delen: ['elke zaterdag', 'voetbal'], zn: 'broer' },
  { s: 'In de zomer zwemmen wij in de zee.', pv: 'zwemmen', ow: 'wij', delen: ['In de zomer', 'in de zee'], zn: 'zee' },
  { s: 'De juf leest een spannend boek voor.', pv: 'leest', ow: 'De juf', delen: ['een spannend boek', 'voor'], bn: 'spannend', zn: 'boek' },
  { s: 'Morgen gaan de leerlingen naar het museum.', pv: 'gaan', ow: 'de leerlingen', delen: ['Morgen', 'naar het museum'], zn: 'museum' },
  { s: 'Opa heeft een mooie tekening gemaakt.', pv: 'heeft', ow: 'Opa', delen: ['een mooie tekening', 'gemaakt'], bn: 'mooie', zn: 'tekening' },
  { s: 'Na de les fietsen de kinderen naar huis.', pv: 'fietsen', ow: 'de kinderen', delen: ['Na de les', 'naar huis'], zn: 'kinderen' },
  { s: 'Waarom huilt die baby zo hard?', pv: 'huilt', ow: 'die baby', delen: ['Waarom', 'zo hard'], zn: 'baby' },
  { s: 'De bakker bakt elke ochtend vers brood.', pv: 'bakt', ow: 'De bakker', delen: ['elke ochtend', 'vers brood'], bn: 'vers', zn: 'brood' },
  { s: 'Onze kat ligt graag in de zon.', pv: 'ligt', ow: 'Onze kat', delen: ['graag', 'in de zon'], zn: 'kat' },
  { s: 'Volgende week bezoeken wij onze tante in Brugge.', pv: 'bezoeken', ow: 'wij', delen: ['Volgende week', 'onze tante', 'in Brugge'], zn: 'tante' },
  { s: 'Het oude kasteel staat op een heuvel.', pv: 'staat', ow: 'Het oude kasteel', delen: ['op een heuvel', 'een heuvel'], bn: 'oude', zn: 'kasteel' },
  { s: 'Kunnen jullie morgen helpen?', pv: 'Kunnen', ow: 'jullie', delen: ['morgen', 'helpen'] }
];

/** Verbindingswoorden: enkel het juiste woord past (grammaticaal en qua betekenis). */
export const CONNECTORS: { s: string; a: string; w: string[] }[] = [
  { s: 'Ik neem een paraplu mee, … het regent.', a: 'want', w: ['maar', 'of', 'dus'] },
  { s: 'Ik ben moe, … ik ga toch mee naar het feest.', a: 'maar', w: ['want', 'omdat', 'dus'] },
  { s: 'Het regent hard, … blijven we binnen.', a: 'dus', w: ['want', 'omdat', 'maar'] },
  { s: 'Wil je thee … wil je limonade?', a: 'of', w: ['want', 'dus', 'omdat'] },
  { s: 'Ik blijf thuis … ik ziek ben.', a: 'omdat', w: ['maar', 'dus', 'of'] },
  { s: 'Eerst eet ik mijn boterham, … ga ik spelen.', a: 'daarna', w: ['omdat', 'of', 'want'] },
  { s: '… het donker wordt, gaan de lampen aan.', a: 'Als', w: ['Maar', 'Of', 'Want'] }
];

// ---------- leesteksten ----------

export const READING_TEXTS_GRADES: ReadingText[] = [
  // 1ste leerjaar: zeer korte zinnen, klankzuivere woorden waar mogelijk
  {
    id: 'r1-01', grade: 1, title: 'Kip en vis', emoji: '🐔',
    text: 'Dit is kip. Kip is wit. Kip ziet een vis. De vis is in de sloot.',
    questions: [
      { q: 'Welke kleur heeft kip?', a: 'wit', wrong: ['rood', 'zwart'] },
      { q: 'Wat ziet kip?', a: 'een vis', wrong: ['een koe', 'een bal'] },
      { q: 'Waar is de vis?', a: 'in de sloot', wrong: ['in de boom', 'in het huis'] }
    ]
  },
  {
    id: 'r1-02', grade: 1, title: 'De maan', emoji: '🌙',
    text: 'Het is nacht. Sam kijkt naar de maan. De maan is rond en geel. Sam gaat naar bed.',
    questions: [
      { q: 'Wanneer is het?', a: 'nacht', wrong: ['middag', 'ochtend'] },
      { q: 'Hoe is de maan?', a: 'rond en geel', wrong: ['vierkant en blauw', 'klein en groen'] },
      { q: 'Waar gaat Sam naartoe?', a: 'naar bed', wrong: ['naar school', 'naar de zee'] }
    ]
  },
  {
    id: 'r1-03', grade: 1, title: 'Mijn bal', emoji: '⚽',
    text: 'Ik heb een bal. De bal is rood. Ik schop de bal. De bal rolt in de tuin.',
    questions: [
      { q: 'Welke kleur heeft de bal?', a: 'rood', wrong: ['geel', 'blauw'] },
      { q: 'Wat doe ik met de bal?', a: 'schoppen', wrong: ['eten', 'wassen'] },
      { q: 'Waar rolt de bal?', a: 'in de tuin', wrong: ['in de klas', 'in de auto'] }
    ]
  },
  {
    id: 'r1-04', grade: 1, title: 'Een muis in huis', emoji: '🐭',
    text: 'Er is een muis in huis. De muis is klein en grijs. Ze eet kaas. Poes ziet de muis niet.',
    questions: [
      { q: 'Wat eet de muis?', a: 'kaas', wrong: ['vis', 'soep'] },
      { q: 'Hoe is de muis?', a: 'klein en grijs', wrong: ['groot en wit', 'dik en bruin'] },
      { q: 'Ziet poes de muis?', a: 'nee', wrong: ['ja'] }
    ]
  },
  {
    id: 'r1-05', grade: 1, title: 'Naar zee', emoji: '🏖️',
    text: 'Wij gaan naar zee. Ik neem mijn emmer mee. Ik maak een kasteel van zand. Papa zwemt in de zee.',
    questions: [
      { q: 'Waar gaan wij naartoe?', a: 'naar zee', wrong: ['naar het bos', 'naar de winkel'] },
      { q: 'Wat maak ik?', a: 'een kasteel van zand', wrong: ['een taart', 'een tekening'] },
      { q: 'Wat doet papa?', a: 'zwemmen', wrong: ['slapen', 'koken'] }
    ]
  },
  {
    id: 'r1-06', grade: 1, title: 'Het ijsje', emoji: '🍦',
    text: 'Het is warm. Mia koopt een ijsje. Het ijsje smelt. Mia eet het snel op.',
    questions: [
      { q: 'Hoe is het weer?', a: 'warm', wrong: ['koud', 'het sneeuwt'] },
      { q: 'Wat koopt Mia?', a: 'een ijsje', wrong: ['een boek', 'een bal'] },
      { q: 'Wat doet het ijsje?', a: 'het smelt', wrong: ['het vliegt weg', 'het groeit'] }
    ]
  },
  // 4de leerjaar
  {
    id: 'r4-01', grade: 4, title: 'Het geheime kamp', emoji: '🏕️',
    text: 'Achter de school ligt een klein bos. Daar bouwden Jonas en Elif in de herfst een kamp van takken en bladeren. Ze spraken af dat niemand het mocht weten. Maar toen het hard begon te waaien, viel het dak naar beneden. De volgende dag vroegen ze hun klasgenoten om te helpen. Samen bouwden ze een kamp dat veel steviger was.',
    questions: [
      { q: 'Waarmee bouwden Jonas en Elif hun kamp?', a: 'met takken en bladeren', wrong: ['met stenen', 'met karton en plakband'] },
      { q: 'Waarom viel het dak naar beneden?', a: 'het begon hard te waaien', wrong: ['een hond sprong erop', 'het regende de hele week'] },
      { q: 'Wat leren we uit het einde van het verhaal?', a: 'samen bouw je iets sterkers', wrong: ['geheimen moet je altijd bewaren', 'in de herfst kun je niet bouwen'] }
    ]
  },
  {
    id: 'r4-02', grade: 4, title: 'Hoe slapen dolfijnen?', emoji: '🐬',
    text: 'Dolfijnen zijn zoogdieren. Ze ademen met longen en moeten dus naar de oppervlakte om lucht te halen. Daarom slapen ze nooit helemaal. Eén helft van hun hersenen rust, terwijl de andere helft wakker blijft. Zo kunnen ze toch blijven zwemmen en ademen.',
    questions: [
      { q: 'Waarmee ademen dolfijnen?', a: 'met longen', wrong: ['met kieuwen', 'met hun vinnen'] },
      { q: 'Waarom slapen dolfijnen nooit helemaal?', a: 'ze moeten naar boven om te ademen', wrong: ['ze zijn bang van haaien', 'ze hebben geen tijd'] },
      { q: 'Wat voor tekst is dit?', a: 'een informatieve tekst', wrong: ['een gedicht', 'een uitnodiging'] }
    ]
  },
  {
    id: 'r4-03', grade: 4, title: 'Uitnodiging', emoji: '💌',
    text: 'Beste ouders, op vrijdag 14 maart om 14 uur houden we een tentoonstelling in de turnzaal. De leerlingen van het vierde leerjaar tonen hun knutselwerken over de ruimte. Na de tentoonstelling is er een drankje. Laat vóór maandag weten of u komt. Vriendelijke groeten, juf Lien.',
    questions: [
      { q: 'Waar is de tentoonstelling?', a: 'in de turnzaal', wrong: ['in de klas', 'in het museum'] },
      { q: 'Waarover gaan de knutselwerken?', a: 'over de ruimte', wrong: ['over dieren', 'over de zee'] },
      { q: 'Wat moeten de ouders vóór maandag doen?', a: 'laten weten of ze komen', wrong: ['een drankje meebrengen', 'een knutselwerk maken'] }
    ]
  },
  {
    id: 'r4-04', grade: 4, title: 'De verdwenen fiets', emoji: '🚲',
    text: 'Toen Mats uit de bibliotheek kwam, stond zijn fiets niet meer aan het rek. Hij schrok. Had iemand hem gestolen? Toen zag hij zijn zus aan de overkant. Zij had de fiets verzet, omdat er werken aan het rek begonnen. Mats lachte opgelucht.',
    questions: [
      { q: 'Waar was Mats geweest?', a: 'in de bibliotheek', wrong: ['in het zwembad', 'bij de bakker'] },
      { q: 'Wie had de fiets verzet?', a: 'zijn zus', wrong: ['een dief', 'de agent'] },
      { q: 'Wat betekent "opgelucht"?', a: 'blij omdat de zorg weg is', wrong: ['heel boos', 'erg moe'] }
    ]
  },
  {
    id: 'r4-05', grade: 4, title: 'Een kompas maken', emoji: '🧭',
    text: 'Wat heb je nodig? Een naald, een magneet, een stukje kurk en een schaal water. Wrijf twintig keer met de magneet over de naald, altijd in dezelfde richting. Leg de naald op de kurk en laat de kurk drijven. De naald draait langzaam tot ze naar het noorden en het zuiden wijst.',
    questions: [
      { q: 'Wat doe je met de magneet?', a: 'twintig keer over de naald wrijven', wrong: ['in het water leggen', 'op de kurk plakken'] },
      { q: 'Waarop leg je de naald?', a: 'op de kurk', wrong: ['op de magneet', 'op de tafel'] },
      { q: 'Wat voor tekst is dit?', a: 'een handleiding', wrong: ['een sprookje', 'een brief'] }
    ]
  },
  {
    id: 'r4-06', grade: 4, title: 'De nieuwe leerling', emoji: '🎒',
    text: 'Op maandag kwam er een nieuwe leerling in de klas. Ze heette Amal en ze kwam uit een andere stad. Ze zei weinig en keek naar de grond. Tijdens de speeltijd vroeg Noor of Amal mee wilde touwtjespringen. Amal knikte en lachte voor het eerst. Na een week waren ze goede vriendinnen.',
    questions: [
      { q: 'Hoe voelde Amal zich waarschijnlijk op de eerste dag?', a: 'verlegen', wrong: ['heel blij', 'boos'] },
      { q: 'Wat vroeg Noor?', a: 'of Amal mee wilde touwtjespringen', wrong: ['waar Amal woonde', 'of Amal haar boterham wilde'] },
      { q: 'Hoe eindigt het verhaal?', a: 'ze worden vriendinnen', wrong: ['Amal verhuist weer', 'ze krijgen ruzie'] }
    ]
  },
  // 5de leerjaar
  {
    id: 'r5-01', grade: 5, title: 'Plastic in zee', emoji: '🌊',
    text: 'Elk jaar belandt er heel veel plastic in de zee. Een deel komt van schepen, maar het meeste komt van het land, bijvoorbeeld via rivieren. Zeedieren denken soms dat plastic voedsel is. Schildpadden eten plastic zakken omdat die op kwallen lijken. Je kunt helpen door minder wegwerpplastic te gebruiken en afval te sorteren.',
    questions: [
      { q: 'Waar komt het meeste plastic in zee vandaan?', a: 'van het land', wrong: ['van schepen', 'van vissen'] },
      { q: 'Waarom eten schildpadden plastic zakken?', a: 'ze lijken op kwallen', wrong: ['ze zijn lekker', 'ze hebben honger naar plastic'] },
      { q: 'Wat is de hoofdgedachte van de tekst?', a: 'plastic in zee is een probleem waar we iets aan kunnen doen', wrong: ['schildpadden zijn de grootste zeedieren', 'rivieren zijn gevaarlijk om in te zwemmen'] }
    ]
  },
  {
    id: 'r5-02', grade: 5, title: 'Het dagboek van Ruben', emoji: '📔',
    text: 'Woensdag. Vandaag had ik mijn eerste toneelrepetitie. Ik moest drie zinnen zeggen, maar mijn stem trilde zo hard dat niemand me hoorde. De regisseur zei dat iedereen in het begin zenuwachtig is. Thuis heb ik mijn zinnen tien keer geoefend voor de spiegel. Volgende week probeer ik het opnieuw.',
    questions: [
      { q: 'Wat voor tekst is dit?', a: 'een dagboektekst', wrong: ['een recept', 'een krantenartikel'] },
      { q: 'Waarom hoorde niemand Ruben?', a: 'zijn stem trilde', wrong: ['hij was er niet', 'de zaal was te groot'] },
      { q: 'Wat deed Ruben thuis?', a: 'zijn zinnen oefenen voor de spiegel', wrong: ['een ander toneel kiezen', 'televisie kijken'] }
    ]
  },
  {
    id: 'r5-03', grade: 5, title: 'Het Atomium', emoji: '⚛️',
    text: 'Het Atomium in Brussel werd gebouwd voor de wereldtentoonstelling van 1958. Het stelt een ijzerkristal voor dat 165 miljard keer vergroot is. Het bestaat uit negen grote bollen die met buizen verbonden zijn. In sommige bollen kun je tentoonstellingen bezoeken, en vanuit de hoogste bol heb je een prachtig uitzicht.',
    questions: [
      { q: 'Waarvoor werd het Atomium gebouwd?', a: 'voor de wereldtentoonstelling van 1958', wrong: ['als woonblok', 'als kerktoren'] },
      { q: 'Uit hoeveel bollen bestaat het Atomium?', a: 'negen', wrong: ['vijf', 'twaalf'] },
      { q: 'Wat stelt het Atomium voor?', a: 'een vergroot ijzerkristal', wrong: ['een planeet', 'een molen'] }
    ]
  },
  {
    id: 'r5-04', grade: 5, title: 'Wie stal de taart?', emoji: '🍰',
    text: 'Op het verjaardagsfeest van oma verdween plots de chocoladetaart van de tafel. Iedereen keek naar Kobe, want hij houdt zo van chocolade. Maar Kobe had witte vingers van de bloem: hij had de hele middag pannenkoeken gebakken. Toen hoorde Lise gesmak onder de tafel. Daar zat Bobby, de hond, met een snoet vol chocolade.',
    questions: [
      { q: 'Waarom dacht iedereen eerst aan Kobe?', a: 'hij houdt van chocolade', wrong: ['hij zat onder de tafel', 'hij had chocolade op zijn handen'] },
      { q: 'Hoe wist je dat Kobe het niet gedaan had?', a: 'hij had pannenkoeken gebakken', wrong: ['hij was niet op het feest', 'hij had een alibi van oma'] },
      { q: 'Wie had de taart gestolen?', a: 'Bobby de hond', wrong: ['Lise', 'oma'] }
    ]
  },
  {
    id: 'r5-05', grade: 5, title: 'Hoe werkt een regenboog?', emoji: '🌈',
    text: 'Zonlicht lijkt wit, maar het bestaat uit veel kleuren. Als de zon schijnt terwijl het regent, valt het licht in de waterdruppels. De druppels breken het licht in kleuren: rood, oranje, geel, groen, blauw, indigo en violet. Je ziet een regenboog alleen als de zon achter je staat.',
    questions: [
      { q: 'Waaruit bestaat wit zonlicht?', a: 'uit veel kleuren', wrong: ['uit regen', 'uit één kleur'] },
      { q: 'Wat breekt het licht in kleuren?', a: 'de waterdruppels', wrong: ['de wolken', 'de wind'] },
      { q: 'Waar moet de zon staan om een regenboog te zien?', a: 'achter je', wrong: ['recht voor je', 'onder de grond'] }
    ]
  },
  {
    id: 'r5-06', grade: 5, title: 'Een moeilijke keuze', emoji: '🤔',
    text: 'Lotte mocht kiezen: op zaterdag naar het voetbaltoernooi of naar het feest van haar nicht. Ze had haar ploeg beloofd te spelen, maar ze had haar nicht al een jaar niet gezien. Ze maakte een lijstje met voor- en nadelen. Uiteindelijk belde ze haar trainer. Ze speelde de ochtendwedstrijden en ging daarna nog naar het feest.',
    questions: [
      { q: 'Waarom was de keuze moeilijk?', a: 'ze wilde haar ploeg en haar nicht niet teleurstellen', wrong: ['ze speelt niet graag voetbal', 'ze had geen tijd op zondag'] },
      { q: 'Wat deed Lotte om te kiezen?', a: 'een lijstje met voor- en nadelen maken', wrong: ['een munt opgooien', 'niets'] },
      { q: 'Hoe loste Lotte het op?', a: 'ze deed allebei een deel', wrong: ['ze bleef thuis', 'ze ging alleen naar het feest'] }
    ]
  },
  // 6de leerjaar
  {
    id: 'r6-01', grade: 6, title: 'Bijen in de stad', emoji: '🐝',
    text: 'Steeds meer steden plaatsen bijenkasten op daken van scholen en kantoren. Dat lijkt vreemd, maar in de stad staan vaak veel verschillende bloemen in parken en tuinen. Op het platteland zijn er soms grote velden met maar één soort gewas, en dan vinden bijen een groot deel van het jaar weinig voedsel. Wel moeten er genoeg bloemen zijn voor alle bijen, ook voor de wilde bijen die al in de stad leven.',
    questions: [
      { q: 'Waarom kunnen bijen het goed hebben in de stad?', a: 'er staan veel verschillende bloemen', wrong: ['het is er stiller', 'er zijn geen andere dieren'] },
      { q: 'Wat is soms een probleem op het platteland volgens de tekst?', a: 'grote velden met maar één soort gewas', wrong: ['er is te veel regen', 'er zijn te veel bloemen'] },
      { q: 'Waarvoor waarschuwt de laatste zin?', a: 'er moet genoeg voedsel zijn voor alle bijen', wrong: ['wilde bijen zijn gevaarlijk', 'bijenkasten mogen niet op daken'] }
    ]
  },
  {
    id: 'r6-02', grade: 6, title: 'Krantenbericht: brug weer open', emoji: '📰',
    text: 'Na acht maanden werken is de fietsbrug over het kanaal sinds gisteren weer open. De oude brug was te smal en te steil voor fietsers. De nieuwe brug is vier meter breed en heeft een zachte helling. Volgens de schepen van mobiliteit fietsen er elke dag ongeveer 3 000 mensen over. Sommige buurtbewoners vinden de nieuwe verlichting wel te fel.',
    questions: [
      { q: 'Hoelang duurden de werken?', a: 'acht maanden', wrong: ['vier maanden', 'drie jaar'] },
      { q: 'Wat was het probleem met de oude brug?', a: 'te smal en te steil', wrong: ['te duur', 'te lang'] },
      { q: 'Welke kritiek staat in de tekst?', a: 'de verlichting is te fel', wrong: ['de brug is te smal', 'er rijden te veel auto’s over'] }
    ]
  },
  {
    id: 'r6-03', grade: 6, title: 'De uitvinding van Lieke', emoji: '💡',
    text: 'Lieke ergerde zich al maanden aan de natte jassen in de gang van de school. Voor de wetenschapsweek bedacht ze een kapstok met een kleine ventilator die enkel aanslaat als het vochtig is. Haar eerste ontwerp werkte niet: de ventilator draaide de hele dag. Ze ontdekte dat de sensor te dicht bij de radiator hing. Na drie aanpassingen werkte haar uitvinding perfect.',
    questions: [
      { q: 'Welk probleem wilde Lieke oplossen?', a: 'natte jassen in de gang', wrong: ['een koude klas', 'een kapotte radiator'] },
      { q: 'Waarom werkte het eerste ontwerp niet?', a: 'de sensor hing te dicht bij de radiator', wrong: ['de ventilator was kapot', 'er was geen stroom'] },
      { q: 'Wat toont dit verhaal over uitvinden?', a: 'je moet vaak proberen en verbeteren', wrong: ['een uitvinding werkt altijd meteen', 'je kunt beter niets veranderen'] }
    ]
  },
  {
    id: 'r6-04', grade: 6, title: 'Pro en contra: een gsm op school', emoji: '📱',
    text: 'Sommige leerlingen vinden dat ze hun gsm op school mogen gebruiken. Ze zeggen dat ze er snel iets mee kunnen opzoeken en dat ouders hen kunnen bereiken. Andere leerlingen en leerkrachten zijn tegen. Zij vinden dat kinderen er te veel door afgeleid worden en minder samen spelen op de speelplaats. Veel scholen kiezen voor een tussenweg: de gsm blijft in de boekentas, tenzij de leerkracht hem nodig heeft in de les.',
    questions: [
      { q: 'Welk argument is vóór een gsm op school?', a: 'je kunt snel iets opzoeken', wrong: ['je wordt afgeleid', 'je speelt minder samen'] },
      { q: 'Welk argument is tegen?', a: 'kinderen worden afgeleid', wrong: ['ouders kunnen je bereiken', 'je kunt iets opzoeken'] },
      { q: 'Wat is de tussenweg?', a: 'de gsm blijft in de boekentas tenzij de leerkracht hem nodig heeft', wrong: ['elke leerling mag altijd bellen', 'gsm’s zijn helemaal verboden in de gemeente'] }
    ]
  },
  {
    id: 'r6-05', grade: 6, title: 'De reis van een chocoladereep', emoji: '🍫',
    text: 'Cacaobonen groeien aan cacaobomen in warme landen rond de evenaar, zoals Ivoorkust en Ghana. De boeren laten de bonen gisten en drogen in de zon. Daarna worden ze per schip naar Europa gebracht, bijvoorbeeld naar de haven van Antwerpen. In een fabriek worden de bonen geroosterd en gemalen. Met suiker en melk wordt er uiteindelijk chocolade van gemaakt.',
    questions: [
      { q: 'Waar groeien cacaobomen?', a: 'in warme landen rond de evenaar', wrong: ['in Vlaanderen', 'aan de Noordpool'] },
      { q: 'Wat gebeurt er eerst met de bonen?', a: 'ze worden gegist en gedroogd', wrong: ['ze worden geroosterd', 'ze worden gesmolten met melk'] },
      { q: 'Hoe komen de bonen naar Europa?', a: 'per schip', wrong: ['per trein', 'per fiets'] }
    ]
  },
  {
    id: 'r6-06', grade: 6, title: 'Het besluit van de klasraad', emoji: '🗳️',
    text: 'In de klasraad stelde Ilyas voor om op vrijdag een spelletjesnamiddag te houden. Hanne vond dat een goed idee, maar wilde eerst weten of er dan nog genoeg tijd was voor het project. Na een stemming waren achttien leerlingen voor en vier tegen. De juf zei dat het mocht op voorwaarde dat het project op donderdag klaar was. Iedereen werkte die week extra hard.',
    questions: [
      { q: 'Wat stelde Ilyas voor?', a: 'een spelletjesnamiddag op vrijdag', wrong: ['een uitstap naar zee', 'een extra project'] },
      { q: 'Hoeveel leerlingen stemden voor?', a: 'achttien', wrong: ['vier', 'tweeëntwintig'] },
      { q: 'Wat was de voorwaarde van de juf?', a: 'het project moest donderdag klaar zijn', wrong: ['iedereen moest een spel meebrengen', 'de stemming moest unaniem zijn'] }
    ]
  }
];
