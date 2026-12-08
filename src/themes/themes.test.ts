import { describe, expect, it } from 'vitest';
import { THEMES, contrast, themeColors } from './themes';

describe('thema’s', () => {
  it('heeft de 9 gevraagde werelden', () => {
    expect(THEMES.map((t) => t.id)).toEqual(['regenboog', 'vlinder', 'ruimte', 'dino', 'voetbal', 'oceaan', 'natuur', 'magie', 'geometrie']);
  });
  it.each(THEMES)('$name haalt WCAG AA-contrast', (t) => {
    expect(contrast(t.colors.ink, t.colors.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.colors.ink, t.colors.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.colors.primaryInk, t.colors.primary)).toBeGreaterThanOrEqual(4.5);
  });
  it.each(THEMES)('$name in donkere modus haalt WCAG AA-contrast', (t) => {
    const d = t.dark;
    expect(contrast(d.ink, d.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(d.ink, d.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(d.ink, d.soft)).toBeGreaterThanOrEqual(4.5); // zachte knoppen en vlakken
    expect(contrast(d.primaryInk, d.primary)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(d.primary, d.surface)).toBeGreaterThanOrEqual(3); // iconen, randen, voortgangsbalk
    expect(contrast(d.accent, d.surface)).toBeGreaterThanOrEqual(3); // focusring
    // echt donker: achtergrond duidelijk donkerder dan de tekst
    expect(contrast(d.bg, '#000000')).toBeLessThan(1.6);
  });
  it('hoog contrast heeft voorrang op donkere modus', () => {
    expect(themeColors('oceaan', { highContrast: true, darkMode: true }).bg).toBe('#ffffff');
    expect(themeColors('oceaan', { darkMode: true }).bg).toBe(THEMES.find((t) => t.id === 'oceaan')!.dark.bg);
    expect(themeColors('oceaan').bg).toBe(THEMES.find((t) => t.id === 'oceaan')!.colors.bg);
  });
});
