// Rekenopdrachten herkennen in (OCR-)tekst en programmatisch oplossen.
// Pure functies zonder netwerk. Een oplossing krijgt `verified: true` enkel
// als ze hier zelf berekend is; anders tonen we ze nooit als "de oplossing".

export type Op = '+' | '-' | 'x' | ':';

export type MathTask =
  /** a op b = c, met één onbekende (uitkomst, eerste of tweede getal). Getallen in centen-veilige decimalen. */
  | { type: 'bewerking'; a: number | null; op: Op; b: number | null; c: number | null; unknown: 'c' | 'a' | 'b'; given?: number; raw: string; unit?: string }
  /** Onder elkaar cijferen (twee getallen boven elkaar met een bewerkingsteken). */
  | { type: 'cijferen'; a: number; op: Op; b: number; raw: string }
  /** "1/4 van 12", "de helft van 18", "½ van 18". */
  | { type: 'deel-van'; n: number; d: number; whole: number; raw: string }
  /** Klok: wijzers beschreven (door de AI) of een digitaal uur in een klokopdracht. */
  | { type: 'klok'; h: number; m: number; raw: string }
  /** Omtrek: zijden in een maat. */
  | { type: 'omtrek'; sides: number[]; unit: string; raw: string }
  /** Vraagstuk: verhaal met getallen en een vraag. Bewerking is enkel een voorstel. */
  | { type: 'vraagstuk'; numbers: number[]; question: string; raw: string; guess?: { op: Op; a: number; b: number } }
  /** Vergelijken: 45 … 54 (<, >, =). */
  | { type: 'vergelijk'; a: number; b: number; raw: string };

export interface MathSolution {
  /** Antwoord om na te kijken (getal) of tekst (klok, vergelijken). */
  answer: number | string;
  /** Leesbare bewerking, bv. "7 × 6 = 42". */
  expression: string;
  /** true = hier zelf berekend en gecontroleerd. */
  verified: boolean;
}

const DASHES = /[—–−‒-]/g;

