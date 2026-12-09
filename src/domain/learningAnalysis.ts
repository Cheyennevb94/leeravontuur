// Ouderanalyse "Leeranalyse" (deel 4, punt 7). Pure functies, geen netwerk, geen AI.
// Neutrale taal: we beschrijven wat er geoefend is, nooit een diagnose of oordeel.
// Leerbehoeften zijn gevoelige gegevens: alles blijft lokaal; enkel afdrukken op vraag van de ouder.
import type { Attempt, LedgerEntry } from './types';
import type { DictationResult, ReadingSession, SpellingItem } from '../homework/types';
import { attemptCategory } from './adaptive';
import { CATEGORIES as SPELLING_CATEGORIES, type SpellingCategory, wordCategories } from '../spelling/spelling';
import { soundGroups } from '../literacy/syllables';
import { INCLUSIVE_GAMES, type InclusiveGameId } from '../games/inclusive/data';

// ---------- Domeinen: lezen, spelling, rekenen ----------

export type Domain = 'lezen' | 'spelling' | 'rekenen';
export const DOMAIN_NAME: Record<Domain, string> = { lezen: 'Lezen', spelling: 'Spelling', rekenen: 'Rekenen' };

/** Bij welk domein hoort een leerdoel? (g2-ned-technisch → lezen, g3-ned-dictee → spelling, g2-rek-… → rekenen) */
export function goalDomain(goal: string): Domain | null {
  if (/^g[1-6]-rek-/.test(goal)) return 'rekenen';
  if (/^g[1-6]-ned-(spelling|dictee)/.test(goal)) return 'spelling';
  if (/^g[1-6]-ned-(technisch|begrijpend|luisteren|woordenschat|lezen)/.test(goal)) return 'lezen';
  return null;
}

/** Per maand en domein: aandeel in één keer juist (enkel maanden met minstens `min` pogingen). */
export function domainDevelopment(attempts: Attempt[], min = 3): { month: string; values: Record<Domain, number | null> }[] {
  const map = new Map<string, Record<Domain, { n: number; first: number }>>();
  for (const a of attempts) {
    const d = goalDomain(a.goal);
    if (!d) continue;
    const m = a.at.slice(0, 7);
    const row = map.get(m) ?? { lezen: { n: 0, first: 0 }, spelling: { n: 0, first: 0 }, rekenen: { n: 0, first: 0 } };
    row[d].n++;
    if (attemptCategory(a) === 'eerste') row[d].first++;
    map.set(m, row);
  }
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, row]) => ({
    month,
    values: Object.fromEntries((Object.keys(row) as Domain[]).map((d) => [d, row[d].n >= min ? Math.round((row[d].first / row[d].n) * 100) : null])) as Record<Domain, number | null>
  }));
}

// ---------- Spellingregels ----------

export type RuleStatus = 'extra-oefening' | 'loopt-goed' | 'weinig-gegevens';
export const RULE_STATUS_TEXT: Record<RuleStatus, string> = {
  'extra-oefening': 'Kan extra oefening gebruiken',
  'loopt-goed': 'Loopt goed',
  'weinig-gegevens': 'Nog te weinig geoefend om iets te zeggen'
};
export interface RuleRow { category: SpellingCategory; label: string; practiced: number; errors: number; status: RuleStatus }

/** Minimaal aantal geoefende woorden voor een uitspraak, en vanaf welk foutaandeel we extra oefening voorstellen. */
export const RULE_MIN_WORDS = 4;
export const RULE_EXTRA_RATE = 0.3;

/** Pure classificatie van één spellingregel. */
export function classifyRule(practiced: number, errors: number): RuleStatus {
  if (practiced < RULE_MIN_WORDS) return 'weinig-gegevens';
  return errors / practiced >= RULE_EXTRA_RATE ? 'extra-oefening' : 'loopt-goed';
}

/**
 * Welke spellingregels zijn moeilijk? Enkel bevestigde fouten ('fout') tellen:
 * twijfel en "mogelijk fout" bij handschrift tellen nooit mee (handschrift nooit automatisch fout).
 */
export function spellingRules(dictations: DictationResult[]): RuleRow[] {
  const practiced = new Map<SpellingCategory, number>();
  const errors = new Map<SpellingCategory, number>();
  for (const d of dictations) {
    for (const w of d.words) {
      if (w.verdict !== 'juist' && w.verdict !== 'fout') continue;
      const cats = new Set<SpellingCategory>(wordCategories(w.expected));
      if (w.verdict === 'fout') for (const c of w.categories) if (c in SPELLING_CATEGORIES) cats.add(c as SpellingCategory);
      for (const c of cats) practiced.set(c, (practiced.get(c) ?? 0) + 1);
      if (w.verdict === 'fout') for (const c of w.categories) if (c in SPELLING_CATEGORIES) errors.set(c as SpellingCategory, (errors.get(c as SpellingCategory) ?? 0) + 1);
    }
  }
  const order: Record<RuleStatus, number> = { 'extra-oefening': 0, 'loopt-goed': 1, 'weinig-gegevens': 2 };
  return [...practiced.entries()]
    .map(([category, n]) => ({ category, label: SPELLING_CATEGORIES[category].label, practiced: n, errors: errors.get(category) ?? 0, status: classifyRule(n, errors.get(category) ?? 0) }))
    .sort((a, b) => order[a.status] - order[b.status] || b.errors / b.practiced - a.errors / a.practiced || a.label.localeCompare(b.label));
}

