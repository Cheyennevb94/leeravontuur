// Pure hulpfuncties voor de 3D-kaart (testbaar zonder WebGL).

export type StoneState = 'done' | 'now' | 'busy' | 'todo';
export interface StoneInfo { week: number; state: StoneState; isNow: boolean; holiday: boolean }

/** Kronkelpad over het eiland: van links-achter naar rechts-voor, binnen straal 5,6. */
export function islandLayout(n: number): { x: number; z: number }[] {
  if (n <= 0) return [];
  if (n === 1) return [{ x: 0, z: 0 }];
  return Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1); // 0..1
    const z = -4.2 + t * 8.4;
    const x = Math.sin(t * Math.PI * 1.6 - 0.4) * 3.6;
    return { x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100 };
  });
}

/** Kleur per toestand. Betekenis staat ook altijd in tekst onder de kaart. */
export function stoneColor(state: StoneState, accent: string): string {
  switch (state) {
    case 'done': return '#e9b949';
    case 'now': return accent;
    case 'busy': return '#9cc5a1';
    default: return '#f2efe8';
  }
}

/** Kan dit toestel 3D aan? Zonder WebGL of met heel weinig geheugen: 2D-kaart. */
export function supports3D(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  const mem = (navigator as { deviceMemory?: number }).deviceMemory;
  if (mem !== undefined && mem < 2) return false;
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export const MAP_MODE_KEY = 'lv-kaart-modus';
export type MapMode = '3d' | '2d';
/** Standaard 3D waar het kan; de keuze van het kind/de ouder wordt onthouden. */
export function initialMapMode(): MapMode {
  try {
    const v = localStorage.getItem(MAP_MODE_KEY);
    if (v === '2d' || v === '3d') return v === '3d' && !supports3D() ? '2d' : v;
  } catch { /* geen opslag */ }
  // Geautomatiseerde tests houden de vertrouwde 2D-kaart, tenzij ze 3D kiezen.
  if (typeof navigator !== 'undefined' && navigator.webdriver) return '2d';
  return supports3D() ? '3d' : '2d';
}
