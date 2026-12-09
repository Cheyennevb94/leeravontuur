// Spellingregels als berekening, zodat antwoorden nooit ingetypt worden.
// Bronnen (zie LITERACY.md): Team Taaladvies, Spellingregels (basisbegrippen,
// meervouden, verkleinwoorden, werkwoordspelling). De functies dekken de gewone
// gevallen; woorden die anders gaan staan in een uitzonderingenlijst en elk
// woord in de atelierlijsten wordt getest tegen een nagekeken verwachting.
import { soundGroups, syllables } from './syllables';

const LONG_DOUBLE = ['aa', 'ee', 'oo', 'uu'];
const SHORT = ['a', 'e', 'i', 'o', 'u'];
const UNSTRESSED_END = /(el|er|em|en|je)$/;

/** Uitzonderingen op de meervoudsregel (klinker verandert of blijft kort). */
export const PLURAL_EXCEPTIONS: Record<string, string> = {
  dag: 'dagen', weg: 'wegen', glas: 'glazen', schip: 'schepen', stad: 'steden', pad: 'paden', slot: 'sloten', bad: 'baden', gat: 'gaten', god: 'goden', blad: 'bladeren', kind: 'kinderen', ei: 'eieren', koe: 'koeien'
};

/** Uitzonderingen op de verkleinwoordregel. */
export const DIMINUTIVE_EXCEPTIONS: Record<string, string> = {
  glas: 'glaasje', pad: 'paadje', schip: 'scheepje', blad: 'blaadje', gat: 'gaatje', rad: 'raadje', vat: 'vaatje', koning: 'koninkje', ketting: 'kettinkje'
};

function lastVowel(word: string) {
  const u = soundGroups(word, true);
  let vi = -1;
  for (let i = u.length - 1; i >= 0; i--) if (u[i].kind === 'klinker') { vi = i; break; }
  return { units: u, vi, vowel: vi >= 0 ? u[vi].text.toLowerCase() : '', tail: u.slice(vi + 1).map((x) => x.text.toLowerCase()) };
}

/** Is de (laatste) klinker kort? Kort = één klinkerletter in een gesloten lettergreep. */
export function isShortVowel(word: string): boolean {
  const { vowel, tail } = lastVowel(word);
  return SHORT.includes(vowel) && tail.length > 0;
}

/** Lange klank met twee letters (aa, ee, oo, uu) in het woord. */
export function hasLongDouble(word: string): boolean {
  return LONG_DOUBLE.includes(lastVowel(word).vowel);
}

/** Meervoud van een zelfstandig naamwoord (gewone gevallen + uitzonderingen). */
export function plural(word: string): string {
  const w = word.toLowerCase();
  if (PLURAL_EXCEPTIONS[w]) return PLURAL_EXCEPTIONS[w];
  if (syllables(w).length > 1 && UNSTRESSED_END.test(w)) return `${w}s`;
  const { vowel, tail } = lastVowel(w);
  const voice = (s: string) => s.replace(/s$/, 'z').replace(/f$/, 'v');
  if (LONG_DOUBLE.includes(vowel) && tail.length === 1 && tail[0].length === 1) {
    // open lettergreep: één klinkerletter (maan → ma-nen)
    const stem = w.slice(0, w.length - 2) + w.slice(w.length - 1);
    return `${voice(stem)}en`;
  }
  if (SHORT.includes(vowel) && tail.length === 1 && tail[0].length === 1 && !['w', 'x', 'j'].includes(tail[0])) {
    // korte klank: medeklinker verdubbelen (bal → bal-len)
    return `${w}${tail[0]}en`;
  }
  if (tail.length === 1 && tail[0].length === 1 && !SHORT.includes(vowel)) return `${voice(w)}en`; // huis → huizen
  return `${w}en`;
}

/** Verkleinwoord (gewone gevallen + uitzonderingen). */
export function diminutive(word: string): string {
  const w = word.toLowerCase();
  if (DIMINUTIVE_EXCEPTIONS[w]) return DIMINUTIVE_EXCEPTIONS[w];
  const { vowel, tail } = lastVowel(w);
  const multi = syllables(w).length > 1;
  if (tail.length === 0) return /[aiou]$/.test(w) && vowel.length === 1 ? `${w}${w.slice(-1)}tje` : `${w}tje`;
  const end = tail.join('');
  if (multi && /(el|er|en)$/.test(w)) return `${w}tje`; // tafeltje, emmertje, kussentje
  if (multi && /em$/.test(w)) return `${w}pje`; // bezempje
  if (end === 'm') return SHORT.includes(vowel) ? `${w}metje` : `${w}pje`; // kammetje / boompje
  if (/^[lr]m$/.test(end)) return `${w}pje`; // armpje, filmpje
  if (['l', 'n', 'r', 'ng'].includes(end) && SHORT.includes(vowel)) return end === 'ng' ? `${w}etje` : `${w}${end}etje`; // balletje, ringetje
  if (['l', 'n', 'r', 'w'].includes(end)) return `${w}tje`; // stoeltje, deurtje, touwtje
  return `${w}je`;
}

/** Stam van een werkwoord (lopen → loop, zitten → zit, geven → geef). */
export function verbStem(inf: string): string {
  let b = inf.toLowerCase().replace(/en$/, '');
  if (b.length >= 2 && b[b.length - 1] === b[b.length - 2] && !SHORT.includes(b[b.length - 1])) b = b.slice(0, -1);
  else {
    const { vowel, tail } = lastVowel(b);
    if (['a', 'e', 'o', 'u'].includes(vowel) && tail.length === 1 && tail[0].length === 1) {
      const i = b.length - 1;
      b = b.slice(0, i - 1) + vowel + vowel + b.slice(i);
    }
  }
  return b.replace(/v$/, 'f').replace(/z$/, 's');
}

/** Tegenwoordige tijd: ik → stam, jij/hij/zij → stam + t (geen t als de stam al op t eindigt). */
export function presentForm(inf: string, person: 'ik' | 'jij' | 'hij'): string {
  const s = verbStem(inf);
  if (person === 'ik') return s;
  return s.endsWith('t') ? s : `${s}t`;
}
