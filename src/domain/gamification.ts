// Pure gamification-logica. Geen kansmechanismen, geen strafpunten.
import type { LedgerEntry, LessonResult, Subject } from './types';

/** XP-drempels voor 20 levels. Level 1 begint bij 0 XP. */
export const LEVEL_THRESHOLDS: number[] = Array.from({ length: 20 }, (_, i) =>
  i === 0 ? 0 : Math.round(60 * i + 12 * i * i)
);

export const LEVEL_NAMES = [
  'Ontdekker', 'Speurneus', 'Puzzelaar', 'Doorzetter', 'Lezer', 'Rekenvriend', 'Uitvinder',
  'Verkenner', 'Sterrenkijker', 'Bouwer', 'Wereldreiziger', 'Denker', 'Kenner', 'Kapitein',
  'Expeditieleider', 'Wijze uil', 'Meesterlezer', 'Rekenmeester', 'Held van de week', 'Leeravonturier'
];

export function levelForXp(xp: number): { level: number; name: string; current: number; next: number | null; progress: number } {
  let level = 1;
  for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) if (xp >= LEVEL_THRESHOLDS[i]) level = i + 1;
  const current = LEVEL_THRESHOLDS[level - 1];
  const next = level < 20 ? LEVEL_THRESHOLDS[level] : null;
  const progress = next === null ? 1 : (xp - current) / (next - current);
  return { level, name: LEVEL_NAMES[level - 1], current, next, progress };
}

export function totals(entries: LedgerEntry[]): { xp: number; coins: number } {
  let xp = 0;
  let coins = 0;
  for (const e of entries) {
    if (e.kind === 'xp') xp += Math.max(0, e.amount); // XP kan nooit dalen
    else coins += e.amount;
  }
  return { xp, coins: Math.max(0, coins) };
}

export interface AwardInput {
  childId: string;
  lessonId: string;
  sessionId: string;
  result: Pick<LessonResult, 'correctFirstTry' | 'correctAfterHint' | 'total' | 'correctAfterRetry'>;
  challengeBonus?: boolean;
  previousBestFirstTry: number | null; // null = eerste keer
  day: string; // YYYY-MM-DD
  at: string;
}

/**
 * Berekent beloningen voor een afgewerkte les. Elke boeking heeft een
 * deterministische id, zodat herladen of dubbel klikken niets dubbel boekt.
 * - Inzet: elke beantwoorde vraag levert XP op, ook na hulp.
 * - Verbetering: hogere score dan vorige keer geeft extra XP.
 * - Munten: één keer per les per dag, zodat herhalen geen muntenfarm wordt.
 */
export function lessonAwards(a: AwardInput): LedgerEntry[] {
  const { correctFirstTry, correctAfterHint, total } = a.result;
  const correctAfterRetry = a.result.correctAfterRetry ?? 0;
  const effort = total * 2;
  // inzet telt: ook juist na opnieuw proberen of na een hint levert XP op
  const skill = correctFirstTry * 8 + correctAfterRetry * 6 + correctAfterHint * 5;
  const repeat = a.previousBestFirstTry !== null;
  const base = 15 + effort + skill;
  const xp = repeat ? Math.round(base * 0.6) : base;
  const improved = repeat && correctFirstTry > (a.previousBestFirstTry ?? 0);
  const out: LedgerEntry[] = [
    { id: `xp:${a.childId}:${a.lessonId}:${a.sessionId}`, childId: a.childId, kind: 'xp', amount: xp, reason: repeat ? 'Les herhaald' : 'Les afgewerkt', at: a.at },
    { id: `coins:${a.childId}:${a.lessonId}:${a.day}`, childId: a.childId, kind: 'coins', amount: 5 + Math.ceil((correctFirstTry + correctAfterRetry + correctAfterHint) / 2), reason: 'Les afgewerkt', at: a.at }
  ];
  if (a.challengeBonus) out.push({ id: `xp-uitdaging:${a.childId}:${a.lessonId}:${a.sessionId}`, childId: a.childId, kind: 'xp', amount: 10, reason: 'Extra uitdaging geprobeerd', at: a.at });
  if (improved) {
    out.push({ id: `xp-beter:${a.childId}:${a.lessonId}:${a.sessionId}`, childId: a.childId, kind: 'xp', amount: 15, reason: 'Beter dan vorige keer', at: a.at });
  }
  return out;
}

export interface Stats {
  lessonsDone: number;
  lessonsBySubject: Record<Subject, number>;
  correctFirstTry: number;
  /** Juist na hulp van de coach (tip, stappen, minder keuzes, voorbeeld). */
  correctAfterHint: number;
  /** Juist na een nieuwe poging, zonder hulp (v3.1; oudere resultaten tellen als 0). */
  correctAfterRetry: number;
  /** Lessen die bij een herhaling beter gingen dan de vorige beste keer. */
  improvedLessons: number;
  perfectLessons: number;
  daysPracticed: number;
  gamesPlayed: number;
  level: number;
  rewardsBought: number;
  reviewDone: number;
  arabicLevel: number;
  weeksCompleted: number;
}

