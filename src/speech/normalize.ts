// Spraaknormalisatie: zet schrijfwijzen die een computerstem slecht of fout
// uitspreekt om naar gewone Vlaamse spreektaal, vóór de tekst naar de stem gaat.
//   3 × 4 = ?      → 3 keer 4 is hoeveel?   (maaltafels: "keer", zoals kinderen ze opzeggen)
//   12 : 3, 12 ÷ 3 → 12 gedeeld door 3
//   € 2,50         → 2 euro 50
//   1/2, 3/4       → een half, drie vierde
//   2de leerjaar   → tweede leerjaar
//   14:30          → 14 uur 30 (digitale tijd zoals hij er staat: eenduidig, geen
//                    gok tussen "half drie" 's middags of 's nachts; analoge
//                    klokvragen in de lessen staan al in woorden)
//   5 cm, 2 kg     → 5 centimeter, 2 kilogram
//   1.000 en 2,5   → 1000 en 2 komma 5 (Belgische notatie: punt = duizendtal, komma = decimaal)
//   12/03/2026     → 12 maart 2026
// Hele getallen blijven cijfers: elke Nederlandse stem leest die goed.
// Arabische tekst wordt nooit aangeraakt (de tekst blijft precies zoals hij is).

const ARABIC = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;

const ONES = ['nul', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf', 'dertien', 'veertien', 'vijftien', 'zestien', 'zeventien', 'achttien', 'negentien'];
const TENS = ['', '', 'twintig', 'dertig', 'veertig', 'vijftig', 'zestig', 'zeventig', 'tachtig', 'negentig'];
const ORD_SMALL = ['nulde', 'eerste', 'tweede', 'derde', 'vierde', 'vijfde', 'zesde', 'zevende', 'achtste', 'negende', 'tiende', 'elfde', 'twaalfde', 'dertiende', 'veertiende', 'vijftiende', 'zestiende', 'zeventiende', 'achttiende', 'negentiende'];
export const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];

/** Hoofdtelwoord in woorden (0 – 999 999), zoals in de Nederlandse spelling. */
export function cardinalWords(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 999_999) return String(n);
  if (n < 20) return ONES[n];
  if (n < 100) {
    const t = Math.floor(n / 10), e = n % 10;
    if (!e) return TENS[t];
    const link = e === 2 || e === 3 ? 'ën' : 'en'; // tweeëntwintig, drieëntwintig
    return `${ONES[e]}${link}${TENS[t]}`;
  }
  if (n < 1000) {
    const h = Math.floor(n / 100), r = n % 100;
    return `${h === 1 ? '' : ONES[h]}honderd${r ? cardinalWords(r) : ''}`;
  }
  const k = Math.floor(n / 1000), r = n % 1000;
  return `${k === 1 ? '' : cardinalWords(k)}duizend${r ? cardinalWords(r) : ''}`;
}

/** Rangtelwoord: 1 → eerste, 3 → derde, 8 → achtste, 20 → twintigste, 101 → honderdeerste. */
export function ordinalWords(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 999_999) return `${n}de`;
  if (n < 20) return ORD_SMALL[n];
  const r = n % 100;
  if (n >= 100 && r > 0 && r < 20) return cardinalWords(n - r) + ORD_SMALL[r];
  return `${cardinalWords(n)}ste`;
}

/** Teller van een breuk in woorden (1 → één, 3 → drie); grote tellers blijven cijfers. */
const numeratorWords = (n: number) => (n === 1 ? 'één' : n <= 20 ? cardinalWords(n) : String(n));

/** Breuk in spreektaal: 1/2 → een half, 3/4 → drie vierde, 1/3 → één derde, 3/2 → drie halve. */
export function fractionWords(num: number, den: number): string {
  if (den === 2) return num === 1 ? 'een half' : `${numeratorWords(num)} halve`;
  return `${numeratorWords(num)} ${ordinalWords(den)}`;
}

const UNITS: Record<string, string> = {
  mm: 'millimeter', cm: 'centimeter', dm: 'decimeter', m: 'meter', km: 'kilometer',
  'mm²': 'vierkante millimeter', 'cm²': 'vierkante centimeter', 'dm²': 'vierkante decimeter', 'm²': 'vierkante meter', 'km²': 'vierkante kilometer',
  'cm³': 'kubieke centimeter', 'dm³': 'kubieke decimeter', 'm³': 'kubieke meter',
  mg: 'milligram', g: 'gram', kg: 'kilogram',
  ml: 'milliliter', cl: 'centiliter', dl: 'deciliter', l: 'liter',
  min: 'minuten', sec: 'seconden', 'km/u': 'kilometer per uur', '°C': 'graden', '°': 'graden'
};

