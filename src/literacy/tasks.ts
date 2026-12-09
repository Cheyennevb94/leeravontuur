// Lees- en spellingatelier: deterministische opdrachten per module en niveau.
// Antwoorden worden berekend (rules.ts, syllables.ts) of komen uit nagekeken
// lijsten (wordbank.ts, texts.ts). Afleiders zijn zeker fout; staat een bestaand
// woord als afleider, dan altijd met een prent erbij. Alles: needsReview.
import type { Grade } from '../domain/types';
import { hashString, rng, shuffle } from '../domain/rng';
import { diminutive, isShortVowel, plural, presentForm } from './rules';
import { soundGroups, syllables } from './syllables';
import { DT_FROM_GRADE, moduleById } from './modules';
import { textsForLevel } from './texts';
import type { AtelierLevel, AtelierTask, ExplainCard, ModuleId } from './types';
import {
  AU_OU, B_D, DT_VERBS, EI_IJ, EU_UI_OE, HARD_WORDS, IG_LIJK, LONG_WORDS, OTHER_WORDS, READING_ROWS, S_PLURAL_WORDS,
  SENTENCES, SHORT_WORDS, SYLLABLE_WORDS, VOCAB, type BankWord
} from './wordbank';

type Choice = Extract<AtelierTask, { kind: 'choice' }>;
type Build = Extract<AtelierTask, { kind: 'build' }>;
type Typed = Extract<AtelierTask, { kind: 'type' }>;
type Read = Extract<AtelierTask, { kind: 'read' }>;
type Base = { module: ModuleId; level: AtelierLevel; key: string; prompt: string; speak: string; hint: string; explain: string; focusWord?: string; visual?: string };

const base = (b: Base) => ({
  id: `${b.module}:${b.level}:${b.key}`, module: b.module, level: b.level, prompt: b.prompt, speak: b.speak, hint: b.hint, explain: b.explain,
  ...(b.focusWord ? { focusWord: b.focusWord } : {}), ...(b.visual ? { visual: b.visual } : {}), needsReview: true as const
});

const uniq = <T,>(a: T[]) => [...new Set(a)];
const seeded = (s: string) => rng(hashString(s));

/** Antwoord + afleiders, gehusseld (vast per opdracht). */
function choice(b: Base, answer: string, wrong: string[], extra: Partial<Choice> = {}, count = 3): Choice {
  const w = uniq(wrong.filter((x) => x !== answer)).slice(0, count - 1);
  return { ...base(b), kind: 'choice', answer, options: shuffle(seeded(`${b.module}:${b.level}:${b.key}`), [answer, ...w]), ...extra };
}

/** Kaartjes husselen, nooit al in de juiste volgorde. */
function build(b: Base, answer: string[], joiner: Build['joiner'], extraTile?: string): Build {
  const all = extraTile ? [...answer, extraTile] : [...answer];
  let tiles = shuffle(seeded(`tegels:${b.module}:${b.level}:${b.key}`), all);
  if (tiles.slice(0, answer.length).join('\u0001') === answer.join('\u0001') && tiles.length > 1) tiles = [...tiles.slice(1), tiles[0]];
  return { ...base(b), kind: 'build', tiles, answer, joiner };
}

function typed(b: Base, answer: string, sentence: string): Typed {
  return { ...base(b), kind: 'type', answer, sentence: gapSentence(sentence, answer) };
}

/** Vervang het woord (los woord, hoofdletterongevoelig) door ___. */
export function gapSentence(sentence: string, word: string): string {
  const re = new RegExp(`(^|[^\\p{L}])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|[^\\p{L}])`, 'iu');
  return sentence.replace(re, (_m, pre: string) => `${pre}___`);
}

/** Eerste plaats van een van de groepen in het woord. */
export function findGroup(word: string, groups: string[]): { group: string; index: number } | null {
  const w = word.toLowerCase();
  for (let i = 0; i < w.length; i++) {
    const g = [...groups].sort((a, b) => b.length - a.length).find((x) => w.startsWith(x, i));
    if (g) return { group: g, index: i };
  }
  return null;
}

const gapAt = (w: string, i: number, len: number) => `${w.slice(0, i)}_${w.slice(i + len)}`;

// ---------- Letters ----------
const VOWELS = ['a', 'e', 'i', 'o', 'u'];
const CONS1 = ['m', 's', 't', 'r', 'k', 'l', 'n', 'p'];
const CONS2 = ['b', 'd', 'f', 'g', 'h', 'j', 'v', 'w', 'z', 'c'];
const ALPHABET = 'abcdefghijklmnopqrstuvwxyz'.split('');
const LOOKALIKE: [string, string[]][] = [['b', ['d', 'p', 'q']], ['d', ['b', 'p', 'q']], ['p', ['q', 'b', 'd']], ['q', ['p', 'd', 'b']], ['m', ['n', 'w']], ['n', ['m', 'u']], ['u', ['n', 'v']], ['h', ['n', 'k']], ['f', ['t', 'l']], ['t', ['f', 'l']]];

