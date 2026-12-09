// Inclusieve spelletjes (fase 8 december): pure generatoren, geen UI.
// Alle antwoorden worden berekend of komen uit nagekeken lijsten in src/content.
// Geen timers, geen levens, geen "game over": een fout geeft een tip en het kind probeert opnieuw.
import type { Grade } from '../../domain/types';
import { int, pick, sample, shuffle, type Rand } from '../../domain/rng';
import { READ_WORDS, SENTENCES, SPELLING_PAIRS, SYNONYMS, OPPOSITES } from '../../content/dutchData';
import { G1_OPPOSITES, G1_SENTENCES, G1_SPELLING, G1_WORDS, OPPOSITES_UPPER, SPELLING_UPPER, SYLLABLES, SYNONYMS_UPPER } from '../../content/dutchGradesData';
import { soundGroups, syllables } from '../../literacy/syllables';
import { CATEGORIES, wordCategories } from '../../spelling/spelling';

export type InclusiveGameId =
  | 'klankentrein' | 'lettergrepen' | 'woordenbos' | 'spellingkasteel' | 'woordendetective'
  | 'rekenblokjes' | 'getallenjacht' | 'maaltafels' | 'woordgeheugen';

export interface InclusiveGameInfo {
  id: InclusiveGameId;
  title: string;
  emoji: string;
  description: string;
  /** Maandwereld uit domain/worlds.ts (kleuren en decor). */
  world: string;
  subject: 'nederlands' | 'rekenen';
  /** Waarover het spel gaat (voor de ouderanalyse en aanbevelingen). */
  focus: string;
}

export const INCLUSIVE_GAMES: InclusiveGameInfo[] = [
  { id: 'klankentrein', title: 'Klankentrein', emoji: '🚂', description: 'Zet de klanken in de wagonnetjes.', world: 'vakantie', subject: 'nederlands', focus: 'klanken' },
  { id: 'lettergrepen', title: 'Lettergrepenpuzzel', emoji: '🧩', description: 'Leg de stukjes van het woord.', world: 'dinowereld', subject: 'nederlands', focus: 'lettergrepen' },
  { id: 'woordenbos', title: 'Woordenschatbos', emoji: '🌳', description: 'Zoek woorden die bij elkaar horen.', world: 'leerbos', subject: 'nederlands', focus: 'woordenschat' },
  { id: 'spellingkasteel', title: 'Spellingkasteel', emoji: '🏰', description: 'ei of ij, au of ou, één of twee letters?', world: 'kasteel', subject: 'nederlands', focus: 'spelling' },
  { id: 'woordendetective', title: 'Woordendetective', emoji: '🔍', description: 'Zoek het woord met de klank.', world: 'sneeuwrijk', subject: 'nederlands', focus: 'lezen' },
  { id: 'rekenblokjes', title: 'Rekenblokjesavontuur', emoji: '🧱', description: 'Bouw het getal met staafjes en blokjes.', world: 'ruimte', subject: 'rekenen', focus: 'getallen' },
  { id: 'getallenjacht', title: 'Getallenjacht', emoji: '🔭', description: 'Welk getal staat bij de ster?', world: 'safari', subject: 'rekenen', focus: 'getallenlijn' },
  { id: 'maaltafels', title: 'Maaltafellandschap', emoji: '🌼', description: 'Laat het landschap groeien met een tafel.', world: 'schateiland', subject: 'rekenen', focus: 'tafels' },
  { id: 'woordgeheugen', title: 'Woordgeheugen', emoji: '🐚', description: 'Zoek het woord bij het plaatje.', world: 'onderwater', subject: 'nederlands', focus: 'lezen' }
];

export const INCLUSIVE_ROUNDS = 6;

// ---------- Rondetypes ----------

