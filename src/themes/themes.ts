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
  pattern: 'dots' | 'waves' | 'stars' | 'leaves' | 'geo' | 'scales' | 'field' | 'sparkle' | 'rainbow';
}

// Contrast primary/primaryInk en ink/bg is minstens 4.5:1 (getest in themes.test.ts).
export const THEMES: Theme[] = [
  { id: 'regenboog', name: 'Regenboogwereld', emoji: '🌈', motifs: ['🌈', '☁️', '⭐'], pattern: 'rainbow', colors: { bg: '#f4f6ff', surface: '#ffffff', ink: '#1f2350', primary: '#4338ca', primaryInk: '#ffffff', accent: '#f59e0b', soft: '#e0e7ff' } },
  { id: 'vlinder', name: 'Vlinderwereld', emoji: '🦋', motifs: ['🦋', '🌸', '🌼'], pattern: 'dots', colors: { bg: '#fdf4ff', surface: '#ffffff', ink: '#3b0a45', primary: '#a21caf', primaryInk: '#ffffff', accent: '#0ea5e9', soft: '#fae8ff' } },
  { id: 'ruimte', name: 'Ruimtewereld', emoji: '🚀', motifs: ['🚀', '🪐', '✨'], pattern: 'stars', colors: { bg: '#0f1736', surface: '#1b2550', ink: '#f1f5ff', primary: '#fbbf24', primaryInk: '#1a1300', accent: '#38bdf8', soft: '#26326a' } },
  { id: 'dino', name: 'Dinosauruswereld', emoji: '🦕', motifs: ['🦕', '🦖', '🌋'], pattern: 'leaves', colors: { bg: '#f3f8ee', surface: '#ffffff', ink: '#1d2f12', primary: '#3f6212', primaryInk: '#ffffff', accent: '#ea580c', soft: '#e3eed6' } },
  { id: 'voetbal', name: 'Voetbalwereld', emoji: '⚽', motifs: ['⚽', '🥅', '🏆'], pattern: 'field', colors: { bg: '#effaf3', surface: '#ffffff', ink: '#0f2a1a', primary: '#15803d', primaryInk: '#ffffff', accent: '#ca8a04', soft: '#d6f2e0' } },
  { id: 'oceaan', name: 'Oceaanwereld', emoji: '🐠', motifs: ['🐠', '🐙', '🫧'], pattern: 'waves', colors: { bg: '#ecf8fb', surface: '#ffffff', ink: '#082f3a', primary: '#0e7490', primaryInk: '#ffffff', accent: '#f97316', soft: '#cdeef5' } },
  { id: 'natuur', name: 'Natuurwereld', emoji: '🌳', motifs: ['🌳', '🍄', '🐿️'], pattern: 'leaves', colors: { bg: '#f7f5ec', surface: '#ffffff', ink: '#2a2410', primary: '#4d6b1f', primaryInk: '#ffffff', accent: '#b45309', soft: '#ebe7d2' } },
  { id: 'magie', name: 'Magische wereld', emoji: '🦄', motifs: ['🦄', '🪄', '🔮'], pattern: 'sparkle', colors: { bg: '#f6f2ff', surface: '#ffffff', ink: '#2b1550', primary: '#6d28d9', primaryInk: '#ffffff', accent: '#db2777', soft: '#ede4ff' } },
  { id: 'geometrie', name: 'Geometrische patronen', emoji: '✴️', motifs: ['✴️', '🔷', '🌙'], pattern: 'geo', colors: { bg: '#f2f7f6', surface: '#ffffff', ink: '#0c2b2a', primary: '#0f6e6a', primaryInk: '#ffffff', accent: '#b8860b', soft: '#d9ebe8' } }
];

export const getTheme = (id: ThemeId): Theme => THEMES.find((t) => t.id === id) ?? THEMES[0];

const HIGH_CONTRAST = { bg: '#ffffff', surface: '#ffffff', ink: '#000000', primary: '#000000', primaryInk: '#ffffff', accent: '#0033cc', soft: '#f0f0f0' };

/** Zet CSS-variabelen op <html>. */
export function applyTheme(id: ThemeId, opts: { highContrast?: boolean; largeText?: boolean; reducedMotion?: boolean } = {}) {
  const t = getTheme(id);
  const c = opts.highContrast ? HIGH_CONTRAST : t.colors;
  const root = document.documentElement;
  for (const [k, v] of Object.entries(c)) root.style.setProperty(`--c-${k}`, v);
  root.dataset.theme = t.id;
  root.dataset.pattern = opts.highContrast ? 'none' : t.pattern;
  root.dataset.largeText = opts.largeText ? 'true' : 'false';
  root.dataset.reducedMotion = opts.reducedMotion ? 'true' : 'false';
  root.dataset.highContrast = opts.highContrast ? 'true' : 'false';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', c.primary);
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
