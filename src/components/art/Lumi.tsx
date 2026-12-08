// Lumi: de mascotte van Mijn Leeravontuur. Een klein lantaarnwezentje dat
// licht geeft op de weg. Origineel getekend als SVG, kleurt mee met het thema.
// 8.0 (audit punt 4): verfijnd met zachte glans, warm binnenlicht en een schaduwtje.
// Lijnen hebben een vaste, warme donkere kleur zodat Lumi ook in donkere modus herkenbaar blijft.
import { useId } from 'react';

export type LumiMood = 'blij' | 'denkt' | 'juicht' | 'rustig' | 'zwaait';

const LINE = '#3a2747';

export function Lumi({ mood = 'blij', size = 96, className = '', title }: { mood?: LumiMood; size?: number; className?: string; title?: string }) {
  const eyesClosed = mood === 'rustig';
  const id = useId().replace(/:/g, '');
  const arm = { fill: 'none', stroke: LINE, strokeWidth: 5, strokeLinecap: 'round' as const };
  return (
    <svg viewBox="0 0 120 130" width={size} height={size * (130 / 120)} className={`lumi lumi-${mood} ${className}`} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <defs>
        <radialGradient id={`${id}b`} cx="42%" cy="38%" r="70%">
          <stop offset="0" style={{ stopColor: 'color-mix(in srgb, var(--c-accent) 55%, #fff)' }} />
          <stop offset=".65" style={{ stopColor: 'var(--c-accent)' }} />
          <stop offset="1" style={{ stopColor: 'color-mix(in srgb, var(--c-accent) 78%, #7a2e00)' }} />
        </radialGradient>
        <radialGradient id={`${id}l`} cx="50%" cy="55%" r="60%">
          <stop offset="0" style={{ stopColor: '#fffdf3' }} />
          <stop offset="1" style={{ stopColor: '#ffeec2' }} />
        </radialGradient>
        <radialGradient id={`${id}g`}>
          <stop offset="0" style={{ stopColor: 'var(--c-accent)', stopOpacity: .45 }} />
          <stop offset="1" style={{ stopColor: 'var(--c-accent)', stopOpacity: 0 }} />
        </radialGradient>
      </defs>
      {/* lichtkrans */}
      <circle cx="60" cy="70" r="58" fill={`url(#${id}g)`} className="lumi-glow" />
      {/* schaduwtje */}
      <ellipse cx="60" cy="121" rx="30" ry="5" fill="#000" opacity=".14" />
      {/* hengsel met ringetje */}
      <path d="M44 24 Q60 4 76 24" fill="none" stroke={LINE} strokeWidth="5" strokeLinecap="round" />
      <circle cx="60" cy="10" r="3.5" fill={`url(#${id}b)`} stroke={LINE} strokeWidth="2.5" />
      {/* lijf */}
      <path d="M26 40 Q60 18 94 40 L100 96 Q60 124 20 96 Z" fill={`url(#${id}b)`} stroke={LINE} strokeWidth="4" strokeLinejoin="round" />
      {/* venster met warm licht */}
      <path d="M34 46 Q60 30 86 46 L90 90 Q60 108 30 90 Z" fill={`url(#${id}l)`} />
      {/* glans */}
      <path d="M33 44 Q44 36 54 34" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".75" />
      <circle cx="30" cy="54" r="2.4" fill="#fff" opacity=".7" />
      {/* armpjes */}
      {mood === 'juicht' ? (
        <>
          <path d="M24 62 Q8 44 14 30" {...arm} />
          <path d="M96 62 Q112 44 106 30" {...arm} />
        </>
      ) : mood === 'zwaait' ? (
        <>
          <path d="M24 70 Q12 78 14 88" {...arm} />
          <path d="M96 64 Q112 52 108 38" {...arm} className="lumi-wave" />
        </>
      ) : mood === 'denkt' ? (
        <>
          <path d="M24 70 Q12 78 14 88" {...arm} />
          <path d="M96 72 Q86 80 74 82" {...arm} />
        </>
      ) : (
        <>
          <path d="M24 70 Q12 78 14 88" {...arm} />
          <path d="M96 70 Q108 78 106 88" {...arm} />
        </>
      )}
      {/* ogen */}
      {eyesClosed ? (
        <>
          <path d="M42 64 Q48 70 54 64" fill="none" stroke={LINE} strokeWidth="4" strokeLinecap="round" />
          <path d="M66 64 Q72 70 78 64" fill="none" stroke={LINE} strokeWidth="4" strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse cx="48" cy="64" rx="7" ry="8.5" fill={LINE} />
          <ellipse cx="72" cy="64" rx="7" ry="8.5" fill={LINE} />
          <circle cx="50.5" cy="61" r="2.8" fill="#fff" />
          <circle cx="74.5" cy="61" r="2.8" fill="#fff" />
          <circle cx="46" cy="67.5" r="1.3" fill="#fff" opacity=".8" />
          <circle cx="70" cy="67.5" r="1.3" fill="#fff" opacity=".8" />
        </>
      )}
      {mood === 'denkt' && <path d="M40 52 L54 54" stroke={LINE} strokeWidth="3" strokeLinecap="round" />}
      {/* wangen */}
      <ellipse cx="38" cy="76" rx="5.5" ry="4" fill="#f9a8b8" opacity=".85" />
      <ellipse cx="82" cy="76" rx="5.5" ry="4" fill="#f9a8b8" opacity=".85" />
      {/* mond */}
      {mood === 'juicht' ? (
        <>
          <path d="M50 78 Q60 92 70 78 Z" fill={LINE} />
          <path d="M55 84 Q60 88 65 84" fill="#f58ea6" />
        </>
      ) : mood === 'denkt' ? (
        <path d="M54 82 Q60 80 66 82" fill="none" stroke={LINE} strokeWidth="3.5" strokeLinecap="round" />
      ) : (
        <path d="M52 79 Q60 87 68 79" fill="none" stroke={LINE} strokeWidth="3.5" strokeLinecap="round" />
      )}
      {/* voetjes */}
      <ellipse cx="46" cy="114" rx="9" ry="5" fill={LINE} />
      <ellipse cx="74" cy="114" rx="9" ry="5" fill={LINE} />
      {mood === 'denkt' && (
        <g fill={LINE}>
          <circle cx="100" cy="24" r="3" />
          <circle cx="108" cy="14" r="4.5" />
        </g>
      )}
      {mood === 'juicht' && (
        <g fill="var(--c-accent)" stroke={LINE} strokeWidth="1.5" strokeLinejoin="round">
          <path d="M8 16 l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L.8 21.3l5-.7z" />
          <path d="M110 6 l1.6 3.3 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z" />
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
