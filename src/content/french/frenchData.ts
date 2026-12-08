// Franse basiswoordenschat voor het Vlaamse lager onderwijs.
//
// Enkel gangbare standaardwoorden. Lidwoorden: le (mannelijk), la (vrouwelijk),
// l' (voor klinker of stomme h; geslacht in `gender`), les (meervoud).
// Nederlandse vertaling met lidwoord (de/het) waar het om een zelfstandig
// naamwoord gaat. Woorden met (bijna) dezelfde betekenis delen een `group`, zodat
// ze nooit als foute keuze naast elkaar verschijnen.
//
// Leerlijn (zie FRENCH.md): Frans is verplicht in het 5de en 6de leerjaar;
// vanaf het 3de leerjaar mag een school Frans aanbieden (Eurydice, Vlaamse
// Gemeenschap, lager onderwijs, geraadpleegd 2026-12-08).

export type FrenchTheme =
  | 'begroeten'
  | 'getallen'
  | 'kleuren'
  | 'dagen'
  | 'maanden'
  | 'school'
  | 'familie'
  | 'dieren'
  | 'eten'
  | 'lichaam'
  | 'weer';

export type FrenchArticle = 'le' | 'la' | "l'" | 'les';

export interface FrenchWord {
  id: string;
  theme: FrenchTheme;
  /** Frans woord zonder lidwoord. */
  fr: string;
  article: FrenchArticle | null;
  /** Geslacht, vooral nodig bij l'. */
  gender?: 'm' | 'f';
  nl: string;
  emoji?: string;
  /** Woorden met dezelfde groep zijn synoniemen: nooit samen als keuze. */
  group?: string;
}

export const THEME_LABEL: Record<FrenchTheme, { nl: string; emoji: string }> = {
  begroeten: { nl: 'Begroeten', emoji: '👋' },
  getallen: { nl: 'Getallen', emoji: '🔢' },
  kleuren: { nl: 'Kleuren', emoji: '🎨' },
  dagen: { nl: 'Dagen', emoji: '📅' },
  maanden: { nl: 'Maanden', emoji: '🗓️' },
  school: { nl: 'Op school', emoji: '🎒' },
  familie: { nl: 'Familie', emoji: '👪' },
  dieren: { nl: 'Dieren', emoji: '🐾' },
  eten: { nl: 'Eten en drinken', emoji: '🍎' },
  lichaam: { nl: 'Mijn lichaam', emoji: '🖐️' },
  weer: { nl: 'Het weer', emoji: '🌦️' }
};

type W = [fr: string, article: FrenchArticle | null, nl: string, emoji?: string, extra?: Partial<FrenchWord>];

function list(theme: FrenchTheme, items: W[]): FrenchWord[] {
  return items.map(([fr, article, nl, emoji, extra]) => ({
    id: `fr-${theme}-${fr.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`,
    theme,
    fr,
    article,
    nl,
    emoji,
    ...extra
  }));
}

