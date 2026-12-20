// <AvatarView>: de persoonlijke avatar overal in de app (dashboard, kaart,
// spelletjes, beloningen, kledingkast).
//
//   <AvatarView look={look} mode="auto" size={84} />                 // stilstaand portret (PNG uit 3D, of 2D)
//   <AvatarView look={look} framing="volledig" live interactive />    // live 3D: draaien, zoomen, animaties
//
// - mode 'auto' (standaard): 3D als WebGL werkt, het toestel het aankan en het
//   kind/de ouder niet voor 2D koos; anders de 2D-tekening (LookArt).
//   Onder geautomatiseerde tests (navigator.webdriver) altijd 2D, behalve met
//   ?avatar=3d in de adresbalk of localStorage 'lv-avatar-modus' = '3d'.
// - mode '2d' forceert de tekening, mode '3d' forceert 3D waar WebGL bestaat.
// - Stilstaand (zonder `live`): één gedeelde, onzichtbare renderer maakt een
//   PNG (stage.snapshotAvatar); er blijft geen WebGL-canvas open staan.
// - Three.js wordt pas geladen als 3D echt nodig is (aparte chunk).
// - Lukt 3D niet (fout, context kwijt), dan valt alles stil terug op 2D.
import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import type { AvatarAnimation, AvatarLook } from '../../domain/avatar';
import { LookArt } from '../art/AvatarArt';
import { useAppOptional } from '../../app/AppContext';
import type { AvatarControls } from './Avatar3DCanvas';
import type { AvatarStyle } from './styleList';
import { StyledFlat } from '../art/StyledFlat';
import { enqueueSnapshot } from './snapshotQueue';

export type AvatarMode = '3d' | '2d' | 'auto';
export type AvatarFraming = 'portret' | 'volledig';

/** Keuze van dit toestel (net als bij de kaart). */
export const AVATAR_MODE_KEY = 'lv-avatar-modus';

export function storedAvatarMode(): '3d' | '2d' | null {
  try {
    const v = localStorage.getItem(AVATAR_MODE_KEY);
    return v === '3d' || v === '2d' ? v : null;
  } catch {
    return null;
  }
}

export function setStoredAvatarMode(m: '3d' | '2d' | null) {
  try { if (m) localStorage.setItem(AVATAR_MODE_KEY, m); else localStorage.removeItem(AVATAR_MODE_KEY); } catch { /* geen opslag */ }
  window.dispatchEvent(new Event('lv-avatar-modus'));
}

let webglOk: boolean | undefined;
/** Kan dit toestel WebGL tonen (en heeft het genoeg geheugen)? Eén keer getest. */
export function supportsAvatar3D(): boolean {
  if (webglOk !== undefined) return webglOk;
  if (typeof window === 'undefined' || typeof document === 'undefined') return (webglOk = false);
  const mem = (navigator as { deviceMemory?: number }).deviceMemory;
  if (mem !== undefined && mem < 2) return (webglOk = false);
  try {
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    webglOk = !!gl;
    (gl?.getExtension('WEBGL_lose_context') as { loseContext(): void } | null)?.loseContext();
  } catch {
    webglOk = false;
  }
  return webglOk;
}

/**
 * Upgrade dec 2026: lichte modus vanzelf op trage toestellen of bij "minder
 * bewegingen" van het toestel. Enkel in de automatische stand: wie zelf 3D
 * kiest in de kledingkast, krijgt 3D (als WebGL werkt).
 */
export function prefersLightAvatar(): boolean {
  if (typeof navigator === 'undefined') return false;
  const mem = (navigator as { deviceMemory?: number }).deviceMemory;
  if (mem !== undefined && mem <= 2) return true;
  if (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 2) return true;
  try { if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return true; } catch { /* */ }
  return false;
}

/** Wordt de avatar in 3D getoond voor deze modus? (zie uitleg bovenaan) */
export function wants3D(mode: AvatarMode): boolean {
  if (mode === '2d') return false;
  let forced: string | null = null;
  try { forced = new URLSearchParams(location.search).get('avatar'); } catch { /* geen location */ }
  if (forced === '2d') return false;
  if (forced === '3d') return supportsAvatar3D();
  if (mode === '3d') return supportsAvatar3D();
  const stored = storedAvatarMode();
  if (stored === '2d') return false;
  if (stored !== '3d' && typeof navigator !== 'undefined' && navigator.webdriver) return false;
  if (stored !== '3d' && prefersLightAvatar()) return false;
  return supportsAvatar3D();
}

/** Volgt de keuze 3D/2D, ook als die elders (kledingkast) verandert. */
export function useWants3D(mode: AvatarMode): boolean {
  const [v, setV] = useState(() => wants3D(mode));
  useEffect(() => {
    const on = () => setV(wants3D(mode));
    on();
    window.addEventListener('lv-avatar-modus', on);
    return () => window.removeEventListener('lv-avatar-modus', on);
  }, [mode]);
  return v;
}

/** "Minder bewegingen": instelling van het kind of van het toestel. */
export function useReducedMotion(explicit?: boolean): boolean {
  const app = useAppOptional();
  const [media, setMedia] = useState(() => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const q = matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setMedia(q.matches);
    q.addEventListener?.('change', on);
    return () => q.removeEventListener?.('change', on);
  }, []);
  return explicit ?? (media || !!app?.child?.a11y.reducedMotion);
}

