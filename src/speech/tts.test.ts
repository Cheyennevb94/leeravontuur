import { describe, expect, it } from 'vitest';
import { pickVoice, rankVoices, sanitizePrefs, spokenText, splitSentences } from './tts';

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

const V = (name: string, lang: string, local: boolean, extra: Partial<SpeechSynthesisVoice> = {}) =>
  ({ name, lang, localService: local, voiceURI: name, default: false, ...extra }) as SpeechSynthesisVoice;

describe('stemkeuze (rangschikking)', () => {
  const voices = [
    V('eSpeak Dutch (Belgium)', 'nl-BE', true),
    V('Microsoft Arnaud Online (Natural) - Dutch (Netherlands)', 'nl-NL', false),
    V('Microsoft Dena Online (Natural) - Dutch (Belgium)', 'nl-BE', false),
    V('Google Nederlands', 'nl-NL', false),
    V('Ellen (Enhanced)', 'nl-BE', true),
    V('Xander', 'nl-NL', true),
    V('Samsung nl_BE', 'nl_BE', true),
    V('Google US English', 'en-US', false),
    V('Maged', 'ar-SA', true)
  ];
  const names = (o?: { allowOnline?: boolean }) => rankVoices(voices, 'nl-BE', o).map((r) => r.voice.name);

  it('zonder toestemming voor online stemmen: lokale stemmen eerst, nl-BE vóór nl-NL, eSpeak achteraan', () => {
    const n = names();
    expect(n[0]).toBe('Ellen (Enhanced)');
    expect(n.indexOf('Samsung nl_BE')).toBeLessThan(n.indexOf('Xander'));
    expect(n.indexOf('Xander')).toBeLessThan(n.indexOf('eSpeak Dutch (Belgium)'));
    expect(n.indexOf('eSpeak Dutch (Belgium)')).toBeLessThan(n.indexOf('Microsoft Dena Online (Natural) - Dutch (Belgium)'));
    expect(n).not.toContain('Google US English');
    expect(n).not.toContain('Maged');
  });
  it('met toestemming: natuurlijke Vlaamse netwerkstem wint, robotstem blijft laatst', () => {
    const n = names({ allowOnline: true });
    expect(n[0]).toBe('Microsoft Dena Online (Natural) - Dutch (Belgium)');
    expect(n[1]).toBe('Ellen (Enhanced)');
    expect(n.at(-1)).toBe('eSpeak Dutch (Belgium)');
    expect(n.indexOf('Microsoft Arnaud Online (Natural) - Dutch (Netherlands)')).toBeLessThan(n.indexOf('Google Nederlands'));
  });
  it('beschrijft kwaliteit, streek en online', () => {
    const r = rankVoices(voices, 'nl-BE', { allowOnline: true });
    const dena = r.find((x) => x.voice.name.startsWith('Microsoft Dena'))!;
    expect(dena).toMatchObject({ quality: 'natuurlijk', region: 'Vlaams', online: true, exact: true });
    expect(r.find((x) => x.voice.name.startsWith('eSpeak'))!.quality).toBe('robot');
    expect(r.find((x) => x.voice.name === 'Samsung nl_BE')!.region).toBe('Vlaams');
  });
  it('een gekozen stem gaat voor, maar nooit voor een andere taal', () => {
    expect(pickVoice('nl-BE', voices, 'Xander')?.name).toBe('Xander');
    expect(pickVoice('ar-SA', voices, 'Xander')?.name).toBe('Maged');
    expect(pickVoice('nl-BE', voices, 'bestaat-niet')?.name).toBe('Ellen (Enhanced)');
    expect(pickVoice('nl-BE', [V('eSpeak Dutch', 'nl', true)])?.name).toBe('eSpeak Dutch'); // beter dan niets
  });
  it('voorkeuren worden begrensd', () => {
    expect(sanitizePrefs({ rate: 9, pitch: -1, volume: 2, allowOnline: 'ja', voiceURI: 42 })).toEqual({ voiceURI: undefined, rate: 1.3, pitch: 0.5, volume: 1, allowOnline: false });
    expect(sanitizePrefs(null).rate).toBe(0.85);
  });
  it('Nederlandse tekst wordt genormaliseerd, Arabisch en Frans niet', () => {
    expect(spokenText('3 × 4 = ?', 'nl-BE')).toBe('3 keer 4 is hoeveel?');
    expect(spokenText('3 × 4', 'fr-BE')).toBe('3 × 4');
    expect(spokenText('بَاب 3 + 4', 'nl-BE')).toBe('بَاب 3 + 4');
  });
});

describe('voorlezen met normalisatie en bewaarde stem', () => {
  it('stuurt genormaliseerde tekst, onthoudt stem/tempo/toonhoogte en negeert undefined', async () => {
    const spoken: { text: string; rate: number; pitch: number; voice?: SpeechSynthesisVoice }[] = [];
    class U { text: string; rate = 1; pitch = 1; volume = 1; lang = ''; voice?: SpeechSynthesisVoice; onend?: () => void; onerror?: () => void; constructor(t: string) { this.text = t; } }
    const voices = [V('Ellen (Enhanced)', 'nl-BE', true), V('Xander', 'nl-NL', true)];
    const synth = { getVoices: () => voices, cancel: () => {}, speak: (u: U) => { spoken.push({ text: u.text, rate: u.rate, pitch: u.pitch, voice: u.voice }); } };
    Object.assign(globalThis, { SpeechSynthesisUtterance: U });
    Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
    const { speaker, loadVoicePrefs } = await import('./tts');
    speaker.setPrefs({ voiceURI: 'Xander', rate: 0.8, pitch: 1.1 });
    expect(loadVoicePrefs()).toMatchObject({ voiceURI: 'Xander', rate: 0.8, pitch: 1.1 });
    speaker.configure({ rate: 0.8, voiceURI: undefined }); // zoals useHwSettings zonder bewaarde stem
    speaker.speak('Hoeveel is € 2,50 + € 1,50?');
    expect(spoken.at(-1)).toMatchObject({ text: 'Hoeveel is 2 euro 50 plus 1 euro 50?', rate: 0.8, pitch: 1.1 });
    expect(spoken.at(-1)!.voice?.name).toBe('Xander');
    speaker.setPrefs({ voiceURI: undefined });
    speaker.speak('Klaar.');
    expect(spoken.at(-1)!.voice?.name).toBe('Ellen (Enhanced)');
    speaker.stop();
    localStorage.clear();
  });
});
