// Avatar 8.0 (audit 8 dec, punt 2): het volledige uiterlijk van de avatar als
// één eenvoudig, synchroniseerbaar object (avatar.look). Puur: geen React,
// geen Three.js, zodat model, migratie en prijzen testbaar zijn.
//
// Regels (zie leeravontuur-design en -gamification):
// - Alles is voor iedereen, los van jongen of meisje. Hoofddoek = gewoon kapsel.
// - Alle basisopties (gezicht, huid, ogen, haar, gewone kleren, pyjama's,
//   seizoenskleren, enkele kostuums, accessoires en huisdieren) zijn gratis.
// - Extra's koop je met verdiende munten via repo.buyAccessory (ledger-id
//   spend:acc:<kind>:<item>, unlock acc-<item>). Geen echt geld, geen kans.
// - Oude accessoire-ids (pet, kroon, cape, …) blijven dezelfde ids, dus oude
//   unlocks en levels blijven geldig.

export type FaceShape = 'rond' | 'ovaal' | 'hart' | 'breed';
export type EyeStyle = 'glans' | 'lachend' | 'wimpers' | 'sterren';
export type HairStyle =
  | 'kort' | 'heelkort' | 'lang' | 'krullen' | 'paardenstaart' | 'staartjes' | 'knot' | 'vlechten' | 'stekels' | 'afro'
  | 'hoofddoek' | 'hoofddoek-sport' | 'hoofddoek-wikkel';
export type HairLength = 'kort' | 'midden' | 'lang';
export type TopStyle = 'tshirt' | 'langemouw' | 'trui' | 'hoodie' | 'blouse';
export type BottomStyle = 'broek' | 'kortebroek' | 'rokje' | 'legging' | 'tuinbroek';
export type DressStyle = 'geen' | 'jurk' | 'zomerjurk' | 'feestjurk';
export type JacketStyle = 'geen' | 'jas' | 'regenjas' | 'winterjas' | 'vest';
export type ShoeStyle = 'sneakers' | 'laarzen' | 'sandalen' | 'pantoffels' | 'ballerinas';
export type AccessorySlot = 'hoofd' | 'haar' | 'gezicht' | 'hals' | 'rug' | 'hand';
export type AvatarAnimation = 'zwaaien' | 'wandelen' | 'springen' | 'dansen' | 'juichen';

/** Het volledige uiterlijk. Kleuren zijn indexen in de paletten hieronder. */
export interface AvatarLook {
  face: FaceShape;
  skin: number;
  eyes: EyeStyle;
  eyeColor: number;
  hair: HairStyle;
  hairLength: HairLength;
  hairColor: number;
  /** Kleur van de hoofddoek (enkel gebruikt bij een hoofddoek-kapsel). */
  scarfColor: number;
  top: TopStyle;
  topColor: number;
  bottom: BottomStyle;
  bottomColor: number;
  /** Een jurk vervangt T-shirt en broek. 'geen' = geen jurk. */
  dress: DressStyle;
  dressColor: number;
  jacket: JacketStyle;
  jacketColor: number;
  shoes: ShoeStyle;
  shoeColor: number;
  /** Pyjama, kostuum of seizoenskleding: vervangt de gewone kleren. 'geen' = gewone kleren. */
  outfit: string;
  /** Hoogstens één accessoire per plek (hoofd, haar, gezicht, hals, rug, hand). */
  accessories: string[];
  /** Huisdier-id of 'geen'. */
  pet: string;
  petName: string;
  /**
   * Upgrade dec 2026 (profielschema v6): kleur van hoeden, strikken en andere
   * accessoires (index in CLOTH_COLORS) en sproetjes. Optioneel in het type:
   * oude looks zonder deze velden tonen gewoon de standaard.
   */
  accColor?: number;
  freckles?: boolean;
}

