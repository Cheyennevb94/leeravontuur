import { Minus, Plus } from 'lucide-react';

export function ClockFace({ h, m, size = 200 }: { h: number; m: number; size?: number }) {
  const hourAngle = ((h % 12) + m / 60) * 30;
  const minAngle = m * 6;
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" role="img" aria-label={`Klok: kleine wijzer bij ${h}, grote wijzer op ${m === 0 ? 12 : m / 5}`}>
      <circle cx="100" cy="100" r="94" fill="var(--c-surface)" stroke="var(--c-ink)" strokeWidth="5" />
      {Array.from({ length: 60 }, (_, i) => {
        const a = (i * 6 * Math.PI) / 180;
        const r1 = i % 5 === 0 ? 80 : 86;
        return <line key={i} x1={100 + r1 * Math.sin(a)} y1={100 - r1 * Math.cos(a)} x2={100 + 90 * Math.sin(a)} y2={100 - 90 * Math.cos(a)} stroke="var(--c-ink)" strokeWidth={i % 5 === 0 ? 3 : 1} />;
      })}
      {Array.from({ length: 12 }, (_, i) => {
        const n = i + 1;
        const a = (n * 30 * Math.PI) / 180;
        return (
          <text key={n} x={100 + 66 * Math.sin(a)} y={100 - 66 * Math.cos(a) + 7} textAnchor="middle" fontSize="20" fontWeight="700" fill="var(--c-ink)">
            {n}
          </text>
        );
      })}
      <line x1="100" y1="100" x2={100 + 45 * Math.sin((hourAngle * Math.PI) / 180)} y2={100 - 45 * Math.cos((hourAngle * Math.PI) / 180)} stroke="var(--c-ink)" strokeWidth="9" strokeLinecap="round" />
      <line x1="100" y1="100" x2={100 + 72 * Math.sin((minAngle * Math.PI) / 180)} y2={100 - 72 * Math.cos((minAngle * Math.PI) / 180)} stroke="var(--c-primary)" strokeWidth="5" strokeLinecap="round" />
      <circle cx="100" cy="100" r="7" fill="var(--c-accent)" />
    </svg>
  );
}

/** Klok instellen met knoppen: toegankelijk alternatief voor slepen. */
export function ClockSetter({ value, onChange }: { value: { h: number; m: number }; onChange: (v: { h: number; m: number }) => void }) {
  const setH = (d: number) => onChange({ ...value, h: ((value.h - 1 + d + 12) % 12) + 1 });
  const setM = (d: number) => onChange({ ...value, m: (value.m + d + 60) % 60 });
  return (
    <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
      <ClockFace h={value.h} m={value.m} />
      <div className="grid gap-3">
        <fieldset className="flex items-center gap-2">
          <legend className="sr-only">Uur</legend>
          <button type="button" className="btn btn-soft" aria-label="Kleine wijzer terug" onClick={() => setH(-1)}><Minus aria-hidden /></button>
          <span className="w-28 text-center font-bold">Uur: {value.h}</span>
          <button type="button" className="btn btn-soft" aria-label="Kleine wijzer verder" onClick={() => setH(1)}><Plus aria-hidden /></button>
        </fieldset>
        <fieldset className="flex items-center gap-2">
          <legend className="sr-only">Minuten</legend>
          <button type="button" className="btn btn-soft" aria-label="Grote wijzer 5 minuten terug" onClick={() => setM(-5)}><Minus aria-hidden /></button>
          <span className="w-28 text-center font-bold">Min: {value.m}</span>
          <button type="button" className="btn btn-soft" aria-label="Grote wijzer 5 minuten verder" onClick={() => setM(5)}><Plus aria-hidden /></button>
        </fieldset>
      </div>
    </div>
  );
}
