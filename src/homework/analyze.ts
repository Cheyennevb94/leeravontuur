// Pure analyse van herkende huiswerktekst: schoolvak raden, oefeningen
// opsplitsen, sommen herkennen. Geen netwerk, geen AI.
import type { Exercise, HwSubject, OcrResult } from './types';
import { classifyExercise, classifyText, topicOf, areaToSubject, type HwArea } from './classify';
import { findMathTasks, normalizeMath, type MathTask } from './mathParse';

const ARABIC = /[؀-ۿ]/;
const HARAKAT = /[ً-ْ]/g; // tanwīn, fatha, damma, kasra, shadda, sukūn


export interface SubjectGuess {
  subject: HwSubject;
  confidence: number; // 0..1
  /** Fijner vak (zie classify.ts). */
  area: HwArea;
  also: HwArea[];
}

/**
 * Grof schoolvak van een blad. Sinds 20/12 gebaseerd op classify.ts: lidwoorden
 * tellen niet meer mee, rekentaken wegen zwaar en bij twijfel is het 'onbekend'
 * (nooit automatisch Nederlands).
 */
export function guessSubject(text: string): SubjectGuess {
  const g = classifyText(text);
  return { subject: areaToSubject(g.area), confidence: g.confidence, area: g.area, also: g.also };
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
  for (const m of normalizeMath(text).matchAll(SUM_RE)) {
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

const ATOMIC: MathTask['type'][] = ['bewerking', 'deel-van', 'klok', 'vergelijk', 'cijferen'];
const NUMBERED = /^(\(?\d{1,2}[.)]|\(?[a-h][.)])\s+/i;
const ADMIN = /^(naam|datum|klas|klasnummer|nr\.?|handtekening)\b[\s:._-]*/i;

type Block = { kind: 'text'; lines: string[] } | { kind: 'tasks'; tasks: MathTask[]; lines: string[] };

/**
 * Splitst herkende tekst in afzonderlijke opdrachten en geeft elke opdracht
 * een vak en onderwerp. Herkent nummering, losse sommen (ook meerdere per
 * regel en onder elkaar), opdrachtzinnen, vraagstukken en leesteksten met vragen.
 */
export function splitExercises(text: string): Exercise[] {
  const sheet = classifyText(text);
  const raw = text.split(/\r?\n/).map((l) => l.trim());
  const blocks: Block[] = [];
  let cur: string[] = [];
  const flush = () => { if (cur.length) blocks.push({ kind: 'text', lines: cur }); cur = []; };
  for (let i = 0; i < raw.length; i++) {
    const line = raw[i];
    if (!line) { flush(); continue; }
    if (ADMIN.test(line) && line.replace(ADMIN, '').replace(/[_.\s:]+/g, '').length < 25) continue; // naam/datum: niet nodig
    // Onder elkaar: "456" en daaronder "+ 237".
    const next = raw[i + 1] ?? '';
    if (/^\d{2,6}$/.test(line) && /^[+\-−–—x×:]\s*\d{1,6}$/.test(next)) {
      const t = findMathTasks(`${line}\n${next}`).find((x) => x.type === 'cijferen');
      if (t) { flush(); blocks.push({ kind: 'tasks', tasks: [t], lines: [line, next] }); i++; continue; }
    }
    const atomic = findMathTasks(line).filter((t) => ATOMIC.includes(t.type));
    if (atomic.length) {
      // Tekst vóór de som op dezelfde regel ("1. Reken uit: 7 x 8 =") wordt opdrachtzin.
      const firstRaw = 'raw' in atomic[0] ? atomic[0].raw : '';
      const lead = firstRaw ? normalizeMath(line).split(firstRaw)[0].trim() : '';
      if (lead && /[a-z]{3,}/i.test(lead)) { flush(); blocks.push({ kind: 'text', lines: [lead] }); }
      else if (cur.length && cur.join(' ').length <= 160) flush();
      else flush();
      blocks.push({ kind: 'tasks', tasks: atomic, lines: [line] });
      continue;
    }
    if (NUMBERED.test(line)) flush();
    cur.push(line);
  }
  flush();

  // Vervolg van een vorige tekstblok samenvoegen: "Antwoord: …", of een regel die met een kleine letter begint (OCR knipte de zin).
  for (let i = blocks.length - 1; i > 0; i--) {
    const b = blocks[i], prev = blocks[i - 1];
    if (b.kind === 'text' && prev.kind === 'text' && (/^(antwoord|antw\.?|oplossing|bewerking)\b/i.test(b.lines[0]) || /^[a-zà-ÿ]/.test(b.lines[0]))) {
      prev.lines.push(...b.lines);
      blocks.splice(i, 1);
    }
  }

  // Titel bovenaan ("Rekenen – week 12") is geen opdracht.
  if (blocks.length > 1 && blocks[1].kind === 'text' && blocks[0].kind === 'text' && blocks[0].lines.length === 1 && blocks[0].lines[0].length <= 50 && !/[?:]/.test(blocks[0].lines[0]) && !findMathTasks(blocks[0].lines[0]).length) blocks.shift();

  const out: Exercise[] = [];
  let instruction: string | undefined;
  let reading: string | undefined;
  for (const [bi, b] of blocks.entries()) {
    if (b.kind === 'tasks') {
      for (const t of b.tasks) {
        const shown = t.type === 'cijferen' ? `${b.lines.join('\n')}\n(onder elkaar)` : 'raw' in t ? t.raw : b.lines.join(' ');
        const geo = instruction && /omtrek|vorm|figuur|meet/i.test(instruction);
        out.push({ id: '', text: shown, kind: 'som', instruction, area: geo ? 'meetkunde' : 'rekenen', topic: topicOf('rekenen', `${instruction ?? ''} ${shown}`, t) });
      }
      continue;
    }
    const txt = b.lines.join('\n').trim();
    const nextIsTasks = blocks[bi + 1]?.kind === 'tasks';
    const isShortInstruction = txt.length <= 160 && !/\?\s*$/.test(txt) && !findMathTasks(txt).length;
    if (nextIsTasks && isShortInstruction) { instruction = txt; continue; }
    instruction = undefined;
    if (ARABIC.test(txt)) { out.push({ id: '', text: txt, kind: 'arabisch', area: 'arabisch', topic: topicOf('arabisch', txt) }); continue; }
    const c = classifyExercise(txt, sheet);
    // Lange tekst zonder vraag = leestekst; de vragen erna krijgen hem als context.
    if (txt.length > 220 && !/\?/.test(txt) && c.area !== 'rekenen') { reading = txt; out.push({ id: '', text: txt, kind: 'tekst', area: 'begrijpend-lezen', topic: 'begrijpend lezen' }); continue; }
    const ex: Exercise = { id: '', text: txt, kind: c.task ? 'som' : 'tekst', area: c.area, topic: topicOf(c.area, txt, c.task) };
    if (reading && /\?/.test(txt) && !c.task) { ex.context = reading; ex.area = 'begrijpend-lezen'; ex.topic = 'begrijpend lezen'; }
    out.push(ex);
  }
  return out.slice(0, 40).map((e, i) => {
    const r: Exercise = { ...e, id: `oef-${i + 1}` };
    for (const k of Object.keys(r) as (keyof Exercise)[]) if (r[k] === undefined) delete r[k];
    return r;
  });
}

/** Rekentaak van een opdracht (of undefined). */
export function taskOf(ex: Pick<Exercise, 'text'>): MathTask | undefined {
  return findMathTasks(ex.text)[0];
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
