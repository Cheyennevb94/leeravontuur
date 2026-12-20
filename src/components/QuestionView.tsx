import { useEffect, useState } from 'react';
import type { Question } from '../domain/types';
import { ClockFace, ClockSetter } from './Clock';
import { SpeakButton, speak } from './ui';
import { READING_TEXTS } from '../content/dutchData';
import { ReadableText } from '../support/ReadableText';
import { ReadingPassage } from '../support/ReadingPassage';

export type Answer = string | string[] | number | { h: number; m: number } | null;

function Visual({ v, rtl }: { v: string; rtl?: boolean }) {
  if (v.startsWith('clock:')) {
    const [, h, m] = v.split(':').map(Number);
    return <div className="flex justify-center"><ClockFace h={h} m={m} size={180} /></div>;
  }
  if (v.startsWith('ruler:')) {
    const n = Number(v.split(':')[1]);
    return (
      <svg viewBox={`0 0 ${(n + 1) * 30 + 20} 70`} className="mx-auto h-20 max-w-full" role="img" aria-label="Lijn met een meetlat">
        <rect x="10" y="30" width={(n + 1) * 30} height="34" fill="var(--c-soft)" stroke="var(--c-ink)" />
        {Array.from({ length: n + 2 }, (_, i) => (
          <g key={i}>
            <line x1={10 + i * 30} y1="30" x2={10 + i * 30} y2="44" stroke="var(--c-ink)" />
            <text x={10 + i * 30} y="60" fontSize="12" textAnchor="middle" fill="var(--c-ink)">{i}</text>
          </g>
        ))}
        <line x1="10" y1="16" x2={10 + n * 30} y2="16" stroke="var(--c-primary)" strokeWidth="6" strokeLinecap="round" />
      </svg>
    );
  }
  if (v.startsWith('text:')) {
    const t = READING_TEXTS.find((x) => x.id === v.slice(5));
    if (!t) return null;
    // Deel 4: met leesondersteuning lettergrepen, focus, voorlezen met markering en de keuze zelf lezen/voorlezen.
    return <ReadingPassage title={t.title} text={t.text} emoji={t.emoji} />;
  }
  if (v.includes('\n')) return <pre className="mx-auto w-fit rounded-xl bg-soft p-4 text-2xl font-bold">{v}</pre>;
  // Smal scherm: lettergrootte schaalt mee (max. text-5xl) en een lange rij (10 bolletjes, 20 aardbeien)
  // mag afbreken, zodat de pagina nooit breder wordt dan het scherm.
  return <div className={`min-w-0 text-center ${rtl ? 'ar text-6xl break-words' : 'text-[clamp(1.25rem,7vw,3rem)] leading-tight [overflow-wrap:anywhere]'}`} aria-hidden={!rtl}>{v}</div>;
}

