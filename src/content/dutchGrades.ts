// Fase 8: taalgeneratoren voor het 1ste, 4de, 5de en 6de leerjaar.
// Het 2de en 3de leerjaar blijven de bevroren generatoren in dutch.ts gebruiken.
import type { Grade, Question } from '../domain/types';
import { int, pick, sample, shuffle, type Rand } from '../domain/rng';
import { choice, input, order } from './helpers';
import { ARTICLES, READING_TEXTS } from './dutchData';
import { DUTCH_GENERATORS, type CoreDutchTopic, type DutchTopic, type Gen } from './dutch';
import { CONNECTORS, EXPRESSIONS, G1_OPPOSITES, G1_PLURALS, G1_RHYMES, G1_SENTENCES, G1_SPELLING, G1_WORDS, OPPOSITES_UPPER, SPELLING_UPPER, SYLLABLES, SYNONYMS_UPPER, TAGGED, VERBS_UPPER, WORD_CLASSES, type UpperVerb } from './dutchGradesData';

const S = 'nederlands' as const;
type D = 1 | 2 | 3;
type Lvl = 1 | 4 | 5 | 6;
const lvl = (g: Grade): Lvl => (g <= 2 ? 1 : g <= 4 ? 4 : (g as 5 | 6));
const meta = (id: string, g: Grade, topic: DutchTopic, d: D, hint: string, explain: string, extra: { visual?: string; speak?: string } = {}) => ({ id, subject: S, goal: `g${g}-ned-${topic}`, difficulty: d, hint, explain, ...extra });
const upTo = <T extends { grade: number }>(arr: readonly T[], g: Grade) => arr.filter((x) => x.grade <= Math.max(4, g));
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const strip = (w: string) => w.replace(/[.,?!]/g, '');

// ---------- technisch lezen ----------

const technisch: Gen = (r, g, id, d) => {
  const L = lvl(g);
  if (L === 1) {
    const pool = G1_WORDS.filter((w) => d > 1 || w.sounds.length <= 3);
    const w = pick(r, pool);
    if (r() < 0.5) return choice(r, meta(id, g, 'technisch', d, 'Lees elk woord klank per klank.', `Bij ${w.emoji} hoort het woord "${w.word}".`, { visual: w.emoji }), 'Welk woord hoort bij het plaatje?', w.word, sample(r, pool.filter((x) => x.word !== w.word), 3).map((x) => x.word));
    return choice(r, meta(id, g, 'technisch', d, 'Lees het woord hardop.', `"${w.word}" is ${w.emoji}.`), `Lees: ${w.word}. Welk plaatje past?`, w.emoji, sample(r, pool.filter((x) => x.word !== w.word), 3).map((x) => x.emoji));
  }
  const pool = upTo(SYLLABLES, g);
  const s = pick(r, pool);
  const word = s.parts.join('');
  if (r() < 0.6) return input(meta(id, g, 'technisch', d, 'Klap het woord in stukjes. Elke klap is een lettergreep.', `${word}: ${s.parts.join('-')}. Dat zijn ${s.parts.length} lettergrepen.`), `Hoeveel lettergrepen heeft "${word}"?`, s.parts.length);
  const others = pool.filter((x) => x.parts.length !== s.parts.length);
  const ds = sample(r, others, 3).map((x) => x.parts.join(''));
  return choice(r, meta(id, g, 'technisch', d, 'Klap elk woord. Tel de klappen.', `${word} = ${s.parts.join('-')}: ${s.parts.length} lettergrepen.`), `Welk woord heeft ${s.parts.length} lettergrepen?`, word, ds);
};

// ---------- klanken (1ste leerjaar) ----------

