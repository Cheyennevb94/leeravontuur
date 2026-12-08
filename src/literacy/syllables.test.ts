import { describe, expect, it } from 'vitest';
import { soundGroups, syllabifyText, syllables } from './syllables';

describe('lettergrepen', () => {
  it.each([
    ['maken', ['ma', 'ken']], ['boter', ['bo', 'ter']], ['bakker', ['bak', 'ker']], ['kinderen', ['kin', 'de', 'ren']],
    ['tafel', ['ta', 'fel']], ['school', ['school']], ['boterham', ['bo', 'ter', 'ham']], ['appel', ['ap', 'pel']],
    ['zingen', ['zin', 'gen']], ['drinken', ['drin', 'ken']], ['lachen', ['la', 'chen']], ['bloemen', ['bloe', 'men']], ['eekhoorn', ['eek', 'hoorn']],
    ['vogel', ['vo', 'gel']], ['winter', ['win', 'ter']], ['kat', ['kat']], ['Maandag', ['Maan', 'dag']], ['kastje', ['kast', 'je']],
    ['ijsje', ['ijs', 'je']], ['fietsen', ['fiet', 'sen']], ['sterren', ['ster', 'ren']], ['olifant', ['o', 'li', 'fant']]
  ])('%s', (w, exp) => expect(syllables(w)).toEqual(exp));
  it('klankgroepen', () => {
    expect(soundGroups('school').map((u) => u.text)).toEqual(['sch', 'oo', 'l']);
    expect(soundGroups('huis').map((u) => u.text)).toEqual(['h', 'ui', 's']);
    expect(soundGroups('reuzen').map((u) => u.text)).toEqual(['r', 'eu', 'z', 'e', 'n']);
  });
  it('zin met leestekens', () => {
    const r = syllabifyText('De bakker lacht.');
    expect(r.filter((x) => x.word.trim()).map((x) => x.parts.join('·'))).toEqual(['De', 'bak·ker', 'lacht.']);
    expect(syllabifyText('').length).toBe(0);
  });
});
