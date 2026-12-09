import { describe, expect, it } from 'vitest';
import {
  activeSupportUses, BACKGROUND_COLORS, contrast, defaultSupport, mathActive, READING_INK, readingActive, readingVars, sanitizeSupport, SUPPORT_USE_LABEL
} from './support';

describe('persoonlijke leerondersteuning: instellingen', () => {
  it('alles staat standaard uit', () => {
    const d = defaultSupport();
    expect(readingActive(d.reading)).toBe(false);
    expect(mathActive(d.math)).toBe(false);
    expect(Object.values(d.focus).some(Boolean)).toBe(false);
    expect(Object.values(d.sensory).some(Boolean)).toBe(false);
    expect(activeSupportUses(d)).toEqual([]);
  });

  it('oude profielen zonder veld krijgen de standaard (geen migratie nodig)', () => {
    expect(sanitizeSupport(undefined)).toEqual(defaultSupport());
    expect(sanitizeSupport(null)).toEqual(defaultSupport());
    expect(sanitizeSupport('dyslexie')).toEqual(defaultSupport());
    expect(sanitizeSupport([1, 2])).toEqual(defaultSupport());
  });

  it('valideert streng: ongeldige waarden → standaard, onbekende sleutels weg', () => {
    const s = sanitizeSupport({
      v: 9, diagnose: 'x', label: 'dyslexie',
      reading: { font: 'comic-sans', size: 7, letterSpacing: -1, wordSpacing: 1.5, lineHeight: '2', background: '#000', ruler: 'ja', focus: 'zin', readAloud: true, rate: 99, syllables: 1, soundGroups: true, tapWords: true, extra: 1 },
      math: { numberLine: true, blocks: 'true', hack: true },
      focus: { oneAtATime: true },
      sensory: { prefer2D: true, soundOff: 0 },
      writing: { inputOrder: ['pen', 'pen', 'laser', 'spraak'] },
      comfort: { pauseButton: true }
    });
    expect(s.v).toBe(1);
    expect(s).not.toHaveProperty('diagnose');
    expect(s).not.toHaveProperty('label');
    expect(s.reading).toEqual({ ...defaultSupport().reading, focus: 'zin', readAloud: true, rate: 1.3, soundGroups: true, tapWords: true });
    expect(s.reading).not.toHaveProperty('extra');
    expect(s.math).toEqual({ ...defaultSupport().math, numberLine: true });
    expect(s.math).not.toHaveProperty('hack');
    expect(s.focus.oneAtATime).toBe(true);
    expect(s.sensory).toEqual({ ...defaultSupport().sensory, prefer2D: true });
    expect(s.writing.inputOrder).toEqual(['pen', 'spraak', 'toetsenbord', 'touch', 'handmatig']);
    expect(s.comfort.pauseButton).toBe(true);
    expect(sanitizeSupport({ reading: { rate: 0.1 } }).reading.rate).toBe(0.5);
    expect(sanitizeSupport({ reading: { rate: Number.NaN } }).reading.rate).toBe(0.85);
  });

  it('sanitize is idempotent', () => {
    const s = sanitizeSupport({ reading: { font: 'opendyslexic', size: 2, background: 'creme' }, math: { clock: true } });
    expect(sanitizeSupport(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });

  it('rustige leesachtergronden halen AA-contrast (4,5:1) met de leesinkt', () => {
    for (const [name, bg] of Object.entries(BACKGROUND_COLORS)) {
      expect(contrast(READING_INK, bg), name).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('registreert actieve hulp met neutrale namen (nooit een diagnose)', () => {
    const s = sanitizeSupport({ reading: { font: 'opendyslexic', size: 1, lineHeight: 2, ruler: true, syllables: true } });
    expect(readingActive(s.reading)).toBe(true);
    expect(activeSupportUses(s, true)).toEqual(['lettertype', 'grotere-letters', 'afstand', 'leesliniaal', 'lettergrepen', 'rustig-lezen']);
    for (const label of Object.values(SUPPORT_USE_LABEL)) expect(label.toLowerCase()).not.toMatch(/dyslex|dyscalc|adhd|stoornis|diagnose/);
  });

  it('CSS-variabelen volgen de stappen', () => {
    const v = readingVars(sanitizeSupport({ reading: { font: 'opendyslexic', size: 3, letterSpacing: 2, wordSpacing: 1, lineHeight: 1 } }).reading);
    expect(v['--rd-font']).toContain('OpenDyslexic');
    expect(v['--rd-scale']).toBe('1.5');
    expect(v['--rd-letter']).toBe('0.12em');
    expect(v['--rd-word']).toBe('0.16em');
    expect(v['--rd-line']).toBe('1.8');
  });
});
