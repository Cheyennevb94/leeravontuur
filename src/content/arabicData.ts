// Arabisch: leesopbouw volgens de principes van de Baghdadi-methode
// (letters → klinkertekens → sukun → shadda → tanwin → lange klinkers →
// verbonden letters → woorden → zinnen). ALLE Arabische inhoud is gemarkeerd
// met needsReview tot een bevoegde Arabisch- of Koranleerkracht ze nakijkt.
// Er staat bewust GEEN Koranttekst in deze app (zie CURRICULUM.md).

export interface ArabicLetter {
  ch: string;
  name: string; // Nederlandse schrijfwijze van de letternaam
  sound: string; // vereenvoudigde klank voor kinderen
  connectsLeft: boolean; // verbindt met de volgende letter
}

export const LETTERS: ArabicLetter[] = [
  { ch: 'ا', name: 'alif', sound: 'a', connectsLeft: false },
  { ch: 'ب', name: 'baa', sound: 'b', connectsLeft: true },
  { ch: 'ت', name: 'taa', sound: 't', connectsLeft: true },
  { ch: 'ث', name: 'thaa', sound: 'th', connectsLeft: true },
  { ch: 'ج', name: 'djiem', sound: 'dj', connectsLeft: true },
  { ch: 'ح', name: 'Haa', sound: 'H', connectsLeft: true },
  { ch: 'خ', name: 'khaa', sound: 'kh', connectsLeft: true },
  { ch: 'د', name: 'daal', sound: 'd', connectsLeft: false },
  { ch: 'ذ', name: 'dhaal', sound: 'dh', connectsLeft: false },
  { ch: 'ر', name: 'raa', sound: 'r', connectsLeft: false },
  { ch: 'ز', name: 'zaay', sound: 'z', connectsLeft: false },
  { ch: 'س', name: 'sien', sound: 's', connectsLeft: true },
  { ch: 'ش', name: 'shien', sound: 'sh', connectsLeft: true },
  { ch: 'ص', name: 'Saad', sound: 'S', connectsLeft: true },
  { ch: 'ض', name: 'Daad', sound: 'D', connectsLeft: true },
  { ch: 'ط', name: 'Taa', sound: 'T', connectsLeft: true },
  { ch: 'ظ', name: 'Dhaa', sound: 'DH', connectsLeft: true },
  { ch: 'ع', name: 'ayn', sound: "'", connectsLeft: true },
  { ch: 'غ', name: 'ghayn', sound: 'gh', connectsLeft: true },
  { ch: 'ف', name: 'faa', sound: 'f', connectsLeft: true },
  { ch: 'ق', name: 'qaaf', sound: 'q', connectsLeft: true },
  { ch: 'ك', name: 'kaaf', sound: 'k', connectsLeft: true },
  { ch: 'ل', name: 'laam', sound: 'l', connectsLeft: true },
  { ch: 'م', name: 'miem', sound: 'm', connectsLeft: true },
  { ch: 'ن', name: 'noen', sound: 'n', connectsLeft: true },
  { ch: 'ه', name: 'haa', sound: 'h', connectsLeft: true },
  { ch: 'و', name: 'waaw', sound: 'w', connectsLeft: false },
  { ch: 'ي', name: 'yaa', sound: 'y', connectsLeft: true }
];

export const FATHA = 'َ';
export const KASRA = 'ِ';
export const DAMMA = 'ُ';
export const SUKUN = 'ْ';
export const SHADDA = 'ّ';
export const TANWIN_FATH = 'ً';
export const TANWIN_KASR = 'ٍ';
export const TANWIN_DAMM = 'ٌ';

export const HARAKAT = [
  { mark: FATHA, name: 'fatha', vowel: 'a', where: 'een streepje boven de letter' },
  { mark: KASRA, name: 'kasra', vowel: 'i', where: 'een streepje onder de letter' },
  { mark: DAMMA, name: 'damma', vowel: 'oe', where: 'een kleine waw boven de letter' }
];

export const TANWIN = [
  { mark: TANWIN_FATH, name: 'tanwin fatha', vowel: 'an' },
  { mark: TANWIN_KASR, name: 'tanwin kasra', vowel: 'in' },
  { mark: TANWIN_DAMM, name: 'tanwin damma', vowel: 'oen' }
];