function letterTasks(level: AtelierLevel): AtelierTask[] {
  const m: ModuleId = 'letters';
  if (level === 1 || level === 2) {
    const set = level === 1 ? [...VOWELS, ...CONS1.slice(0, 3)] : [...CONS1.slice(3), ...CONS2];
    return set.map((l) => {
      const r = seeded(`letters:${level}:${l}`);
      const wrong = shuffle(r, set.filter((x) => x !== l && !LOOKALIKE.some(([a, b]) => a === l && b.includes(x)))).slice(0, 2);
      return choice({ module: m, level, key: l, prompt: 'Luister. Tik op de letter die je hoort.', speak: `Tik op de letter ${l}.`, hint: 'Tik op de luidspreker om nog eens te luisteren.', explain: `Dit is de letter ${l}.` }, l, wrong);
    });
  }
  if (level === 3) {
    return [...VOWELS, ...CONS1, ...CONS2.slice(0, 4)].map((l) => {
      const up = l.toUpperCase();
      const r = seeded(`letters:3:${l}`);
      const wrong = shuffle(r, ALPHABET.filter((x) => x !== l && x.toUpperCase() !== up)).slice(0, 2);
      return choice({ module: m, level, key: l, prompt: `Welke kleine letter hoort bij de hoofdletter ${up}?`, speak: 'Welke kleine letter hoort bij deze hoofdletter?', hint: 'Een hoofdletter en een kleine letter klinken hetzelfde.', explain: `${up} en ${l} zijn dezelfde letter.` }, l, wrong, { display: up });
    });
  }
  if (level === 4) {
    return LOOKALIKE.map(([l, look]) => choice({ module: m, level, key: l, prompt: 'Zoek dezelfde letter. Kijk goed!', speak: 'Zoek dezelfde letter. Kijk goed.', hint: 'Kijk naar de kant waar het buikje of de stok staat.', explain: `Dit is de letter ${l}.` }, l, look, { display: l, mirrorHelp: ['b', 'd', 'p', 'q'].includes(l) }));
  }
  return ALPHABET.slice(0, 25).filter((_, i) => i % 2 === 0).map((l) => {
    const next = ALPHABET[ALPHABET.indexOf(l) + 1];
    const r = seeded(`letters:5:${l}`);
    const wrong = shuffle(r, ALPHABET.filter((x) => x !== next && x !== l)).slice(0, 2);
    return choice({ module: m, level, key: l, prompt: `Welke letter komt na ${l} in het alfabet?`, speak: `Welke letter komt na de ${l}?`, hint: 'Zeg het alfabet zacht op tot je bij de letter bent.', explain: `Na ${l} komt ${next}.` }, next, wrong, { display: `${l} → ?` });
  });
}

// ---------- Klank en letter ----------
const SOUND_FAMILY = [['b', 'p'], ['d', 't'], ['v', 'f', 'w'], ['s', 'z'], ['g', 'ch', 'k'], ['ei', 'ij'], ['au', 'ou']];
const sameFamily = (a: string, b: string) => a === b || SOUND_FAMILY.some((f) => f.includes(a) && f.includes(b));
const CONS_POOL = ['b', 'd', 'k', 'm', 'n', 'p', 'r', 's', 't', 'v', 'l', 'h', 'z'];

function soundWrong(answer: string, pool: string[], key: string): string[] {
  return shuffle(seeded(`klank:${key}`), pool.filter((x) => !sameFamily(x, answer))).slice(0, 2);
}

function klankTasks(level: AtelierLevel): AtelierTask[] {
  const m: ModuleId = 'klanken';
  if (level === 1 || level === 2) {
    const first = level === 1;
    return SHORT_WORDS.filter((x) => first ? !x.w.startsWith('st') : !/[bd]$/.test(x.w)).map((x) => {
      const u = soundGroups(x.w);
      const target = first ? u[0] : u[u.length - 1];
      const idx = first ? 0 : x.w.length - target.text.length;
      return choice({ module: m, level, key: x.w, prompt: first ? 'Welke klank hoor je vooraan?' : 'Welke klank hoor je achteraan?', speak: `${first ? 'Welke klank hoor je vooraan' : 'Welke klank hoor je achteraan'}? ${x.w}`, hint: 'Zeg het woord heel traag. Rek de klank.', explain: `${x.w}: ${u.map((y) => y.text).join(' - ')}`, focusWord: x.w, visual: x.e }, target.text, soundWrong(target.text, CONS_POOL, x.w), { display: gapAt(x.w, idx, target.text.length) });
    });
  }
  const words = level === 3 ? SHORT_WORDS : level === 4 ? LONG_WORDS : OTHER_WORDS;
  const pool = level === 3 ? VOWELS : level === 4 ? ['aa', 'ee', 'oo', 'uu', 'ie', 'oe'] : ['ui', 'eu', 'oe', 'ei', 'ie', 'aa', 'ou'];
  return words.flatMap((x) => {
    const u = soundGroups(x.w);
    const vi = u.findIndex((y) => y.kind === 'klinker');
    const v = u[vi]?.text;
    if (!v || !pool.includes(v) || u.filter((y) => y.kind === 'klinker').length !== 1) return [];
    const idx = u.slice(0, vi).map((y) => y.text).join('').length;
    return [choice({ module: m, level, key: x.w, prompt: 'Welke klank hoor je in het midden?', speak: `Welke klank hoor je in het midden? ${x.w}`, hint: 'Zeg het woord traag. Welke klank kun je rekken?', explain: `${x.w}: ${u.map((y) => y.text).join(' - ')}`, focusWord: x.w, visual: x.e }, v, soundWrong(v, pool, `${level}:${x.w}`), { display: gapAt(x.w, idx, v.length) })];
  });
}

