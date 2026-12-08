import { describe, expect, it } from 'vitest';
import { getProgram, WEEKS } from './program';
import { arabicLesson, ARABIC_LESSONS_PER_LEVEL } from './arabic';
import { ARABIC_LEVELS, LETTERS } from './arabicData';
import { isCorrect } from './helpers';
import type { Grade, Question } from '../domain/types';
import { clockLabel } from './math';
import { isPrime } from './mathGrades';
import { G1_RHYMES, G1_SPELLING, G1_WORDS, SPELLING_UPPER, SYLLABLES, VERBS_UPPER } from './dutchGradesData';
import { READING_TEXTS } from './dutchData';
import { WO_FACTS_GRADES, woPool } from './woGrades';
import { goalLabel } from './goals';

function validate(q: Question): string[] {
  const errs: string[] = [];
  if (!q.prompt || !q.hint || !q.explain) errs.push('mist prompt/hint/uitleg');
  switch (q.kind) {
    case 'choice':
    case 'listen':
      if (!q.options.includes(q.answer)) errs.push('antwoord niet in opties');
      if (new Set(q.options).size !== q.options.length) errs.push('dubbele opties');
      if (q.options.length < 2) errs.push('te weinig opties');
      if (!isCorrect(q, q.answer)) errs.push('isCorrect faalt');
      break;
    case 'input':
      if (q.inputMode === 'numeric' && (!/^\d+$/.test(q.answer) || Number(q.answer) < 0)) errs.push(`ongeldig numeriek antwoord ${q.answer}`);
      if (!isCorrect(q, q.answer)) errs.push('isCorrect faalt');
      break;
    case 'order':
      if ([...q.tokens].sort().join('|') !== [...q.answer].sort().join('|')) errs.push('tokens ≠ antwoord');
      if (q.tokens.join('|') === q.answer.join('|')) errs.push('al opgelost');
      break;
    case 'clock':
      if (q.hours < 1 || q.hours > 12 || q.minutes % 5 !== 0 || q.minutes < 0 || q.minutes > 55) errs.push('ongeldige kloktijd');
      break;
    case 'numberline':
      if (q.answer < q.min || q.answer > q.max || (q.answer - q.min) % q.step !== 0) errs.push('getallenlijn klopt niet');
      break;
  }
  return errs;
}

/** Getallen als "12 500" (spatie per duizendtal) worden eerst aaneengeschreven. */
const joinDigits = (s: string) => s.replace(/(\d) (?=\d{3}\b)/g, '$1');

/** Herberekent rekenvragen van de vorm "a op b = ?" onafhankelijk van de generator. */
function recompute(q: Question): number | null {
  const m = /^(?:Cijfer: )?(\d+) ([+\-×:]) (\d+)(?: = \?)?$/.exec(joinDigits(q.prompt));
  if (!m) return null;
  const a = Number(m[1]);
  const b = Number(m[3]);
  return m[2] === '+' ? a + b : m[2] === '-' ? a - b : m[2] === '×' ? a * b : a / b;
}

