// Originele, rustige illustraties per wereld (SVG, kleuren uit het thema).
import type { ThemeId } from '../../domain/types';

const P = 'var(--c-primary)';
const A = 'var(--c-accent)';
const S = 'var(--c-soft)';
const SU = 'var(--c-surface)';

function Hills() {
  return (
    <>
      <path d="M0 150 Q120 100 240 140 T480 130 T720 140 L720 200 L0 200Z" fill={S} />
      <path d="M0 170 Q180 130 360 165 T720 160 L720 200 L0 200Z" fill={P} opacity=".18" />
    </>
  );
}

const SCENES: Record<ThemeId, () => React.ReactElement> = {
  regenboog: () => (
    <>
      {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${120 + i * 14} 170 A${240 - i * 14} ${150 - i * 14} 0 0 1 ${600 - i * 14} 170`} fill="none" stroke={['#ef4444', '#f59e0b', '#facc15', '#22c55e', '#3b82f6'][i]} strokeWidth="12" opacity=".55" />)}
      <g fill={SU}><ellipse cx="130" cy="160" rx="50" ry="22" /><ellipse cx="590" cy="160" rx="50" ry="22" /></g>
      <Hills />
    </>
  ),
  vlinder: () => (
    <>
      <Hills />
      {[[120, 70], [330, 40], [560, 80]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${i * 12 - 10})`}>
          <ellipse cx="-12" cy="-6" rx="14" ry="18" fill={P} opacity=".7" /><ellipse cx="12" cy="-6" rx="14" ry="18" fill={A} opacity=".7" />
          <ellipse cx="-9" cy="12" rx="8" ry="10" fill={A} opacity=".6" /><ellipse cx="9" cy="12" rx="8" ry="10" fill={P} opacity=".6" />
          <rect x="-2" y="-14" width="4" height="30" rx="2" fill="var(--c-ink)" />
        </g>
      ))}
      {[80, 220, 420, 640].map((x) => <g key={x} transform={`translate(${x} 160)`}>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 8} cy={Math.sin((a * Math.PI) / 180) * 8} r="7" fill={A} opacity=".8" />)}<circle r="5" fill="#facc15" /></g>)}
    </>
  ),
  ruimte: () => (
    <>
      {Array.from({ length: 30 }, (_, i) => <circle key={i} cx={(i * 97) % 720} cy={(i * 53) % 150} r={i % 3 ? 1.5 : 2.5} fill="#fff" opacity=".8" />)}
      <circle cx="580" cy="70" r="38" fill={A} opacity=".85" /><ellipse cx="580" cy="70" rx="62" ry="12" fill="none" stroke={P} strokeWidth="5" />
      <g transform="translate(150 110) rotate(-30)"><path d="M0 -40 Q18 -18 16 22 L-16 22 Q-18 -18 0 -40Z" fill="#e2e8f0" /><circle cy="-6" r="7" fill={A} /><path d="M-10 22 L0 44 L10 22Z" fill="#f97316" /></g>
      <path d="M0 180 Q360 140 720 180 L720 200 L0 200Z" fill={S} />
    </>
  ),
  dino: () => (
    <>
      <path d="M520 150 L580 60 L640 150Z" fill={P} opacity=".35" /><path d="M570 76 Q580 50 590 76" fill={A} opacity=".7" />
      <Hills />
      <g transform="translate(170 150)" fill={P} opacity=".75">
        <ellipse cx="0" cy="0" rx="50" ry="24" /><path d="M40 -8 Q80 -70 96 -64 Q100 -56 80 -40 Q60 -20 50 0Z" /><path d="M-46 0 Q-90 10 -110 30 Q-70 20 -40 12Z" />
        <rect x="-30" y="14" width="12" height="26" rx="5" /><rect x="16" y="14" width="12" height="26" rx="5" />
      </g>
      {[300, 380, 650].map((x) => <path key={x} d={`M${x} 170 Q${x - 6} 130 ${x} 110 Q${x + 6} 130 ${x} 170`} stroke={P} strokeWidth="6" fill="none" opacity=".4" />)}
    </>
  ),
  voetbal: () => (
    <>
      <rect x="0" y="110" width="720" height="90" fill={P} opacity=".2" />
      {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={i * 120} y="110" width="60" height="90" fill={P} opacity=".08" />)}
      <rect x="290" y="60" width="140" height="70" fill="none" stroke={SU} strokeWidth="6" />
      <path d="M290 60 L300 70 M430 60 L420 70" stroke={SU} strokeWidth="3" />
      <g transform="translate(520 160)"><circle r="20" fill="#fff" stroke="var(--c-ink)" strokeWidth="3" /><path d="M0 -9 l9 6 -3 10 -12 0 -3 -10z" fill="var(--c-ink)" /></g>
      <circle cx="360" cy="165" r="30" fill="none" stroke={SU} strokeWidth="4" opacity=".7" />
    </>
  ),
  oceaan: () => (
    <>
      {[0, 1, 2].map((i) => <path key={i} d={`M0 ${100 + i * 30} Q90 ${85 + i * 30} 180 ${100 + i * 30} T360 ${100 + i * 30} T540 ${100 + i * 30} T720 ${100 + i * 30} L720 200 L0 200Z`} fill={P} opacity={0.1 + i * 0.08} />)}
      {[[150, 140, 1], [470, 160, -1]].map(([x, y, d], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${d} 1)`}><ellipse rx="26" ry="14" fill={A} /><path d="M24 0 L42 -12 L42 12Z" fill={A} /><circle cx="-12" cy="-3" r="3" fill="var(--c-ink)" /></g>
      ))}
      {[[600, 120], [620, 90], [590, 70]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={6 - i} fill="none" stroke={P} strokeWidth="2" />)}
    </>
  ),
  natuur: () => (
    <>
      <Hills />
      {[90, 200, 540, 640].map((x, i) => (
        <g key={x} transform={`translate(${x} ${150 - (i % 2) * 10})`}><rect x="-6" y="0" width="12" height="40" fill="#78350f" opacity=".7" /><circle cy="-14" r="34" fill={P} opacity=".55" /><circle cx="-18" cy="0" r="20" fill={P} opacity=".45" /></g>
      ))}
      <g transform="translate(380 170)"><rect x="-4" y="-14" width="8" height="16" fill="#fef3c7" /><path d="M-18 -12 Q0 -36 18 -12Z" fill="#dc2626" /><circle cx="-6" cy="-20" r="3" fill="#fff" /><circle cx="6" cy="-18" r="2.5" fill="#fff" /></g>
    </>
  ),
  magie: () => (
    <>
      <Hills />
      <g transform="translate(560 100)" fill={P} opacity=".5"><rect x="-40" y="-10" width="80" height="70" /><rect x="-60" y="-40" width="24" height="100" /><rect x="36" y="-40" width="24" height="100" /><path d="M-64 -40 L-48 -70 L-32 -40Z M32 -40 L48 -70 L64 -40Z" fill={A} /></g>
      {Array.from({ length: 12 }, (_, i) => <path key={i} d="M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6Z" transform={`translate(${60 + i * 40} ${40 + ((i * 37) % 60)})`} fill={A} opacity=".8" />)}
      <path d="M120 150 Q180 120 240 150" stroke={A} strokeWidth="4" fill="none" strokeDasharray="2 8" strokeLinecap="round" />
    </>
  ),
  geometrie: () => {
    const star = 'M0 -22 L6 -6 L22 -6 L10 4 L14 20 L0 11 L-14 20 L-10 4 L-22 -6 L-6 -6Z';
    return (
      <>
        <defs>
          <pattern id="geo8" width="60" height="60" patternUnits="userSpaceOnUse">
            <rect x="15" y="15" width="30" height="30" fill="none" stroke={P} strokeWidth="2" opacity=".35" />
            <rect x="15" y="15" width="30" height="30" transform="rotate(45 30 30)" fill="none" stroke={A} strokeWidth="2" opacity=".35" />
          </pattern>
        </defs>
        <rect width="720" height="200" fill="url(#geo8)" />
        <path d="M300 200 L300 110 Q360 50 420 110 L420 200Z" fill={SU} opacity=".9" />
        <path d={star} transform="translate(360 140) scale(1.2)" fill={A} opacity=".8" />
      </>
    );
  }
};

export function WorldScene({ theme, className = '' }: { theme: ThemeId; className?: string }) {
  const Scene = SCENES[theme] ?? SCENES.regenboog;
  return (
    <svg viewBox="0 0 720 200" preserveAspectRatio="xMidYMax slice" className={`block h-full w-full ${className}`} aria-hidden>
      <Scene />
    </svg>
  );
}
