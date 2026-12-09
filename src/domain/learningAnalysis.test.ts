import { describe, expect, it } from 'vitest';
import type { Attempt, LedgerEntry } from './types';
import type { DictationResult, DictationWordResult, SpellingItem } from '../homework/types';
import {
  classifyRule, domainDevelopment, gameSessions, goalDomain, practicedSounds, practicedWords, recommendedGames, RULE_MIN_WORDS,
  spellingRules, supportUsage, wordsToPractise
} from './learningAnalysis';

const w = (expected: string, verdict: DictationWordResult['verdict'], categories: string[] = []): DictationWordResult => ({ wordId: expected, expected, verdict, hints: 0, categories });
const dict = (words: DictationWordResult[]): DictationResult => ({ id: 'd', childId: 'k', listId: 'l', mode: 'woorden', support: 'oefen', method: 'typen', at: '2026-12-01T10:00:00Z', seconds: 60, words, needsParentCheck: false });
const att = (goal: string, at: string, firstTry: boolean, extra: Partial<Attempt> = {}): Attempt => ({ id: `${goal}${at}${Math.random()}`, childId: 'k', lessonId: 'l', questionId: 'q', subject: goal.includes('-rek-') ? 'rekenen' : 'nederlands', goal, correct: true, firstTry, hintsUsed: 0, tries: firstTry ? 1 : 2, ms: 1000, at, ...extra });

describe('leeranalyse: spellingregels', () => {
  it('classifyRule: te weinig gegevens, extra oefening, loopt goed', () => {
    expect(classifyRule(RULE_MIN_WORDS - 1, 3)).toBe('weinig-gegevens');
    expect(classifyRule(10, 3)).toBe('extra-oefening');
    expect(classifyRule(10, 2)).toBe('loopt-goed');
    expect(classifyRule(4, 0)).toBe('loopt-goed');
  });
  it('telt enkel bevestigde fouten; twijfel en mogelijk-fout tellen niet', () => {
    const rows = spellingRules([dict([
      w('trein', 'fout', ['ei-ij']), w('ijs', 'juist'), w('klein', 'fout', ['ei-ij']), w('pijl', 'juist'),
      w('wij', 'twijfel', ['ei-ij']), w('blij', 'mogelijk-fout', ['ei-ij']), w('bal', 'juist')
    ])]);
    const ei = rows.find((r) => r.category === 'ei-ij')!;
    expect(ei.practiced).toBe(4);
    expect(ei.errors).toBe(2);
    expect(ei.status).toBe('extra-oefening');
    expect(rows[0].category).toBe('ei-ij');
  });
  it('lege invoer geeft een lege lijst', () => {
    expect(spellingRules([])).toEqual([]);
  });
});

describe('leeranalyse: woorden, klanken, ondersteuning', () => {
  it('geoefende woorden uit dictee, lezen en spellingtrainer', () => {
    const sp: SpellingItem[] = [{ id: 'k:boom', childId: 'k', word: 'boom', categories: [], box: 0, due: '2026-12-01', lapses: 2, correctStreak: 0, history: [{ at: 'x', ok: false }, { at: 'y', ok: false }] }];
    const words = practicedWords([dict([w('Boom', 'juist'), w('vis', 'niet-gemaakt')])], [{ id: 'r', childId: 'k', title: 't', at: 'x', sentences: 1, readAloud: 1, flaggedWords: [], practicedWords: ['schoen'], questionsAnswered: 0, seconds: 1 }], sp);
    expect(words[0]).toEqual({ word: 'boom', count: 3 });
    expect(words.map((x) => x.word)).toContain('schoen');
    expect(words.map((x) => x.word)).not.toContain('vis');
    const sounds = practicedSounds(words).map((s) => s.sound);
    expect(sounds).toContain('oo');
    expect(sounds).toContain('oe');
    expect(wordsToPractise(sp)).toEqual(['boom']);
  });
  it('ondersteuning tellen', () => {
    expect(supportUsage([att('g2-ned-technisch', '2026-12-01', true, { support: ['voorgelezen', 'lettergrepen'] }), att('g2-ned-technisch', '2026-12-01', true, { support: ['voorgelezen'] }), att('g2-ned-technisch', '2026-12-01', true)]))
      .toEqual([{ support: 'voorgelezen', count: 2 }, { support: 'lettergrepen', count: 1 }]);
  });
});

describe('leeranalyse: ontwikkeling en aanbevelingen', () => {
  it('goalDomain', () => {
    expect(goalDomain('g2-rek-tafels')).toBe('rekenen');
    expect(goalDomain('g3-ned-spelling')).toBe('spelling');
    expect(goalDomain('g2-ned-dictee')).toBe('spelling');
    expect(goalDomain('g2-ned-technisch')).toBe('lezen');
    expect(goalDomain('g2-ned-begrijpend')).toBe('lezen');
    expect(goalDomain('wo-dieren')).toBeNull();
    expect(goalDomain('ar-fatha')).toBeNull();
  });
  it('domainDevelopment per maand, met minimum aantal pogingen', () => {
    const a = [
      att('g2-ned-technisch', '2026-11-03', true), att('g2-ned-technisch', '2026-11-04', false), att('g2-ned-technisch', '2026-11-05', true), att('g2-ned-technisch', '2026-11-06', true),
      att('g2-rek-tafels', '2026-12-01', true)
    ];
    const dev = domainDevelopment(a);
    expect(dev.map((d) => d.month)).toEqual(['2026-11', '2026-12']);
    expect(dev[0].values.lezen).toBe(75);
    expect(dev[1].values.rekenen).toBeNull();
  });
  it('aanbevolen spelletjes zonder dubbels', () => {
    const recs = recommendedGames([{ category: 'ei-ij', label: 'ei of ij', practiced: 10, errors: 5, status: 'extra-oefening' }, { category: 'au-ou', label: 'au of ou', practiced: 10, errors: 5, status: 'extra-oefening' }], ['g2-rek-tafels', 'g2-ned-technisch']);
    expect(recs.map((r) => r.game)).toEqual(['spellingkasteel', 'maaltafels', 'rekenblokjes', 'getallenjacht']);
    expect(recommendedGames([], [])).toEqual([]);
  });
  it('spelsessies uit de ledger', () => {
    const l: LedgerEntry[] = [
      { id: 'game:k:klankentrein:s1', childId: 'k', kind: 'xp', amount: 10, reason: '', at: '' },
      { id: 'game:k:klankentrein:s2', childId: 'k', kind: 'xp', amount: 10, reason: '', at: '' },
      { id: 'gamecoins:k:klankentrein:2026-12-09', childId: 'k', kind: 'coins', amount: 3, reason: '', at: '' },
      { id: 'game:k:memory:s3', childId: 'k', kind: 'xp', amount: 10, reason: '', at: '' }
    ];
    expect(gameSessions(l, 'k')).toEqual([{ id: 'klankentrein', title: 'Klankentrein', sessions: 2 }]);
  });
});
