// Kleine, toegankelijke SVG/HTML-grafieken voor het ouderdashboard.
// Volgens de dataviz-skill: vaste kleurvolgorde (gevalideerd met
// validate_palette.js), dunne balken met 2px tussenruimte, legende bij 2+
// reeksen, hover/focus-tooltip, en altijd een tabelweergave.
import { useState, type ReactNode } from 'react';

export const SERIES = ['#257de0', '#f47230', '#00b894', '#f2a600'];
const SEQ = ['#eef4fc', '#c4dbf6', '#8bb9ec', '#4f93e2', '#1f62b5']; // één tint, licht → donker
const GRID = '#e5e7eb';
const INK2 = '#4b5563';

function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-hidden>
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-sm" style={{ background: i.color }} />{i.label}</li>
      ))}
    </ul>
  );
}

function TableView({ caption, head, rows }: { caption: string; head: string[]; rows: (string | number)[][] }) {
  return (
    <details className="mt-2 text-sm">
      <summary className="cursor-pointer font-bold">Toon als tabel</summary>
      <table className="mt-2 w-full text-left">
        <caption className="sr-only">{caption}</caption>
        <thead><tr>{head.map((h) => <th key={h} className="pr-3">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className="pr-3">{c}</td>)}</tr>)}</tbody>
      </table>
    </details>
  );
}

function Tip({ children }: { children: ReactNode }) {
  return <div role="status" className="pointer-events-none mt-1 min-h-6 text-sm font-bold text-gray-700">{children}</div>;
}

/** Horizontale 100%-gestapelde balken: per rij de verdeling over categorieën. */
export function StackedBars({ title, rows, categories }: { title: string; rows: { label: string; values: number[] }[]; categories: string[] }) {
  const [hover, setHover] = useState<string>('');
  const shown = rows.filter((r) => r.values.some((v) => v > 0));
  return (
    <figure className="viz-root rounded-2xl bg-white p-4 text-gray-900">
      <figcaption className="mb-2 font-bold">{title}</figcaption>
      <Legend items={categories.map((c, i) => ({ label: c, color: SERIES[i] }))} />
      {shown.length === 0 ? <p className="mt-3 text-sm">Nog geen pogingen in deze periode.</p> : (
        <div className="mt-3 grid gap-3" onMouseLeave={() => setHover('')}>
          {shown.map((r) => {
            const total = r.values.reduce((a, b) => a + b, 0);
            return (
              <div key={r.label} className="grid grid-cols-[8rem_1fr_3rem] items-center gap-2 max-sm:grid-cols-[5.5rem_1fr_2.5rem]">
                <span className="truncate text-sm" style={{ color: INK2 }}>{r.label}</span>
                <div className="flex h-6 gap-[2px] overflow-hidden rounded" role="img" aria-label={`${r.label}: ${r.values.map((v, i) => `${categories[i]} ${v}`).join(', ')}`}>
                  {r.values.map((v, i) => v > 0 && (
                    <span key={i} tabIndex={0} className="h-full outline-offset-2 first:rounded-l last:rounded-r" style={{ width: `${(v / total) * 100}%`, background: SERIES[i] }}
                      onMouseEnter={() => setHover(`${r.label}, ${categories[i]}: ${v} van ${total} (${Math.round((v / total) * 100)}%)`)}
                      onFocus={() => setHover(`${r.label}, ${categories[i]}: ${v} van ${total} (${Math.round((v / total) * 100)}%)`)} />
                  ))}
                </div>
                <span className="text-right text-sm tabular-nums">{total}</span>
              </div>
            );
          })}
          <Tip>{hover || 'Wijs een stuk aan voor details.'}</Tip>
        </div>
      )}
      <TableView caption={title} head={['', ...categories, 'Totaal']} rows={rows.map((r) => [r.label, ...r.values, r.values.reduce((a, b) => a + b, 0)])} />
    </figure>
  );
}

/** Kolommen: één reeks over de tijd (bv. oefenminuten per dag). */
export function Columns({ title, data, unit }: { title: string; data: { label: string; short: string; value: number }[]; unit: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  const nice = max <= 5 ? 5 : max <= 10 ? 10 : Math.ceil(max / 10) * 10;
  const W = 600, H = 160, pad = 28, slot = (W - pad) / data.length, bw = Math.min(24, slot * 0.6);
  const peak = data.reduce((b, d, i) => (d.value > data[b].value ? i : b), 0);
  return (
    <figure className="viz-root rounded-2xl bg-white p-4 text-gray-900">
      <figcaption className="mb-2 font-bold">{title}</figcaption>
      <svg viewBox={`0 0 ${W} ${H + 22}`} className="w-full" role="img" aria-label={`${title}. Hoogste waarde: ${data[peak].value} ${unit} op ${data[peak].label}.`} onMouseLeave={() => setHover(null)}>
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={pad} x2={W} y1={H - f * (H - 12)} y2={H - f * (H - 12)} stroke={GRID} strokeWidth={1} />
            <text x={pad - 6} y={H - f * (H - 12) + 4} textAnchor="end" fontSize="11" fill={INK2}>{Math.round(f * nice)}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const h = (d.value / nice) * (H - 12);
          const x = pad + i * slot + (slot - bw) / 2;
          return (
            <g key={i} onMouseEnter={() => setHover(i)}>
              <rect x={pad + i * slot} y={0} width={slot} height={H} fill="transparent" />
              {d.value > 0 && <path d={`M${x},${H} v${-Math.max(0, h - 4)} q0,-4 4,-4 h${bw - 8} q4,0 4,4 v${Math.max(0, h - 4)} z`} fill={SERIES[0]} opacity={hover === null || hover === i ? 1 : 0.45} />}
              {i === peak && d.value > 0 && <text x={x + bw / 2} y={H - h - 6} textAnchor="middle" fontSize="12" fontWeight="700" fill="#111827">{d.value}</text>}
              {(i % Math.ceil(data.length / 10) === 0 || i === data.length - 1) && <text x={x + bw / 2} y={H + 16} textAnchor="middle" fontSize="11" fill={INK2}>{d.short}</text>}
            </g>
          );
        })}
      </svg>
      <Tip>{hover !== null ? `${data[hover].label}: ${data[hover].value} ${unit}` : 'Wijs een dag aan voor details.'}</Tip>
      <TableView caption={title} head={['Dag', unit]} rows={data.map((d) => [d.label, d.value])} />
    </figure>
  );
}

