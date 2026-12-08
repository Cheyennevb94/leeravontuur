// Zachte, korte geluidjes voor de 3D-kaart, live gemaakt met WebAudio.
// Geen geluidsbestanden, niets van het net. Standaard staat geluid UIT;
// de AudioContext wordt pas gemaakt bij de eerste aanraking met geluid aan.

export type SfxName = 'tik' | 'stap' | 'aangekomen' | 'wereld' | 'schat' | 'dier' | 'pling' | 'woesj';

export interface Sfx {
  play(name: SfxName, voice?: { base: number; wave: OscillatorType }): void;
  dispose(): void;
}

const VOLUME = 0.07;

export function createSfx(): Sfx {
  let ctx: AudioContext | null = null;
  const get = () => {
    if (ctx) return ctx;
    const AC = (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext
      ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch { ctx = null; }
    return ctx;
  };

  const tone = (c: AudioContext, freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = VOLUME, glide?: number) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, start);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(vol, start + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g).connect(c.destination);
    o.start(start);
    o.stop(start + dur + 0.02);
  };

  const noise = (c: AudioContext, start: number, dur: number, from: number, to: number) => {
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    let seed = 7;
    for (let i = 0; i < len; i++) { seed = (seed * 16807) % 2147483647; d[i] = (seed / 2147483647) * 2 - 1; }
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 1.2;
    f.frequency.setValueAtTime(from, start);
    f.frequency.exponentialRampToValueAtTime(to, start + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(VOLUME * 0.8, start + dur * 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(f).connect(g).connect(c.destination);
    src.start(start);
  };

  return {
    play(name, voice = { base: 523.25, wave: 'sine' }) {
      const c = get();
      if (!c) return;
      if (c.state === 'suspended') void c.resume().catch(() => {});
      const t = c.currentTime + 0.01;
      const b = voice.base;
      switch (name) {
        case 'tik': tone(c, b * 1.5, t, 0.12, 'sine'); break;
        case 'stap': tone(c, b * 0.75, t, 0.06, 'triangle', VOLUME * 0.5); break;
        case 'aangekomen': tone(c, b, t, 0.16, voice.wave); tone(c, b * 1.5, t + 0.1, 0.22, voice.wave); break;
        case 'pling': tone(c, b * 2, t, 0.25, 'sine', VOLUME * 0.8); break;
        case 'wereld': noise(c, t, 0.45, 400, 2400); tone(c, b, t + 0.15, 0.3, 'sine', VOLUME * 0.6, b * 1.5); break;
        case 'woesj': noise(c, t, 0.35, 1800, 500); break;
        case 'dier': tone(c, b * 0.5, t, 0.18, voice.wave, VOLUME * 0.7, b * 0.8); tone(c, b * 0.8, t + 0.16, 0.16, voice.wave, VOLUME * 0.6, b * 0.6); break;
        case 'schat': [1, 1.25, 1.5, 2].forEach((m, i) => tone(c, b * m, t + i * 0.09, 0.28, 'triangle', VOLUME * 0.8)); break;
      }
    },
    dispose() {
      if (ctx) void ctx.close().catch(() => {});
      ctx = null;
    }
  };
}
