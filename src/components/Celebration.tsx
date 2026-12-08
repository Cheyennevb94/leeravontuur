import { Lumi } from './art/Lumi';
import { useAppOptional } from '../app/AppContext';
import { lookOf } from '../domain/avatar';
import { AvatarView } from './avatar3d/AvatarView';

const COLORS = ['var(--c-primary)', 'var(--c-accent)', '#22c55e', '#ec4899', '#facc15'];
const CHEER = { name: 'juichen' as const, key: 1 };

/**
 * Rustige viering: de eigen avatar juicht samen met Lumi en wat confetti valt.
 * Geen geluid, respecteert "minder animaties" (dan een stilstaande juichpose).
 */
export function Celebration({ title, children }: { title: string; children?: React.ReactNode }) {
  const child = useAppOptional()?.child;
  const look = child ? lookOf(child.avatar) : undefined;
  return (
    <div className="celebration relative overflow-hidden text-center">
      <div className="confetti" aria-hidden>
        {Array.from({ length: 18 }, (_, i) => (
          <span key={i} style={{ left: `${(i * 53) % 100}%`, background: COLORS[i % COLORS.length], animationDelay: `${(i % 6) * 0.12}s`, transform: `rotate(${i * 37}deg)` }} />
        ))}
      </div>
      {look ? (
        <div className="relative mx-auto flex items-end justify-center gap-1">
          <div className="h-44 w-40">
            <AvatarView look={look} framing="volledig" live size={160} animation={CHEER} sparkles label={`${child!.name} juicht`} round={false} />
          </div>
          <Lumi mood="juicht" size={80} className="lumi-bounce mb-2" />
        </div>
      ) : (
        <Lumi mood="juicht" size={110} className="mx-auto lumi-bounce" />
      )}
      <h2 className="display mt-2 text-3xl">{title}</h2>
      {children}
    </div>
  );
}
