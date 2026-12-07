import { describe, expect, it } from 'vitest';
import { personalWords, reminderText, upcomingDictations } from './personal';
import type { DictationResult, SpellingItem, WordList } from '../homework/types';

const list = { id: 'lijst-0001', childId: 'kind-0001', title: 'Week 1', week: '2026-W49', source: 'manueel', updatedAt: '', createdAt: '',
  words: ['boom', 'raam', 'fiets', 'hond'].map((t, i) => ({ id: 'w' + i, text: t })) } as unknown as WordList;
const res = (verdicts: Record<string, string>) => ({ id: 'r', childId: 'kind-0001', listId: 'lijst-0001', words: Object.entries(verdicts).map(([expected, verdict]) => ({ expected, verdict, wordId: expected, hints: 0, categories: [] })) }) as unknown as DictationResult;

describe('persoonlijke herhaling', () => {
  it('neemt enkel bevestigde fouten en moeilijke spellingwoorden uit de lijst', () => {
    const sp = [{ word: 'hond', lapses: 1, correctStreak: 0 }, { word: 'kat', lapses: 2, correctStreak: 0 }] as SpellingItem[];
    const out = personalWords(list, [res({ boom: 'fout', raam: 'twijfel', fiets: 'mogelijk-fout' })], sp);
    expect(out).toEqual(['boom', 'hond']);
  });
  it('is leeg als alles goed ging', () => {
    expect(personalWords(list, [res({ boom: 'juist' })], [])).toEqual([]);
  });
});

describe('herinneringen', () => {
  it('toont dictees binnen 3 dagen', () => {
    const l2 = { ...list, id: 'b', testDate: '2026-12-08' } as WordList;
    const l3 = { ...list, id: 'c', testDate: '2026-12-20' } as WordList;
    const up = upcomingDictations([l2, l3, list], '2026-12-07');
    expect(up.map((u) => u.list.id)).toEqual(['b']);
    expect(reminderText(up[0].inDays, 'Week 1')).toContain('Morgen');
  });
});
