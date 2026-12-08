// Tekst-naar-spraak met de stem van het toestel (Web Speech API). Gratis en
// lokaal waar het toestel een lokale stem heeft (Samsung/Google TTS op Android).
// Ondersteunt pauzeren, hervatten, stoppen, herhalen en onderbreken.
// Nederlandse tekst wordt eerst genormaliseerd (3 × 4 → 3 maal 4, € 2,50 →
// 2 euro 50 …, zie normalize.ts). Arabische tekst nooit: die blijft zoals hij
// is, en de stem is nooit een Koranrecitatie.
import { normalizeForSpeech } from './normalize';

export type SpeakState = 'stil' | 'spreekt' | 'gepauzeerd';
type Listener = (s: { state: SpeakState; sentence: number; sentences: string[] }) => void;

export function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?…])\s+(?=[A-ZÀ-Ý0-9"'“‘(؀-ۿ])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

// ── Stemkeuze ────────────────────────────────────────────────────────────
// Rangschikking: (1) lokale stemmen eerst, tenzij de ouder online stemmen
// toestaat (een online stem stuurt de voorgelezen tekst naar Google/Microsoft/
// Apple); (2) nooit eSpeak/robotstemmen als er iets beters is; (3) nl-BE vóór
// nl-NL; (4) 'natural/neural/enhanced/premium/…' in de naam; (5) Google/
// Microsoft/Apple/Samsung; (6) de standaardstem van het toestel.

const ROBOT = /\b(espeak|e-speak|mbrola|festival|pico|flite|robot)\b/i;
const NATURAL = /(natural|neural|natuurlijk|enhanced|premium|verbeterd|verbeterde|wavenet|studio|journey|chirp|hd\b)/i;
const ONLINE_NAME = /\bonline\b/i;
const VENDOR = /(google|microsoft|apple|samsung|siri)/i;

export type VoiceQuality = 'natuurlijk' | 'goed' | 'robot';
export interface RankedVoice {
  voice: SpeechSynthesisVoice;
  /** Taal komt exact overeen met de gevraagde (bv. nl-BE). */
  exact: boolean;
  region: 'Vlaams' | 'Nederlands' | 'andere';
  quality: VoiceQuality;
  /** Stem werkt via internet: de tekst gaat naar de maker van de stem. */
  online: boolean;
}

const normLang = (l: string) => l.replace('_', '-').toLowerCase();

export function describeVoice(v: SpeechSynthesisVoice, lang = 'nl-BE'): RankedVoice {
  const l = normLang(v.lang);
  const robot = ROBOT.test(v.name) || ROBOT.test(v.voiceURI);
  return {
    voice: v,
    exact: l === lang.toLowerCase(),
    region: l === 'nl-be' ? 'Vlaams' : l.startsWith('nl') ? 'Nederlands' : 'andere',
    quality: robot ? 'robot' : NATURAL.test(v.name) || (ONLINE_NAME.test(v.name) && VENDOR.test(v.name)) ? 'natuurlijk' : 'goed',
    online: !v.localService
  };
}

function sortKey(r: RankedVoice, allowOnline: boolean): number[] {
  const name = r.voice.name;
  return [
    allowOnline ? 0 : Number(!r.online),
    Number(r.quality !== 'robot'),
    Number(r.exact),
    (NATURAL.test(name) ? 2 : 0) + (ONLINE_NAME.test(name) ? 1 : 0),
    Number(VENDOR.test(name)),
    Number(!r.online),
    Number(r.voice.default)
  ];
}

/** Alle stemmen voor deze taal (zelfde taalfamilie), de beste eerst. */
export function rankVoices(voices: SpeechSynthesisVoice[], lang = 'nl-BE', o: { allowOnline?: boolean } = {}): RankedVoice[] {
  const fam = lang.slice(0, 2).toLowerCase();
  const list = voices.filter((v) => normLang(v.lang).startsWith(fam)).map((v) => describeVoice(v, lang));
  const allow = !!o.allowOnline;
  return list.sort((a, b) => {
    const ka = sortKey(a, allow), kb = sortKey(b, allow);
    for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return kb[i] - ka[i];
    return a.voice.name.localeCompare(b.voice.name);
  });
}

/**
 * Kiest een stem. Een stem die de ouder zelf koos (voiceURI) gaat altijd voor,
 * maar enkel als ze bij de gevraagde taal past (nooit een Nederlandse stem voor
 * Arabisch of Frans).
 */
export function pickVoice(lang: string, voices: SpeechSynthesisVoice[], preferredURI?: string, allowOnline = false): SpeechSynthesisVoice | undefined {
  if (preferredURI) {
    const v = voices.find((x) => x.voiceURI === preferredURI);
    if (v && normLang(v.lang).startsWith(lang.slice(0, 2).toLowerCase())) return v;
  }
  return rankVoices(voices, lang, { allowOnline })[0]?.voice;
}

// ── Bewaarde voorkeuren (enkel op dit toestel) ──────────────────────────
export interface VoicePrefs {
  voiceURI?: string;
  /** 0,5 – 1,3; standaard 0,85 (iets trager voor kinderen). */
  rate: number;
  /** 0,5 – 1,5; standaard 1. */
  pitch: number;
  /** 0 – 1. */
  volume: number;
  /** Online stemmen automatisch mogen kiezen (tekst gaat dan naar de stemdienst). Standaard uit. */
  allowOnline: boolean;
}
export const DEFAULT_VOICE_PREFS: VoicePrefs = { rate: 0.85, pitch: 1, volume: 1, allowOnline: false };
const PREFS_KEY = 'leeravontuur-stem';
const clamp = (x: unknown, lo: number, hi: number, d: number) => {
  const n = Number(x);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d;
};

export function sanitizePrefs(raw: unknown): VoicePrefs {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    voiceURI: typeof r.voiceURI === 'string' && r.voiceURI.length < 300 ? r.voiceURI : undefined,
    rate: clamp(r.rate, 0.5, 1.3, DEFAULT_VOICE_PREFS.rate),
    pitch: clamp(r.pitch, 0.5, 1.5, DEFAULT_VOICE_PREFS.pitch),
    volume: clamp(r.volume, 0, 1, DEFAULT_VOICE_PREFS.volume),
    allowOnline: r.allowOnline === true
  };
}
export function loadVoicePrefs(): VoicePrefs {
  try {
    if (typeof localStorage === 'undefined') return { ...DEFAULT_VOICE_PREFS };
    const s = localStorage.getItem(PREFS_KEY);
    return s ? sanitizePrefs(JSON.parse(s)) : { ...DEFAULT_VOICE_PREFS };
  } catch {
    return { ...DEFAULT_VOICE_PREFS };
  }
}
function storeVoicePrefs(p: VoicePrefs) {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(PREFS_KEY, JSON.stringify(p));
  } catch { /* opslag vol of geblokkeerd: dan enkel voor deze sessie */ }
}

