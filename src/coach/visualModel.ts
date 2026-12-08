// Pure hulpfuncties voor de interactieve tekeningen van de coach (MAB,
// getallenlijn, groepjes, breuken). Los van React, zodat ze getest kunnen worden.
// Regel: een tekening verklapt nooit het antwoord van de stap. Het kind tikt,
// telt en springt zelf; de tekening toont enkel wat het kind deed.

/** Getal in honderdtallen (H), tientallen (T) en eenheden (E), zoals MAB-materiaal. */
export function mabParts(n: number): { h: number; t: number; e: number } {
  const x = Math.max(0, Math.floor(n));
  return { h: Math.floor(x / 100), t: Math.floor((x % 100) / 10), e: x % 10 };
}

/** Waarde van de stukken MAB die het kind aantikte. */
export const mabValue = (p: { h: number; t: number; e: number }) => p.h * 100 + p.t * 10 + p.e;

/** Tussenstappen op de getallenlijn: van `from`, telkens één sprong verder (of terug als to < from). */
export function jumpStops(from: number, to: number, jumps: number[]): number[] {
  const dir = to >= from ? 1 : -1;
  const out = [from];
  for (const j of jumps) out.push(out[out.length - 1] + dir * j);
  return out;
}

/**
 * Welke getallen staan er onder de getallenlijn na `shown` sprongen?
 * Het eindpunt (`to`) blijft altijd een "?": dat zoekt het kind zelf.
 */
export function numberLineLabels(from: number, to: number, jumps: number[], shown: number): number[] {
  const stops = jumpStops(from, to, jumps).slice(0, Math.min(jumps.length, Math.max(0, shown)) + 1);
  return [...new Set(stops)].filter((n) => n !== to);
}

/** Zet een element aan of uit in een verzameling (aantikken). */
export function toggle<T>(set: ReadonlySet<T>, item: T): Set<T> {
  const n = new Set(set);
  if (n.has(item)) n.delete(item);
  else n.add(item);
  return n;
}

/** Korte zin bij een breukstrook die het kind zelf kleurt. */
export function fractionCaption(colored: number, parts: number): string {
  if (colored === 0) return `${parts} gelijke stukken. Tik op een stuk om het te kleuren.`;
  if (parts === 2 && colored === 1) return 'Je kleurde 1 van de 2 stukken: de helft.';
  return `Je kleurde ${colored} van de ${parts} stukken.`;
}

/** Korte zin bij groepjes die het kind telt. Zegt nooit het totaal. */
export function groupsCaption(counted: number, groups: number, size: number): string {
  if (counted === 0) return `Tik op elk groepje van ${size} om het te tellen.`;
  if (counted < groups) return `${counted} van de ${groups} groepjes geteld.`;
  return `Alle ${groups} groepjes geteld. Hoeveel zijn het er samen?`;
}
