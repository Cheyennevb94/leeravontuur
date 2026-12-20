import { describe, expect, it } from 'vitest';
import { defaultSupport, readingActive, sanitizeSupport, shortInstruction } from './support';
import { applySupportToRoot, childVoiceFrom } from '../support/SupportLayer';

describe('leesinstellingen per kind (dyslexievriendelijk)', () => {
  it('nieuwe keuzes staan standaard uit; oude profielen krijgen ze via sanitizeSupport', () => {
    const d = defaultSupport();
    expect(d.focus.shortInstructions).toBe(false);
    expect(d.focus.visualSupport).toBe(false);
    expect(d.reading.voiceURI).toBeUndefined();
    const old = sanitizeSupport({ v: 1, reading: { font: 'opendyslexic' }, focus: { oneAtATime: true } });
    expect(old.focus).toMatchObject({ oneAtATime: true, shortInstructions: false, visualSupport: false });
  });
  it('stemkeuze wordt gevalideerd en zet de leesmodus niet aan', () => {
    expect(sanitizeSupport({ reading: { voiceURI: 'nl-be-x-bec-local' } }).reading.voiceURI).toBe('nl-be-x-bec-local');
    expect(sanitizeSupport({ reading: { voiceURI: 42 } }).reading).not.toHaveProperty('voiceURI');
    expect(sanitizeSupport({ reading: { voiceURI: 'x'.repeat(400) } }).reading).not.toHaveProperty('voiceURI');
    expect(readingActive(sanitizeSupport({ reading: { voiceURI: 'abc' } }).reading)).toBe(false);
  });
  it('stem en snelheid van het kind: snelheid enkel als de ouder ze veranderde', () => {
    const s = defaultSupport();
    expect(childVoiceFrom(null)).toBeNull();
    expect(childVoiceFrom(s)).toBeNull();
    expect(childVoiceFrom({ ...s, reading: { ...s.reading, voiceURI: 'v1' } })).toEqual({ voiceURI: 'v1', rate: undefined });
    expect(childVoiceFrom({ ...s, reading: { ...s.reading, rate: 0.6 } })).toEqual({ voiceURI: undefined, rate: 0.6 });
  });
  it('korte opdrachten: eerste zin, de rest achter "Meer uitleg"', () => {
    expect(shortInstruction('Tel rustig. Wijs elk ding één keer aan.')).toEqual({ short: 'Tel rustig.', rest: 'Wijs elk ding één keer aan.' });
    expect(shortInstruction('Kort.')).toEqual({ short: 'Kort.', rest: '' });
    const long = shortInstruction('Een heel lange zin zonder punt die maar doorgaat en doorgaat over tientallen en eenheden en nog veel meer dingen');
    expect(long.short.endsWith('…')).toBe(true);
    expect(long.short.length).toBeLessThanOrEqual(91);
    expect(long.rest.length).toBeGreaterThan(0);
  });
  it('korte opdrachten en visuele steun komen als attribuut op <html>', () => {
    const root = document.createElement('html');
    const s = defaultSupport();
    applySupportToRoot({ ...s, focus: { ...s.focus, shortInstructions: true, visualSupport: true } }, false, root);
    expect(root.dataset.shortInstr).toBe('true');
    expect(root.dataset.visualSupport).toBe('true');
    applySupportToRoot(null, false, root);
    expect(root.dataset.shortInstr).toBeUndefined();
  });
});