const ABBREV: [RegExp, string][] = [
  [/\bbv\.\s?/gi, 'bijvoorbeeld '],
  [/\bbijv\.\s?/gi, 'bijvoorbeeld '],
  [/\bblz\.\s?/gi, 'bladzijde '],
  [/\bp\.\s?(?=\d)/g, 'pagina '],
  [/\bnr\.\s?/gi, 'nummer '],
  [/\bo\.a\.\s?/gi, 'onder andere '],
  [/\benz\.(?=\s|$)/gi, 'enzovoort'],
  [/\bd\.w\.z\.\s?/gi, 'dat wil zeggen ']
];

const VULGAR: Record<string, [number, number]> = { '½': [1, 2], '⅓': [1, 3], '⅔': [2, 3], '¼': [1, 4], '¾': [3, 4], '⅕': [1, 5], '⅛': [1, 8], '⅒': [1, 10] };

/** Haalt duizendtalpunten weg: 1.250 → 1250. */
const dropThousands = (s: string) => s.replace(/\./g, '');
const NUM = String.raw`\d{1,3}(?:\.\d{3})+|\d+`;

// Wat links en rechts van een rekenteken mag staan: een cijfer, een open plek
// (_ … ... ? □) of een haakje.
const L = String.raw`(?<=[\d_…?□▢)]|\.\.\.)`;
const R = String.raw`(?=\s*(?:[\d_…?□▢(]|\.\.\.))`;
const BLANK = String.raw`(?:_+|…|\.{3,}|\?|□|▢)`;

function money(euro: string, cents?: string): string {
  const e = Number(dropThousands(euro));
  const c = cents && /\d/.test(cents) ? Number(cents.length === 1 ? cents + '0' : cents) : 0;
  if (e === 0 && c > 0) return `${c} cent`;
  return c ? `${e} euro ${c}` : `${e} euro`;
}

function dateWords(d: number, m: number, y?: string): string | null {
  if (d < 1 || d > 31 || m < 1 || m > 12) return null;
  const year = y === undefined ? '' : ` ${y.length === 2 ? `20${y}` : y}`;
  return `${d} ${MONTHS[m - 1]}${year}`;
}

/**
 * Maakt tekst klaar voor een Nederlandstalige stem (nl-BE / nl-NL).
 * Laat Arabische tekst volledig ongemoeid.
 */