export interface Piece { id: string; text: string }
/** Stukjes in de juiste volgorde leggen (klanken, lettergrepen). */
export interface SequenceRound { kind: 'sequence'; id: string; prompt: string; word: string; emoji?: string; pieces: Piece[]; answer: string[]; hint: string; explain: string }
/** Eén juiste keuze. */
export interface ChoiceRound { kind: 'choice'; id: string; prompt: string; visual?: string; options: string[]; answer: string; hint: string; explain: string; line?: NumberLine }
/** Tik het juiste woord in de zin. */
export interface DetectiveRound { kind: 'detective'; id: string; prompt: string; words: string[]; answerIndex: number; hint: string; explain: string }
/** Bouw een getal met MAB-materiaal (honderdplaten, staven, blokjes). */
export interface BuildRound { kind: 'build'; id: string; prompt: string; target: number; units: (1 | 10 | 100)[]; hint: string; explain: string }
export interface NumberLine { min: number; max: number; step: number; mark: number; decimals: number }

export type GameRound = SequenceRound | ChoiceRound | DetectiveRound | BuildRound;

const clean = (w: string) => w.replace(/[.,!?;:]/g, '');

// ---------- Klankentrein ----------

export function klankentrein(r: Rand, g: Grade): SequenceRound[] {
  // 1ste–2de leerjaar korte woorden, daarna ook langere woorden uit dezelfde nagekeken lijst.
  const pool = g <= 2 ? G1_WORDS.filter((w) => w.sounds.length <= 4) : G1_WORDS;
  return sample(r, pool, INCLUSIVE_ROUNDS).map((w, i) => ({
    kind: 'sequence', id: `klank-${i}`, prompt: 'Zeg het woord langzaam. Welke klank hoor je eerst, en dan?', word: w.word, emoji: w.emoji,
    pieces: shuffle(r, w.sounds.map((s, k) => ({ id: `${k}`, text: s }))), answer: w.sounds,
    hint: `Het woord heeft ${w.sounds.length} klanken. Tik op de klank die je eerst hoort.`,
    explain: `${w.word}: ${w.sounds.join(' - ')}.`
  }));
}

// ---------- Lettergrepenpuzzel ----------

/** Nagekeken woorden met hun lettergrepen zoals op school (1ste–3de leerjaar). */
export const SYLLABLE_WORDS: { word: string; parts: string[]; emoji: string; grade: 1 | 2 | 3 }[] = [
  { word: 'appel', parts: ['ap', 'pel'], emoji: '🍎', grade: 1 },
  { word: 'tafel', parts: ['ta', 'fel'], emoji: '🍽️', grade: 1 },
  { word: 'vogel', parts: ['vo', 'gel'], emoji: '🐦', grade: 1 },
  { word: 'lepel', parts: ['le', 'pel'], emoji: '🥄', grade: 1 },
  { word: 'auto', parts: ['au', 'to'], emoji: '🚗', grade: 1 },
  { word: 'robot', parts: ['ro', 'bot'], emoji: '🤖', grade: 1 },
  { word: 'emmer', parts: ['em', 'mer'], emoji: '🪣', grade: 1 },
  { word: 'kippen', parts: ['kip', 'pen'], emoji: '🐔', grade: 2 },
  { word: 'bakker', parts: ['bak', 'ker'], emoji: '🥖', grade: 2 },
  { word: 'zomer', parts: ['zo', 'mer'], emoji: '☀️', grade: 2 },
  { word: 'winter', parts: ['win', 'ter'], emoji: '⛄', grade: 2 },
  { word: 'vlinder', parts: ['vlin', 'der'], emoji: '🦋', grade: 2 },
  { word: 'raket', parts: ['ra', 'ket'], emoji: '🚀', grade: 2 },
  { word: 'banaan', parts: ['ba', 'naan'], emoji: '🍌', grade: 2 },
  { word: 'konijn', parts: ['ko', 'nijn'], emoji: '🐰', grade: 2 },
  { word: 'zebra', parts: ['ze', 'bra'], emoji: '🦓', grade: 2 },
  { word: 'bloemen', parts: ['bloe', 'men'], emoji: '💐', grade: 2 },
  { word: 'wolken', parts: ['wol', 'ken'], emoji: '☁️', grade: 2 },
  { word: 'meisje', parts: ['meis', 'je'], emoji: '👧', grade: 2 },
  { word: 'boterham', parts: ['bo', 'ter', 'ham'], emoji: '🥪', grade: 2 },
  { word: 'olifant', parts: ['o', 'li', 'fant'], emoji: '🐘', grade: 2 },
  { word: 'paraplu', parts: ['pa', 'ra', 'plu'], emoji: '☂️', grade: 3 },
  { word: 'regenboog', parts: ['re', 'gen', 'boog'], emoji: '🌈', grade: 3 },
  { word: 'helikopter', parts: ['he', 'li', 'kop', 'ter'], emoji: '🚁', grade: 3 },
  { word: 'dinosaurus', parts: ['di', 'no', 'sau', 'rus'], emoji: '🦕', grade: 3 },
  { word: 'sneeuwman', parts: ['sneeuw', 'man'], emoji: '⛄', grade: 3 },
  { word: 'aardbei', parts: ['aard', 'bei'], emoji: '🍓', grade: 3 },
  { word: 'schildpad', parts: ['schild', 'pad'], emoji: '🐢', grade: 3 },
  { word: 'kerstboom', parts: ['kerst', 'boom'], emoji: '🎄', grade: 3 },
  { word: 'piraten', parts: ['pi', 'ra', 'ten'], emoji: '🏴‍☠️', grade: 3 }
];

