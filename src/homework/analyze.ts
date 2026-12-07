// Pure analyse van herkende huiswerktekst: schoolvak raden, oefeningen
// opsplitsen, sommen herkennen. Geen netwerk, geen AI.
import type { Exercise, HwSubject, OcrResult } from './types';

const ARABIC = /[؀-ۿ]/;
const ARABIC_ALL = /[؀-ۿ]/g;
const HARAKAT = /[ً-ْ]/g; // tanwīn, fatha, damma, kasra, shadda, sukūn

const NL_WORDS = ['de', 'het', 'een', 'en', 'is', 'zijn', 'schrijf', 'lees', 'kleur', 'vul', 'aan', 'zin', 'woord', 'woorden', 'dictee', 'spelling', 'meervoud', 'verkleinwoord', 'werkwoord', 'klinker', 'medeklinker', 'lettergreep', 'alfabet', 'tekst', 'vragen', 'hoofdletter', 'punt'];
const MATH_WORDS = ['som', 'sommen', 'tel', 'reken', 'bereken', 'splits', 'tafel', 'maal', 'gedeeld', 'plus', 'min', 'getal', 'getallen', 'tiental', 'tientallen', 'eenheden', 'honderdtal', 'getallenlijn', 'meer', 'minder', 'euro', 'cent', 'cm', 'meter', 'kg', 'liter', 'uur', 'klok', 'breuk', 'helft', 'kwart', 'dubbel', 'verschil', 'rekenverhaal', 'hoeveel'];
const WO_WORDS = ['dier', 'dieren', 'plant', 'planten', 'seizoen', 'lente', 'zomer', 'herfst', 'winter', 'weer', 'water', 'lichaam', 'gezond', 'verkeer', 'kaart', 'vroeger', 'tijdlijn', 'natuur', 'milieu', 'afval', 'gemeente', 'belgië', 'vlaanderen', 'beroep', 'familie', 'zintuig', 'zintuigen', 'materiaal', 'magneet', 'energie'];

export interface SubjectGuess {
  subject: HwSubject;
  confidence: number; // 0..1
  scores: Record<Exclude<HwSubject, 'onbekend'>, number>;
}

export function guessSubject(text: string): SubjectGuess {
  const t = text.toLowerCase();
  const words = t.match(/[a-zà-ÿ]+/g) ?? [];
  const arabicChars = (text.match(ARABIC_ALL) ?? []).length;
  const latinChars = (text.match(/[a-zA-Zà-ÿ]/g) ?? []).length;
  const sums = findSums(text).length;
  const digits = (t.match(/\d/g) ?? []).length;
  const scores = { rekenen: 0, nederlands: 0, wo: 0, arabisch: 0 };
  scores.arabisch = arabicChars > 0 ? (arabicChars / Math.max(1, arabicChars + latinChars)) * 10 : 0;
  scores.rekenen = sums * 2 + digits * 0.15 + words.filter((w) => MATH_WORDS.includes(w)).length * 1.5;
  scores.wo = words.filter((w) => WO_WORDS.includes(w)).length * 1.5;
  scores.nederlands = words.filter((w) => NL_WORDS.includes(w)).length * 0.6 + (words.length > 15 && digits < 5 ? 2 : 0);
  const entries = Object.entries(scores).sort((a, b) => b[1] - a[1]) as [Exclude<HwSubject, 'onbekend'>, number][];
  const [best, second] = entries;
  const total = entries.reduce((s, e) => s + e[1], 0);
  if (best[1] < 1.5) return { subject: 'onbekend', confidence: 0, scores };
  return { subject: best[0], confidence: Math.min(1, (best[1] - second[1]) / Math.max(1, total) + 0.3), scores };
}

/** Een eenvoudige som zoals 23 + 45 = of 7 x 8 = ___ of 56 : 7 =. */
export interface Sum {
  raw: string;
  a: number;
  op: '+' | '-' | 'x' | ':';
  b: number;
  given?: number; // al ingevuld antwoord van het kind (als dat herkend is)
}

const SUM_RE = /(\d{1,4})[ \t]*([+\-−–x×*:÷/])[ \t]*(\d{1,4})[ \t]*=[ \t]*(?:(\d{1,5})(?![ \t]*[+\-−–x×*:÷/]))?/g;

export function findSums(text: string): Sum[] {
  const out: Sum[] = [];
  for (const m of text.matchAll(SUM_RE)) {
    const opRaw = m[2];
    const op: Sum['op'] = opRaw === '+' ? '+' : /[-−–]/.test(opRaw) ? '-' : /[x×*]/.test(opRaw) ? 'x' : ':';
    const s: Sum = { raw: m[0].trim(), a: Number(m[1]), op, b: Number(m[3]) };
    if (m[4] !== undefined) s.given = Number(m[4]);
    out.push(s);
  }
  return out;
}