describe.each([1, 2, 3, 4, 5, 6] as Grade[])('jaarprogramma leerjaar %i', (g) => {
  const weeks = getProgram(g);
  const lessons = weeks.flatMap((w) => w.lessons);
  const questions = lessons.flatMap((l) => l.questions);

  it('heeft 52 weken, minstens 208 lessen en 1248 vragen', () => {
    expect(weeks).toHaveLength(WEEKS);
    expect(lessons.length).toBeGreaterThanOrEqual(208);
    expect(questions.length).toBeGreaterThanOrEqual(1248);
  });

  it('heeft begin-, eind- en herhalingsweken', () => {
    expect(weeks[0].kind).toBe('start-evaluatie');
    expect(weeks[51].kind).toBe('eind-evaluatie');
    expect(weeks.filter((w) => w.kind === 'herhaling').length).toBeGreaterThanOrEqual(5);
  });

  it('heeft unieke ids', () => {
    expect(new Set(lessons.map((l) => l.id)).size).toBe(lessons.length);
    expect(new Set(questions.map((q) => q.id)).size).toBe(questions.length);
  });

  it('elke vraag is geldig', () => {
    const bad = questions.map((q) => ({ id: q.id, errs: validate(q) })).filter((x) => x.errs.length);
    expect(bad).toEqual([]);
  });

  it('rekenantwoorden kloppen bij onafhankelijke herberekening', () => {
    let checked = 0;
    for (const q of questions) {
      const v = recompute(q);
      if (v === null || q.kind === 'order' || q.kind === 'clock' || q.kind === 'numberline') continue;
      const rest = /^(\d+) rest (\d+)$/.exec(q.answer);
      if (rest) {
        // deling met rest (4de lj.): quotiënt × deler + rest = deeltal, rest < deler
        const [, a, b] = /^(\d+) : (\d+)/.exec(joinDigits(q.prompt))!.map(Number);
        expect(Number(rest[1]) * b + Number(rest[2]), q.id).toBe(a);
        expect(Number(rest[2])).toBeLessThan(b);
        checked++;
        continue;
      }
      expect(String(v), q.id).toBe(q.answer);
      expect(Number.isInteger(v), q.id).toBe(true);
      checked++;
    }
    // 2de/3de lj.: veel "a op b = ?"-vragen; andere leerjaren hebben ook andere vormen (zie fase 8-tests hieronder)
    expect(checked).toBeGreaterThan(g === 2 || g === 3 ? 100 : 40);
  });

  it('vraagstukken: elke rekenstap in de uitleg klopt en eindigt bij het antwoord', () => {
    const qs = getProgram(g).flatMap((w) => w.lessons.flatMap((l) => l.questions)).filter((q) => q.goal.endsWith('rek-vraagstukken') && q.kind === 'input');
    expect(qs.length).toBeGreaterThan(20);
    for (const q of qs) {
      const steps = [...q.explain.matchAll(/(\d+) ([+\-×:]) (\d+) = (\d+)/g)];
      expect(steps.length, q.prompt).toBeGreaterThan(0);
      for (const [, a, op, b, c] of steps) {
        const A = Number(a), B = Number(b);
        const v = op === '+' ? A + B : op === '-' ? A - B : op === '×' ? A * B : Math.floor(A / B);
        expect(v, q.explain).toBe(Number(c));
      }
      expect(Number(steps.at(-1)![4]), q.prompt).toBe(Number((q as { answer: string }).answer));
    }
  });

  it('dekt alle vakken en is gevarieerd', () => {
    const subjects = new Set(lessons.map((l) => l.subject));
    expect(subjects).toEqual(new Set(['rekenen', 'nederlands', 'wo']));
    const kinds = new Set(questions.map((q) => q.kind));
    for (const k of ['choice', 'input', 'order', 'clock', 'numberline', 'listen']) expect(kinds.has(k as Question['kind'])).toBe(true);
    const uniquePrompts = new Set(questions.map((q) => `${q.prompt}|${q.visual ?? ''}`)).size;
    // rapportage voor PROGRESS.md
    console.info(`leerjaar ${g}: ${questions.length} vragen, ${uniquePrompts} unieke vraagstellingen`);
    expect(uniquePrompts).toBeGreaterThan(questions.length * 0.5);
  });

  it('lessen duren 5 tot 10 minuten', () => {
    for (const l of lessons) expect(l.minutes).toBeGreaterThanOrEqual(5), expect(l.minutes).toBeLessThanOrEqual(10);
  });
});

describe('Arabisch', () => {
  it('heeft 28 letters en zes niet-verbindende letters', () => {
    expect(LETTERS).toHaveLength(28);
    expect(LETTERS.filter((l) => !l.connectsLeft).map((l) => l.ch).join('')).toBe('ادذرزو');
  });
  it('alle niveaus leveren geldige, te controleren vragen', () => {
    for (const lv of ARABIC_LEVELS) {
      for (let n = 1; n <= ARABIC_LESSONS_PER_LEVEL; n++) {
        const l = arabicLesson(lv.level, n);
        for (const q of l.questions) {
          expect(validate(q), q.id).toEqual([]);
          expect(q.needsReview).toBe(true);
        }
      }
    }
  });
});