// ---------- Hakken en plakken ----------
const CLUSTER_WORDS: BankWord[] = [...OTHER_WORDS.filter((x) => soundGroups(x.w).length >= 4), { w: 'ster', e: '⭐', s: 'Ik zie een ster.' }];

function hakTasks(level: AtelierLevel): AtelierTask[] {
  const m: ModuleId = 'hakken';
  const words = level <= 2 ? SHORT_WORDS : level <= 4 ? LONG_WORDS : CLUSTER_WORDS;
  if (level === 2 || level === 4) {
    // Zonder prent: anders verklapt de prent het woord.
    return words.map((x) => {
      const parts = soundGroups(x.w).map((u) => u.text);
      const others = shuffle(seeded(`plak:${x.w}`), words.filter((y) => y.w !== x.w).map((y) => y.w)).slice(0, 2);
      return choice({ module: m, level, key: x.w, prompt: 'Plak de klanken. Welk woord is het?', speak: 'Plak de klanken aan elkaar. Welk woord is het?', hint: 'Zeg de klanken na elkaar, steeds dichter bij elkaar.', explain: `${parts.join(' - ')} wordt ${x.w}.`, focusWord: x.w }, x.w, others, { display: parts.join(' - ') });
    });
  }
  return words.map((x) => {
    const parts = soundGroups(x.w).map((u) => u.text);
    return build({ module: m, level, key: x.w, prompt: 'Hak het woord in klanken. Tik de klanken in de goede volgorde.', speak: `Hak het woord in klanken: ${x.w}`, hint: 'Zeg het woord traag. Welke klank hoor je eerst?', explain: `${x.w}: ${parts.join(' - ')}`, focusWord: x.w, visual: x.e }, parts, '-');
  });
}

// ---------- Lettergrepen ----------
function syllableTasks(level: AtelierLevel): AtelierTask[] {
  const m: ModuleId = 'lettergrepen';
  if (level <= 2) {
    const words = SYLLABLE_WORDS.filter((x) => (level === 1 ? x.syl.length <= 2 : x.syl.length >= 2));
    const opts = level === 1 ? ['1', '2', '3'] : ['2', '3', '4'];
    return words.map((x) => choice({ module: m, level, key: x.w, prompt: 'Hoeveel lettergrepen heeft dit woord? Klap mee!', speak: `Hoeveel lettergrepen heeft dit woord? ${x.w}`, hint: 'Leg je hand onder je kin en zeg het woord. Elke keer dat je kin zakt is een lettergreep.', explain: `${x.syl.join('-')}: ${x.syl.length} ${x.syl.length === 1 ? 'lettergreep' : 'lettergrepen'}.`, focusWord: x.w, visual: x.e }, String(x.syl.length), opts.filter((o) => o !== String(x.syl.length)), { display: x.w }));
  }
  if (level === 3 || level === 4) {
    const words = SYLLABLE_WORDS.filter((x) => (level === 3 ? x.syl.length === 2 : x.syl.length >= 3));
    return words.map((x) => build({ module: m, level, key: x.w, prompt: 'Leg de lettergrepen in de goede volgorde.', speak: `Leg de lettergrepen in de goede volgorde: ${x.w}`, hint: 'Klap het woord. Welk stukje zeg je eerst?', explain: `${x.w}: ${x.syl.join('-')}`, focusWord: x.w, visual: x.e }, x.syl, ''));
  }
  const all = uniq(SYLLABLE_WORDS.flatMap((x) => x.syl));
  return SYLLABLE_WORDS.filter((x) => x.syl.length >= 2).map((x) => {
    const r = seeded(`greep:${x.w}`);
    const k = Math.floor(r() * x.syl.length);
    const ans = x.syl[k];
    const wrong = shuffle(r, all.filter((s) => s !== ans && !x.syl.includes(s))).slice(0, 2);
    const display = x.syl.map((s, i) => (i === k ? '_' : s)).join('-');
    return choice({ module: m, level, key: x.w, prompt: 'Welke lettergreep ontbreekt?', speak: `Welke lettergreep ontbreekt? ${x.w}`, hint: 'Zeg het hele woord en klap mee.', explain: `${x.w}: ${x.syl.join('-')}`, focusWord: x.w, visual: x.e }, ans, wrong, { display });
  });
}

