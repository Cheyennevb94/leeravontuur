// Oefenbank (3de leerjaar eerst): types.
//
// Een TOPIC is een onderwerp (bv. "deeltafels") met minstens 30 echt
// verschillende sjablonen (andere context of vorm, niet enkel andere getallen).
// Een SJABLOON maakt met een seed en een niveau (1-5) één vraag in het bestaande
// `Question`-formaat, zodat de LessonPlayer ze zonder aanpassing toont.
import type { ChoiceQuestion, ClockQuestion, Grade, InputQuestion, NumberLineQuestion, OrderQuestion, Question } from '../../domain/types';
import type { Rand } from '../../domain/rng';

export type BankSubject = 'rekenen' | 'nederlands' | 'wo' | 'frans';
export type Level = 1 | 2 | 3 | 4 | 5;
/** Schooljaarperiode: 1 = september–december, 2 = januari–maart, 3 = april–juni. */
export type SchoolPeriod = 1 | 2 | 3;

/**
 * Gegevens waarmee een test het antwoord ONAFHANKELIJK narekent.
 * - expr: rekenuitdrukking (+ - * / % ( ) en vergelijkingen == < >), de test heeft een eigen parser.
 * - fmt: hoe het antwoord uit de waarde volgt:
 *   'n'     → antwoord = waarde (+ eventueel ` ${unit}`)
 *   'euro'  → waarde in cent, antwoord "€ 3,50"
 *   'cmp'   → antwoord '<', '=' of '>' volgens het teken van de waarde
 *   'bool'  → antwoord 'Ja' (waarde 1) of 'Nee' (waarde 0)
 *   'klok'  → waarde = minuten na middernacht, antwoord in woorden ("kwart over drie")
 *   'digi'  → waarde = minuten na middernacht, antwoord "15:45"
 *   'clock' → klokvraag: uren/minuten van de vraag volgen uit de waarde
 *   'data'  → antwoord komt uit een nagekeken databank (zie `ref`)
 */
export interface Check {
  fmt: 'n' | 'euro' | 'cmp' | 'bool' | 'klok' | 'digi' | 'clock' | 'order' | 'expr' | 'rest' | 'maxopt' | 'minopt' | 'woord' | 'frac' | 'dag' | 'maand' | 'datum' | 'data';
  expr?: string;
  unit?: string;
  /** Bij 'data': id van het databankitem (voor de regeltests). */
  ref?: string;
}

type DraftOf<T> = Omit<T, 'id' | 'subject' | 'goal' | 'difficulty'>;
export type QuestionDraft =
  | DraftOf<ChoiceQuestion>
  | DraftOf<InputQuestion>
  | DraftOf<OrderQuestion>
  | DraftOf<ClockQuestion>
  | DraftOf<NumberLineQuestion>;

export interface Draft {
  q: QuestionDraft;
  check: Check;
}

export interface Template {
  /** Uniek binnen het topic, stabiel (zit in de itemsleutel). */
  id: string;
  minLevel?: Level;
  maxLevel?: Level;
  make: (r: Rand, level: Level) => Draft;
}

export interface Topic {
  id: string;
  subject: BankSubject;
  title: string;
  /** Leerdoel-id voor statistiek (bank-…). */
  goal: string;
  grades: [Grade, Grade];
  periods: [SchoolPeriod, SchoolPeriod];
  /** Korte uitleg vóór de les, in kindertaal. */
  intro: string;
  /** Wat elk niveau inhoudt (voor ouder/leerkracht). */
  levels: Record<Level, string>;
  /** Grootste getal dat in een antwoord mag voorkomen (bij rekenen). */
  maxNumber?: number;
  /** Strengere grens per niveau (bv. tot 1000 voor het 3de leerjaar op niveau 1-3). */
  maxNumberByLevel?: Partial<Record<Level, number>>;
  /** Nog na te kijken door een leerkracht (alle databankinhoud). */
  needsReview: boolean;
  templates: Template[];
}

export interface BankItem {
  /** Stabiele sleutel: zelfde oefening = zelfde sleutel (voor anti-herhaling). */
  key: string;
  topicId: string;
  templateId: string;
  level: Level;
  seed: number;
  subject: BankSubject;
  question: Question;
  check: Check;
}
