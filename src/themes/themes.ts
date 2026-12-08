import type { ThemeId } from '../domain/types';

export interface Theme {
  id: ThemeId;
  name: string;
  emoji: string;
  /** Decoratieve figuren voor de achtergrond en badges. */
  motifs: string[];
  colors: {
    bg: string; // achtergrond
    surface: string; // kaarten
    ink: string; // tekst
    primary: string; // knoppen
    primaryInk: string; // tekst op knoppen
    accent: string; // beloningen, highlights
    soft: string; // zachte vlakken
  };
  /** Donkere modus: warme, gedempte variant van dezelfde wereld (AA-contrast getest). */
  dark: Theme['colors'];
  pattern: 'dots' | 'waves' | 'stars' | 'leaves' | 'geo' | 'scales' | 'field' | 'sparkle' | 'rainbow';
}

// Contrast primary/primaryInk en ink/bg is minstens 4.5:1 (getest in themes.test.ts).
export const THEMES: Theme[] = [
  { id: 'regenboog', name: 'Regenboogwereld', emoji: '🌈', motifs: ['🌈', '☁️', '⭐'], pattern: 'rainbow', colors: { bg: '#f4f6ff', surface: '#ffffff', ink: '#1f2350', primary: '#4338ca', primaryInk: '#ffffff', accent: '#f59e0b', soft: '#e0e7ff' }, dark: { bg: '#1a1729', surface: '#25213a', ink: '#f6f2ff', primary: '#a5b4fc', primaryInk: '#15133a', accent: '#fbbf24', soft: '#332d50' } },
  { id: 'vlinder', name: 'Vlinderwereld', emoji: '🦋', motifs: ['🦋', '🌸', '🌼'], pattern: 'dots', colors: { bg: '#fdf4ff', surface: '#ffffff', ink: '#3b0a45', primary: '#a21caf', primaryInk: '#ffffff', accent: '#0ea5e9', soft: '#fae8ff' }, dark: { bg: '#1f1422', surface: '#2c1d31', ink: '#fdf0ff', primary: '#f0abfc', primaryInk: '#2e0a35', accent: '#7dd3fc', soft: '#3d2843' } },
  { id: 'ruimte', name: 'Ruimtewereld', emoji: '🚀', motifs: ['🚀', '🪐', '✨'], pattern: 'stars', colors: { bg: '#0f1736', surface: '#1b2550', ink: '#f1f5ff', primary: '#fbbf24', primaryInk: '#1a1300', accent: '#38bdf8', soft: '#26326a' }, dark: { bg: '#0c1124', surface: '#161e3e', ink: '#f1f5ff', primary: '#fbbf24', primaryInk: '#1a1300', accent: '#38bdf8', soft: '#222c58' } },
  { id: 'dino', name: 'Dinosauruswereld', emoji: '🦕', motifs: ['🦕', '🦖', '🌋'], pattern: 'leaves', colors: { bg: '#f3f8ee', surface: '#ffffff', ink: '#1d2f12', primary: '#3f6212', primaryInk: '#ffffff', accent: '#ea580c', soft: '#e3eed6' }, dark: { bg: '#18190f', surface: '#232619', ink: '#f2f5e6', primary: '#bef264', primaryInk: '#1a2a08', accent: '#fb923c', soft: '#313623' } },
  { id: 'voetbal', name: 'Voetbalwereld', emoji: '⚽', motifs: ['⚽', '🥅', '🏆'], pattern: 'field', colors: { bg: '#effaf3', surface: '#ffffff', ink: '#0f2a1a', primary: '#15803d', primaryInk: '#ffffff', accent: '#ca8a04', soft: '#d6f2e0' }, dark: { bg: '#111a14', surface: '#1a271e', ink: '#ebf8ef', primary: '#6ee7a0', primaryInk: '#052e16', accent: '#facc15', soft: '#25392b' } },
  { id: 'oceaan', name: 'Oceaanwereld', emoji: '🐠', motifs: ['🐠', '🐙', '🫧'], pattern: 'waves', colors: { bg: '#ecf8fb', surface: '#ffffff', ink: '#082f3a', primary: '#0e7490', primaryInk: '#ffffff', accent: '#f97316', soft: '#cdeef5' }, dark: { bg: '#0f1a1f', surface: '#17272e', ink: '#e8f6fa', primary: '#67e8f9', primaryInk: '#083344', accent: '#fdba74', soft: '#21363f' } },
  { id: 'natuur', name: 'Natuurwereld', emoji: '🌳', motifs: ['🌳', '🍄', '🐿️'], pattern: 'leaves', colors: { bg: '#f7f5ec', surface: '#ffffff', ink: '#2a2410', primary: '#4d6b1f', primaryInk: '#ffffff', accent: '#b45309', soft: '#ebe7d2' }, dark: { bg: '#1c1811', surface: '#28231a', ink: '#f7f1e1', primary: '#c9dc8e', primaryInk: '#1f2a0a', accent: '#f5a524', soft: '#393224' } },
  { id: 'magie', name: 'Magische wereld', emoji: '🦄', motifs: ['🦄', '🪄', '🔮'], pattern: 'sparkle', colors: { bg: '#f6f2ff', surface: '#ffffff', ink: '#2b1550', primary: '#6d28d9', primaryInk: '#ffffff', accent: '#db2777', soft: '#ede4ff' }, dark: { bg: '#1c1426', surface: '#281e36', ink: '#f5efff', primary: '#c4b5fd', primaryInk: '#24104a', accent: '#f9a8d4', soft: '#372a4c' } },
  { id: 'geometrie', name: 'Geometrische patronen', emoji: '✴️', motifs: ['✴️', '🔷', '🌙'], pattern: 'geo', colors: { bg: '#f2f7f6', surface: '#ffffff', ink: '#0c2b2a', primary: '#0f6e6a', primaryInk: '#ffffff', accent: '#b8860b', soft: '#d9ebe8' }, dark: { bg: '#101b1a', surface: '#182927', ink: '#e8f5f3', primary: '#5eead4', primaryInk: '#042f2e', accent: '#e8c25a', soft: '#223a37' } }
];

