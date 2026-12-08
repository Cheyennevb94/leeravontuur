// Stemmen laden, herkennen en betrouwbaar voorlezen (fictieve nepstemmen).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { chunkForSpeech, dictationSpeech, dutchVoiceStatus, rateLabel, isDutchVoice, loadVoices, normLang, rankVoices, voiceGender } from './tts';

const V = (name: string, lang: string, local = true) => ({ name, lang, localService: local, voiceURI: name, default: false }) as SpeechSynthesisVoice;

describe('taalcodes gelijk maken', () => {
  it('nl_BE, NL-be, nld-BEL en nl worden allemaal herkend', () => {
    expect(normLang('nl_BE')).toBe('nl-be');
    expect(normLang('NL-be')).toBe('nl-be');
    expect(normLang('nld-BEL')).toBe('nl-be');
    expect(normLang('nl')).toBe('nl');
    expect(normLang('', 'Nederlands (België)')).toBe('nl-be');
    expect(isDutchVoice(V('Samsung', 'nl_BE'))).toBe(true);
    expect(isDutchVoice(V('Stem zonder taal', '', true))).toBe(false);
    expect(isDutchVoice(V('Dutch voice', ''))).toBe(true);
    expect(isDutchVoice(V('Google US English', 'en-US'))).toBe(false);
  });
});

describe('man of vrouw (eerlijk: onbekend als de naam het niet zegt)', () => {
  it('herkent bekende stemnamen en woorden in de naam', () => {
    expect(voiceGender(V('Microsoft Dena Online (Natural) - Dutch (Belgium)', 'nl-BE'))).toBe('vrouw');
    expect(voiceGender(V('Microsoft Arnaud Online (Natural) - Dutch (Belgium)', 'nl-BE'))).toBe('man');
    expect(voiceGender(V('Ellen (Enhanced)', 'nl-BE'))).toBe('vrouw');
    expect(voiceGender(V('Xander', 'nl-NL'))).toBe('man');
    expect(voiceGender(V('Microsoft Bart - Dutch (Belgium)', 'nl-BE'))).toBe('man');
    expect(voiceGender(V('Dutch Female', 'nl-NL'))).toBe('vrouw');
    expect(voiceGender(V('Dutch Male', 'nl-NL'))).toBe('man');
  });
  it('Android-codenamen en onbekende namen blijven onbekend', () => {
    expect(voiceGender(V('nl-be-x-bec-local', 'nl-BE'))).toBe('onbekend');
    expect(voiceGender(V('Google Nederlands', 'nl-NL', false))).toBe('onbekend');
    expect(voiceGender(V('Samsung nl_BE', 'nl_BE'))).toBe('onbekend');
  });
  it('rankVoices geeft het geslacht mee', () => {
    const r = rankVoices([V('Xander', 'nl-NL'), V('Ellen', 'nl-BE')]);
    expect(r.map((x) => [x.voice.name, x.gender])).toEqual([['Ellen', 'vrouw'], ['Xander', 'man']]);
  });
});

describe('één bron voor "is er een Nederlandse stem?"', () => {
  it('kopje en lijst zeggen altijd hetzelfde', () => {
    const voices = [V('nl-be-x-bec-local', 'nl_BE'), V('Google US English', 'en-US')];
    const s = dutchVoiceStatus(voices);
    expect(s.hasDutch).toBe(true);
    expect(s.current?.name).toBe('nl-be-x-bec-local');
    expect(s.ranked).toHaveLength(1);
    expect(s.hasFlemish).toBe(true);
    const none = dutchVoiceStatus([V('Google US English', 'en-US')]);
    expect(none.hasDutch).toBe(false);
    expect(none.current).toBeUndefined();
  });
  it('een bewaarde stem die niet meer bestaat geeft toch de beste stem (geen tegenstrijdigheid)', () => {
    const s = dutchVoiceStatus([V('Xander', 'nl-NL')], { voiceURI: 'weg', allowOnline: false });
    expect(s.current?.name).toBe('Xander');
  });
  it('telt mannen- en vrouwenstemmen', () => {
    const s = dutchVoiceStatus([V('Xander', 'nl-NL'), V('Ellen', 'nl-BE'), V('Claire', 'nl-NL'), V('nl-nl-x-abc', 'nl-NL')]);
    expect([s.women, s.men]).toEqual([2, 1]);
  });
});

