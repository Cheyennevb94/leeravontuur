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
  // ?kaart=3d of ?kaart=2d (handig voor screenshots en tests) wint van alles.
  try {
    const q = new URLSearchParams(location.search).get('kaart');
    if (q === '2d') return '2d';
    if (q === '3d') return supports3D() ? '3d' : '2d';
  } catch { /* geen location */ }
  try {
    const v = localStorage.getItem(MAP_MODE_KEY);
    if (v === '2d' || v === '3d') return v === '3d' && !supports3D() ? '2d' : v;
  } catch { /* geen opslag */ }
  // Geautomatiseerde tests houden de vertrouwde 2D-kaart, tenzij ze 3D kiezen.
  if (typeof navigator !== 'undefined' && navigator.webdriver) return '2d';
  return supports3D() ? '3d' : '2d';
}

// ---------------------------------------------------------------------------
// 7.0 fase 8: twaalf 3D-werelden. Alles hieronder is pure rekenlogica
// (zonder Three.js), zodat de hoofdbundel klein blijft en alles testbaar is.
// ---------------------------------------------------------------------------

export interface Pt { x: number; z: number }

/** Straal van het bovenvlak van elk eiland (wereldeenheden). */
export const ISLAND_RADIUS = 7.6;
/** Plaats van de eindmissie (kasteel, schatkist ...): achteraan in het midden. */
export const FINALE_SPOT: Pt = { x: 0, z: -4.9 };
/** Waar het pad eindigt en de avatar stopt: vlak voor de eindmissie. */
export const FINALE_DOOR: Pt = { x: 0, z: -3.35 };

/**
 * Leerpad van voor naar achter, zigzag links-rechts. Zo staan de weeklabels
 * op het scherm zowel naast als boven elkaar en botsen ze niet.
 * Werkt voor 1 tot 6 weken (een maand heeft er 4 of 5).
 */
export function trailLayout(n: number): Pt[] {
  if (n <= 0) return [];
  if (n === 1) return [{ x: 0, z: 1.6 }];
  const zFront = 4.6;
  const zBack = -1.9;
  const amp = n === 2 ? 2.2 : 2.8;
  return Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    const side = i % 2 === 0 ? -1 : 1;
    // naar achteren toe iets smaller, zodat het pad netjes naar de eindmissie loopt
    const x = side * amp * (1 - t * 0.25);
    const z = zFront - t * (zFront - zBack);
    return { x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100 };
  });
}

/** Kortste afstand van een punt tot een open polyline. */
export function distToPolyline(p: Pt, line: Pt[]): number {
  if (line.length === 0) return Infinity;
  if (line.length === 1) return Math.hypot(p.x - line[0].x, p.z - line[0].z);
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i];
    const dx = b.x - a.x, dz = b.z - a.z;
    const len2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / len2));
    best = Math.min(best, Math.hypot(p.x - (a.x + t * dx), p.z - (a.z + t * dz)));
  }
  return best;
}

/** Deterministische toevalsgenerator (mulberry32): elke wereld ziet er altijd hetzelfde uit. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Vrije plekken voor decor: niet op het pad, niet op de eindmissie en niet
 * op elkaar. Geeft hoogstens `count` punten terug.
 */
export function scatter(opts: { count: number; seed: number; trail: Pt[]; taken?: (Pt & { r: number })[]; minR?: number; maxR?: number; clearance?: number; spacing?: number }): Pt[] {
  const { count, seed, trail } = opts;
  const minR = opts.minR ?? 0;
  const maxR = opts.maxR ?? ISLAND_RADIUS - 0.7;
  const clearance = opts.clearance ?? 1.35;
  const spacing = opts.spacing ?? 0.9;
  const taken = opts.taken ?? [];
  const rnd = seeded(seed);
  const line = [...trail, FINALE_DOOR, FINALE_SPOT];
  const out: Pt[] = [];
  for (let tries = 0; tries < count * 40 && out.length < count; tries++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(minR * minR + rnd() * (maxR * maxR - minR * minR));
    const p = { x: Math.cos(a) * r, z: Math.sin(a) * r };
    if (distToPolyline(p, line) < clearance) continue;
    if (Math.hypot(p.x - FINALE_SPOT.x, p.z - FINALE_SPOT.z) < 2.2) continue;
    if (taken.some((t) => Math.hypot(p.x - t.x, p.z - t.z) < t.r)) continue;
    if (out.some((o) => Math.hypot(p.x - o.x, p.z - o.z) < spacing)) continue;
    out.push({ x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100 });
  }
  return out;
}

