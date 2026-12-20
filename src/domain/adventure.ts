// Avonturenwereld (upgrade december 2026): gebieden, vondsten, medailles en
// dagmissies. Puur: geen React, geen database, zodat alles testbaar is.
//
// Regels (leeravontuur-gamification):
// - Gebieden gaan open door te leren (lessen in die maandwereld), nooit door te kopen.
// - Elke beloning heeft een vaste ledger-id: dezelfde gebeurtenis levert nooit twee keer op.
// - Geen kans, geen lootboxen, geen ranglijsten, geen reeksen die je kan "verliezen",
//   geen aftellende timers. Missies van vandaag die niet lukken, verdwijnen gewoon.
// - Missies volgen echte activiteit (lessen, vragen, oefentijd, herhalingen, spelletjes).
import type { LedgerEntry, LessonResult, Subject } from './types';

// ---------------------------------------------------------------------------
// Gebieden en vondsten per maandwereld
// ---------------------------------------------------------------------------
export interface Area { name: string; find: string; findEmoji: string }

/** Vier gebieden per wereld: het eerste is altijd open, het laatste is de eindmissie. */
export const AREAS: Record<string, [Area, Area, Area, Area]> = {
  leerbos: [{ name: 'Bospoort', find: 'Eikeltje', findEmoji: '🌰' }, { name: 'Paddenstoelenkring', find: 'Gouden blad', findEmoji: '🍂' }, { name: 'Uilenboom', find: 'Uilenveer', findEmoji: '🪶' }, { name: 'Hart van het bos', find: 'Bosster', findEmoji: '✨' }],
  drakenland: [{ name: 'Drakenpad', find: 'Drakenschub', findEmoji: '🐲' }, { name: 'Lavabrug', find: 'Warme steen', findEmoji: '🪨' }, { name: 'Eierennest', find: 'Glimmend ei', findEmoji: '🥚' }, { name: 'Vuurwerktoren', find: 'Vonk', findEmoji: '🎆' }],
  dinowereld: [{ name: 'Varenvallei', find: 'Varenblad', findEmoji: '🌿' }, { name: 'Voetsporenpad', find: 'Fossiel', findEmoji: '🐚' }, { name: 'Vulkaanuitzicht', find: 'Lavasteentje', findEmoji: '🌋' }, { name: 'Dinonest', find: 'Dino-ei', findEmoji: '🥚' }],
  sneeuwrijk: [{ name: 'Sneeuwpoort', find: 'Sneeuwvlok', findEmoji: '❄️' }, { name: 'Pinguïnmeer', find: 'Pinguïnveer', findEmoji: '🐧' }, { name: 'IJsgrot', find: 'IJskristal', findEmoji: '💎' }, { name: 'IJspaleis', find: 'Paleisster', findEmoji: '⭐' }],
  ruimte: [{ name: 'Lanceerplaats', find: 'Ruimtesteen', findEmoji: '🪨' }, { name: 'Maankrater', find: 'Maanstof', findEmoji: '🌙' }, { name: 'Ringplaneet', find: 'Komeetstaart', findEmoji: '☄️' }, { name: 'Sterrenkaart', find: 'Sterrenkaart', findEmoji: '🗺️' }],
  kasteel: [{ name: 'Ophaalbrug', find: 'Sleuteltje', findEmoji: '🗝️' }, { name: 'Rozentuin', find: 'Roos', findEmoji: '🌹' }, { name: 'Torenkamer', find: 'Toverboek', findEmoji: '📖' }, { name: 'Toverdeur', find: 'Gouden sleutel', findEmoji: '🔑' }],
  safari: [{ name: 'Savannepad', find: 'Acaciablad', findEmoji: '🍃' }, { name: 'Giraffenbos', find: 'Giraffenvlek', findEmoji: '🦒' }, { name: 'Leeuwenrots', find: 'Pootafdruk', findEmoji: '🐾' }, { name: 'Waterplaats', find: 'Waterdruppel', findEmoji: '💧' }],
  onderwater: [{ name: 'Koraalrif', find: 'Schelpje', findEmoji: '🐚' }, { name: 'Schildpadgrot', find: 'Zeester', findEmoji: '⭐' }, { name: 'Inktvisbos', find: 'Zeepaardje', findEmoji: '🫧' }, { name: 'Parelschelp', find: 'Parel', findEmoji: '🦪' }],
  wolkenrijk: [{ name: 'Regenboogtrap', find: 'Regendruppel', findEmoji: '💧' }, { name: 'Vliegerweide', find: 'Vlieger', findEmoji: '🪁' }, { name: 'Ballonhaven', find: 'Ballon', findEmoji: '🎈' }, { name: 'Wolkenkasteel', find: 'Regenboogsteen', findEmoji: '🌈' }],
  kampioenen: [{ name: 'Oefenveld', find: 'Fluitje', findEmoji: '📯' }, { name: 'Doelpaal', find: 'Bal', findEmoji: '⚽' }, { name: 'Podium', find: 'Lint', findEmoji: '🎀' }, { name: 'Erebaan', find: 'Beker', findEmoji: '🏆' }],
  schateiland: [{ name: 'Strand', find: 'Schelp', findEmoji: '🐚' }, { name: 'Papegaaienbos', find: 'Papegaaienveer', findEmoji: '🦜' }, { name: 'Grot', find: 'Kompas', findEmoji: '🧭' }, { name: 'Schatkist', find: 'Goudstuk', findEmoji: '🪙' }],
  vakantie: [{ name: 'Camping', find: 'Dennenappel', findEmoji: '🌲' }, { name: 'Fietspad', find: 'Fietsbel', findEmoji: '🚲' }, { name: 'IJsjeskraam', find: 'IJsje', findEmoji: '🍦' }, { name: 'Bergtop', find: 'Rugzakspeld', findEmoji: '🎒' }]
};

