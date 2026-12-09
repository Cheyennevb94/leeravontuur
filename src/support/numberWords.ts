// Getallen in woorden bij rekenen (Deel 4, punt 4): een lees- of spelfout mag
// geen punten kosten als het getal juist is. "drieentwintig", "drie en twintig",
// "drieëntwintig" en "drieëntwintich" zijn allemaal 23.
// Veilig: een geschreven woord telt enkel als het (na normalisatie) duidelijk
// dichter bij het verwachte getal ligt dan bij elk ander getal van 0 tot 1000,
// en nooit als het precies de schrijfwijze van een ander getal is.

const UNITS = ['nul', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf', 'dertien', 'veertien', 'vijftien', 'zestien', 'zeventien', 'achttien', 'negentien'];
const TENS = ['', '', 'twintig', 'dertig', 'veertig', 'vijftig', 'zestig', 'zeventig', 'tachtig', 'negentig'];

/** Standaardschrijfwijze (zonder trema), 0 – 1000. */
export function numberToDutch(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 1000) throw new RangeError('0 – 1000');
  if (n === 1000) return 'duizend';
  if (n < 20) return UNITS[n];
  if (n < 100) {
    const t = Math.floor(n / 10), u = n % 10;
    return u ? `${UNITS[u]}en${TENS[t]}` : TENS[t];
  }
  const h = Math.floor(n / 100), rest = n % 100;
  return `${h === 1 ? '' : UNITS[h]}honderd${rest ? numberToDutch(rest) : ''}`;
}

/** Klankgelijke spellingen samenvoegen; spaties, streepjes, trema's en "en" weg. */
export function normalizeNumberWord(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z]/g, '')
    .replace(/y/g, 'ij')
    .replace(/ei/g, 'ij')
    .replace(/dt\b|d$/g, 't')
    .replace(/ch$/g, 'g')
    .replace(/v/g, 'f')
    .replace(/z/g, 's')
    .replace(/th/g, 't')
    .replace(/(.)\1+/g, '$1');
}

function distance(a: string, b: string): number {
  const m = a.length, n = b.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}

let table: { n: number; norm: string }[] | null = null;
function all() {
  if (!table) table = Array.from({ length: 1001 }, (_, n) => ({ n, norm: normalizeNumberWord(numberToDutch(n)) }));
  return table;
}

/** Bevat het antwoord letters (en dus mogelijk een getal in woorden)? */
export const hasLetters = (s: string) => /\p{L}/u.test(s);

/**
 * Is `given` een (mogelijk fout gespeld) getal in woorden voor `expected`?
 * Toegestane afwijking: 1 teken bij korte woorden, 2 bij woorden van 9+ letters,
 * en het woord moet strikt dichter bij `expected` liggen dan bij elk ander getal.
 */
export function numberWordMatches(given: string, expected: number): boolean {
  if (!Number.isInteger(expected) || expected < 0 || expected > 1000) return false;
  const g = normalizeNumberWord(given);
  if (!g || g.length > 40) return false;
  const target = all()[expected].norm;
  if (g === target) return true;
  const allowed = target.length >= 9 ? 2 : target.length >= 4 ? 1 : 0;
  const d = distance(g, target);
  if (d > allowed) return false;
  for (const o of all()) if (o.n !== expected && distance(g, o.norm) <= d) return false;
  return true;
}