/** Eenvoudige woordenschat met volledige klinkertekens. */
export const WORDS: { ar: string; nl: string; tr: string; emoji: string }[] = [
  { ar: 'بَاب', nl: 'deur', tr: 'baab', emoji: '🚪' },
  { ar: 'قَلَم', nl: 'pen', tr: 'qalam', emoji: '🖊️' },
  { ar: 'بَيْت', nl: 'huis', tr: 'bayt', emoji: '🏠' },
  { ar: 'شَمْس', nl: 'zon', tr: 'shams', emoji: '☀️' },
  { ar: 'قَمَر', nl: 'maan', tr: 'qamar', emoji: '🌙' },
  { ar: 'مَاء', nl: 'water', tr: "maa'", emoji: '💧' },
  { ar: 'كِتَاب', nl: 'boek', tr: 'kitaab', emoji: '📕' },
  { ar: 'وَلَد', nl: 'jongen', tr: 'walad', emoji: '👦' },
  { ar: 'بِنْت', nl: 'meisje', tr: 'bint', emoji: '👧' },
  { ar: 'سَمَك', nl: 'vis', tr: 'samak', emoji: '🐟' },
  { ar: 'قِطّ', nl: 'kat', tr: 'qiTT', emoji: '🐈' },
  { ar: 'يَد', nl: 'hand', tr: 'yad', emoji: '✋' },
  { ar: 'عَيْن', nl: 'oog', tr: "'ayn", emoji: '👁️' },
  { ar: 'نُور', nl: 'licht', tr: 'noer', emoji: '💡' },
  { ar: 'أُمّ', nl: 'moeder', tr: 'oemm', emoji: '👩' },
  { ar: 'أَب', nl: 'vader', tr: 'ab', emoji: '👨' },
  { ar: 'وَرْدَة', nl: 'roos', tr: 'warda', emoji: '🌹' },
  { ar: 'شَجَرَة', nl: 'boom', tr: 'shadjara', emoji: '🌳' }
];

/** Korte zinnen (niet-religieus) voor leesoefening. */
export const SENTENCES: { ar: string; nl: string }[] = [
  { ar: 'هٰذَا بَاب', nl: 'Dit is een deur.' },
  { ar: 'هٰذَا قَلَم', nl: 'Dit is een pen.' },
  { ar: 'هٰذِهِ شَجَرَة', nl: 'Dit is een boom.' },
  { ar: 'الْقَمَرُ جَمِيل', nl: 'De maan is mooi.' }
];

/**
 * Korte soera's: ENKEL metadata (naam, nummer, aantal verzen). De tekst en
 * recitatie moeten uit een gecontroleerde bron komen (bv. Tanzil-tekst met
 * bronvermelding, of materiaal van de eigen moskee/leerkracht) en worden
 * pas getoond nadat een bevoegde leerkracht ze heeft goedgekeurd.
 */
export const SURAHS: { nr: number; name: string; nl: string; verses: number }[] = [
  { nr: 1, name: 'Al-Fatiha', nl: 'De Opening', verses: 7 },
  { nr: 103, name: 'Al-Asr', nl: 'De Tijd', verses: 3 },
  { nr: 105, name: 'Al-Fil', nl: 'De Olifant', verses: 5 },
  { nr: 106, name: 'Quraysh', nl: 'De stam Quraysh', verses: 4 },
  { nr: 107, name: "Al-Ma'un", nl: 'De Kleine Vriendelijkheden', verses: 7 },
  { nr: 108, name: 'Al-Kawthar', nl: 'De Overvloed', verses: 3 },
  { nr: 109, name: 'Al-Kafirun', nl: 'De Ongelovigen', verses: 6 },
  { nr: 110, name: 'An-Nasr', nl: 'De Hulp', verses: 3 },
  { nr: 111, name: 'Al-Masad', nl: 'De Palmvezel', verses: 5 },
  { nr: 112, name: 'Al-Ikhlas', nl: 'De Oprechtheid', verses: 4 },
  { nr: 113, name: 'Al-Falaq', nl: 'De Dageraad', verses: 5 },
  { nr: 114, name: 'An-Nas', nl: 'De Mensen', verses: 6 }
];

