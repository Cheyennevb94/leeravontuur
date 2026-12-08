import type { Grade, Question } from '../domain/types';
import { int, pick, sample, type Rand } from '../domain/rng';
import { choice, input, order } from './helpers';
import { ARTICLES, DIMINUTIVES, OPPOSITES, PLURALS, READ_WORDS, READING_TEXTS, SENTENCES, SPELLING_PAIRS, SYNONYMS, VERBS } from './dutchData';

/** Onderwerpen van het 2de en 3de leerjaar (bevroren inhoud, zie snapshot.test.ts). */
export type CoreDutchTopic = 'technisch' | 'begrijpend' | 'spelling' | 'dictee' | 'woordenschat' | 'zinsbouw' | 'grammatica' | 'luisteren';
/** Fase 8: klanken (1ste lj., hakken en plakken) en werkwoordspelling (4de–6de lj.), zie dutchGrades.ts. */
export type DutchTopic = CoreDutchTopic | 'klanken' | 'werkwoorden';

export const DUTCH_TOPIC_NAMES: Record<DutchTopic, string> = {
  technisch: 'Technisch lezen',
  begrijpend: 'Begrijpend lezen',
  spelling: 'Spelling',
  dictee: 'Dictee',
  woordenschat: 'Woordenschat',
  zinsbouw: 'Zinsbouw',
  grammatica: 'Grammatica',
  luisteren: 'Luisteren',
  klanken: 'Klanken: hakken en plakken',
  werkwoorden: 'Werkwoordspelling'
};

export type Gen = (r: Rand, g: Grade, id: string, d: 1 | 2 | 3) => Question;
const S = 'nederlands' as const;
const forGrade = <T extends { grade: 2 | 3 }>(arr: T[], g: Grade) => arr.filter((x) => x.grade <= g);

const technisch: Gen = (r, g, id, d) => {
  const goal = `g${g}-ned-technisch`;
  const pool = forGrade(READ_WORDS, g);
  const w = pick(r, pool);
  if (r() < 0.5) {
    const others = sample(r, pool.filter((x) => x.word !== w.word), 3).map((x) => x.word);
    return choice(r, { id, subject: S, goal, difficulty: d, hint: 'Lees elk woord klank per klank.', explain: `Bij ${w.emoji} hoort het woord "${w.word}".`, visual: w.emoji }, 'Welk woord hoort bij het plaatje?', w.word, others);
  }
  const others = sample(r, pool.filter((x) => x.word !== w.word), 3).map((x) => x.emoji);
  return choice(r, { id, subject: S, goal, difficulty: d, hint: 'Lees het woord hardop.', explain: `"${w.word}" is ${w.emoji}.` }, `Lees: ${w.word}. Welk plaatje past?`, w.emoji, others);
};

const begrijpend: Gen = (r, g, id, d) => {
  const goal = `g${g}-ned-begrijpend`;
  const texts = READING_TEXTS.filter((t) => t.grade === g);
  const t = pick(r, texts);
  const q = pick(r, t.questions);
  return choice(r, { id, subject: S, goal, difficulty: d, hint: 'Lees de tekst nog eens. Het antwoord staat erin.', explain: `In de tekst staat het antwoord: ${q.a}.`, visual: `text:${t.id}` }, q.q, q.a, q.wrong);
};

const spelling: Gen = (r, g, id, d) => {
  const goal = `g${g}-ned-spelling`;
  const pool = forGrade(SPELLING_PAIRS, g);
  const v = int(r, 0, 2);
  if (v <= 1) {
    const p = pick(r, pool);
    return choice(r, { id, subject: S, goal, difficulty: d, hint: `Denk aan de regel: ${p.rule}.`, explain: `Je schrijft "${p.word}" (${p.rule}).`, visual: p.emoji }, 'Kijk naar het plaatje. Welk woord is juist geschreven?', p.word, [p.wrong]);
  }
  const pl = pick(r, PLURALS.filter((x) => x.grade <= g));
  const wrongs = [pl.one + 'en', pl.one + 's', pl.one + pl.one.slice(-1) + 'en'].filter((x) => x !== pl.many);
  return choice(r, { id, subject: S, goal, difficulty: d, hint: 'Zeg: één …, twee …', explain: `Eén ${pl.one}, twee ${pl.many}.` }, `Eén ${pl.one}, twee …`, pl.many, wrongs);
};

const dictee: Gen = (r, g, id, d) => {
  const goal = `g${g}-ned-dictee`;
  const p = pick(r, forGrade(SPELLING_PAIRS, g));
  return input({ id, subject: S, goal, difficulty: d, hint: `Luister goed. Denk aan: ${p.rule}.`, explain: `Je schrijft "${p.word}".`, speak: p.word, visual: p.emoji }, 'Luister en schrijf het woord.', p.word, 'text');
};