/** Woorden waarvoor de lettergreepfunctie hetzelfde geeft als de nagekeken lijst (enkel die gebruiken we). */
export function syllablePool(g: Grade): { word: string; parts: string[]; emoji?: string }[] {
  if (g >= 4) return SYLLABLES.filter((s) => s.grade <= g).map((s) => ({ word: s.parts.join(''), parts: s.parts }));
  return SYLLABLE_WORDS.filter((w) => w.grade <= Math.max(2, g) && syllables(w.word).join('-') === w.parts.join('-'));
}

export function lettergrepen(r: Rand, g: Grade): SequenceRound[] {
  return sample(r, syllablePool(g), INCLUSIVE_ROUNDS).map((w, i) => ({
    kind: 'sequence', id: `greep-${i}`, prompt: 'Klap het woord. Leg de stukjes in de juiste volgorde.', word: w.word, emoji: w.emoji,
    pieces: shuffle(r, w.parts.map((p, k) => ({ id: `${k}`, text: p }))), answer: w.parts,
    hint: `Klap mee: ${w.parts.map(() => 'klap').join(', ')}. Welk stukje hoor je eerst?`,
    explain: `${w.parts.join(' - ')} = ${w.word}.`
  }));
}

// ---------- Woordenschatbos ----------

function relatedSet(list: [string, string][], w: string): Set<string> {
  const s = new Set<string>([w]);
  for (const [a, b] of list) { if (a === w) s.add(b); if (b === w) s.add(a); }
  return s;
}

export function woordenbos(r: Rand, g: Grade): ChoiceRound[] {
  const syn = g >= 4 ? SYNONYMS_UPPER : SYNONYMS;
  const opp = g === 1 ? G1_OPPOSITES : g >= 4 ? OPPOSITES_UPPER : OPPOSITES;
  const out: ChoiceRound[] = [];
  const usedWords = new Set<string>();
  for (let i = 0; i < INCLUSIVE_ROUNDS; i++) {
    // 1ste leerjaar: enkel tegenstellingen (eenvoudiger); anders afwisselen.
    const useSyn = g > 1 && i % 2 === 1;
    const list = useSyn ? syn : opp;
    const fresh = list.filter(([a]) => !usedWords.has(a));
    const [word, answer] = pick(r, fresh.length ? fresh : list);
    usedWords.add(word);
    const blocked = relatedSet(list, word);
    const others = [...new Set(list.flat())].filter((x) => !blocked.has(x) && x !== answer);
    const options = shuffle(r, [answer, ...sample(r, others, 2)]);
    out.push({
      kind: 'choice', id: `bos-${i}`, visual: '🌳',
      prompt: useSyn ? `Welk woord betekent ongeveer hetzelfde als "${word}"?` : `Wat is het tegenovergestelde van "${word}"?`,
      options, answer,
      hint: useSyn ? `Zeg een zin met "${word}". Welk woord past op dezelfde plek?` : `Denk aan het omgekeerde van "${word}".`,
      explain: useSyn ? `"${word}" en "${answer}" betekenen ongeveer hetzelfde.` : `Het tegenovergestelde van "${word}" is "${answer}".`
    });
  }
  return out;
}