// ---------- Paletten (met namen: kleur draagt nooit alleen betekenis) ----------
export interface Swatch { name: string; hex: string }
export const SKIN_TONES: Swatch[] = [
  { name: 'heel licht', hex: '#ffe6d6' }, { name: 'licht roze', hex: '#fcd8c2' }, { name: 'licht', hex: '#f6c9a5' },
  { name: 'licht goud', hex: '#eebc8f' }, { name: 'warm', hex: '#e3a87b' }, { name: 'honing', hex: '#d39668' },
  { name: 'karamel', hex: '#bf8156' }, { name: 'bruin', hex: '#a86c45' }, { name: 'warm bruin', hex: '#8e5a39' },
  { name: 'donker', hex: '#74472c' }, { name: 'donkerbruin', hex: '#5e3823' }, { name: 'heel donker', hex: '#4a2c1c' }
];
export const HAIR_COLORS: Swatch[] = [
  { name: 'zwart', hex: '#2a201e' }, { name: 'donkerbruin', hex: '#4a2f23' }, { name: 'bruin', hex: '#7a4a2a' },
  { name: 'kastanje', hex: '#a2482a' }, { name: 'rood', hex: '#d9782d' }, { name: 'blond', hex: '#e8c068' },
  { name: 'lichtblond', hex: '#f3e2b8' }, { name: 'grijs', hex: '#bfbfc6' }, { name: 'roze', hex: '#f4a6c6' },
  { name: 'lichtblauw', hex: '#8cc7f0' }, { name: 'paars', hex: '#a98be8' }, { name: 'mint', hex: '#8fd9be' }
];
export const EYE_COLORS: Swatch[] = [
  { name: 'bruin', hex: '#6b3e26' }, { name: 'donkerbruin', hex: '#3a2a22' }, { name: 'hazelnoot', hex: '#8a6a2f' },
  { name: 'groen', hex: '#3f8f5a' }, { name: 'blauw', hex: '#3d7ec9' }, { name: 'grijs', hex: '#7d8a99' },
  { name: 'amber', hex: '#c98a2b' }, { name: 'paars', hex: '#8a5cc7' }
];
export const CLOTH_COLORS: Swatch[] = [
  { name: 'roze', hex: '#ff8fab' }, { name: 'perzik', hex: '#ffb38a' }, { name: 'geel', hex: '#ffd166' }, { name: 'mint', hex: '#9be3b0' },
  { name: 'hemelsblauw', hex: '#7bd3f2' }, { name: 'blauw', hex: '#6f9cff' }, { name: 'lila', hex: '#b69cff' }, { name: 'rood', hex: '#ff6b6b' },
  { name: 'turkoois', hex: '#2ec4b6' }, { name: 'wit', hex: '#f9f7f3' }, { name: 'marineblauw', hex: '#3d405b' }, { name: 'grijs', hex: '#8d99ae' },
  { name: 'zwart', hex: '#2b2d42' }, { name: 'bruin', hex: '#c58940' }, { name: 'groen', hex: '#74c365' }, { name: 'oranje', hex: '#ff9f1c' }
];

// ---------- Keuzes met namen (voor knoppen en schermlezers) ----------
export const FACE_SHAPES: { id: FaceShape; title: string }[] = [
  { id: 'rond', title: 'Rond' }, { id: 'ovaal', title: 'Ovaal' }, { id: 'hart', title: 'Hartvorm' }, { id: 'breed', title: 'Breed' }
];
export const EYE_STYLES: { id: EyeStyle; title: string }[] = [
  { id: 'glans', title: 'Grote glimogen' }, { id: 'lachend', title: 'Lachogen' }, { id: 'wimpers', title: 'Met wimpers' }, { id: 'sterren', title: 'Sterrenogen' }
];
export const HAIR_STYLES: { id: HairStyle; title: string; scarf?: boolean }[] = [
  { id: 'kort', title: 'Kort' }, { id: 'heelkort', title: 'Heel kort' }, { id: 'lang', title: 'Lang' }, { id: 'krullen', title: 'Krullen' },
  { id: 'paardenstaart', title: 'Paardenstaart' }, { id: 'staartjes', title: 'Twee staartjes' }, { id: 'knot', title: 'Knot' },
  { id: 'vlechten', title: 'Vlechten' }, { id: 'stekels', title: 'Stekels' }, { id: 'afro', title: 'Afro' },
  { id: 'hoofddoek', title: 'Hoofddoek', scarf: true }, { id: 'hoofddoek-sport', title: 'Sporthoofddoek', scarf: true }, { id: 'hoofddoek-wikkel', title: 'Gewikkelde hoofddoek', scarf: true }
];
export const HAIR_LENGTHS: { id: HairLength; title: string }[] = [
  { id: 'kort', title: 'Korter' }, { id: 'midden', title: 'Midden' }, { id: 'lang', title: 'Langer' }
];
export const TOPS: { id: TopStyle; title: string }[] = [
  { id: 'tshirt', title: 'T-shirt' }, { id: 'langemouw', title: 'Lange mouwen' }, { id: 'trui', title: 'Trui' }, { id: 'hoodie', title: 'Hoodie' }, { id: 'blouse', title: 'Bloes' }
];
export const BOTTOMS: { id: BottomStyle; title: string }[] = [
  { id: 'broek', title: 'Lange broek' }, { id: 'kortebroek', title: 'Korte broek' }, { id: 'rokje', title: 'Rokje' }, { id: 'legging', title: 'Legging' }, { id: 'tuinbroek', title: 'Tuinbroek' }
];
export const DRESSES: { id: DressStyle; title: string }[] = [
  { id: 'geen', title: 'Geen jurk' }, { id: 'jurk', title: 'Jurk' }, { id: 'zomerjurk', title: 'Zomerjurk' }, { id: 'feestjurk', title: 'Feestjurk' }
];
export const JACKETS: { id: JacketStyle; title: string }[] = [
  { id: 'geen', title: 'Geen jas' }, { id: 'jas', title: 'Jas' }, { id: 'regenjas', title: 'Regenjas' }, { id: 'winterjas', title: 'Winterjas' }, { id: 'vest', title: 'Vestje' }
];
export const SHOES: { id: ShoeStyle; title: string }[] = [
  { id: 'sneakers', title: 'Sportschoenen' }, { id: 'laarzen', title: 'Laarzen' }, { id: 'sandalen', title: 'Sandalen' }, { id: 'pantoffels', title: 'Pantoffels' }, { id: 'ballerinas', title: 'Ballerina’s' }
];

