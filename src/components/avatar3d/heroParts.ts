// Gedeelde maten en kleurhulpjes van de 'Held'-avatar (upgrade december 2026).
// Zonder Three.js: ook de 2D-tekening (art/HeroFlat.tsx) gebruikt deze maten,
// zodat de 3D- en de lichte 2D-versie hetzelfde figuur tonen.
import { CLOTH_COLORS, OUTFIT_BY_ID, type AvatarLook, type HairStyle } from '../../domain/avatar';

/** Hoofd: halve breedte, halve hoogte, halve diepte (wereldeenheden). ±2,5 hoofden hoog (hoofd ±40 % van de hoogte): groot en vriendelijk, geen chibi (< 45 %). */
export const HEAD = { rx: 0.6, ry: 0.59, rz: 0.55 };
/** Schaal van haar- en hoedvormen t.o.v. het ontwerphoofd (rx 0,54). */
export const HF = HEAD.rx / 0.54;
export const NECK_Y = 1.7;
/** Middelpunt van het hoofd boven het nekscharnier. */
export const HEAD_C = 0.57;
/** Schaal van de hele hoofdgroep (hoofd, haar, hoeden): houdt het hoofd ±37 % van de hoogte. */
export const HEAD_S = 0.86;
/** Hoofd iets boven de schouders, zodat een halsje zichtbaar is. */
export const NECK_LIFT = 0.035;
export const HIP_Y = 0.92;
export const SHOULDER = { x: 0.36, y: 1.5 };
export const UPPER_ARM = 0.34;
export const FOREARM = 0.27;

/** Kleur lichter (dl > 0) of donkerder (dl < 0) maken, in HSL. */
export function shade(hex: string, dl: number, ds = 0): string {
  const n = parseInt(hex.slice(1), 16);
  let r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h /= 6;
  }
  const L = Math.min(1, Math.max(0, l + dl));
  const S = Math.min(1, Math.max(0, s + ds));
  const q = L < 0.5 ? L * (1 + S) : L + S - L * S;
  const p = 2 * L - q;
  const f = (t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  [r, g, b] = S === 0 ? [L, L, L] : [f(h + 1 / 3), f(h), f(h - 1 / 3)];
  return '#' + [r, g, b].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
}

/** Helderheid 0..1 (voor contrast van wenkbrauwen en omlijning). */
export function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
}

/** Wat het figuur draagt, als kleuren en vormen. Pyjama, kostuum en seizoenskleding vervangen de gewone kleren. */
export interface HeroClothes {
  top: string;
  topStyle: AvatarLook['top'];
  bottom: string;
  bottomStyle: AvatarLook['bottom'];
  dress: string | null;
  dressStyle: AvatarLook['dress'];
  jacket: string | null;
  jacketStyle: AvatarLook['jacket'];
  shoe: string;
  shoeStyle: AvatarLook['shoes'];
  accent: string;
  /** Extra's van een kostuum. */
  extra: CostumeExtra[];
  pattern: 'geen' | 'sterren' | 'strepen' | 'regenboog';
}
export type CostumeExtra = 'cape' | 'kroon' | 'tiara' | 'tovenaarshoed' | 'piratenhoed' | 'zonnehoed' | 'muts' | 'oren' | 'stekels' | 'embleem' | 'kraag' | 'rugzak' | 'medaille' | 'buikje';

