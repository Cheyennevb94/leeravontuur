// Bomen, planten en stenen. Alle functies tekenen in een Kit op (x, z),
// met s als schaal. Lage polycount, cartoonstijl.
import * as THREE from 'three';
import { Kit, lumpy, shade } from './kit';

type K = Kit;
const C = THREE;

export function pine(k: K, x: number, z: number, s: number, leaf: string, snow: string | null = null, trunk = '#7a4b2a') {
  k.at([x, 0, z], 0, s, () => {
    k.add(new C.CylinderGeometry(0.09, 0.13, 0.45, 5), trunk, { p: [0, 0.22, 0] });
    const tiers: [number, number, number][] = [[0.62, 0.8, 0.75], [0.5, 0.7, 1.2], [0.36, 0.6, 1.6]];
    tiers.forEach(([r, h, y], i) => {
      k.add(new C.ConeGeometry(r, h, 7), i === 1 ? shade(leaf, 0.04) : leaf, { p: [0, y, 0] });
      if (snow) k.add(new C.ConeGeometry(r * 0.55, h * 0.42, 7), snow, { p: [0, y + h * 0.3, 0] });
    });
  });
}

export function roundTree(k: K, x: number, z: number, s: number, leaf: string, trunk = '#7a4b2a', fruit: string | null = null) {
  k.at([x, 0, z], 0, s, () => {
    k.add(new C.CylinderGeometry(0.1, 0.15, 0.8, 6), trunk, { p: [0, 0.4, 0] });
    k.add(new C.IcosahedronGeometry(0.62, 0), leaf, { p: [0, 1.15, 0] });
    k.add(new C.IcosahedronGeometry(0.42, 0), shade(leaf, 0.05), { p: [0.32, 1.38, 0.12] });
    k.add(new C.IcosahedronGeometry(0.38, 0), shade(leaf, -0.04), { p: [-0.3, 1.32, -0.1] });
    if (fruit) for (let i = 0; i < 4; i++) k.add(new C.SphereGeometry(0.07, 5, 4), fruit, { p: [Math.cos(i * 1.7) * 0.5, 1.0 + (i % 2) * 0.3, Math.sin(i * 1.7) * 0.5] });
  });
}

export function palm(k: K, x: number, z: number, s: number, rot: number, leaf = '#3f9b4b', trunk = '#a8743f', coconuts = true) {
  k.at([x, 0, z], rot, s, () => {
    for (let i = 0; i < 6; i++) k.add(new C.CylinderGeometry(0.09 - i * 0.006, 0.11 - i * 0.006, 0.34, 6), i % 2 ? trunk : shade(trunk, -0.06), { p: [i * i * 0.012, 0.17 + i * 0.32, 0], r: [0, 0, -i * 0.05] });
    const top: [number, number, number] = [0.33, 2.0, 0];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const g = new C.ConeGeometry(0.16, 1.2, 4);
      g.rotateZ(-Math.PI / 2);
      g.translate(0.6, 0, 0);
      g.scale(1, 0.25, 1);
      g.rotateZ(-0.45);
      g.rotateY(a);
      g.translate(...top);
      k.add(g, i % 2 ? leaf : shade(leaf, 0.06));
    }
    if (coconuts) for (let i = 0; i < 3; i++) k.add(new C.SphereGeometry(0.09, 6, 4), '#6b4423', { p: [top[0] + Math.cos(i * 2.1) * 0.13, top[1] - 0.12, Math.sin(i * 2.1) * 0.13] });
  });
}

/** Acacia: platte savanneboom. */
export function acacia(k: K, x: number, z: number, s: number, leaf = '#7a9a3a', trunk = '#6b4a2b') {
  k.at([x, 0, z], 0, s, () => {
    k.add(new C.CylinderGeometry(0.08, 0.13, 1.4, 5), trunk, { p: [0, 0.7, 0], r: [0, 0, 0.12] });
    k.add(new C.CylinderGeometry(0.05, 0.07, 0.7, 5), trunk, { p: [0.25, 1.45, 0], r: [0, 0, -0.6] });
    k.add(new C.CylinderGeometry(1.1, 0.8, 0.28, 8), leaf, { p: [0.1, 1.75, 0] });
    k.add(new C.CylinderGeometry(0.7, 0.5, 0.22, 7), shade(leaf, 0.05), { p: [0.55, 1.58, 0.3] });
  });
}