export interface BadgeDef {
  id: string;
  title: string;
  emoji: string;
  description: string;
  test: (s: Stats) => boolean;
}

const subj = (s: Subject, n: number, title: string, emoji: string): BadgeDef => ({
  id: `vak-${s}-${n}`,
  title,
  emoji,
  description: `${n} lessen ${s === 'wo' ? 'wereldoriëntatie' : s} afgewerkt`,
  test: (st) => st.lessonsBySubject[s] >= n
});

/** 50 badges. Ze belonen inzet, oefenen, verbeteren en vooruitgang. */
export const BADGES: BadgeDef[] = [
  ...[1, 5, 10, 25, 50, 100, 150, 200].map((n, i) => ({
    id: `lessen-${n}`,
    title: ['Eerste stap', 'Op weg', 'Tien keer top', 'Volhouder', 'Halve honderd', 'Honderdklapper', 'Superleerder', 'Jaarheld'][i],
    emoji: ['👣', '🚶', '🔟', '💪', '🏅', '💯', '🦸', '🏆'][i],
    description: `${n} ${n === 1 ? 'les' : 'lessen'} afgewerkt`,
    test: (s: Stats) => s.lessonsDone >= n
  })),
  ...([
    subj('rekenen', 1, 'Rekenstart', '➕'), subj('rekenen', 10, 'Rekenvriend', '🧮'), subj('rekenen', 30, 'Rekenkei', '📐'), subj('rekenen', 60, 'Getallenheld', '🔢'),
    subj('nederlands', 1, 'Woordstart', '🔤'), subj('nederlands', 10, 'Woordvriend', '📖'), subj('nederlands', 30, 'Taalkei', '✏️'), subj('nederlands', 60, 'Verhalenheld', '📚'),
    subj('wo', 1, 'Wereldstart', '🌍'), subj('wo', 10, 'Natuurvriend', '🌱'), subj('wo', 25, 'Onderzoeker', '🔬'), subj('wo', 45, 'Wereldkenner', '🗺️'),
    subj('arabisch', 1, 'Eerste letter', '🌙'), subj('arabisch', 10, 'Lettervriend', '✨'), subj('arabisch', 25, 'Leesster', '⭐'), subj('arabisch', 50, 'Doorzetter Arabisch', '🌟')
  ]),
  ...[10, 50, 100, 250, 500, 1000].map((n, i) => ({
    id: `juist-${n}`,
    title: ['Tien juist', 'Scherp', 'Honderd juist', 'Sterk bezig', 'Kei', 'Duizendpoot'][i],
    emoji: ['🎯', '🏹', '💎', '🧠', '🦉', '🐙'][i],
    description: `${n} vragen in één keer juist`,
    test: (s: Stats) => s.correctFirstTry >= n
  })),
  ...[5, 25, 100].map((n, i) => ({
    id: `hulp-${n}`,
    title: ['Hulp gebruikt', 'Slimme vrager', 'Leert van fouten'][i],
    emoji: ['🙋', '💡', '🌈'][i],
    description: `${n} vragen juist na een hint of uitleg`,
    test: (s: Stats) => s.correctAfterHint >= n
  })),
  ...[1, 5, 20].map((n, i) => ({
    id: `perfect-${n}`,
    title: ['Foutloos', 'Vijf keer foutloos', 'Precisiekampioen'][i],
    emoji: ['⭐', '🌠', '👑'][i],
    description: `${n} ${n === 1 ? 'les' : 'lessen'} helemaal in één keer juist`,
    test: (s: Stats) => s.perfectLessons >= n
  })),
  ...[3, 10, 30, 60, 100].map((n, i) => ({
    id: `dagen-${n}`,
    title: ['Drie dagen', 'Tien dagen', 'Een maand vol', 'Zestig dagen', 'Honderd dagen'][i],
    emoji: ['📅', '🗓️', '🌙', '🌳', '🎉'][i],
    description: `Op ${n} verschillende dagen geoefend (hoeft niet na elkaar)`,
    test: (s: Stats) => s.daysPracticed >= n
  })),
  ...[1, 10, 30].map((n, i) => ({
    id: `spel-${n}`,
    title: ['Speler', 'Spelvriend', 'Spelkampioen'][i],
    emoji: ['🎲', '🧩', '🕹️'][i],
    description: `${n} leerspelletjes gespeeld`,
    test: (s: Stats) => s.gamesPlayed >= n
  })),
  ...[5, 10, 15, 20].map((n) => ({
    id: `level-${n}`,
    title: `Level ${n}`,
    emoji: n === 20 ? '🚀' : '📈',
    description: `Level ${n} bereikt`,
    test: (s: Stats) => s.level >= n
  })),
  { id: 'herhaling-10', title: 'Herhaalkampioen', emoji: '🔁', description: '10 herhaalvragen gemaakt', test: (s) => s.reviewDone >= 10 },
  { id: 'herhaling-50', title: 'Geheugenmeester', emoji: '🧠', description: '50 herhaalvragen gemaakt', test: (s) => s.reviewDone >= 50 },
  { id: 'beloning-1', title: 'Gespaard!', emoji: '🎁', description: 'Eerste beloning gekozen', test: (s) => s.rewardsBought >= 1 },
  ...[5, 25, 100].map((n, i) => ({
    id: `doorzet-${n}`,
    title: ['Nog eens geprobeerd', 'Doorzetter', 'Geeft nooit op'][i],
    emoji: ['🔁', '🧗', '🦾'][i],
    description: `${n} vragen juist na een nieuwe poging, zonder hulp`,
    test: (s: Stats) => s.correctAfterRetry >= n
  })),
  ...[1, 5, 20].map((n, i) => ({
    id: `beter-${n}`,
    title: ['Beter dan vorige keer', 'Groeier', 'Groeikampioen'][i],
    emoji: ['📈', '🌱', '🌳'][i],
    description: `${n} ${n === 1 ? 'les' : 'lessen'} opnieuw gedaan en beter dan de vorige keer`,
    test: (s: Stats) => s.improvedLessons >= n
  })),
  { id: 'week-1', title: 'Weekdoel', emoji: '✅', description: 'Een volledige week afgewerkt', test: (s) => s.weeksCompleted >= 1 },
  { id: 'week-4', title: 'Maanddoel', emoji: '🗓️', description: 'Vier volledige weken afgewerkt', test: (s) => s.weeksCompleted >= 4 }
];

