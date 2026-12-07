// Visuele hulpmiddelen voor de coach (eigen SVG, werkt offline).
import type { Visual } from './localCoach';

export function CoachVisual({ v }: { v: Visual }) {
  switch (v.kind) {
    case 'mab': return <Mab numbers={v.numbers} />;
    case 'splits': return <Splits whole={v.whole} parts={v.parts} />;
    case 'getallenlijn': return <NumberLine from={v.from} to={v.to} jumps={v.jumps} />;
    case 'groepjes': return <Groups groups={v.groups} size={v.size} />;
  }
}

function Mab({ numbers }: { numbers: number[] }) {
  return (
    <figure className="flex flex-wrap gap-6" aria-label={`MAB-materiaal: ${numbers.map((n) => `${Math.floor((n % 100) / 10)} tientallen en ${n % 10} eenheden`).join(', ')}`}>
      {numbers.map((n, k) => {
        const h = Math.floor(n / 100), t = Math.floor((n % 100) / 10), e = n % 10;
        return (
          <div key={k} className="grid justify-items-center gap-1">
            <svg width={Math.max(60, h * 48 + t * 14 + Math.ceil(e / 5) * 14 + 20)} height={110} role="img" aria-hidden>
              {Array.from({ length: h }, (_, i) => <rect key={`h${i}`} x={4 + i * 48} y={8} width={42} height={42} rx={3} fill="#f59e0b" stroke="#78350f" />)}
              {Array.from({ length: t }, (_, i) => (
                <g key={`t${i}`}>
                  <rect x={4 + h * 48 + i * 14} y={8} width={10} height={90} rx={2} fill="#3b82f6" stroke="#1e3a8a" />
                  {Array.from({ length: 9 }, (_, j) => <line key={j} x1={4 + h * 48 + i * 14} x2={14 + h * 48 + i * 14} y1={17 + j * 9} y2={17 + j * 9} stroke="#1e3a8a" strokeWidth={0.6} />)}
                </g>
              ))}
              {Array.from({ length: e }, (_, i) => <rect key={`e${i}`} x={8 + h * 48 + t * 14 + Math.floor(i / 5) * 14} y={88 - (i % 5) * 14} width={10} height={10} rx={2} fill="#22c55e" stroke="#14532d" />)}
            </svg>
            <figcaption className="text-sm font-bold">{n}: {h ? `${h} H, ` : ''}{t} T en {e} E</figcaption>
          </div>
        );
      })}
    </figure>
  );
}

function Splits({ whole, parts }: { whole: number; parts: [number, number | null] }) {
  return (
    <svg width={160} height={120} role="img" aria-label={`Splitsbeen: ${whole} splitst in ${parts[0]} en ${parts[1] ?? 'een vraagteken'}`}>
      <circle cx={80} cy={24} r={20} fill="var(--c-soft)" stroke="currentColor" strokeWidth={2} />
      <text x={80} y={31} textAnchor="middle" fontSize={20} fontWeight={700} fill="currentColor">{whole}</text>
      <line x1={70} y1={42} x2={40} y2={78} stroke="currentColor" strokeWidth={2} />
      <line x1={90} y1={42} x2={120} y2={78} stroke="currentColor" strokeWidth={2} />
      {[parts[0], parts[1]].map((p, i) => (
        <g key={i}>
          <rect x={i ? 100 : 20} y={80} width={40} height={34} rx={8} fill="var(--c-surface)" stroke="currentColor" strokeWidth={2} strokeDasharray={p === null ? '5 4' : undefined} />
          <text x={i ? 120 : 40} y={104} textAnchor="middle" fontSize={20} fontWeight={700} fill="currentColor">{p ?? '?'}</text>
        </g>
      ))}
    </svg>
  );
}

function NumberLine({ from, to, jumps }: { from: number; to: number; jumps: number[] }) {
  const lo = Math.min(from, to), hi = Math.max(from, to);
  const span = Math.max(1, hi - lo);
  const W = 320, pad = 20;
  const x = (n: number) => pad + ((n - lo) / span) * (W - 2 * pad);
  let pos = from;
  const dir = to >= from ? 1 : -1;
  const arcs = jumps.map((j) => {
    const a = pos;
    pos += dir * j;
    return { a, b: pos, j };
  });
  const ticks = span <= 20 ? Array.from({ length: span + 1 }, (_, i) => lo + i) : [lo, ...arcs.map((a) => a.b), hi];
  return (
    <svg width={W} height={90} role="img" aria-label={`Getallenlijn van ${from}, sprongen van ${jumps.join(' en ')}`}>
      <line x1={pad - 8} x2={W - pad + 8} y1={60} y2={60} stroke="currentColor" strokeWidth={2} />
      {[...new Set(ticks)].map((t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={54} y2={66} stroke="currentColor" />
          {(span <= 20 ? t === from || t === lo || t === hi || t % 5 === 0 : true) && t !== to && <text x={x(t)} y={82} textAnchor="middle" fontSize={12} fill="currentColor">{t}</text>}
        </g>
      ))}
      {arcs.map((a, i) => (
        <g key={i}>
          <path d={`M ${x(a.a)} 56 Q ${(x(a.a) + x(a.b)) / 2} ${20} ${x(a.b)} 56`} fill="none" stroke="var(--c-primary)" strokeWidth={2.5} />
          <text x={(x(a.a) + x(a.b)) / 2} y={28} textAnchor="middle" fontSize={13} fontWeight={700} fill="currentColor">{dir > 0 ? '+' : '-'}{a.j}</text>
        </g>
      ))}
      <text x={x(to)} y={82} textAnchor="middle" fontSize={13} fontWeight={700} fill="currentColor">?</text>
    </svg>
  );
}

function Groups({ groups, size }: { groups: number; size: number }) {
  return (
    <div className="flex flex-wrap gap-2" role="img" aria-label={`${groups} groepjes van ${size}`}>
      {Array.from({ length: groups }, (_, g) => (
        <span key={g} className="flex max-w-24 flex-wrap gap-1 rounded-xl border-2 border-dashed p-1.5">
          {Array.from({ length: size }, (_, i) => <span key={i} className="inline-block h-3 w-3 rounded-full bg-primary" />)}
        </span>
      ))}
    </div>
  );
}
