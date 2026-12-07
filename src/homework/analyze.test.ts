import { describe, expect, it } from 'vitest';
import { arabicInfo, checkOcrQuality, findSums, guessSubject, solveSum, splitExercises } from './analyze';

describe('huiswerkanalyse', () => {
  it('herkent sommen met verschillende tekens', () => {
    const s = findSums('23 + 45 =\n7 x 8 = 56\n56 : 7 =\n90 − 18 =');
    expect(s.map((x) => x.op)).toEqual(['+', 'x', ':', '-']);
    expect(s[1].given).toBe(56);
    expect(solveSum(s[0])).toBe(68);
    expect(solveSum(s[3])).toBe(72);
    expect(solveSum({ a: 7, op: ':', b: 2 })).toBeNull();
  });
  it('raadt het schoolvak', () => {
    expect(guessSubject('Reken uit.\n23 + 45 =\n12 + 9 =\n40 - 7 =').subject).toBe('rekenen');
    expect(guessSubject('Schrijf het meervoud van elk woord. Lees de zin en zet een punt.').subject).toBe('nederlands');
    expect(guessSubject('Welke dieren slapen in de winter? Kleur de planten in de lente.').subject).toBe('wo');
    expect(guessSubject('بَ بِ بُ تَ').subject).toBe('arabisch');
    expect(guessSubject('xq zz').subject).toBe('onbekend');
  });
  it('splitst genummerde oefeningen en losse sommen', () => {
    const a = splitExercises('1. Schrijf de zin over.\nDe kat slaapt.\n2. Zoek het werkwoord.\n3. Kleur de klinkers.');
    expect(a).toHaveLength(3);
    expect(a[0].text).toContain('De kat slaapt.');
    const b = splitExercises('Reken uit:\n12 + 7 =   30 - 4 =\n5 x 6 =');
    expect(b).toHaveLength(3); // opdrachtzin is geen aparte oefening
    expect(b.every((e) => e.kind === 'som' && e.instruction === 'Reken uit:')).toBe(true);
    const c = splitExercises('Reken uit.\n\n8+5=\n\n23+45=');
    expect(c.map((e) => e.instruction)).toEqual(['Reken uit.', 'Reken uit.']);
  });
  it('vraagt een betere foto bij lage zekerheid en verzint niets', () => {
    const bad = checkOcrQuality({ text: 'x', confidence: 30, words: [{ text: 'x', conf: 30 }], lang: 'nld', engine: 'tesseract' });
    expect(bad.ok).toBe(false);
    expect(checkOcrQuality({ text: '', confidence: 0, words: [], lang: 'nld', engine: 'tesseract' }).reasons[0]).toMatch(/geen tekst/);
    expect(checkOcrQuality({ text: 'De kat', confidence: 91, words: [{ text: 'De', conf: 92 }, { text: 'kat', conf: 90 }], lang: 'nld', engine: 'tesseract' }).ok).toBe(true);
  });
  it('telt Arabische tekens en harakat', () => {
    const i = arabicInfo('بَ بِّ بْ بٌ');
    expect(i.letters).toBe(4);
    expect(i.harakat.fatha).toBe(1);
    expect(i.harakat.shadda).toBe(1);
    expect(i.harakat['sukūn']).toBe(1);
  });
});
