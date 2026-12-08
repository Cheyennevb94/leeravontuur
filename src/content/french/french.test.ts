import { describe, expect, it } from 'vitest';
import { FRENCH_WORDS, THEME_LABEL, frenchNumber, frenchNumberFrance, withArticle } from './frenchData';
import { FRENCH_LEVELS, frenchGradeFor, frenchLesson, frenchLessons, themeCards, type FrenchGrade, type FrenchQuestion } from './french';

const GRADES: FrenchGrade[] = [3, 4, 5, 6];

function validate(q: FrenchQuestion): string[] {
  const errs: string[] = [];
  if (!q.prompt?.trim() || !q.hint?.trim() || !q.explain?.trim()) errs.push('mist prompt/hint/uitleg');
  if (!q.options.includes(q.answer)) errs.push('antwoord niet in opties');
  if (new Set(q.options.map((o) => o.toLowerCase())).size !== q.options.length) errs.push('dubbele opties');
  if (q.options.length < 2) errs.push('te weinig opties');
  if (q.kind === 'listen' && (!q.speak || q.speakLang !== 'fr-BE')) errs.push('luistervraag zonder Franse spreektekst');
  if (q.kind === 'listen' && q.prompt.includes(q.speak ?? '§')) errs.push('luistervraag verklapt het woord');
  if (q.subject !== 'frans') errs.push('verkeerd vak');
  return errs;
}

describe('Franse woordenlijst', () => {
  it('heeft alle thema’s, unieke ids en geen lege velden', () => {
    expect(new Set(FRENCH_WORDS.map((w) => w.id)).size).toBe(FRENCH_WORDS.length);
    for (const w of FRENCH_WORDS) {
      expect(w.fr.trim(), w.id).not.toBe('');
      expect(w.nl.trim(), w.id).not.toBe('');
    }
    for (const t of Object.keys(THEME_LABEL)) if (t !== 'getallen') expect(FRENCH_WORDS.filter((w) => w.theme === t).length, t).toBeGreaterThanOrEqual(7);
  });

  it('geen dubbele Franse woorden of vertalingen binnen een thema', () => {
    for (const t of Object.keys(THEME_LABEL)) {
      const ws = FRENCH_WORDS.filter((w) => w.theme === t);
      expect(new Set(ws.map((w) => withArticle(w).toLowerCase())).size, t).toBe(ws.length);
      expect(new Set(ws.map((w) => w.nl.toLowerCase())).size, t).toBe(ws.length);
    }
  });

  it('lidwoorden kloppen met de schrijfwijze', () => {
    for (const w of FRENCH_WORDS) {
      if (w.article === "l'") {
        expect(w.fr, w.id).toMatch(/^[aeiouhéèêâîôœ]/i);
        expect(w.gender, w.id).toBeDefined();
      }
      if (w.article === 'le' || w.article === 'la') expect(w.fr, w.id).not.toMatch(/^[aeiouéèêâîôœ]/i);
    }
    expect(withArticle({ fr: 'chat', article: 'le' })).toBe('le chat');
    expect(withArticle({ fr: 'école', article: "l'" })).toBe("l'école");
    expect(withArticle({ fr: 'lundi', article: null })).toBe('lundi');
  });

  it('dagen en maanden zijn volledig en in volgorde', () => {
    expect(FRENCH_WORDS.filter((w) => w.theme === 'dagen').map((w) => w.fr)).toEqual(['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']);
    expect(FRENCH_WORDS.filter((w) => w.theme === 'maanden').map((w) => w.fr)).toEqual(['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']);
  });
});

describe('Franse getallen', () => {
  it('kent de vaste vormen (Belgisch Frans)', () => {
    const known: Record<number, string> = {
      0: 'zéro', 1: 'un', 7: 'sept', 11: 'onze', 16: 'seize', 17: 'dix-sept', 19: 'dix-neuf', 20: 'vingt', 21: 'vingt et un', 22: 'vingt-deux',
      31: 'trente et un', 45: 'quarante-cinq', 59: 'cinquante-neuf', 61: 'soixante et un', 70: 'septante', 71: 'septante et un', 77: 'septante-sept',
      80: 'quatre-vingts', 81: 'quatre-vingt-un', 88: 'quatre-vingt-huit', 90: 'nonante', 91: 'nonante et un', 99: 'nonante-neuf', 100: 'cent'
    };
    for (const [n, s] of Object.entries(known)) expect(frenchNumber(Number(n)), n).toBe(s);
  });
  it('kent de vormen uit Frankrijk', () => {
    expect(frenchNumberFrance(70)).toBe('soixante-dix');
    expect(frenchNumberFrance(71)).toBe('soixante et onze');
    expect(frenchNumberFrance(72)).toBe('soixante-douze');
    expect(frenchNumberFrance(79)).toBe('soixante-dix-neuf');
    expect(frenchNumberFrance(90)).toBe('quatre-vingt-dix');
    expect(frenchNumberFrance(91)).toBe('quatre-vingt-onze');
    expect(frenchNumberFrance(80)).toBe('quatre-vingts');
    expect(frenchNumberFrance(45)).toBe('quarante-cinq');
  });
  it('elk getal 0..100 heeft een unieke naam', () => {
    const names = Array.from({ length: 101 }, (_, i) => frenchNumber(i));
    expect(new Set(names).size).toBe(101);
    expect(() => frenchNumber(101)).toThrow();
  });
});

