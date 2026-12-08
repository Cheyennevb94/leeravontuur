// De coach legt één stap tegelijk uit, wacht op het kind en verklapt niets.
// Interactieve tekeningen: MAB, groepjes, getallenlijn en breuken.
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

afterEach(cleanup);
import { findShade, localIntro, planShade, planSum, similarPlan, stepHints } from './localCoach';
import { fractionCaption, groupsCaption, jumpStops, mabParts, mabValue, numberLineLabels, toggle } from './visualModel';
import { CoachVisual } from './Visuals';
import { findSums } from '../homework/analyze';

const S = (t: string) => findSums(t)[0];
const SUMS = ['8 + 5 =', '9 + 7 =', '45 + 38 =', '34 + 25 =', '6 + 3 =', '13 - 5 =', '72 - 9 =', '63 - 21 =', '9 - 4 =', '3 x 4 =', '7 x 6 =', '9 x 8 =', '36 : 4 =', '42 : 6 ='];

describe('één stap tegelijk', () => {
  it('elke stap stelt hoogstens één vraag, en de laatste vraag is het antwoord', () => {
    for (const t of SUMS) {
      const p = planSum(S(t))!;
      const asks = p.steps.filter((s) => s.ask);
      expect(asks.length, t).toBeGreaterThan(0);
      expect(asks.at(-1)!.ask!.answer, t).toBe(p.answer);
    }
  });
  it('de uitleg en de stappen vóór de laatste noemen het eindantwoord niet', () => {
    for (const t of SUMS) {
      const p = planSum(S(t))!;
      const re = new RegExp(`(?<![\\d])${p.answer}(?![\\d])`);
      expect(p.intro, t).not.toMatch(re);
      const lastAsk = p.steps.map((s) => !!s.ask).lastIndexOf(true);
      for (const st of p.steps.slice(0, lastAsk)) {
        expect(`${t} → ${st.say}`).not.toMatch(new RegExp(`→ .*(?<![\\d])${p.answer}(?![\\d])`));
      }
    }
  });
  it('tips gaan van klein naar groot en verklappen het antwoord van de stap niet', () => {
    for (const t of SUMS) {
      for (const st of planSum(S(t))!.steps.filter((x) => x.ask)) {
        for (const h of stepHints(st)) expect(`${t}: ${h}`).not.toMatch(new RegExp(`(?:=|is)\\s*${st.ask!.answer}(?![\\d])`));
      }
    }
  });
  it('elke soort som krijgt een passende tekening', () => {
    const kinds = (t: string) => planSum(S(t))!.steps.flatMap((s) => [s.visual?.kind, s.hintVisual?.kind]).filter(Boolean);
    expect(kinds('8 + 5 =')).toEqual(expect.arrayContaining(['mab', 'splits', 'getallenlijn']));
    expect(kinds('34 + 25 =')).toContain('mab');
    expect(kinds('6 + 3 =')).toContain('getallenlijn');
    expect(kinds('3 x 4 =')).toContain('groepjes');
    expect(kinds('42 : 6 =')).toContain('verdelen');
  });
});

describe('breuken kleuren', () => {
  it('herkent "kleur 3/4" maar niet "3/4 van 12"', () => {
    expect(findShade('Kleur 3/4 van de strook.')).toEqual({ n: 3, d: 4 });
    expect(findShade('Kleur 3/4 van 12 appels')).toBeNull();
    expect(localIntro('Kleur 2/5 van de rechthoek.', 3).plan?.shade).toEqual({ n: 2, d: 5 });
  });
  it('vraagt eerst de noemer, dan de teller, met een breukstrook om zelf te kleuren', () => {
    const p = planShade(3, 4)!;
    expect(p.steps.map((s) => s.ask?.answer)).toEqual([4, 3]);
    expect(p.steps[0].visual).toBeUndefined(); // eerst zelf denken
    expect(p.steps[1].visual).toEqual({ kind: 'breuk', parts: 4, colored: 0 });
    expect(planShade(5, 4)).toBeNull();
  });
  it('maakt een andere breuk om mee te oefenen', () => {
    const p = similarPlan(planShade(3, 4)!, 2)!;
    expect(p.shade).toBeDefined();
    expect(p.shade).not.toEqual({ n: 3, d: 4 });
    expect(p.shade!.n).toBeLessThan(p.shade!.d);
  });
});

