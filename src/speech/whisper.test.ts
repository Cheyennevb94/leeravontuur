import { describe, expect, it } from 'vitest';
import { cleanTranscript } from './whisper';

describe('whisper-opkuis', () => {
  it('haalt ruislabels weg en laat gewone tekst staan', () => {
    expect(cleanTranscript(' [muziek] Hoeveel is acht plus vijf? ')).toBe('Hoeveel is acht plus vijf?');
    expect(cleanTranscript('Ondertiteling door de Amara.org gemeenschap')).toBe('');
    expect(cleanTranscript('(gelach)')).toBe('');
  });
});

describe('Whisper crash-beveiliging', () => {
  it('zet Whisper uit en onthoudt een crash als de bezig-vlag bleef staan', async () => {
    const { checkWhisperCrash, whisperState, setWhisperEnabled } = await import('./whisper');
    setWhisperEnabled(true);
    localStorage.setItem('leeravontuur-whisper-bezig', '1');
    expect(checkWhisperCrash()).toBe(true);
    expect(whisperState()).toBe('crash');
    expect(localStorage.getItem('leeravontuur-whisper-bezig')).toBeNull();
    expect(checkWhisperCrash()).toBe(false);
  });
  it('kiest het kleine model op een zwakke tablet', async () => {
    const { modelFor } = await import('./whisper');
    expect(modelFor('zwak')).toBe('onnx-community/whisper-tiny');
    expect(modelFor('sterk')).toBe('onnx-community/whisper-base');
  });
});