/** Begin tegenover eind: twee punten per vak op één schaal (0–100%). */
export function BeginEnd({ rows }: { rows: { label: string; begin: number | null; eind: number | null }[] }) {
  return (
    <figure className="viz-root rounded-2xl bg-white p-4 text-gray-900">
      <figcaption className="mb-2 font-bold">Beginniveau en eindniveau: in één keer juist</figcaption>
      <Legend items={[{ label: 'Begin (week 1)', color: SERIES[0] }, { label: 'Eind (week 52)', color: SERIES[1] }]} />
      <div className="mt-3 grid gap-3">
        {rows.map((r) => (
          <div key={r.label} className="grid grid-cols-[8rem_1fr] items-center gap-2 max-sm:grid-cols-[5.5rem_1fr]">
            <span className="text-sm" style={{ color: INK2 }}>{r.label}</span>
            <div className="relative mx-4 h-8" role="img" aria-label={`${r.label}: begin ${r.begin ?? 'nog niet gemaakt'}${r.begin !== null ? '%' : ''}, eind ${r.eind ?? 'nog niet gemaakt'}${r.eind !== null ? '%' : ''}`}>
              <div className="absolute inset-x-0 top-1/2 h-px" style={{ background: GRID }} />
              {r.begin !== null && r.eind !== null && <div className="absolute top-1/2 h-0.5 -translate-y-1/2" style={{ left: `${Math.min(r.begin, r.eind)}%`, width: `${Math.abs(r.eind - r.begin)}%`, background: '#9ca3af' }} />}
              {([['begin', 0], ['eind', 1]] as const).map(([k, i]) => r[k] !== null && (
                <span key={k} className="absolute top-1/2 grid -translate-x-1/2 -translate-y-1/2 place-items-center" style={{ left: `${r[k]}%` }}>
                  <span className="block h-3.5 w-3.5 rounded-full ring-2 ring-white" style={{ background: SERIES[i] }} />
                  <span className="absolute top-4 text-xs font-bold tabular-nums">{r[k]}%</span>
                </span>
              ))}
              {r.begin === null && r.eind === null && <span className="absolute left-0 top-1 text-sm">Nog niet gemaakt</span>}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-4 text-sm">Alleen de eerste keer dat de evaluatieles gemaakt werd, telt. Zolang week 52 niet gemaakt is, staat er geen eindpunt.</p>
      <TableView caption="Begin en eind" head={['Vak', 'Begin', 'Eind']} rows={rows.map((r) => [r.label, r.begin === null ? 'nog niet' : `${r.begin}%`, r.eind === null ? 'nog niet' : `${r.eind}%`])} />
    </figure>
  );
}

/** Jaaroverzicht: 52 weken als vakjes, donkerder = meer lessen klaar. */
export function YearGrid({ weeks, now }: { weeks: { week: number; month: number; done: number; total: number }[]; now: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const full = weeks.filter((w) => w.done >= w.total).length;
  return (
    <figure className="viz-root rounded-2xl bg-white p-4 text-gray-900">
      <figcaption className="mb-2 font-bold">Jaaroverzicht: {full} van {weeks.length} weken volledig</figcaption>
      <ol className="grid grid-cols-13 gap-1" aria-label="Weken van het jaar" onMouseLeave={() => setHover(null)}>
        {weeks.map((w) => (
          <li key={w.week}>
            <span tabIndex={0} role="img" aria-label={`Week ${w.week}: ${w.done} van ${w.total} lessen`} onMouseEnter={() => setHover(w.week)} onFocus={() => setHover(w.week)}
              className={`block aspect-square rounded ${w.week === now ? 'ring-2 ring-gray-900' : ''}`} style={{ background: SEQ[Math.round((w.done / w.total) * 4)] }} />
          </li>
        ))}
      </ol>
      <div className="mt-2 flex items-center gap-1 text-xs" aria-hidden>
        <span>0 lessen</span>{SEQ.map((c) => <span key={c} className="inline-block h-3 w-5 rounded-sm" style={{ background: c }} />)}<span>4 lessen</span>
        <span className="ml-3 inline-block h-3 w-3 rounded ring-2 ring-gray-900" /> deze week
      </div>
      <Tip>{hover !== null ? `Week ${hover}: ${weeks[hover - 1].done} van ${weeks[hover - 1].total} lessen klaar (maand ${weeks[hover - 1].month})` : 'Wijs een week aan voor details.'}</Tip>
      <TableView caption="Jaaroverzicht" head={['Week', 'Maand', 'Klaar']} rows={weeks.map((w) => [w.week, w.month, `${w.done}/${w.total}`])} />
    </figure>
  );
}
