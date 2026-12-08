// Integratietest met de echte contentRepo (fake-indexeddb): kaartjes worden pas
// zichtbaar na goedkeuring, en een afgekeurd kaartje blijft verborgen.
import { beforeEach, describe, expect, it } from 'vitest';
import { resetDBForTests } from '../../db/db';
import { approvedContent, saveDraft, setReviewStatus, validateDraft } from '../../db/contentRepo';
import { RELIGION_CARDS } from './cards';
import { approvedCards, cardsForChild, reviewDraft, reviewId } from './review';

beforeEach(resetDBForTests);

describe('nakijkstroom via contentRepo', () => {
  it('concept → onzichtbaar; goedgekeurd → zichtbaar; afgekeurd → onzichtbaar', async () => {
    const pool = cardsForChild({ course: 'zedenleer', islamEnabled: false });
    const [a, b] = pool;
    for (const c of RELIGION_CARDS) expect(validateDraft(reviewDraft(c)), c.id).toBeNull();
    await saveDraft(reviewDraft(a));
    await saveDraft(reviewDraft(b));
    expect(approvedCards(pool, await approvedContent())).toEqual([]);
    await setReviewStatus(reviewId(a), 'goedgekeurd', 'Juf Test');
    await setReviewStatus(reviewId(b), 'afgekeurd', 'Juf Test');
    expect(approvedCards(pool, await approvedContent()).map((c) => c.id)).toEqual([a.id]);
    // opnieuw bewaren (bv. na een inhoudswijziging) zet de status terug op concept
    await saveDraft(reviewDraft(a));
    expect(approvedCards(pool, await approvedContent())).toEqual([]);
  });
});
