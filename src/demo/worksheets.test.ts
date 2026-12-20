// Het demo-resultaat moet eerlijk zijn: wat op het blad staat = wat de demo nakijkt.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { DEMO_SHEETS, sheetSummary, sumSteps, verdict } from './worksheets';

const unesc = (s: string) => s.replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&');
const svg = (img: string) => readFileSync(`public/${img}`, 'utf8');

describe('voorbeeldbladen van de demo', () => {
  it('vier originele bladen: reken-, spelling-, klok/vormen- en gemengd blad', () => {
    expect(DEMO_SHEETS.map((s) => s.id)).toEqual(['rekenen', 'spelling', 'klok', 'gemengd']);
  });
  for (const s of DEMO_SHEETS) {
    it(`${s.title}: tekst en ingevulde antwoorden komen overeen met de afbeelding`, () => {
      const file = svg(s.image);
      expect(unesc(/<desc>([\s\S]*?)<\/desc>/.exec(file)![1])).toBe(s.text);
      const given = Object.fromEntries([...file.matchAll(/data-item="([^"]+)">([^<]*)</g)].map((m) => [m[1], unesc(m[2])]));
      expect(Object.keys(given).sort()).toEqual(s.items.map((i) => i.id).sort());
      for (const i of s.items) expect(given[i.id]).toBe(i.given);
      // geen externe verwijzingen in de afbeelding
      expect(file).not.toMatch(/https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
      expect(file).not.toMatch(/<script|<image|href=/i);
    });
  }
  it('rekenblad: oplossingen berekend, niet ingetypt', () => {
    const r = DEMO_SHEETS[0];
    expect(r.items.map((i) => [i.label, i.expected, verdict(i)])).toEqual([
      ['23 + 14 =', '37', 'juist'], ['45 + 8 =', '53', 'juist'], ['62 − 7 =', '55', 'juist'],
      ['38 + 25 =', '63', 'nog-niet'], ['90 − 36 =', '54', 'juist'], ['17 + 17 =', '34', 'open']
    ]);
    expect(sheetSummary(r)).toEqual({ total: 6, juist: 4, nogNiet: 1, open: 1, subject: 'rekenen' });
  });
  it('samenvatting per blad', () => {
    expect(DEMO_SHEETS.map((s) => { const x = sheetSummary(s); return [x.juist, x.nogNiet, x.open]; })).toEqual([[4, 1, 1], [3, 2, 1], [5, 2, 0], [4, 1, 0]]);
  });
  it('stappen kloppen met de rekenkunde', () => {
    expect(sumSteps(38, '+', 25)).toEqual(['Splits 25 in 20 en 5.', '38 + 20 = 58.', '58 + 5 = 63.']);
    expect(sumSteps(45, '+', 8)).toEqual(['Splits 8 in 5 en 3.', '45 + 5 = 50.', '50 + 3 = 53.']);
    expect(sumSteps(62, '-', 7)).toEqual(['Splits 7 in 2 en 5.', '62 − 2 = 60.', '60 − 5 = 55.']);
    expect(sumSteps(40, '+', 5)).toEqual(['40 + 5 = 45.']);
    // elke stap met '=' rekent juist
    for (const s of DEMO_SHEETS) for (const i of s.items) for (const st of i.steps) {
      const m = /^(\d+) ([+−×]) (\d+) = (\d+)\.$/.exec(st);
      if (m) { const [a, b, c] = [Number(m[1]), Number(m[3]), Number(m[4])]; expect(m[2] === '+' ? a + b : m[2] === '−' ? a - b : a * b).toBe(c); }
    }
  });
  it('nakijken is soepel voor hoofdletters en spaties', () => {
    const i = DEMO_SHEETS[2].items[1];
    expect(verdict(i, ' Half  Acht ')).toBe('juist');
    expect(verdict(i, '7.30')).toBe('juist');
    expect(verdict(i, '')).toBe('open');
  });
});
