// Elke maandwereld is een apart stukje code dat pas geladen wordt als het
// kind die maand opent (dynamic import → eigen chunk per wereld).
import type { ThemeBuilder } from './types';

type Loader = () => Promise<{ default: ThemeBuilder }>;

export const WORLD_LOADERS: Record<string, Loader> = {
  leerbos: () => import('./leerbos'),
  drakenland: () => import('./drakenland'),
  dinowereld: () => import('./dinowereld'),
  sneeuwrijk: () => import('./sneeuwrijk'),
  ruimte: () => import('./ruimte'),
  kasteel: () => import('./kasteel'),
  safari: () => import('./safari'),
  onderwater: () => import('./onderwater'),
  wolkenrijk: () => import('./wolkenrijk'),
  kampioenen: () => import('./kampioenen'),
  schateiland: () => import('./schateiland'),
  vakantie: () => import('./vakantie')
};

const cache = new Map<string, Promise<ThemeBuilder>>();

export function loadWorld(id: string): Promise<ThemeBuilder> {
  let p = cache.get(id);
  if (!p) {
    const loader = WORLD_LOADERS[id] ?? WORLD_LOADERS.leerbos;
    p = loader().then((m) => m.default);
    p.catch(() => cache.delete(id));
    cache.set(id, p);
  }
  return p;
}

/** Een buurwereld alvast op de achtergrond laden (vorige/volgende maand). */
export function prefetchWorld(id: string) {
  const idle = (window as unknown as { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback;
  const go = () => { void loadWorld(id).catch(() => {}); };
  if (idle) idle(go); else setTimeout(go, 400);
}