/** Grote wijze boom (eindmissie leerbos) met deurtje en raampjes. */
export function bigTree(k: K, x: number, z: number, s: number, leaf: string, trunk = '#6e4426') {
  k.at([x, 0, z], 0, s, () => {
    k.add(new C.CylinderGeometry(0.55, 0.85, 2.6, 8), trunk, { p: [0, 1.3, 0] });
    for (let i = 0; i < 5; i++) { const a = i * 1.26; k.add(new C.ConeGeometry(0.25, 0.9, 5), trunk, { p: [Math.cos(a) * 0.75, 0.25, Math.sin(a) * 0.75], r: [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9] }); }
    k.add(new C.BoxGeometry(0.42, 0.6, 0.1), '#3d2412', { p: [0, 0.32, 0.8] });
    k.add(new C.SphereGeometry(0.035, 5, 4), '#f2c14e', { p: [0.12, 0.33, 0.86] });
    k.add(new C.CylinderGeometry(0.15, 0.15, 0.06, 10), '#ffe9a8', { p: [0.3, 1.6, 0.6], r: [Math.PI / 2 - 0.2, 0, 0], layer: 'glow' });
    k.add(new C.CylinderGeometry(0.12, 0.12, 0.06, 10), '#ffe9a8', { p: [-0.32, 2.1, 0.55], r: [Math.PI / 2 - 0.2, 0, 0], layer: 'glow' });
    const blobs: [number, number, number, number][] = [[0, 3.3, 0, 1.6], [1.1, 2.9, 0.3, 1.05], [-1.1, 3.0, -0.2, 1.1], [0.3, 4.1, -0.3, 1.0], [-0.4, 2.8, 0.9, 0.85], [0.6, 3.0, -1.0, 0.95]];
    blobs.forEach(([bx, by, bz, r], i) => k.add(new C.IcosahedronGeometry(r, 0), i % 2 ? shade(leaf, 0.05) : leaf, { p: [bx, by, bz] }));
  });
}

export function bush(k: K, x: number, z: number, s: number, color: string, flowers: string | null = null) {
  k.at([x, 0, z], 0, s, () => {
    k.add(new C.IcosahedronGeometry(0.35, 0), color, { p: [0, 0.22, 0] });
    k.add(new C.IcosahedronGeometry(0.26, 0), shade(color, 0.05), { p: [0.28, 0.17, 0.08] });
    if (flowers) for (let i = 0; i < 4; i++) k.add(new C.SphereGeometry(0.06, 5, 4), flowers, { p: [Math.cos(i * 1.6) * 0.3, 0.38, Math.sin(i * 1.6) * 0.3] });
  });
}

export function mushroom(k: K, x: number, z: number, s: number, cap = '#e2493b', dots = '#fff7ec') {
  k.at([x, 0, z], 0, s, () => {
    k.add(new C.CylinderGeometry(0.1, 0.13, 0.35, 7), '#f6ead2', { p: [0, 0.17, 0] });
    k.add(new C.SphereGeometry(0.28, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2), cap, { p: [0, 0.32, 0] });
    for (let i = 0; i < 4; i++) k.add(new C.SphereGeometry(0.045, 5, 3), dots, { p: [Math.cos(i * 1.57 + 0.4) * 0.17, 0.5, Math.sin(i * 1.57 + 0.4) * 0.17] });
  });
}

export function flower(k: K, x: number, z: number, s: number, petal: string, heart = '#ffd24a') {
  k.at([x, 0, z], 0, s, () => {
    k.add(new C.CylinderGeometry(0.02, 0.02, 0.3, 4), '#3f8f3f', { p: [0, 0.15, 0] });
    for (let i = 0; i < 5; i++) k.add(new C.SphereGeometry(0.06, 5, 3), petal, { p: [Math.cos(i * 1.26) * 0.08, 0.32, Math.sin(i * 1.26) * 0.08] });
    k.add(new C.SphereGeometry(0.05, 5, 3), heart, { p: [0, 0.34, 0] });
  });
}

export function sunflower(k: K, x: number, z: number, s: number) {
  k.at([x, 0, z], 0, s, () => {
    k.add(new C.CylinderGeometry(0.03, 0.04, 1.0, 5), '#4c8a2f', { p: [0, 0.5, 0] });
    k.add(new C.ConeGeometry(0.12, 0.25, 4), '#4c8a2f', { p: [0.1, 0.45, 0], r: [0, 0, -1.2] });
    k.add(new C.CylinderGeometry(0.24, 0.24, 0.04, 12), '#f5c018', { p: [0, 1.05, 0.03], r: [1.3, 0, 0] });
    k.add(new C.CylinderGeometry(0.11, 0.11, 0.06, 10), '#6b3e1e', { p: [0, 1.06, 0.06], r: [1.3, 0, 0] });
  });
}

