// Validatie van de oefenbank: per topic en per niveau 200+ oefeningen.
// Antwoorden worden ONAFHANKELIJK nagerekend met een eigen parser en eigen
// opmaakfuncties (niet die van de generatoren).
import { describe, expect, it } from 'vitest';
import { bankItem, bankLesson, pickFresh, schoolPeriodOf, templatesFor, topicsForGradeAndPeriod, TOPICS } from './index';
import { isCorrect } from '../helpers';
import { numberWordMatches } from '../../support/numberWords';
import type { Question } from '../../domain/types';
import type { BankItem, Level, Topic } from './types';
import { checkRef } from './refs.testutil';

const LEVELS: Level[] = [1, 2, 3, 4, 5];
const PER_LEVEL = 200;

// ───── onafhankelijke rekenparser ─────
function evaluate(src: string): number {
  const s = src.replace(/\s+/g, '');
  let i = 0;
  const peek = () => s[i];
  function num(): number {
    if (peek() === '(') { i++; const v = cmp(); if (s[i] !== ')') throw new Error(`) verwacht in ${src}`); i++; return v; }
    if (peek() === '-') { i++; return -num(); }
    const m = /^\d+/.exec(s.slice(i));
    if (!m) throw new Error(`getal verwacht in ${src} op ${i}`);
    i += m[0].length;
    return Number(m[0]);
  }
  function mul(): number {
    let v = num();
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const op = s[i++];
      const w = num();
      if (op === '*') v *= w;
      else if (op === '/') { if (w === 0) throw new Error('deling door 0'); v /= w; }
      else v %= w;
    }
    return v;
  }
  function add(): number {
    let v = mul();
    while (peek() === '+' || peek() === '-') { const op = s[i++]; const w = mul(); v = op === '+' ? v + w : v - w; }
    return v;
  }
  function cmp(): number {
    const v = add();
    if (s.startsWith('==', i)) { i += 2; return Number(v === add()); }
    if (peek() === '<') { i++; return Number(v < add()); }
    if (peek() === '>') { i++; return Number(v > add()); }
    return v;
  }
  const v = cmp();
  if (i !== s.length) throw new Error(`rest in ${src}: ${s.slice(i)}`);
  return v;
}

