import { describe, expect, it } from 'vitest';
import { alignWords, isOpen, judgeHandwriting, judgeTyped, mergeAiCheck } from './judge';

describe('dictee beoordelen', () => {
  it('getypt: exact', () => {
    expect(judgeTyped('trein', 'trein').verdict).toBe('juist');
    expect(judgeTyped('trein', 'trijn')).toMatchObject({ verdict: 'fout', categories: ['ei-ij'] });
    expect(judgeTyped('trein', ' ').verdict).toBe('niet-gemaakt');
  });
  it('handschrift: nooit automatisch fout', () => {
    expect(judgeHandwriting('trein', 'trein', 90).verdict).toBe('juist');
    expect(judgeHandwriting('trein', 'trein', 50).verdict).toBe('twijfel');
    const r = judgeHandwriting('trein', 'trijn', 95);
    expect(r.verdict).toBe('mogelijk-fout'); // duidelijk gelezen: mogelijk fout, nog niet fout
    expect(r.suggestion).toMatch(/ei-ij/);
    expect(judgeHandwriting('trein', 'trijn', 60).verdict).toBe('twijfel');
    expect(judgeHandwriting('trein', '', 0).verdict).toBe('twijfel');
  });
  it('koppelt woorden van een foto in volgorde, ook met een gemist woord', () => {
    const w = (text: string, conf = 90) => ({ text, conf });
    const a = alignWords(['kat', 'trein', 'ijs', 'hond'], [w('1.'), w('kat'), w('2.'), w('trijn'), w('4.'), w('hont')]);
    expect(a.map((x) => x?.text ?? null)).toEqual(['kat', 'trijn', null, 'hont']);
  });
});

describe('handschrift met AI-controle: drie statussen', () => {
  const local = judgeHandwriting('trein', 'tr?n', 40);
  it('AI correct en exact gelijk -> juist', () => expect(mergeAiCheck(local, { expected: 'trein', read: 'trein', status: 'correct' }).verdict).toBe('juist'));
  it('AI correct maar leest iets anders -> twijfel', () => expect(mergeAiCheck(local, { expected: 'trein', read: 'trijn', status: 'correct' }).verdict).toBe('twijfel'));
  it('AI mogelijk fout -> mogelijk fout met categorie, nooit meteen fout', () => {
    const r = mergeAiCheck(local, { expected: 'trein', read: 'trijn', status: 'mogelijk-fout' });
    expect(r.verdict).toBe('mogelijk-fout');
    expect(r.categories).toContain('ei-ij');
    expect(isOpen(r.verdict)).toBe(true);
  });
  it('AI onzeker -> twijfel', () => expect(mergeAiCheck(local, { expected: 'trein', read: '', status: 'onzeker' }).verdict).toBe('twijfel'));
});