export const getTheme = (id: ThemeId): Theme => THEMES.find((t) => t.id === id) ?? THEMES[0];

const HIGH_CONTRAST = { bg: '#ffffff', surface: '#ffffff', ink: '#000000', primary: '#000000', primaryInk: '#ffffff', accent: '#0033cc', soft: '#f0f0f0' };

/** Kleuren die echt gebruikt worden: hoog contrast heeft voorrang op donkere modus. */
export function themeColors(id: ThemeId, opts: { highContrast?: boolean; darkMode?: boolean } = {}): Theme['colors'] {
  const t = getTheme(id);
  return opts.highContrast ? HIGH_CONTRAST : opts.darkMode ? t.dark : t.colors;
}

/** Zet CSS-variabelen op <html>. Donkere modus enkel als expliciete keuze (geen prefers-color-scheme: voorspelbaar voor kinderen). */
export function applyTheme(id: ThemeId, opts: { highContrast?: boolean; largeText?: boolean; reducedMotion?: boolean; darkMode?: boolean } = {}) {
  const t = getTheme(id);
  const c = themeColors(id, opts);
  const dark = !!opts.darkMode && !opts.highContrast;
  const root = document.documentElement;
  for (const [k, v] of Object.entries(c)) root.style.setProperty(`--c-${k}`, v);
  root.dataset.theme = t.id;
  root.dataset.pattern = opts.highContrast ? 'none' : t.pattern;
  root.dataset.largeText = opts.largeText ? 'true' : 'false';
  root.dataset.reducedMotion = opts.reducedMotion ? 'true' : 'false';
  root.dataset.highContrast = opts.highContrast ? 'true' : 'false';
  root.dataset.dark = dark ? 'true' : 'false';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? c.bg : c.primary);
}

// WCAG-contrast
function lum(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}
export function contrast(a: string, b: string) {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
