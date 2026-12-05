// Lumi: de mascotte van Mijn Leeravontuur. Een klein lantaarnwezentje dat
// licht geeft op de weg. Origineel getekend als SVG, kleurt mee met het thema.
export type LumiMood = 'blij' | 'denkt' | 'juicht' | 'rustig' | 'zwaait';

export function Lumi({ mood = 'blij', size = 96, className = '', title }: { mood?: LumiMood; size?: number; className?: string; title?: string }) {
  const eyesClosed = mood === 'rustig';
  return (
    <svg viewBox="0 0 120 130" width={size} height={size * (130 / 120)} className={`lumi lumi-${mood} ${className}`} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {/* hengsel */}
      <path d="M44 22 Q60 2 76 22" fill="none" stroke="var(--c-ink)" strokeWidth="5" strokeLinecap="round" />
      {/* lichtkrans */}
      <circle cx="60" cy="72" r="54" fill="var(--c-accent)" opacity=".16" className="lumi-glow" />
      {/* lijf */}
      <path d="M26 40 Q60 18 94 40 L100 96 Q60 124 20 96 Z" fill="var(--c-accent)" stroke="var(--c-ink)" strokeWidth="4" strokeLinejoin="round" />
      <path d="M34 46 Q60 30 86 46 L90 90 Q60 108 30 90 Z" fill="#fff8e6" opacity=".9" />
      {/* armpjes */}
      {mood === 'juicht' ? (
        <>
          <path d="M24 62 Q8 44 14 30" fill="none" stroke="var(--c-ink)" strokeWidth="5" strokeLinecap="round" />
          <path d="M96 62 Q112 44 106 30" fill="none" stroke="var(--c-ink)" strokeWidth="5" strokeLinecap="round" />
        </>
      ) : mood === 'zwaait' ? (
        <>
          <path d="M24 70 Q12 78 14 88" fill="none" stroke="var(--c-ink)" strokeWidth="5" strokeLinecap="round" />
          <path d="M96 64 Q112 52 108 38" fill="none" stroke="var(--c-ink)" strokeWidth="5" strokeLinecap="round" className="lumi-wave" />
        </>
      ) : mood === 'denkt' ? (
        <>
          <path d="M24 70 Q12 78 14 88" fill="none" stroke="var(--c-ink)" strokeWidth="5" strokeLinecap="round" />
          <path d="M96 72 Q86 80 74 82" fill="none" stroke="var(--c-ink)" strokeWidth="5" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M24 70 Q12 78 14 88" fill="none" stroke="var(--c-ink)" strokeWidth="5" strokeLinecap="round" />
          <path d="M96 70 Q108 78 106 88" fill="none" stroke="var(--c-ink)" strokeWidth="5" strokeLinecap="round" />
        </>
      )}
      {/* ogen */}
      {eyesClosed ? (
        <>
          <path d="M42 64 Q48 70 54 64" fill="none" stroke="var(--c-ink)" strokeWidth="4" strokeLinecap="round" />
          <path d="M66 64 Q72 70 78 64" fill="none" stroke="var(--c-ink)" strokeWidth="4" strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse cx="48" cy="64" rx="7" ry="8.5" fill="var(--c-ink)" />
          <ellipse cx="72" cy="64" rx="7" ry="8.5" fill="var(--c-ink)" />
          <circle cx="50.5" cy="61" r="2.6" fill="#fff" />
          <circle cx="74.5" cy="61" r="2.6" fill="#fff" />
        </>
      )}
      {mood === 'denkt' && <path d="M40 52 L54 54" stroke="var(--c-ink)" strokeWidth="3" strokeLinecap="round" />}
      {/* wangen */}
      <circle cx="38" cy="76" r="5" fill="#f9a8b8" opacity=".8" />
      <circle cx="82" cy="76" r="5" fill="#f9a8b8" opacity=".8" />
      {/* mond */}
      {mood === 'juicht' ? (
        <path d="M50 78 Q60 92 70 78 Z" fill="var(--c-ink)" />
      ) : mood === 'denkt' ? (
        <path d="M54 82 Q60 80 66 82" fill="none" stroke="var(--c-ink)" strokeWidth="3.5" strokeLinecap="round" />
      ) : (
        <path d="M52 79 Q60 87 68 79" fill="none" stroke="var(--c-ink)" strokeWidth="3.5" strokeLinecap="round" />
      )}
      {/* voetjes */}
      <ellipse cx="46" cy="114" rx="9" ry="5" fill="var(--c-ink)" />
      <ellipse cx="74" cy="114" rx="9" ry="5" fill="var(--c-ink)" />
      {mood === 'denkt' && (
        <g fill="var(--c-ink)">
          <circle cx="100" cy="24" r="3" />
          <circle cx="108" cy="14" r="4.5" />
        </g>
      )}
    </svg>
  );
}

/** Spraakwolkje naast Lumi. */
export function LumiSays({ mood = 'blij', children, size = 72 }: { mood?: LumiMood; children: React.ReactNode; size?: number }) {
  return (
    <div className="flex items-end gap-3">
      <Lumi mood={mood} size={size} />
      <div className="bubble relative flex-1 rounded-3xl rounded-bl-md bg-surface p-4 text-lg" role="status">
        {children}
      </div>
    </div>
  );
}
