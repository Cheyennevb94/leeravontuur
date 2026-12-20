import { describe, expect, it } from 'vitest';
import {
  EXPLAIN_ORDER, absorbLessonAttempts, emptyLearner, insertRetry, itemsForMinutes, levelFor, logSession, planSession, recordAnswer,
  sanitizeLearner, sessionAwards, sessionFinished, timeIsUp, topicOverview, type LearnerState, type TopicInfo
} from './learner';
import { programSource, parseTopic } from '../content/itemSource';
import { isCorrect } from '../content/helpers';

const T: TopicInfo = { id: 'g2-rek-tafels', subject: 'rekenen', label: 'Rekenen: tafels' };
const U: TopicInfo = { id: 'g2-ned-spelling', subject: 'nederlands', label: 'Nederlands: spelling' };
const day = '2026-12-20';
const ok = { correct: true, firstTry: true, helpUsed: false };
const wrong = { correct: false, firstTry: false, helpUsed: false };

function answer(s: LearnerState, r: typeof ok, seed = 1, topic = T, level = 2) {
  return recordAnswer(s, { topic, level, seed, ...r }, 4, day, `${day}T10:00:0${seed % 10}Z`);
}

describe('leermotor: aanpassen', () => {
  it('na 2 missers eenvoudiger, met telkens een andere uitleg, visuele hulp en meteen een nieuwe kans', () => {
    let s = emptyLearner();
    const a1 = answer(s, wrong, 1);
    s = a1.state;
    expect(a1.adapt).toMatchObject({ change: 'gelijk', explain: EXPLAIN_ORDER[0], visual: true, retry: true, level: 2 });
    const a2 = answer(s, wrong, 2);
    expect(a2.adapt).toMatchObject({ change: 'makkelijker', explain: EXPLAIN_ORDER[1], level: 1 });
    // Nooit onder niveau 1.
    let x = a2.state;
    for (let i = 0; i < 5; i++) x = answer(x, wrong, 10 + i).state;
    expect(x.topics[T.id].level).toBe(1);
    expect(x.topics[T.id].mastery).toBeLessThan(0.2);
  });

  it('wordt stapje voor stapje moeilijker na een reeks van 3 in één keer juist', () => {
    let s = emptyLearner();
    const changes: string[] = [];
    for (let i = 0; i < 9; i++) { const r = answer(s, ok, i); s = r.state; changes.push(r.adapt.change); }
    expect(changes).toEqual(['gelijk', 'gelijk', 'moeilijker', 'gelijk', 'gelijk', 'moeilijker', 'gelijk', 'gelijk', 'gelijk']);
    expect(s.topics[T.id].level).toBe(4); // maximum van de bron
  });

  it('juist met hulp of na nog eens proberen breekt de reeks, maar is geen misser', () => {
    let s = answer(emptyLearner(), ok, 1).state;
    s = answer(s, ok, 2).state;
    s = answer(s, { correct: true, firstTry: false, helpUsed: true }, 3).state;
    expect(s.topics[T.id]).toMatchObject({ streak: 0, misses: 0, level: 2 });
  });

  it('visuele hulp valt weg na 2 keer na elkaar juist', () => {
    let s = answer(emptyLearner(), wrong, 1).state;
    expect(s.topics[T.id].visual).toBe(true);
    s = answer(s, ok, 2).state;
    expect(s.topics[T.id].visual).toBe(true);
    s = answer(s, ok, 3).state;
    expect(s.topics[T.id].visual).toBe(false);
  });
});

describe('leermotor: herhaaldoos (Leitner)', () => {
  it('een fout komt in de doos en morgen terug; in één keer juist gaat hij een doos hoger', () => {
    let s = answer(emptyLearner(), wrong, 7).state;
    expect(s.cards).toHaveLength(1);
    expect(s.cards[0]).toMatchObject({ topicId: T.id, box: 0, due: '2026-12-21', seed: 7 });
    const plan = planSession(s, [T, U], 5, '2026-12-21', 1);
    const rev = plan.slots.filter((x) => x.kind === 'herhaling');
    expect(rev).toHaveLength(1);
    // Vandaag nog niet aan de beurt.
    expect(planSession(s, [T, U], 5, day, 1).slots.some((x) => x.kind === 'herhaling')).toBe(false);
    s = recordAnswer(s, { topic: T, level: 2, seed: 7, cardId: s.cards[0].id, ...ok }, 4, '2026-12-21').state;
    expect(s.cards[0]).toMatchObject({ box: 1, due: '2026-12-23' });
  });
  it('meteen juist komt niet in de doos', () => {
    expect(answer(emptyLearner(), ok).state.cards).toHaveLength(0);
  });
});