// ---------- Geoefende woorden en klanken ----------

export interface WordCount { word: string; count: number }

export function practicedWords(dictations: DictationResult[], reading: ReadingSession[], spelling: SpellingItem[]): WordCount[] {
  const m = new Map<string, number>();
  const add = (w: string, n = 1) => { const k = w.trim().toLowerCase(); if (k) m.set(k, (m.get(k) ?? 0) + n); };
  for (const d of dictations) for (const w of d.words) if (w.verdict !== 'niet-gemaakt') add(w.expected);
  for (const r of reading) for (const w of r.practicedWords) add(w);
  for (const s of spelling) add(s.word, Math.max(1, s.history.length));
  return [...m.entries()].map(([word, count]) => ({ word, count })).sort((a, b) => b.count - a.count || a.word.localeCompare(b.word));
}

/** Klankgroepen (meer dan één letter, bv. oe, ui, sch) in de geoefende woorden. */
export function practicedSounds(words: WordCount[]): { sound: string; count: number }[] {
  const m = new Map<string, number>();
  for (const { word, count } of words) {
    for (const part of word.split(/\s+/)) {
      for (const u of soundGroups(part.replace(/[^\p{L}]/gu, ''))) {
        const t = u.text.toLowerCase();
        if (t.length >= 2) m.set(t, (m.get(t) ?? 0) + count);
      }
    }
  }
  return [...m.entries()].map(([sound, count]) => ({ sound, count })).sort((a, b) => b.count - a.count || a.sound.localeCompare(b.sound));
}

/** Woorden die in de spellingtrainer nog herhaald worden (nog niet 3 keer na elkaar juist). */
export function wordsToPractise(spelling: SpellingItem[], max = 12): string[] {
  return spelling.filter((s) => s.correctStreak < 3).sort((a, b) => b.lapses - a.lapses || a.word.localeCompare(b.word)).slice(0, max).map((s) => s.word);
}

// ---------- Ondersteuning ----------

export const SUPPORT_NAME: Record<string, string> = {
  voorgelezen: 'Voorlezen', lettergrepen: 'Lettergrepen', klankgroepen: 'Klankgroepen', leesliniaal: 'Leesliniaal', woordhulp: 'Woord aantikken',
  getallenlijn: 'Getallenlijn', mab: 'Rekenblokjes', tafelkaart: 'Tafelkaart', stappen: 'Stap voor stap', spraak: 'Antwoord ingesproken'
};
export const supportName = (s: string) => SUPPORT_NAME[s] ?? s;

/** Hoe vaak werd welke hulp gebruikt? Ondersteuning is geen fout en telt nooit mee voor juist/fout. */
export function supportUsage(attempts: Attempt[]): { support: string; count: number }[] {
  const m = new Map<string, number>();
  for (const a of attempts) for (const s of a.support ?? []) m.set(s, (m.get(s) ?? 0) + 1);
  return [...m.entries()].map(([support, count]) => ({ support, count })).sort((a, b) => b.count - a.count || a.support.localeCompare(b.support));
}

// ---------- Spelletjes ----------

/** Hoeveel sessies per inclusief spel (uit de ledger: één XP-boeking per beloonde sessie). */
export function gameSessions(ledger: LedgerEntry[], childId: string): { id: InclusiveGameId; title: string; sessions: number }[] {
  return INCLUSIVE_GAMES.map((g) => ({ id: g.id, title: g.title, sessions: ledger.filter((e) => e.kind === 'xp' && e.id.startsWith(`game:${childId}:${g.id}:`)).length })).filter((g) => g.sessions > 0);
}

// ---------- Aanbevelingen ----------

const RULE_GAME: Partial<Record<SpellingCategory, InclusiveGameId>> = {
  'ei-ij': 'spellingkasteel', 'au-ou': 'spellingkasteel', dubbel: 'spellingkasteel', 'd-t': 'spellingkasteel',
  klinkers: 'lettergrepen', meervoud: 'lettergrepen', verkleinwoord: 'lettergrepen', andere: 'klankentrein'
};
const DOMAIN_GAMES: Record<Domain, InclusiveGameId[]> = { lezen: ['woordendetective', 'klankentrein'], spelling: ['spellingkasteel'], rekenen: ['rekenblokjes', 'getallenjacht'] };

export interface Recommendation { game: InclusiveGameId; title: string; why: string }

/** Rustige spelletjes die passen bij wat extra oefening kan gebruiken (max. 4, zonder dubbels). */
export function recommendedGames(rules: RuleRow[], hardGoals: string[], max = 4): Recommendation[] {
  const out: Recommendation[] = [];
  const add = (game: InclusiveGameId, why: string) => {
    if (out.length >= max || out.some((r) => r.game === game)) return;
    out.push({ game, title: INCLUSIVE_GAMES.find((g) => g.id === game)!.title, why });
  };
  for (const r of rules) if (r.status === 'extra-oefening' && RULE_GAME[r.category]) add(RULE_GAME[r.category]!, `Oefent ${r.label}.`);
  for (const g of hardGoals) {
    if (/-rek-tafels/.test(g)) add('maaltafels', 'Oefent de tafels, zonder klok.');
    const d = goalDomain(g);
    if (d) for (const game of DOMAIN_GAMES[d]) add(game, `Extra oefening voor ${DOMAIN_NAME[d].toLowerCase()}.`);
  }
  return out;
}
