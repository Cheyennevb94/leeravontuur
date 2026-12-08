import { describe, expect, it } from 'vitest';
import { CHOICE_LABEL, SCHOOL_COURSES } from './courses';
import { ISLAM_WORDS, RELIGION_CARDS, touchesIslam } from './cards';
import { approvedCards, cardsForChild, quizItem, reviewDraft, reviewId, reviewState, reviewText } from './review';

const all = RELIGION_CARDS;

describe('levensbeschouwelijke vakken', () => {
  it('kent de zeven vakken met naam, omschrijving en officiële bron', () => {
    expect(SCHOOL_COURSES.map((c) => c.id).sort()).toEqual(['anglicaans', 'islam', 'israelitisch', 'katholiek', 'orthodox', 'protestants', 'zedenleer']);
    for (const c of SCHOOL_COURSES) {
      expect(c.name.trim().length, c.id).toBeGreaterThan(3);
      expect(c.description.trim().length, c.id).toBeGreaterThan(10);
      expect(c.sources.length, c.id).toBeGreaterThan(0);
      for (const s of c.sources) {
        expect(s.url, c.id).toMatch(/^https:\/\/(www\.)?vlaanderen\.be\//);
        expect(s.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    }
    expect(SCHOOL_COURSES.filter((c) => c.needsIslamToggle).map((c) => c.id)).toEqual(['islam']);
    expect(CHOICE_LABEL.vrijstelling).toBeTruthy();
  });
});

describe('kennis-kaartjes', () => {
  it('heeft unieke ids en geen lege velden', () => {
    expect(new Set(all.map((c) => c.id)).size).toBe(all.length);
    for (const c of all) {
      for (const v of [c.id, c.title, c.text, c.source, c.question.prompt, c.question.answer, c.question.hint, c.question.explain]) expect(v.trim(), c.id).not.toBe('');
      expect(c.worldviews.length, c.id).toBeGreaterThan(0);
    }
  });

  it('elk kaartje staat op needsReview en heeft een bron', () => {
    for (const c of all) {
      expect(c.needsReview, c.id).toBe(true);
      expect(c.source.length, c.id).toBeGreaterThan(10);
    }
  });

  it('antwoordopties bevatten het antwoord, zonder dubbels', () => {
    for (const c of all) {
      const q = c.question;
      expect(q.options, c.id).toContain(q.answer);
      expect(new Set(q.options.map((o) => o.toLowerCase())).size, c.id).toBe(q.options.length);
      expect(q.options.length, c.id).toBeGreaterThanOrEqual(2);
      expect(q.hint.toLowerCase(), c.id).not.toContain(q.answer.toLowerCase());
    }
  });

  it('elk vak heeft een startpakket en er is een gedeelde set', () => {
    for (const course of SCHOOL_COURSES) expect(all.filter((c) => c.courses.includes(course.id)).length, course.id).toBeGreaterThanOrEqual(3);
    expect(all.filter((c) => c.courses.length === 0 && c.worldviews.includes('algemeen')).length).toBeGreaterThanOrEqual(5);
  });

  it('bevat geen citaten of aanhalingen van heilige teksten', () => {
    for (const c of all) {
      const t = `${c.text} ${c.question.prompt} ${c.question.explain}`;
      expect(t, c.id).not.toMatch(/[“”«»]|vers \d|soera|psalm \d|hoofdstuk \d/i);
    }
  });

  it('islam-inhoud zit enkel in kaartjes die achter de ouderschakelaar staan', () => {
    for (const c of all) {
      const t = [c.title, c.text, c.question.prompt, ...c.question.options, c.question.hint, c.question.explain].join(' ');
      if (!touchesIslam(c)) expect(t, c.id).not.toMatch(ISLAM_WORDS);
    }
  });
});

describe('zichtbaarheid en controle', () => {
  it('toont het gekozen vak plus de gedeelde set; islam enkel met schakelaar', () => {
    const kath = cardsForChild({ course: 'katholiek', islamEnabled: false });
    expect(kath.some((c) => c.id === 'kath-paus')).toBe(true);
    expect(kath.some((c) => c.id === 'samen-delen')).toBe(true);
    expect(kath.some((c) => c.courses.includes('israelitisch'))).toBe(false);
    expect(cardsForChild({ course: 'islam', islamEnabled: false }).some(touchesIslam)).toBe(false);
    expect(cardsForChild({ course: 'islam', islamEnabled: true }).some((c) => c.id === 'isl-moskee')).toBe(true);
    const none = cardsForChild({ course: 'onbekend', islamEnabled: true });
    expect(none.every((c) => c.courses.length === 0)).toBe(true);
  });

  it('kinderen zien niets zonder goedkeuring, en een gewijzigd kaartje valt terug', () => {
    const c = all[0];
    expect(approvedCards(all, [])).toEqual([]);
    expect(approvedCards(all, [{ id: reviewId(c), text: reviewText(c), status: 'concept' }])).toEqual([]);
    expect(approvedCards(all, [{ id: reviewId(c), text: reviewText(c), status: 'goedgekeurd' }])).toEqual([c]);
    const changed = { ...c, text: c.text + ' Extra.' };
    expect(approvedCards([changed], [{ id: reviewId(c), text: reviewText(c), status: 'goedgekeurd' }])).toEqual([]);
    expect(reviewState(changed, { id: reviewId(c), text: reviewText(c), status: 'goedgekeurd' })).toBe('gewijzigd');
    expect(reviewState(c, undefined)).toBe('nieuw');
  });

  it('nakijk-concepten voldoen aan validateDraft-regels van contentRepo', () => {
    for (const c of all) {
      const d = reviewDraft(c);
      expect(d.id).toMatch(/^[a-z0-9-]+$/i);
      expect(d.title.trim()).not.toBe('');
      expect(d.source.trim().length).toBeGreaterThanOrEqual(3);
      expect(d.license.trim().length).toBeGreaterThanOrEqual(2);
      expect(d.text.length).toBeLessThan(20000);
    }
  });

  it('quizvragen zijn deterministisch en bevatten het antwoord', () => {
    for (const c of all) {
      const a = quizItem(c);
      expect(quizItem(c)).toEqual(a);
      expect(a.options).toContain(a.answer);
      expect([...a.options].sort()).toEqual([...c.question.options].sort());
    }
  });
});
