// Leerkracht-controle voor de levensbeschouwelijke kaartjes, via src/db/contentRepo.ts.
//
// Werkwijze:
// 1. Elk kaartje in cards.ts is een concept (needsReview: true).
// 2. In het nakijkscherm (ReligionReview) bewaart een ouder of leerkracht het
//    kaartje met saveDraft() als ReviewedContent met id `lbv-<kaartje-id>`.
//    Het veld `text` bevat de volledige leesbare inhoud (reviewText).
// 3. Een bevoegde leerkracht keurt goed met setReviewStatus(..., 'goedgekeurd', naam).
// 4. Kinderen zien een kaartje enkel als approvedContent() een record bevat met
//    dat id EN met exact dezelfde reviewText. Verandert het kaartje in de code,
//    dan klopt de tekst niet meer en is het kaartje automatisch weer verborgen
//    tot iemand het opnieuw nakijkt (zelfde principe als "een wijziging zet de
//    status terug op concept").
import type { ReviewedContent } from '../../domain/types';
import { hashString, rng, shuffle } from '../../domain/rng';
import { RELIGION_CARDS, touchesIslam, type ReligionCard } from './cards';
import type { CourseChoice } from './courses';

export const REVIEW_PREFIX = 'lbv-';

/**
 * Inhoudstype in contentRepo. Zolang ReviewedContent['type'] nog geen
 * 'lbv-kaart' kent (integratie, zie RELIGIONS.md), wordt het hier zo getypeerd.
 */
export const LBV_CONTENT_TYPE = 'lbv-kaart' as const satisfies ReviewedContent['type'];

export const reviewId = (c: ReligionCard) => `${REVIEW_PREFIX}${c.id}`;

/** Volledige leesbare inhoud die de leerkracht nakijkt (en die moet blijven kloppen). */
export function reviewText(c: ReligionCard): string {
  const q = c.question;
  return [
    c.text,
    '',
    `Vraag: ${q.prompt}`,
    `Juist: ${q.answer}`,
    `Andere keuzes: ${q.options.filter((o) => o !== q.answer).join(' | ')}`,
    `Hint: ${q.hint}`,
    `Uitleg: ${q.explain}`
  ].join('\n');
}

export function reviewDraft(c: ReligionCard) {
  return {
    id: reviewId(c),
    type: LBV_CONTENT_TYPE,
    title: c.title,
    text: reviewText(c),
    source: c.source,
    license: 'Eigen concepttekst van Mijn Leeravontuur'
  };
}

export interface VisibilityOptions {
  course: CourseChoice | null | undefined;
  /** Ouderschakelaar voor islamitische inhoud (nu: child.arabicEnabled). */
  islamEnabled: boolean;
}

/** Kaartjes die bij het gekozen vak horen, plus de gedeelde set (nog zonder goedkeuringsfilter). */
export function cardsForChild(opts: VisibilityOptions, cards: readonly ReligionCard[] = RELIGION_CARDS): ReligionCard[] {
  return cards.filter((c) => {
    if (touchesIslam(c) && !opts.islamEnabled) return false;
    if (c.courses.length === 0) return true;
    return !!opts.course && c.courses.includes(opts.course as never);
  });
}

/** Enkel goedgekeurde kaartjes waarvan de inhoud sinds de goedkeuring niet veranderde. */
export function approvedCards(cards: readonly ReligionCard[], approved: readonly Pick<ReviewedContent, 'id' | 'text' | 'status'>[]): ReligionCard[] {
  const ok = new Map(approved.filter((a) => a.status === 'goedgekeurd' && a.id.startsWith(REVIEW_PREFIX)).map((a) => [a.id, a.text ?? '']));
  return cards.filter((c) => ok.get(reviewId(c)) === reviewText(c));
}

export type ReviewState = 'nieuw' | 'concept' | 'goedgekeurd' | 'afgekeurd' | 'gewijzigd';

/** Status van een kaartje voor het nakijkscherm. */
export function reviewState(c: ReligionCard, stored: Pick<ReviewedContent, 'id' | 'text' | 'status'> | undefined): ReviewState {
  if (!stored) return 'nieuw';
  if ((stored.text ?? '') !== reviewText(c)) return 'gewijzigd';
  return stored.status;
}

export interface QuizItem {
  id: string;
  cardId: string;
  prompt: string;
  answer: string;
  options: string[];
  hint: string;
  explain: string;
}

/** Deterministisch geschudde quizvraag bij een kaartje. */
export function quizItem(c: ReligionCard): QuizItem {
  const r = rng(hashString(c.id));
  const q = c.question;
  return { id: `${c.id}-q`, cardId: c.id, prompt: q.prompt, answer: q.answer, options: shuffle(r, q.options), hint: q.hint, explain: q.explain };
}
