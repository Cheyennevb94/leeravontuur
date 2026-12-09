// Leesbare tekst met de leesondersteuning van het kind: lettergrepen,
// klankgroepen, aantikbare woorden (uitspraak + korte uitleg), voorlezen met
// zins- en woordmarkering, en focus op woord, zin of alinea.
// Zonder actieve hulp geeft dit precies de gewone tekst terug (zelfde DOM).
// Arabisch schrift wordt nooit bewerkt (geen lettergrepen, geen OpenDyslexic).
import { Fragment, useEffect, useMemo, useState, type CSSProperties, type ElementType } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, Repeat, Square, Volume2, X } from 'lucide-react';
import { chunkForSpeech, splitSentences, speaker, type SpeakState } from '../speech/tts';
import { soundGroups, syllables } from '../literacy/syllables';
import { readingVars, type ReadingSupport, type SupportSettings } from '../domain/support';
import { noteSupport, useSupport } from './store';
import { bareWord, wordInfo } from './wordInfo';

const ARABIC = /[؀-ۿ]/;

export interface TextModel {
  paragraphs: { sentences: { text: string; words: string[] }[] }[];
  /** Alle zinnen (stukken) na elkaar, zoals ze voorgelezen worden. */
  chunks: string[];
}

/** Tekst → alinea's → zinnen (voorleesstukken) → woorden en spaties. Puur, voor tests. */
export function textModel(text: string): TextModel {
  const paragraphs = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean).map((p) => ({
    sentences: splitSentences(p).flatMap((s) => chunkForSpeech(s)).map((s) => ({ text: s, words: s.split(/(\s+)/).filter((t) => t.length) }))
  }));
  return { paragraphs, chunks: paragraphs.flatMap((p) => p.sentences.map((s) => s.text)) };
}

/** Index van het woord (zonder spaties) waarin teken `charIndex` van de zin valt. */
export function wordAt(sentence: string, charIndex: number): number {
  let pos = 0, w = -1;
  for (const tok of sentence.split(/(\s+)/).filter((t) => t.length)) {
    if (!/^\s+$/.test(tok)) w++;
    if (charIndex < pos + tok.length) return Math.max(0, w);
    pos += tok.length;
  }
  return Math.max(0, w);
}

/** Leesondersteuning die een tekst echt verandert (anders: gewone tekst). */
export function needsMarkup(r: ReadingSupport, controls: boolean): boolean {
  return controls || r.readAloud || r.syllables || r.soundGroups || r.tapWords || r.focus === 'woord' || r.focus === 'zin' || r.focus === 'alinea';
}

function Klank({ text }: { text: string }) {
  return <>{soundGroups(text).map((u, k) => (u.kind === 'klinker' ? <span key={k} className="rt-klank">{u.text}</span> : <Fragment key={k}>{u.text}</Fragment>))}</>;
}

/** Eén woord met lettergrepen/klankgroepen volgens de instellingen van het kind (ook los te gebruiken). */
export function SupportWord({ tok }: { tok: string }) {
  const st = useSupport();
  return <WordInner tok={tok} r={st.settings.reading} />;
}