// ---------- Winkelitems: outfits, accessoires, huisdieren ----------
export type OutfitKind = 'pyjama' | 'kostuum' | 'seizoen';
export interface OutfitDef {
  id: string;
  title: string;
  kind: OutfitKind;
  /** Hoofdkleur, tweede kleur en accent (hex). */
  colors: [string, string, string];
  price?: number;
  /** JS-maand (0..11) van de maandwereld bij seizoenskleding. */
  month?: number;
}
export const OUTFITS: OutfitDef[] = [
  { id: 'pyjama-sterren', title: 'Sterrenpyjama', kind: 'pyjama', colors: ['#9db8ff', '#c9d7ff', '#ffe27a'] },
  { id: 'pyjama-strepen', title: 'Streepjespyjama', kind: 'pyjama', colors: ['#ffb3c7', '#fff3f6', '#ff8fab'] },
  { id: 'onesie-beer', title: 'Berenpak', kind: 'pyjama', colors: ['#c99a6e', '#f3dcc3', '#8a5a3a'] },
  // Kostuums: voor iedereen. Twee zijn gratis, de rest speel je vrij met munten.
  { id: 'avonturier', title: 'Avonturierspak', kind: 'kostuum', colors: ['#c9a66b', '#6f8f4e', '#7a4a2a'] },
  { id: 'sport', title: 'Sportpak', kind: 'kostuum', colors: ['#4d96ff', '#ffffff', '#ffd166'] },
  { id: 'prinses', title: 'Prinsessenjurk', kind: 'kostuum', colors: ['#ffb3d9', '#fff0f8', '#ffd166'], price: 80 },
  { id: 'prins', title: 'Prinsenpak', kind: 'kostuum', colors: ['#5b6cff', '#f9f7f3', '#ffd166'], price: 80 },
  { id: 'ridder', title: 'Riddertenue', kind: 'kostuum', colors: ['#c7ccd6', '#5b6cff', '#ffd166'], price: 90 },
  { id: 'astronaut', title: 'Astronautenpak', kind: 'kostuum', colors: ['#f4f6fb', '#ff8f5a', '#7bd3f2'], price: 100 },
  { id: 'piraat', title: 'Piratenpak', kind: 'kostuum', colors: ['#f9f7f3', '#d64545', '#3d405b'], price: 80 },
  { id: 'tovenaar', title: 'Tovenaarsmantel', kind: 'kostuum', colors: ['#6a4cc7', '#ffd166', '#b69cff'], price: 90 },
  { id: 'superheld', title: 'Superheldenpak', kind: 'kostuum', colors: ['#ff5c7a', '#4d6bff', '#ffd166'], price: 100 },
  // Seizoenskleding: één per maandwereld, altijd gratis.
  { id: 'seizoen-leerbos', title: 'Boswandelaar', kind: 'seizoen', month: 8, colors: ['#74b36b', '#f4e3c1', '#c58940'] },
  { id: 'seizoen-drakenland', title: 'Drakenpakje', kind: 'seizoen', month: 9, colors: ['#ff8a5c', '#ffd8a8', '#7bc96f'] },
  { id: 'seizoen-dinowereld', title: 'Dino-onesie', kind: 'seizoen', month: 10, colors: ['#8fcf6a', '#e8f5c8', '#ffb347'] },
  { id: 'seizoen-sneeuwrijk', title: 'Sneeuwpak', kind: 'seizoen', month: 11, colors: ['#8ec5ff', '#ffffff', '#ff8fab'] },
  { id: 'seizoen-ruimte', title: 'Ruimtepak', kind: 'seizoen', month: 0, colors: ['#7b6cf0', '#e4e2f7', '#ffe27a'] },
  { id: 'seizoen-kasteel', title: 'Kasteelmantel', kind: 'seizoen', month: 1, colors: ['#c27bd0', '#fbf0fb', '#ffd166'] },
  { id: 'seizoen-safari', title: 'Safaripak', kind: 'seizoen', month: 2, colors: ['#d9b26f', '#fff1d1', '#7a5d2a'] },
  { id: 'seizoen-onderwater', title: 'Duikpak', kind: 'seizoen', month: 3, colors: ['#2ec4b6', '#d9f2f4', '#ffb347'] },
  { id: 'seizoen-wolkenrijk', title: 'Regenboogtrui', kind: 'seizoen', month: 4, colors: ['#ff8fab', '#ffd166', '#7bd3f2'] },
  { id: 'seizoen-kampioenen', title: 'Kampioenenpak', kind: 'seizoen', month: 5, colors: ['#ffd166', '#ffffff', '#4d96ff'] },
  { id: 'seizoen-schateiland', title: 'Zomerpakje', kind: 'seizoen', month: 6, colors: ['#ffd166', '#2ec4b6', '#ff8fab'] },
  { id: 'seizoen-vakantie', title: 'Kampeerpakje', kind: 'seizoen', month: 7, colors: ['#ff9f1c', '#74c365', '#3d405b'] }
];