/** Profeten: enkel onderwerpen; verhaaltekst wacht op aanlevering en controle. */
export const PROPHET_TOPICS = ['Adam', 'Nuh (Noach)', 'Ibrahim (Abraham)', 'Yusuf (Jozef)', 'Musa (Mozes)', 'Yunus (Jonas)', 'Isa (Jezus)', 'Muhammad'];

/** Omgangsvormen (algemeen, ook bruikbaar buiten religieuze context). */
export const VALUES: { q: string; a: string; w: string[]; x: string }[] = [
  { q: 'Iemand groet je met "as-salaamu alaykum". Wat betekent dat?', a: 'Vrede zij met jou', w: ['Goedenacht', 'Smakelijk', 'Tot morgen'], x: 'As-salaamu alaykum betekent: vrede zij met jou. Je antwoordt: wa alaykum as-salaam.' },
  { q: 'Wat doe je als iemand je helpt?', a: 'dank je wel zeggen', w: ['niets zeggen', 'weglopen', 'boos worden'], x: 'Dankbaar zijn is een mooie gewoonte.' },
  { q: 'Wat is eerlijk zijn?', a: 'de waarheid vertellen', w: ['iets verzinnen', 'iets verstoppen', 'iets afpakken'], x: 'Eerlijk zijn betekent de waarheid zeggen.' },
  { q: 'Hoe behandel je je buren?', a: 'vriendelijk en behulpzaam', w: ['onvriendelijk', 'met lawaai \'s nachts', 'je negeert ze altijd'], x: 'Goede buren helpen elkaar.' },
  { q: 'Wat doe je met eten dat je niet op krijgt?', a: 'bewaren of delen, niet verspillen', w: ['weggooien', 'op de grond gooien', 'ermee spelen'], x: 'Eten niet verspillen is respect voor wat je krijgt.' }
];

export interface ArabicLevel {
  level: number;
  title: string;
  focus: string;
  baghdadiStep: string;
}

export const ARABIC_LEVELS: ArabicLevel[] = [
  { level: 0, title: 'Letters 1 (ا tot خ)', focus: 'letters', baghdadiStep: 'Losse letters herkennen' },
  { level: 1, title: 'Letters 2 (د tot ض)', focus: 'letters', baghdadiStep: 'Losse letters herkennen' },
  { level: 2, title: 'Letters 3 (ط tot ي)', focus: 'letters', baghdadiStep: 'Losse letters herkennen' },
  { level: 3, title: 'Fatha', focus: 'fatha', baghdadiStep: 'Letters met fatha' },
  { level: 4, title: 'Kasra', focus: 'kasra', baghdadiStep: 'Letters met kasra' },
  { level: 5, title: 'Damma', focus: 'damma', baghdadiStep: 'Letters met damma' },
  { level: 6, title: 'Drie klinkers samen', focus: 'harakat', baghdadiStep: 'Fatha, kasra en damma afwisselen' },
  { level: 7, title: 'Tanwin', focus: 'tanwin', baghdadiStep: 'Dubbele klinkertekens' },
  { level: 8, title: 'Lange klinkers', focus: 'madd', baghdadiStep: 'Alif, waw en ya als verlenging' },
  { level: 9, title: 'Sukun', focus: 'sukun', baghdadiStep: 'Letters zonder klinker' },
  { level: 10, title: 'Shadda', focus: 'shadda', baghdadiStep: 'Verdubbelde letters' },
  { level: 11, title: 'Verbonden letters', focus: 'connect', baghdadiStep: 'Letters die wel en niet verbinden' },
  { level: 12, title: 'Woordjes', focus: 'words', baghdadiStep: 'Korte woorden lezen' },
  { level: 13, title: 'Korte zinnen', focus: 'sentences', baghdadiStep: 'Korte zinnen lezen' },
  { level: 14, title: 'Voorbereiding Koranlezen', focus: 'quranprep', baghdadiStep: 'Soera-namen en leesafspraken (tekst via leerkracht)' }
];