/** Vanaf welk deel van de lessen van de maand een gebied opengaat. */
export const AREA_THRESHOLDS = [0, 1 / 3, 2 / 3, 1] as const;

export interface AreaState extends Area { index: number; open: boolean; /** Nog zoveel lessen tot dit gebied opengaat (0 = open). */ lessonsToGo: number }

/** Gebieden van een wereld volgens het aantal afgewerkte lessen in die maand. */
export function areaStates(worldId: string, done: number, total: number): AreaState[] {
  const list = AREAS[worldId] ?? AREAS.leerbos;
  return list.map((a, i) => {
    const need = i === 0 ? 0 : Math.max(1, Math.ceil(AREA_THRESHOLDS[i] * total));
    const go = Math.max(0, need - Math.max(0, done));
    return { ...a, index: i, open: total > 0 ? go === 0 : i === 0, lessonsToGo: total > 0 ? go : 0 };
  });
}

// ---------------------------------------------------------------------------
// Medailles
// ---------------------------------------------------------------------------
export type MedalTier = 'brons' | 'zilver' | 'goud';
export interface Medal { id: string; title: string; tier: MedalTier; worldId?: string; emoji: string; coins: number }

const TIER_TITLE: Record<MedalTier, string> = { brons: 'Bronzen', zilver: 'Zilveren', goud: 'Gouden' };

/** Wereldmedailles: brons (een derde), zilver (twee derde), goud (alle lessen van de maand). */
export function worldMedals(world: { id: string; name: string; emoji: string }, yearLabel: string, done: number, total: number): Medal[] {
  if (total <= 0) return [];
  const tiers: MedalTier[] = [];
  if (done >= Math.ceil(total / 3)) tiers.push('brons');
  if (done >= Math.ceil((2 * total) / 3)) tiers.push('zilver');
  if (done >= total) tiers.push('goud');
  return tiers.map((t) => ({ id: `wereld-${world.id}-${yearLabel.replace(/[^0-9-]/g, '')}-${t}`, title: `${TIER_TITLE[t]} medaille ${world.name.replace(/^(Het|De) /, '').toLowerCase()}`, tier: t, worldId: world.id, emoji: world.emoji, coins: t === 'goud' ? 15 : t === 'zilver' ? 10 : 5 }));
}

