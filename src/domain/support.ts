// Persoonlijke leerondersteuning (Deel 4, 8/12/2026).
// Hulpmiddelen per kind, allemaal standaard UIT, zonder diagnose. De app stelt
// nooit een diagnose en toont nooit een label zoals "dyslexie" bij een kind:
// enkel "leesondersteuning", "rekenhulp", ... (zie PRIVACY.md: gevoelig gegeven).
// Optioneel profielveld: oude profielen krijgen de standaard via sanitizeSupport
// (geen profielmigratie nodig).

export type SupportFont = 'standaard' | 'arial' | 'verdana' | 'opendyslexic';
export type ReadingBackground = 'standaard' | 'creme' | 'geel' | 'blauw' | 'groen' | 'grijs';
export type ReadingFocus = 'uit' | 'woord' | 'zin' | 'regel' | 'alinea';
export type InputMethod = 'toetsenbord' | 'touch' | 'pen' | 'spraak' | 'handmatig';
/** 0 = gewoon, 1 = iets meer, 2 = veel meer (lettergrootte: tot 3). */
export type Step = 0 | 1 | 2;

export interface ReadingSupport {
  font: SupportFont;
  size: 0 | 1 | 2 | 3;
  letterSpacing: Step;
  wordSpacing: Step;
  lineHeight: Step;
  background: ReadingBackground;
  ruler: boolean;
  focus: ReadingFocus;
  /** Voorlezen met markering van woord of zin. */
  readAloud: boolean;
  /** 0,5 – 1,3 (zoals de voorleesstem). */
  rate: number;
  syllables: boolean;
  soundGroups: boolean;
  tapWords: boolean;
  /**
   * Voorleesstem voor dit kind (voiceURI van het toestel). Leeg = automatisch
   * (lokale nl-BE-stem, anders nl-NL; zie speech/tts.ts). Een stem die op dit
   * toestel niet bestaat, valt vanzelf terug op de automatische keuze.
   */
  voiceURI?: string;
}
export interface MathSupport { numberLine: boolean; blocks: boolean; timesTables: boolean; fractions: boolean; clock: boolean; money: boolean; stepByStep: boolean }
export interface FocusSupport {
  oneAtATime: boolean; lessDistraction: boolean; shortExercises: boolean; movementBreaks: boolean;
  /** Korte opdrachten: eerst één korte zin, de rest achter "Meer uitleg". */
  shortInstructions: boolean;
  /** Visuele steun: prenten en rekenhulp meteen zichtbaar in oefensessies, grotere pictogrammen. */
  visualSupport: boolean;
}
/** Minder bewegingen zit in a11y.reducedMotion (bestaande instelling); de schakelaar hier past die aan. */
export interface SensorySupport { calmScreen: boolean; soundOff: boolean; calmTheme: boolean; prefer2D: boolean }
export interface WritingSupport { inputOrder: InputMethod[] }
export interface ComfortSupport { noTimers: boolean; pauseButton: boolean; positiveFeedback: boolean; shorterSessions: boolean }

export interface SupportSettings {
  v: 1;
  reading: ReadingSupport;
  math: MathSupport;
  focus: FocusSupport;
  sensory: SensorySupport;
  writing: WritingSupport;
  comfort: ComfortSupport;
}

export const FONTS: SupportFont[] = ['standaard', 'arial', 'verdana', 'opendyslexic'];
export const BACKGROUNDS: ReadingBackground[] = ['standaard', 'creme', 'geel', 'blauw', 'groen', 'grijs'];
export const FOCUS_MODES: ReadingFocus[] = ['uit', 'woord', 'zin', 'regel', 'alinea'];
export const INPUT_METHODS: InputMethod[] = ['toetsenbord', 'touch', 'pen', 'spraak', 'handmatig'];
export const RATE_MIN = 0.5;
export const RATE_MAX = 1.3;

/**
 * Rustige leesachtergronden met donkere tekst #1f2350 (contrast getest in
 * support.test.ts: minstens 4,5:1, AA). 'standaard' = achtergrond van het thema.
 */
export const BACKGROUND_COLORS: Record<Exclude<ReadingBackground, 'standaard'>, string> = {
  creme: '#fbf6e9',
  geel: '#fdf6c9',
  blauw: '#e4eefb',
  groen: '#e5f4e6',
  grijs: '#eeeeee'
};
export const READING_INK = '#1f2350';