/** Maakt OCR-tekst rekenvriendelijk: streepjes, maaltekens, breuktekens, verwarde cijfers. */
export function normalizeMath(text: string): string {
  let t = text
    .replace(/[—–−‒]/g, '-')
    .replace(/[×✕✖·•]/g, 'x')
    .replace(/÷/g, ':')
    .replace(/½/g, '1/2').replace(/¼/g, '1/4').replace(/¾/g, '3/4').replace(/⅓/g, '1/3')
    .replace(/[＝]/g, '=');
  // Tussen cijfers: X of * = maal.
  t = t.replace(/(\d)\s*[X*]\s*(?=\d|_|\.{2,}|…|\[|\?|□)/g, '$1 x ');
  // Verwarde letters in getallen (OCR): O/o -> 0, l/I/| -> 1, enkel als ze tussen of naast cijfers staan.
  t = t.replace(/(?<=\d)[Oo](?=\d|\b)/g, '0').replace(/(?<=\d)[lI|](?=\d)/g, '1');
  // "1/4 vanl2" (l = 1) en "3/4van20".
  t = t.replace(/\bvan\s*[lI|](?=\d)/g, 'van 1').replace(/(\d)\s*van(?=\s*\d)/g, '$1 van ').replace(/\bvan(?=\d)/g, 'van ');
  // Belgisch duizendtal met punt (1.000, 12.500) samenvoegen; decimalen hebben 1-2 cijfers.
  t = t.replace(/(?<![\d.,])(\d{1,3})((?:\.\d{3})+)(?![\d.,])/g, (_m, a: string, b: string) => a + b.replace(/\./g, ''));
  // Getallen met spatie als duizendtal (1 000) samenvoegen.
  t = t.replace(/\b(\d{1,3}) (\d{3})\b(?!\s*[,.]\d)/g, '$1$2');
  return t;
}

const BLANK = String.raw`(?:_{1,}|\.{2,}|…+|\[\s*\]|□|\?|\(\s*\)|\[\?\])`;
const NUM = String.raw`(?<![\d.,])(\d{1,6}(?:[.,]\d{1,2})?)(?![\d])`;
const OPS = String.raw`([+\-x:/])`;

const toNum = (s: string) => Number(s.replace(',', '.'));
const opOf = (s: string): Op => (s === '+' ? '+' : s === '-' ? '-' : s === 'x' ? 'x' : ':');
const round2 = (n: number) => Math.round(n * 100) / 100;

export function apply(a: number, op: Op, b: number): number | null {
  switch (op) {
    case '+': return round2(a + b);
    case '-': return round2(a - b);
    case 'x': return round2(a * b);
    case ':': return b !== 0 ? round2(a / b) : null;
  }
}

/** Alle rekentaken in een stuk tekst, in leesvolgorde. */
export function findMathTasks(input: string): MathTask[] {
  const text = normalizeMath(input);
  const out: { at: number; t: MathTask }[] = [];
  const used: [number, number][] = [];
  const free = (s: number, e: number) => !used.some(([a, b]) => s < b && e > a);
  const take = (m: RegExpMatchArray, t: MathTask) => {
    const s = m.index ?? 0, e = s + m[0].length;
    if (!free(s, e)) return;
    used.push([s, e]);
    out.push({ at: s, t });
  };

  // 1. Deel van een hoeveelheid: "1/4 van 12", "de helft van 18", "een kwart van 20".
  for (const m of text.matchAll(/(\d{1,2})\s*\/\s*(\d{1,2})\s+van\s+(\d{1,5})/gi)) take(m, { type: 'deel-van', n: +m[1], d: +m[2], whole: +m[3], raw: m[0] });
  for (const m of text.matchAll(/\b(?:de\s+)?(helft|derde|kwart|vierde)\s+van\s+(\d{1,5})/gi)) {
    const d = { helft: 2, derde: 3, kwart: 4, vierde: 4 }[m[1].toLowerCase() as 'helft'] ?? 2;
    take(m, { type: 'deel-van', n: 1, d, whole: +m[2], raw: m[0] });
  }

  // 1b. Digitale tijd (8:30, 14:15, 07.45): nooit een deling. Een tijd met "=" of een lege plek erachter
  //     is een klokopdracht; een tijd in een berekening (8:15 + 30 min) rekenen we niet zelf uit.
  const clockCtx = /hoe laat|\buur\b|klok|minuten|\bmin\b|tijd/i.test(text);
  for (const m of text.matchAll(/(?<![\d.,:]|€\s*)([01]?\d|2[0-3])(?::|\.(?!\d{3}))([0-5]\d)(?![\d,])/g)) {
    const h = +m[1], mm = +m[2];
    const looksTime = clockCtx || m[2].startsWith('0') || h < mm || m[1].length === 2 && m[1].startsWith('0');
    if (!looksTime) continue;
    const s0 = m.index ?? 0, rest = text.slice(s0 + m[0].length);
    const plain = /^\s*(=\s*)?(?:_{1,}|\.{2,}|…+)?\s*(?:$|\n)/.test(rest);
    if (plain && h >= 0 && h <= 23) take(m, { type: 'klok', h: h % 12 === 0 ? 12 : h % 12, m: mm, raw: m[0] });
    else { used.push([s0, s0 + m[0].length + (rest.match(/^[^\n]*/)?.[0].length ?? 0)]); }
  }

  // 2. Ontbrekend getal: "7 x __ = 42", "__ + 5 = 12", "36 : 4 = __".
  for (const m of text.matchAll(new RegExp(`${BLANK}\\s*${OPS}\\s*${NUM}\\s*=\\s*${NUM}`, 'g')))
    take(m, { type: 'bewerking', a: null, op: opOf(m[1]), b: toNum(m[2]), c: toNum(m[3]), unknown: 'a', raw: m[0].trim() });
  for (const m of text.matchAll(new RegExp(`${NUM}\\s*${OPS}\\s*${BLANK}\\s*=\\s*${NUM}`, 'g')))
    take(m, { type: 'bewerking', a: toNum(m[1]), op: opOf(m[2]), b: null, c: toNum(m[3]), unknown: 'b', raw: m[0].trim() });

  // 3. Gewone bewerking, eventueel met geld of maat: "245 + 132 = 377", "€ 2,50 + € 1,20 =", "63:9=".
  const unitRe = String.raw`\s*(€|euro|cm|mm|dm|km|m|kg|g|l|cl|ml|dl|min|uur)?`;
  const re = new RegExp(String.raw`(?<![\d.,:])(€\s*)?${NUM}${unitRe}\s*${OPS}\s*(?:€\s*)?${NUM}${unitRe}\s*=\s*(?:€\s*)?(?:${NUM}(?!\s*[+\-x:/]\s*\d))?`, 'gi');
  for (const m of text.matchAll(re)) {
    const op = opOf(m[4]);
    if (m[4] === '/' ) continue; // 3/4 = breuk, geen deling
    const unit = m[1] ? '€' : (m[3] || m[6] || undefined);
    const t: MathTask = { type: 'bewerking', a: toNum(m[2]), op, b: toNum(m[5]), c: null, unknown: 'c', raw: m[0].trim(), unit: unit?.toLowerCase() === 'euro' ? '€' : unit };
    if (m[7] !== undefined) t.given = toNum(m[7]);
    take(m, t);
  }

  // 4. Onder elkaar cijferen: getal op één regel, "+ getal" (of "- getal") op de volgende.
  for (const m of text.matchAll(/(^|\n)[ \t]*(\d{2,6})[ \t]*\n[ \t]*([+\-x:])[ \t]*(\d{1,6})[ \t]*(?=\n|$)/g)) {
    const s = (m.index ?? 0) + m[1].length;
    const fake = Object.assign([m[0].slice(m[1].length)], { index: s }) as unknown as RegExpMatchArray;
    take(fake, { type: 'cijferen', a: +m[2], op: opOf(m[3]), b: +m[4], raw: `${m[2]} ${m[3]} ${m[4]}` });
  }

  // 5. Klok, zoals de AI hem beschrijft: [klok: kleine wijzer bij 3, grote wijzer bij 12].
  for (const m of text.matchAll(/\[\s*klok[^\]]*?kleine wijzer (?:bij|op) (?:de )?(\d{1,2})[^\]]*?grote wijzer (?:bij|op) (?:de )?(\d{1,2})[^\]]*\]/gi)) {
    const h = +m[1], big = +m[2];
    if (h >= 1 && h <= 12 && big >= 1 && big <= 12) take(m, { type: 'klok', h, m: (big % 12) * 5, raw: m[0] });
  }

  // 6. Vergelijken: "45 … 54" zonder =, enkel als het blad over vergelijken gaat, nooit in een rij
  //    (10 … 20 … 30) of na een bewerking op dezelfde regel (12 + 3 … 15).
  if (/vergelijk|[<>]|\bteken\b|groter|kleiner|evenveel/i.test(text)) {
    for (const m of text.matchAll(new RegExp(`(?<![\\d=+\\-x:./])\\b(\\d{1,6})\\s*(?:_{2,}|\\.{3,}|…|○|◯|\\(\\s*\\))\\s*(\\d{1,6})\\b(?!\\s*=)`, 'g'))) {
      const s0 = m.index ?? 0;
      const lineStart = text.lastIndexOf('\n', s0) + 1;
      const before = text.slice(lineStart, s0);
      const after = text.slice(s0 + m[0].length).match(/^[^\n]*/)?.[0] ?? '';
      if (/[+\-x:=]\s*$|[+\-x:]\s*\d+\s*$/.test(before) || /\d\s*(?:_{2,}|\.{3,}|…)\s*$/.test(before) || /^\s*(?:_{2,}|\.{3,}|…)\s*\d/.test(after) || /^\s*[+\-x:]/.test(after)) continue;
      take(m, { type: 'vergelijk', a: +m[1], b: +m[2], raw: m[0] });
    }
  }

  out.sort((x, y) => x.at - y.at);
  const tasks = out.map((o) => o.t);

  // 7. Omtrek: enkel als de opdracht over omtrek gaat en er maten staan.
  if (!tasks.length && /omtrek/i.test(text)) {
    const ms = [...text.matchAll(/(\d{1,4}(?:[.,]\d)?)\s*(mm|cm|dm|m)\b/g)];
    if (ms.length >= 2) {
      let sides = ms.map((x) => toNum(x[1]));
      if (/rechthoek/i.test(text) && sides.length === 2) sides = [sides[0], sides[1], sides[0], sides[1]];
      if (/vierkant/i.test(text) && sides.length === 1) sides = [sides[0], sides[0], sides[0], sides[0]];
      tasks.push({ type: 'omtrek', sides, unit: ms[0][2], raw: text.trim().slice(0, 200) });
    }
  }

  // 8. Vraagstuk: verhaal met minstens twee getallen en een vraag.
  if (!tasks.length) {
    const q = text.match(/[^.?!\n]*\b(hoeveel|hoe\s+(?:lang|ver|zwaar|duur|laat|veel)|wat\s+kost|wie\s+heeft\s+(?:meer|minder))[^?]*\?/i);
    const body = text.replace(/^\s*\(?\d{1,2}[.)]\s+/gm, '').replace(/^\s*(antwoord|antw\.?)\b.*$/gim, '');
    const numbers = [...body.matchAll(/(?<![\d/])\d{1,5}(?:[.,]\d{1,2})?(?![\d/])/g)].map((x) => toNum(x[0]));
    if (q && numbers.length >= 2) tasks.push({ type: 'vraagstuk', numbers: numbers.slice(0, 6), question: q[0].trim(), raw: text.trim().slice(0, 400), guess: guessStory(body, numbers.slice(0, 6)) });
  }
  return tasks;
}