// ---------- Woorden bouwen ----------
function bouwTasks(level: AtelierLevel): AtelierTask[] {
  const m: ModuleId = 'bouwen';
  const speak = (w: string) => `Bouw het woord: ${w}`;
  if (level === 1 || level === 2 || level === 5) {
    const words = level === 1 ? SHORT_WORDS : level === 2 ? LONG_WORDS : CLUSTER_WORDS;
    return words.map((x) => {
      const letters = x.w.split('');
      const extra = level === 5 ? shuffle(seeded(`bouw:${x.w}`), 'aeiou'.split('').filter((l) => !letters.includes(l)))[0] : undefined;
      return build({ module: m, level, key: x.w, prompt: level === 5 ? 'Bouw het woord. Eén letter is te veel.' : 'Bouw het woord met de letters.', speak: speak(x.w), hint: 'Zeg het woord traag en zoek de letter voor elke klank.', explain: `${x.w}: ${soundGroups(x.w).map((u) => u.text).join(' - ')}`, focusWord: x.w, visual: x.e }, letters, '', extra);
    });
  }
  if (level === 3) {
    return OTHER_WORDS.map((x) => {
      const parts = soundGroups(x.w).map((u) => u.text);
      const v = parts.find((p) => ['ui', 'eu', 'oe', 'ei', 'ie'].includes(p));
      const extra = ['ui', 'eu', 'oe', 'ie'].find((g) => g !== v && !parts.includes(g) && !sameFamily(g, v ?? ''));
      return build({ module: m, level, key: x.w, prompt: 'Bouw het woord met klankgroepen. Eén kaartje is te veel.', speak: speak(x.w), hint: 'Welke klankgroep hoor je in het midden?', explain: `${x.w}: ${parts.join(' - ')}`, focusWord: x.w, visual: x.e }, parts, '', extra);
    });
  }
  const all = uniq(SYLLABLE_WORDS.flatMap((x) => x.syl));
  return SYLLABLE_WORDS.filter((x) => x.syl.length === 2 || x.syl.length === 3).map((x) => {
    const extra = shuffle(seeded(`bouw4:${x.w}`), all.filter((s) => !x.syl.includes(s)))[0];
    return build({ module: m, level, key: x.w, prompt: 'Bouw het woord met lettergrepen. Eén kaartje is te veel.', speak: speak(x.w), hint: 'Klap het woord. Welk stukje komt eerst?', explain: `${x.w}: ${x.syl.join('-')}`, focusWord: x.w, visual: x.e }, x.syl, '', extra);
  });
}

// ---------- Korte en lange klinkers ----------
/** Lange klinker in een open eerste lettergreep: ta-fel, zo-mer. */
export const OPEN_FIRST = ['tafel', 'vogel', 'zomer', 'lepel', 'banaan', 'tomaat', 'raket', 'olifant', 'boterham', 'kabouter', 'krokodil', 'chocolade', 'watermeloen'];

function klinkerTasks(level: AtelierLevel): AtelierTask[] {
  const m: ModuleId = 'klinkers';
  const words = [...SHORT_WORDS, ...LONG_WORDS];
  if (level === 1) {
    return words.map((x) => {
      const kort = isShortVowel(x.w);
      return choice({ module: m, level, key: x.w, prompt: 'Hoor je een korte of een lange klank?', speak: `Hoor je een korte of een lange klank? ${x.w}`, hint: 'Kun je de klank rekken? Dan is hij lang.', explain: kort ? `In ${x.w} is de klank kort.` : `In ${x.w} is de klank lang.`, focusWord: x.w, visual: x.e }, kort ? 'kort' : 'lang', [kort ? 'lang' : 'kort'], { display: x.w }, 2);
    });
  }
  if (level === 2) {
    return words.map((x) => {
      const u = soundGroups(x.w);
      const vi = u.findIndex((y) => y.kind === 'klinker');
      const v = u[vi].text;
      const alt = u.map((y, i) => (i === vi ? (v.length === 1 ? v + v : v[0]) : y.text)).join('');
      return choice({ module: m, level, key: x.w, prompt: 'Welk woord past bij de prent?', speak: `Welk woord past bij de prent? ${x.w}`, hint: 'Is de klank kort of lang?', explain: `${x.w}: de klank is ${isShortVowel(x.w) ? 'kort, dus één letter' : 'lang, dus twee letters'}.`, focusWord: x.w, visual: x.e }, x.w, [alt], {}, 2);
    });
  }
  if (level === 3) {
    return LONG_WORDS.map((x) => choice({ module: m, level, key: x.w, prompt: `Eén ${x.w}, twee …`, speak: `Eén ${x.w}, twee ...`, hint: 'Hak het meervoud in stukjes. Eindigt het eerste stukje op de lange klank?', explain: `${plural(x.w)}: ${syllables(plural(x.w)).join('-')}. Het eerste stukje eindigt op een lange klank, dus één letter.`, focusWord: x.w, visual: x.e }, plural(x.w), [`${x.w}en`], {}, 2));
  }
  if (level === 4) {
    return OPEN_FIRST.map((w) => {
      const x = SYLLABLE_WORDS.find((y) => y.w === w)!;
      const first = x.syl[0];
      const alt = first + first.slice(-1) + x.syl.slice(1).join('');
      return choice({ module: m, level, key: w, prompt: 'Welk woord is juist geschreven?', speak: `Welk woord is juist geschreven? ${w}`, hint: 'Hak het woord. Eindigt het eerste stukje op een klinker?', explain: `${x.syl.join('-')}: het eerste stukje eindigt op een lange klank. Eén letter is genoeg.`, focusWord: w, visual: x.e }, w, [alt], {}, 2);
    });
  }
  return LONG_WORDS.map((x) => typed({ module: m, level, key: x.w, prompt: `Schrijf het meervoud van ${x.w}.`, speak: `Schrijf het meervoud. Eén ${x.w}, twee ${plural(x.w)}.`, hint: 'Hak het meervoud in stukjes: eindigt het eerste stukje op een klinker?', explain: `${plural(x.w)}: ${syllables(plural(x.w)).join('-')}.`, focusWord: plural(x.w), visual: x.e }, plural(x.w), `Ik zie twee ${plural(x.w)}.`));
}