// ---------- Spellingkasteel ----------

const FOCUS_RULE = /ei|ij|au|ou|dubbel|d achteraan|t achteraan|één o|één a|één e|lettergreep/;

export function spellingPool(g: Grade): { word: string; wrong: string; rule: string; emoji?: string }[] {
  if (g === 1) return G1_SPELLING;
  if (g === 2) return SPELLING_PAIRS.filter((p) => p.grade === 2);
  if (g === 3) return SPELLING_PAIRS;
  return [...SPELLING_UPPER.filter((p) => p.grade <= g), ...SPELLING_PAIRS.filter((p) => p.grade === 3)];
}

export function spellingkasteel(r: Rand, g: Grade): ChoiceRound[] {
  const pool = spellingPool(g);
  const focus = pool.filter((p) => FOCUS_RULE.test(p.rule));
  const chosen = [...sample(r, focus, Math.min(4, focus.length))];
  for (const p of shuffle(r, pool)) { if (chosen.length >= INCLUSIVE_ROUNDS) break; if (!chosen.includes(p)) chosen.push(p); }
  return shuffle(r, chosen).map((p, i) => {
    const cat = wordCategories(p.word)[0];
    return {
      kind: 'choice', id: `kasteel-${i}`, visual: p.emoji, prompt: 'Welke deur heeft het woord juist geschreven?',
      options: shuffle(r, [p.word, p.wrong]), answer: p.word,
      hint: cat ? CATEGORIES[cat].rule : `Let op: ${p.rule}.`,
      explain: `Juist: ${p.word} (${p.rule}).`
    };
  });
}

// ---------- Woordendetective ----------

const DETECT_SOUNDS = ['oe', 'ui', 'ei', 'ij', 'eu', 'ou', 'au', 'ie', 'aa', 'ee', 'oo', 'uu', 'sch', 'ch', 'ng', 'nk'];

/** Welke klank staat in precies één woord van de zin? (pure functie) */
export function uniqueSound(words: string[]): { sound: string; index: number } | null {
  for (const s of DETECT_SOUNDS) {
    const hits = words.map((w, i) => (soundGroups(clean(w)).some((u) => u.text.toLowerCase() === s) ? i : -1)).filter((i) => i >= 0);
    if (hits.length === 1) return { sound: s, index: hits[0] };
  }
  return null;
}
/** Welke beginletter komt in precies één woord voor? */
export function uniqueFirstLetter(words: string[]): { letter: string; index: number } | null {
  for (let i = 0; i < words.length; i++) {
    const l = clean(words[i])[0]?.toLowerCase();
    if (l && words.filter((w) => clean(w)[0]?.toLowerCase() === l).length === 1) return { letter: l, index: i };
  }
  return null;
}

export function woordendetective(r: Rand, g: Grade): DetectiveRound[] {
  const pool = g === 1 ? G1_SENTENCES : SENTENCES.filter((s) => s.grade <= Math.max(2, Math.min(3, g))).map((s) => s.words);
  const out: DetectiveRound[] = [];
  for (const words of shuffle(r, pool)) {
    if (out.length >= INCLUSIVE_ROUNDS) break;
    const i = out.length;
    const u = uniqueSound(words);
    if (u) {
      out.push({ kind: 'detective', id: `detective-${i}`, words, answerIndex: u.index, prompt: `Lees de zin. Welk woord heeft de klank "${u.sound}"?`, hint: `Lees elk woord langzaam. Zoek de letters ${u.sound.split('').join(' + ')}.`, explain: `"${clean(words[u.index])}" heeft de klank ${u.sound}.` });
      continue;
    }
    const f = uniqueFirstLetter(words);
    if (f) out.push({ kind: 'detective', id: `detective-${i}`, words, answerIndex: f.index, prompt: `Lees de zin. Welk woord begint met de letter "${f.letter}"?`, hint: 'Kijk naar de eerste letter van elk woord.', explain: `"${clean(words[f.index])}" begint met ${f.letter}.` });
  }
  return out;
}

