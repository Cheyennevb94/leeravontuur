// Interactieve avonturenkaart: 52 weken als stapstenen op een kronkelpad.
// De knoppen zijn echte HTML-knoppen (toetsenbord en schermlezer), het pad
// is een decoratieve SVG eronder.
import type { Week } from '../domain/types';
import { Lumi } from './art/Lumi';

const PER_ROW = 7;

export function AdventureMap({ weeks, done, now, selected, onSelect, simple }: { weeks: Week[]; done: (w: Week) => number; now: number; selected: number; onSelect: (w: number) => void; simple?: boolean }) {
  const rows = Math.ceil(weeks.length / PER_ROW);
  const W = 100;
  const rowH = 100 / rows;
  const pos = (i: number) => {
    const row = Math.floor(i / PER_ROW);
    const col = i % PER_ROW;
    const c = row % 2 === 0 ? col : PER_ROW - 1 - col;
    const x = 7 + (c * (W - 14)) / (PER_ROW - 1);
    const y = rowH * row + rowH / 2 + (col % 2 ? 1.5 : -1.5);
    return { x, y };
  };
  const pts = weeks.map((_, i) => pos(i));
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    if (Math.abs(a.y - b.y) > rowH / 2) {
      const side = b.x > 50 ? 99 : 1;
      d += ` C ${side} ${a.y} ${side} ${b.y} ${b.x} ${b.y}`;
    } else d += ` Q ${(a.x + b.x) / 2} ${(a.y + b.y) / 2 - 3} ${b.x} ${b.y}`;
  }
  const nowPos = pts[now - 1];
  return (
    <div className="adventure-map relative w-full" style={{ aspectRatio: simple ? undefined : `${PER_ROW * 1.6} / ${rows * 1.55}` }}>
      {!simple && (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <path d={d} fill="none" stroke="var(--c-soft)" strokeWidth="3.2" strokeLinecap="round" vectorEffect="non-scaling-stroke" style={{ strokeWidth: 26 }} />
          <path d={d} fill="none" stroke="var(--c-primary)" strokeOpacity=".35" strokeDasharray="2 6" strokeLinecap="round" vectorEffect="non-scaling-stroke" style={{ strokeWidth: 4 }} />
        </svg>
      )}
      <ol className={simple ? 'trail' : 'absolute inset-0'} aria-label="Weken van het schooljaar">
        {weeks.map((w, i) => {
          const n = done(w);
          const complete = n >= w.lessons.length;
          const state = complete ? 'done' : w.week === now ? 'now' : n > 0 ? 'busy' : 'todo';
          const p = pts[i];
          const firstOfMonth = i === 0 || weeks[i - 1].month !== w.month;
          return (
            <li key={w.week} className={simple ? '' : 'absolute -translate-x-1/2 -translate-y-1/2'} style={simple ? undefined : { left: `${p.x}%`, top: `${p.y}%`, width: 'clamp(2.6rem, 9%, 4rem)' }}>
              {!simple && firstOfMonth && <span className="month-tag" aria-hidden>maand {w.month}</span>}
              <button
                className="stone w-full"
                data-state={state}
                data-kind={w.kind}
                aria-pressed={selected === w.week}
                aria-current={w.week === now ? 'step' : undefined}
                aria-label={`Week ${w.week}${w.kind === 'herhaling' ? ', herhalingsweek' : w.kind !== 'les' ? ', evaluatie' : ''}: ${n} van ${w.lessons.length} lessen${w.week === now ? ', deze week' : ''}`}
                onClick={() => onSelect(w.week)}
              >
                {complete ? '★' : w.kind === 'start-evaluatie' || w.kind === 'eind-evaluatie' ? '⚑' : w.week}
              </button>
            </li>
          );
        })}
      </ol>
      {!simple && nowPos && (
        <div className="lumi-marker pointer-events-none absolute" style={{ left: `${nowPos.x}%`, top: `${nowPos.y}%` }} aria-hidden>
          <Lumi size={44} mood="zwaait" />
        </div>
      )}
    </div>
  );
}