export function defaultSupport(): SupportSettings {
  return {
    v: 1,
    reading: { font: 'standaard', size: 0, letterSpacing: 0, wordSpacing: 0, lineHeight: 0, background: 'standaard', ruler: false, focus: 'uit', readAloud: false, rate: 0.85, syllables: false, soundGroups: false, tapWords: false },
    math: { numberLine: false, blocks: false, timesTables: false, fractions: false, clock: false, money: false, stepByStep: false },
    focus: { oneAtATime: false, lessDistraction: false, shortExercises: false, movementBreaks: false, shortInstructions: false, visualSupport: false },
    sensory: { calmScreen: false, soundOff: false, calmTheme: false, prefer2D: false },
    writing: { inputOrder: [...INPUT_METHODS] },
    comfort: { noTimers: false, pauseButton: false, positiveFeedback: false, shorterSessions: false }
  };
}

const obj = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {});
const bool = (x: unknown, d: boolean) => (typeof x === 'boolean' ? x : d);
const oneOf = <T,>(x: unknown, list: readonly T[], d: T): T => (list.includes(x as T) ? (x as T) : d);
const step = <T extends number>(x: unknown, max: T, d: T): T => (Number.isInteger(x) && (x as number) >= 0 && (x as number) <= max ? (x as T) : d);
function bools<T extends object>(raw: unknown, d: T): T {
  const r = obj(raw);
  const out = { ...d } as Record<string, unknown>;
  for (const k of Object.keys(d)) out[k] = bool(r[k], (d as Record<string, boolean>)[k]);
  return out as T;
}

/**
 * Strikte validatie: elk onbekend of ongeldig veld → standaardwaarde, onbekende
 * sleutels vallen weg. Gebruikt in sanitizeProfile (back-up, sync, opslag).
 */
export function sanitizeSupport(raw: unknown): SupportSettings {
  const d = defaultSupport();
  const r = obj(raw);
  const rd = obj(r.reading);
  const rate = typeof rd.rate === 'number' && Number.isFinite(rd.rate) ? Math.round(Math.min(RATE_MAX, Math.max(RATE_MIN, rd.rate)) * 100) / 100 : d.reading.rate;
  const order = Array.isArray(obj(r.writing).inputOrder) ? (obj(r.writing).inputOrder as unknown[]) : [];
  const seen = [...new Set(order.filter((m): m is InputMethod => INPUT_METHODS.includes(m as InputMethod)))];
  return {
    v: 1,
    reading: {
      font: oneOf(rd.font, FONTS, d.reading.font),
      size: step(rd.size, 3, 0),
      letterSpacing: step(rd.letterSpacing, 2, 0),
      wordSpacing: step(rd.wordSpacing, 2, 0),
      lineHeight: step(rd.lineHeight, 2, 0),
      background: oneOf(rd.background, BACKGROUNDS, d.reading.background),
      ruler: bool(rd.ruler, false),
      focus: oneOf(rd.focus, FOCUS_MODES, d.reading.focus),
      readAloud: bool(rd.readAloud, false),
      rate,
      syllables: bool(rd.syllables, false),
      soundGroups: bool(rd.soundGroups, false),
      tapWords: bool(rd.tapWords, false),
      ...(typeof rd.voiceURI === 'string' && rd.voiceURI.length > 0 && rd.voiceURI.length < 300 ? { voiceURI: rd.voiceURI } : {})
    },
    math: bools(r.math, d.math),
    focus: bools(r.focus, d.focus),
    sensory: bools(r.sensory, d.sensory),
    writing: { inputOrder: [...seen, ...INPUT_METHODS.filter((m) => !seen.includes(m))] },
    comfort: bools(r.comfort, d.comfort)
  };
}

/** Staat er minstens één leeshulp aan? (dan verschijnt de knop "Rustig lezen") */
export function readingActive(r: ReadingSupport): boolean {
  const d = defaultSupport().reading;
  return (Object.keys(d) as (keyof ReadingSupport)[]).some((k) => k !== 'rate' && k !== 'voiceURI' && r[k] !== d[k]);
}

/**
 * Korte opdracht: de eerste zin (of de eerste 90 tekens, op een woordgrens).
 * `rest` is wat achter "Meer uitleg" komt (leeg als de tekst al kort is).
 */
