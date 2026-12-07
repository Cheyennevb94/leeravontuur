import { describe, expect, it } from 'vitest';
import { cleanTranscript } from './whisper';

describe('whisper-opkuis', () => {
  it('haalt ruislabels weg en laat gewone tekst staan', () => {
    expect(cleanTranscript(' [muziek] Hoeveel is acht plus vijf? ')).toBe('Hoeveel is acht plus vijf?');
    expect(cleanTranscript('Ondertiteling door de Amara.org gemeenschap')).toBe('');
    expect(cleanTranscript('(gelach)')).toBe('');
  });
});