const COSTUME: Record<string, { extra: CostumeExtra[]; dress?: boolean; bottom?: AvatarLook['bottom']; top?: AvatarLook['top']; pattern?: HeroClothes['pattern']; shoes?: AvatarLook['shoes'] }> = {
  'pyjama-sterren': { extra: [], top: 'langemouw', pattern: 'sterren', shoes: 'pantoffels' },
  'pyjama-strepen': { extra: [], top: 'langemouw', pattern: 'strepen', shoes: 'pantoffels' },
  'onesie-beer': { extra: ['oren', 'buikje'], top: 'hoodie', shoes: 'pantoffels' },
  avonturier: { extra: ['zonnehoed', 'rugzak'], top: 'blouse', bottom: 'kortebroek', shoes: 'laarzen' },
  sport: { extra: [], top: 'langemouw', pattern: 'strepen', shoes: 'sneakers' },
  prinses: { extra: ['tiara'], dress: true, shoes: 'ballerinas' },
  prins: { extra: ['kroon', 'cape'], top: 'blouse', shoes: 'laarzen' },
  ridder: { extra: ['embleem', 'cape'], top: 'trui', shoes: 'laarzen' },
  astronaut: { extra: ['kraag', 'rugzak', 'embleem'], top: 'langemouw', shoes: 'laarzen' },
  piraat: { extra: ['piratenhoed'], top: 'langemouw', pattern: 'strepen', bottom: 'kortebroek', shoes: 'laarzen' },
  tovenaar: { extra: ['tovenaarshoed', 'cape'], dress: true, pattern: 'sterren', shoes: 'ballerinas' },
  superheld: { extra: ['cape', 'embleem'], top: 'langemouw', bottom: 'legging', shoes: 'laarzen' },
  'seizoen-leerbos': { extra: ['cape'], top: 'trui', shoes: 'laarzen' },
  'seizoen-drakenland': { extra: ['stekels', 'oren'], top: 'hoodie', shoes: 'sneakers' },
  'seizoen-dinowereld': { extra: ['stekels', 'buikje'], top: 'hoodie', shoes: 'sneakers' },
  'seizoen-sneeuwrijk': { extra: ['muts'], top: 'trui', shoes: 'laarzen' },
  'seizoen-ruimte': { extra: ['embleem', 'kraag'], top: 'langemouw', shoes: 'sneakers' },
  'seizoen-kasteel': { extra: ['cape', 'kroon'], top: 'blouse', shoes: 'ballerinas' },
  'seizoen-safari': { extra: ['zonnehoed'], top: 'blouse', bottom: 'kortebroek', shoes: 'laarzen' },
  'seizoen-onderwater': { extra: [], top: 'langemouw', pattern: 'strepen', bottom: 'legging', shoes: 'sandalen' },
  'seizoen-wolkenrijk': { extra: [], top: 'trui', pattern: 'regenboog', shoes: 'sneakers' },
  'seizoen-kampioenen': { extra: ['medaille'], top: 'tshirt', pattern: 'strepen', bottom: 'kortebroek', shoes: 'sneakers' },
  'seizoen-schateiland': { extra: [], top: 'tshirt', bottom: 'kortebroek', shoes: 'sandalen' },
  'seizoen-vakantie': { extra: ['rugzak', 'zonnehoed'], top: 'tshirt', bottom: 'kortebroek', shoes: 'sneakers' }
};

export function heroClothes(look: AvatarLook): HeroClothes {
  const accentIdx = look.accColor ?? 2;
  const outfit = look.outfit !== 'geen' ? OUTFIT_BY_ID[look.outfit] : undefined;
  if (outfit) {
    const c = COSTUME[outfit.id] ?? { extra: [] };
    const [a, b, acc] = outfit.colors;
    return {
      top: a, topStyle: c.top ?? 'langemouw', bottom: b, bottomStyle: c.bottom ?? 'broek',
      dress: c.dress ? a : null, dressStyle: c.dress ? 'feestjurk' : 'geen',
      jacket: null, jacketStyle: 'geen',
      shoe: c.shoes === 'pantoffels' ? b : acc === '#ffd166' && c.shoes === 'ballerinas' ? acc : shade(b === '#ffffff' || b === '#f9f7f3' ? a : b, -0.08),
      shoeStyle: c.shoes ?? 'sneakers', accent: acc, extra: c.extra, pattern: c.pattern ?? 'geen'
    };
  }
  return {
    top: CLOTH_COLORS[look.topColor].hex, topStyle: look.top,
    bottom: CLOTH_COLORS[look.bottomColor].hex, bottomStyle: look.bottom,
    dress: look.dress !== 'geen' ? CLOTH_COLORS[look.dressColor].hex : null, dressStyle: look.dress,
    jacket: look.jacket !== 'geen' ? CLOTH_COLORS[look.jacketColor].hex : null, jacketStyle: look.jacket,
    shoe: CLOTH_COLORS[look.shoeColor].hex, shoeStyle: look.shoes,
    accent: CLOTH_COLORS[accentIdx]?.hex ?? '#ffd166', extra: [], pattern: 'geen'
  };
}