// ---------- Dubbele medeklinkers ----------
export const DOUBLE_WORDS: BankWord[] = [
  { w: 'bakker', e: '🥖', s: 'De bakker bakt brood.' }, { w: 'kikker', e: '🐸', s: 'De kikker springt in de plas.' }, { w: 'emmer', e: '🪣', s: 'De emmer is vol water.' },
  { w: 'ladder', e: '🪜', s: 'Papa klimt op de ladder.' }, { w: 'kussen', e: '🛏️', s: 'Mijn kussen is zacht.' }, { w: 'appel', e: '🍎', s: 'Ik eet een appel.' }
];
/** Eerste verdubbelde medeklinker weg: bakker → baker. */
export const undouble = (w: string) => w.replace(/([b-df-hj-np-tv-z])\1/, '$1');

function dubbelTasks(level: AtelierLevel): AtelierTask[] {
  const m: ModuleId = 'dubbel';
  if (level === 1) return SHORT_WORDS.map((x) => choice({ module: m, level, key: x.w, prompt: `Eén ${x.w}, twee …`, speak: `Eén ${x.w}, twee ...`, hint: 'Is de klank kort? Dan verdubbel je de medeklinker.', explain: `${plural(x.w)}: ${syllables(plural(x.w)).join('-')}. De klank is kort, dus twee keer de ${x.w.slice(-1)}.`, focusWord: x.w, visual: x.e }, plural(x.w), [`${x.w}en`], {}, 2));
  if (level === 2) return DOUBLE_WORDS.map((x) => choice({ module: m, level, key: x.w, prompt: 'Welk woord is juist geschreven?', speak: `Welk woord is juist geschreven? ${x.w}`, hint: 'Hak het woord. Is de klank in het eerste stukje kort?', explain: `${syllables(x.w).join('-')}: de klank is kort, dus een dubbele medeklinker.`, focusWord: x.w, visual: x.e }, x.w, [undouble(x.w)], {}, 2));
  if (level === 3) return SHORT_WORDS.map((x) => typed({ module: m, level, key: x.w, prompt: `Schrijf het meervoud van ${x.w}.`, speak: `Schrijf het meervoud. Eén ${x.w}, twee ${plural(x.w)}.`, hint: 'De klank is kort. Wat doe je met de medeklinker?', explain: `${plural(x.w)}: ${syllables(plural(x.w)).join('-')}.`, focusWord: plural(x.w), visual: x.e }, plural(x.w), `Ik zie twee ${plural(x.w)}.`));
  if (level === 4) return SHORT_WORDS.filter((x) => /[lnrm]$/.test(x.w)).map((x) => choice({ module: m, level, key: x.w, prompt: `Een kleine ${x.w}: welk verkleinwoord is juist?`, speak: `Een kleine ${x.w}. Welk verkleinwoord is juist?`, hint: 'Na een korte klank: -etje met een dubbele medeklinker.', explain: `${diminutive(x.w)}: de klank blijft kort.`, focusWord: x.w, visual: x.e }, diminutive(x.w), [`${x.w}etje`, `${x.w}tje`]));
  return SHORT_WORDS.map((x) => {
    const v = soundGroups(x.w).find((u) => u.kind === 'klinker')!.text;
    const c = x.w.slice(-1);
    return choice({ module: m, level, key: x.w, prompt: `Waarom schrijf je ${plural(x.w)} met twee keer de ${c}?`, speak: `Waarom schrijf je ${plural(x.w)} met twee keer de ${c}?`, hint: 'Luister naar de klinker in het woord.', explain: `In ${x.w} is de ${v} kort. De dubbele ${c} houdt de klank kort.`, focusWord: x.w, visual: x.e }, `De ${v} is kort.`, [`De ${v} is lang.`, 'Het woord is heel lang.'], { display: plural(x.w) });
  });
}

