import type { DictationResult, SpellingItem, WordList } from '../homework/types';

/**
 * Persoonlijke herhaling: enkel woorden uit DEZE lijst die het kind eerder fout schreef
 * (bevestigd 'fout') of die in de spellingtrainer nog moeilijk zijn.
 * 'twijfel' en 'mogelijk-fout' tellen NIET mee: onzekere herkenning is geen fout.
 */
export function personalWords(list: WordList, results: DictationResult[], spelling: SpellingItem[], max = 12): string[] {
  const norm = (s: string) => s.trim().toLowerCase();
  const score = new Map<string, number>();
  for (const r of results.filter((x) => x.listId === list.id)) {
    for (const w of r.words) if (w.verdict === 'fout') score.set(norm(w.expected), (score.get(norm(w.expected)) ?? 0) + 2);
  }
  for (const s of spelling) if (s.lapses > 0 && s.correctStreak < 3) score.set(norm(s.word), (score.get(norm(s.word)) ?? 0) + 1);
  return list.words
    .filter((w) => (score.get(norm(w.text)) ?? 0) > 0)
    .sort((a, b) => (score.get(norm(b.text)) ?? 0) - (score.get(norm(a.text)) ?? 0))
    .slice(0, max)
    .map((w) => w.text);
}

/** Herinneringen in de app voor komende dictees en toetsen (geen pushmeldingen). */
export function upcomingDictations(lists: WordList[], today: string, days = 3): { list: WordList; inDays: number }[] {
  const t = Date.parse(today + 'T00:00:00');
  return lists
    .filter((l) => l.testDate)
    .map((l) => ({ list: l, inDays: Math.round((Date.parse(l.testDate! + 'T00:00:00') - t) / 86_400_000) }))
    .filter((x) => x.inDays >= 0 && x.inDays <= days)
    .sort((a, b) => a.inDays - b.inDays);
}

export function reminderText(inDays: number, title: string): string {
  if (inDays === 0) return `Vandaag is het dictee "${title}". Nog één keer rustig oefenen?`;
  if (inDays === 1) return `Morgen is het dictee "${title}". Even oefenen?`;
  return `Over ${inDays} dagen is het dictee "${title}".`;
}