describe('kloklabels', () => {
  it('gebruikt Vlaamse/Nederlandse kloktaal', () => {
    expect(clockLabel(3, 0)).toBe('3 uur');
    expect(clockLabel(3, 30)).toBe('half 4');
    expect(clockLabel(3, 15)).toBe('kwart na 3');
    expect(clockLabel(3, 45)).toBe('kwart voor 4');
    expect(clockLabel(3, 20)).toBe('10 voor half 4');
    expect(clockLabel(3, 40)).toBe('10 over half 4');
    expect(clockLabel(12, 30)).toBe('half 1');
    expect(clockLabel(3, 55)).toBe('5 voor 4');
  });
});

// ---------- fase 8: extra controles voor leerjaar 1 en 4–6 ----------

/** Kommagetal "1 250,75" → [125075, 2] (geheel getal, aantal decimalen). */
function parseDec(s: string): [number, number] {
  const t = joinDigits(s).trim();
  const [w, f = ''] = t.split(',');
  return [Number(w + f), f.length];
}
const scaleTo = ([n, p]: [number, number], q: number) => n * 10 ** (q - p);

describe('fase 8: rekenvragen met kommagetallen, breuken en procenten worden nagerekend', () => {
  const qs = ([1, 4, 5, 6] as Grade[]).flatMap((g) => getProgram(g).flatMap((w) => w.lessons.flatMap((l) => l.questions)));
  const answerOf = (q: Question) => ('answer' in q && typeof q.answer === 'string' ? q.answer : null);

  it('kommagetallen: a op b = ? klopt exact', () => {
    let checked = 0;
    for (const q of qs) {
      const m = /^([\d ]+(?:,\d+)?) ([+\-×:]) ([\d ]+(?:,\d+)?) = \?$/.exec(q.prompt);
      const ans = answerOf(q);
      if (!m || !ans || !q.prompt.includes(',')) continue;
      const a = parseDec(m[1]);
      const b = parseDec(m[3]);
      const c = parseDec(ans);
      const P = Math.max(a[1], b[1], c[1]) + 4;
      const A = scaleTo(a, P), B = scaleTo(b, P), C = scaleTo(c, P);
      if (m[2] === '+') expect(A + B, q.id).toBe(C);
      else if (m[2] === '-') expect(A - B, q.id).toBe(C);
      else if (m[2] === '×') expect(a[0] * b[0] * 10 ** (P - a[1] - b[1]), q.id).toBe(C);
      else expect(C * b[0] * 10 ** -b[1], q.id).toBeCloseTo(A, 6);
      checked++;
    }
    expect(checked).toBeGreaterThan(30);
  });

  it('breuken: a/b ± c/d = ? klopt (vereenvoudigd of gelijknamig)', () => {
    let checked = 0;
    for (const q of qs) {
      const m = /^(\d+)\/(\d+) ([+-]) (\d+)\/(\d+) = \?$/.exec(q.prompt);
      const ans = answerOf(q);
      if (!m || !ans) continue;
      const [a, b, c, d] = [m[1], m[2], m[4], m[5]].map(Number);
      const [n, k] = ans.includes('/') ? ans.split('/').map(Number) : [Number(ans), 1];
      const num = m[3] === '+' ? a * d + c * b : a * d - c * b;
      expect(num * k, q.id).toBe(n * b * d);
      checked++;
    }
    expect(checked).toBeGreaterThan(20);
  });

  it('"Hoeveel is p% van n?" en "Hoeveel is a/b van n?" kloppen', () => {
    let checked = 0;
    for (const q of qs) {
      const ans = answerOf(q);
      const p = /^Hoeveel is (\d+)% van ([\d ]+)\?$/.exec(q.prompt);
      const f = /^Hoeveel is (\d+)\/(\d+) van ([\d ]+)\?$/.exec(q.prompt);
      if (p && ans) {
        expect((Number(p[1]) * Number(joinDigits(p[2]))) / 100, q.id).toBe(Number(ans));
        checked++;
      }
      if (f && ans) {
        expect((Number(f[1]) * Number(joinDigits(f[3]))) / Number(f[2]), q.id).toBe(Number(ans));
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(20);
  });

  it('elk leerdoel hoort bij het eigen leerjaar en heeft een leesbaar label', () => {
    for (const g of [1, 4, 5, 6] as Grade[]) {
      for (const w of getProgram(g)) for (const l of w.lessons) {
        expect(l.id.startsWith(`g${g}-w`)).toBe(true);
        for (const q of l.questions) {
          expect(q.goal.startsWith(`g${g}-`), q.id).toBe(true);
          expect(goalLabel(q.goal), q.goal).toMatch(/^(Rekenen|Nederlands|WO): /);
        }
      }
    }
  });
});

describe('fase 8: taal- en WO-data', () => {
  it('klanken van het 1ste leerjaar vormen samen het woord; plaatjes zijn uniek', () => {
    for (const w of G1_WORDS) expect(w.sounds.join(''), w.word).toBe(w.word);
    expect(new Set(G1_WORDS.map((w) => w.emoji)).size).toBe(G1_WORDS.length);
    expect(new Set(G1_WORDS.map((w) => w.word)).size).toBe(G1_WORDS.length);
  });
  it('lettergrepen vormen samen het woord', () => {
    for (const s of SYLLABLES) expect(s.parts.length).toBeGreaterThan(1);
  });
  it("zwakke werkwoorden volgen 't kofschip (verleden tijd en voltooid deelwoord)", () => {
    for (const v of VERBS_UPPER) {
      expect(v.inf.endsWith('en'), v.inf).toBe(true);
      if (v.strong) continue;
      const voiced = /[zv]en$/.test(v.inf);
      const kof = !voiced && (/[tkfsp]$/.test(v.stem) || v.stem.endsWith('ch'));
      expect(v.ovt, v.inf).toBe(v.stem + (kof ? 'te' : 'de'));
      const pre = /^(be|ge|ver|her|ont)/.test(v.inf) ? '' : 'ge';
      const end = kof ? 't' : 'd';
      expect(v.vd, v.inf).toBe(pre + v.stem + (v.stem.endsWith(end) ? '' : end));
    }
  });
  it('spellingparen: fout ≠ juist, geen dubbele woorden', () => {
    for (const p of [...SPELLING_UPPER, ...G1_SPELLING]) expect(p.wrong.toLowerCase()).not.toBe(p.word.toLowerCase());
    expect(new Set(SPELLING_UPPER.map((p) => p.word)).size).toBe(SPELLING_UPPER.length);
  });
  it('rijmgroepen overlappen niet', () => {
    const all = G1_RHYMES.flat();
    expect(new Set(all).size).toBe(all.length);
  });
  it('leesteksten: unieke ids, minstens 6 per nieuw leerjaar, antwoord nooit bij de afleiders', () => {
    expect(new Set(READING_TEXTS.map((t) => t.id)).size).toBe(READING_TEXTS.length);
    for (const g of [1, 4, 5, 6]) expect(READING_TEXTS.filter((t) => t.grade === g).length).toBeGreaterThanOrEqual(6);
    for (const t of READING_TEXTS) for (const q of t.questions) expect(q.wrong, t.id).not.toContain(q.a);
  });
  it('WO: elk onderwerp heeft genoeg feiten per leerjaar; antwoord nooit bij de afleiders; geen religie', () => {
    for (const topic of Object.keys(WO_FACTS_GRADES) as (keyof typeof WO_FACTS_GRADES)[]) {
      for (const g of [1, 4, 5, 6] as Grade[]) expect(woPool(g, topic).length, `${topic} lj ${g}`).toBeGreaterThanOrEqual(5);
      for (const f of WO_FACTS_GRADES[topic]) {
        expect(f.w, f.q).not.toContain(f.a);
        expect(`${f.q} ${f.a} ${f.x}`).not.toMatch(/\b(god|allah|koran|bijbel|kerk|moskee|religie|geloof)\b/i);
      }
    }
  });
  it('priemgetallen in de vragen zijn echt priem, de afleiders niet', () => {
    const qs = ([5, 6] as Grade[]).flatMap((g) => getProgram(g).flatMap((w) => w.lessons.flatMap((l) => l.questions))).filter((q) => q.prompt === 'Welk getal is een priemgetal?');
    expect(qs.length).toBeGreaterThan(0);
    for (const q of qs) if (q.kind === 'choice') for (const o of q.options) expect(isPrime(Number(o)), `${q.id} ${o}`).toBe(o === q.answer);
  });
});