const klanken: Gen = (r, g, id, d) => {
  const pool = G1_WORDS.filter((w) => d > 1 || w.sounds.length <= 3);
  const w = pick(r, pool);
  const v = int(r, 0, 4);
  const M = (h: string, x: string, extra: { visual?: string; speak?: string } = {}) => meta(id, g, 'klanken', d, h, x, extra);
  if (v === 0) return choice(r, M('Zeg het woord heel traag. Steek een vinger op bij elke klank.', `${w.word}: ${w.sounds.join(' – ')}. Dat zijn ${w.sounds.length} klanken.`, { visual: w.emoji }), `Hoeveel klanken hoor je in "${w.word}"?`, w.sounds.length, [2, 3, 4, 5].filter((x) => x !== w.sounds.length));
  if (v === 1) return choice(r, M('Zeg de klanken snel na elkaar. Welk woord hoor je?', `${w.sounds.join(' – ')} wordt "${w.word}".`), `Plak de klanken: ${w.sounds.join(' – ')}. Welk woord is het?`, w.word, sample(r, pool.filter((x) => x.word !== w.word), 3).map((x) => x.word));
  if (v === 2) {
    const first = w.sounds[0];
    const ds = sample(r, [...new Set(G1_WORDS.map((x) => x.sounds[0]))].filter((x) => x !== first), 3);
    return choice(r, M('Luister naar het begin van het woord.', `"${w.word}" begint met ${first}.`, { visual: w.emoji, speak: w.word }), `Luister. Met welke klank begint "${w.word}"?`, first, ds);
  }
  if (v === 3) {
    const last = w.sounds[w.sounds.length - 1];
    const ds = sample(r, [...new Set(G1_WORDS.map((x) => x.sounds[x.sounds.length - 1]))].filter((x) => x !== last), 3);
    return choice(r, M('Luister naar het einde van het woord.', `"${w.word}" eindigt op ${last}.`, { visual: w.emoji }), `Met welke klank eindigt "${w.word}"?`, last, ds);
  }
  const ok = pool.filter((x) => x.sounds.length >= 3 && new Set(x.sounds).size === x.sounds.length);
  const o = pick(r, ok);
  return order(r, M('Zeg het woord traag. Welke klank hoor je eerst?', `${o.word}: ${o.sounds.join(' – ')}.`, { visual: o.emoji }), 'Zet de klanken in de juiste volgorde.', o.sounds);
};

// ---------- luisteren ----------

const luisteren: Gen = (r, g, id, d) => {
  if (lvl(g) === 1) {
    const w = pick(r, G1_WORDS);
    return choice(r, meta(id, g, 'luisteren', d, 'Druk nog eens op de luidspreker.', `Je hoorde "${w.word}": ${w.emoji}.`, { speak: w.word }), 'Luister. Welk plaatje hoort bij het woord?', w.emoji, sample(r, G1_WORDS.filter((x) => x.word !== w.word), 3).map((x) => x.emoji));
  }
  const p = pick(r, upTo(SPELLING_UPPER, g));
  return choice(r, meta(id, g, 'luisteren', d, `Luister goed. Denk aan: ${p.rule}.`, `Je hoorde "${p.word}" (${p.rule}).`, { speak: p.word }), 'Luister. Hoe schrijf je het woord dat je hoort?', p.word, [p.wrong]);
};

// ---------- spelling ----------

const spelling: Gen = (r, g, id, d) => {
  if (lvl(g) === 1) {
    if (d >= 2 && r() < 0.35) {
      const pl = pick(r, G1_PLURALS);
      return choice(r, meta(id, g, 'spelling', d, 'Zeg: één …, twee …', `Eén ${pl.one}, twee ${pl.many}.`), `Eén ${pl.one}, twee …`, pl.many, [pl.one + 'en', pl.one + 's', pl.one + pl.one.slice(-1) + 'en'].filter((x) => x !== pl.many));
    }
    const p = pick(r, G1_SPELLING);
    return choice(r, meta(id, g, 'spelling', d, `Denk aan: ${p.rule}.`, `Je schrijft "${p.word}" (${p.rule}).`, { visual: p.emoji }), 'Kijk naar het plaatje. Welk woord is juist geschreven?', p.word, [p.wrong]);
  }
  const p = pick(r, upTo(SPELLING_UPPER, g));
  if (r() < 0.25) return choice(r, meta(id, g, 'spelling', d, `Luister goed. Denk aan: ${p.rule}.`, `Je schrijft "${p.word}" (${p.rule}).`, { speak: p.word }), 'Luister. Welk woord is juist geschreven?', p.word, [p.wrong]);
  return choice(r, meta(id, g, 'spelling', d, `Denk aan de regel: ${p.rule}.`, `Je schrijft "${p.word}" (${p.rule}).`), 'Welk woord is juist geschreven?', p.word, [p.wrong]);
};

// ---------- dictee ----------

const dictee: Gen = (r, g, id, d) => {
  if (lvl(g) === 1) {
    const w = pick(r, G1_WORDS.filter((x) => d > 1 || x.sounds.length <= 3));
    return input(meta(id, g, 'dictee', d, `Luister goed en schrijf klank per klank: ${w.sounds.length} klanken.`, `Je schrijft "${w.word}": ${w.sounds.join(' – ')}.`, { speak: w.word, visual: w.emoji }), 'Luister en schrijf het woord.', w.word, 'text');
  }
  const p = pick(r, upTo(SPELLING_UPPER, g));
  const accept = p.word.includes("'") ? [p.word.replace("'", '’')] : undefined;
  return input(meta(id, g, 'dictee', d, `Luister goed. Denk aan: ${p.rule}.`, `Je schrijft "${p.word}".`, { speak: p.word }), 'Luister en schrijf het woord.', p.word, 'text', accept);
};