export const FRENCH_WORDS: readonly FrenchWord[] = [
  ...list('begroeten', [
    ['bonjour', null, 'goeiedag', '👋', { group: 'hallo' }],
    ['salut', null, 'hallo (tegen vrienden)', '🙋', { group: 'hallo' }],
    ['au revoir', null, 'tot ziens', '👋'],
    ['à demain', null, 'tot morgen', '🌅'],
    ['bonsoir', null, 'goedenavond', '🌆'],
    ['bonne nuit', null, 'slaapwel', '🌙'],
    ['merci', null, 'dank je', '🙏'],
    ["s'il te plaît", null, 'alsjeblieft (als je iets vraagt)', '🤲'],
    ['oui', null, 'ja', '👍'],
    ['non', null, 'nee', '👎'],
    ['Comment ça va ?', null, 'Hoe gaat het?', '🙂'],
    ["Je m'appelle …", null, 'Ik heet …', '📛']
  ]),
  ...list('kleuren', [
    ['rouge', 'le', 'rood', '🔴'],
    ['bleu', 'le', 'blauw', '🔵'],
    ['vert', 'le', 'groen', '🟢'],
    ['jaune', 'le', 'geel', '🟡'],
    ['noir', 'le', 'zwart', '⚫'],
    ['blanc', 'le', 'wit', '⚪'],
    ['orange', "l'", 'oranje', '🟠', { gender: 'm' }],
    ['rose', 'le', 'roze', '🩷'],
    ['gris', 'le', 'grijs', '🩶'],
    ['brun', 'le', 'bruin', '🟤'],
    ['violet', 'le', 'paars', '🟣']
  ]),
  ...list('dagen', [
    ['lundi', null, 'maandag'],
    ['mardi', null, 'dinsdag'],
    ['mercredi', null, 'woensdag'],
    ['jeudi', null, 'donderdag'],
    ['vendredi', null, 'vrijdag'],
    ['samedi', null, 'zaterdag'],
    ['dimanche', null, 'zondag']
  ]),
  ...list('maanden', [
    ['janvier', null, 'januari'],
    ['février', null, 'februari'],
    ['mars', null, 'maart'],
    ['avril', null, 'april'],
    ['mai', null, 'mei'],
    ['juin', null, 'juni'],
    ['juillet', null, 'juli'],
    ['août', null, 'augustus'],
    ['septembre', null, 'september'],
    ['octobre', null, 'oktober'],
    ['novembre', null, 'november'],
    ['décembre', null, 'december']
  ]),
  ...list('school', [
    ['cahier', 'le', 'het schrift', '📓'],
    ['crayon', 'le', 'het potlood', '✏️'],
    ['stylo', 'le', 'de pen', '🖊️'],
    ['gomme', 'la', 'de gom'],
    ['règle', 'la', 'de lat', '📏'],
    ['livre', 'le', 'het boek', '📕'],
    ['cartable', 'le', 'de boekentas', '🎒'],
    ['trousse', 'la', 'de pennenzak', '👝'],
    ['ciseaux', 'les', 'de schaar', '✂️', { gender: 'm' }],
    ['colle', 'la', 'de lijm', '🧴'],
    ['tableau', 'le', 'het bord', '🧑‍🏫'],
    ['table', 'la', 'de tafel'],
    ['chaise', 'la', 'de stoel', '🪑'],
    ['école', "l'", 'de school', '🏫', { gender: 'f' }],
    ['classe', 'la', 'de klas', '🧑‍🎓']
  ]),
  ...list('familie', [
    ['mère', 'la', 'de moeder', '👩', { group: 'moeder' }],
    ['père', 'le', 'de vader', '👨', { group: 'vader' }],
    ['maman', null, 'mama', '👩', { group: 'moeder' }],
    ['papa', null, 'papa', '👨', { group: 'vader' }],
    ['frère', 'le', 'de broer', '👦'],
    ['sœur', 'la', 'de zus', '👧'],
    ['grand-père', 'le', 'de grootvader (opa)', '👴'],
    ['grand-mère', 'la', 'de grootmoeder (oma)', '👵'],
    ['bébé', 'le', 'de baby', '👶'],
    ['oncle', "l'", 'de oom', '🧔', { gender: 'm' }],
    ['tante', 'la', 'de tante', '👩‍🦱'],
    ['famille', 'la', 'de familie', '👪']
  ]),
  ...list('dieren', [
    ['chat', 'le', 'de kat', '🐱'],
    ['chien', 'le', 'de hond', '🐶'],
    ['cheval', 'le', 'het paard', '🐴'],
    ['vache', 'la', 'de koe', '🐮'],
    ['cochon', 'le', 'het varken', '🐷'],
    ['mouton', 'le', 'het schaap', '🐑'],
    ['poule', 'la', 'de kip', '🐔'],
    ['lapin', 'le', 'het konijn', '🐰'],
    ['souris', 'la', 'de muis', '🐭'],
    ['oiseau', "l'", 'de vogel', '🐦', { gender: 'm' }],
    ['poisson', 'le', 'de vis', '🐟'],
    ['canard', 'le', 'de eend', '🦆'],
    ['éléphant', "l'", 'de olifant', '🐘', { gender: 'm' }],
    ['lion', 'le', 'de leeuw', '🦁'],
    ['grenouille', 'la', 'de kikker', '🐸'],
    ['ours', "l'", 'de beer', '🐻', { gender: 'm' }],
    ['singe', 'le', 'de aap', '🐵'],
    ['serpent', 'le', 'de slang', '🐍'],
    ['tortue', 'la', 'de schildpad', '🐢']
  ]),
  ...list('eten', [
    ['pain', 'le', 'het brood', '🍞'],
    ['fromage', 'le', 'de kaas', '🧀'],
    ['lait', 'le', 'de melk', '🥛'],
    ['eau', "l'", 'het water', '💧', { gender: 'f' }],
    ['pomme', 'la', 'de appel', '🍎'],
    ['banane', 'la', 'de banaan', '🍌'],
    ['poire', 'la', 'de peer', '🍐'],
    ['fraise', 'la', 'de aardbei', '🍓'],
    ['orange', "l'", 'de sinaasappel', '🍊', { gender: 'f' }],
    ['beurre', 'le', 'de boter', '🧈'],
    ['œuf', "l'", 'het ei', '🥚', { gender: 'm' }],
    ['soupe', 'la', 'de soep', '🥣'],
    ['jus', 'le', 'het sap', '🧃'],
    ['gâteau', 'le', 'de taart', '🎂'],
    ['carotte', 'la', 'de wortel', '🥕'],
    ['tomate', 'la', 'de tomaat', '🍅'],
    ['frites', 'les', 'de frietjes', '🍟', { gender: 'f' }],
    ['chocolat', 'le', 'de chocolade', '🍫'],
    ['riz', 'le', 'de rijst', '🍚']
  ]),
  ...list('lichaam', [
    ['tête', 'la', 'het hoofd', '🙂'],
    ['yeux', 'les', 'de ogen', '👀', { gender: 'm' }],
    ['nez', 'le', 'de neus', '👃'],
    ['bouche', 'la', 'de mond', '👄'],
    ['oreille', "l'", 'het oor', '👂', { gender: 'f' }],
    ['main', 'la', 'de hand', '✋'],
    ['pied', 'le', 'de voet', '🦶'],
    ['bras', 'le', 'de arm', '💪'],
    ['jambe', 'la', 'het been', '🦵'],
    ['ventre', 'le', 'de buik'],
    ['dos', 'le', 'de rug'],
    ['cheveux', 'les', 'het haar', '💇', { gender: 'm' }],
    ['doigt', 'le', 'de vinger', '☝️'],
    ['dent', 'la', 'de tand', '🦷'],
    ['genou', 'le', 'de knie']
  ]),
  ...list('weer', [
    ['Il fait beau.', null, 'Het is mooi weer.', '🌤️'],
    ['Il pleut.', null, 'Het regent.', '🌧️'],
    ['Il neige.', null, 'Het sneeuwt.', '❄️'],
    ['Il fait chaud.', null, 'Het is warm.', '🥵'],
    ['Il fait froid.', null, 'Het is koud.', '🥶'],
    ['Il y a du vent.', null, 'Het waait.', '💨'],
    ['soleil', 'le', 'de zon', '☀️'],
    ['pluie', 'la', 'de regen', '☔'],
    ['neige', 'la', 'de sneeuw', '⛄'],
    ['nuage', 'le', 'de wolk', '☁️'],
    ['vent', 'le', 'de wind', '🌬️'],
    ['arc-en-ciel', "l'", 'de regenboog', '🌈', { gender: 'm' }]
  ])
];