export function normalizeForSpeech(input: string): string {
  if (!input || ARABIC.test(input)) return input;
  let t = input.replace(/[   ]/g, ' ');

  for (const [re, rep] of ABBREV) t = t.replace(re, rep);

  // Breuktekens: 2½ → 2 1/2, ½ → 1/2
  t = t.replace(/(\d)?\s?([½⅓⅔¼¾⅕⅛⅒])/g, (_, w: string | undefined, f: string) => `${w ? `${w} ` : ''}${VULGAR[f][0]}/${VULGAR[f][1]}`);

  // Geld: € 2,50 · €2,- · 2,50 euro · 2,50 € · € 1.250,00
  t = t.replace(new RegExp(String.raw`€\s?(${NUM})(?:,(\d{1,2}|-|—))?`, 'g'), (_, e: string, c?: string) => money(e, c));
  t = t.replace(new RegExp(String.raw`\b(${NUM}),(\d{1,2}|-)\s?(?:euro\b|€|EUR\b)`, 'g'), (_, e: string, c: string) => money(e, c));
  t = t.replace(/\b(\d+)\s?€/g, '$1 euro');
  t = t.replace(/\b(\d+)\s?(?:ct|c)\b(?!\w)/g, '$1 cent');

  // Datums: 12/03/2026, 12-3-2026, 12.03.26
  t = t.replace(/\b(\d{1,2})([/.-])(\d{1,2})\2(\d{4}|\d{2})\b/g, (m, d: string, _s: string, mo: string, y: string) => dateWords(Number(d), Number(mo), y) ?? m);

  // Datum zonder jaar, enkel na een dag of voorzetsel: vrijdag 12/12, tegen 3/10
  t = t.replace(/\b(maandag|dinsdag|woensdag|donderdag|vrijdag|zaterdag|zondag|op|tegen|tot|vanaf|voor|vóór)\s+(\d{1,2})\/(\d{1,2})\b(?!\/)/gi, (m, w: string, d: string, mo: string) => {
    const dw = dateWords(Number(d), Number(mo));
    return dw ? `${w} ${dw}` : m;
  });

  // Tijden: 14:30, 8:05 uur, 14u30, 14.30u, 14u
  t = t.replace(/\b([01]?\d|2[0-3])(?::|\.(?=\d{2}\s?u))([0-5]\d)(?:\s?(?:uur|u)\b)?/g, (_, h: string, m: string) => `${Number(h)} uur${m === '00' ? '' : ` ${Number(m)}`}`);
  t = t.replace(/\b([01]?\d|2[0-3])\s?[uh]\s?([0-5]\d)\b/g, (_, h: string, m: string) => `${Number(h)} uur${m === '00' ? '' : ` ${Number(m)}`}`);
  t = t.replace(/\b([01]?\d|2[0-3])u\b/g, '$1 uur');

  // Rangtelwoorden: 1ste, 2de, 3e, 20ste
  t = t.replace(/\b(\d{1,4})(?:ste|de|e)\b/g, (_, n: string) => ordinalWords(Number(n)));

  // Rekentekens (maal → "keer": zo zeggen kinderen de maaltafels op)
  t = t.replace(new RegExp(`${L}\\s*[×*·]\\s*${R}`, 'g'), ' keer ');
  t = t.replace(/(?<=\d)\s*[xX]\s*(?=\d|_|…|□|▢)/g, ' keer ');
  t = t.replace(/\s*×\s*/g, ' keer ');
  t = t.replace(/\b(\d+)\s?x(?=\s+\p{L})/gu, '$1 keer'); // 3x per week
  t = t.replace(/\s*÷\s*/g, ' gedeeld door ');
  t = t.replace(new RegExp(`${L}\\s+:\\s+${R}`, 'g'), ' gedeeld door ');
  t = t.replace(/(?<=\d):(?=\d)/g, ' gedeeld door '); // 12:3 (tijden zijn hierboven al omgezet)
  t = t.replace(/(?<=\d)\s*\/\s*(?=\d+\s*=)/g, ' gedeeld door '); // 12 / 3 = (deelsom, geen breuk)
  t = t.replace(new RegExp(`${L}\\s*\\+\\s*${R}`, 'g'), ' plus ');
  t = t.replace(/\s\+\s/g, ' plus ');
  t = t.replace(new RegExp(`${L}\\s*[−–]\\s*${R}`, 'g'), ' min ');
  t = t.replace(new RegExp(`${L}\\s+-\\s+${R}`, 'g'), ' min ');
  t = t.replace(/(?<=\d)-(?=\d+\s*=)/g, ' min ');
  t = t.replace(/\s*≠\s*/g, ' is niet gelijk aan ');
  t = t.replace(/\s*≤\s*/g, ' is kleiner dan of gelijk aan ');
  t = t.replace(/\s*≥\s*/g, ' is groter dan of gelijk aan ');
  t = t.replace(new RegExp(`${L}\\s*<\\s*${R}`, 'g'), ' is kleiner dan ');
  t = t.replace(new RegExp(`${L}\\s*>\\s*${R}`, 'g'), ' is groter dan ');
  t = t.replace(/\s*=\s*/g, ' is ');

  // Open plekken in een som: 8 plus 5 is ? → 8 plus 5 is hoeveel?
  const OPW = '(?:plus|min|keer|maal|door|is|dan)';
  t = t.replace(new RegExp(`(?<=\\b${OPW} )${BLANK}`, 'g'), (b: string) => (b === '?' ? 'hoeveel?' : 'hoeveel'));
  t = t.replace(new RegExp(`${BLANK}(?= ${OPW}\\b)`, 'g'), 'hoeveel');

  // Haakjes rond een berekening
  t = t.replace(/\(([^()]*\d[^()]*\b(?:plus|min|keer|maal|gedeeld door)\b[^()]*)\)/g, ' haakje openen $1 haakje sluiten ');

  // Gemengde getallen en breuken: 2 1/2 → 2 en een half; 3/4 → 3 vierde
  t = t.replace(/\b(\d+) (\d{1,2})\/(\d{1,3})\b(?![/\d])/g, (m, w: string, n: string, d: string) => (Number(n) < Number(d) && Number(d) > 1 ? `${w} en ${fractionWords(Number(n), Number(d))}` : m));
  t = t.replace(/(?<![\d/])(\d{1,3})\/(\d{1,3})(?![/\d])/g, (m, n: string, d: string) => (Number(d) > 1 ? fractionWords(Number(n), Number(d)) : m));

  // Procent
  t = t.replace(/(\d)\s?%/g, '$1 procent');

  // Maateenheden na een getal
  t = t.replace(/(\d)\s?(km\/u|mm²|cm²|dm²|m²|km²|cm³|dm³|m³|°C|°|mm|cm|dm|km|mg|kg|ml|cl|dl|min(?!\s+(?:\d|hoeveel))|sec|m|g|l)(?![\w²³])/g, (_, d: string, u: string) => `${d} ${UNITS[u]}`);

  // Getallen in Belgische notatie: 1.000 → 1000; 2,5 → 2 komma 5
  t = t.replace(/\b\d{1,3}(?:\.\d{3})+(?![.,]?\d)/g, (m) => dropThousands(m));
  t = t.replace(/(\d),(\d)/g, '$1 komma $2');
  // Een punt tussen cijfers zonder groepjes van 3 (bv. oefening 1.2) blijft staan:
  // in België is de punt geen decimaalteken.

  return t.replace(/\s{2,}/g, ' ').replace(/\s+([.,!?])/g, '$1').trim();
}
