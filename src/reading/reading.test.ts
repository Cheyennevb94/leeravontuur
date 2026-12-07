import { describe, expect, it } from 'vitest';
import { compareReading, syllables } from './reading';

describe('leescoach', () => {
  it('markeert ontbrekende woorden als misschien, niet als fout', () => {
    const r = compareReading('De kat slaapt op de warme bank.', ['de kat slaapt op de bank']);
    expect(r.maybe).toEqual(['warme']);
    expect(r.matched).toBe(6);
  });
  it('kleine herkenningsverschillen bij lange woorden tellen niet', () => {
    expect(compareReading('Het konijntje springt.', ['het konijntjes springt']).maybe).toEqual([]);
  });
  it('verdeelt woorden ruw in klankgroepen', () => {
    expect(syllables('boterham')).toEqual(['bo', 'ter', 'ham']);
    expect(syllables('kippen')).toEqual(['kip', 'pen']);
    expect(syllables('maan')).toEqual(['maan']);
    expect(syllables('school')).toEqual(['school']);
    expect(syllables('olifant')).toEqual(['o', 'li', 'fant']);
  });
});