const woordenschat: Gen = (r, g, id, d) => {
  const goal = `g${g}-ned-woordenschat`;
  if (r() < 0.5) {
    const [a, b] = pick(r, OPPOSITES);
    const others = sample(r, OPPOSITES.filter(([x]) => x !== a).map(([, y]) => y).filter((y) => y !== b && y !== a), 3);
    return choice(r, { id, subject: S, goal, difficulty: d, hint: 'Het tegenovergestelde is het omgekeerde.', explain: `Het tegenovergestelde van "${a}" is "${b}".` }, `Wat is het tegenovergestelde van "${a}"?`, b, others);
  }
  const [a, b] = pick(r, SYNONYMS);
  const others = sample(r, SYNONYMS.filter(([x]) => x !== a).map(([, y]) => y), 3);
  return choice(r, { id, subject: S, goal, difficulty: d, hint: 'Zoek een woord dat ongeveer hetzelfde betekent.', explain: `"${a}" en "${b}" betekenen bijna hetzelfde.` }, `Welk woord betekent bijna hetzelfde als "${a}"?`, b, others);
};

const zinsbouw: Gen = (r, g, id, d) => {
  const goal = `g${g}-ned-zinsbouw`;
  const s = pick(r, forGrade(SENTENCES, g));
  return order(r, { id, subject: S, goal, difficulty: d, hint: 'Een zin begint met een hoofdletter en eindigt met een punt of vraagteken.', explain: `De zin is: ${s.words.join(' ')}` }, 'Zet de woorden in de juiste volgorde.', s.words);
};

const grammatica: Gen = (r, g, id, d) => {
  const goal = `g${g}-ned-grammatica`;
  const v = int(r, 0, g === 2 ? 1 : 3);
  if (v === 0) {
    const a = pick(r, ARTICLES);
    return choice(r, { id, subject: S, goal, difficulty: d, hint: 'Zeg beide hardop. Wat klinkt juist?', explain: `We zeggen "${a.art} ${a.word}".` }, `Welk lidwoord past? … ${a.word}`, a.art, [a.art === 'de' ? 'het' : 'de']);
  }
  if (v === 1) {
    const dm = pick(r, DIMINUTIVES);
    const wrongs = [dm.word + 'je', dm.word + 'tje', dm.word + 'pje', dm.word + 'etje'].filter((x) => x !== dm.small);
    return choice(r, { id, subject: S, goal, difficulty: d, hint: 'Een klein … noem je een …', explain: `Een kleine ${dm.word} is een ${dm.small}.` }, `Maak het klein: ${dm.word} → …`, dm.small, wrongs);
  }
  if (v === 2) {
    const vb = pick(r, VERBS);
    const hij = vb.stem + (vb.stem.endsWith('t') ? '' : 't');
    return choice(r, { id, subject: S, goal, difficulty: d, hint: 'Bij hij zet je meestal een t achter de ik-vorm.', explain: `Ik ${vb.stem}, hij ${hij}.` }, `Ik ${vb.stem}. Hij …`, hij, [vb.stem, vb.inf, vb.stem + 'd'].filter((x) => x !== hij));
  }
  const s = pick(r, SENTENCES.filter((x) => x.grade === 3 && x.words.length >= 4));
  const verbsInSentence = ['vallen', 'maak', 'vertelt', 'is', 'zwem', 'verkoopt', 'speelt', 'heeft', 'bezochten', 'gaan'];
  const verb = s.words.find((w) => verbsInSentence.includes(w.replace(/[.?]/g, '')));
  if (!verb) return grammatica(r, g, id, d);
  const others = sample(r, s.words.filter((w) => w !== verb && !['gezien'].includes(w.replace(/[.?]/g, ''))), 3).map((w) => w.replace(/[.?]/g, ''));
  return choice(r, { id, subject: S, goal, difficulty: d, hint: 'Het werkwoord vertelt wat iemand doet of is.', explain: `In "${s.words.join(' ')}" is "${verb}" het werkwoord.` }, `Welk woord is het werkwoord? "${s.words.join(' ')}"`, verb, others);
};

const luisteren: Gen = (r, g, id, d) => {
  const goal = `g${g}-ned-luisteren`;
  const w = pick(r, forGrade(READ_WORDS, g));
  const others = sample(r, READ_WORDS.filter((x) => x.word !== w.word), 3).map((x) => x.emoji);
  return choice(r, { id, subject: S, goal, difficulty: d, hint: 'Druk nog eens op de luidspreker.', explain: `Je hoorde "${w.word}": ${w.emoji}.`, speak: w.word }, 'Luister. Welk plaatje hoort bij het woord?', w.emoji, others);
};

/** Generatoren voor het 2de en 3de leerjaar. Andere leerjaren: dutchQuestion() in dutchGrades.ts. */
export const DUTCH_GENERATORS: Record<CoreDutchTopic, Gen> = { technisch, begrijpend, spelling, dictee, woordenschat, zinsbouw, grammatica, luisteren };