// ---------- Rekenblokjesavontuur (MAB) ----------

export function mabParts(n: number): { h: number; t: number; e: number } {
  return { h: Math.floor(n / 100), t: Math.floor((n % 100) / 10), e: n % 10 };
}
export function mabValue(count: { h?: number; t?: number; e?: number }): number {
  return (count.h ?? 0) * 100 + (count.t ?? 0) * 10 + (count.e ?? 0);
}

export function rekenblokjes(r: Rand, g: Grade): BuildRound[] {
  const range: [number, number] = g === 1 ? [11, 20] : g === 2 ? [21, 99] : [101, 999];
  const used = new Set<number>();
  const out: BuildRound[] = [];
  while (out.length < INCLUSIVE_ROUNDS) {
    const n = int(r, range[0], range[1]);
    if (used.has(n)) continue;
    used.add(n);
    const p = mabParts(n);
    const units: (1 | 10 | 100)[] = g <= 2 ? [10, 1] : [100, 10, 1];
    const words = [p.h ? `${p.h} ${p.h === 1 ? 'plaat' : 'platen'} van 100` : '', p.t ? `${p.t} ${p.t === 1 ? 'staaf' : 'staven'} van 10` : '', p.e ? `${p.e} ${p.e === 1 ? 'blokje' : 'blokjes'}` : ''].filter(Boolean);
    out.push({ kind: 'build', id: `blok-${out.length}`, target: n, units, prompt: `Bouw het getal ${n}.`, hint: g <= 2 ? `Hoeveel tientallen zitten er in ${n}? Neem zoveel staven. De rest zijn losse blokjes.` : `Begin bij de honderdtallen. ${n}: H = ${p.h}, T = ${p.t}, E = ${p.e}.`, explain: `${n} = ${words.join(' + ')}.` });
  }
  return out;
}

// ---------- Getallenjacht (getallenlijn) ----------

export const formatNumber = (n: number, decimals: number) => n.toFixed(decimals).replace('.', ',');

export function lineFor(g: Grade): Omit<NumberLine, 'mark'> {
  if (g === 1) return { min: 0, max: 20, step: 1, decimals: 0 };
  if (g === 2) return { min: 0, max: 100, step: 10, decimals: 0 };
  if (g === 3) return { min: 0, max: 1000, step: 100, decimals: 0 };
  if (g === 4) return { min: 0, max: 10000, step: 1000, decimals: 0 };
  return { min: 0, max: 1, step: 0.1, decimals: 1 };
}

export function getallenjacht(r: Rand, g: Grade): ChoiceRound[] {
  const base = lineFor(g);
  const ticks = Math.round((base.max - base.min) / base.step);
  const marks = sample(r, Array.from({ length: ticks - 1 }, (_, k) => k + 1), INCLUSIVE_ROUNDS);
  return marks.map((t, i) => {
    const val = (k: number) => Number((base.min + k * base.step).toFixed(base.decimals));
    const answer = val(t);
    const near = [t - 2, t - 1, t + 1, t + 2].filter((k) => k >= 0 && k <= ticks);
    const options = shuffle(r, [t, ...sample(r, near, 2)]).map((k) => formatNumber(val(k), base.decimals));
    return {
      kind: 'choice', id: `jacht-${i}`, prompt: 'Welk getal staat bij de ster?', options, answer: formatNumber(answer, base.decimals),
      line: { ...base, mark: answer },
      hint: `Elk streepje is ${formatNumber(base.step, base.decimals)} verder. Tel vanaf ${formatNumber(base.min, base.decimals)}.`,
      explain: `De ster staat ${t} ${t === 1 ? 'streepje' : 'streepjes'} na ${formatNumber(base.min, base.decimals)}: dat is ${formatNumber(answer, base.decimals)}.`
    };
  });
}

