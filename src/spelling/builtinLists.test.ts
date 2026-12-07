import { describe, expect, it } from 'vitest';
import { BUILTIN_LISTS } from './builtinLists';

describe('ingebouwde woordenlijsten', () => {
  it('elke zin bevat het woord en eindigt met een leesteken', () => {
    for (const l of BUILTIN_LISTS) {
      expect(l.words).toHaveLength(10);
      for (const w of l.words) {
        expect(w.sentence, `${l.id}: ${w.text}`).toMatch(new RegExp(`(^|[^\\p{L}])${w.text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^\\p{L}]|$)`, 'u'));
        expect(w.sentence).toMatch(/[.!?]$/);
        expect(w.sentence[0]).toMatch(/[A-ZÀ-Ý]/);
      }
    }
  });
  it('woorden zijn uniek per lijst', () => {
    for (const l of BUILTIN_LISTS) expect(new Set(l.words.map((w) => w.text)).size).toBe(l.words.length);
  });
});