/** Missiemedailles: voor het aantal afgewerkte dagmissies (hoeft niet na elkaar). */
export const MISSION_MEDALS = [
  { n: 3, tier: 'brons' as const, title: 'Missiestarter' },
  { n: 15, tier: 'zilver' as const, title: 'Missieheld' },
  { n: 45, tier: 'goud' as const, title: 'Missiekampioen' },
  { n: 100, tier: 'goud' as const, title: 'Grote ontdekker' }
];
export function missionMedals(completedMissions: number): Medal[] {
  return MISSION_MEDALS.filter((m) => completedMissions >= m.n).map((m) => ({ id: `missies-${m.n}`, title: m.title, tier: m.tier, emoji: '🧭', coins: m.tier === 'goud' ? 15 : m.tier === 'zilver' ? 10 : 5 }));
}

// ---------------------------------------------------------------------------
// Dagmissies
// ---------------------------------------------------------------------------
export interface DayActivity {
  lessons: number;
  questions: number;
  correctFirst: number;
  minutes: number;
  reviews: number;
  games: number;
  bySubject: Record<Subject, number>;
}

export interface MissionDef { id: string; title: string; goal: number; measure: (a: DayActivity) => number }

export const MISSION_POOL: Record<string, MissionDef> = {
  'les-1': { id: 'les-1', title: 'Maak een les af', goal: 1, measure: (a) => a.lessons },
  'les-2': { id: 'les-2', title: 'Maak twee lessen af', goal: 2, measure: (a) => a.lessons },
  'vragen-10': { id: 'vragen-10', title: 'Beantwoord 10 vragen', goal: 10, measure: (a) => a.questions },
  'minuten-10': { id: 'minuten-10', title: 'Oefen 10 minuten', goal: 10, measure: (a) => a.minutes },
  'juist-5': { id: 'juist-5', title: '5 vragen in één keer juist', goal: 5, measure: (a) => a.correctFirst },
  'rekenen-1': { id: 'rekenen-1', title: 'Maak een rekenles', goal: 1, measure: (a) => a.bySubject.rekenen },
  'taal-1': { id: 'taal-1', title: 'Maak een les Nederlands', goal: 1, measure: (a) => a.bySubject.nederlands },
  'wo-1': { id: 'wo-1', title: 'Ontdek iets in wereldoriëntatie', goal: 1, measure: (a) => a.bySubject.wo },
  'spel-1': { id: 'spel-1', title: 'Speel een leerspelletje', goal: 1, measure: (a) => a.games },
  'herhaal-1': { id: 'herhaal-1', title: 'Doe een herhaling van vroeger', goal: 1, measure: (a) => a.reviews }
};

/** Drie vakken voor drie plaatsen: altijd haalbaar, altijd verschillend. */
const SLOTS: string[][] = [
  ['les-1', 'vragen-10', 'minuten-10'],
  ['rekenen-1', 'taal-1', 'wo-1', 'juist-5'],
  ['spel-1', 'les-2', 'juist-5', 'herhaal-1']
];

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/**
 * De drie missies van vandaag: vast per kind en per dag (geen toeval bij het
 * tonen: herladen geeft dezelfde missies). Herhaling enkel als er iets te herhalen is.
 */
export function dailyMissions(childId: string, day: string, opts: { reviewsDue?: boolean } = {}): MissionDef[] {
  const out: MissionDef[] = [];
  SLOTS.forEach((slot, i) => {
    const options = slot.filter((id) => !out.some((m) => m.id === id) && (id !== 'herhaal-1' || opts.reviewsDue));
    out.push(MISSION_POOL[options[hash(`${childId}|${day}|${i}`) % options.length]]);
  });
  return out;
}

export interface MissionStatus { def: MissionDef; progress: number; done: boolean }
export function missionStatus(missions: MissionDef[], a: DayActivity): MissionStatus[] {
  return missions.map((def) => { const p = Math.max(0, def.measure(a)); return { def, progress: Math.min(def.goal, p), done: p >= def.goal }; });
}

