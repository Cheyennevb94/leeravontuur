import { Lumi } from './art/Lumi';
import { useAppOptional } from '../app/AppContext';
import { lookOf } from '../domain/avatar';
import { AvatarView } from './avatar3d/AvatarView';

const COLORS = ['var(--c-primary)', 'var(--c-accent)', '#22c55e', '#ec4899', '#facc15', '#38bdf8'];
const SHAPES = ['strook', 'rond', 'ster'] as const;
const CHEER = { name: 'juichen' as const, key: 1 };

/** Deterministische spreiding (geen Math.random: zelfde beeld bij elke viering, voorspelbaar). */
const PIECES = Array.from({ length: 28 }, (_, i) => ({
  left: (i * 37 + 11) % 100,
  delay: ((i * 7) % 10) * 0.09,
  dur: 1.9 + ((i * 13) % 7) * 0.12,
  drift: ((i * 29) % 9) - 4,
  spin: (i % 2 ? 1 : -1) * (360 + ((i * 53) % 360)),
  color: COLORS[i % COLORS.length],
  shape: SHAPES[i % SHAPES.length]
}));
const SPARKS = Array.from({ length: 8 }, (_, i) => i * 45);

/**
 * Viering: de eigen avatar juicht samen met Lumi, een sterrenkrans springt open en confetti dwarrelt.
 * Geen geluid. Bij "minder animaties" (of prefers-reduced-motion) enkel de stilstaande juichpose met lichtkrans.
 */
export function Celebration({ title, children }: { title: string; children?: React.ReactNode }) {
  const child = useAppOptional()?.child;
  const look = child ? lookOf(child.avatar) : undefined;
  return (
    <div className="celebration relative overflow-hidden text-center">
      <div className="confetti" aria-hidden>
        {PIECES.map((p, i) => (
          <span
            key={i}
            data-shape={p.shape}
            style={{ left: `${p.left}%`, background: p.color, animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s`, '--drift': `${p.drift}rem`, '--spin': `${p.spin}deg` } as React.CSSProperties}
          />
        ))}
      </div>
      <div className="celebration-stage relative mx-auto">
        <div className="celebration-halo" aria-hidden />
        <div className="celebration-sparks" aria-hidden>
          {SPARKS.map((deg, i) => <span key={deg} style={{ '--a': `${deg}deg`, animationDelay: `${0.1 + (i % 4) * 0.05}s` } as React.CSSProperties} />)}
        </div>
        {look ? (
          <div className="relative flex items-end justify-center gap-1">
            <div className="h-44 w-40">
              <AvatarView look={look} framing="volledig" live size={160} animation={CHEER} sparkles label={`${child!.name} juicht`} round={false} />
            </div>
            <Lumi mood="juicht" size={80} className="lumi-bounce mb-2" />
          </div>
        ) : (
          <Lumi mood="juicht" size={110} className="relative mx-auto lumi-bounce" />
        )}
      </div>
      <h2 className="display celebration-title mt-2 text-3xl">{title}</h2>
      {children}
    </div>
  );
}
