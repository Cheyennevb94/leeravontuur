import { afterEach, describe, expect, it, vi } from 'vitest';
import { BOUNDARY_FALLBACK_MS, estimateWordTimings } from './tts';

describe('woordmarkering bij voorlezen', () => {
  afterEach(() => { vi.useRealTimers(); });

  it('schat per woord het moment, trager bij een lagere snelheid', () => {
    const t = estimateWordTimings('De kat slaapt.', 1);
    expect(t.map((w) => w.charIndex)).toEqual([0, 3, 7]);
    expect(t[0].atMs).toBe(0);
    expect(t[2].atMs).toBe(500); // 7 tekens / 14 per seconde
    expect(estimateWordTimings('De kat slaapt.', 0.5)[2].atMs).toBe(1000);
    expect(estimateWordTimings('', 1)).toEqual([]);
  });

  async function fakeSynth(emitBoundary: boolean) {
    const spoken: { text: string; rate: number; voice?: { voiceURI: string } }[] = [];
    class U {
      text: string; rate = 1; pitch = 1; volume = 1; lang = ''; voice?: { voiceURI: string };
      onend?: () => void; onerror?: () => void; onstart?: () => void; onboundary?: (e: { name: string; charIndex: number }) => void;
      constructor(t: string) { this.text = t; }
    }
    const voices = [
      { voiceURI: 'nl-be-lokaal', name: 'Vlaams', lang: 'nl-BE', localService: true, default: false },
      { voiceURI: 'nl-nl-lokaal', name: 'Nederlands', lang: 'nl-NL', localService: true, default: false }
    ];
    const synth = {
      getVoices: () => voices, cancel: () => {}, paused: false, speaking: true, pending: false,
      speak: (u: U) => {
        spoken.push({ text: u.text, rate: u.rate, voice: u.voice });
        setTimeout(() => u.onstart?.(), 10);
        if (emitBoundary) setTimeout(() => u.onboundary?.({ name: 'word', charIndex: 3 }), 100);
      }
    };
    Object.assign(globalThis, { SpeechSynthesisUtterance: U });
    Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
    const { speaker } = await import('./tts');
    return { speaker, spoken };
  }

  it('zonder boundary van de stem: geschatte markering per woord', async () => {
    vi.useFakeTimers();
    const { speaker } = await fakeSynth(false);
    const got: { charIndex: number; estimated?: boolean }[] = [];
    const off = speaker.onBoundary((b) => got.push(b));
    speaker.speak(['De kat slaapt.'], { rate: 1 });
    await vi.advanceTimersByTimeAsync(10 + BOUNDARY_FALLBACK_MS + 600);
    expect(got.map((b) => b.charIndex)).toEqual([0, 3, 7]);
    expect(got.every((b) => b.estimated)).toBe(true);
    speaker.stop();
    off();
  });

  it('met echte boundary-signalen: geen geschatte markering', async () => {
    vi.useFakeTimers();
    const { speaker } = await fakeSynth(true);
    const got: { charIndex: number; estimated?: boolean }[] = [];
    const off = speaker.onBoundary((b) => got.push(b));
    speaker.speak(['De kat slaapt.'], { rate: 1 });
    await vi.advanceTimersByTimeAsync(2000);
    expect(got).toEqual([{ sentence: 0, charIndex: 3, spoken: 'De kat slaapt.' }]);
    speaker.stop();
    off();
  });

  it('stem en snelheid van het kind gaan voor op het toestel, niet voor Arabisch', async () => {
    vi.useFakeTimers();
    const { speaker, spoken } = await fakeSynth(false);
    speaker.setChildVoice({ voiceURI: 'nl-nl-lokaal', rate: 0.6 });
    speaker.speak(['Hallo.']);
    expect(spoken.at(-1)).toMatchObject({ rate: 0.6, voice: { voiceURI: 'nl-nl-lokaal' } });
    speaker.speak(['مرحبا']);
    expect(spoken.at(-1)!.voice?.voiceURI).not.toBe('nl-nl-lokaal');
    speaker.setChildVoice(null);
    speaker.speak(['Hallo.']);
    expect(spoken.at(-1)!.voice?.voiceURI).toBe('nl-be-lokaal');
    speaker.stop();
  });
});