export function solveSum(s: Pick<Sum, 'a' | 'op' | 'b'>): number | null {
  switch (s.op) {
    case '+': return s.a + s.b;
    case '-': return s.a - s.b;
    case 'x': return s.a * s.b;
    case ':': return s.b !== 0 && s.a % s.b === 0 ? s.a / s.b : null;
  }
}

/**
 * Splitst herkende tekst in afzonderlijke oefeningen. Herkent nummering
 * (1. 2) a) b)), losse sommen per regel en anders alinea's.
 */
export function splitExercises(text: string): Exercise[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim());
  const numbered = /^(\(?\d{1,2}[.)]|\(?[a-h][.)])\s+/i;
  const out: Exercise[] = [];
  let cur: string[] = [];
  const flush = () => {
    const t = cur.join('\n').trim();
    if (t) out.push(make(t));
    cur = [];
  };
  const hasNumbering = lines.filter((l) => numbered.test(l)).length >= 2;
  let instruction: string | undefined;
  for (const [idx, line] of lines.entries()) {
    if (hasNumbering) {
      if (numbered.test(line)) flush();
      if (line) cur.push(line);
      continue;
    }
    const sums = findSums(line);
    if (sums.length) {
      // Een korte opdrachtzin vlak boven de sommen hoort bij die sommen.
      const t = cur.join(' ').trim();
      if (t && cur.length <= 2 && t.length <= 120) { instruction = t; cur = []; } else flush();
      for (const s of sums) out.push({ ...make(s.raw), instruction });
    } else if (!line) {
      // Lege regel: opdrachtzin blijft staan als er meteen sommen volgen.
      const nextLine = lines.slice(idx + 1).find((l) => l);
      if (!(nextLine && findSums(nextLine).length && cur.length <= 2)) flush();
    }
    else { cur.push(line); instruction = undefined; }
  }
  flush();
  return out.slice(0, 40).map((e, i) => ({ ...e, id: `oef-${i + 1}` }));
}

function make(text: string): Exercise {
  const kind: Exercise['kind'] = ARABIC.test(text) ? 'arabisch' : findSums(text).length ? 'som' : 'tekst';
  return { id: '', text, kind };
}

export interface QualityCheck {
  ok: boolean;
  reasons: string[];
  /** Woorden met laag vertrouwen: tonen als 'onzeker'. */
  unsureWords: number;
}

/**
 * Beoordeelt of de herkenning bruikbaar is. Bij twijfel vragen we een betere
 * foto in plaats van iets te verzinnen.
 */
export function checkOcrQuality(r: OcrResult, opts: { minConfidence?: number } = {}): QualityCheck {
  const min = opts.minConfidence ?? 60;
  const reasons: string[] = [];
  const words = r.words.filter((w) => w.text.trim());
  const unsure = words.filter((w) => w.conf < min).length;
  if (r.engine === 'manueel' || r.engine === 'pdf-tekst') return { ok: true, reasons, unsureWords: 0 };
  if (words.length === 0) reasons.push('Ik zie geen tekst. Neem de foto van dichterbij, recht boven het blad.');
  else {
    if (r.confidence < min) reasons.push('De tekst is moeilijk te lezen. Zorg voor meer licht en houd de tablet stil.');
    if (unsure / words.length > 0.4) reasons.push('Veel woorden zijn onduidelijk. Probeer een scherpere foto.');
  }
  return { ok: reasons.length === 0, reasons, unsureWords: unsure };
}

/** Telt Arabische tekens en harakat, voor uitleg in het Nederlands. */
export function arabicInfo(text: string): { letters: number; harakat: Record<string, number> } {
  const names: Record<string, string> = {
    'َ': 'fatha', 'ِ': 'kasra', 'ُ': 'damma', 'ْ': 'sukūn', 'ّ': 'shadda',
    'ً': 'tanwīn (an)', 'ٍ': 'tanwīn (in)', 'ٌ': 'tanwīn (un)'
  };
  const harakat: Record<string, number> = {};
  for (const ch of text.match(HARAKAT) ?? []) {
    const n = names[ch] ?? 'teken';
    harakat[n] = (harakat[n] ?? 0) + 1;
  }
  const letters = (text.replace(HARAKAT, '').match(/[ء-ي]/g) ?? []).length;
  return { letters, harakat };
}
