// Visuele rekenhulp bij een vraag (Deel 4, rekenhulp door de ouder aangezet):
// getallenlijn, blokjes (tientallen en eenheden), tafels als groepjes,
// breukcirkel, klok- en geldkaart. Toont nooit het antwoord zelf.
import { useEffect } from 'react';
import type { Question } from '../domain/types';
import type { MathSupport } from '../domain/support';
import { noteSupport } from './store';

export interface Sum { a: number; op: '+' | '-' | '×' | ':'; b: number }

/** Eerste eenvoudige bewerking in een vraag ("37 + 25", "6 × 4", "24 : 6"). */
export function parseSum(prompt: string): Sum | null {
  const m = /(\d{1,3})\s*([+\-−–×x*:÷])\s*(\d{1,3})(?!\d)/.exec(prompt);
  if (!m) return null;
  const op = m[2] === '+' ? '+' : /[-−–]/.test(m[2]) ? '-' : /[×x*]/.test(m[2]) ? '×' : ':';
  return { a: Number(m[1]), op, b: Number(m[3]) };
}

/** Breuk in de vraag: "3/4", "een half", "een kwart". */
export function parseFraction(prompt: string): { n: number; d: number } | null {
  const m = /(\d{1,2})\s*\/\s*(\d{1,2})/.exec(prompt);
  if (m && Number(m[2]) > 0 && Number(m[2]) <= 12 && Number(m[1]) <= Number(m[2])) return { n: Number(m[1]), d: Number(m[2]) };
  if (/\b(half|helft)\b/i.test(prompt)) return { n: 1, d: 2 };
  if (/\bkwart\b/i.test(prompt)) return { n: 1, d: 4 };
  return null;
}

/** Welke hulpprenten passen bij deze vraag met deze instellingen? */
export function aidsFor(q: Question, m: MathSupport): ('getallenlijn' | 'blokjes' | 'tafel' | 'breuk' | 'klok' | 'geld')[] {
  if (q.subject !== 'rekenen') return [];
  const sum = parseSum(q.prompt);
  const out: ReturnType<typeof aidsFor> = [];
  if (m.numberLine && sum && (sum.op === '+' || sum.op === '-') && Math.max(sum.a, sum.a + sum.b) <= 100 && q.kind !== 'numberline') out.push('getallenlijn');
  if (m.blocks && sum && (sum.op === '+' || sum.op === '-') && sum.a <= 100 && sum.b <= 100) out.push('blokjes');
  if (m.timesTables && sum && (sum.op === '×' || sum.op === ':') && (sum.op === '×' ? sum.a <= 10 && sum.b <= 10 : sum.b <= 10 && sum.a <= 100)) out.push('tafel');
  if (m.fractions && parseFraction(q.prompt)) out.push('breuk');
  if (m.clock && (q.kind === 'clock' || /\b(klok|uur)\b/i.test(q.prompt))) out.push('klok');
  if (m.money && /€|euro|cent/i.test(q.prompt)) out.push('geld');
  return out;
}

function NumberLine({ a, op, b }: Sum) {
  const max = Math.min(100, Math.max(10, Math.ceil(Math.max(a, op === '+' ? a + b : a) / 10) * 10));
  const W = 320, x = (n: number) => 10 + (n / max) * (W - 20);
  const step = max <= 20 ? 1 : 10;
  return (
    <figure className="grid gap-1">
      <svg viewBox={`0 0 ${W} 70`} role="img" aria-label={`Getallenlijn van 0 tot ${max}. Je start bij ${a} en springt ${b} ${op === '+' ? 'vooruit' : 'achteruit'}.`}>
        <line x1={x(0)} y1="40" x2={x(max)} y2="40" stroke="var(--c-ink)" strokeWidth="2" />
        {Array.from({ length: max / step + 1 }, (_, i) => i * step).map((n) => (
          <g key={n}><line x1={x(n)} y1="34" x2={x(n)} y2="46" stroke="var(--c-ink)" /><text x={x(n)} y="62" fontSize="10" textAnchor="middle" fill="var(--c-ink)">{n}</text></g>
        ))}
        <circle cx={x(a)} cy="40" r="6" fill="var(--c-primary)" />
        <text x={x(a)} y="22" fontSize="12" textAnchor="middle" fontWeight="700" fill="var(--c-primary)">start {a}</text>
      </svg>
      <figcaption className="text-sm">Start bij {a}. Spring {b} {op === '+' ? 'naar rechts' : 'naar links'}.</figcaption>
    </figure>
  );
}