/** Frans woord met lidwoord, zoals je het leert: "le chat", "l'école", "les yeux". */
export function withArticle(w: Pick<FrenchWord, 'fr' | 'article'>): string {
  if (!w.article) return w.fr;
  return w.article === "l'" ? `l'${w.fr}` : `${w.article} ${w.fr}`;
}

// ── Getallen ──
// Belgisch Frans (zoals in Vlaamse scholen gebruikelijk): septante (70) en
// nonante (90). In Frankrijk: soixante-dix en quatre-vingt-dix. 80 is in beide
// quatre-vingts. Traditionele spelling (vingt et un, zonder streepjes rond "et").
const UNITS = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize'];
const TENS_BE: Record<number, string> = { 20: 'vingt', 30: 'trente', 40: 'quarante', 50: 'cinquante', 60: 'soixante', 70: 'septante', 80: 'quatre-vingt', 90: 'nonante' };

/** Getal 0..100 in Belgisch Frans. */
export function frenchNumber(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 100) throw new Error(`Getal buiten bereik: ${n}`);
  if (n <= 16) return UNITS[n];
  if (n < 20) return `dix-${UNITS[n - 10]}`;
  if (n === 100) return 'cent';
  const t = Math.floor(n / 10) * 10;
  const u = n % 10;
  if (u === 0) return t === 80 ? 'quatre-vingts' : TENS_BE[t];
  if (u === 1 && t !== 80) return `${TENS_BE[t]} et un`;
  return `${TENS_BE[t]}-${UNITS[u]}`;
}

/** Getal 0..100 zoals in Frankrijk (verschilt enkel voor 70..79 en 90..99). */
export function frenchNumberFrance(n: number): string {
  if (n >= 70 && n <= 79) return n === 71 ? 'soixante et onze' : `soixante-${frenchNumber(n - 60)}`;
  if (n >= 90 && n <= 99) return `quatre-vingt-${frenchNumber(n - 80)}`;
  return frenchNumber(n);
}
