import { describe, expect, it } from 'vitest';
import { alignWords, judgeHandwriting, judgeTyped } from './judge';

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
    expect(r.verdict).toBe('twijfel');
    expect(r.suggestion).toMatch(/ei-ij/);
    expect(judgeHandwriting('trein', '', 0).verdict).toBe('twijfel');
  });
  it('koppelt woorden van een foto in volgorde, ook met een gemist woord', () => {
    const w = (text: string, conf = 90) => ({ text, conf });
    const a = alignWords(['kat', 'trein', 'ijs', 'hond'], [w('1.'), w('kat'), w('2.'), w('trijn'), w('4.'), w('hont')]);
    expect(a.map((x) => x?.text ?? null)).toEqual(['kat', 'trijn', null, 'hont']);
  });
});