export type MissionKind = 'les' | 'herhaling' | 'bonus';
export interface Mission { kind: MissionKind; title: string; text: string }

/** Soort missie per leerlocatie. Eerdere weken blijven altijd open. */
export function missionFor(s: StoneInfo, now: number): Mission {
  if (s.holiday) return { kind: 'bonus', title: 'Bonusmissie', text: 'Vakantie: oefenen mag, het hoeft niet.' };
  if (s.state === 'done') return { kind: 'herhaling', title: 'Herhaalmissie', text: 'Klaar! Speel nog eens voor de fun.' };
  if (s.week < now) return { kind: 'herhaling', title: 'Herhaalmissie', text: 'Deze week kan je nog altijd oefenen.' };
  if (s.week === now) return { kind: 'les', title: 'Missie van deze week', text: 'Hier ben je nu. Kom, we gaan!' };
  return { kind: 'les', title: 'Nieuwe missie', text: 'Je mag al eens kijken wat komt.' };
}

export interface LabelBox { id: string; x: number; y: number; w: number; h: number }

/**
 * Labels mogen nooit over elkaar liggen. Elk label staat gecentreerd boven zijn
 * ankerpunt (x, y = onderkant). Botsen twee labels, dan schuift het achterste
 * (hoogste op het scherm) omhoog. Daarna blijft alles binnen het beeld.
 * Geeft de linkerbovenhoek van elk label terug.
 */
export function declutterLabels(items: LabelBox[], view: { w: number; h: number; minTop?: number }, gap = 4): { id: string; left: number; top: number }[] {
  const boxes = items.map((it) => ({
    id: it.id,
    left: Math.max(2, Math.min(view.w - it.w - 2, it.x - it.w / 2)),
    top: it.y - it.h,
    w: it.w,
    h: it.h
  }));
  // van onder (voor) naar boven (achter)
  const order = boxes.map((_, i) => i).sort((a, b) => boxes[b].top - boxes[a].top);
  const placed: typeof boxes = [];
  for (const i of order) {
    const b = boxes[i];
    for (let guard = 0; guard < 50; guard++) {
      const hit = placed.find((p) => b.left < p.left + p.w + gap && p.left < b.left + b.w + gap && b.top < p.top + p.h + gap && p.top < b.top + b.h + gap);
      if (!hit) break;
      b.top = hit.top - b.h - gap;
    }
    placed.push(b);
  }
  // Te hoog geduwd? Dan alles samen terug naar beneden (volgorde blijft).
  const floor = view.minTop ?? 2;
  const minTop = Math.min(...boxes.map((b) => b.top), floor);
  if (minTop < floor) for (const b of boxes) b.top += floor - minTop;
  return boxes.map((b) => ({ id: b.id, left: Math.round(b.left), top: Math.round(b.top) }));
}

export function boxesOverlap(a: { left: number; top: number; w: number; h: number }, b: { left: number; top: number; w: number; h: number }): boolean {
  return a.left < b.left + b.w && b.left < a.left + a.w && a.top < b.top + b.h && b.top < a.top + a.h;
}

export const MAP_SOUND_KEY = 'lv-kaart-geluid';
/** Geluid op de kaart staat standaard uit. */
export function initialMapSound(): boolean {
  try { return localStorage.getItem(MAP_SOUND_KEY) === 'aan'; } catch { return false; }
}