export function shortInstruction(text: string, max = 90): { short: string; rest: string } {
  const t = text.replace(/\s+/g, ' ').trim();
  const m = /^(.+?[.!?…])(\s|$)/.exec(t);
  let short = m ? m[1] : t;
  if (short.length > max) {
    const cut = short.lastIndexOf(' ', max);
    short = `${short.slice(0, cut > 20 ? cut : max).replace(/[,;:]$/, '')}…`;
  }
  const rest = t.startsWith(short) ? t.slice(short.length).trim() : t;
  return { short, rest: short.endsWith('…') ? t : rest };
}

/** Korte, neutrale namen van hulpmiddelen die bij een poging geregistreerd worden. */
export type SupportUse = 'lettertype' | 'grotere-letters' | 'afstand' | 'achtergrond' | 'leesliniaal' | 'focus' | 'lettergrepen' | 'klankgroepen' | 'voorgelezen' | 'zelf-gelezen' | 'woord-uitleg' | 'rustig-lezen' | 'rekenhulp' | 'beweegpauze';

/** Ondersteuning die op dit moment actief is door de instellingen (niet door een tik). */
export function activeSupportUses(s: SupportSettings | undefined, calmReading = false): SupportUse[] {
  if (!s) return calmReading ? ['rustig-lezen'] : [];
  const r = s.reading;
  const out: SupportUse[] = [];
  if (r.font !== 'standaard') out.push('lettertype');
  if (r.size > 0) out.push('grotere-letters');
  if (r.letterSpacing || r.wordSpacing || r.lineHeight) out.push('afstand');
  if (r.background !== 'standaard') out.push('achtergrond');
  if (r.ruler) out.push('leesliniaal');
  if (r.focus !== 'uit') out.push('focus');
  if (r.syllables) out.push('lettergrepen');
  if (r.soundGroups) out.push('klankgroepen');
  if (calmReading) out.push('rustig-lezen');
  return out;
}

export const SUPPORT_USE_LABEL: Record<SupportUse, string> = {
  lettertype: 'ander lettertype', 'grotere-letters': 'grotere letters', afstand: 'meer ruimte tussen letters of regels', achtergrond: 'rustige achtergrond',
  leesliniaal: 'leesliniaal', focus: 'focus op tekstdeel', lettergrepen: 'lettergrepen', klankgroepen: 'klankgroepen', voorgelezen: 'voorgelezen',
  'zelf-gelezen': 'zelf gelezen', 'woord-uitleg': 'woord aangetikt', 'rustig-lezen': 'rustig lezen', rekenhulp: 'rekenhulp (prent of stappen)', beweegpauze: 'beweegpauze'
};

/** Staat er minstens één rekenhulp aan? */
export function mathActive(m: MathSupport): boolean {
  return Object.values(m).some(Boolean);
}

/** CSS-lettertypefamilie per keuze. Arial en Verdana vallen terug op een schreefloos lettertype als het toestel ze niet heeft. */
export const FONT_STACK: Record<SupportFont, string> = {
  standaard: "var(--font-sans)",
  arial: "Arial, 'Helvetica Neue', Helvetica, 'Liberation Sans', sans-serif",
  verdana: "Verdana, 'DejaVu Sans', Geneva, sans-serif",
  opendyslexic: "'OpenDyslexic', var(--font-sans)"
};

/** CSS-variabelen voor de leesmodus (op <html> of op een los voorbeeldblok). */
export function readingVars(r: ReadingSupport): Record<string, string> {
  return {
    '--rd-font': FONT_STACK[r.font],
    '--rd-letter': `${LETTER_EM[r.letterSpacing]}em`,
    '--rd-word': `${WORD_EM[r.wordSpacing]}em`,
    '--rd-line': String(LINE_HEIGHT[r.lineHeight]),
    '--rd-scale': String(SIZE_PCT[r.size] / 100)
  };
}

/** Lettergrootte in procent per stap. */
export const SIZE_PCT = [100, 115, 130, 150] as const;
export const LETTER_EM = [0, 0.05, 0.12] as const;
export const WORD_EM = [0, 0.16, 0.35] as const;
export const LINE_HEIGHT = [1.5, 1.8, 2.1] as const;

/** Relatieve luminantie en contrast (WCAG 2.x), voor tests en de oudertab. */
export function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const n = hex.replace('#', '');
    const c = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
