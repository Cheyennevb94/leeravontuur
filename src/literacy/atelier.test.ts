// Validatie van alle atelieropdrachten: elk niveau heeft genoeg opdrachten, elk
// antwoord is berekend of nagekeken, afleiders zijn uniek en anders dan het
// antwoord, en alles staat op needsReview.
import { describe, expect, it } from 'vitest';
import { LEVELS, type AtelierTask } from './types';
import { DT_FROM_GRADE, MODULES, MODULE_IDS, modulesForGrade } from './modules';
import { checkAnswer, explainCard, findGroup, gapSentence, normalizeTyped, OPEN_FIRST, taskById, tasksFor } from './tasks';
import { soundGroups, syllables } from './syllables';
import { TEXTS } from './texts';
import { AU_OU, B_D, DT_VERBS, EI_IJ, EU_UI_OE, HARD_WORDS, IG_LIJK, LONG_WORDS, OTHER_WORDS, SENTENCES, SHORT_WORDS, S_PLURAL_WORDS, SYLLABLE_WORDS, VOCAB } from './wordbank';
import type { Grade } from '../domain/types';

const GRADES: Grade[] = [1, 3, 4, 6];
const all = (grade: Grade) => MODULE_IDS.flatMap((m) => LEVELS.flatMap((l) => tasksFor(m, l, grade)));

describe('atelier: modules en niveaus', () => {
  it('19 modules met elk 5 uitlegkaartjes', () => {
    expect(MODULES).toHaveLength(19);
    for (const m of MODULES) {
      expect(m.cards, m.id).toHaveLength(5);
      for (const c of m.cards) for (const f of [c.title, c.rule, c.example, c.visual]) expect(f.trim().length, m.id).toBeGreaterThan(0);
    }
    expect(modulesForGrade(1).length).toBeGreaterThan(10);
  });

  it.each(GRADES)('leerjaar %i: elk niveau van elke module heeft minstens 3 opdrachten', (g) => {
    for (const m of MODULE_IDS) for (const l of LEVELS) expect(tasksFor(m, l, g).length, `${m} ${l}`).toBeGreaterThanOrEqual(m === 'herhaald' ? 2 : 3);
  });

  it.each(GRADES)('leerjaar %i: unieke ids en terug te vinden', (g) => {
    for (const m of MODULE_IDS) for (const l of LEVELS) {
      const ids = tasksFor(m, l, g).map((t) => t.id);
      expect(new Set(ids).size, `${m} ${l}`).toBe(ids.length);
      for (const id of ids) {
        expect(id.startsWith(`${m}:${l}:`)).toBe(true);
        expect(taskById(id, g)?.id).toBe(id);
      }
    }
  });

  it('deterministisch: dezelfde opdrachten bij elke oproep', () => {
    expect(JSON.stringify(all(3))).toBe(JSON.stringify(all(3)));
  });
});