// ───── eigen opmaak (los van util.ts) ─────
const euroT = (c: number) => (c % 100 === 0 ? `€ ${c / 100}` : `€ ${Math.floor(c / 100)},${String(c % 100).padStart(2, '0')}`);
const UREN = ['twaalf', 'één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf'];
function klokT(t: number): string {
  const h = Math.floor(t / 60) % 12 || 12;
  const m = t % 60;
  const n = UREN[(h % 12) + 1];
  const u = UREN[h];
  if (m === 0) return `${u} uur`;
  if (m === 15) return `kwart over ${u}`;
  if (m === 30) return `half ${n}`;
  if (m === 45) return `kwart voor ${n}`;
  if (m < 15) return `${m} over ${u}`;
  if (m < 30) return `${30 - m} voor half ${n}`;
  if (m < 45) return `${m - 30} over half ${n}`;
  return `${60 - m} voor ${n}`;
}
const digiT = (t: number) => `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
const DAGEN = ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'];
const MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
function datumPlus(start: string, days: number): string {
  const [d, m] = start.split(' ');
  const dt = new Date(Date.UTC(2027, MAANDEN.indexOf(m), Number(d) + days));
  return `${dt.getUTCDate()} ${MAANDEN[dt.getUTCMonth()]}`;
}
const euroValue = (t: string) => { const m = /€\s?(\d+)(?:,(\d{2}))?/.exec(t); if (!m) throw new Error(`geen bedrag: ${t}`); return Number(m[1]) * 100 + Number(m[2] ?? 0); };
const UNIT_MM: Record<string, number> = { km: 1000000, m: 1000, dm: 100, cm: 10, mm: 1, kg: 1000, g: 1, l: 1000, dl: 100, cl: 10, ml: 1 };
function measureValue(t: string): number | null {
  const re = /(\d+)\s*(km|mm|cm|dm|m|kg|g|ml|cl|dl|l)\b/g;
  let m: RegExpExecArray | null;
  let sum = 0, found = false;
  while ((m = re.exec(t))) { sum += Number(m[1]) * UNIT_MM[m[2]]; found = true; }
  return found ? sum : null;
}
const optValue = (t: string) => (t.includes('€') ? euroValue(t) : measureValue(t) ?? ( tokenValue(t.replace(/[^\d+\-×:/ ]/g, ''))));
function orderValue(t: string, unit?: string): number {
  if (unit === 'time') { const [h, m] = t.split(':').map(Number); return h * 60 + m; }
  if (unit === 'dag') return DAGEN.indexOf(t);
  if (unit === 'maand') return MAANDEN.indexOf(t);
  if (t.includes('€')) return euroValue(t);
  return measureValue(t) ?? tokenValue(t);
}
const tokenValue = (t: string) => evaluate(t.replace(/−/g, '-').replace(/×/g, '*').replace(/:/g, '/').replace(/ /g, ''));

const BAD_TEXT = /\bNaN\b|undefined|\bnull\b|\[object|Infinity/;

function structural(q: Question): string[] {
  const e: string[] = [];
  if (!q.prompt?.trim() || !q.hint?.trim() || !q.explain?.trim()) e.push('mist prompt/hint/uitleg');
  const texts = [q.prompt, q.hint, q.explain, q.visual ?? '', q.speak ?? ''];
  if ('options' in q) texts.push(...q.options);
  if ('tokens' in q) texts.push(...q.tokens);
  if ('answer' in q) texts.push(String(q.answer));
  if (texts.some((t) => BAD_TEXT.test(t))) e.push('NaN/undefined in tekst');
  switch (q.kind) {
    case 'choice':
    case 'listen':
      if (!q.options.includes(q.answer)) e.push('antwoord niet in opties');
      if (new Set(q.options.map((o) => o.toLowerCase())).size !== q.options.length) e.push('dubbele opties');
      if (q.options.length < 2) e.push('te weinig opties');
      if (q.options.some((o) => !o.trim())) e.push('lege optie');
      break;
    case 'input':
      if (!q.answer.trim()) e.push('leeg antwoord');
      if (q.inputMode === 'numeric' && !/^\d+$/.test(q.answer)) e.push(`ongeldig numeriek antwoord ${q.answer}`);
      break;
    case 'order':
      if ([...q.tokens].sort().join('|') !== [...q.answer].sort().join('|')) e.push('tokens ≠ antwoord');
      if (q.tokens.join('|') === q.answer.join('|')) e.push('al opgelost');
      if (q.answer.length < 2) e.push('te kort');
      break;
    case 'clock':
      if (q.hours < 1 || q.hours > 12 || q.minutes % 5 !== 0 || q.minutes < 0 || q.minutes > 55) e.push('ongeldige kloktijd');
      break;
    case 'numberline':
      if (q.answer < q.min || q.answer > q.max || (q.answer - q.min) % q.step !== 0) e.push('getallenlijn klopt niet');
      if ((q.max - q.min) / q.step > 40) e.push('getallenlijn te lang');
      break;
  }
  if (q.kind !== 'clock' && !isCorrect(q, q.kind === 'order' ? q.answer : q.answer)) e.push('isCorrect faalt');
  return e;
}

function verify(topic: Topic, it: BankItem): string[] {
  const q = it.question;
  const c = it.check;
  const e: string[] = [];
  const ans = 'answer' in q ? q.answer : null;
  try {
    switch (c.fmt) {
      case 'n': {
        const v = evaluate(c.expr!);
        if (!Number.isInteger(v) || v < 0) e.push(`waarde ${v} geen natuurlijk getal`);
        const max = topic.maxNumberByLevel?.[it.level] ?? topic.maxNumber;
        if (max !== undefined && v > max) e.push(`waarde ${v} > ${max}`);
        const exp = c.unit ? `${v} ${c.unit}` : String(v);
        if (q.kind === 'numberline') { if (q.answer !== v) e.push(`getallenlijn ${q.answer} ≠ ${v}`); }
        else if (String(ans) !== exp) e.push(`antwoord ${ans} ≠ ${exp}`);
        break;
      }
      case 'euro': { const v = evaluate(c.expr!); if (ans !== euroT(v)) e.push(`euro ${ans} ≠ ${euroT(v)}`); break; }
      case 'cmp': { const v = evaluate(c.expr!); const sgn = v < 0 ? '<' : v > 0 ? '>' : '='; if (ans !== sgn) e.push(`teken ${ans} ≠ ${sgn}`); break; }
      case 'bool': { const v = evaluate(c.expr!); if (ans !== (v ? 'Ja' : 'Nee')) e.push(`ja/nee ${ans} ≠ ${v}`); break; }
      case 'klok': { const v = evaluate(c.expr!); if (ans !== klokT(v)) e.push(`klok ${ans} ≠ ${klokT(v)}`); break; }
      case 'digi': { const v = evaluate(c.expr!); if (ans !== digiT(v)) e.push(`digitaal ${ans} ≠ ${digiT(v)}`); break; }
      case 'clock': {
        const v = evaluate(c.expr!);
        if (q.kind !== 'clock') { e.push('geen klokvraag'); break; }
        if (q.hours !== (Math.floor(v / 60) % 12 || 12) || q.minutes !== v % 60) e.push(`klok ${q.hours}:${q.minutes} ≠ ${v}`);
        break;
      }
      case 'order': {
        if (q.kind !== 'order') { e.push('geen volgordevraag'); break; }
        const vals = q.answer.map((t) => orderValue(t, c.unit));
        if (vals.some((v) => v < 0 || Number.isNaN(v))) e.push(`onbekend token in ${q.answer.join(',')}`);
        for (let k = 1; k < vals.length; k++) if (c.unit === 'desc' ? !(vals[k - 1] > vals[k]) : !(vals[k - 1] < vals[k])) e.push(`volgorde fout ${q.answer.join(',')}`);
        break;
      }
      case 'expr': {
        const v = evaluate(c.expr!);
        if (tokenValue(String(ans)) !== v) e.push(`som ${ans} ≠ ${v}`);
        if ('options' in q) for (const o of q.options) if (o !== ans && tokenValue(o) === v) e.push(`afleider ${o} heeft ook waarde ${v}`);
        break;
      }
      case 'rest': {
        const p = evaluate(c.expr!), d = Number(c.unit);
        const exp = `${(p - (p % d)) / d} rest ${p % d}`;
        if (ans !== exp) e.push(`rest ${ans} ≠ ${exp}`);
        break;
      }
      case 'maxopt':
      case 'minopt': {
        if (!('options' in q)) { e.push('geen keuzes'); break; }
        const vals = q.options.map(optValue);
        const target = c.fmt === 'maxopt' ? Math.max(...vals) : Math.min(...vals);
        if (optValue(String(ans)) !== target) e.push(`${ans} is niet het ${c.fmt === 'maxopt' ? 'grootste' : 'kleinste'}`);
        if (vals.filter((v) => v === target).length !== 1) e.push('meerdere juiste keuzes');
        break;
      }
      case 'woord': {
        const v = evaluate(c.expr!);
        const a = String(ans);
        if (/^\d+$/.test(a)) { if (Number(a) !== v) e.push(`${a} ≠ ${v}`); if (!numberWordMatches(c.unit!, v)) e.push(`woord ${c.unit} ≠ ${v}`); }
        else if (!numberWordMatches(a, v)) e.push(`woord ${a} ≠ ${v}`);
        if ('options' in q && !/^\d+$/.test(a)) for (const o of q.options) if (o !== a && numberWordMatches(o, v)) e.push(`afleider ${o} is ook ${v}`);
        break;
      }
      case 'frac': {
        const v = evaluate(c.expr!);
        const fv = (t: string) => { const m = /^(\d+)\/(\d+)$/.exec(t.trim()); if (!m) throw new Error(`geen breuk: ${t}`); return Number(m[1]) / Number(m[2]); };
        if (Math.abs(fv(String(ans)) - v) > 1e-9) e.push(`breuk ${ans} ≠ ${v}`);
        if ('options' in q) for (const o of q.options) if (o !== ans && /^\d+\/\d+$/.test(o) && Math.abs(fv(o) - v) < 1e-9) e.push(`afleider ${o} gelijkwaardig`);
        break;
      }
      case 'dag': { const v = evaluate(c.expr!); if (ans !== DAGEN[((v % 7) + 7) % 7]) e.push(`dag ${ans} ≠ ${DAGEN[((v % 7) + 7) % 7]}`); break; }
      case 'maand': { const v = evaluate(c.expr!); if (ans !== MAANDEN[(((v - 1) % 12) + 12) % 12]) e.push(`maand ${ans} ≠ ${v}`); break; }
      case 'datum': { const v = evaluate(c.expr!); const exp = datumPlus(c.unit!, v); if (ans !== exp) e.push(`datum ${ans} ≠ ${exp}`); break; }
      case 'data':
        if (!c.ref) e.push('data zonder ref');
        else if (c.ref.startsWith('palin:')) {
          const rev = (x: string) => Array.from(x).reverse().join('');
          if (ans === 'Ja' || ans === 'Nee') { const w = c.ref.slice(6); if ((rev(w) === w) !== (ans === 'Ja')) e.push(`palindroom ${w} ≠ ${ans}`); } else if (q.kind === 'choice') { if (rev(String(ans)) !== ans) e.push(`${ans} geen palindroom`); for (const o of q.options) if (o !== ans && rev(o) === o) e.push(`afleider ${o} is ook palindroom`); }
        } else if (c.ref.startsWith('gmax:') || c.ref.startsWith('gmin:')) {
          const { cats, vals } = JSON.parse(c.ref.slice(5)) as { cats: string[]; vals: number[] };
          const t = c.ref.startsWith('gmax:') ? Math.max(...vals) : Math.min(...vals);
          if (vals.filter((v) => v === t).length !== 1) e.push('grafiek: geen unieke uitschieter');
          if (ans !== cats[vals.indexOf(t)]) e.push(`grafiek ${ans} ≠ ${cats[vals.indexOf(t)]}`);
          for (let k = 0; k < cats.length; k++) if (!q.visual?.includes(cats[k])) e.push(`grafiek mist ${cats[k]}`);
        } else if (c.ref.startsWith('spiegel:')) {
          const want = Array.from(c.ref.slice(8)).reverse().join('');
          if (String(ans).replace(/ /g, '') !== want) e.push(`spiegelbeeld ${ans} ≠ ${want}`);
        } else if (topic.subject !== 'rekenen') e.push(...checkRef(c.ref, q));
        break;
    }
  } catch (err) {
    e.push(String(err));
  }
  return e;
}

describe('oefenbank: register', () => {
  it('heeft unieke topic-ids, unieke sjabloon-ids en minstens 30 sjablonen per niveau', () => {
    expect(new Set(TOPICS.map((t) => t.id)).size).toBe(TOPICS.length);
    for (const t of TOPICS) {
      expect(new Set(t.templates.map((x) => x.id)).size, t.id).toBe(t.templates.length);
      for (const L of LEVELS) expect(templatesFor(t, L).length, `${t.id} L${L}`).toBeGreaterThanOrEqual(30);
      expect(t.title.trim()).not.toBe('');
      expect(t.intro.trim()).not.toBe('');
    }
  });
});

describe.each(TOPICS.map((t) => [t.id, t] as const))('topic %s', (_id, topic) => {
  it.each(LEVELS)(`niveau %i: ${PER_LEVEL} geldige, nagerekende oefeningen`, (L) => {
    const bad: string[] = [];
    const templates = new Set<string>();
    for (let s = 0; s < PER_LEVEL; s++) {
      const it = bankItem(topic.id, L, s);
      templates.add(it.templateId);
      const errs = [...structural(it.question), ...verify(topic, it)];
      if (errs.length) bad.push(`${it.templateId} s${s}: ${errs.join('; ')} | ${it.question.prompt}`);
    }
    expect(bad.slice(0, 15)).toEqual([]);
    expect(templates.size).toBeGreaterThanOrEqual(30);
  });

  it('is deterministisch en heeft stabiele sleutels', () => {
    const a = bankItem(topic.id, 3, 12345);
    const b = bankItem(topic.id, 3, 12345);
    expect(a).toEqual(b);
    expect(a.key.startsWith(`${topic.id}:${a.templateId}:`)).toBe(true);
  });
});

describe('anti-herhaling', () => {
  it.each(TOPICS.map((t) => t.id))('%s: pickFresh herhaalt niets binnen 200 oefeningen', (id) => {
    const recent: string[] = [];
    for (let i = 0; i < 200; i++) {
      const it = pickFresh(id, recent, { level: 3, seed: i });
      recent.push(it.key);
    }
    expect(new Set(recent).size).toBe(200);
  });
});

describe('lessen en periodes', () => {
  it('bankLesson geeft 6 geldige vragen met unieke ids', () => {
    for (const t of TOPICS) {
      const l = bankLesson(3, t.id, 4, 7);
      expect(l.questions).toHaveLength(6);
      expect(new Set(l.questions.map((q) => q.id)).size).toBe(6);
      expect(l.questions.flatMap(structural)).toEqual([]);
    }
  });

  it('schoolperiodes volgen het Vlaamse schooljaar', () => {
    expect(schoolPeriodOf('2026-09-01')).toBe(1);
    expect(schoolPeriodOf('2026-12-20')).toBe(1);
    expect(schoolPeriodOf('2027-02-10')).toBe(2);
    expect(schoolPeriodOf('2027-05-03')).toBe(3);
  });

  it('elk schoolperiode heeft topics voor het 3de leerjaar', () => {
    for (const d of ['2026-10-01', '2027-02-01', '2027-05-01']) expect(topicsForGradeAndPeriod(3, d).length).toBeGreaterThan(0);
  });
});