// ---------- Klankgroepen met woordbeeld (ei/ij, au/ou, eu/ui/oe, b/d) ----------
function groupTasks(m: ModuleId, level: AtelierLevel, words: BankWord[], groups: string[], label: string): AtelierTask[] {
  const sorted = [...words].sort((a, b) => a.w.length - b.w.length || a.w.localeCompare(b.w));
  const third = Math.ceil(words.length / 3);
  const half = Math.ceil(words.length / 2);
  if (level <= 3) {
    return words.slice((level - 1) * third, level * third).map((x) => {
      const g = findGroup(x.w, groups)!;
      return choice({ module: m, level, key: x.w, prompt: `${label}? Kijk naar de prent.`, speak: `${x.w}. ${x.s}`, hint: 'Denk aan hoe het woord eruitziet in een boek.', explain: `${x.w} schrijf je met ${g.group}.`, focusWord: x.w, visual: x.e }, g.group, groups.filter((y) => y !== g.group), { display: gapAt(x.w, g.index, g.group.length), mirrorHelp: m === 'bd' }, groups.length);
    });
  }
  const part = level === 4 ? sorted.slice(0, half) : sorted.slice(half);
  return part.map((x) => typed({ module: m, level, key: x.w, prompt: 'Luister en schrijf het woord.', speak: `${x.w}. ${x.s}`, hint: `Denk aan ${groups.join(' of ')}. Hoe ziet het woord eruit?`, explain: `${x.w}: ${syllables(x.w).join('-')}`, focusWord: x.w, visual: x.e }, x.w, x.s));
}

// ---------- Spellingregels ----------
function regelTasks(level: AtelierLevel, grade: Grade): AtelierTask[] {
  const m: ModuleId = 'regels';
  if (level === 1) {
    return [...SHORT_WORDS.slice(0, 8), ...LONG_WORDS.slice(0, 8), ...OTHER_WORDS.slice(0, 8)].map((x) => {
      const p = plural(x.w);
      return choice({ module: m, level, key: x.w, prompt: `Eén ${x.w}, twee …`, speak: `Eén ${x.w}, twee ...`, hint: 'Hak het meervoud. Is de klank kort of lang?', explain: `${p}: ${syllables(p).join('-')}.`, focusWord: x.w, visual: x.e }, p, [`${x.w}en`, `${x.w}s`, `${x.w}${x.w.slice(-1)}en`]);
    });
  }
  if (level === 2) {
    return [...S_PLURAL_WORDS, ...OTHER_WORDS.slice(8, 12)].map((x) => {
      const p = plural(x.w);
      const wrong = p.endsWith('s') ? `${x.w}${x.w.slice(-1)}en` : `${x.w}s`;
      return choice({ module: m, level, key: x.w, prompt: `Eén ${x.w}, twee …`, speak: `Eén ${x.w}, twee ...`, hint: 'Eindigt het woord op -el, -er, -em, -en of -je en heeft het meer stukjes? Dan -s.', explain: p.endsWith('s') ? `${x.w} eindigt op ${x.w.slice(-2)}: meervoud met -s.` : `${x.w} krijgt -en: ${p}.`, focusWord: x.w, visual: x.e }, p, [wrong], {}, 2);
    });
  }
  if (level === 3) {
    return [...SHORT_WORDS.slice(0, 6), ...LONG_WORDS.slice(0, 6), ...OTHER_WORDS.slice(0, 8)].map((x) => {
      const d = diminutive(x.w);
      return choice({ module: m, level, key: x.w, prompt: `Een kleine ${x.w}: hoe schrijf je het verkleinwoord?`, speak: `Een kleine ${x.w}. Welk verkleinwoord is juist?`, hint: 'Zeg het verkleinwoord hardop. Hoor je -je, -tje, -pje of -etje?', explain: `${x.w} wordt ${d}.`, focusWord: x.w, visual: x.e }, d, shuffle(seeded(`verklein:${x.w}`), [`${x.w}je`, `${x.w}tje`, `${x.w}pje`, `${x.w}${x.w.slice(-1)}etje`]));
    });
  }
  if (level === 4) {
    return IG_LIJK.map((x) => {
      const suf = x.w.endsWith('lijk') ? 'lijk' : 'ig';
      return choice({ module: m, level, key: x.w, prompt: 'Hoe schrijf je het einde?', speak: `${x.w}. ${x.s}`, hint: 'Hoor je "ech"? Dan -ig. Hoor je "luk"? Dan -lijk.', explain: `${x.w} eindigt op -${suf}.`, focusWord: x.w, visual: x.e }, suf, ['ig', 'lijk', 'ich'].filter((s) => s !== suf), { display: `${x.w.slice(0, -suf.length)}_` });
    });
  }
  if (grade >= DT_FROM_GRADE) {
    const persons = ['ik', 'jij', 'hij'] as const;
    return DT_VERBS.flatMap((v) => persons.map((p) => {
      const form = presentForm(v.inf, p);
      const stem = presentForm(v.inf, 'ik');
      const subj = p === 'ik' ? 'Ik' : p === 'jij' ? 'Jij' : 'Hij';
      const wrong = uniq([stem, `${stem}t`, stem.endsWith('d') ? `${stem.slice(0, -1)}t` : `${stem}d`, ...(stem.endsWith('t') ? [`${stem.slice(0, -1)}d`] : [])]).filter((f) => f !== form);
      return choice({ module: m, level, key: `${v.inf}-${p}`, prompt: `Vul in: ${subj} ${v.sentence}`, speak: `${subj} ... ${v.sentence.replace('___ ', '')} Welk woord past?`, hint: p === 'ik' ? 'Bij ik schrijf je alleen de stam.' : 'Bij jij en hij: stam + t.', explain: p === 'ik' ? `Ik: de stam ${stem}.` : `${subj.toLowerCase()}: stam ${stem} + t = ${form}.`, focusWord: v.inf }, form, wrong, { display: `${subj} ${v.sentence}` });
    }));
  }
  return [...SHORT_WORDS.slice(6, 12), ...LONG_WORDS.slice(6, 12)].map((x) => typed({ module: m, level, key: x.w, prompt: `Schrijf het verkleinwoord van ${x.w}.`, speak: `Schrijf het verkleinwoord. Een kleine ${x.w}: ${diminutive(x.w)}.`, hint: 'Zeg het verkleinwoord hardop en luister naar het einde.', explain: `${x.w} wordt ${diminutive(x.w)}.`, focusWord: diminutive(x.w), visual: x.e }, diminutive(x.w), `Ik zie een ${diminutive(x.w)}.`));
}