describe('atelier: elke opdracht is geldig', () => {
  const tasks: AtelierTask[] = GRADES.flatMap(all);
  it('needsReview, opdracht, tip en uitleg', () => {
    for (const t of tasks) {
      expect(t.needsReview, t.id).toBe(true);
      for (const f of [t.prompt, t.speak, t.hint, t.explain]) expect(f.trim().length, t.id).toBeGreaterThan(0);
    }
  });

  it('meerkeuze: antwoord staat erbij, geen dubbels, minstens 2 keuzes', () => {
    for (const t of tasks) if (t.kind === 'choice') {
      expect(t.options, t.id).toContain(t.answer);
      expect(new Set(t.options).size, t.id).toBe(t.options.length);
      expect(t.options.length, t.id).toBeGreaterThanOrEqual(2);
      expect(checkAnswer(t, t.answer)).toBe(true);
      for (const o of t.options) if (o !== t.answer) expect(checkAnswer(t, o), `${t.id} ${o}`).toBe(false);
    }
  });

  it('kaartjes: het antwoord kan met de kaartjes gelegd worden en staat niet al klaar', () => {
    for (const t of tasks) if (t.kind === 'build') {
      const pool = [...t.tiles];
      for (const a of t.answer) { const i = pool.indexOf(a); expect(i, `${t.id} mist ${a}`).toBeGreaterThanOrEqual(0); pool.splice(i, 1); }
      expect(pool.length, t.id).toBeLessThanOrEqual(1);
      expect(t.tiles.slice(0, t.answer.length).join('|'), t.id).not.toBe(t.answer.join('|'));
      expect(checkAnswer(t, t.answer)).toBe(true);
      if (t.focusWord) expect(t.answer.join(''), t.id).toBe(t.focusWord);
    }
  });

  it('typen: zin met precies één gat en het woord zelf staat niet meer in de zin', () => {
    for (const t of tasks) if (t.kind === 'type') {
      expect(t.sentence.split('___').length - 1, t.id).toBe(1);
      expect(gapSentence(t.sentence, t.answer), t.id).toBe(t.sentence);
      expect(checkAnswer(t, ` ${t.answer.toUpperCase()} `), t.id).toBe(true);
    }
  });

  it('gat in een woord: het antwoord vult het gat precies', () => {
    for (const t of tasks) if (t.kind === 'choice' && t.display?.includes('_') && !t.display.includes('___') && t.focusWord) {
      expect(t.display.replace('_', t.answer).replace(/-/g, ''), t.id).toBe(t.focusWord);
    }
  });

  it('begrijpend lezen en plakken: geen prent die het antwoord verklapt', () => {
    for (const t of tasks) if (t.module === 'begrijpend' || (t.module === 'hakken' && t.kind === 'choice')) expect(t.visual, t.id).toBeUndefined();
  });

  it('hakken en bouwen: klanken komen uit de klankgroepen van het woord', () => {
    for (const t of tasks) if (t.kind === 'build' && (t.module === 'hakken') && t.focusWord) expect(t.answer).toEqual(soundGroups(t.focusWord).map((u) => u.text));
  });

  it('letters: de voorleestekst verklapt geen hoofdletter- of alfabetantwoord', () => {
    for (const t of tasks) if (t.kind === 'choice' && t.module === 'letters' && t.level >= 3) expect(t.speak.toLowerCase().split(/[^a-z]/)).not.toContain(t.answer);
  });

  it('woordbeeld (ei/ij, au/ou, eu/ui/oe): elk woord bevat precies één van de groepen', () => {
    const cases: [typeof EI_IJ, string[]][] = [[EI_IJ, ['ei', 'ij']], [AU_OU, ['au', 'ou']], [EU_UI_OE, ['eu', 'ui', 'oe']]];
    for (const [words, groups] of cases) for (const x of words) {
      const n = groups.reduce((s, g) => s + (x.w.split(g).length - 1), 0);
      expect(n, x.w).toBe(1);
      expect(findGroup(x.w, groups)).not.toBeNull();
    }
    for (const x of B_D) expect(/[bd]/.test(x.w), x.w).toBe(true);
  });
});

