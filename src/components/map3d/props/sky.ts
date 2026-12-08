// Lucht, wolken, sterren en zwevende deeltjes (sneeuw, bubbels, vuurvliegjes).
import * as THREE from 'three';
import { Kit } from './kit';
import { seeded } from '../layout';

/** Verloop van boven naar onder als achtergrond (klein canvas, geen bestand). */
export function skyTexture(top: string, bottom: string, mid?: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 256;
  const g = c.getContext('2d')!;
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, top);
  if (mid) gr.addColorStop(0.55, mid);
  gr.addColorStop(1, bottom);
  g.fillStyle = gr;
  g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Dikke cartoonwolk uit een paar bollen. */
export function cloud(k: Kit, x: number, y: number, z: number, s: number, color = '#ffffff', rnd: () => number = Math.random) {
  const n = 4 + Math.floor(rnd() * 3);
  for (let i = 0; i < n; i++) {
    const r = (0.5 + rnd() * 0.45) * s;
    k.add(new THREE.IcosahedronGeometry(r, 1), color, { p: [x + (i - n / 2) * 0.55 * s, y + (rnd() - 0.3) * 0.3 * s, z + (rnd() - 0.5) * 0.5 * s], s: [1, 0.78, 1] });
  }
}

/** Groep wolken die langzaam rond het eiland drijven. */
export function cloudRing(seed: number, count: number, radius: number, y: number, color = '#ffffff', size = 1): THREE.Group {
  const rnd = seeded(seed);
  const g = new THREE.Group();
  g.name = 'wolken';
  for (let i = 0; i < count; i++) {
    const k = new Kit();
    cloud(k, 0, 0, 0, size * (0.8 + rnd() * 0.6), color, rnd);
    const m = k.build('wolk');
    // Wolken drijven heen en weer langs de achterkant en de zijkanten,
    // nooit vlak voor de camera (daar zouden ze het pad verbergen).
    const a = (i / count) * Math.PI * 2 + rnd();
    const r = radius + rnd() * 3;
    m.userData.a = a; m.userData.r = r; m.userData.speed = 0.015 + rnd() * 0.02;
    m.position.y = y + (rnd() - 0.5) * 2.5;
    placeCloud(m);
    g.add(m);
  }
  return g;
}

/** Hoek op de achterste boog (van links via achter naar rechts), heen en weer. */
function placeCloud(m: THREE.Object3D) {
  const back = Math.PI * 0.92 + (0.5 + 0.5 * Math.sin(m.userData.a)) * Math.PI * 1.16;
  m.position.x = Math.cos(back) * m.userData.r;
  m.position.z = Math.sin(back) * m.userData.r;
}

export function tickClouds(g: THREE.Group, dt: number) {
  for (const m of g.children) {
    m.userData.a += m.userData.speed * dt * 0.5;
    placeCloud(m);
  }
}

function dotTexture(soft: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(soft ? 0.25 : 0.6, 'rgba(255,255,255,0.9)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

export interface Particles { points: THREE.Points; tick(dt: number, t: number): void }

/**
 * Zwevende deeltjes in een cilinder rond het eiland.
 * kind: 'fall' (sneeuw), 'rise' (bubbels), 'float' (vuurvliegjes), 'twinkle' (sterren).
 */
export function particles(o: { seed: number; count: number; color: string; size: number; radius: number; yMin: number; yMax: number; kind: 'fall' | 'rise' | 'float' | 'twinkle'; speed?: number; additive?: boolean; soft?: boolean }): Particles {
  const rnd = seeded(o.seed);
  const pos = new Float32Array(o.count * 3);
  const phase = new Float32Array(o.count);
  for (let i = 0; i < o.count; i++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * o.radius;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = o.yMin + rnd() * (o.yMax - o.yMin);
    pos[i * 3 + 2] = Math.sin(a) * r;
    phase[i] = rnd() * Math.PI * 2;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color: o.color, size: o.size, map: dotTexture(!!o.soft), transparent: true, depthWrite: false, sizeAttenuation: true, blending: o.additive ? THREE.AdditiveBlending : THREE.NormalBlending });
  const points = new THREE.Points(g, mat);
  points.name = 'deeltjes';
  const sp = o.speed ?? 0.6;
  const span = o.yMax - o.yMin;
  const tick = (dt: number, t: number) => {
    const p = g.attributes.position as THREE.BufferAttribute;
    if (o.kind === 'twinkle') { mat.opacity = 0.75 + Math.sin(t * 1.7) * 0.25; return; }
    for (let i = 0; i < o.count; i++) {
      let y = p.getY(i);
      if (o.kind === 'fall') y -= sp * dt;
      else if (o.kind === 'rise') y += sp * dt;
      else y += Math.sin(t * 1.3 + phase[i]) * 0.25 * dt;
      if (y < o.yMin) y += span;
      if (y > o.yMax) y -= span;
      p.setY(i, y);
      if (o.kind !== 'rise') p.setX(i, p.getX(i) + Math.sin(t * 0.8 + phase[i]) * 0.12 * dt);
    }
    p.needsUpdate = true;
  };
  return { points, tick };
}

/** Grote sterrenhemel (ver weg, voor ruimte en nacht). */
export function starDome(seed: number, count: number, radius: number, color = '#ffffff', size = 0.35): THREE.Points {
  const rnd = seeded(seed);
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2;
    const e = rnd() * 1.2 - 0.15;
    pos.set([Math.cos(a) * Math.cos(e) * radius, Math.sin(e) * radius, Math.sin(a) * Math.cos(e) * radius], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color, size, map: dotTexture(false), transparent: true, depthWrite: false, fog: false }));
  p.name = 'sterren';
  return p;
}