export interface AccessoryDef {
  id: string;
  title: string;
  slot: AccessorySlot;
  /** Vrij vanaf dit level (oude 3.1-accessoires). */
  level?: number;
  /** Te koop voor zoveel verdiende munten. */
  price?: number;
}
export const ACCESSORIES: AccessoryDef[] = [
  // gratis
  { id: 'leesbril', title: 'Bril', slot: 'gezicht' },
  { id: 'rugzak', title: 'Rugzak', slot: 'rug' },
  { id: 'muts', title: 'Muts', slot: 'hoofd' },
  { id: 'zonnehoed', title: 'Zonnehoed', slot: 'hoofd' },
  { id: 'haarband', title: 'Haarband', slot: 'haar' },
  { id: 'ketting', title: 'Kralenketting', slot: 'hals' },
  // vrij te spelen met levels (zelfde ids als in 3.1)
  { id: 'pet', title: 'Pet', slot: 'hoofd', level: 2 },
  { id: 'strik', title: 'Strik', slot: 'haar', level: 2 },
  { id: 'bril', title: 'Zonnebril', slot: 'gezicht', level: 3 },
  { id: 'helm', title: 'Fietshelm', slot: 'hoofd', level: 4 },
  { id: 'kroon', title: 'Kroon', slot: 'hoofd', level: 5 },
  { id: 'hoed', title: 'Hoge hoed', slot: 'hoofd', level: 6 },
  { id: 'sjaal', title: 'Sjaal', slot: 'hals', level: 7 },
  { id: 'medaille', title: 'Medaille', slot: 'hals', level: 8 },
  { id: 'raket', title: 'Raketrugzak', slot: 'rug', level: 10 },
  { id: 'toverstaf', title: 'Toverstaf', slot: 'hand', level: 12 },
  // te koop met munten (zelfde ids en prijzen als in 3.1)
  { id: 'koptelefoon', title: 'Koptelefoon', slot: 'hoofd', price: 30 },
  { id: 'bloem', title: 'Bloem in het haar', slot: 'haar', price: 30 },
  { id: 'sterren', title: 'Sterrenbril', slot: 'gezicht', price: 40 },
  { id: 'cape', title: 'Heldencape', slot: 'rug', price: 60 },
  { id: 'voetbal', title: 'Voetbal', slot: 'hand', price: 40 },
  { id: 'vlinder', title: 'Vlindervleugels', slot: 'rug', price: 60 },
  // nieuw in 8.0
  { id: 'tiara', title: 'Tiara', slot: 'hoofd', price: 50 },
  { id: 'kattenoren', title: 'Kattenoortjes', slot: 'haar', price: 35 },
  { id: 'parelketting', title: 'Parelketting', slot: 'hals', price: 35 },
  { id: 'feevleugels', title: 'Glittervleugels', slot: 'rug', price: 70 },
  { id: 'ballon', title: 'Ballon', slot: 'hand', price: 25 },
  { id: 'knuffel', title: 'Knuffelbeer', slot: 'hand', price: 30 }
];

