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

/**
 * Knipt een (te) lange zin in stukken van hoogstens `max` tekens, bij voorkeur
 * na een komma, puntkomma of dubbelpunt, anders tussen twee woorden.
 * Waarom: Chrome stopt een lange uitspraak soms na ongeveer 15 seconden
 * zonder 'end'-signaal. Korte stukken vermijden dat, en pauzeren/hervatten
 * herbegint dan enkel een kort stukje.
 * De stukken samen (met een spatie) geven precies de oorspronkelijke zin.
 */
export function chunkForSpeech(sentence: string, max = 160): string[] {
  const s = sentence.replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s ? [s] : [];
  const out: string[] = [];
  let rest = s;
  while (rest.length > max) {
    const window = rest.slice(0, max + 1);
    let cut = -1;
    for (const re of [/[,;:](?= )/g, / (?=[-–—] )/g]) {
      let m: RegExpExecArray | null;
      while ((m = re.exec(window))) if (m.index >= max * 0.35) cut = m.index + 1;
      if (cut > 0) break;
    }
    if (cut < 0) cut = window.lastIndexOf(' ');
    if (cut <= 0) cut = max; // één heel lang woord: hard knippen
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) out.push(rest);
  return out;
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
/** Man of vrouw volgens de naam van de stem. 'onbekend' als de naam het niet zegt (we gokken niet). */
export type VoiceGender = 'vrouw' | 'man' | 'onbekend';
export interface RankedVoice {
  voice: SpeechSynthesisVoice;
  /** Taal komt exact overeen met de gevraagde (bv. nl-BE). */
  exact: boolean;
  region: 'Vlaams' | 'Nederlands' | 'andere';
  quality: VoiceQuality;
  /** Stem werkt via internet: de tekst gaat naar de maker van de stem. */
  online: boolean;
  gender: VoiceGender;
}

/**
 * Taalcode gelijk maken: kleine letters, '-' i.p.v. '_' en drieletterige codes
 * omzetten ('nl_BE', 'NL-be', 'nld-BEL' → 'nl-be'). Sommige Android-engines
 * melden een stem zonder taalcode maar met "Nederlands" of "Dutch" in de naam:
 * die tellen we ook als Nederlands.
 */
export function normLang(lang: string, name = ''): string {
  let l = (lang || '').trim().replace(/_/g, '-').toLowerCase();
  const [a = '', b = ''] = l.split('-');
  const THREE: Record<string, string> = { nld: 'nl', dut: 'nl', fra: 'fr', fre: 'fr', ara: 'ar', eng: 'en', deu: 'de', ger: 'de' };
  const REGION3: Record<string, string> = { bel: 'be', nld: 'nl', fra: 'fr', usa: 'us', gbr: 'gb', sau: 'sa' };
  l = (THREE[a] ?? a) + (b ? `-${REGION3[b] ?? b}` : '');
  if (!l) {
    if (/vlaams|belgi|belgium|flemish/i.test(name) && /nederlands|dutch|vlaams|flemish/i.test(name)) return 'nl-be';
    if (/nederlands|dutch/i.test(name)) return 'nl';
  }
  return l;
}

/** Is dit een Nederlandstalige stem (nl, nl-BE, nl-NL …)? Eén regel voor de hele app. */
export const isDutchVoice = (v: Pick<SpeechSynthesisVoice, 'lang' | 'name'>) => normLang(v.lang, v.name).split('-')[0] === 'nl';

// Gekende stemnamen (Microsoft Edge/Windows, Apple). Enkel namen die de maker
// zelf als man- of vrouwenstem vermeldt; Google- en Samsung-stemmen op Android
// hebben codenamen (bv. nl-be-x-bec-local) en blijven dus 'onbekend'. We gokken niet.
const FEMALE_NAMES = /\b(dena|fenna|colette|hanna|ellen|claire|charline|denise|eloise|hortense|julie|am[eé]lie|audrey|hoda|zariyah|laila)\b/i;
const MALE_NAMES = /\b(arnaud|bart|maarten|frank|xander|gerard|henri|paul|thomas|naayf|hamed|shakir|maged|tarik)\b/i;

export function voiceGender(v: Pick<SpeechSynthesisVoice, 'name' | 'voiceURI'>): VoiceGender {
  const s = `${v.name} ${v.voiceURI ?? ''}`;
  const female = /\b(female|vrouw|woman|vrouwenstem|femme|weiblich)\b/i.test(s);
  const male = /\b(male|man|mannenstem|homme|männlich)\b/i.test(s);
  if (female !== male) return female ? 'vrouw' : 'man';
  const f = FEMALE_NAMES.test(s), m = MALE_NAMES.test(s);
  if (f && !m) return 'vrouw';
  if (m && !f) return 'man';
  return 'onbekend';
}

export function describeVoice(v: SpeechSynthesisVoice, lang = 'nl-BE'): RankedVoice {
  const l = normLang(v.lang, v.name);
  const robot = ROBOT.test(v.name) || ROBOT.test(v.voiceURI);
  return {
    voice: v,
    exact: l === normLang(lang),
    region: l === 'nl-be' ? 'Vlaams' : l.startsWith('nl') ? 'Nederlands' : 'andere',
    quality: robot ? 'robot' : NATURAL.test(v.name) || (ONLINE_NAME.test(v.name) && VENDOR.test(v.name)) ? 'natuurlijk' : 'goed',
    online: !v.localService,
    gender: voiceGender(v)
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
  const fam = normLang(lang).split('-')[0];
  const list = voices.filter((v) => normLang(v.lang, v.name).split('-')[0] === fam).map((v) => describeVoice(v, lang));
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
    if (v && normLang(v.lang, v.name).split('-')[0] === normLang(lang).split('-')[0]) return v;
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
  const fam = normLang(langPrefix).split('-')[0];
  return window.speechSynthesis.getVoices().filter((v) => normLang(v.lang, v.name).split('-')[0] === fam);
}

/**
 * Wacht tot de browser zijn stemmen geladen heeft. Chrome (vooral op Android)
 * geeft de eerste keer een lege lijst en meldt 'voiceschanged' soms laat of
 * nooit; daarom luisteren we naar het signaal én kijken we zelf om de 250 ms.
 * Geeft de lijst terug zodra er stemmen zijn, of de (mogelijk lege) lijst na
 * `timeoutMs`.
 */
export function loadVoices(timeoutMs = 4000): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return Promise.resolve([]);
  const synth = window.speechSynthesis;
  const now = synth.getVoices();
  if (now.length) return Promise.resolve(now);
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      const v = synth.getVoices();
      if (!v.length && Date.now() - t0 < timeoutMs) return;
      done = true;
      clearInterval(poll);
      off();
      resolve(v);
    };
    const t0 = Date.now();
    const off = onVoicesChanged(finish);
    const poll = setInterval(finish, 250);
  });
}