/**
 * Voorstel voor de bewerking van een eenvoudig vraagstuk (twee getallen,
 * duidelijk signaalwoord). Dit is een hulp, geen gecontroleerde oplossing.
 */
export function guessStory(text: string, numbers: number[]): { op: Op; a: number; b: number } | undefined {
  if (numbers.length !== 2) return undefined;
  const t = text.toLowerCase();
  const [x, y] = numbers;
  const big = Math.max(x, y), small = Math.min(x, y);
  if (/\b(eerlijk\s+verdel|verdeel|verdelen|per\s+(kind|persoon)|evenveel|in\s+groepjes\s+van|zakjes\s+van\s+\d+.*hoeveel\s+zakjes)/.test(t)) return big % small === 0 ? { op: ':', a: big, b: small } : undefined;
  if (/\b(elk|ieder|keer|telkens|per\s+(stuk|doos|zak|week|dag)|dozen\s+met|zakjes\s+met|rijen\s+van)\b/.test(t)) return { op: 'x', a: x, b: y };
  if (/\b(nog\s+over|blijft|blijven|over\b|minder|verschil|meer\s+dan|te\s+weinig|weg|kwijt|eet\s+er|geeft\s+.*\bweg|verliest|terug)/.test(t)) return { op: '-', a: big, b: small };
  if (/\b(samen|in\s+totaal|erbij|bij\s+elkaar|allemaal|krijgt\s+.*\berbij|koopt\s+.*\bnog)\b/.test(t)) return { op: '+', a: x, b: y };
  return undefined;
}

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ','));
const sym = (op: Op) => (op === 'x' ? '×' : op);

