import { describe, expect, it } from 'vitest';
import { classifyError, dueSpelling, editDistance, exerciseFor, isCorrect, isMastered, updateSpelling, wordCategories } from './spelling';

describe('spellinganalyse', () => {
  it('herkent de soort fout', () => {
    expect(classifyError('trein', 'trijn')).toEqual(['ei-ij']);
    expect(classifyError('ijs', 'eis')).toEqual(['ei-ij']);
    expect(classifyError('koud', 'kaud')).toEqual(['au-ou']);
    expect(classifyError('hond', 'hont')).toEqual(['d-t']);
    expect(classifyError('maan', 'man')).toEqual(['klinkers']);
    expect(classifyError('manen', 'maanen')).toEqual(['klinkers']);
    expect(classifyError('ballen', 'balen')).toContain('dubbel');
    expect(classifyError('Lien', 'lien')).toEqual(['hoofdletter']);
    expect(classifyError('Ik lees.', 'Ik lees')).toEqual(['leestekens']);
    expect(classifyError('balletje', 'balletjie')).toEqual(['verkleinwoord']);
    expect(classifyError('fiets', 'fits')).toEqual(['andere']);
    expect(classifyError('kat', 'kat')).toEqual([]);
  });
  it('vergelijkt exact en meet afstand', () => {
    expect(isCorrect(' kat ', 'kat')).toBe(true);
    expect(isCorrect('Kat', 'kat')).toBe(false);
    expect(editDistance('trein', 'trijn')).toBe(2);
  });
  it('zoekt moeilijkheden in een woord', () => {
    expect(wordCategories('ijsbeer')).toEqual(expect.arrayContaining(['ei-ij', 'klinkers']));
    expect(wordCategories('boompje')).toContain('verkleinwoord');
  });
  it('gespreide herhaling: gekend na 3 dagen na elkaar juist', () => {
    let s = updateSpelling(undefined, { childId: 'c', word: 'trein', ok: false, categories: ['ei-ij'] }, '2026-12-01');
    expect(s.box).toBe(0);
    expect(s.due).toBe('2026-12-02');
    s = updateSpelling(s, { childId: 'c', word: 'trein', ok: true, categories: [] }, '2026-12-02');
    s = updateSpelling(s, { childId: 'c', word: 'trein', ok: true, categories: [] }, '2026-12-02'); // zelfde dag telt niet dubbel
    expect(s.correctStreak).toBe(1);
    s = updateSpelling(s, { childId: 'c', word: 'trein', ok: true, categories: [] }, '2026-12-05');
    s = updateSpelling(s, { childId: 'c', word: 'trein', ok: true, categories: [] }, '2026-12-10');
    expect(isMastered(s)).toBe(true);
    expect(dueSpelling([s], '2027-01-01')).toHaveLength(0);
  });
  it('maakt gerichte oefeningen', () => {
    expect(exerciseFor('trein', ['ei-ij'])).toMatchObject({ kind: 'kies', prompt: 'tr__n', answer: 'ei' });
    expect(exerciseFor('hond', ['d-t'])).toMatchObject({ prompt: 'hon_', answer: 'd' });
    expect(exerciseFor('fiets', ['andere']).kind).toBe('luister');
  });
});