/** Activiteit van één dag uit resultaten, pogingen en spelletjes in de ledger. */
export function dayActivity(day: string, results: Pick<LessonResult, 'lessonId' | 'subject' | 'seconds' | 'at' | 'total'>[], attempts: { at: string; correct: boolean; firstTry: boolean }[], ledger: Pick<LedgerEntry, 'id' | 'at'>[], localDay: (d: Date) => string): DayActivity {
  const on = (iso: string) => localDay(new Date(iso)) === day;
  const res = results.filter((r) => on(r.at));
  const lessons = new Set<string>();
  const bySubject: Record<Subject, number> = { rekenen: 0, nederlands: 0, wo: 0, arabisch: 0 };
  let reviews = 0;
  let seconds = 0;
  for (const r of res) {
    seconds += r.seconds;
    if (r.lessonId.startsWith('review-')) { reviews++; continue; }
    if (!lessons.has(r.lessonId)) bySubject[r.subject]++;
    lessons.add(r.lessonId);
  }
  const att = attempts.filter((x) => on(x.at));
  return {
    lessons: lessons.size,
    questions: att.length,
    correctFirst: att.filter((x) => x.correct && x.firstTry).length,
    minutes: Math.floor(seconds / 60),
    reviews,
    games: ledger.filter((e) => e.id.startsWith('game:') && on(e.at)).length,
    bySubject
  };
}

// ---------------------------------------------------------------------------
// Boekingen (idempotent: vaste ids)
// ---------------------------------------------------------------------------
export const MISSION_COINS = 3;
export const MISSION_XP = 5;
export const ALL_MISSIONS_COINS = 5;

export function missionBookings(childId: string, day: string, statuses: MissionStatus[], at: string): LedgerEntry[] {
  const out: LedgerEntry[] = [];
  for (const s of statuses) {
    if (!s.done) continue;
    out.push({ id: `missie:${childId}:${day}:${s.def.id}`, childId, kind: 'coins', amount: MISSION_COINS, reason: `Missie: ${s.def.title}`, at });
    out.push({ id: `missie-xp:${childId}:${day}:${s.def.id}`, childId, kind: 'xp', amount: MISSION_XP, reason: `Missie: ${s.def.title}`, at });
  }
  if (statuses.length > 0 && statuses.every((s) => s.done)) out.push({ id: `missies-alle:${childId}:${day}`, childId, kind: 'coins', amount: ALL_MISSIONS_COINS, reason: 'Alle missies van vandaag', at });
  return out;
}

export function medalBookings(childId: string, medals: Medal[], at: string): LedgerEntry[] {
  return medals.map((m) => ({ id: `medaille:${childId}:${m.id}`, childId, kind: 'coins' as const, amount: m.coins, reason: `Medaille: ${m.title}`, at }));
}

/** Vondsten van open gebieden (het startgebied telt niet: dat is altijd open). */
export function findBookings(childId: string, worldId: string, yearLabel: string, areas: AreaState[], at: string): LedgerEntry[] {
  const y = yearLabel.replace(/[^0-9-]/g, '');
  return areas.filter((a) => a.open && a.index > 0).map((a) => ({ id: `vondst:${childId}:${worldId}:${y}:${a.index}`, childId, kind: 'coins' as const, amount: 2, reason: `Vondst: ${a.find}`, at }));
}

/** Aantal afgewerkte dagmissies (uit de ledger): telt voor de missiemedailles. */
export function completedMissionCount(ledger: Pick<LedgerEntry, 'id'>[]): number {
  return ledger.filter((e) => e.id.startsWith('missie:')).length;
}

/** Verdiende medailles uit de ledger (voor de verzameling). */
export function earnedMedalIds(ledger: Pick<LedgerEntry, 'id' | 'childId'>[]): string[] {
  return ledger.filter((e) => e.id.startsWith('medaille:')).map((e) => e.id.slice(`medaille:${e.childId}:`.length));
}