export function rock(k: K, x: number, z: number, s: number, color: string, rnd: () => number) {
  k.add(lumpy(new C.DodecahedronGeometry(0.4, 0), 0.12, rnd), color, { p: [x, 0.15 * s, z], s: [s, s * 0.7, s] });
}

export function grassTuft(k: K, x: number, z: number, s: number, color: string) {
  k.at([x, 0, z], x * 3, s, () => {
    for (let i = 0; i < 3; i++) k.add(new C.ConeGeometry(0.05, 0.4, 3), i ? color : shade(color, 0.06), { p: [(i - 1) * 0.07, 0.2, 0], r: [0, 0, (i - 1) * 0.35] });
  });
}

export function fern(k: K, x: number, z: number, s: number, color: string) {
  k.at([x, 0, z], x * 2 + z, s, () => {
    for (let i = 0; i < 5; i++) {
      const g = new C.ConeGeometry(0.12, 0.8, 3);
      g.translate(0, 0.4, 0);
      g.scale(1, 1, 0.3);
      g.rotateX(0.7);
      g.rotateY((i / 5) * Math.PI * 2);
      k.add(g, i % 2 ? color : shade(color, 0.05));
    }
  });
}

export function crystal(k: K, x: number, z: number, s: number, color: string, glow = true) {
  k.at([x, 0, z], x, s, () => {
    k.add(new C.OctahedronGeometry(0.25, 0), color, { p: [0, 0.45, 0], s: [0.7, 1.8, 0.7], layer: glow ? 'glow' : 'solid' });
    k.add(new C.OctahedronGeometry(0.18, 0), shade(color, 0.08), { p: [0.22, 0.28, 0.05], s: [0.7, 1.6, 0.7], r: [0, 0, -0.5], layer: glow ? 'glow' : 'solid' });
    k.add(new C.OctahedronGeometry(0.15, 0), shade(color, -0.05), { p: [-0.18, 0.24, 0.08], s: [0.7, 1.5, 0.7], r: [0, 0, 0.5], layer: glow ? 'glow' : 'solid' });
  });
}

export function coral(k: K, x: number, z: number, s: number, color: string, rnd: () => number) {
  k.at([x, 0, z], rnd() * 6, s, () => {
    const branch = (bx: number, by: number, bz: number, len: number, tilt: number, rot: number, depth: number) => {
      const g = new C.CylinderGeometry(0.05 * (depth + 1), 0.07 * (depth + 1), len, 5);
      g.translate(0, len / 2, 0);
      g.rotateZ(tilt);
      g.rotateY(rot);
      g.translate(bx, by, bz);
      k.add(g, color);
      const tip = new C.Vector3(0, len, 0).applyAxisAngle(new C.Vector3(0, 0, 1), tilt).applyAxisAngle(new C.Vector3(0, 1, 0), rot).add(new C.Vector3(bx, by, bz));
      k.add(new C.SphereGeometry(0.08 * (depth + 1), 5, 4), shade(color, 0.08), { p: [tip.x, tip.y, tip.z] });
      if (depth > 0) for (let i = 0; i < 2; i++) branch(tip.x, tip.y, tip.z, len * 0.7, (i ? 1 : -1) * (0.5 + rnd() * 0.3), rot + rnd(), depth - 1);
    };
    branch(0, 0, 0, 0.6, 0, 0, 2);
  });
}

export function cactus(k: K, x: number, z: number, s: number, color = '#4f8f4a') {
  k.at([x, 0, z], 0, s, () => {
    k.add(new C.CylinderGeometry(0.16, 0.18, 1.0, 7), color, { p: [0, 0.5, 0] });
    k.add(new C.SphereGeometry(0.16, 7, 4), color, { p: [0, 1.0, 0] });
    k.add(new C.CylinderGeometry(0.09, 0.09, 0.4, 6), color, { p: [0.25, 0.65, 0], r: [0, 0, 0] });
    k.add(new C.CylinderGeometry(0.09, 0.09, 0.22, 6), color, { p: [0.16, 0.48, 0], r: [0, 0, Math.PI / 2] });
  });
}