/** Uitlegkaartje, rekening houdend met d/t pas vanaf het juiste leerjaar. */
export function explainCard(module: ModuleId, level: AtelierLevel, grade: Grade): ExplainCard {
  if (module === 'regels' && level === 5 && grade < DT_FROM_GRADE) {
    return { title: 'Verkleinwoord schrijven', rule: 'Zeg het verkleinwoord hardop: hoor je -je, -tje, -pje of -etje?', example: 'boom → boompje, maan → maantje', visual: '🌳' };
  }
  return moduleById(module).cards[level - 1];
}

// ---------- Moeilijke woorden ----------
function hardTasks(level: AtelierLevel): AtelierTask[] {
  const m: ModuleId = 'moeilijk';
  const h = HARD_WORDS.find((x) => x.level === level)!;
  return h.words.flatMap((x) => [
    choice({ module: m, level, key: `kies-${x.w}`, prompt: 'Welk woord is juist geschreven?', speak: `${x.w}. ${x.s}`, hint: h.rule, explain: `${x.w}: ${h.rule}`, focusWord: x.w, visual: x.e }, x.w, [x.w.replace(h.from, h.to)], {}, 2),
    typed({ module: m, level, key: `schrijf-${x.w}`, prompt: 'Luister en schrijf het woord.', speak: `${x.w}. ${x.s}`, hint: h.rule, explain: `${x.w}: ${syllables(x.w).join('-')}`, focusWord: x.w, visual: x.e }, x.w, x.s)
  ]);
}

// ---------- Lezen ----------
function technischTasks(level: AtelierLevel): AtelierTask[] {
  const r = READING_ROWS.find((x) => x.level === level)!;
  return r.rows.map((row, i): Read => ({ ...base({ module: 'technisch', level, key: `rij${i + 1}`, prompt: 'Lees de woorden rustig. Neem je tijd.', speak: row.join(', '), hint: 'Lees klank per klank en plak ze dan.', explain: 'Goed gelezen! Elke keer gaat het wat vlotter.' }), kind: 'read', title: r.title, lines: row, rounds: 1 }));
}

function herhaaldTasks(level: AtelierLevel): AtelierTask[] {
  return textsForLevel(level).map((t): Read => ({ ...base({ module: 'herhaald', level, key: t.id, prompt: 'Lees het tekstje drie keer. Er is geen klok.', speak: t.lines.join(' '), hint: 'Je mag eerst luisteren en dan zelf lezen.', explain: 'Knap! Drie keer gelezen.', visual: t.emoji }), kind: 'read', title: t.title, lines: t.lines, rounds: 3 }));
}

function begrijpendTasks(level: AtelierLevel): AtelierTask[] {
  return textsForLevel(level).flatMap((t) => t.questions.map((q, i) => choice({ module: 'begrijpend', level, key: `${t.id}-${i + 1}`, prompt: q.q, speak: q.q, hint: q.kind === 'letterlijk' ? 'Zoek in de tekst. Het antwoord staat erin.' : 'Lees de tekst nog eens en denk na.', explain: q.kind === 'letterlijk' ? `In de tekst staat: ${q.answer}.` : `Dat kun je afleiden uit de tekst: ${q.answer}.` }, q.answer, q.wrong, { passage: { title: t.title, lines: t.lines } })));
}

