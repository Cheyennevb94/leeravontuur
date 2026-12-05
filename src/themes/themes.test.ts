import { describe, expect, it } from 'vitest';
import { THEMES, contrast } from './themes';

describe('thema’s', () => {
  it('heeft de 9 gevraagde werelden', () => {
    expect(THEMES.map((t) => t.id)).toEqual(['regenboog', 'vlinder', 'ruimte', 'dino', 'voetbal', 'oceaan', 'natuur', 'magie', 'geometrie']);
  });
  it.each(THEMES)('$name haalt WCAG AA-contrast', (t) => {
    expect(contrast(t.colors.ink, t.colors.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.colors.ink, t.colors.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.colors.primaryInk, t.colors.primary)).toBeGreaterThanOrEqual(4.5);
  });
});