export interface PetDef { id: string; title: string; price?: number; colors: [string, string, string] }
export const PETS: PetDef[] = [
  { id: 'kat', title: 'Katje', colors: ['#ffb46b', '#fff1e0', '#ff8fab'] },
  { id: 'konijn', title: 'Konijntje', colors: ['#f5f0ff', '#ffd1e0', '#ff8fab'] },
  { id: 'panda', title: 'Pandaatje', price: 60, colors: ['#ffffff', '#2f2f3a', '#ff8fab'] },
  { id: 'uil', title: 'Uiltje', price: 60, colors: ['#b98a62', '#f6e3c8', '#ffc24b'] },
  { id: 'vos', title: 'Vosje', price: 60, colors: ['#ff8a3d', '#fff4e6', '#3a2a22'] },
  { id: 'draak', title: 'Draakje', price: 100, colors: ['#7fd6a7', '#fff1b8', '#ff9fb5'] },
  { id: 'eenhoorn', title: 'Eenhoorn', price: 100, colors: ['#ffffff', '#c9a7ff', '#ffd166'] }
];

export const DEFAULT_LOOK: AvatarLook = {
  face: 'rond', skin: 3, eyes: 'glans', eyeColor: 0, hair: 'kort', hairLength: 'midden', hairColor: 1, scarfColor: 6,
  top: 'tshirt', topColor: 5, bottom: 'broek', bottomColor: 10, dress: 'geen', dressColor: 0, jacket: 'geen', jacketColor: 7,
  shoes: 'sneakers', shoeColor: 9, outfit: 'geen', accessories: [], pet: 'geen', petName: '', accColor: 2, freckles: false
};

// ---------- Validatie ----------
const ids = <T extends { id: string }>(l: T[]) => new Set(l.map((x) => x.id));
const SETS = {
  face: ids(FACE_SHAPES), eyes: ids(EYE_STYLES), hair: ids(HAIR_STYLES), hairLength: ids(HAIR_LENGTHS), top: ids(TOPS), bottom: ids(BOTTOMS),
  dress: ids(DRESSES), jacket: ids(JACKETS), shoes: ids(SHOES)
} as const;
const OUTFIT_IDS = ids(OUTFITS);
const PET_IDS = ids(PETS);
export const ACCESSORY_BY_ID: Record<string, AccessoryDef> = Object.fromEntries(ACCESSORIES.map((a) => [a.id, a]));
export const OUTFIT_BY_ID: Record<string, OutfitDef> = Object.fromEntries(OUTFITS.map((o) => [o.id, o]));
export const PET_BY_ID: Record<string, PetDef> = Object.fromEntries(PETS.map((p) => [p.id, p]));

export function isScarf(h: HairStyle): boolean {
  return h === 'hoofddoek' || h === 'hoofddoek-sport' || h === 'hoofddoek-wikkel';
}

/** Hoogstens één accessoire per plek; onbekende ids vallen weg. De eerste wint. */
export function normalizeAccessories(list: unknown): string[] {
  if (!Array.isArray(list)) return [];
  const used = new Set<AccessorySlot>();
  const out: string[] = [];
  for (const id of list) {
    if (typeof id !== 'string' || !Object.hasOwn(ACCESSORY_BY_ID, id) || out.includes(id)) continue;
    const slot = ACCESSORY_BY_ID[id].slot;
    if (used.has(slot)) continue;
    used.add(slot);
    out.push(id);
  }
  return out;
}