/**
 * Eén samenvatting voor alle schermen (Stemstudio, Testcentrum …), uit één en
 * dezelfde lijst. Zo kan het ene scherm nooit "geen Nederlandse stem" melden
 * terwijl het andere er wel een toont.
 */
export function dutchVoiceStatus(voices: SpeechSynthesisVoice[], prefs: Pick<VoicePrefs, 'voiceURI' | 'allowOnline'> = { allowOnline: false }) {
  const ranked = rankVoices(voices, 'nl-BE', { allowOnline: prefs.allowOnline });
  const chosen = pickVoice('nl-BE', voices, prefs.voiceURI, prefs.allowOnline);
  return {
    ranked,
    /** De stem die de app nu echt gebruikt voor Nederlands. */
    current: chosen,
    hasDutch: ranked.length > 0,
    hasFlemish: ranked.some((r) => r.region === 'Vlaams'),
    hasLocal: ranked.some((r) => !r.online),
    women: ranked.filter((r) => r.gender === 'vrouw').length,
    men: ranked.filter((r) => r.gender === 'man').length
  };
}

/**
 * Geschatte woordgrenzen voor stemmen die geen 'boundary' melden (veel Android-
 * en sommige online stemmen). Ongeveer 14 tekens per seconde bij snelheid 1
 * (gewoon Nederlands spreektempo), trager bij een lagere snelheid.
 * Geeft per woord de tekenpositie en het moment (ms na de start) terug.
 */
export const CHARS_PER_SECOND = 14;
export function estimateWordTimings(text: string, rate = 1): { charIndex: number; atMs: number }[] {
  const out: { charIndex: number; atMs: number }[] = [];
  const cps = CHARS_PER_SECOND * Math.max(0.3, Math.min(2, rate || 1));
  const re = /\S+/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) out.push({ charIndex: m.index, atMs: Math.round((m.index / cps) * 1000) });
  return out;
}
/** Na zoveel ms zonder echte woordgrens schakelen we over op de geschatte markering. */
export const BOUNDARY_FALLBACK_MS = 400;