describe('lange zinnen opknippen (Chrome stopt na ±15 s)', () => {
  it('korte zinnen blijven heel', () => {
    expect(chunkForSpeech('De kat slaapt.')).toEqual(['De kat slaapt.']);
  });
  it('lange zinnen worden geknipt na een komma, en niets gaat verloren', () => {
    const long = 'Op een zonnige ochtend wandelde de kleine vos door het grote bos, op zoek naar zijn vriend de egel, die al dagen niet meer gezien was, en hij riep heel luid zijn naam bij elke boom die hij tegenkwam onderweg.';
    const parts = chunkForSpeech(long, 80);
    expect(parts.length).toBeGreaterThan(1);
    for (const p of parts) expect(p.length).toBeLessThanOrEqual(80);
    expect(parts.join(' ')).toBe(long);
    expect(parts[0].endsWith(',')).toBe(true);
  });
  it('zonder komma: knippen tussen woorden', () => {
    const long = Array(40).fill('woord').join(' ');
    const parts = chunkForSpeech(long, 50);
    expect(parts.every((p) => p.length <= 50 && !p.startsWith(' '))).toBe(true);
    expect(parts.join(' ')).toBe(long);
  });
});

// Een nep-speechSynthesis die we zelf besturen.
function fakeSynth(voicesLater: SpeechSynthesisVoice[] = []) {
  const spoken: { text: string; u: { onend?: () => void; onerror?: (e: unknown) => void; voice?: SpeechSynthesisVoice } }[] = [];
  let voices: SpeechSynthesisVoice[] = [];
  const listeners = new Set<() => void>();
  const synth = {
    speaking: false,
    pending: false,
    paused: false,
    getVoices: () => voices,
    cancel: vi.fn(() => { synth.speaking = false; }),
    resume: vi.fn(),
    speak: (u: { text: string; onend?: () => void }) => { synth.speaking = true; spoken.push({ text: u.text, u }); },
    addEventListener: (_: string, cb: () => void) => listeners.add(cb),
    removeEventListener: (_: string, cb: () => void) => listeners.delete(cb),
    /** Laat de stemmen "laat" verschijnen, zonder of met signaal. */
    arrive(signal: boolean) { voices = voicesLater; if (signal) listeners.forEach((l) => l()); },
    finish() { synth.speaking = false; spoken.at(-1)?.u.onend?.(); }
  };
  class U { text: string; rate = 1; pitch = 1; volume = 1; lang = ''; voice?: SpeechSynthesisVoice; onend?: () => void; onerror?: (e: unknown) => void; constructor(t: string) { this.text = t; } }
  Object.assign(globalThis, { SpeechSynthesisUtterance: U });
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
  return { synth, spoken };
}

afterEach(() => { vi.useRealTimers(); });

describe('stemmen laden', () => {
  it('wacht op stemmen die later komen, ook als er nooit een "voiceschanged" komt (Android)', async () => {
    vi.useFakeTimers();
    const { synth } = fakeSynth([V('nl-be-x-bec-local', 'nl-BE')]);
    const p = loadVoices(4000);
    await vi.advanceTimersByTimeAsync(500);
    synth.arrive(false);
    await vi.advanceTimersByTimeAsync(300);
    expect((await p).map((v) => v.name)).toEqual(['nl-be-x-bec-local']);
  });
  it('geeft na de wachttijd een lege lijst als er echt geen stemmen zijn', async () => {
    vi.useFakeTimers();
    fakeSynth([]);
    const p = loadVoices(1000);
    await vi.advanceTimersByTimeAsync(1300);
    expect(await p).toEqual([]);
  });
});

