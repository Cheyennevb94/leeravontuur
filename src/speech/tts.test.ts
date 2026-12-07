import { describe, expect, it } from 'vitest';
import { pickVoice, splitSentences } from './tts';

describe('voorlezen', () => {
  it('splitst in zinnen', () => {
    expect(splitSentences('De kat slaapt. Waar is de hond? Hij speelt! 23 + 4 = 27.')).toEqual(['De kat slaapt.', 'Waar is de hond?', 'Hij speelt!', '23 + 4 = 27.']);
  });
  it('kiest een Vlaamse lokale stem als die er is', () => {
    const v = (lang: string, local: boolean, uri: string) => ({ lang, localService: local, voiceURI: uri, name: uri, default: false }) as SpeechSynthesisVoice;
    const voices = [v('nl-NL', true, 'nl'), v('nl-BE', false, 'be-online'), v('nl-BE', true, 'be-lokaal'), v('en-US', true, 'en')];
    expect(pickVoice('nl-BE', voices)?.voiceURI).toBe('be-lokaal');
    expect(pickVoice('nl-BE', [voices[0], voices[3]])?.voiceURI).toBe('nl');
    expect(pickVoice('nl-BE', voices, 'nl')?.voiceURI).toBe('nl');
  });
});