/** Vlaamse kloktaal: 3:00 = "3 uur", 3:30 = "half 4", 3:15 = "kwart over 3", 3:45 = "kwart voor 4". */
export function flemishTime(h: number, m: number): string {
  const next = (h % 12) + 1;
  if (m === 0) return `${h} uur`;
  if (m === 15) return `kwart over ${h}`;
  if (m === 30) return `half ${next}`;
  if (m === 45) return `kwart voor ${next}`;
  if (m < 15) return `${m} over ${h}`;
  if (m < 30) return `${30 - m} voor half ${next}`;
  if (m < 45) return `${m - 30} over half ${next}`;
  return `${60 - m} voor ${next}`;
}

/** Lost een taak programmatisch op. `null` = geen betrouwbare oplossing mogelijk. */
export function solveMathTask(t: MathTask): MathSolution | null {
  switch (t.type) {
    case 'bewerking': {
      const u = t.unit === '€' ? '€ ' : '';
      if (t.unknown === 'c' && t.a !== null && t.b !== null) {
        const r = apply(t.a, t.op, t.b);
        if (r === null || r < 0) return null;
        if (t.op === ':' && !Number.isInteger(r) && !t.unit) {
          const q = Math.floor(t.a / t.b), rest = t.a - q * t.b;
          return { answer: `${q} rest ${rest}`, expression: `${fmt(t.a)} : ${fmt(t.b)} = ${q} rest ${rest}`, verified: true };
        }
        return { answer: r, expression: `${u}${fmt(t.a)} ${sym(t.op)} ${u}${fmt(t.b)} = ${u}${fmt(r)}`, verified: true };
      }
      if (t.unknown === 'a' && t.b !== null && t.c !== null) {
        const inv: Record<Op, () => number | null> = { '+': () => apply(t.c!, '-', t.b!), '-': () => apply(t.c!, '+', t.b!), x: () => (t.b ? apply(t.c!, ':', t.b!) : null), ':': () => apply(t.c!, 'x', t.b!) };
        const a = inv[t.op]();
        if (a === null || a < 0 || apply(a, t.op, t.b) !== t.c) return null;
        return { answer: a, expression: `${fmt(a)} ${sym(t.op)} ${fmt(t.b)} = ${fmt(t.c)}`, verified: true };
      }
      if (t.unknown === 'b' && t.a !== null && t.c !== null) {
        const inv: Record<Op, () => number | null> = { '+': () => apply(t.c!, '-', t.a!), '-': () => apply(t.a!, '-', t.c!), x: () => (t.a ? apply(t.c!, ':', t.a!) : null), ':': () => (t.c ? apply(t.a!, ':', t.c!) : null) };
        const b = inv[t.op]();
        if (b === null || b < 0 || apply(t.a, t.op, b) !== t.c) return null;
        return { answer: b, expression: `${fmt(t.a)} ${sym(t.op)} ${fmt(b)} = ${fmt(t.c)}`, verified: true };
      }
      return null;
    }
    case 'cijferen': {
      const r = apply(t.a, t.op, t.b);
      if (r === null || r < 0 || !Number.isInteger(r)) return null;
      return { answer: r, expression: `${t.a} ${sym(t.op)} ${t.b} = ${r}`, verified: true };
    }
    case 'deel-van': {
      if (t.d === 0 || t.whole % t.d !== 0) return null;
      const r = (t.whole / t.d) * t.n;
      return { answer: r, expression: `${t.n}/${t.d} van ${t.whole} = ${r} (${t.whole} : ${t.d} = ${t.whole / t.d}${t.n > 1 ? `, × ${t.n} = ${r}` : ''})`, verified: true };
    }
    case 'klok':
      return { answer: flemishTime(t.h, t.m), expression: `${t.h}:${String(t.m).padStart(2, '0')} = ${flemishTime(t.h, t.m)}`, verified: true };
    case 'omtrek': {
      const r = round2(t.sides.reduce((s, x) => s + x, 0));
      return { answer: r, expression: `${t.sides.map(fmt).join(' + ')} = ${fmt(r)} ${t.unit}`, verified: true };
    }
    case 'vergelijk':
      return { answer: t.a < t.b ? '<' : t.a > t.b ? '>' : '=', expression: `${t.a} ${t.a < t.b ? '<' : t.a > t.b ? '>' : '='} ${t.b}`, verified: true };
    case 'vraagstuk':
      return null; // nooit automatisch: enkel stappen en een voorstel als hint
  }
}