describe('betrouwbaar voorlezen', () => {
  it('pauze en verder herbeginnen bij het huidige stuk; herhalen en stoppen werken', async () => {
    const { synth, spoken } = fakeSynth();
    const { speaker } = await import('./tts');
    speaker.speak('Eerste zin. Tweede zin. Derde zin.');
    expect(spoken.map((s) => s.text)).toEqual(['Eerste zin.']);
    synth.finish();
    expect(spoken.at(-1)!.text).toBe('Tweede zin.');
    speaker.pause();
    expect(speaker.snapshot().state).toBe('gepauzeerd');
    spoken.at(-1)!.u.onend?.(); // een late 'end' na cancel mag niets doen
    expect(spoken).toHaveLength(2);
    speaker.resume();
    expect(spoken.at(-1)!.text).toBe('Tweede zin.'); // opnieuw vanaf de huidige zin
    speaker.repeat();
    expect(spoken.at(-1)!.text).toBe('Tweede zin.');
    synth.finish();
    expect(spoken.at(-1)!.text).toBe('Derde zin.');
    speaker.stop();
    expect(speaker.snapshot().state).toBe('stil');
    speaker.repeat(true);
    expect(spoken.at(-1)!.text).toBe('Eerste zin.');
    speaker.stop();
  });
  it('waakhond: komt "end" niet, dan gaat het toch verder zodra de stem stil is', async () => {
    vi.useFakeTimers();
    const { synth, spoken } = fakeSynth();
    const { speaker } = await import('./tts');
    speaker.speak(['Een.', 'Twee.']);
    expect(spoken).toHaveLength(1);
    synth.speaking = false; // Chrome-fout: stil, maar geen 'end'
    await vi.advanceTimersByTimeAsync(2100);
    expect(spoken.map((s) => s.text)).toEqual(['Een.', 'Twee.']);
    speaker.stop();
  });
  it('een stem die faalt wordt één keer opnieuw geprobeerd met de standaardstem', async () => {
    const { spoken } = fakeSynth();
    const { speaker } = await import('./tts');
    speaker.speak(['Hallo.']);
    spoken[0].u.onerror?.({ error: 'voice-unavailable' });
    expect(spoken).toHaveLength(2);
    expect(spoken[1].u.voice).toBeUndefined();
    spoken[1].u.onerror?.({ error: 'synthesis-failed' });
    expect(speaker.snapshot().state).toBe('stil');
  });
  it('een eigen stop ("interrupted") is geen fout', async () => {
    const { spoken } = fakeSynth();
    const { speaker } = await import('./tts');
    speaker.speak(['Hallo.', 'Daar.']);
    spoken[0].u.onerror?.({ error: 'interrupted' });
    expect(spoken).toHaveLength(1);
    expect(speaker.snapshot().state).toBe('spreekt');
    speaker.stop();
  });
  it('lange tekst wordt in stukken voorgelezen', async () => {
    const { synth, spoken } = fakeSynth();
    const { speaker } = await import('./tts');
    const long = 'Dit is een heel lange zin, met veel woorden erin, zodat een computerstem in Chrome er misschien mee zou stoppen, en daarom knippen we hem netjes in kleinere stukjes, die elk kort genoeg zijn om voor te lezen.';
    speaker.speak(long);
    expect(speaker.snapshot().sentences.length).toBeGreaterThan(1);
    expect(speaker.snapshot().sentences.join(' ')).toBe(long);
    synth.finish();
    expect(spoken).toHaveLength(2);
    speaker.stop();
  });
});

describe('dictee: voorlezen met voorbeeldzin en instelbare snelheid', () => {
  const w = { text: 'boterham', sentence: 'Ik eet een boterham met kaas.' };
  it('woord – voorbeeldzin – woord, met een stilte ertussen', () => {
    expect(dictationSpeech(w, 'zinnen-met-woord', 0.85)).toEqual({ parts: ['boterham.', 'Ik eet een boterham met kaas.', 'boterham.'], rate: 0.85, gapMs: 800 });
    expect(dictationSpeech({ text: 'kaas' }, 'zinnen-met-woord', 0.85).parts).toEqual(['kaas.', 'kaas.']);
    expect(dictationSpeech(w, 'volledige-zinnen', 0.85).parts).toEqual(['Ik eet een boterham met kaas.']);
  });
  it('de schuifknop werkt over het hele bereik (ook sneller dan 0,8)', () => {
    expect(dictationSpeech(w, 'woorden', 1.1).rate).toBe(1.1);
    expect(dictationSpeech(w, 'woorden', 0.6).rate).toBe(0.6);
    expect(dictationSpeech(w, 'woorden', 3).rate).toBe(1.3);
    expect(dictationSpeech(w, 'woorden', Number.NaN).rate).toBe(0.85);
  });
  it('trager = 0,2 trager, nooit onder 0,5, met een langere stilte', () => {
    expect(dictationSpeech(w, 'woorden', 0.85, { slow: true })).toMatchObject({ rate: 0.65, gapMs: 1200 });
    expect(dictationSpeech(w, 'woorden', 0.55, { slow: true }).rate).toBe(0.5);
  });
  it('enkel het woord of enkel de voorbeeldzin herhalen', () => {
    expect(dictationSpeech(w, 'zinnen-met-woord', 0.85, { only: 'woord' }).parts).toEqual(['boterham.']);
    expect(dictationSpeech(w, 'woorden', 0.85, { only: 'zin' }).parts).toEqual(['Ik eet een boterham met kaas.']);
    expect(dictationSpeech({ text: 'kaas' }, 'woorden', 0.85, { only: 'zin' }).parts).toEqual(['kaas.', 'kaas.']);
  });
  it('snelheid in kindertaal', () => {
    expect([0.5, 0.8, 0.85, 1.0, 1.2].map(rateLabel)).toEqual(['heel traag', 'traag', 'gewoon', 'gewoon', 'snel']);
  });
});