/** Tekst zoals de stem hem krijgt: Nederlands genormaliseerd, Arabisch en andere talen ongemoeid. */
export function spokenText(sentence: string, lang: string): string {
  return lang.toLowerCase().startsWith('nl') ? normalizeForSpeech(sentence) : sentence;
}

/** Roept cb op wanneer de lijst met stemmen (opnieuw) geladen is. Geeft een afmeldfunctie terug. */
export function onVoicesChanged(cb: () => void): () => void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return () => {};
  const synth = window.speechSynthesis;
  synth.addEventListener?.('voiceschanged', cb);
  return () => synth.removeEventListener?.('voiceschanged', cb);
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
  private opts: { lang: string } & VoicePrefs = { lang: 'nl-BE', ...loadVoicePrefs() };
  private token = 0;
  /** Instellingen voor alleen de huidige beurt (bv. trager dicteewoord); blijven niet hangen. */
  private once: { lang?: string; rate?: number; pitch?: number; voiceURI?: string; gapMs: number } = { gapMs: 0 };

  get supported() {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }
  /** Past instellingen aan voor deze sessie. Waarden die undefined zijn, veranderen niets. */
  configure(o: Partial<{ lang: string } & VoicePrefs>) {
    const clean = Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
    this.opts = { ...this.opts, ...clean };
  }
  /** Huidige stemvoorkeuren. */
  get prefs(): VoicePrefs {
    const { voiceURI, rate, pitch, volume, allowOnline } = this.opts;
    return { voiceURI, rate, pitch, volume, allowOnline };
  }
  /** Bewaart stemvoorkeuren op dit toestel (localStorage) en gebruikt ze meteen. */
  setPrefs(p: Partial<VoicePrefs>) {
    const next = sanitizePrefs({ ...this.prefs, ...p });
    if ('voiceURI' in p && p.voiceURI === undefined) next.voiceURI = undefined; // terug naar automatisch
    this.opts = { ...this.opts, ...next };
    storeVoicePrefs(next);
  }
  /** De stem die nu gebruikt zou worden voor Nederlands. */
  currentVoice(lang = this.opts.lang): SpeechSynthesisVoice | undefined {
    if (!this.supported) return undefined;
    return pickVoice(lang, window.speechSynthesis.getVoices(), this.opts.voiceURI, this.opts.allowOnline);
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
  speak(text: string | string[], o: Partial<{ lang: string; rate: number; pitch: number; voiceURI: string; gapMs: number }> = {}): boolean {
    if (!this.supported) return false;
    this.stop();
    this.once = { lang: o.lang, rate: o.rate, pitch: o.pitch, voiceURI: o.voiceURI, gapMs: Math.max(0, Math.min(3000, o.gapMs ?? 0)) };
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
    const lang = /[؀-ۿ]/.test(this.sentences[i]) ? 'ar' : this.once.lang ?? this.opts.lang;
    const u = new SpeechSynthesisUtterance(lang === 'ar' ? this.sentences[i] : spokenText(this.sentences[i], lang));
    u.lang = lang === 'ar' ? 'ar-SA' : lang;
    u.rate = this.once.rate ?? this.opts.rate;
    u.pitch = this.once.pitch ?? this.opts.pitch;
    u.volume = this.opts.volume;
    const v = pickVoice(u.lang, synth.getVoices(), lang === 'ar' ? undefined : this.once.voiceURI ?? this.opts.voiceURI, this.opts.allowOnline);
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
