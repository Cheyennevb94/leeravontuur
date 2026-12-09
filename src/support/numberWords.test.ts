import { describe, expect, it } from 'vitest';
import { hasLetters, numberToDutch, numberWordMatches } from './numberWords';
import { isCorrect } from '../content/helpers';
import type { InputQuestion } from '../domain/types';

describe('getallen in woorden', () => {
  it('schrijft getallen voluit', () => {
    expect(numberToDutch(0)).toBe('nul');
    expect(numberToDutch(23)).toBe('drieentwintig');
    expect(numberToDutch(100)).toBe('honderd');
    expect(numberToDutch(345)).toBe('driehonderdvijfenveertig');
    expect(numberToDutch(1000)).toBe('duizend');
    expect(() => numberToDutch(1001)).toThrow();
  });

  it('aanvaardt spelfouten als het getal juist is', () => {
    for (const w of ['drieëntwintig', 'drieentwintig', 'drie en twintig', 'drieëntwintich', 'Drie-en-twintig', 'drieentwinteg']) {
      expect(numberWordMatches(w, 23), w).toBe(true);
    }
    expect(numberWordMatches('zefentig', 70)).toBe(true);
    expect(numberWordMatches('vijftien', 15)).toBe(true);
    expect(numberWordMatches('achtien', 18)).toBe(true);
  });

  it('een ander getal is nooit juist', () => {
    expect(numberWordMatches('tweeëndertig', 23)).toBe(false);
    expect(numberWordMatches('twintig', 23)).toBe(false);
    expect(numberWordMatches('vier', 5)).toBe(false);
    expect(numberWordMatches('zes', 7)).toBe(false);
    expect(numberWordMatches('dertien', 30)).toBe(false);
    expect(numberWordMatches('veertig', 14)).toBe(false);
    expect(numberWordMatches('', 0)).toBe(false);
    expect(numberWordMatches('banaan', 8)).toBe(false);
  });

  it('herkent letters', () => {
    expect(hasLetters('23')).toBe(false);
    expect(hasLetters('drie')).toBe(true);
  });

  it('is aangesloten op de antwoordcontrole, enkel bij rekenen', () => {
    const q: InputQuestion = { id: 'q', subject: 'rekenen', goal: 'g', difficulty: 1, kind: 'input', prompt: '20 + 3 =', answer: '23', inputMode: 'numeric', hint: '', explain: '' };
    expect(isCorrect(q, '23')).toBe(true);
    expect(isCorrect(q, 'drieëntwintich')).toBe(true);
    expect(isCorrect(q, 'tweeëndertig')).toBe(false);
    expect(isCorrect(q, '32')).toBe(false);
    // Bij Nederlands telt de spelling wel: geen tolerantie.
    expect(isCorrect({ ...q, subject: 'nederlands', answer: 'drieëntwintig' }, 'drieentwintich')).toBe(false);
  });
});