describe('leermotor: sessies', () => {
  it('5, 10, 15 en 20 minuten → 6, 12, 18, 24 oefeningen, met herhaling (hoogstens 1 op 3) en huidige leerstof', () => {
    expect([5, 10, 15, 20].map((m) => itemsForMinutes(m as 5))).toEqual([6, 12, 18, 24]);
    let s = emptyLearner();
    for (let i = 0; i < 12; i++) s = answer(s, wrong, 100 + i).state;
    const plan = planSession(s, [T, U], 10, '2026-12-30', 3);
    const rev = plan.slots.filter((x) => x.kind === 'herhaling').length;
    expect(rev).toBe(4);
    expect(plan.slots).toHaveLength(12);
    expect(plan.slots[0].kind).toBe('oefenen');
    expect(new Set(plan.slots.filter((x) => x.kind === 'oefenen').map((x) => x.topicId))).toEqual(new Set([T.id, U.id]));
  });
  it('onderwerp met lagere beheersing komt vaker aan bod, nooit drie keer na elkaar', () => {
    let s = emptyLearner();
    for (let i = 0; i < 4; i++) s = answer(s, ok, i, U).state;
    s = { ...s, cards: [] };
    s = answer(s, wrong, 50, T).state;
    s = { ...s, cards: [] };
    const plan = planSession(s, [U, T], 15, day, 9);
    const nT = plan.slots.filter((x) => x.topicId === T.id).length;
    expect(nT).toBeGreaterThan(plan.slots.length / 2);
    const three = { id: 'g2-wo-verkeer', subject: 'wo' as const, label: 'WO' };
    const p3 = planSession(s, [U, T, three], 20, day, 9);
    for (let i = 2; i < p3.slots.length; i++) expect(p3.slots[i].topicId === p3.slots[i - 1].topicId && p3.slots[i].topicId === p3.slots[i - 2].topicId).toBe(false);
  });
  it('zelfde seed → zelfde plan', () => {
    expect(planSession(emptyLearner(), [T, U], 5, day, 4)).toEqual(planSession(emptyLearner(), [T, U], 5, day, 4));
  });
  it('na een misser komt er meteen een gelijkaardige oefening bij (één keer)', () => {
    const slots = planSession(emptyLearner(), [T, U], 5, day, 1).slots;
    const i = slots.findIndex((x) => x.topicId === T.id);
    const more = insertRetry(slots, i, T.id, 1);
    expect(more).toHaveLength(slots.length + 1);
    expect(more[i + 1]).toMatchObject({ kind: 'oefenen', topicId: T.id });
    expect(insertRetry(more, i, T.id, 1)).toHaveLength(more.length);
  });
  it('geen aftelklok: na de tijd mag de huidige vraag af; met "geen tijdsgrens" stopt de tijd nooit', () => {
    expect(timeIsUp(0, 4 * 60_000, 5)).toBe(false);
    expect(timeIsUp(0, 5 * 60_000, 5)).toBe(true);
    expect(timeIsUp(0, 60 * 60_000, 5, true)).toBe(false);
    expect(sessionFinished({ index: 2, slots: 6, timeUp: false })).toBe(false);
    expect(sessionFinished({ index: 2, slots: 6, timeUp: true })).toBe(true);
    expect(sessionFinished({ index: 5, slots: 6, timeUp: false })).toBe(true);
  });
  it('beloningen hebben idempotente ids: XP per sessie, munten één keer per dag', () => {
    const a = sessionAwards('k1', 's1', day, 6, 'x');
    expect(a.map((e) => e.id)).toEqual(['sessie:k1:s1', `sessiecoins:k1:${day}`]);
    expect(a[0].amount).toBe(12);
    expect(sessionAwards('k1', 's2', day, 6, 'x')[1].id).toBe(a[1].id);
    expect(sessionAwards('k1', 's3', day, 0, 'x')).toEqual([]);
  });
  it('sessielog is idempotent', () => {
    const log = { id: 's1', day, minutes: 5 as const, items: 6, firstTry: 4, reviewed: 1 };
    const s = logSession(logSession(emptyLearner(), log), log);
    expect(s.sessions).toHaveLength(1);
  });
});