describe('tekeningen: rekenmodel', () => {
  it('MAB splitst in H, T en E', () => {
    expect(mabParts(47)).toEqual({ h: 0, t: 4, e: 7 });
    expect(mabParts(305)).toEqual({ h: 3, t: 0, e: 5 });
    expect(mabValue({ h: 1, t: 2, e: 3 })).toBe(123);
  });
  it('getallenlijn: sprongen vooruit en terug; het eindpunt blijft verborgen', () => {
    expect(jumpStops(8, 13, [2, 3])).toEqual([8, 10, 13]);
    expect(jumpStops(13, 8, [3, 2])).toEqual([13, 10, 8]);
    expect(numberLineLabels(8, 13, [2, 3], 0)).toEqual([8]);
    expect(numberLineLabels(8, 13, [2, 3], 1)).toEqual([8, 10]);
    expect(numberLineLabels(8, 13, [2, 3], 2)).toEqual([8, 10]); // 13 = "?"
  });
  it('aantikken en zinnetjes zeggen nooit het totaal', () => {
    expect([...toggle(toggle(new Set([1]), 2), 1)]).toEqual([2]);
    expect(groupsCaption(0, 3, 4)).toMatch(/Tik op elk groepje van 4/);
    expect(groupsCaption(2, 3, 4)).toBe('2 van de 3 groepjes geteld.');
    expect(groupsCaption(3, 3, 4)).not.toMatch(/12/);
    expect(fractionCaption(1, 2)).toMatch(/helft/);
    expect(fractionCaption(3, 4)).toBe('Je kleurde 3 van de 4 stukken.');
  });
});

describe('tekeningen: interactief', () => {
  it('groepjes tellen door te tikken', () => {
    render(<CoachVisual v={{ kind: 'groepjes', groups: 3, size: 4 }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Groepje 1 van 4' }));
    fireEvent.click(screen.getByRole('button', { name: 'Groepje 2 van 4' }));
    expect(screen.getByText('2 van de 3 groepjes geteld.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Groepje 1 van 4' })).toHaveAttribute('aria-pressed', 'true');
  });
  it('getallenlijn: het kind springt zelf, het antwoord blijft "?"', () => {
    const { container } = render(<CoachVisual v={{ kind: 'getallenlijn', from: 8, to: 13, jumps: [2, 3] }} />);
    expect(container.querySelectorAll('path')).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Spring +2' }));
    fireEvent.click(screen.getByRole('button', { name: 'Spring +3' }));
    expect(container.querySelectorAll('path')).toHaveLength(2);
    const texts = [...container.querySelectorAll('text')].map((t) => t.textContent);
    expect(texts).toContain('?');
    expect(texts).not.toContain('13');
    expect(screen.queryByRole('button', { name: /Spring/ })).toBeNull();
  });
  it('breukstrook: stukken kleuren door te tikken', () => {
    render(<CoachVisual v={{ kind: 'breuk', parts: 4, colored: 0 }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Stuk 1 van 4' }));
    fireEvent.click(screen.getByRole('button', { name: 'Stuk 3 van 4' }));
    expect(screen.getByText('Je kleurde 2 van de 4 stukken.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Stuk 3 van 4' }));
    expect(screen.getByText('Je kleurde 1 van de 4 stukken.')).toBeInTheDocument();
  });
  it('MAB: staven en blokjes aantikken', () => {
    render(<CoachVisual v={{ kind: 'mab', numbers: [23] }} />);
    expect(screen.getByText('23: 2 T en 3 E')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Staaf van tien 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Blokje 2' }));
    expect(screen.getByText('Aangetikt: 1 T en 1 E')).toBeInTheDocument();
  });
});