/** Naam van het huisdier: kort, enkel letters, cijfers, spaties en streepjes. */
export function cleanPetName(x: unknown): string {
  if (typeof x !== 'string') return '';
  return x.replace(/[^\p{L}\p{N} '-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
}

/**
 * Maakt van om het even wat (back-up, cloud, oude versie) een geldig uiterlijk.
 * Ongeldige of ontbrekende velden krijgen de veilige standaard. Geen object → undefined.
 */
export function sanitizeLook(x: unknown): AvatarLook | undefined {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return undefined;
  const o = x as Record<string, unknown>;
  const pick = <K extends keyof typeof SETS>(k: K): AvatarLook[K] => (typeof o[k] === 'string' && SETS[k].has(o[k] as string) ? o[k] : DEFAULT_LOOK[k]) as AvatarLook[K];
  const idx = (k: keyof AvatarLook, n: number): number => (Number.isInteger(o[k]) && (o[k] as number) >= 0 && (o[k] as number) < n ? (o[k] as number) : (DEFAULT_LOOK[k] as number));
  return {
    face: pick('face'),
    skin: idx('skin', SKIN_TONES.length),
    eyes: pick('eyes'),
    eyeColor: idx('eyeColor', EYE_COLORS.length),
    hair: pick('hair'),
    hairLength: pick('hairLength'),
    hairColor: idx('hairColor', HAIR_COLORS.length),
    scarfColor: idx('scarfColor', CLOTH_COLORS.length),
    top: pick('top'),
    topColor: idx('topColor', CLOTH_COLORS.length),
    bottom: pick('bottom'),
    bottomColor: idx('bottomColor', CLOTH_COLORS.length),
    dress: pick('dress'),
    dressColor: idx('dressColor', CLOTH_COLORS.length),
    jacket: pick('jacket'),
    jacketColor: idx('jacketColor', CLOTH_COLORS.length),
    shoes: pick('shoes'),
    shoeColor: idx('shoeColor', CLOTH_COLORS.length),
    outfit: typeof o.outfit === 'string' && OUTFIT_IDS.has(o.outfit) ? o.outfit : 'geen',
    accessories: normalizeAccessories(o.accessories),
    pet: typeof o.pet === 'string' && PET_IDS.has(o.pet) ? o.pet : 'geen',
    petName: cleanPetName(o.petName),
    accColor: idx('accColor', CLOTH_COLORS.length),
    freckles: o.freckles === true
  };
}

// ---------- Van de oude 3.1-avatar (parts + accessories) naar het nieuwe model ----------
/** Oude SVG-indexen → nieuwe keuzes. Niets verdwijnt: elk oud kapsel en elke oude kleur heeft een plaats. */
const LEGACY_HAIR: HairStyle[] = ['kort', 'krullen', 'paardenstaart', 'staartjes', 'lang', 'hoofddoek', 'stekels', 'knot'];
const LEGACY_SKIN = [0, 2, 5, 7, 10];
const LEGACY_HAIR_COLOR = [0, 2, 3, 5, 7, 10];
const LEGACY_SHIRT = [5, 7, 14, 2, 0, 8, 6, 10];
const LEGACY_EYES: EyeStyle[] = ['glans', 'lachend', 'wimpers'];
/** De oude hoofddoek had de haarkleur: dichtstbijzijnde stofkleur. */
const LEGACY_SCARF = [12, 13, 13, 2, 11, 6];

export interface LegacyParts { skin: number; hair: number; hairColor: number; shirt: number; eyes: number }

export function lookFromLegacy(parts: Partial<LegacyParts> | undefined, accessories: unknown = []): AvatarLook {
  const p = parts ?? {};
  const at = <T,>(arr: T[], i: unknown, d: T): T => (Number.isInteger(i) && (i as number) >= 0 && (i as number) < arr.length ? arr[i as number] : d);
  const hair = at(LEGACY_HAIR, p.hair, DEFAULT_LOOK.hair);
  const shirt = at(LEGACY_SHIRT, p.shirt, DEFAULT_LOOK.topColor);
  return {
    ...DEFAULT_LOOK,
    skin: at(LEGACY_SKIN, p.skin, DEFAULT_LOOK.skin),
    hair,
    hairColor: at(LEGACY_HAIR_COLOR, p.hairColor, DEFAULT_LOOK.hairColor),
    scarfColor: hair === 'hoofddoek' ? at(LEGACY_SCARF, p.hairColor, DEFAULT_LOOK.scarfColor) : DEFAULT_LOOK.scarfColor,
    eyes: at(LEGACY_EYES, p.eyes, DEFAULT_LOOK.eyes),
    topColor: shirt,
    accessories: normalizeAccessories(accessories)
  };
}

/** Het uiterlijk om te tonen: het nieuwe model, anders afgeleid van de oude onderdelen. Undefined = emoji-avatar. */
export function lookOf(avatar: { look?: AvatarLook; parts?: Partial<LegacyParts>; accessories?: string[] } | undefined): AvatarLook | undefined {
  if (!avatar) return undefined;
  if (avatar.look) return sanitizeLook(avatar.look);
  if (avatar.parts) return lookFromLegacy(avatar.parts, avatar.accessories ?? []);
  return undefined;
}

// ---------- Kopen en bezitten ----------
export type ShopKind = 'accessoire' | 'outfit' | 'huisdier';
export interface ShopItem { id: string; title: string; kind: ShopKind; price?: number; level?: number }

/** Alle items die iets kosten of een level vragen. Alles wat hier niet staat, is gratis. */
export function shopItems(): ShopItem[] {
  return [
    ...ACCESSORIES.map((a) => ({ id: a.id, title: a.title, kind: 'accessoire' as const, price: a.price, level: a.level })),
    ...OUTFITS.map((o) => ({ id: o.id, title: o.title, kind: 'outfit' as const, price: o.price })),
    ...PETS.map((p) => ({ id: p.id, title: p.title, kind: 'huisdier' as const, price: p.price }))
  ];
}

/** Sleutel in de unlocks-store (zoals 3.1: acc-<id>). */
export const unlockKey = (id: string) => `acc-${id}`;

export type Ownership = { owned: true } | { owned: false; price: number } | { owned: false; level: number };

/** Mag het kind dit dragen? Gratis, level gehaald of eerder gekocht. */
export function ownership(item: { id: string; price?: number; level?: number }, level: number, unlocked: Iterable<string>): Ownership {
  const set = unlocked instanceof Set ? unlocked : new Set(unlocked);
  if (set.has(unlockKey(item.id))) return { owned: true };
  if (item.price) return { owned: false, price: item.price };
  if (item.level && level < item.level) return { owned: false, level: item.level };
  return { owned: true };
}

/** Accessoire aan- of uitdoen. Een nieuw accessoire op dezelfde plek vervangt het oude. */
export function toggleAccessory(look: AvatarLook, id: string): AvatarLook {
  const def = ACCESSORY_BY_ID[id];
  if (!def) return look;
  if (look.accessories.includes(id)) return { ...look, accessories: look.accessories.filter((a) => a !== id) };
  return { ...look, accessories: [...look.accessories.filter((a) => ACCESSORY_BY_ID[a]?.slot !== def.slot), id] };
}

/** De seizoenskleding van de maandwereld (JS-maand 0..11). */
export function seasonalOutfit(month: number): OutfitDef | undefined {
  return OUTFITS.find((o) => o.kind === 'seizoen' && o.month === month);
}

/** Korte beschrijving voor schermlezers. */
export function describeLook(l: AvatarLook): string {
  const hair = HAIR_STYLES.find((h) => h.id === l.hair)?.title.toLowerCase() ?? '';
  const outfit = l.outfit !== 'geen' ? OUTFIT_BY_ID[l.outfit]?.title.toLowerCase() : l.dress !== 'geen' ? DRESSES.find((d) => d.id === l.dress)?.title.toLowerCase() : TOPS.find((t) => t.id === l.top)?.title.toLowerCase();
  const pet = l.pet !== 'geen' ? `, met ${PET_BY_ID[l.pet]?.title.toLowerCase()}${l.petName ? ` ${l.petName}` : ''}` : '';
  return `${hair}, ${outfit}${pet}`;
}

export const ANIMATIONS: { id: AvatarAnimation; title: string }[] = [
  { id: 'zwaaien', title: 'Zwaaien' }, { id: 'wandelen', title: 'Wandelen' }, { id: 'springen', title: 'Springen' }, { id: 'dansen', title: 'Dansen' }, { id: 'juichen', title: 'Juichen' }
];
