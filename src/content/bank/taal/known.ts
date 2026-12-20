// Alle juist geschreven woorden uit de taaldatabanken (voor de spellingcontrole in de tests).
import { KLANK_WORDS } from './klanken';
import { DICTEE_WORDS, RHYME_WORDS } from './lezen';
import { VORM_WORDS } from './vormen';
import { COMPOUNDS } from './taalbeschouwing';

export const NL_KNOWN: string[] = [...KLANK_WORDS, ...VORM_WORDS, ...DICTEE_WORDS, ...RHYME_WORDS, ...COMPOUNDS.flatMap(([a, b]) => [a, b, a + b])];
