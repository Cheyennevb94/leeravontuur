// Gestileerde avatar (herontwerp 13/12) als stilstaande afbeelding of live 3D.
// Valt stil terug op de 2D-tekening als WebGL niet lukt.
import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import type { AvatarAnimation, AvatarLook } from '../../domain/avatar';
import { LookArt } from '../art/AvatarArt';
import type { AvatarStyle } from './styleList';
import { supportsAvatar3D, useReducedMotion } from './AvatarView';
import type { AvatarControls } from './Avatar3DCanvas';
import { enqueueSnapshot } from './snapshotQueue';

const Avatar3DCanvas = lazy(() => import('./Avatar3DCanvas'));

class Catch extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export function StyledShot({ look, styleId, size, framing = 'volledig', yaw = 0, label, month }: { look: AvatarLook; styleId: AvatarStyle; size: number; framing?: 'volledig' | 'portret'; yaw?: number; label: string; month?: number }) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const key = JSON.stringify(look);
  useEffect(() => {
    let alive = true;
    if (!supportsAvatar3D()) { setFailed(true); return; }
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    import('./stage')
      .then((m) => enqueueSnapshot(() => {
        if (!alive) return;
        try { setUrl(m.snapshotStyled(look, styleId, size * dpr, framing, yaw, month)); } catch { setFailed(true); }
      }))
      .catch(() => alive && setFailed(true));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, styleId, size, framing, yaw, month]);
  if (failed) return <LookArt look={look} size={size} framing={framing} round={framing === 'portret'} label={label} />;
  if (!url) return <span className="inline-block shrink-0 animate-pulse rounded-2xl bg-[var(--c-soft)]" style={{ width: size, height: size }} role="img" aria-label={`${label} (wordt getekend)`} />;
  return <img src={url} alt={label} width={size} height={size} draggable={false} className="block shrink-0" style={{ width: size, height: size }} data-testid={`stijl-${styleId}`} />;
}

export function StyledLive({ look, styleId, animation, label, onControls, month }: { look: AvatarLook; styleId: AvatarStyle; animation?: { name: AvatarAnimation; key: number } | null; label: string; onControls?: (c: AvatarControls | null) => void; month?: number }) {
  const rm = useReducedMotion();
  const [ok] = useState(() => supportsAvatar3D());
  const flat = <div className="grid h-full w-full place-items-center [&>svg]:h-full [&>svg]:w-full" aria-hidden><LookArt look={look} size={220} framing="volledig" round={false} /></div>;
  return (
    <div role="img" aria-label={label} className="h-full w-full">
      {ok ? (
        <Catch fallback={flat}>
          <Suspense fallback={flat}>
            <Avatar3DCanvas look={look} styleId={styleId} month={month} framing="volledig" animation={animation} reducedMotion={rm} interactive onControls={onControls} />
          </Suspense>
        </Catch>
      ) : flat}
    </div>
  );
}
