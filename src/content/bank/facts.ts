// Databanktopics met feiten (WO, Frans, woordenschat).
//
// Een thema heeft (met de hand nagekeken):
//   mc     meerkeuzevragen met één juist antwoord en afleiders die ZEKER fout zijn
//   pairs  koppels (begrip ↔ betekenis); afleiders zijn de andere koppels van hetzelfde thema
//   cats   groepen (bv. zoogdieren, vogels); een woord hoort in precies één groep van het thema
// Vormen: vraag, koppel, omgekeerd, klopt (koppel waar/niet waar), hoortbij, nietbij.
// Elke (vorm × thema) is een sjabloon. bank.test.ts controleert elk antwoord tegen
// deze databank (FACT_DB), los van de generator.
import { fixed, mc, pick, sample, shuffle, T, yesNo } from './util';
import type { Template } from './types';
import { nOpts, ref } from './taal/frame';

export interface MC { q: string; a: string; w: string[]; x?: string; visual?: string }
export interface Pair {
  a: string;
  b: string;
  e?: string;
  /** a is een meervoud (eieren, ribben): {zit}/{komt}/{is} in de zinnen worden zitten/komen/zijn. */
  pl?: boolean;
}
export interface Cat {
  name: string;
  items: string[];
  /** Naam van de groep in "Wat hoort er niet bij?" als `name` daar niet als groepsnaam leest. */
  label?: string;
}
export interface Theme {
  id: string;
  hint: string;
  mc?: MC[];
  pairs?: Pair[];
  /** Vraag bij een koppel: {a} wordt vervangen. */
  ask?: string;
  /** Omgekeerde vraag: {b} wordt vervangen. */
  rev?: string;
  /** Zin voor waar/niet waar: {a} en {b}. */
  say?: string;
  cats?: Cat[];
  /** Vraag bij een groep: {cat} wordt vervangen. */
  catAsk?: string;
}

/** Alle thema's per topic, voor de onafhankelijke controle in de test. */
export const FACT_DB: Record<string, Theme[]> = {};

const fill = (t: string, m: Record<string, string>) => t.replace(/\{(\w+)\}/g, (_x, k: string) => m[k]);
/** Werkwoorden die met {a} meebuigen (enkelvoud of meervoud). */
const verbs = (p: Pair) => (p.pl ? { zit: 'zitten', komt: 'komen', is: 'zijn' } : { zit: 'zit', komt: 'komt', is: 'is' });
const vars = (p: Pair, b = p.b): Record<string, string> => ({ ...verbs(p), a: p.a, b });
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export function factTemplates(topicId: string, themes: Theme[]): Template[] {
  FACT_DB[topicId] = themes;
  const out: Template[] = [];
  for (const th of themes) {
    const base = (explain: string) => ({ hint: th.hint, explain });
    if (th.mc?.length) {
      out.push(T(`vraag-${th.id}`, (r, L) => {
        const i = Math.floor(r() * th.mc!.length);
        const m = th.mc![i];
        return { q: mc(r, m.q, m.a, shuffle(r, m.w), { ...base(m.x ?? `Het juiste antwoord is: ${m.a}.`), ...(m.visual ? { visual: m.visual } : {}) }, Math.min(nOpts(L), m.w.length + 1)), check: ref(`mc:${topicId}:${th.id}:${i}`) };
      }));
    }
    if (th.pairs?.length) {
      const P = th.pairs;
      const others = (p: Pair, k: 'a' | 'b') => [...new Set(P.filter((o) => o.a !== p.a && o.b !== p.b).map((o) => o[k]))];
      out.push(T(`koppel-${th.id}`, (r, L) => {
        const p = pick(r, P);
        return { q: mc(r, fill(th.ask!, vars(p)), p.b, shuffle(r, others(p, 'b')), { ...base(cap(fill(th.say!, vars(p)))), ...(p.e ? { visual: p.e } : {}) }, nOpts(L)), check: ref(`pab:${topicId}:${th.id}:${p.a}`) };
      }));
      out.push(T(`omgekeerd-${th.id}`, (r, L) => {
        const p = pick(r, P);
        return { q: mc(r, fill(th.rev!, { b: p.b }), p.a, shuffle(r, others(p, 'a')), { ...base(cap(fill(th.say!, vars(p)))), ...(p.e ? { visual: p.e } : {}) }, nOpts(L)), check: ref(`pba:${topicId}:${th.id}:${p.b}`) };
      }));
      out.push(T(`klopt-${th.id}`, (r) => {
        const p = pick(r, P);
        const ok = r() < 0.5;
        const b = ok ? p.b : pick(r, others(p, 'b'));
        return { q: yesNo(`Klopt het? ${cap(fill(th.say!, vars(p, b)))}`, ok, base(cap(fill(th.say!, vars(p))))), check: ref(`pk:${topicId}:${th.id}:${p.a}|${b}`) };
      }));
    }
    if (th.cats && th.cats.length >= 2) {
      const C = th.cats;
      out.push(T(`hoortbij-${th.id}`, (r, L) => {
        const c = pick(r, C);
        const a = pick(r, c.items);
        const ds = shuffle(r, C.filter((o) => o !== c).flatMap((o) => o.items));
        return { q: mc(r, fill(th.catAsk!, { cat: c.name }), a, ds, base(`${a} hoort bij ${c.name}.`), nOpts(L)), check: ref(`cat:${topicId}:${th.id}:${c.name}`) };
      }));
      out.push(T(`nietbij-${th.id}`, (r, L) => {
        const c = pick(r, C);
        const n = Math.min(nOpts(L) - 1, c.items.length);
        const good = sample(r, c.items, Math.max(2, n));
        const bad = pick(r, C.filter((o) => o !== c).flatMap((o) => o.items));
        const opts = shuffle(r, [bad, ...good]);
        return { q: fixed(`Wat hoort er niet bij? De groep is: ${c.label ?? c.name}.  ${opts.join(' · ')}`, bad, opts, base(`${good.join(', ')}: ${c.label ?? c.name}. ${bad} hoort daar niet bij.`)), check: ref(`catniet:${topicId}:${th.id}:${c.name}`) };
      }));
    }
  }
  return out;
}
