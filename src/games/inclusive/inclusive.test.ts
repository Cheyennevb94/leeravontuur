import { describe, expect, it } from 'vitest';
import { hashString, rng } from '../../domain/rng';
import { MONTH_WORLDS } from '../../domain/worlds';
import { GAMES } from '../games';
import type { Grade, LedgerEntry } from '../../domain/types';
import {
  INCLUSIVE_GAMES, INCLUSIVE_ROUNDS, checkRound, getallenjacht, lettergrepen, mabParts, mabValue, maaltafels, rekenblokjes,
  roundsFor, spellingkasteel, syllablePool, uniqueFirstLetter, uniqueSound, woordendetective, woordenbos, woordgeheugen, klankentrein
} from './data';
import { DAILY_XP_SESSIONS, GAME_COINS, GAME_XP, plannedGameEntries } from './rewards';
import { INCLUSIVE_GAME_IDS, isInclusiveGame, roundsToPlay, SHORT_ROUNDS } from './session';
import { answerOf } from './InclusiveGame';

const GRADES: Grade[] = [1, 2, 3, 4, 5, 6];
const seeds = ['a', 'b', 'c', 'd', 'e'];

describe('inclusieve spelletjes: register', () => {
  it('minstens 8 nieuwe spelletjes, unieke ids, geen botsing met bestaande spelletjes', () => {
    expect(INCLUSIVE_GAMES.length).toBeGreaterThanOrEqual(8);
    const ids = INCLUSIVE_GAMES.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(GAMES.some((g) => g.id === id)).toBe(false);
    expect([...INCLUSIVE_GAME_IDS].sort()).toEqual([...ids].sort());
    expect(isInclusiveGame('klankentrein')).toBe(true);
    expect(isInclusiveGame('memory')).toBe(false);
  });
  it('elk spel hoort bij een bestaande maandwereld', () => {
    for (const g of INCLUSIVE_GAMES) expect(MONTH_WORLDS.some((w) => w.id === g.world)).toBe(true);
  });
  it('kortere sessies als de ouder dat koos', () => {
    expect(roundsToPlay(false)).toBe(INCLUSIVE_ROUNDS);
    expect(roundsToPlay(true)).toBe(SHORT_ROUNDS);
    expect(SHORT_ROUNDS).toBeLessThan(INCLUSIVE_ROUNDS);
  });
});

describe('inclusieve spelletjes: rondes kloppen voor elk leerjaar', () => {
  for (const g of GRADES) {
    for (const s of seeds) {
      it(`leerjaar ${g}, seed ${s}`, () => {
        for (const info of INCLUSIVE_GAMES) {
          if (info.id === 'woordgeheugen') continue;
          const rounds = roundsFor(info.id, rng(hashString(`${info.id}:${s}`)), g);
          expect(rounds.length, `${info.id} g${g}`).toBeGreaterThanOrEqual(SHORT_ROUNDS);
          expect(new Set(rounds.map((r) => r.id)).size).toBe(rounds.length);
          for (const r of rounds) {
            expect(r.hint.length).toBeGreaterThan(5);
            expect(r.explain.length).toBeGreaterThan(3);
            if (r.kind === 'choice') {
              expect(r.options).toContain(r.answer);
              expect(new Set(r.options).size).toBe(r.options.length);
              expect(checkRound(r, r.answer)).toBe(true);
              for (const o of r.options) if (o !== r.answer) expect(checkRound(r, o)).toBe(false);
            }
            if (r.kind === 'sequence') {
              expect(r.pieces.map((p) => p.text).sort()).toEqual([...r.answer].sort());
              expect(r.answer.join('')).toBe(r.word);
              expect(checkRound(r, r.answer)).toBe(true);
            }
            if (r.kind === 'detective') {
              expect(r.answerIndex).toBeGreaterThanOrEqual(0);
              expect(r.answerIndex).toBeLessThan(r.words.length);
              expect(checkRound(r, r.answerIndex)).toBe(true);
            }
            if (r.kind === 'build') {
              expect(checkRound(r, r.target)).toBe(true);
              expect(checkRound(r, r.target + 1)).toBe(false);
            }
          }
        }
      });
    }
  }
});

