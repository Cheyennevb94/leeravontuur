// Gedeelde opbouw voor alle maandwerelden: eiland, wolken, vrije plekken,
// animaties en tikbare dieren. Een wereldbestand vult dit aan met eigen decor.
import * as THREE from 'three';
import { Kit } from '../props/kit';
import { floatingRocks, island, pathPebbles, type IslandOpts } from '../props/terrain';
import { cloudRing, tickClouds } from '../props/sky';
import { tickFlow, type Flow } from '../props/water';
import { FINALE_DOOR, FINALE_SPOT, ISLAND_RADIUS, scatter, seeded, type Pt } from '../layout';
import type { Interactive, ThemeCtx, WorldTheme } from './types';
import type { SfxName } from '../sound';

export interface BaseOpts {
  island: Omit<IslandOpts, 'radius' | 'seed'>;
  pebbles?: string;
  clouds?: { count: number; y: number; color?: string; size?: number; radius?: number };
  floating?: number;
}

export type Tick = (t: number, dt: number) => void;

export function begin(ctx: ThemeCtx, o: BaseOpts) {
  const root = new THREE.Group();
  root.name = 'wereld';
  const kit = new Kit();
  const rnd = seeded(ctx.seed);
  const ticks: Tick[] = [];
  const flows: Flow[] = [];
  const interactives: Interactive[] = [];
  const taken: (Pt & { r: number })[] = [{ ...FINALE_SPOT, r: 2.4 }];
  const isl: IslandOpts = { radius: ISLAND_RADIUS, seed: ctx.seed, ...o.island };
  island(kit, isl);
  if (o.pebbles) pathPebbles(kit, [...ctx.trail, FINALE_DOOR], o.pebbles, rnd);
  if ((o.floating ?? 5) > 0 && isl.style !== 'sea') {
    const fr = floatingRocks(isl, o.floating ?? 5);
    root.add(fr);
    fr.children.forEach((m) => { m.userData.baseY = m.position.y; });
    ticks.push((t) => fr.children.forEach((m) => { m.position.y = m.userData.baseY + Math.sin(t * 0.8 + m.userData.bob) * 0.18; }));
  }
  if (o.clouds && o.clouds.count > 0) {
    const cl = cloudRing(ctx.seed + 5, o.clouds.count, o.clouds.radius ?? ISLAND_RADIUS + 4, o.clouds.y, o.clouds.color, o.clouds.size);
    root.add(cl);
    ticks.push((_t, dt) => tickClouds(cl, dt));
  }

  const api = {
    root, kit, rnd, taken,
    reserve(x: number, z: number, r: number) { taken.push({ x, z, r }); },
    /** Vrije plekken voor decor (niet op pad, eindmissie of gereserveerde plekken). */
    spots(count: number, opts: { minR?: number; maxR?: number; clearance?: number; spacing?: number; seed?: number } = {}): Pt[] {
      const pts = scatter({ count, seed: ctx.seed + (opts.seed ?? count * 13), trail: ctx.trail, taken, ...opts });
      for (const p of pts) taken.push({ ...p, r: (opts.spacing ?? 0.9) * 0.8 });
      return pts;
    },
    /** Lijn (rivier, hek) als reeks bezette cirkels. */
    reserveLine(points: [number, number][], r: number) {
      for (let i = 1; i < points.length; i++) {
        const [ax, az] = points[i - 1], [bx, bz] = points[i];
        const n = Math.ceil(Math.hypot(bx - ax, bz - az) / (r * 0.8));
        for (let j = 0; j <= n; j++) taken.push({ x: ax + (bx - ax) * j / n, z: az + (bz - az) * j / n, r });
      }
    },
    tick(fn: Tick) { ticks.push(fn); },
    flow(f: Flow) { flows.push(f); return f; },
    /** Zet een object op de kaart; met `tap` kan een kind het aantikken. */
    place<T extends THREE.Object3D>(obj: T, x: number, y: number, z: number, rotY = 0, scale = 1, tap?: { sound?: SfxName; react?: (t: number) => void }): T {
      obj.position.set(x, y, z);
      obj.rotation.y = rotY;
      obj.scale.multiplyScalar(scale);
      root.add(obj);
      if (tap) interactives.push({ obj, sound: tap.sound, react: tap.react });
      return obj;
    },
    done(rest: Omit<WorldTheme, 'root' | 'tick' | 'interactives'> & { tick?: Tick }): WorldTheme {
      if (!kit.empty) root.add(kit.build('decor'));
      const own = rest.tick;
      return {
        ...rest,
        root,
        interactives,
        tick: (t, dt) => {
          for (const f of flows) tickFlow(f, dt);
          for (const fn of ticks) fn(t, dt);
          own?.(t, dt);
        }
      };
    }
  };
  return api;
}

/**
 * Mag hier iets hoogs staan (boom, toren)? Vooraan, tussen camera en pad,
 * houden we het laag zodat de leerlocaties zichtbaar blijven.
 */
export function tallOk(p: Pt): boolean {
  return p.z < 2.2 || Math.abs(p.x) > 4.9;
}

/** Laat een dier in een cirkel vliegen/zwemmen (kijkt in de bewegingsrichting). */
export function orbit(obj: THREE.Object3D, t: number, o: { r: number; y: number; speed: number; cx?: number; cz?: number; bob?: number; phase?: number }) {
  const a = t * o.speed + (o.phase ?? 0);
  obj.position.set((o.cx ?? 0) + Math.cos(a) * o.r, o.y + Math.sin(t * 1.7 + (o.phase ?? 0)) * (o.bob ?? 0.2), (o.cz ?? 0) + Math.sin(a) * o.r);
  obj.rotation.y = o.speed > 0 ? -a : Math.PI - a;
}

/**
 * Zoals orbit, maar heen en weer langs de achterkant en de zijkanten van het
 * eiland: grote dingen (ballon, schotel, draak) komen nooit voor het pad.
 */
export function drift(obj: THREE.Object3D, t: number, o: { r: number; y: number; speed: number; bob?: number; phase?: number }) {
  const u = t * o.speed + (o.phase ?? 0);
  const a = Math.PI * 0.95 + (0.5 + 0.5 * Math.sin(u)) * Math.PI * 1.1;
  obj.position.set(Math.cos(a) * o.r, o.y + Math.sin(t * 1.3 + (o.phase ?? 0)) * (o.bob ?? 0.2), Math.sin(a) * o.r);
  obj.rotation.y = Math.cos(u) >= 0 ? -a : Math.PI - a;
}
