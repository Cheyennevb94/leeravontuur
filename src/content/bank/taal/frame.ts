// Raamwerk voor databanktopics (Nederlands, WO, Frans).
//
// Een sjabloon = een VRAAGVORM × een GROEP (thema) uit de databank. Zo krijgt
// elk topic veel echt verschillende sjablonen (andere vorm én andere woorden),
// terwijl de inhoud zelf één keer, nagekeken, in een databank staat.
//
// Controle (Check) gebeurt met `ref`-regels die bank.test.ts ONAFHANKELIJK
// narekent, zonder de generator te gebruiken:
//   known          antwoord staat in de lijst van juist geschreven woorden, de afleiders niet
//   unknown        omgekeerd: het antwoord is het fout geschreven woord
//   fill:<pat>     patroon met _ : _ vervangen door het antwoord geeft een gekend woord, door een afleider niet
//   re:<regex>     het antwoord voldoet aan de regex, geen enkele afleider
//   cnt:<regex>    het antwoord = aantal woorden in de prent (gescheiden door ' · ') dat aan de regex voldoet
//   pair:<regex>   het antwoord ("x en y") voldoet helemaal, elke afleider heeft een woord dat niet voldoet
//   dim:<woord>    verkleinwoord volgens de regels (test heeft eigen regels)
//   dt:<woord>|<verlengd>   eindletter d/t volgt uit het verlengde woord
//   open:<klankgroep>       open of gesloten klankgroep
//   split:<woord>           klankgroepen met koppeltekens, samen het woord
//   zin            juiste zin (hoofdletter, leesteken); afleiders verschillen enkel in hoofdletters/leestekens
//   lit            begrijpend lezen: het antwoord staat in de tekst, de afleiders niet
//   db:<sleutel>   antwoord volgt uit een nagekeken databankitem (zie DB in de databanken)
import { mc, pick, T, type Rand } from '../util';
import type { Check, Draft, Level, Template } from '../types';

export interface Group<E> {
  id: string;
  items: readonly E[];
}

export interface Form<E> {
  id: string;
  make: (r: Rand, e: E, pool: readonly E[], L: Level) => Draft;
}

/** Hoe hoger het niveau, hoe meer (en moeilijkere) items uit de groep. Items staan van makkelijk naar moeilijk. */
export function levelPool<E>(items: readonly E[], L: Level): readonly E[] {
  const n = Math.max(Math.min(items.length, 6), Math.ceil((items.length * (L + 1)) / 6));
  return items.slice(0, n);
}

export function grid<E>(groups: readonly Group<E>[], forms: readonly Form<E>[]): Template[] {
  return groups.flatMap((g) =>
    forms.map((f) =>
      T(`${f.id}-${g.id}`, (r, L) => {
        const pool = levelPool(g.items, L);
        return f.make(r, pick(r, pool), pool, L);
      })
    )
  );
}

/** Aantal keuzes per niveau. */
export const nOpts = (L: Level) => (L <= 1 ? 2 : L <= 2 ? 3 : 4);

export const ref = (r: string): Check => ({ fmt: 'data', ref: r });

/** Meerkeuze met afleiders, aantal keuzes volgens niveau. */
export function choose(r: Rand, L: Level, prompt: string, answer: string, distractors: string[], x: { hint: string; explain: string; visual?: string; speak?: string }): Draft['q'] {
  return mc(r, prompt, answer, distractors, x, nOpts(L));
}

export const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