describe('inclusieve spelletjes: inhoud', () => {
  it('klankentrein: klanken vormen het woord', () => {
    for (const r of klankentrein(rng(1), 1)) expect(r.answer.join('')).toBe(r.word);
  });
  it('lettergrepen: pool komt overeen met de lettergreepfunctie', () => {
    for (const g of [1, 2, 3] as Grade[]) expect(syllablePool(g).length).toBeGreaterThanOrEqual(INCLUSIVE_ROUNDS);
    for (const r of lettergrepen(rng(7), 3)) expect(r.answer.join('')).toBe(r.word);
  });
  it('woordenbos: geen dubbele woorden in één spel', () => {
    const prompts = woordenbos(rng(3), 3).map((r) => r.prompt);
    expect(new Set(prompts).size).toBe(prompts.length);
  });
  it('spellingkasteel: juist woord en fout woord verschillen', () => {
    for (const r of spellingkasteel(rng(5), 2)) expect(r.options.length).toBe(2);
  });
  it('woordendetective: klank en beginletter zijn uniek', () => {
    expect(uniqueSound(['De', 'koe', 'loopt'])).toEqual({ sound: 'oe', index: 1 });
    expect(uniqueFirstLetter(['Bas', 'bakt', 'taart'])).toEqual({ letter: 't', index: 2 });
    for (const r of woordendetective(rng(9), 2)) expect(r.words.length).toBeGreaterThan(1);
  });
  it('MAB: splitsen en samenstellen', () => {
    expect(mabParts(347)).toEqual({ h: 3, t: 4, e: 7 });
    expect(mabValue({ h: 3, t: 4, e: 7 })).toBe(347);
    expect(mabValue({ t: 2 })).toBe(20);
    for (const r of rekenblokjes(rng(2), 1)) { expect(r.target).toBeGreaterThanOrEqual(11); expect(r.target).toBeLessThanOrEqual(20); }
  });
  it('getallenjacht: ster ligt binnen de lijn, antwoord op een streepje', () => {
    for (const g of GRADES) for (const r of getallenjacht(rng(4), g)) {
      expect(r.line!.mark).toBeGreaterThan(r.line!.min);
      expect(r.line!.mark).toBeLessThan(r.line!.max);
    }
  });
  it('maaltafels: antwoord berekend', () => {
    for (const r of maaltafels(rng(8), 3, 7)) {
      const [a, b] = r.prompt.replace(' = ?', '').split(' × ').map(Number);
      expect(r.answer).toBe(String(a * b));
    }
  });
  it('woordgeheugen: 6 paren, elk paar één woord en één plaatje', () => {
    for (const g of GRADES) {
      const cards = woordgeheugen(rng(11), g);
      expect(cards.length).toBe(12);
      for (let p = 0; p < 6; p++) expect(cards.filter((c) => c.pair === p).map((c) => c.kind).sort()).toEqual(['plaatje', 'woord']);
    }
  });
  it('answerOf zet stukjes-ids om naar tekst (dubbele klanken blijven apart)', () => {
    const r = { kind: 'sequence' as const, id: 'x', prompt: '', word: 'pop', pieces: [{ id: '0', text: 'p' }, { id: '1', text: 'o' }, { id: '2', text: 'p' }], answer: ['p', 'o', 'p'], hint: 'hint!!', explain: 'uitleg' };
    expect(checkRound(r, answerOf(r, ['2', '1', '0']))).toBe(true);
    expect(checkRound(r, answerOf(r, ['1', '0', '2']))).toBe(false);
  });
});

describe('inclusieve spelletjes: beloning', () => {
  const day = '2026-12-09';
  const at = '2026-12-09T10:00:00.000Z';
  const dayOf = (iso: string) => iso.slice(0, 10);
  it('eerste sessie: XP en munten met deterministische ids', () => {
    const out = plannedGameEntries([], 'k1', 'klankentrein', 's1', day, at, dayOf);
    expect(out).toEqual([
      { id: 'game:k1:klankentrein:s1', childId: 'k1', kind: 'xp', amount: GAME_XP, reason: 'Spel: klankentrein', at },
      { id: `gamecoins:k1:klankentrein:${day}`, childId: 'k1', kind: 'coins', amount: GAME_COINS, reason: 'Spel: klankentrein', at }
    ]);
  });
  it('dezelfde sessie levert nooit twee keer op', () => {
    const first = plannedGameEntries([], 'k1', 'klankentrein', 's1', day, at, dayOf);
    expect(plannedGameEntries(first, 'k1', 'klankentrein', 's1', day, at, dayOf)).toEqual([]);
  });
  it('XP hoogstens DAILY_XP_SESSIONS keer per spel per dag; munten-id blijft per dag gelijk', () => {
    let ledger: LedgerEntry[] = [];
    for (let i = 0; i < DAILY_XP_SESSIONS + 2; i++) {
      const add = plannedGameEntries(ledger, 'k1', 'getallenjacht', `s${i}`, day, at, dayOf).filter((e) => !ledger.some((l) => l.id === e.id));
      ledger = [...ledger, ...add];
    }
    expect(ledger.filter((e) => e.kind === 'xp').length).toBe(DAILY_XP_SESSIONS);
    expect(ledger.filter((e) => e.kind === 'coins').length).toBe(1);
    // Een ander spel heeft een eigen plafond, een nieuwe dag ook.
    expect(plannedGameEntries(ledger, 'k1', 'maaltafels', 'x', day, at, dayOf).some((e) => e.kind === 'xp')).toBe(true);
    expect(plannedGameEntries(ledger, 'k1', 'getallenjacht', 'y', '2026-12-10', '2026-12-10T08:00:00.000Z', dayOf).some((e) => e.kind === 'xp')).toBe(true);
  });
  it('nooit negatieve bedragen', () => {
    for (const e of plannedGameEntries([], 'k1', 'woordgeheugen', 's', day, at, dayOf)) expect(e.amount).toBeGreaterThan(0);
  });
});