function WordInner({ tok, r }: { tok: string; r: ReadingSupport }) {
  const m = /^([^\p{L}]*)([\p{L}]+(?:[-'][\p{L}]+)*)([^\p{L}]*)$/u.exec(tok);
  if (!m || (!r.syllables && !r.soundGroups)) return <>{tok}</>;
  const parts = r.syllables ? m[2].split('-').flatMap((p, i, arr) => { const s = syllables(p); if (i < arr.length - 1) s[s.length - 1] += '-'; return s; }) : [m[2]];
  return (
    <>
      {m[1]}
      {parts.map((p, k) => (
        <Fragment key={k}>
          {k > 0 && <span className="rt-dot" aria-hidden>·</span>}
          {r.soundGroups ? <Klank text={p} /> : p}
        </Fragment>
      ))}
      {m[3]}
    </>
  );
}

function WordCard({ word, rate, onClose }: { word: string; rate: number; onClose: () => void }) {
  const bare = bareWord(word);
  const info = wordInfo(word);
  const parts = syllables(bare);
  return (
    <div className="rt-pop" role="dialog" aria-label={`Woord: ${bare}`} data-testid="woordkaart">
      <div className="flex items-center gap-3">
        {info && <span className="text-4xl" aria-hidden>{info.emoji}</span>}
        <p className="flex-1 text-2xl font-bold">{bare}{parts.length > 1 && <span className="ml-2 text-lg font-normal">({parts.join(' · ')})</span>}</p>
        <button type="button" className="btn btn-soft !min-h-11 !px-3" aria-label="Sluit" onClick={onClose}><X aria-hidden size={20} /></button>
      </div>
      <p>{info ? info.uitleg : 'Dit woord staat nog niet in mijn lijstje. Vraag gerust aan je juf, meester of ouder wat het betekent.'}</p>
      <button type="button" className="btn btn-soft justify-self-start" onClick={() => speaker.say(bare, { rate })}><Volume2 aria-hidden /> Zeg het woord</button>
    </div>
  );
}

export interface ReadableTextProps {
  text: string;
  as?: ElementType;
  className?: string;
  id?: string;
  /** Toon de voorleesknoppen, ook als "voorlezen met markering" uit staat. */
  controls?: boolean;
  /** Andere instellingen dan die van het kind (bv. het voorbeeld in de oudertab of de demo). */
  settings?: SupportSettings;
  /** Extra klassen voor het omhullende blok (enkel als er leeshulp actief is). */
  blockClassName?: string;
  /** Melding wanneer het kind de tekst laat voorlezen. */
  onReadAloud?: () => void;
}

export function ReadableText({ text, as: As = 'p', className = '', id, controls = false, settings, blockClassName = '', onReadAloud }: ReadableTextProps) {
  const st = useSupport();
  const s = settings ?? st.settings;
  const r = s.reading;
  const model = useMemo(() => textModel(text), [text]);
  const key = model.chunks.join('\u0001');
  const [speech, setSpeech] = useState<{ state: SpeakState; sentence: number; own: boolean }>({ state: 'stil', sentence: -1, own: false });
  const [spokenWord, setSpokenWord] = useState<{ s: number; w: number } | null>(null);
  const [focus, setFocus] = useState(0);
  const [card, setCard] = useState<string | null>(null);
  const plain = ARABIC.test(text) || !needsMarkup(r, controls);

  useEffect(() => {
    if (plain) return;
    const off1 = speaker.subscribe((snap) => {
      const own = snap.sentences.join('\u0001') === key;
      setSpeech({ state: snap.state, sentence: own ? snap.sentence : -1, own });
      if (!own || snap.state === 'stil') setSpokenWord(null);
    });
    const off2 = speaker.onBoundary((b) => {
      const snap = speaker.snapshot();
      if (snap.sentences.join('\u0001') !== key) return;
      // Enkel als de uitgesproken tekst gelijk is aan de getoonde (anders klopt de positie niet).
      if (b.spoken !== model.chunks[b.sentence]) { setSpokenWord(null); return; }
      setSpokenWord({ s: b.sentence, w: wordAt(b.spoken, b.charIndex) });
    });
    return () => { off1(); off2(); };
  }, [key, plain]); // eslint-disable-line react-hooks/exhaustive-deps

  // Nieuwe tekst: focus terug naar het begin, woordkaart dicht.
  useEffect(() => { setFocus(0); setCard(null); }, [key]);

  const scoped = settings ? { style: readingVars(r) as CSSProperties, 'data-read-font': r.font } : {};
  const scopeCls = settings ? ' rt-scope' : '';

  if (plain) {
    // Arabische stukjes krijgen lang="ar": zo krijgen ze nooit OpenDyslexic of extra letterafstand.
    const content = ARABIC.test(text)
      ? text.split(/([\u0600-\u06FF][\u0600-\u06FF\s]*[\u0600-\u06FF]|[\u0600-\u06FF])/).map((part, k) => (k % 2 ? <span key={k} lang="ar" dir="rtl">{part}</span> : part))
      : text;
    return <As id={id} className={`rt ${className}${scopeCls}`.trim()} {...scoped}>{content}</As>;
  }

  const speaking = speech.own && speech.state !== 'stil';
  const play = () => {
    noteSupport('voorgelezen');
    onReadAloud?.();
    speaker.speak(model.chunks, { rate: r.rate });
  };

  // Tellers voor focus: woordindex over de hele tekst, zinsindex, alineaindex.
  const totals = {
    woord: model.paragraphs.reduce((n, p) => n + p.sentences.reduce((m, x) => m + x.words.filter((w) => !/^\s+$/.test(w)).length, 0), 0),
    zin: model.chunks.length,
    alinea: model.paragraphs.length
  };
  const fMode = r.focus === 'woord' || r.focus === 'zin' || r.focus === 'alinea' ? r.focus : null;
  // Tijdens het voorlezen volgt de focus de voorgelezen zin.
  const focusSentence = speaking ? speech.sentence : fMode === 'zin' ? focus : -1;

  let sIdx = -1, wIdx = -1;
  const body = model.paragraphs.map((p, pi) => (
    <span key={pi} className={`block${fMode === 'alinea' && !speaking && pi !== focus ? ' rt-dim' : ''}`} data-alinea={pi}>
      {p.sentences.map((sen, si) => {
        sIdx++;
        const thisS = sIdx;
        let localW = -1;
        const now = speaking && speech.sentence === thisS;
        const dim = (fMode === 'zin' || speaking) && focusSentence >= 0 && thisS !== focusSentence && fMode !== 'alinea';
        return (
          <Fragment key={si}>
            {si > 0 && ' '}
            <span className={`rt-sent${now ? ' rt-now' : ''}${dim ? ' rt-dim' : ''}`} data-zin={thisS}>
              {sen.words.map((tok, ti) => {
                if (/^\s+$/.test(tok)) return <Fragment key={ti}>{tok}</Fragment>;
                wIdx++; localW++;
                const wordNow = spokenWord && spokenWord.s === thisS && spokenWord.w === localW;
                const wDim = fMode === 'woord' && !speaking && wIdx !== focus;
                const cls = `rt-word${wordNow || (fMode === 'woord' && !speaking && wIdx === focus) ? ' rt-word-now' : ''}${wDim ? ' rt-dim' : ''}`;
                const inner = <WordInner tok={tok} r={r} />;
                const bare = bareWord(tok);
                return r.tapWords && bare
                  ? <button key={ti} type="button" className={cls} aria-label={`${bare}: tik voor uitleg`} onClick={() => { noteSupport('woord-uitleg'); setCard(tok); }}>{inner}</button>
                  : <span key={ti} className={cls}>{inner}</span>;
              })}
            </span>
          </Fragment>
        );
      })}
    </span>
  ));

  const total = fMode ? totals[fMode] : 0;
  const showTools = r.readAloud || controls || (fMode && total > 1);
  return (
    <div className={`rt-block${scopeCls} ${blockClassName}`.trim()} {...scoped} data-testid="leestekst">
      {showTools && (
        <div className="rt-tools" aria-label="Leeshulp">
          {(r.readAloud || controls) && (
            speaking ? (
              <>
                {speech.state === 'spreekt'
                  ? <button type="button" className="btn btn-soft" onClick={() => speaker.pause()}><Pause aria-hidden size={18} /> Pauze</button>
                  : <button type="button" className="btn btn-soft" onClick={() => speaker.resume()}><Play aria-hidden size={18} /> Verder</button>}
                <button type="button" className="btn btn-soft" onClick={() => speaker.repeat()}><Repeat aria-hidden size={18} /> Herhaal zin</button>
                <button type="button" className="btn btn-soft" onClick={() => speaker.stop()}><Square aria-hidden size={18} /> Stop</button>
              </>
            ) : (
              <button type="button" className="btn btn-soft" onClick={play}><Volume2 aria-hidden size={18} /> Lees voor</button>
            )
          )}
          {fMode && total > 1 && !speaking && (
            <>
              <button type="button" className="btn btn-soft" aria-label={`Vorige ${fMode}`} disabled={focus <= 0} onClick={() => setFocus((f) => Math.max(0, f - 1))}><ChevronLeft aria-hidden size={18} /></button>
              <span className="text-sm" aria-live="polite">{fMode} {Math.min(focus, total - 1) + 1} van {total}</span>
              <button type="button" className="btn btn-soft" aria-label={`Volgende ${fMode}`} disabled={focus >= total - 1} onClick={() => setFocus((f) => Math.min(total - 1, f + 1))}><ChevronRight aria-hidden size={18} /></button>
            </>
          )}
        </div>
      )}
      <As id={id} className={`rt ${className}`.trim()}>{body}</As>
      {card && <WordCard word={card} rate={r.rate} onClose={() => setCard(null)} />}
    </div>
  );
}
