import { describe, expect, it } from 'vitest';
import { adaptFromParams, cleanPersonalWords, DYSLEXIA_PRESET, firstSentence, markSyllables, NO_ADAPTATIONS, shortInstruction } from './adapt';

describe('aangepaste werkboeken', () => {
  it('zonder aangepast=1 blijft alles uit', () => {
    expect(adaptFromParams(new URLSearchParams('werkboek=rek2'))).toEqual(NO_ADAPTATIONS);
  });
  it('aangepast=1 zet alles aan, met lettertype en eigen woorden', () => {
    const a = adaptFromParams(new URLSearchParams('aangepast=1&font=opendyslexic&woorden=trein,klein,%3Cscript%3E,trein&grepen=0'));
    expect(a).toMatchObject({ on: true, font: 'opendyslexic', large: true, spacious: true, shortInstructions: true, syllables: false, separateAnswers: true, blackWhite: true });
    expect(a.personalWords).toEqual(['trein', 'klein', 'script']);
  });
  it('onbekend lettertype valt terug op Arial', () => {
    expect(adaptFromParams(new URLSearchParams('aangepast=1&font=comic')).font).toBe('arial');
  });
  it('eigen woorden: opgeschoond, geen dubbels, max 20', () => {
    expect(cleanPersonalWords([' Boom ', 'boom', '12', 'ijs-je', ''])).toEqual(['Boom', 'ijs-je']);
    expect(cleanPersonalWords(Array.from({ length: 30 }, (_, i) => `woord${'a'.repeat(i)}`)).length).toBe(20);
  });
  it('korte instructie houdt de vraag over, anders ongewijzigd', () => {
    expect(shortInstruction('Lees het verhaal goed. Wie gaat naar zee?')).toBe('Wie gaat naar zee?');
    expect(shortInstruction('Schrijf het woord.')).toBe('Schrijf het woord.');
    expect(shortInstruction('Kijk naar de klok. Zet de wijzers juist.')).toBe('Kijk naar de klok. Zet de wijzers juist.');
  });
  it('eerste zin', () => {
    expect(firstSentence('Eerst dit. Dan dat.')).toBe('Eerst dit.');
    expect(firstSentence('Geen punt')).toBe('Geen punt');
  });
  it('lettergrepen markeren, Arabisch en getallen ongemoeid', () => {
    expect(markSyllables('De boterham ligt op tafel.')).toBe('De bo·ter·ham ligt op ta·fel.');
    expect(markSyllables('12 + 5 = ?')).toBe('12 + 5 = ?');
    expect(markSyllables('بَ')).toBe('بَ');
  });
  it('preset voor leesvriendelijke versie', () => {
    expect(DYSLEXIA_PRESET.on && DYSLEXIA_PRESET.blackWhite && DYSLEXIA_PRESET.separateAnswers).toBe(true);
  });
});