/** Trofeeën: grote mijlpalen per vak en per programmamaand. */
export const TROPHIES = [
  { id: 'trofee-start', title: 'Startevaluatie gedaan', emoji: '🏁', test: (s: Stats) => s.lessonsDone >= 4 },
  { id: 'trofee-kwart', title: 'Kwart van het jaar', emoji: '🥉', test: (s: Stats) => s.weeksCompleted >= 13 },
  { id: 'trofee-half', title: 'Half jaar', emoji: '🥈', test: (s: Stats) => s.weeksCompleted >= 26 },
  { id: 'trofee-jaar', title: 'Heel jaar', emoji: '🥇', test: (s: Stats) => s.weeksCompleted >= 52 },
  // v3.1: trofeeën per vak
  { id: 'trofee-rekenen', title: 'Rekentrofee', emoji: '🧮', test: (s: Stats) => s.lessonsBySubject.rekenen >= 25 },
  { id: 'trofee-nederlands', title: 'Taaltrofee', emoji: '📚', test: (s: Stats) => s.lessonsBySubject.nederlands >= 25 },
  { id: 'trofee-wo', title: 'Ontdekkerstrofee', emoji: '🔭', test: (s: Stats) => s.lessonsBySubject.wo >= 20 },
  { id: 'trofee-arabisch', title: 'Lettertrofee Arabisch', emoji: '🌙', test: (s: Stats) => s.lessonsBySubject.arabisch >= 12 }
];

/** Mijlpalen op de avonturenkaart: elke programmamaand die helemaal af is. Afgeleid, niet bewaard. */
export const MILESTONES = Array.from({ length: 12 }, (_, i) => ({ month: i + 1, title: `Maand ${i + 1} afgewerkt`, emoji: ['🌱', '🍂', '🎃', '❄️', '⛄', '🌨️', '🌷', '🐣', '🌼', '☀️', '🏖️', '🎓'][i] }));

/** Stickers: vrij te spelen per afgewerkte week, gekoppeld aan het thema. */
export const STICKERS = ['🦋', '🌈', '🚀', '🦕', '⚽', '🐠', '🌻', '🦄', '🌙', '🐢', '🍀', '🪐', '🐬', '🦖', '🏵️', '🐝', '🌵', '🍄', '🐧', '🦜', '🐳', '🌟', '🎈', '🪁', '🧸', '🐞'];

/** Avataraccessoires: te kopen met munten (digitaal) of vrij te spelen via levels. */
export const ACCESSORIES = [
  { id: 'pet', emoji: '🧢', title: 'Pet', level: 2 },
  { id: 'kroon', emoji: '👑', title: 'Kroon', level: 5 },
  { id: 'bril', emoji: '🕶️', title: 'Zonnebril', level: 3 },
  { id: 'strik', emoji: '🎀', title: 'Strik', level: 2 },
  { id: 'helm', emoji: '⛑️', title: 'Helm', level: 4 },
  { id: 'hoed', emoji: '🎩', title: 'Hoge hoed', level: 6 },
  { id: 'medaille', emoji: '🎖️', title: 'Medaille', level: 8 },
  { id: 'sjaal', emoji: '🧣', title: 'Sjaal', level: 7 },
  { id: 'raket', emoji: '🚀', title: 'Raketrugzak', level: 10 },
  { id: 'toverstaf', emoji: '🪄', title: 'Toverstaf', level: 12 }
];

export function earnedBadges(s: Stats): string[] {
  return BADGES.filter((b) => b.test(s)).map((b) => b.id);
}
