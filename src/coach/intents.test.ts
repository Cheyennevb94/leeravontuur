import { describe, expect, it } from 'vitest';
import { detectIntent } from './intents';

describe('gesproken vragen lokaal herkennen', () => {
  it.each([
    ['Ik ben moe', 'moe'], ['Kan je trager praten?', 'trager'], ['Kan je het nog eens uitleggen?', 'herhaal'],
    ['Kan je een voorbeeld geven?', 'voorbeeld'], ['Ik begrijp deze oefening niet.', 'snap-niet'], ['Kan je mij helpen?', 'snap-niet'],
    ['Is mijn antwoord juist?', 'is-juist'], ['Mag ik een tip?', 'tip'], ['Stop', 'stop'], ['Hoeveel is 8 plus 5?', null]
  ])('%s', (t, e) => expect(detectIntent(t)).toBe(e));
});