function Blocks({ n }: { n: number }) {
  const t = Math.floor(n / 10), e = n % 10;
  return (
    <div className="flex flex-wrap items-end gap-1" role="img" aria-label={`${n}: ${t} tientallen en ${e} eenheden`}>
      {Array.from({ length: t }, (_, i) => <span key={`t${i}`} className="inline-block h-14 w-3 rounded-sm bg-primary" aria-hidden />)}
      {Array.from({ length: e }, (_, i) => <span key={`e${i}`} className="inline-block h-3 w-3 rounded-sm bg-accent" aria-hidden />)}
      <span className="ml-2 font-bold">{n}</span>
    </div>
  );
}

function Groups({ a, op, b }: Sum) {
  const groups = op === '×' ? a : 0, size = op === '×' ? b : 0;
  if (op === ':') {
    return <p>Hoeveel groepjes van {b} passen in {a}? Tel in sprongen van {b}: {Array.from({ length: 4 }, (_, i) => (i + 1) * b).join(', ')}, …</p>;
  }
  return (
    <div className="flex flex-wrap gap-2" role="img" aria-label={`${groups} groepjes van ${size}`}>
      {Array.from({ length: groups }, (_, g) => (
        <span key={g} className="inline-flex flex-wrap gap-0.5 rounded-lg border-2 p-1" style={{ maxWidth: '5.5rem' }} aria-hidden>
          {Array.from({ length: size }, (_, k) => <span key={k} className="inline-block h-3 w-3 rounded-full bg-primary" />)}
        </span>
      ))}
    </div>
  );
}

function Pie({ n, d }: { n: number; d: number }) {
  const r = 34, c = 40;
  const slice = (i: number) => {
    const a0 = (i / d) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 1) / d) * 2 * Math.PI - Math.PI / 2;
    return `M${c},${c} L${c + r * Math.cos(a0)},${c + r * Math.sin(a0)} A${r},${r} 0 ${1 / d > 0.5 ? 1 : 0} 1 ${c + r * Math.cos(a1)},${c + r * Math.sin(a1)} Z`;
  };
  return (
    <svg viewBox="0 0 80 80" width="96" role="img" aria-label={`Cirkel in ${d} gelijke stukken, ${n} gekleurd`}>
      {d === 1 ? <circle cx={c} cy={c} r={r} fill="var(--c-primary)" /> : Array.from({ length: d }, (_, i) => <path key={i} d={slice(i)} fill={i < n ? 'var(--c-primary)' : 'var(--c-surface)'} stroke="var(--c-ink)" strokeWidth="1.5" />)}
    </svg>
  );
}

const COINS = ['1 c', '2 c', '5 c', '10 c', '20 c', '50 c', '€ 1', '€ 2'];

export function MathAids({ q, m }: { q: Question; m: MathSupport }) {
  const aids = aidsFor(q, m);
  const sum = parseSum(q.prompt);
  const frac = parseFraction(q.prompt);
  useEffect(() => { if (aids.length) noteSupport('rekenhulp'); }, [q.id, aids.length]);
  if (!aids.length) return null;
  return (
    <aside className="lv-aid" aria-label="Rekenhulp" data-testid="rekenhulp">
      <p className="font-bold">Rekenhulp</p>
      {aids.includes('getallenlijn') && sum && <NumberLine {...sum} />}
      {aids.includes('blokjes') && sum && <div className="grid gap-2"><Blocks n={sum.a} /><Blocks n={sum.b} /></div>}
      {aids.includes('tafel') && sum && <Groups {...sum} />}
      {aids.includes('breuk') && frac && <Pie {...frac} />}
      {aids.includes('klok') && <p>🕒 De kleine wijzer toont het uur. De grote wijzer toont de minuten. Bij de 6 is het half, bij de 3 kwart over, bij de 9 kwart voor.</p>}
      {aids.includes('geld') && (
        <div className="flex flex-wrap gap-2" aria-label="Munten in euro">
          {COINS.map((c) => <span key={c} className="grid h-12 w-12 place-items-center rounded-full border-2 bg-soft text-sm font-bold">{c}</span>)}
          <span className="self-center text-sm">100 cent = € 1</span>
        </div>
      )}
    </aside>
  );
}
