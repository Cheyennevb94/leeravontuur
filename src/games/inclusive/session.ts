// Sessielengte van de inclusieve spelletjes: korter als de ouder "kortere sessies" of
// "korte oefeningen" aanzette in Persoonlijke leerondersteuning. Nooit een klok.
import { INCLUSIVE_ROUNDS } from './data';

export const SHORT_ROUNDS = 4;

export function roundsToPlay(shorter?: boolean): number {
  return shorter ? SHORT_ROUNDS : INCLUSIVE_ROUNDS;
}

/** Hoort deze id bij een inclusief spel? (zonder de UI te laden) */
export const INCLUSIVE_GAME_IDS = ['klankentrein', 'lettergrepen', 'woordenbos', 'spellingkasteel', 'woordendetective', 'rekenblokjes', 'getallenjacht', 'maaltafels', 'woordgeheugen'] as const;
export const isInclusiveGame = (id: string) => (INCLUSIVE_GAME_IDS as readonly string[]).includes(id);