describe('leermotor: opslag en lessen', () => {
  it('sanitizeLearner herstelt rommel naar veilige waarden', () => {
    const s = sanitizeLearner({ topics: { [T.id]: { level: 99, mastery: 7, subject: 'hack', streak: -3 } }, cards: [{ topicId: T.id, box: 9, seed: 'x' }, { nope: 1 }], sessions: [{ minutes: 7 }] });
    expect(s.topics[T.id]).toMatchObject({ level: 20, mastery: 1, subject: 'rekenen', streak: 0 });
    expect(s.cards).toHaveLength(1);
    expect(s.cards[0].box).toBe(4);
    expect(s.sessions[0].minutes).toBe(5);
    expect(sanitizeLearner(null)).toEqual(emptyLearner());
    const real = answer(emptyLearner(), wrong).state;
    expect(sanitizeLearner(JSON.parse(JSON.stringify(real)))).toEqual(real);
  });
  it('resultaten van gewone lessen sturen de beheersing (niet het niveau)', () => {
    const s = absorbLessonAttempts(emptyLearner(), [
      { goal: T.id, correct: false, firstTry: false, hintsUsed: 0, at: '2026-12-01T10:00:00Z' },
      { goal: T.id, correct: false, firstTry: false, hintsUsed: 0, at: '2026-12-02T10:00:00Z' },
      { goal: 'onbekend', correct: true, firstTry: true, hintsUsed: 0, at: '2026-12-02T10:00:00Z' },
      { goal: T.id, correct: true, firstTry: true, hintsUsed: 0, at: '2026-11-01T10:00:00Z' }
    ], [T], '2026-11-15');
    expect(s.topics[T.id].mastery).toBeCloseTo(0.32, 2);
    expect(Object.keys(s.topics)).toEqual([T.id]);
    expect(levelFor(s, T.id, programSource, new Date('2026-12-20T10:00:00Z'))).toBe(2);
    expect(topicOverview(answer(emptyLearner(), wrong).state)[0]).toMatchObject({ id: T.id, attempts: 1, dueCards: 1 });
  });
});

describe('standaardbron (bestaande inhoud)', () => {
  it('onderwerpen van de huidige week eerst, enkel geldige leerdoelen', () => {
    const topics = programSource.topics(2, new Date('2026-12-15T10:00:00Z'));
    expect(topics.length).toBeGreaterThanOrEqual(3);
    for (const t of topics) expect(parseTopic(t.id)).not.toBeNull();
    expect(topics.every((t) => t.subject !== 'arabisch')).toBe(true);
  });
  it('vragen kloppen op elk niveau, zijn deterministisch, en niveau 1 heeft hoogstens 2 keuzes', () => {
    for (const g of [1, 2, 3, 4, 5, 6] as const) {
      for (const t of programSource.topics(g, new Date('2027-03-10T10:00:00Z'))) {
        for (let lv = 1; lv <= programSource.levels; lv++) {
          const q = programSource.item(t.id, lv, 42 + lv)!;
          expect(q, `${t.id} n${lv}`).toBeTruthy();
          expect(programSource.item(t.id, lv, 42 + lv)).toEqual(q);
          if (q.kind === 'choice' || q.kind === 'listen') {
            expect(isCorrect(q, q.answer)).toBe(true);
            expect(q.options).toContain(q.answer);
            if (lv === 1) expect(q.options.length).toBeLessThanOrEqual(2);
          }
          if (q.kind === 'input') expect(isCorrect(q, q.answer)).toBe(true);
        }
      }
    }
  });
  it('onbekend onderwerp → null', () => {
    expect(programSource.item('g2-rek-bestaatniet', 1, 1)).toBeNull();
    expect(programSource.item('ar-fatha', 1, 1)).toBeNull();
  });
});

import { sessionSource } from '../content/itemSource';
describe('sessiebron met oefenbank', () => {
  it('3de leerjaar: programma én oefenbank, elk onderwerp levert vragen op alle niveaus', () => {
    const topics = sessionSource.topics(3, new Date('2026-12-20T10:00:00Z'));
    expect(topics.some((t) => t.id.startsWith('g3-'))).toBe(true);
    expect(topics.some((t) => t.id === 'rek-tafels')).toBe(true);
    expect(topics.some((t) => t.id.startsWith('fr-'))).toBe(false);
    for (const t of topics) for (let lv = 1; lv <= 5; lv++) expect(sessionSource.item(t.id, lv, 7), `${t.id} ${lv}`).toBeTruthy();
  });
});