// ---------- woordenschat ----------

const woordenschat: Gen = (r, g, id, d) => {
  if (lvl(g) === 1) {
    if (r() < 0.6) {
      const gi = int(r, 0, G1_RHYMES.length - 1);
      const [a, b] = sample(r, G1_RHYMES[gi], 2);
      const ds = sample(r, G1_RHYMES.filter((_, i) => i !== gi), 3).map((grp) => pick(r, grp));
      return choice(r, meta(id, g, 'woordenschat', d, 'Woorden die rijmen, klinken op het einde hetzelfde.', `"${a}" en "${b}" rijmen.`), `Wat rijmt op "${a}"?`, b, ds);
    }
    const [a, b] = pick(r, G1_OPPOSITES);
    return choice(r, meta(id, g, 'woordenschat', d, 'Het tegenovergestelde is het omgekeerde.', `Het tegenovergestelde van "${a}" is "${b}".`), `Wat is het tegenovergestelde van "${a}"?`, b, sample(r, G1_OPPOSITES.filter(([x]) => x !== a).map(([, y]) => y), 3));
  }
  const v = int(r, 0, 2);
  if (v === 0) {
    const [a, b] = pick(r, SYNONYMS_UPPER);
    return choice(r, meta(id, g, 'woordenschat', d, 'Zoek een woord dat ongeveer hetzelfde betekent.', `"${a}" en "${b}" betekenen bijna hetzelfde.`), `Welk woord betekent bijna hetzelfde als "${a}"?`, b, sample(r, SYNONYMS_UPPER.filter(([x]) => x !== a).map(([, y]) => y), 3));
  }
  if (v === 1) {
    const [a, b] = pick(r, OPPOSITES_UPPER);
    return choice(r, meta(id, g, 'woordenschat', d, 'Het tegenovergestelde is het omgekeerde.', `Het tegenovergestelde van "${a}" is "${b}".`), `Wat is het tegenovergestelde van "${a}"?`, b, sample(r, OPPOSITES_UPPER.filter(([x]) => x !== a).map(([, y]) => y), 3));
  }
  const e = pick(r, upTo(EXPRESSIONS, g));
  return choice(r, meta(id, g, 'woordenschat', d, 'Een uitdrukking betekent iets anders dan de woorden letterlijk zeggen.', `"${e.e}" betekent: ${e.a}.`), `Wat betekent: "${e.e}"?`, e.a, e.w);
};

// ---------- zinsbouw ----------

const zinsbouw: Gen = (r, g, id, d) => {
  if (lvl(g) === 1) {
    const s = pick(r, G1_SENTENCES);
    return order(r, meta(id, g, 'zinsbouw', d, 'Een zin begint met een hoofdletter en eindigt met een punt.', `De zin is: ${s.join(' ')}`), 'Zet de woorden in de juiste volgorde.', s);
  }
  if (r() < 0.5) {
    const c = pick(r, CONNECTORS);
    return choice(r, meta(id, g, 'zinsbouw', d, 'Lees de zin met elk woord. Welke zin klopt en is logisch?', `De juiste zin is: ${c.s.replace('…', c.a)}`), `Welk woord past op de puntjes? ${c.s}`, c.a, c.w);
  }
  const t = pick(r, TAGGED);
  const words = t.s.split(' ');
  return order(r, meta(id, g, 'zinsbouw', d, 'Zoek het woord met de hoofdletter: dat komt eerst. Het woord met het leesteken komt laatst.', `De zin is: ${t.s}`), 'Zet de woorden in de juiste volgorde.', words);
};

// ---------- grammatica ----------

const NOT_NOUN = new Set(['de', 'het', 'een', 'naar', 'in', 'op', 'elke', 'zo', 'graag', 'na', 'onze', 'mijn', 'die', 'waarom', 'morgen', 'gisteren', 'voor']);