const Avatar3DCanvas = lazy(() => import('./Avatar3DCanvas'));

class Fallback extends Component<{ fallback: ReactNode; children: ReactNode; onError?: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError?.(); }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export interface AvatarViewProps {
  look: AvatarLook;
  mode?: AvatarMode;
  framing?: AvatarFraming;
  /** Breedte en hoogte in px (stilstaand). Live: vult de ouder, tenzij size gegeven is. */
  size?: number;
  /** Live 3D-canvas (nodig voor draaien, zoomen en animaties). */
  live?: boolean;
  interactive?: boolean;
  sparkles?: boolean;
  animation?: { name: AvatarAnimation; key: number } | null;
  reducedMotion?: boolean;
  /** Ronde achtergrond bij een portret. */
  round?: boolean;
  label?: string;
  className?: string;
  onControls?: (c: AvatarControls | null) => void;
  /** Meldt welke weergave echt gebruikt wordt (bv. om 3D-knoppen te verbergen). */
  onRender?: (kind: '3d' | '2d') => void;
  /**
   * Herontwerp 13/12: avatarstijl. Niet gegeven = de stijl die het actieve kind
   * zelf koos (child.avatar.style); null = altijd de klassieke figuur.
   */
  styleId?: AvatarStyle | null;
}

export function AvatarView({ look, mode = 'auto', framing = 'portret', size, live = false, interactive = false, sparkles = false, animation = null, reducedMotion, round = true, label = 'Avatar', className, onControls, onRender, styleId }: AvatarViewProps) {
  const app = useAppOptional();
  const style = styleId === undefined ? app?.child?.avatar.style : styleId ?? undefined;
  const use3D = useWants3D(mode);
  const rm = useReducedMotion(reducedMotion);
  const [failed, setFailed] = useState(false);
  const three = use3D && !failed;
  useEffect(() => { onRender?.(three ? '3d' : '2d'); }, [three, onRender]);
  const px = size ?? 96;
  const Flat = ({ sz, lbl }: { sz: number; lbl?: string }) => (style ? <StyledFlat look={look} styleId={style} size={sz} framing={framing} round={round && framing === 'portret'} label={lbl} /> : <LookArt look={look} size={sz} framing={framing} round={round} label={lbl} />);
  const flat = <Flat sz={px} lbl={label} />;

  if (!three) {
    if (live && !size) return <div className={className ?? 'grid h-full w-full place-items-center'} role="img" aria-label={label}><div className="h-full w-full [&>svg]:h-full [&>svg]:w-full" aria-hidden><Flat sz={px} /></div></div>;
    return flat;
  }
  if (live) {
    const flatLive = <div className="grid h-full w-full place-items-center [&>svg]:h-full [&>svg]:w-full" aria-hidden><Flat sz={px} /></div>;
    return (
      <div role="img" aria-label={label} className={className ?? 'h-full w-full'} style={size ? { width: size, height: size } : undefined}>
        <Fallback fallback={flatLive} onError={() => setFailed(true)}>
          <Suspense fallback={flatLive}>
            <Avatar3DCanvas look={look} styleId={style} month={new Date().getMonth()} framing={framing === 'portret' ? 'portret' : 'volledig'} animation={animation} reducedMotion={rm} interactive={interactive} sparkles={sparkles && !rm} onControls={onControls} onFail={() => setFailed(true)} />
          </Suspense>
        </Fallback>
      </div>
    );
  }
  return <Snapshot look={look} styleId={style} size={px} framing={framing} round={round} label={label} flat={flat} onFail={() => setFailed(true)} />;
}

/** Stilstaande 3D-avatar als afbeelding. Tot die klaar is: de 2D-tekening. */
function Snapshot({ look, styleId, size, framing, round, label, flat, onFail }: { look: AvatarLook; styleId?: AvatarStyle; size: number; framing: AvatarFraming; round: boolean; label: string; flat: ReactNode; onFail: () => void }) {
  const [url, setUrl] = useState<string | null>(null);
  const key = JSON.stringify(look);
  useEffect(() => {
    let alive = true;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    import('./stage')
      .then((m) => enqueueSnapshot(() => {
        if (!alive) return;
        try {
          const u = styleId ? m.snapshotStyled(look, styleId, size * dpr, framing === 'portret' ? 'portret' : 'volledig', 0, new Date().getMonth()) : m.snapshotAvatar(look, size * dpr, framing);
          if (alive) setUrl(u);
        } catch {
          if (alive) onFail();
        }
      }))
      .catch(() => alive && onFail());
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, size, framing, styleId]);
  if (!url) return <>{flat}</>;
  return (
    <span className="relative inline-grid shrink-0 place-items-center overflow-hidden" style={{ width: size, height: size, borderRadius: round && framing === 'portret' ? '50%' : undefined, background: round && framing === 'portret' ? 'radial-gradient(circle at 50% 35%, #fffaf3, var(--c-soft) 70%)' : undefined }}>
      <img src={url} alt={label} width={size} height={size} draggable={false} className="block h-full w-full" />
    </span>
  );
}
