// Hulpfuncties voor de leescoach. Spraakherkenning bij kinderen en Vlaamse
// uitspraak is onzeker: we markeren enkel 'misschien anders gelezen', nooit fout.
import { editDistance } from '../spelling/spelling';

export const words = (s: string) => s.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}\s'-]/gu, ' ').split(/\s+/).filter(Boolean);

/**
 * Vergelijkt de zin met wat de spraakherkenning hoorde. Woorden die niet (of
 * duidelijk anders) gehoord werden, komen in `maybe`. Kleine verschillen
 * (1 letter bij langere woorden) tellen niet: dat is vaak de herkenning.
 */
export function compareReading(sentence: string, heard: string[]): { maybe: string[]; matched: number; total: number } {
  const target = words(sentence);
  const pool = heard.flatMap((h) => words(h));
  const maybe: string[] = [];
  let matched = 0;
  for (const t of target) {
    const ok = pool.some((p) => p === t || (t.length >= 5 && editDistance(p, t) <= 1));
    if (ok) matched++;
    else maybe.push(t);
  }
  return { maybe: [...new Set(maybe)], matched, total: target.length };
}

/** Ruwe verdeling in klankgroepen (lettergrepen) voor Nederlands. */
export function syllables(word: string): string[] {
  const w = word.toLowerCase();
  const V = /^(aai|ooi|oei|eeuw|ieuw|aa|ee|oo|uu|ie|oe|eu|ui|ei|ij|au|ou|a|e|i|o|u|y)/;
  const parts: { t: string; v: boolean }[] = [];
  let i = 0;
  while (i < w.length) {
    const m = w.slice(i).match(V);
    if (m) { parts.push({ t: m[0], v: true }); i += m[0].length; }
    else {
      const ch = w.slice(i, i + 2) === 'ch' ? 'ch' : w[i];
      parts.push({ t: ch, v: false }); i += ch.length;
    }
  }
  const out: string[] = [];
  let cur = '';
  let k = 0;
  while (k < parts.length) {
    cur += parts[k].t;
    if (!parts[k].v) { k++; continue; }
    let j = k + 1;
    const cons: string[] = [];
    while (j < parts.length && !parts[j].v) { cons.push(parts[j].t); j++; }
    if (j >= parts.length) { cur += cons.join(''); break; }
    const keep = cons.length <= 1 ? 0 : cons.length - 1 >= 1 ? Math.ceil(cons.length / 2) : 0;
    cur += cons.slice(0, keep).join('');
    out.push(cur);
    cur = cons.slice(keep).join('');
    k = j;
  }
  if (cur) out.push(cur);
  return out.filter(Boolean);
}

export const GENERIC_QUESTIONS = [
  'Over wie gaat de tekst?',
  'Waar speelt het verhaal zich af?',
  'Wat gebeurt er eerst? En daarna?',
  'Hoe eindigt de tekst?',
  'Welk woord vond je moeilijk?'
];
