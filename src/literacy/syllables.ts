// Lettergrepen en klankgroepen voor het Nederlands (heuristiek, geen woordenboek).
// Regels (zoals op school): klankgroepen blijven samen (aa, ee, ie, oe, ui, ei, ij,
// eu, ou, au, oo, uu, ch, ng, nk, sch-begin). Tussen twee klankgroepen:
// - één medeklinker → gaat naar de volgende lettergreep (ma-ken, bo-ter);
// - twee of meer → de laatste gaat mee, behalve vaste beginclusters (str, spr, sch, bl, br, ...).
// Samenstellingen en leenwoorden kunnen afwijken: toon lettergrepen dus als hulp, nooit als
// beoordeling. Uitzonderingen kunnen in EXCEPTIONS.

const VOWEL_GROUPS = ['aai', 'ooi', 'oei', 'ieu', 'eeuw', 'ieuw', 'uw', 'aa', 'ee', 'ie', 'oe', 'oo', 'uu', 'ui', 'ei', 'ij', 'eu', 'ou', 'au', 'a', 'e', 'i', 'o', 'u', 'y', 'é', 'è', 'ë', 'ï', 'ö', 'ü'];
const CONS_GROUPS = ['sch', 'ch', 'ng', 'nk'];
// Medeklinkers die samen een lettergreep mogen beginnen.
const ONSETS = new Set(['bl', 'br', 'dr', 'dw', 'fl', 'fr', 'gl', 'gr', 'kl', 'kn', 'kr', 'kw', 'pl', 'pr', 'sl', 'sm', 'sn', 'sp', 'st', 'sw', 'tr', 'tw', 'vl', 'vr', 'wr', 'zw', 'schr', 'spr', 'str', 'sch', 'ch', 'spl', 'scr']);
const EXCEPTIONS: Record<string, string[]> = {
  appel: ['ap', 'pel'], olifant: ['o', 'li', 'fant'], school: ['school'], schooltas: ['school', 'tas'], boterham: ['bo', 'ter', 'ham'],
  juffrouw: ['juf', 'frouw'], ijsje: ['ijs', 'je'], meisje: ['meis', 'je'], huisje: ['huis', 'je'], fietsen: ['fiet', 'sen'], kerstboom: ['kerst', 'boom']
};

export type Unit = { text: string; kind: 'klinker' | 'medeklinker' | 'ander' };

/** Woord in klankgroepen: ['sch', 'oo', 'l']. */
export function soundGroups(word: string, splitNg = false): Unit[] {
  const w = word.toLowerCase();
  const out: Unit[] = [];
  let i = 0;
  while (i < w.length) {
    const ch = w[i];
    if (!/\p{L}/u.test(ch)) { out.push({ text: word.slice(i, i + 1), kind: 'ander' }); i++; continue; }
    const v = VOWEL_GROUPS.find((g) => w.startsWith(g, i));
    // "ie" in "-ië"/"ia" en "ee" aan einde blijven gewoon; "eeuw" als geheel.
    if (v) { out.push({ text: word.slice(i, i + v.length), kind: 'klinker' }); i += v.length; continue; }
    const c = CONS_GROUPS.find((g) => (!splitNg || (g !== 'ng' && g !== 'nk')) && w.startsWith(g, i));
    const len = c ? c.length : 1;
    out.push({ text: word.slice(i, i + len), kind: 'medeklinker' });
    i += len;
  }
  return out;
}

/** Lettergrepen van één woord: ['bo', 'ter', 'ham']. */
export function syllables(word: string): string[] {
  if (!word) return [];
  const ex = EXCEPTIONS[word.toLowerCase()];
  if (ex) return restoreCase(word, ex);
  // ng/nk tussen klinkers worden gesplitst: zin-gen, drin-ken.
  const units = soundGroups(word, true);
  if (units.some((u) => u.kind === 'ander')) return [word];
  const vowelIdx = units.map((u, i) => (u.kind === 'klinker' ? i : -1)).filter((i) => i >= 0);
  if (vowelIdx.length <= 1) return [word];
  const cuts: number[] = []; // index in units waar een nieuwe lettergreep begint
  for (let k = 0; k < vowelIdx.length - 1; k++) {
    const a = vowelIdx[k], b = vowelIdx[k + 1];
    const cons = units.slice(a + 1, b).map((u) => u.text.toLowerCase());
    if (cons.length === 0) { cuts.push(b); continue; } // twee klinkergroepen na elkaar: po-ë-zie
    if (cons.length === 1) { cuts.push(a + 1); continue; }
    // langste toegelaten begincluster achteraan
    let take = 1;
    for (let t = cons.length; t >= 2; t--) if (ONSETS.has(cons.slice(cons.length - t).join(''))) { take = t; break; }
    cuts.push(b - take);
  }
  const parts: string[] = [];
  let start = 0;
  for (const c of [...cuts, units.length]) { parts.push(units.slice(start, c).map((u) => u.text).join('')); start = c; }
  return parts.filter(Boolean);
}

function restoreCase(word: string, parts: string[]): string[] {
  let i = 0;
  return parts.map((p) => { const s = word.slice(i, i + p.length); i += p.length; return s; });
}

/** Zin in woorden met lettergrepen; leestekens blijven aan het woord. */
export function syllabifyText(text: string): { word: string; parts: string[] }[] {
  return text.split(/(\s+)/).filter((t) => t.length).map((tok) => {
    if (/^\s+$/.test(tok)) return { word: tok, parts: [tok] };
    const m = /^([^\p{L}]*)([\p{L}]+(?:-[\p{L}]+)*)([^\p{L}]*)$/u.exec(tok);
    if (!m) return { word: tok, parts: [tok] };
    const core = m[2].split('-').flatMap((p, i, arr) => { const s = syllables(p); if (i < arr.length - 1) s[s.length - 1] += '-'; return s; });
    if (m[1]) core[0] = m[1] + core[0];
    if (m[3]) core[core.length - 1] += m[3];
    return { word: tok, parts: core };
  });
}