const grammatica: Gen = (r, g, id, d) => {
  const L = lvl(g);
  if (L === 1) {
    const s = pick(r, G1_SENTENCES);
    const good = s.join(' ');
    const lower = good[0].toLowerCase() + good.slice(1);
    const noDot = good.replace(/\.$/, '');
    // Hier verschillen de opties net in hoofdletters: choice() ontdubbelt hoofdletterongevoelig, dus zelf opbouwen.
    const q: Question = { ...meta(id, g, 'grammatica', d, 'Een zin begint met een hoofdletter en eindigt met een punt.', `Juist is: "${good}"`), kind: 'choice', prompt: 'Welke zin is goed geschreven?', answer: good, options: shuffle(r, [good, lower, noDot, lower.replace(/\.$/, '')]) };
    return q;
  }
  const v = int(r, 0, L === 4 ? 2 : L === 5 ? 3 : 4);
  if (v === 0) {
    const w = pick(r, WORD_CLASSES);
    return choice(r, meta(id, g, 'grammatica', d, 'Een ding of dier: zelfstandig naamwoord. Iets doen: werkwoord. Hoe iets is: bijvoeglijk naamwoord.', `"${w.w}" is een ${w.c}.`), `Welke woordsoort is "${w.w}"?`, w.c, ['zelfstandig naamwoord', 'werkwoord', 'bijvoeglijk naamwoord', 'lidwoord'].filter((x) => x !== w.c));
  }
  if (v === 1) {
    const a = pick(r, ARTICLES);
    return choice(r, meta(id, g, 'grammatica', d, 'Zeg beide hardop. Een verkleinwoord krijgt altijd "het".', `We zeggen "${a.art} ${a.word}".`), `Welk lidwoord past? … ${a.word}`, a.art, [a.art === 'de' ? 'het' : 'de']);
  }
  if (v === 2) {
    const t = pick(r, TAGGED.filter((x) => x.bn));
    const ds = [t.pv, t.zn!, ...t.s.split(' ').map(strip).filter((w) => NOT_NOUN.has(w.toLowerCase()))].filter((x) => x !== t.bn);
    return choice(r, meta(id, g, 'grammatica', d, 'Een bijvoeglijk naamwoord zegt hoe iets of iemand is.', `In "${t.s}" is "${t.bn}" het bijvoeglijk naamwoord.`), `Welk woord is een bijvoeglijk naamwoord? "${t.s}"`, t.bn!, ds);
  }
  if (v === 3) {
    const t = pick(r, TAGGED);
    const ds = t.s.split(' ').map(strip).filter((w) => w !== t.pv);
    return choice(r, meta(id, g, 'grammatica', d, 'Zet de zin in een andere tijd (gisteren/morgen). Het woord dat verandert, is de persoonsvorm.', `In "${t.s}" is "${t.pv}" de persoonsvorm.`), `Wat is de persoonsvorm? "${t.s}"`, t.pv, sample(r, ds, 3));
  }
  const t = pick(r, TAGGED);
  return choice(r, meta(id, g, 'grammatica', d, 'Zoek eerst de persoonsvorm. Vraag dan: wie of wat + persoonsvorm?', `Wie of wat ${t.pv.toLowerCase()}? ${cap(t.ow)}. Dat is het onderwerp.`), `Wat is het onderwerp? "${t.s}"`, t.ow, t.delen);
};

// ---------- werkwoordspelling ----------

const presentHij = (v: UpperVerb) => (v.stem.endsWith('t') ? v.stem : v.stem + 't');
const noTriple = (s: string) => !/(.)\1\1/.test(s);
const KOF_HINT = "Zwakke werkwoorden: kijk naar de laatste letter van de stam. Zit die in 't kofschip (t, k, f, s, ch, p)? Dan -te(n) en -t. Anders -de(n) en -d.";