describe.each(GRADES)('Franse lessen leerjaar %i', (g) => {
  const lessons = frenchLessons(g);
  const qs = lessons.flatMap((l) => l.questions);

  it('elke vraag is geldig', () => {
    const bad = qs.map((q) => ({ id: q.id, errs: validate(q) })).filter((x) => x.errs.length);
    expect(bad).toEqual([]);
  });

  it('unieke ids en deterministisch', () => {
    expect(new Set(lessons.map((l) => l.id)).size).toBe(lessons.length);
    expect(new Set(qs.map((q) => q.id)).size).toBe(qs.length);
    expect(frenchLesson(g, lessons[0].theme, 1)).toEqual(lessons[0]);
  });

  it('antwoorden kloppen met de woordenlijst of de getalnamen', () => {
    for (const q of qs) {
      if (q.goal === 'fr-getallen') {
        if (/^\d+$/.test(q.answer)) {
          const n = Number(q.answer);
          expect(n).toBeLessThanOrEqual(FRENCH_LEVELS[g].maxNumber);
          if (q.speak) expect(q.speak).toBe(frenchNumber(n));
          else expect(q.prompt, q.id).toContain(`"${frenchNumber(n)}"`);
        } else {
          const n = Number(/(\d+)/.exec(q.prompt)![1]);
          expect(q.answer, q.id).toBe(frenchNumber(n));
        }
        continue;
      }
      if (q.goal === 'fr-lidwoord') {
        const w = FRENCH_WORDS.find((x) => q.prompt.includes(`"${x.fr}" (${x.nl})`))!;
        expect(w, q.id).toBeDefined();
        expect(q.answer).toBe(w.article);
        continue;
      }
      // NL→FR of FR→NL: er bestaat een woord met precies dit paar.
      const pair = FRENCH_WORDS.some((w) => (q.answer === withArticle(w) && q.prompt.includes(`"${w.nl}"`)) || (q.answer === w.nl && (q.prompt.includes(`"${withArticle(w)}"`) || q.speak === withArticle(w))));
      expect(pair, `${q.id}: ${q.prompt} → ${q.answer}`).toBe(true);
    }
  });

  it('foute keuzes zijn nooit een juiste vertaling', () => {
    for (const q of qs) {
      if (q.goal === 'fr-getallen' || q.goal === 'fr-lidwoord') continue;
      for (const o of q.options) {
        if (o === q.answer) continue;
        const asked = q.speak ?? /"([^"]+)"/.exec(q.prompt)?.[1];
        const alsoRight = FRENCH_WORDS.some((w) => (withArticle(w) === asked && w.nl === o) || (w.nl === asked && withArticle(w) === o));
        expect(alsoRight, `${q.id}: ${o}`).toBe(false);
      }
    }
  });

  it('gebruikt enkel thema’s van het niveau en heeft genoeg oefening', () => {
    const themes = new Set(lessons.map((l) => l.theme));
    for (const t of themes) if (t !== 'mix') expect(FRENCH_LEVELS[g].themes).toContain(t);
    expect(qs.length).toBeGreaterThanOrEqual(48);
    for (const t of FRENCH_LEVELS[g].themes) expect(themeCards(g, t).length, t).toBeGreaterThan(0);
  });
});

describe('niveaus', () => {
  it('verplicht vanaf het 5de leerjaar, kennismaking ervoor', () => {
    expect(FRENCH_LEVELS[3].official).toBe(false);
    expect(FRENCH_LEVELS[4].official).toBe(false);
    expect(FRENCH_LEVELS[5].official).toBe(true);
    expect(FRENCH_LEVELS[6].official).toBe(true);
    expect(frenchGradeFor(2)).toBe(3);
    expect(frenchGradeFor(6)).toBe(6);
  });
});