describe('atelier: nagekeken lijsten', () => {
  const banks = { SHORT_WORDS, LONG_WORDS, OTHER_WORDS, S_PLURAL_WORDS, EI_IJ, AU_OU, EU_UI_OE, B_D, IG_LIJK };
  it.each(Object.entries(banks))('%s: elke voorbeeldzin bevat het woord los', (_n, words) => {
    for (const x of words) expect(gapSentence(x.s, x.w), x.w).toContain('___');
    expect(new Set(words.map((x) => x.w)).size).toBe(words.length);
  });

  it('prenten zijn uniek binnen een lijst (voor "welk woord past bij de prent")', () => {
    for (const words of [SHORT_WORDS, LONG_WORDS, OTHER_WORDS, S_PLURAL_WORDS]) expect(new Set(words.map((x) => x.e)).size).toBe(words.length);
  });

  it('moeilijke woorden: de foute schrijfwijze verschilt en bevat de regel', () => {
    for (const h of HARD_WORDS) for (const x of h.words) {
      expect(x.w).toContain(h.from);
      expect(x.w.replace(h.from, h.to)).not.toBe(x.w);
    }
  });

  it('lettergrepen: nagekeken splitsing past bij het woord; de heuristiek is het grotendeels eens', () => {
    let same = 0;
    for (const x of SYLLABLE_WORDS) {
      expect(x.syl.join(''), x.w).toBe(x.w);
      if (syllables(x.w).join('-') === x.syl.join('-')) same++;
    }
    expect(same / SYLLABLE_WORDS.length).toBeGreaterThan(0.85);
    for (const w of OPEN_FIRST) expect(SYLLABLE_WORDS.find((x) => x.w === w), w).toBeDefined();
  });

  it('-ig/-lijk: elk woord eindigt op -ig of -lijk', () => {
    for (const x of IG_LIJK) expect(/(ig|lijk)$/.test(x.w), x.w).toBe(true);
  });

  it('woordenschat: antwoord en afleiders verschillen', () => {
    for (const v of VOCAB) expect(new Set([v.answer, ...v.wrong]).size, v.word).toBe(3);
  });

  it('zinsbouw: hoofdletter vooraan, leesteken achteraan, maar één kaartje met hoofdletter', () => {
    for (const { s } of SENTENCES) {
      const words = s.split(' ');
      expect(/^[A-Z]/.test(words[0]), s).toBe(true);
      expect(/[.?!]$/.test(words[words.length - 1]), s).toBe(true);
      expect(words.filter((w) => /^[A-Z]/.test(w)).length, s).toBe(1);
    }
  });

  it('teksten: letterlijke antwoorden staan in de tekst, afleiders niet', () => {
    for (const t of TEXTS) {
      const text = t.lines.join(' ').toLowerCase();
      for (const q of t.questions) {
        expect(new Set([q.answer, ...q.wrong]).size, q.q).toBe(3);
        if (q.kind === 'letterlijk') {
          expect(text, q.q).toContain(q.answer.toLowerCase());
          for (const w of q.wrong) expect(text, `${q.q}: ${w}`).not.toContain(w.toLowerCase());
        }
      }
    }
    for (const l of LEVELS) expect(TEXTS.filter((t) => t.level === l).length).toBeGreaterThanOrEqual(2);
  });
});

describe('atelier: d/t pas vanaf het juiste leerjaar', () => {
  it('geen d/t-werkwoorden vóór het 4de leerjaar', () => {
    for (const g of [1, 2, 3] as Grade[]) {
      const ids = tasksFor('regels', 5, g).map((t) => t.id);
      expect(ids.some((id) => DT_VERBS.some((v) => id.includes(v.inf)))).toBe(false);
      expect(explainCard('regels', 5, g).title).not.toMatch(/d of t/);
    }
  });
  it('vanaf het 4de leerjaar: ik/jij/hij met berekende vorm', () => {
    const t = tasksFor('regels', 5, DT_FROM_GRADE);
    expect(t).toHaveLength(DT_VERBS.length * 3);
    const vindHij = t.find((x) => x.id === 'regels:5:vinden-hij');
    expect(vindHij && vindHij.kind === 'choice' && vindHij.answer).toBe('vindt');
    const vindIk = t.find((x) => x.id === 'regels:5:vinden-ik');
    expect(vindIk && vindIk.kind === 'choice' && vindIk.answer).toBe('vind');
  });
});

describe('getypt antwoord', () => {
  it('hoofdletters, spaties en een punt achteraan tellen niet; spelling wel', () => {
    expect(normalizeTyped('  Huis. ')).toBe('huis');
    expect(normalizeTyped('huiz')).not.toBe('huis');
  });
});
