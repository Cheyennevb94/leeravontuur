// Lees- en spellingatelier: types. Eigen types (los van ChildProfile).
import type { Grade } from '../domain/types';

export type ModuleId =
  | 'letters' | 'klanken' | 'hakken' | 'lettergrepen' | 'bouwen' | 'klinkers' | 'dubbel'
  | 'eiij' | 'auou' | 'euuioe' | 'bd' | 'regels' | 'moeilijk' | 'technisch' | 'begrijpend'
  | 'woordenschat' | 'herhaald' | 'dictee' | 'zinsbouw';

export type AtelierLevel = 1 | 2 | 3 | 4 | 5;
export const LEVELS: AtelierLevel[] = [1, 2, 3, 4, 5];

/** Hoe Lumi een opdracht anders kan uitleggen (na een tweede fout wisselt de methode). */
export type ExplainMethod = 'klanken' | 'lettergrepen' | 'beeld';

interface TaskBase {
  /** Uniek en stabiel: `<module>:<niveau>:<sleutel>`. */
  id: string;
  module: ModuleId;
  level: AtelierLevel;
  /** Korte opdracht ("Welke klank hoor je?"). */
  prompt: string;
  /** Wat de voorleesknop zegt (opdracht + woord). */
  speak: string;
  /** Het woord waar de opdracht over gaat (voor klanken/lettergrepen-uitleg). */
  focusWord?: string;
  /** Emoji als beeldsteun. */
  visual?: string;
  /** Tip die helpt zonder het antwoord te verklappen. */
  hint: string;
  /** Vriendelijke uitleg na het antwoord. */
  explain: string;
  /** Alle atelierinhoud: te controleren door een leerkracht of logopedist. */
  needsReview: true;
}

export type AtelierTask =
  | (TaskBase & { kind: 'choice'; options: string[]; answer: string; /** Woord met gat of een zin, groot getoond. */ display?: string; /** Spiegelletters: toon steunbeeld. */ mirrorHelp?: boolean; /** Leestekst boven de vraag (begrijpend lezen). */ passage?: { title: string; lines: string[] } })
  | (TaskBase & { kind: 'build'; /** Kaartjes in getoonde volgorde (kan één extra kaartje bevatten). */ tiles: string[]; answer: string[]; joiner: '' | ' ' | '-' })
  | (TaskBase & { kind: 'type'; answer: string; /** Zin met ___ op de plaats van het woord. */ sentence: string })
  | (TaskBase & { kind: 'read'; title: string; lines: string[]; rounds: 1 | 3 });

export interface ExplainCard {
  title: string;
  /** Eén of twee korte zinnen. */
  rule: string;
  /** Een voorbeeld, liefst met beeld. */
  example: string;
  visual: string;
}

export interface ModuleDef {
  id: ModuleId;
  title: string;
  emoji: string;
  /** Kort, voor de tegel. */
  blurb: string;
  /** Vanaf welk leerjaar de module zichtbaar is. */
  minGrade: Grade;
  /** Uitleg per niveau (index 0 = niveau 1). */
  cards: ExplainCard[];
  /** Niet-gescoorde module (lezen zonder goed/fout). */
  practiceOnly?: boolean;
}