/** Hoe hoog en breed het haar is (voor hoeden en kadrering). Relatief t.o.v. de hoofdmaten. */
export function hairVolume(h: HairStyle): { top: number; side: number } {
  switch (h) {
    case 'afro': return { top: 1.34, side: 1.36 };
    case 'krullen': return { top: 1.14, side: 1.16 };
    case 'heelkort': return { top: 1.03, side: 1.03 };
    case 'stekels': return { top: 1.06, side: 1.05 };
    case 'hoofddoek-wikkel': return { top: 1.12, side: 1.08 };
    default: return { top: 1.07, side: 1.07 };
  }
}


/** Haarlijn: front(x) = hoogte van de haarlijn vooraan (op de eenheidsbol), nape = achteraan, thick = dikte t.o.v. het hoofd. */
export interface HairCap { front: (x: number) => number; nape: number; thick: number; soft: number; bump?: number; freq?: number; strands?: number }

export function capSpec(h: HairStyle, len: AvatarLook['hairLength']): HairCap | null {
  const nape = len === 'kort' ? -0.42 : len === 'lang' ? -0.62 : -0.52;
  switch (h) {
    case 'kort': return { front: (x) => 0.46 - 0.16 * x + 0.035 * Math.cos(x * 16), nape: -0.4, thick: 1.07, soft: 0.07, strands: 0.006 };
    case 'heelkort': return { front: (x) => 0.55 - 0.05 * Math.abs(x), nape: -0.3, thick: 1.03, soft: 0.04 };
    case 'stekels': return { front: (x) => 0.5 + 0.04 * Math.cos(x * 20), nape: -0.35, thick: 1.06, soft: 0.05 };
    case 'lang': return { front: (x) => 0.5 - 0.1 * Math.abs(x) + 0.05 * Math.exp(-(x * x) / 0.004), nape, thick: 1.07, soft: 0.06, strands: 0.007 };
    case 'krullen': return { front: (x) => 0.44 + 0.04 * Math.cos(x * 18), nape, thick: 1.13, soft: 0.07, bump: 0.028, freq: 21 };
    case 'afro': return { front: (x) => 0.44 + 0.03 * Math.cos(x * 12), nape: -0.25, thick: 1.32, soft: 0.1, bump: 0.022, freq: 26 };
    case 'paardenstaart': return { front: (x) => 0.52 - 0.04 * Math.abs(x), nape: -0.3, thick: 1.06, soft: 0.05, strands: 0.006 };
    case 'staartjes': return { front: (x) => 0.48 - 0.06 * Math.abs(x) + 0.05 * Math.exp(-(x * x) / 0.004), nape: -0.3, thick: 1.06, soft: 0.05, strands: 0.006 };
    case 'knot': return { front: (x) => 0.53 - 0.04 * Math.abs(x), nape: -0.3, thick: 1.06, soft: 0.05, strands: 0.006 };
    case 'vlechten': return { front: (x) => 0.5 - 0.06 * Math.abs(x) + 0.05 * Math.exp(-(x * x) / 0.004), nape: -0.35, thick: 1.06, soft: 0.05, strands: 0.006 };
    default: return null;
  }
}

