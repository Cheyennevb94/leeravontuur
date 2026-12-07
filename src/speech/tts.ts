// Tekst-naar-spraak met de stem van het toestel (Web Speech API). Gratis en
// lokaal waar het toestel een lokale stem heeft (Samsung/Google TTS op Android).
// Ondersteunt pauzeren, hervatten, stoppen, herhalen en onderbreken.

export type SpeakState = 'stil' | 'spreekt' | 'gepauzeerd';
type Listener = (s: { state: SpeakState; sentence: number; sentences: string[] }) => void;

export function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?…])\s+(?=[A-ZÀ-Ý0-9"'“‘(؀-ۿ])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function pickVoice(lang: string, voices: SpeechSynthesisVoice[], preferredURI?: string): SpeechSynthesisVoice | undefined {
  if (preferredURI) {
    const v = voices.find((x) => x.voiceURI === preferredURI);
    if (v) return v;
  }
  const norm = (l: string) => l.replace('_', '-').toLowerCase();
  const exact = voices.filter((v) => norm(v.lang) === lang.toLowerCase());
  const same = voices.filter((v) => norm(v.lang).startsWith(lang.slice(0, 2).toLowerCase()));
  // Lokale stemmen eerst (werken offline en sturen geen tekst naar buiten).
  const byLocal = (a: SpeechSynthesisVoice, b: SpeechSynthesisVoice) => Number(b.localService) - Number(a.localService);
  return [...exact].sort(byLocal)[0] ?? [...same].sort(byLocal)[0];
}

export function availableVoices(langPrefix = 'nl'): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  return window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith(langPrefix));
}

class Speaker {
  private sentences: string[] = [];
  private index = 0;
  private state: SpeakState = 'stil';
  private listeners = new Set<Listener>();
  private opts = { lang: 'nl-BE', rate: 0.85, voiceURI: undefined as string | undefined };
  private token = 0;
  /** Instellingen voor alleen de huidige beurt (bv. trager dicteewoord); blijven niet hangen. */
  private once: { lang?: string; rate?: number; gapMs: number } = { gapMs: 0 };

  get supported() {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }
  configure(o: Partial<{ lang: string; rate: number; voiceURI: string }>) {
    this.opts = { ...this.opts, ...o };
  }
  subscribe(l: Listener) {
    this.listeners.add(l);
    l(this.snapshot());
    return () => void this.listeners.delete(l);
  }
  /** Wacht tot het voorlezen gedaan is (of meteen, als er niets voorgelezen wordt). */
  whenDone(): Promise<void> {
    return new Promise((res) => {
      let off = () => {};
      off = this.subscribe((s) => { if (s.state === 'stil') { queueMicrotask(() => off()); res(); } });
    });
  }
  snapshot() {
    return { state: this.state, sentence: this.index, sentences: this.sentences };
  }
  private emit() {
    for (const l of this.listeners) l(this.snapshot());
  }

  /** Begint opnieuw met deze tekst en onderbreekt wat er bezig was. */
  speak(text: string | string[], o: Partial<{ lang: string; rate: number; gapMs: number }> = {}): boolean {
    if (!this.supported) return false;
    this.stop();
    this.once = { lang: o.lang, rate: o.rate, gapMs: Math.max(0, Math.min(3000, o.gapMs ?? 0)) };
    this.sentences = Array.isArray(text) ? text : splitSentences(text);
    this.index = 0;
    this.playFrom(0);
    return true;
  }
  /** Spreekt één zin of woord, bv. een dicteewoord (ook bij gepauzeerde uitleg). */
  say(text: string, o: Partial<{ lang: string; rate: number; gapMs: number }> = {}) {
    return this.speak([text], o);
  }
  private playFrom(i: number) {
    const synth = window.speechSynthesis;
    const my = ++this.token;
    this.index = i;
    if (i >= this.sentences.length) {
      this.state = 'stil';
      this.emit();
      return;
    }
    const u = new SpeechSynthesisUtterance(this.sentences[i]);
    const lang = /[؀-ۿ]/.test(this.sentences[i]) ? 'ar' : this.once.lang ?? this.opts.lang;
    u.lang = lang === 'ar' ? 'ar-SA' : lang;
    u.rate = this.once.rate ?? this.opts.rate;
    const v = pickVoice(u.lang, synth.getVoices(), lang === 'ar' ? undefined : this.opts.voiceURI);
    if (v) u.voice = v;
    u.onend = () => {
      if (my !== this.token || this.state === 'gepauzeerd') return;
      const gap = this.once.gapMs;
      if (gap && i + 1 < this.sentences.length) setTimeout(() => { if (my === this.token && this.state === 'spreekt') this.playFrom(i + 1); }, gap);
      else this.playFrom(i + 1);
    };
    u.onerror = () => {
      if (my !== this.token) return;
      this.state = 'stil';
      this.emit();
    };
    this.state = 'spreekt';
    this.emit();
    synth.speak(u);
  }
  /** Pauzeert na de huidige zin (Android ondersteunt pause() niet betrouwbaar). */
  pause() {
    if (this.state !== 'spreekt') return;
    this.state = 'gepauzeerd';
    this.token++;
    window.speechSynthesis.cancel();
    this.emit();
  }
  resume() {
    if (this.state !== 'gepauzeerd') return;
    this.playFrom(this.index);
  }
  stop() {
    if (!this.supported) return;
    this.token++;
    window.speechSynthesis.cancel();
    this.state = 'stil';
    this.emit();
  }
  /** Herhaalt de huidige zin, of alles als alles al voorgelezen is. */
  repeat(all = false) {
    if (!this.sentences.length) return;
    const from = all || this.index >= this.sentences.length ? 0 : this.index;
    this.token++;
    window.speechSynthesis.cancel();
    this.playFrom(from);
  }
  goTo(i: number) {
    if (i < 0 || i >= this.sentences.length) return;
    this.token++;
    window.speechSynthesis.cancel();
    this.playFrom(i);
  }
}

export const speaker = new Speaker();