export function QuestionView({ q, value, onChange, feedback, readAloud }: { q: Question; value: Answer; onChange: (a: Answer) => void; feedback: 'right' | 'wrong' | null; readAloud: boolean }) {
  const [order, setOrder] = useState<number[]>([]);
  useEffect(() => {
    setOrder([]);
    if (q.speak) setTimeout(() => speak(q.speak!, q.rtl ? 'ar' : 'nl-BE'), 300);
  }, [q.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const locked = feedback === 'right';

  const header = (
      <div className="flex items-start gap-3">
        <ReadableText as="h2" className="flex-1 text-2xl font-bold leading-snug" blockClassName="flex-1" id={`${q.id}-prompt`} text={q.prompt} />
        {(readAloud || q.speak) && <SpeakButton text={q.speak ?? q.prompt} label={q.speak ? 'Luister opnieuw' : 'Lees de vraag voor'} lang={q.speak && q.rtl ? 'ar' : 'nl-BE'} />}
      </div>
  );
  const controls = (
    <>

      {(q.kind === 'choice' || q.kind === 'listen') && (
        <div role="group" aria-labelledby={`${q.id}-prompt`} className={`grid gap-3 ${q.options.length > 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-2'}`}>
          {q.options.map((o) => {
            const chosen = value === o;
            const cls = chosen && feedback === 'right' ? 'is-right' : chosen && feedback === 'wrong' ? 'is-wrong' : '';
            const isAr = q.rtl && /[؀-ۿ]/.test(o);
            return (
              <button key={o} type="button" disabled={locked} aria-pressed={chosen} className={`option ${cls} ${isAr ? 'ar !text-4xl' : ''}`} onClick={() => onChange(o)}>
                {o}
              </button>
            );
          })}
        </div>
      )}

      {q.kind === 'input' && (
        <label className="grid gap-2">
          <span className="sr-only">Jouw antwoord</span>
          <input
            className="option w-full text-center !text-3xl"
            inputMode={q.inputMode === 'numeric' ? 'numeric' : 'text'}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            disabled={locked}
            value={(value as string) ?? ''}
            onChange={(e) => onChange(e.target.value)}
            aria-describedby={`${q.id}-prompt`}
          />
        </label>
      )}

      {q.kind === 'order' && (
        <div className="grid gap-3">
          <div className="flex min-h-16 flex-wrap gap-2 rounded-2xl border-2 border-dashed p-3" aria-label="Jouw volgorde" aria-live="polite">
            {order.length === 0 && <span className="opacity-60">Tik op de woorden of getallen in de juiste volgorde.</span>}
            {order.map((i, pos) => (
              <button key={`${i}-${pos}`} type="button" disabled={locked} className="option !min-h-12 !text-lg" aria-label={`${q.tokens[i]}, tik om terug te leggen`} onClick={() => {
                const next = order.filter((_, p) => p !== pos);
                setOrder(next);
                onChange(next.map((k) => q.tokens[k]));
              }}>
                {q.tokens[i]}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2" data-testid="order-pool" aria-label="Nog te kiezen">
            {q.tokens.map((t, i) =>
              order.includes(i) ? null : (
                <button key={i} type="button" disabled={locked} className="option !min-h-12 !text-lg" onClick={() => {
                  const next = [...order, i];
                  setOrder(next);
                  onChange(next.map((k) => q.tokens[k]));
                }}>
                  {t}
                </button>
              )
            )}
          </div>
        </div>
      )}

      {q.kind === 'clock' && <ClockSetter value={(value as { h: number; m: number }) ?? { h: 12, m: 0 }} onChange={(v) => !locked && onChange(v)} />}

      {q.kind === 'numberline' && (
        <div className="overflow-x-auto">
          <div className="flex min-w-max items-end gap-1 px-2" role="group" aria-label="Getallenlijn">
            {Array.from({ length: (q.max - q.min) / q.step + 1 }, (_, i) => q.min + i * q.step).map((n, i, arr) => {
              const showLabel = i === 0 || i === arr.length - 1 || (q.step === 1 ? n % 5 === 0 : i % 5 === 0);
              const chosen = value === n;
              return (
                <button key={n} type="button" disabled={locked} aria-pressed={chosen} aria-label={showLabel ? String(n) : `streep ${i}`} onClick={() => onChange(n)}
                  className={`flex w-11 flex-col items-center rounded-lg pb-1 pt-2 ${chosen ? 'bg-soft outline-3 outline-primary' : ''}`}>
                  <span className="text-2xl" aria-hidden>{chosen ? '📍' : ' '}</span>
                  <span className="h-8 w-1 rounded bg-ink" aria-hidden />
                  <span className="min-h-6 text-sm font-bold">{showLabel ? n : ''}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
  // Begrijpend lezen: eerst de tekst, dan de vraag in een opvallend kader vlak
  // boven de antwoorden. Op brede schermen staan ze naast elkaar en blijft de
  // vraag zichtbaar (sticky). Zo is de vraag nooit uit beeld of vergeten.
  if (q.visual?.startsWith('text:')) {
    return (
      <div className="reading-q grid gap-4 lg:grid-cols-[1.25fr_1fr] lg:items-start">
        <div className="grid gap-3">
          <p className="flex flex-wrap items-center gap-2 text-base font-bold">
            <span>Lees eerst de tekst. Daarna beantwoord je de vraag.</span>
            <a href={`#${q.id}-box`} className="btn btn-soft !min-h-10 !py-1 text-sm lg:hidden">Naar de vraag ↓</a>
          </p>
          <Visual v={q.visual} rtl={q.rtl} />
        </div>
        <section id={`${q.id}-box`} className="question-box grid gap-4 lg:sticky lg:top-4" aria-label="De vraag">
          <p className="question-box-label">Vraag</p>
          {header}
          {controls}
        </section>
      </div>
    );
  }

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
      {header}
      {q.visual && <Visual v={q.visual} rtl={q.rtl} />}
      {controls}
    </div>
  );
}