/** Evalueert een eenvoudige uitdrukking "a op b" (voor controle van AI-antwoorden). */
export function evalSimple(expr: string): number | null {
  const m = normalizeMath(expr).match(/^\s*€?\s*(\d{1,6}(?:[.,]\d{1,2})?)\s*([+\-x:])\s*€?\s*(\d{1,6}(?:[.,]\d{1,2})?)\s*(?:=.*)?$/);
  if (!m) return null;
  return apply(toNum(m[1]), opOf(m[2]), toNum(m[3]));
}

const NUM_WORDS: Record<string, number> = { een: 1, één: 1, twee: 2, drie: 3, vier: 4, vijf: 5, zes: 6, zeven: 7, acht: 8, negen: 9, tien: 10, elf: 11, twaalf: 12, vijftien: 15, twintig: 20, dertig: 30, veertig: 40, vijftig: 50 };
/** "half vier" → "half 4", "kwart over drie" → "kwart over 3", "drie uur" → "3 uur". */
export function wordsToDigits(s: string): string {
  return s.replace(/\p{L}+/gu, (w) => (w.toLowerCase() in NUM_WORDS ? String(NUM_WORDS[w.toLowerCase()]) : w));
}

/** Kijkt een antwoord van het kind na. 'onleesbaar' telt nooit als fout; twijfel is nooit fout. */
export function checkAnswer(t: MathTask, given: string): 'juist' | 'kijk-nog-eens' | 'onleesbaar' {
  const sol = solveMathTask(t);
  const g = wordsToDigits(given.trim().toLowerCase().replace(/\s+/g, ' ')).replace(/\s*uur\s*$/, ' uur').trim();
  if (!g || !sol) return 'onleesbaar';
  if (typeof sol.answer === 'string') {
    if (/rest/.test(sol.answer)) {
      const m = g.match(/^(\d+)\s*(?:r|rest)\.?\s*(\d+)$/);
      const want = sol.answer.match(/^(\d+) rest (\d+)$/)!;
      if (!m) return /^\d+$/.test(g) ? 'kijk-nog-eens' : 'onleesbaar';
      return m[1] === want[1] && m[2] === want[2] ? 'juist' : 'kijk-nog-eens';
    }
    if (t.type === 'klok') {
      const digital = g.replace(/\./g, ':');
      const ok = [sol.answer.toLowerCase(), `${t.h}:${String(t.m).padStart(2, '0')}`, `${t.h + 12}:${String(t.m).padStart(2, '0')}`, t.m === 0 ? `${t.h}` : ''].filter(Boolean);
      if (ok.includes(digital) || ok.includes(g)) return 'juist';
      return /\d/.test(g) ? 'kijk-nog-eens' : 'onleesbaar';
    }
    return g === sol.answer.toLowerCase() ? 'juist' : 'kijk-nog-eens';
  }
  const n = Number(g.replace(/[€\s]/g, '').replace(/[a-z]+$/, '').replace(',', '.'));
  if (Number.isNaN(n)) return 'onleesbaar';
  return Math.abs(n - sol.answer) < 0.005 ? 'juist' : 'kijk-nog-eens';
}

export { DASHES };
