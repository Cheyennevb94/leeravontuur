import { describe, expect, it } from 'vitest';
import { exercisesFromAi } from './aiTasks';
import { cleanTasks } from '../../supabase/functions/_shared/coach-core';
import type { HwTask } from '../../supabase/functions/_shared/contract';

const T = (x: Partial<HwTask>): HwTask => ({ text: '', area: 'onbekend', topic: '', readable: true, explanation: '', hints: [], expression: '', answer: '', childAnswer: '', ...x });

describe('AI-opdrachten van een foto', () => {
  it('een som blijft wiskunde, ook als het model "nederlands" zegt', () => {
    const [e] = exercisesFromAi([T({ text: '7 x 6 =', area: 'nederlands', topic: 'woorden' })]);
    expect(e.area).toBe('rekenen');
    expect(e.kind).toBe('som');
  });
  it('antwoord van het model enkel bewaard als de app het narekent', () => {
    const [ok, wrong] = exercisesFromAi([T({ text: '7 x 6 =', area: 'rekenen', expression: '7 x 6', answer: '42' }), T({ text: '8 x 6 =', area: 'rekenen', expression: '8 x 6', answer: '46' })]);
    expect(ok.aiCheckedAnswer).toBe('42');
    expect(wrong.aiCheckedAnswer).toBeUndefined();
  });
  it('onbekend blijft onbekend; nooit standaard Nederlands', () => {
    const [e] = exercisesFromAi([T({ text: 'Kleur de tekening.', area: 'onbekend' as never })]);
    expect(e.area).toBe('onbekend');
  });
  it('server: onleesbaar = geen uitleg en geen antwoord; ongeldig vak = onbekend', () => {
    const c = cleanTasks([
      { text: '7 x [onleesbaar] =', area: 'rekenen', topic: 't', readable: true, explanation: 'x', hints: ['h'], expression: '7 x 6', answer: '42', childAnswer: '' },
      { text: 'Lees de tekst', area: 'chemie', topic: '', readable: true, explanation: 'Lees', hints: [], expression: '1+1', answer: '2', childAnswer: '' },
      'rommel'
    ]);
    expect(c).toHaveLength(2);
    expect(c[0]).toMatchObject({ readable: false, explanation: '', answer: '', expression: '' });
    expect(c[1].area).toBe('onbekend');
    expect(c[1].answer).toBe(''); // geen rekenvak → geen antwoord
  });
});

describe('AI-onderwerp en eigen controle (review 20/12)', () => {
  it('gecorrigeerd vak krijgt ook een eigen onderwerp', () => {
    const [e] = exercisesFromAi([T({ text: '7 x 8 =', area: 'nederlands', topic: 'woordsoorten' })]);
    expect(e.topic).toBe('tafels');
  });
  it('vraagstuk: antwoord van het model nooit als gecontroleerd', () => {
    const [e] = exercisesFromAi([T({ text: 'Jan heeft 12 knikkers en verliest er 3. Hoeveel heeft hij nog?', area: 'rekenen', expression: '12 + 3', answer: '15' })]);
    expect(e.aiCheckedAnswer).toBeUndefined();
  });
  it('server verbergt het antwoord in uitleg en tips', () => {
    const [c] = cleanTasks([{ text: 'Wie wint?', area: 'rekenen', topic: '', readable: true, explanation: 'Het is 42, want 6 x 7.', hints: ['Denk aan 42.'], expression: '6 x 7', answer: '42', childAnswer: '' }]);
    expect(c.explanation).not.toMatch(/42/);
    expect(c.hints[0]).not.toMatch(/42/);
  });
});
