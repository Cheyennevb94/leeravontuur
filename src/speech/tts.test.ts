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

describe('dictee-uitspraak', () => {
  it('trager voor één beurt blijft niet hangen, en laat een stilte tussen woorden', async () => {
    const spoken: { text: string; rate: number; at: number }[] = [];
    let now = 0;
    class U { text: string; rate = 1; lang = ''; voice: unknown; onend?: () => void; onerror?: () => void; constructor(t: string) { this.text = t; } }
    const synth = {
      getVoices: () => [], cancel: () => {},
      speak: (u: U) => { spoken.push({ text: u.text, rate: u.rate, at: now }); setTimeout(() => { now += 100; u.onend?.(); }, 0); }
    };
    Object.assign(globalThis, { SpeechSynthesisUtterance: U });
    Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
    const { speaker } = await import('./tts');
    speaker.configure({ rate: 0.85 });
    const { vi } = await import('vitest');
    vi.useFakeTimers();
    speaker.speak(['boom.', 'boom.'], { rate: 0.6, gapMs: 800 });
    await vi.advanceTimersByTimeAsync(0);
    expect(spoken.length).toBe(1);
    await vi.advanceTimersByTimeAsync(700);
    expect(spoken.length).toBe(1); // nog stil
    await vi.advanceTimersByTimeAsync(200);
    expect(spoken.length).toBe(2);
    expect(spoken[1].rate).toBe(0.6);
    speaker.speak(['raam.']);
    await vi.advanceTimersByTimeAsync(0);
    expect(spoken[2].rate).toBe(0.85); // weer de gewone snelheid
    vi.useRealTimers();
  });
});
