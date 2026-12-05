import { describe, expect, it } from 'vitest';
import { LETTERS } from './arabicData';
import { letterForms } from './arabicForms';

describe('Arabische lettervormen', () => {
  it('niet-verbindende letters krijgen geen verbinding naar links', () => {
    const alif = letterForms(LETTERS[0]);
    expect(alif.begin).toBe('ا');
    expect(alif.midden).toBe('ـا');
    const baa = letterForms(LETTERS[1]);
    expect(baa.begin).toBe('بـ');
    expect(baa.midden).toBe('ـبـ');
    expect(baa.eind).toBe('ـب');
  });
  it('alle 28 letters hebben vier vormen', () => {
    expect(LETTERS).toHaveLength(28);
    for (const l of LETTERS) expect(Object.values(letterForms(l)).every((f) => f.includes(l.ch))).toBe(true);
  });
});