const werkwoorden: Gen = (r, g, id, d) => {
  const L = lvl(g);
  const v = pick(r, VERBS_UPPER);
  const kind = L === 4 ? 0 : L === 5 ? int(r, 0, 1) : int(r, 0, 3);
  const M = (h: string, x: string) => meta(id, g, 'werkwoorden', d, h, x);
  if (kind === 0) {
    const subj = pick(r, ['Ik', 'Hij', 'Jij', 'Mijn zus', 'Opa']);
    const ans = subj === 'Ik' ? v.stem : presentHij(v);
    const cands = [v.stem, presentHij(v), v.inf, v.stem.endsWith('d') ? v.stem.slice(0, -1) + 't' : v.stem + 'd', v.stem.endsWith('d') ? v.stem + 'dt' : v.stem + 't'];
    const wrong = [...new Set(cands)].filter((x) => x !== ans && noTriple(x));
    return choice(r, M('Ik + stam. Hij, zij, jij + stam + t. Eindigt de stam al op t? Dan komt er geen t bij.', subj === 'Ik' ? `Bij "ik" schrijf je de stam: ik ${v.stem}.` : `${subj} + stam + t: ${subj.toLowerCase()} ${ans}${v.stem.endsWith('t') ? ' (de stam eindigt al op t)' : ''}.`), `Kies de juiste vorm: ${subj} … ${v.ctx}. (${v.inf})`, ans, wrong);
  }
  if (kind === 1) {
    const subj = pick(r, ['hij', 'ik', 'mijn zus']);
    const ans = v.ovt;
    const cands = v.strong ? [v.stem + 'de', v.stem + 'te', presentHij(v)] : [v.stem + 'te', v.stem + 'de', v.stem + 'tte', v.stem + 'dde', presentHij(v)];
    const wrong = [...new Set(cands)].filter((x) => x !== ans && noTriple(x));
    return choice(r, M(v.strong ? 'Is het een sterk werkwoord? Dan verandert de klinker in de verleden tijd.' : KOF_HINT, v.strong ? `"${v.inf}" is een sterk werkwoord: gisteren ${ans} ${subj}.` : `Stam "${v.stem}": ${/[tkfsp]$|ch$/.test(v.stem) && !/[zv]en$/.test(v.inf) ? "die letter zit in 't kofschip, dus -te" : "die letter zit niet in 't kofschip, dus -de"}: ${ans}.`), `Kies de juiste vorm: Gisteren … ${subj} ${v.ctx}. (${v.inf})`, ans, wrong);
  }
  if (kind === 2) {
    const aux = v.aux ?? 'heb';
    const ans = v.vd;
    const last = ans.slice(-1);
    const base = ans.slice(0, -1);
    const pre = /^(be|ge|ver|her|ont)/.test(v.inf) ? '' : 'ge';
    const cands = v.strong ? [pre + v.stem + 'd', pre + v.stem + 't', v.inf] : last === 't' || last === 'd' ? [base + 't', base + 'd', base + 'dt', pre + v.stem + 'en'] : [ans + 't'];
    const wrong = [...new Set(cands)].filter((x) => x !== ans && noTriple(x));
    return choice(r, M(v.strong ? 'Sterke werkwoorden: het voltooid deelwoord eindigt vaak op -en.' : `${KOF_HINT} Verleng het woord als je twijfelt (gewerkte, gespeelde).`, v.strong ? `"${v.inf}" is een sterk werkwoord: ik ${aux} ${v.ctx} ${ans}.` : `Ik ${aux} ${v.ctx} ${ans}. Denk aan de verleden tijd: ${v.ovt}.`), `Kies de juiste vorm: Ik ${aux} ${v.ctx} … (${v.inf}).`, ans, wrong);
  }
  // 6de leerjaar: inversie, jij achter de persoonsvorm
  const vv = v.stem.endsWith('t') ? VERBS_UPPER.find((x) => !x.stem.endsWith('t'))! : v;
  const ans = cap(vv.stem);
  const cands = [cap(presentHij(vv)), cap(vv.stem.endsWith('d') ? vv.stem.slice(0, -1) + 't' : vv.stem + 'd'), cap(vv.inf)];
  return choice(r, M('Staat "jij" achter de persoonsvorm? Dan komt er geen t achter de stam.', `${ans} jij ${vv.ctx}? Jij staat achteraan, dus geen t.`), `Kies de juiste vorm: … jij ${vv.ctx}? (${vv.inf})`, ans, cands.filter((x) => x !== ans));
};

// ---------- begrijpend lezen ----------

const begrijpend: Gen = (r, g, id, d) => {
  const texts = READING_TEXTS.filter((t) => t.grade === g);
  const t = pick(r, texts.length ? texts : READING_TEXTS.filter((x) => x.grade === (lvl(g) === 1 ? 1 : 4)));
  const q = pick(r, t.questions);
  return choice(r, meta(id, g, 'begrijpend', d, 'Lees de tekst nog eens. Het antwoord staat erin of kun je afleiden.', `In de tekst vind je het antwoord: ${q.a}.`, { visual: `text:${t.id}` }), q.q, q.a, q.wrong);
};

export const DUTCH_GENERATORS_GRADES: Record<DutchTopic, Gen> = { technisch, klanken, luisteren, spelling, dictee, woordenschat, zinsbouw, grammatica, werkwoorden, begrijpend };

/** Eén taalvraag: 2de en 3de leerjaar via de bevroren generatoren, de rest via deze module. */
export function dutchQuestion(topic: DutchTopic, r: Rand, g: Grade, id: string, d: D): Question {
  if ((g === 2 || g === 3) && topic in DUTCH_GENERATORS) return DUTCH_GENERATORS[topic as CoreDutchTopic](r, g, id, d);
  return DUTCH_GENERATORS_GRADES[topic](r, g, id, d);
}
