// Spellingregels: elke berekening wordt vergeleken met een handmatig nagekeken
// verwachting (Team Taaladvies, zie LITERACY.md). Alle woorden uit de atelierlijsten.
import { describe, expect, it } from 'vitest';
import { diminutive, hasLongDouble, isShortVowel, plural, presentForm, verbStem } from './rules';
import { LONG_WORDS, OTHER_WORDS, SHORT_WORDS, S_PLURAL_WORDS } from './wordbank';

const PLURALS: Record<string, string> = {
  kat: 'katten', bal: 'ballen', vis: 'vissen', pot: 'potten', bus: 'bussen', pen: 'pennen', zon: 'zonnen', bed: 'bedden', mes: 'messen',
  pop: 'poppen', mug: 'muggen', tak: 'takken', kam: 'kammen', pan: 'pannen', ster: 'sterren', bos: 'bossen', hut: 'hutten', kar: 'karren',
  maan: 'manen', boom: 'bomen', been: 'benen', vuur: 'vuren', roos: 'rozen', raam: 'ramen', boot: 'boten', haan: 'hanen', muur: 'muren',
  kaas: 'kazen', peer: 'peren', schaap: 'schapen', zeep: 'zepen', haas: 'hazen',
  huis: 'huizen', boek: 'boeken', stoel: 'stoelen', deur: 'deuren', schoen: 'schoenen', muis: 'muizen', trein: 'treinen', tuin: 'tuinen',
  hond: 'honden', bloem: 'bloemen', ring: 'ringen', tent: 'tenten', bank: 'banken', neus: 'neuzen', duif: 'duiven', brief: 'brieven', arm: 'armen',
  tafel: 'tafels', vogel: 'vogels', emmer: 'emmers', bezem: 'bezems', kussen: 'kussens', meisje: 'meisjes', bakker: 'bakkers', appel: 'appels', lepel: 'lepels',
  dag: 'dagen', glas: 'glazen', schip: 'schepen', stad: 'steden', kind: 'kinderen', koe: 'koeien'
};

const DIMINUTIVES: Record<string, string> = {
  kat: 'katje', bal: 'balletje', vis: 'visje', pot: 'potje', bus: 'busje', pen: 'pennetje', zon: 'zonnetje', bed: 'bedje', mes: 'mesje',
  pop: 'popje', mug: 'mugje', tak: 'takje', kam: 'kammetje', pan: 'pannetje', ster: 'sterretje', bos: 'bosje', hut: 'hutje', kar: 'karretje',
  maan: 'maantje', boom: 'boompje', been: 'beentje', vuur: 'vuurtje', roos: 'roosje', raam: 'raampje', boot: 'bootje', haan: 'haantje', muur: 'muurtje',
  kaas: 'kaasje', peer: 'peertje', schaap: 'schaapje', zeep: 'zeepje', haas: 'haasje',
  huis: 'huisje', boek: 'boekje', stoel: 'stoeltje', deur: 'deurtje', schoen: 'schoentje', muis: 'muisje', trein: 'treintje', tuin: 'tuintje',
  hond: 'hondje', bloem: 'bloempje', ring: 'ringetje', tent: 'tentje', bank: 'bankje', neus: 'neusje', duif: 'duifje', brief: 'briefje', arm: 'armpje',
  tafel: 'tafeltje', vogel: 'vogeltje', emmer: 'emmertje', bezem: 'bezempje', kussen: 'kussentje', bakker: 'bakkertje', appel: 'appeltje', lepel: 'lepeltje',
  glas: 'glaasje', schip: 'scheepje', koning: 'koninkje'
};

describe('spellingregels', () => {
  it.each(Object.entries(PLURALS))('meervoud %s → %s', (w, p) => expect(plural(w)).toBe(p));
  it.each(Object.entries(DIMINUTIVES))('verkleinwoord %s → %s', (w, d) => expect(diminutive(w)).toBe(d));

  it('elk woord uit de lijsten heeft een nagekeken meervoud en verkleinwoord', () => {
    for (const x of [...SHORT_WORDS, ...LONG_WORDS, ...OTHER_WORDS, ...S_PLURAL_WORDS]) {
      expect(PLURALS[x.w], `meervoud ${x.w} ontbreekt in de nagekeken lijst`).toBeDefined();
      if (x.w !== 'meisje') expect(DIMINUTIVES[x.w], `verkleinwoord ${x.w}`).toBeDefined();
    }
  });

  it('kort of lang: elk woord is precies één van beide', () => {
    for (const x of SHORT_WORDS) { expect(isShortVowel(x.w), x.w).toBe(true); expect(hasLongDouble(x.w), x.w).toBe(false); }
    for (const x of LONG_WORDS) { expect(isShortVowel(x.w), x.w).toBe(false); expect(hasLongDouble(x.w), x.w).toBe(true); }
  });

  it.each([
    ['vinden', 'vind', 'vindt'], ['rijden', 'rijd', 'rijdt'], ['worden', 'word', 'wordt'], ['houden', 'houd', 'houdt'], ['antwoorden', 'antwoord', 'antwoordt'],
    ['branden', 'brand', 'brandt'], ['zitten', 'zit', 'zit'], ['praten', 'praat', 'praat'], ['lopen', 'loop', 'loopt'], ['lezen', 'lees', 'leest'], ['geven', 'geef', 'geeft']
  ])('werkwoord %s: ik %s, hij %s', (inf, ik, hij) => {
    expect(verbStem(inf)).toBe(ik);
    expect(presentForm(inf, 'ik')).toBe(ik);
    expect(presentForm(inf, 'hij')).toBe(hij);
    expect(presentForm(inf, 'jij')).toBe(hij);
  });
});
