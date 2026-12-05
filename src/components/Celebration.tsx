import { Lumi } from './art/Lumi';

const COLORS = ['var(--c-primary)', 'var(--c-accent)', '#22c55e', '#ec4899', '#facc15'];

/** Rustige viering: Lumi juicht en wat confetti valt. Geen geluid, respecteert "minder animaties". */
export function Celebration({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="celebration relative overflow-hidden text-center">
      <div className="confetti" aria-hidden>
        {Array.from({ length: 18 }, (_, i) => (
          <span key={i} style={{ left: `${(i * 53) % 100}%`, background: COLORS[i % COLORS.length], animationDelay: `${(i % 6) * 0.12}s`, transform: `rotate(${i * 37}deg)` }} />
        ))}
      </div>
      <Lumi mood="juicht" size={110} className="mx-auto lumi-bounce" />
      <h2 className="display mt-2 text-3xl">{title}</h2>
      {children}
    </div>
  );
}