class Speaker {
  private sentences: string[] = [];
  private index = 0;
  private state: SpeakState = 'stil';
  private listeners = new Set<Listener>();
  private opts: { lang: string } & VoicePrefs = { lang: 'nl-BE', ...loadVoicePrefs() };
  private token = 0;
  /** Instellingen voor alleen de huidige beurt (bv. trager dicteewoord); blijven niet hangen. */
  private once: { lang?: string; rate?: number; pitch?: number; voiceURI?: string; gapMs: number } = { gapMs: 0 };
  /** Voorkeur van het actieve kind (leesinstellingen van de ouder); gaat vóór de toestelvoorkeur. */
  private child: { voiceURI?: string; rate?: number } | null = null;
  /** Stem en snelheid van het actieve kind (null = enkel de toestelvoorkeur). Enkel voor Nederlands. */
  setChildVoice(o: { voiceURI?: string; rate?: number } | null) {
    this.child = o && (o.voiceURI || o.rate) ? { voiceURI: o.voiceURI || undefined, rate: o.rate } : null;
  }
  get childVoice() { return this.child; }
  private fallbackTimers: ReturnType<typeof setTimeout>[] = [];
  private clearFallback() {
    for (const t of this.fallbackTimers) clearTimeout(t);
    this.fallbackTimers = [];
  }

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
  private boundaryListeners = new Set<(b: { sentence: number; charIndex: number; spoken: string; estimated?: boolean }) => void>();
  /** Woordgrenzen tijdens het voorlezen (niet elke stem meldt ze). `spoken` = de uitgesproken tekst van dat stuk. */
  onBoundary(l: (b: { sentence: number; charIndex: number; spoken: string; estimated?: boolean }) => void) {
    this.boundaryListeners.add(l);
    return () => void this.boundaryListeners.delete(l);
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
    // Lange zinnen in kortere stukken (Chrome stopt soms na ±15 s).
    this.sentences = (Array.isArray(text) ? text : splitSentences(text)).flatMap((s) => chunkForSpeech(s));
    this.index = 0;
    this.playFrom(0);
    return true;
  }
  /** Spreekt één zin of woord, bv. een dicteewoord (ook bij gepauzeerde uitleg). */
  say(text: string, o: Partial<{ lang: string; rate: number; gapMs: number }> = {}) {
    return this.speak([text], o);
  }
  /** Houdt de lopende uitspraak vast: anders ruimt Chrome ze soms op en komt 'end' nooit. */
  /** @internal */ current: SpeechSynthesisUtterance | null = null;
  private watchdog: ReturnType<typeof setInterval> | null = null;
  private clearWatchdog() {
    if (this.watchdog) clearInterval(this.watchdog);
    this.watchdog = null;
    this.clearFallback();
  }
  private playFrom(i: number, retry = false) {
    const synth = window.speechSynthesis;
    const my = ++this.token;
    this.clearWatchdog();
    this.index = i;
    if (i >= this.sentences.length) {
      this.current = null;
      this.state = 'stil';
      this.emit();
      return;
    }
    const lang = /[؀-ۿ]/.test(this.sentences[i]) ? 'ar' : this.once.lang ?? this.opts.lang;
    const text = lang === 'ar' ? this.sentences[i] : spokenText(this.sentences[i], lang);
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === 'ar' ? 'ar-SA' : lang;
    const nl = lang !== 'ar' && lang.toLowerCase().startsWith('nl');
    u.rate = this.once.rate ?? (nl ? this.child?.rate : undefined) ?? this.opts.rate;
    u.pitch = this.once.pitch ?? this.opts.pitch;
    u.volume = this.opts.volume;
    const v = retry ? undefined : pickVoice(u.lang, synth.getVoices(), lang === 'ar' ? undefined : this.once.voiceURI ?? (nl ? this.child?.voiceURI : undefined) ?? this.opts.voiceURI, this.opts.allowOnline);
    if (v) u.voice = v;
    let ended = false;
    const next = () => {
      if (ended || my !== this.token || this.state !== 'spreekt') return;
      ended = true;
      this.clearWatchdog();
      const gap = this.once.gapMs;
      if (gap && i + 1 < this.sentences.length) setTimeout(() => { if (my === this.token && this.state === 'spreekt') this.playFrom(i + 1); }, gap);
      else this.playFrom(i + 1);
    };
    u.onend = next;
    // Deel 4: woordmarkering bij voorlezen (enkel waar de stem 'boundary' meldt).
    let realBoundary = false;
    u.onboundary = (e: SpeechSynthesisEvent) => {
      if (my !== this.token || e.name === 'sentence') return;
      if (!realBoundary) { realBoundary = true; this.clearFallback(); }
      for (const b of this.boundaryListeners) b({ sentence: i, charIndex: e.charIndex, spoken: text });
    };
    // Geen 'boundary' van deze stem? Dan markeren we de woorden op een geschat tempo.
    const startFallback = () => {
      if (my !== this.token || lang === 'ar' || !this.boundaryListeners.size) return;
      this.clearFallback();
      this.fallbackTimers.push(setTimeout(() => {
        if (my !== this.token || realBoundary || ended) return;
        for (const w of estimateWordTimings(text, u.rate)) {
          this.fallbackTimers.push(setTimeout(() => {
            if (my !== this.token || realBoundary || ended || this.state !== 'spreekt') return;
            for (const b of this.boundaryListeners) b({ sentence: i, charIndex: w.charIndex, spoken: text, estimated: true });
          }, Math.max(0, w.atMs - BOUNDARY_FALLBACK_MS)));
        }
      }, BOUNDARY_FALLBACK_MS));
    };
    let hasStarted = false;
    u.onstart = () => { if (!hasStarted) { hasStarted = true; startFallback(); } };
    u.onerror = (e?: Event) => {
      if (my !== this.token || ended) return;
      const code = (e as SpeechSynthesisErrorEvent | undefined)?.error;
      // 'interrupted'/'canceled' komen van onze eigen stop of pauze.
      if (code === 'interrupted' || code === 'canceled') return;
      // Stem niet beschikbaar (bv. online stem zonder internet): één keer opnieuw met de standaardstem.
      if (!retry) { ended = true; this.playFrom(i, true); return; }
      ended = true;
      this.clearWatchdog();
      this.state = 'stil';
      this.emit();
    };
    this.current = u;
    this.state = 'spreekt';
    this.emit();
    // Chrome blijft soms in een 'gepauzeerde' toestand hangen; dan zwijgt speak().
    if (synth.paused) synth.resume?.();
    synth.speak(u);
    // Sommige engines melden 'start' nooit: dan begint de geschatte markering toch.
    this.fallbackTimers.push(setTimeout(() => { if (!hasStarted) { hasStarted = true; startFallback(); } }, 250));
    // Waakhond: komt 'end' niet (bekende fout in Chrome en sommige Android-
    // engines), dan gaan we zelf verder zodra de stem stil is, of na een ruime tijd.
    const started = Date.now();
    const maxMs = 8000 + (text.length * 150) / Math.max(0.5, u.rate);
    this.watchdog = setInterval(() => {
      if (my !== this.token || ended) { this.clearWatchdog(); return; }
      const silent = typeof synth.speaking === 'boolean' && !synth.speaking && !synth.pending;
      if ((silent && Date.now() - started > 1500) || Date.now() - started > maxMs) next();
    }, 1000);
  }
  /**
   * Pauzeren = stoppen en onthouden waar we waren; 'Verder' begint opnieuw bij
   * het huidige (korte) stuk. Bewust niet speechSynthesis.pause(): dat werkt op
   * Android vaak niet, en in Chrome op een computer hangt het soms na ±15 s.
   */
  pause() {
    if (this.state !== 'spreekt') return;
    this.state = 'gepauzeerd';
    this.token++;
    this.clearWatchdog();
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
    this.clearWatchdog();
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

/**
 * Wat er bij een dicteewoord voorgelezen wordt, en hoe snel.
 * - `rate` volgt de schuifknop (0,5 – 1,3); "trager" gaat er 0,2 onder (min. 0,5).
 *   Vroeger werd alles boven 0,8 afgekapt, waardoor de schuifknop sneller niets deed.
 * - Met voorbeeldzin: woord – zin – woord, met een korte stilte ertussen.
 * - 'woord' of 'zin' leest enkel dat deel (knoppen "Enkel het woord", "Voorbeeldzin").
 */
export function dictationSpeech(
  w: { text: string; sentence?: string },
  mode: 'woorden' | 'zinnen-met-woord' | 'volledige-zinnen' | string,
  settingRate: number,
  o: { slow?: boolean; only?: 'woord' | 'zin' } = {}
): { parts: string[]; rate: number; gapMs: number } {
  const base = Math.max(0.5, Math.min(1.3, Number.isFinite(settingRate) ? settingRate : 0.85));
  const rate = o.slow ? Math.max(0.5, Math.round((base - 0.2) * 100) / 100) : base;
  const gapMs = o.slow ? 1200 : 800;
  const s = w.sentence?.trim();
  if (o.only === 'woord') return { parts: [`${w.text}.`], rate, gapMs };
  if (o.only === 'zin' && s) return { parts: [s], rate, gapMs };
  if (mode === 'volledige-zinnen' && s) return { parts: [s], rate, gapMs };
  if (mode === 'zinnen-met-woord' && s) return { parts: [`${w.text}.`, s, `${w.text}.`], rate, gapMs };
  return { parts: [`${w.text}.`, `${w.text}.`], rate, gapMs };
}

/** Kort woord bij de snelheid, voor kinderen. */
export const rateLabel = (r: number) => (r < 0.7 ? 'heel traag' : r < 0.85 ? 'traag' : r <= 1.05 ? 'gewoon' : 'snel');