function vocabTasks(level: AtelierLevel): AtelierTask[] {
  const m: ModuleId = 'woordenschat';
  const def = VOCAB.filter((v) => v.level === level).map((v) => choice({ module: m, level, key: v.word, prompt: v.q, speak: v.q, hint: 'Denk aan een zin met dit woord.', explain: `${v.word}: ${v.answer}.`, focusWord: v.word, visual: v.e }, v.answer, v.wrong));
  const bank = [SHORT_WORDS, LONG_WORDS, OTHER_WORDS, S_PLURAL_WORDS, DOUBLE_WORDS][level - 1];
  const pics = bank.slice(0, 6).map((x) => choice({ module: m, level, key: `prent-${x.w}`, prompt: 'Welk woord past bij de prent?', speak: 'Welk woord past bij de prent?', hint: 'Kijk goed naar de prent. Wat zie je?', explain: `Dat is een ${x.w}.`, focusWord: x.w, visual: x.e }, x.w, shuffle(seeded(`prent:${x.w}`), bank.filter((y) => y.w !== x.w && y.e !== x.e).map((y) => y.w))));
  return [...def, ...pics];
}

function dicteeTasks(level: AtelierLevel): AtelierTask[] {
  const bank = [SHORT_WORDS, LONG_WORDS, OTHER_WORDS, S_PLURAL_WORDS, IG_LIJK][level - 1];
  return bank.map((x) => typed({ module: 'dictee', level, key: x.w, prompt: 'Luister en schrijf het woord.', speak: `${x.w}. ${x.s}`, hint: 'Zeg het woord zacht en schrijf klank per klank.', explain: `${x.w}: ${syllables(x.w).join('-')}`, focusWord: x.w, visual: x.e }, x.w, x.s));
}

function zinTasks(level: AtelierLevel): AtelierTask[] {
  return SENTENCES.filter((s) => s.level === level).map((s, i) => build({ module: 'zinsbouw', level, key: `zin${i + 1}`, prompt: 'Leg de woordkaartjes in de goede volgorde.', speak: s.s, hint: 'Het kaartje met de hoofdletter komt eerst. Het kaartje met de punt komt laatst.', explain: s.s }, s.s.split(' '), ' '));
}

/** Alle opdrachten van een module op een niveau (vast, zonder toeval per sessie). */
export function tasksFor(module: ModuleId, level: AtelierLevel, grade: Grade): AtelierTask[] {
  switch (module) {
    case 'letters': return letterTasks(level);
    case 'klanken': return klankTasks(level);
    case 'hakken': return hakTasks(level);
    case 'lettergrepen': return syllableTasks(level);
    case 'bouwen': return bouwTasks(level);
    case 'klinkers': return klinkerTasks(level);
    case 'dubbel': return dubbelTasks(level);
    case 'eiij': return groupTasks('eiij', level, EI_IJ, ['ei', 'ij'], 'ei of ij');
    case 'auou': return groupTasks('auou', level, AU_OU, ['au', 'ou'], 'au of ou');
    case 'euuioe': return groupTasks('euuioe', level, EU_UI_OE, ['eu', 'ui', 'oe'], 'eu, ui of oe');
    case 'bd': return groupTasks('bd', level, B_D, ['b', 'd'], 'b of d');
    case 'regels': return regelTasks(level, grade);
    case 'moeilijk': return hardTasks(level);
    case 'technisch': return technischTasks(level);
    case 'herhaald': return herhaaldTasks(level);
    case 'begrijpend': return begrijpendTasks(level);
    case 'woordenschat': return vocabTasks(level);
    case 'dictee': return dicteeTasks(level);
    case 'zinsbouw': return zinTasks(level);
  }
}

/** Eén opdracht terugvinden (voor herhalingen). */
export function taskById(id: string, grade: Grade): AtelierTask | undefined {
  const [module, lv] = id.split(':');
  const level = Number(lv) as AtelierLevel;
  if (!moduleById(module as ModuleId) || !(level >= 1 && level <= 5)) return undefined;
  return tasksFor(module as ModuleId, level, grade).find((t) => t.id === id);
}

/** Korte normalisatie voor getypte antwoorden: hoofdletters, spaties en rare aanhalingstekens tellen niet. */
export function normalizeTyped(s: string): string {
  return s.normalize('NFC').toLowerCase().replace(/[’‘`]/g, "'").replace(/\s+/g, ' ').trim().replace(/[.!?]$/, '');
}

export function checkAnswer(task: AtelierTask, given: string | string[]): boolean {
  if (task.kind === 'choice') return given === task.answer;
  if (task.kind === 'build') return Array.isArray(given) && given.join('\u0001') === task.answer.join('\u0001');
  if (task.kind === 'type') return typeof given === 'string' && normalizeTyped(given) === normalizeTyped(task.answer);
  return true;
}

/** Klank- of lettergrepenweergave voor de coach (geen beoordeling). */
export function wordParts(word: string, method: 'klanken' | 'lettergrepen'): string[] {
  return method === 'klanken' ? soundGroups(word).map((u) => u.text) : syllables(word);
}