// ---------- Maaltafellandschap ----------

export function tablesFor(g: Grade): number[] {
  if (g === 1) return [2]; // dubbels: 2 × n als "n + n"
  if (g === 2) return [2, 5, 10];
  if (g === 3) return [3, 4, 6, 7, 8, 9];
  return [6, 7, 8, 9];
}

export function maaltafels(r: Rand, g: Grade, table?: number): ChoiceRound[] {
  const t = table ?? pick(r, tablesFor(g));
  const ns = sample(r, g === 1 ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] : [2, 3, 4, 5, 6, 7, 8, 9, 10], INCLUSIVE_ROUNDS);
  return ns.map((n, i) => {
    const answer = n * t;
    const wrong = [...new Set([answer + t, answer - t, answer + 1, answer - 1].filter((x) => x > 0 && x !== answer))];
    const options = shuffle(r, [answer, ...sample(r, wrong, 2)]).map(String);
    const prompt = g === 1 ? `${n} + ${n} = ?` : `${n} × ${t} = ?`;
    return {
      kind: 'choice', id: `tafel-${i}`, prompt, options, answer: String(answer),
      hint: g === 1 ? `Dubbel ${n}: tel ${n} en nog eens ${n}.` : `Tel per ${t}: ${Array.from({ length: Math.min(n, 4) }, (_, k) => (k + 1) * t).join(', ')}${n > 4 ? ', …' : ''}`,
      explain: g === 1 ? `${n} + ${n} = ${answer}.` : `${n} × ${t} = ${answer}.`
    };
  });
}

// ---------- Woordgeheugen ----------

export interface MemoryCard { id: string; pair: number; label: string; kind: 'woord' | 'plaatje' }

export function woordgeheugen(r: Rand, g: Grade): MemoryCard[] {
  const pool = g <= 1 ? G1_WORDS : [...G1_WORDS, ...READ_WORDS.filter((w) => w.grade <= Math.max(2, g))];
  const seenE = new Set<string>();
  const seenW = new Set<string>();
  const uniq = shuffle(r, pool).filter((w) => { if (seenE.has(w.emoji) || seenW.has(w.word)) return false; seenE.add(w.emoji); seenW.add(w.word); return true; });
  return shuffle(r, uniq.slice(0, 6).flatMap((w, i) => [
    { id: `${i}w`, pair: i, label: w.word, kind: 'woord' as const },
    { id: `${i}p`, pair: i, label: w.emoji, kind: 'plaatje' as const }
  ]));
}

/** Plaatje → woord (voor schermlezers: het plaatje krijgt het woord niet als label, anders is het spel weg). */
export function pictureName(card: MemoryCard, cards: MemoryCard[]): string {
  return card.kind === 'woord' ? card.label : `plaatje ${cards.filter((c) => c.kind === 'plaatje').indexOf(card) + 1}`;
}

// ---------- Overzicht ----------

export function roundsFor(id: InclusiveGameId, r: Rand, g: Grade): GameRound[] {
  switch (id) {
    case 'klankentrein': return klankentrein(r, g);
    case 'lettergrepen': return lettergrepen(r, g);
    case 'woordenbos': return woordenbos(r, g);
    case 'spellingkasteel': return spellingkasteel(r, g);
    case 'woordendetective': return woordendetective(r, g);
    case 'rekenblokjes': return rekenblokjes(r, g);
    case 'getallenjacht': return getallenjacht(r, g);
    case 'maaltafels': return maaltafels(r, g);
    case 'woordgeheugen': return [];
  }
}

/** Controle van een antwoord (pure functie, gebruikt door UI en tests). */
export function checkRound(round: GameRound, given: unknown): boolean {
  switch (round.kind) {
    case 'sequence': return Array.isArray(given) && given.join('|') === round.answer.join('|');
    case 'choice': return given === round.answer;
    case 'detective': return given === round.answerIndex;
    case 'build': return typeof given === 'number' && given === round.target;
  }
}
