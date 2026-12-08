// Vriendelijke dieren en wezens. Elk dier is een eigen groep zodat het kan
// bewegen (vleugels, nek, zwemmen). Ze kijken standaard naar +z (de camera).
// Ronde vormen, grote ogen, nooit eng.
import * as THREE from 'three';
import { Kit, shade } from './kit';

const C = THREE;
export interface Critter { obj: THREE.Group; parts: Record<string, THREE.Object3D> }

function eyes(k: Kit, y: number, z: number, dx: number, r = 0.06) {
  for (const sx of [-dx, dx]) {
    k.add(new C.SphereGeometry(r, 7, 5), '#ffffff', { p: [sx, y, z] });
    k.add(new C.SphereGeometry(r * 0.55, 6, 4), '#1d2430', { p: [sx, y, z + r * 0.6] });
  }
}

function part(k: Kit, name: string, pivot: [number, number, number]): THREE.Group {
  const g = k.build(name);
  const holder = new THREE.Group();
  holder.name = name;
  holder.position.set(...pivot);
  g.position.set(-pivot[0], -pivot[1], -pivot[2]);
  holder.add(g);
  return holder;
}

/** Vleugel als plat waaiertje, scharnier op x=0. */
function wing(color: string, span: number, side: 1 | -1, membrane: string): THREE.Group {
  const k = new Kit();
  const g = new C.ConeGeometry(span * 0.45, span, 3);
  g.rotateZ(side * -Math.PI / 2);
  g.translate(side * span / 2, 0, 0);
  g.scale(1, 0.12, 1);
  k.add(g, membrane);
  k.add(new C.CylinderGeometry(0.03, 0.04, span, 4), color, { p: [side * span / 2, 0.03, -span * 0.15], r: [0, 0, Math.PI / 2] });
  const w = new THREE.Group();
  const m = k.build('vleugel');
  w.add(m);
  return w;
}

export function owl(body = '#9a6b45', belly = '#f1dcc0'): Critter {
  const k = new Kit();
  k.add(new C.SphereGeometry(0.35, 10, 8), body, { p: [0, 0.38, 0], s: [1, 1.15, 0.95] });
  k.add(new C.SphereGeometry(0.25, 9, 7), belly, { p: [0, 0.32, 0.14], s: [1, 1.1, 0.7] });
  for (const sx of [-0.15, 0.15]) {
    k.add(new C.SphereGeometry(0.12, 8, 6), '#ffffff', { p: [sx, 0.55, 0.26] });
    k.add(new C.SphereGeometry(0.06, 6, 4), '#2b1a10', { p: [sx, 0.55, 0.36] });
    k.add(new C.ConeGeometry(0.06, 0.16, 4), body, { p: [sx * 1.3, 0.83, 0.05] });
  }
  k.add(new C.ConeGeometry(0.04, 0.1, 4), '#f2a33a', { p: [0, 0.45, 0.35], r: [Math.PI / 2 + 0.4, 0, 0] });
  for (const sx of [-0.1, 0.1]) k.add(new C.SphereGeometry(0.05, 5, 3), '#f2a33a', { p: [sx, 0.04, 0.12] });
  const obj = new THREE.Group();
  const head = k.build('uil');
  obj.add(head);
  return { obj, parts: { body: head } };
}

export function deer(body = '#b07a45', antlers = true): Critter {
  const k = new Kit();
  k.add(new C.CapsuleGeometry(0.22, 0.5, 4, 8), body, { p: [0, 0.6, 0], r: [Math.PI / 2, 0, 0] });
  for (const [lx, lz] of [[-0.13, 0.25], [0.13, 0.25], [-0.13, -0.25], [0.13, -0.25]]) k.add(new C.CylinderGeometry(0.05, 0.04, 0.5, 5), shade(body, -0.1), { p: [lx, 0.25, lz] });
  k.add(new C.CylinderGeometry(0.09, 0.12, 0.4, 6), body, { p: [0, 0.9, 0.35], r: [0.5, 0, 0] });
  k.add(new C.SphereGeometry(0.17, 8, 6), body, { p: [0, 1.12, 0.48], s: [1, 0.95, 1.2] });
  k.add(new C.SphereGeometry(0.05, 5, 4), '#2b1a10', { p: [0, 1.08, 0.68] });
  eyes(k, 1.18, 0.58, 0.08, 0.045);
  for (const sx of [-1, 1]) {
    k.add(new C.ConeGeometry(0.06, 0.18, 4), body, { p: [sx * 0.16, 1.26, 0.42], r: [0, 0, sx * -1.1] });
    if (antlers) {
      k.add(new C.CylinderGeometry(0.02, 0.025, 0.35, 4), '#e8d5b0', { p: [sx * 0.1, 1.4, 0.44], r: [0, 0, sx * -0.4] });
      k.add(new C.CylinderGeometry(0.015, 0.02, 0.18, 4), '#e8d5b0', { p: [sx * 0.2, 1.47, 0.44], r: [0, 0, sx * -1.1] });
    }
  }
  k.add(new C.SphereGeometry(0.07, 5, 4), '#fff5e8', { p: [0, 0.72, -0.44] });
  const obj = new THREE.Group(); obj.add(k.build('hert'));
  return { obj, parts: {} };
}

export function dragon(body = '#4caf6e', belly = '#f6d68a', wingC = '#2f8a52', membrane = '#9ad7a8'): Critter {
  const k = new Kit();
  k.add(new C.SphereGeometry(0.45, 10, 8), body, { p: [0, 0, 0], s: [0.9, 0.85, 1.35] });
  k.add(new C.SphereGeometry(0.32, 9, 6), belly, { p: [0, -0.12, 0.12], s: [0.85, 0.7, 1.3] });
  k.add(new C.CylinderGeometry(0.16, 0.24, 0.55, 7), body, { p: [0, 0.3, 0.55], r: [0.9, 0, 0] });
  k.add(new C.SphereGeometry(0.28, 9, 7), body, { p: [0, 0.55, 0.85], s: [1, 0.9, 1.15] });
  k.add(new C.SphereGeometry(0.17, 8, 6), shade(body, 0.06), { p: [0, 0.46, 1.08], s: [1, 0.75, 1] });
  for (const sx of [-0.06, 0.06]) k.add(new C.SphereGeometry(0.025, 4, 3), '#1d2430', { p: [sx, 0.5, 1.22] });
  eyes(k, 0.66, 1.0, 0.13, 0.07);
  for (const sx of [-1, 1]) k.add(new C.ConeGeometry(0.05, 0.22, 5), belly, { p: [sx * 0.12, 0.85, 0.72], r: [-0.5, 0, sx * -0.3] });
  for (let i = 0; i < 4; i++) k.add(new C.ConeGeometry(0.07, 0.16, 4), belly, { p: [0, 0.38 - i * 0.02, 0.25 - i * 0.28] });
  // staart
  for (let i = 0; i < 4; i++) k.add(new C.SphereGeometry(0.2 - i * 0.04, 7, 5), body, { p: [0, -0.05 + i * 0.05, -0.55 - i * 0.25] });
  k.add(new C.ConeGeometry(0.12, 0.25, 4), belly, { p: [0, 0.12, -1.55], r: [-Math.PI / 2, 0, 0], s: [1, 1, 0.3] });
  for (const [lx, lz] of [[-0.22, 0.25], [0.22, 0.25], [-0.22, -0.2], [0.22, -0.2]]) k.add(new C.CylinderGeometry(0.07, 0.06, 0.3, 5), body, { p: [lx, -0.35, lz] });
  const obj = new THREE.Group();
  obj.add(k.build('draak'));
  const wl = wing(wingC, 1.1, -1, membrane); wl.position.set(-0.25, 0.25, 0.05);
  const wr = wing(wingC, 1.1, 1, membrane); wr.position.set(0.25, 0.25, 0.05);
  obj.add(wl, wr);
  return { obj, parts: { wl, wr } };
}

export function flapWings(c: Critter, t: number, speed = 6, amp = 0.55) {
  const a = Math.sin(t * speed) * amp;
  if (c.parts.wl) c.parts.wl.rotation.z = -a;
  if (c.parts.wr) c.parts.wr.rotation.z = a;
}

export function brachio(body = '#7cb36b', spots = '#5f9653'): Critter {
  const k = new Kit();
  k.add(new C.SphereGeometry(0.6, 10, 8), body, { p: [0, 0.95, 0], s: [0.9, 0.75, 1.35] });
  for (const [lx, lz] of [[-0.3, 0.45], [0.3, 0.45], [-0.3, -0.45], [0.3, -0.45]]) k.add(new C.CylinderGeometry(0.14, 0.15, 0.7, 7), body, { p: [lx, 0.35, lz] });
  for (let i = 0; i < 5; i++) k.add(new C.SphereGeometry(0.1, 6, 4), spots, { p: [Math.cos(i * 2) * 0.3, 1.3, Math.sin(i * 1.7) * 0.4] });
  for (let i = 0; i < 4; i++) k.add(new C.SphereGeometry(0.3 - i * 0.06, 7, 5), body, { p: [0, 0.95 - i * 0.12, -0.8 - i * 0.3] });
  const neckK = new Kit();
  for (let i = 0; i < 6; i++) neckK.add(new C.SphereGeometry(0.2 - i * 0.012, 8, 6), body, { p: [0, 1.15 + i * 0.3, 0.55 + i * 0.12] });
  neckK.add(new C.SphereGeometry(0.24, 9, 7), body, { p: [0, 2.95, 1.35], s: [1, 0.85, 1.3] });
  eyes(neckK, 3.05, 1.5, 0.13, 0.065);
  neckK.add(new C.TorusGeometry(0.08, 0.015, 4, 8, Math.PI), '#2b3a24', { p: [0, 2.9, 1.64], r: [0, 0, Math.PI] });
  const obj = new THREE.Group();
  obj.add(k.build('brachio'));
  const neck = part(neckK, 'nek', [0, 1.1, 0.5]);
  obj.add(neck);
  return { obj, parts: { neck } };
}

export function rex(body = '#e98d4f', belly = '#fbd9a9'): Critter {
  const k = new Kit();
  k.add(new C.SphereGeometry(0.42, 10, 8), body, { p: [0, 0.75, 0], s: [0.85, 1, 1.15], r: [0.4, 0, 0] });
  k.add(new C.SphereGeometry(0.3, 9, 7), belly, { p: [0, 0.7, 0.17], s: [0.8, 1, 0.7] });
  k.add(new C.SphereGeometry(0.33, 10, 8), body, { p: [0, 1.3, 0.3], s: [1, 0.9, 1.2] });
  k.add(new C.BoxGeometry(0.36, 0.08, 0.3), '#ffffff', { p: [0, 1.17, 0.55] });
  eyes(k, 1.42, 0.55, 0.14, 0.075);
  for (const sx of [-0.18, 0.18]) {
    k.add(new C.CylinderGeometry(0.11, 0.09, 0.5, 6), body, { p: [sx, 0.25, -0.05] });
    k.add(new C.BoxGeometry(0.18, 0.08, 0.26), shade(body, -0.1), { p: [sx, 0.04, 0.05] });
    k.add(new C.CylinderGeometry(0.04, 0.035, 0.2, 4), body, { p: [sx * 1.3, 0.9, 0.38], r: [1.1, 0, 0] });
  }
  for (let i = 0; i < 4; i++) k.add(new C.SphereGeometry(0.22 - i * 0.045, 7, 5), body, { p: [0, 0.6 - i * 0.07, -0.4 - i * 0.24] });
  const obj = new THREE.Group(); obj.add(k.build('dino'));
  return { obj, parts: {} };
}

export function pterodactyl(body = '#c46a8a'): Critter {
  const k = new Kit();
  k.add(new C.SphereGeometry(0.18, 8, 6), body, { s: [0.8, 0.8, 1.5] });
  k.add(new C.SphereGeometry(0.14, 8, 6), body, { p: [0, 0.08, 0.3] });
  k.add(new C.ConeGeometry(0.06, 0.35, 5), '#f2b25c', { p: [0, 0.05, 0.52], r: [Math.PI / 2, 0, 0] });
  k.add(new C.ConeGeometry(0.06, 0.3, 4), body, { p: [0, 0.15, 0.12], r: [-1.2, 0, 0] });
  eyes(k, 0.14, 0.38, 0.08, 0.04);
  const obj = new THREE.Group(); obj.add(k.build('ptero'));
  const wl = wing(body, 0.9, -1, shade(body, 0.12)); wl.position.set(-0.1, 0.05, 0);
  const wr = wing(body, 0.9, 1, shade(body, 0.12)); wr.position.set(0.1, 0.05, 0);
  obj.add(wl, wr);
  return { obj, parts: { wl, wr } };
}

export function bird(color = '#ffffff'): Critter { return pterodactylLike(color, '#f2a33a', 0.5); }
function pterodactylLike(body: string, beak: string, span: number): Critter {
  const k = new Kit();
  k.add(new C.SphereGeometry(0.12, 7, 5), body, { s: [0.9, 0.9, 1.4] });
  k.add(new C.ConeGeometry(0.035, 0.1, 4), beak, { p: [0, 0.02, 0.2], r: [Math.PI / 2, 0, 0] });
  const obj = new THREE.Group(); obj.add(k.build('vogel'));
  const wl = wing(body, span, -1, body); wl.position.set(-0.05, 0.03, 0);
  const wr = wing(body, span, 1, body); wr.position.set(0.05, 0.03, 0);
  obj.add(wl, wr);
  return { obj, parts: { wl, wr } };
}

export function snowman(scarf = '#e5484d'): Critter {
  const k = new Kit();
  k.add(new C.IcosahedronGeometry(0.42, 1), '#ffffff', { p: [0, 0.38, 0] });
  k.add(new C.IcosahedronGeometry(0.3, 1), '#ffffff', { p: [0, 0.92, 0] });
  k.add(new C.IcosahedronGeometry(0.22, 1), '#ffffff', { p: [0, 1.32, 0] });
  k.add(new C.ConeGeometry(0.05, 0.25, 6), '#f28c28', { p: [0, 1.32, 0.3], r: [Math.PI / 2, 0, 0] });
  for (const sx of [-0.08, 0.08]) k.add(new C.SphereGeometry(0.03, 5, 4), '#1d2430', { p: [sx, 1.4, 0.19] });
  k.add(new C.TorusGeometry(0.2, 0.06, 5, 12), scarf, { p: [0, 1.13, 0], r: [Math.PI / 2, 0, 0] });
  k.add(new C.BoxGeometry(0.1, 0.3, 0.05), scarf, { p: [0.12, 0.98, 0.2] });
  k.add(new C.CylinderGeometry(0.16, 0.16, 0.25, 10), '#2b2b3a', { p: [0, 1.6, 0] });
  k.add(new C.CylinderGeometry(0.25, 0.25, 0.03, 10), '#2b2b3a', { p: [0, 1.48, 0] });
  for (const sx of [-1, 1]) k.add(new C.CylinderGeometry(0.02, 0.02, 0.5, 4), '#6e4426', { p: [sx * 0.42, 1.0, 0], r: [0, 0, sx * 1.0] });
  for (let i = 0; i < 3; i++) k.add(new C.SphereGeometry(0.03, 4, 3), '#1d2430', { p: [0, 0.75 + i * 0.13, 0.29 - Math.abs(i - 1) * 0.01] });
  const obj = new THREE.Group(); obj.add(k.build('sneeuwman'));
  return { obj, parts: {} };
}

export function penguin(): Critter {
  const k = new Kit();
  k.add(new C.SphereGeometry(0.25, 9, 7), '#26303f', { p: [0, 0.3, 0], s: [1, 1.3, 0.95] });
  k.add(new C.SphereGeometry(0.19, 9, 7), '#ffffff', { p: [0, 0.27, 0.09], s: [1, 1.3, 0.8] });
  eyes(k, 0.5, 0.19, 0.07, 0.04);
  k.add(new C.ConeGeometry(0.04, 0.1, 4), '#f2a33a', { p: [0, 0.44, 0.25], r: [Math.PI / 2, 0, 0] });
  for (const sx of [-0.08, 0.08]) k.add(new C.BoxGeometry(0.08, 0.03, 0.12), '#f2a33a', { p: [sx, 0.02, 0.06] });
  for (const sx of [-1, 1]) k.add(new C.SphereGeometry(0.08, 6, 4), '#26303f', { p: [sx * 0.24, 0.3, 0], s: [0.4, 1.4, 0.8], r: [0, 0, sx * 0.3] });
  const obj = new THREE.Group(); obj.add(k.build('pinguin'));
  return { obj, parts: {} };
}

export function alien(skin = '#8fe07a'): Critter {
  const k = new Kit();
  k.add(new C.CapsuleGeometry(0.18, 0.25, 4, 8), skin, { p: [0, 0.35, 0] });
  k.add(new C.SphereGeometry(0.26, 10, 8), skin, { p: [0, 0.78, 0] });
  k.add(new C.SphereGeometry(0.12, 8, 6), '#ffffff', { p: [0, 0.82, 0.2] });
  k.add(new C.SphereGeometry(0.06, 6, 4), '#1d2430', { p: [0, 0.82, 0.31] });
  k.add(new C.TorusGeometry(0.06, 0.015, 4, 8, Math.PI), '#2b3a24', { p: [0, 0.66, 0.24], r: [0, 0, Math.PI] });
  for (const sx of [-1, 1]) {
    k.add(new C.CylinderGeometry(0.015, 0.015, 0.25, 4), skin, { p: [sx * 0.1, 1.08, 0], r: [0, 0, sx * -0.3] });
    k.add(new C.SphereGeometry(0.05, 6, 4), '#ffd34d', { p: [sx * 0.15, 1.2, 0], layer: 'glow' });
  }
  const obj = new THREE.Group(); obj.add(k.build('ruimtevriendje'));
  return { obj, parts: {} };
}

export function planet(r: number, color: string, ring: string | null, band?: string): THREE.Group {
  const k = new Kit();
  k.add(new C.IcosahedronGeometry(r, 2), color);
  if (band) k.add(new C.CylinderGeometry(r * 1.005, r * 1.005, r * 0.3, 20, 1, true), band, { p: [0, r * 0.2, 0] });
  if (ring) k.add(new C.TorusGeometry(r * 1.6, r * 0.12, 3, 28), ring, { r: [Math.PI / 2.3, 0, 0.2], s: [1, 1, 0.25] });
  return k.build('planeet');
}

export function unicorn(body = '#ffffff', mane = '#c58be8', horn = '#f5c518'): Critter {
  const k = new Kit();
  k.add(new C.CapsuleGeometry(0.24, 0.5, 4, 8), body, { p: [0, 0.65, 0], r: [Math.PI / 2, 0, 0] });
  for (const [lx, lz] of [[-0.14, 0.27], [0.14, 0.27], [-0.14, -0.27], [0.14, -0.27]]) k.add(new C.CylinderGeometry(0.06, 0.05, 0.5, 5), body, { p: [lx, 0.25, lz] });
  k.add(new C.CylinderGeometry(0.11, 0.14, 0.45, 6), body, { p: [0, 1.0, 0.36], r: [0.45, 0, 0] });
  k.add(new C.SphereGeometry(0.19, 8, 6), body, { p: [0, 1.22, 0.52], s: [0.95, 0.9, 1.3] });
  eyes(k, 1.3, 0.66, 0.1, 0.05);
  k.add(new C.ConeGeometry(0.05, 0.38, 6), horn, { p: [0, 1.55, 0.6], r: [0.35, 0, 0], layer: 'glow' });
  for (let i = 0; i < 5; i++) k.add(new C.SphereGeometry(0.09, 6, 4), i % 2 ? mane : shade(mane, 0.1), { p: [0, 1.32 - i * 0.12, 0.4 - i * 0.08] });
  for (let i = 0; i < 3; i++) k.add(new C.SphereGeometry(0.09 - i * 0.015, 6, 4), mane, { p: [0, 0.75 - i * 0.12, -0.5 - i * 0.05] });
  const obj = new THREE.Group(); obj.add(k.build('eenhoorn'));
  return { obj, parts: {} };
}

export function giraffe(): Critter {
  const k = new Kit();
  const body = '#f2c55c', spot = '#b8742f';
  k.add(new C.CapsuleGeometry(0.25, 0.45, 4, 8), body, { p: [0, 1.05, 0], r: [Math.PI / 2, 0, 0] });
  for (const [lx, lz] of [[-0.14, 0.25], [0.14, 0.25], [-0.14, -0.25], [0.14, -0.25]]) k.add(new C.CylinderGeometry(0.06, 0.05, 0.85, 5), body, { p: [lx, 0.43, lz] });
  k.add(new C.CylinderGeometry(0.08, 0.13, 1.1, 6), body, { p: [0, 1.65, 0.38], r: [0.3, 0, 0] });
  k.add(new C.SphereGeometry(0.17, 8, 6), body, { p: [0, 2.25, 0.58], s: [0.9, 0.85, 1.35] });
  eyes(k, 2.32, 0.7, 0.1, 0.045);
  for (const sx of [-0.06, 0.06]) { k.add(new C.CylinderGeometry(0.02, 0.02, 0.15, 4), spot, { p: [sx, 2.45, 0.5] }); k.add(new C.SphereGeometry(0.035, 4, 3), spot, { p: [sx, 2.53, 0.5] }); }
  for (let i = 0; i < 10; i++) k.add(new C.SphereGeometry(0.07, 5, 3), spot, { p: [Math.cos(i * 2.3) * 0.24, 1.05 + Math.sin(i * 1.3) * 0.18, Math.sin(i * 2.3) * 0.33], s: [1, 1, 0.5] });
  for (let i = 0; i < 4; i++) k.add(new C.SphereGeometry(0.05, 5, 3), spot, { p: [0, 1.4 + i * 0.22, 0.32 + i * 0.07 + 0.08], s: [1, 1, 0.5] });
  const obj = new THREE.Group(); obj.add(k.build('giraf'));
  return { obj, parts: {} };
}

export function elephant(): Critter {
  const k = new Kit();
  const body = '#a7acb8';
  k.add(new C.SphereGeometry(0.5, 10, 8), body, { p: [0, 0.8, 0], s: [0.95, 0.85, 1.25] });
  for (const [lx, lz] of [[-0.25, 0.32], [0.25, 0.32], [-0.25, -0.32], [0.25, -0.32]]) k.add(new C.CylinderGeometry(0.14, 0.15, 0.55, 7), body, { p: [lx, 0.27, lz] });
  k.add(new C.SphereGeometry(0.36, 9, 7), body, { p: [0, 1.05, 0.6] });
  for (const sx of [-1, 1]) k.add(new C.SphereGeometry(0.3, 8, 6), shade(body, 0.04), { p: [sx * 0.36, 1.05, 0.5], s: [0.3, 1, 0.9] });
  for (let i = 0; i < 4; i++) k.add(new C.CylinderGeometry(0.1 - i * 0.012, 0.11 - i * 0.012, 0.22, 6), body, { p: [0, 0.85 - i * 0.18, 0.92 + Math.sin(i * 0.5) * 0.06] });
  for (const sx of [-1, 1]) k.add(new C.ConeGeometry(0.04, 0.25, 5), '#fffaf0', { p: [sx * 0.15, 0.82, 0.88], r: [1.6, 0, 0] });
  eyes(k, 1.18, 0.9, 0.14, 0.05);
  const obj = new THREE.Group(); obj.add(k.build('olifant'));
  return { obj, parts: {} };
}

export function zebra(): Critter {
  const k = new Kit();
  k.add(new C.CapsuleGeometry(0.22, 0.45, 4, 8), '#ffffff', { p: [0, 0.6, 0], r: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 5; i++) k.add(new C.TorusGeometry(0.225, 0.03, 4, 10), '#26303f', { p: [0, 0.6, -0.25 + i * 0.12] });
  for (const [lx, lz] of [[-0.12, 0.22], [0.12, 0.22], [-0.12, -0.22], [0.12, -0.22]]) k.add(new C.CylinderGeometry(0.05, 0.04, 0.45, 5), '#ffffff', { p: [lx, 0.22, lz] });
  k.add(new C.CylinderGeometry(0.09, 0.12, 0.38, 6), '#ffffff', { p: [0, 0.9, 0.32], r: [0.6, 0, 0] });
  k.add(new C.SphereGeometry(0.15, 8, 6), '#ffffff', { p: [0, 1.06, 0.48], s: [0.9, 0.9, 1.35] });
  k.add(new C.SphereGeometry(0.08, 6, 4), '#26303f', { p: [0, 1.0, 0.66] });
  k.add(new C.BoxGeometry(0.04, 0.12, 0.35), '#26303f', { p: [0, 1.08, 0.28], r: [0.6, 0, 0] });
  eyes(k, 1.12, 0.58, 0.08, 0.04);
  const obj = new THREE.Group(); obj.add(k.build('zebra'));
  return { obj, parts: {} };
}

export function lion(): Critter {
  const k = new Kit();
  const fur = '#e3a548', mane = '#a8581f';
  k.add(new C.CapsuleGeometry(0.22, 0.4, 4, 8), fur, { p: [0, 0.45, -0.1], r: [Math.PI / 2, 0, 0] });
  for (const [lx, lz] of [[-0.13, 0.12], [0.13, 0.12], [-0.13, -0.3], [0.13, -0.3]]) k.add(new C.CylinderGeometry(0.06, 0.06, 0.3, 5), fur, { p: [lx, 0.15, lz] });
  k.add(new C.IcosahedronGeometry(0.33, 1), mane, { p: [0, 0.7, 0.25] });
  k.add(new C.SphereGeometry(0.22, 9, 7), fur, { p: [0, 0.7, 0.38] });
  k.add(new C.SphereGeometry(0.06, 5, 4), '#5a3720', { p: [0, 0.66, 0.6] });
  eyes(k, 0.77, 0.55, 0.09, 0.045);
  k.add(new C.CylinderGeometry(0.025, 0.025, 0.4, 4), fur, { p: [0, 0.55, -0.55], r: [-0.8, 0, 0] });
  k.add(new C.SphereGeometry(0.06, 5, 4), mane, { p: [0, 0.7, -0.7] });
  const obj = new THREE.Group(); obj.add(k.build('leeuw'));
  return { obj, parts: {} };
}

export function fish(body: string, fin: string): Critter {
  const k = new Kit();
  k.add(new C.SphereGeometry(0.18, 8, 6), body, { s: [0.55, 0.9, 1.3] });
  k.add(new C.ConeGeometry(0.14, 0.2, 4), fin, { p: [0, 0, -0.3], r: [-Math.PI / 2, 0, 0], s: [0.3, 1, 1] });
  k.add(new C.ConeGeometry(0.06, 0.12, 4), fin, { p: [0, 0.17, 0], s: [0.3, 1, 1] });
  for (const sx of [-0.07, 0.07]) k.add(new C.SphereGeometry(0.03, 5, 4), '#1d2430', { p: [sx, 0.04, 0.15] });
  const obj = new THREE.Group(); obj.add(k.build('vis'));
  return { obj, parts: {} };
}

export function turtle(): Critter {
  const k = new Kit();
  k.add(new C.SphereGeometry(0.4, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#4e8a4a', { p: [0, 0.05, 0], s: [1, 0.7, 1.2] });
  for (let i = 0; i < 5; i++) k.add(new C.CylinderGeometry(0.1, 0.1, 0.03, 6), '#78b06a', { p: [Math.cos(i * 1.26) * 0.2, 0.27, Math.sin(i * 1.26) * 0.25] });
  k.add(new C.SphereGeometry(0.13, 8, 6), '#8cc27a', { p: [0, 0.1, 0.5] });
  eyes(k, 0.16, 0.6, 0.06, 0.035);
  for (const [lx, lz] of [[-0.35, 0.25], [0.35, 0.25], [-0.3, -0.3], [0.3, -0.3]]) k.add(new C.SphereGeometry(0.1, 6, 4), '#8cc27a', { p: [lx, 0.02, lz], s: [1.4, 0.4, 0.8] });
  const obj = new THREE.Group(); obj.add(k.build('schildpad'));
  return { obj, parts: {} };
}

export function octopus(color = '#e77aa8'): Critter {
  const k = new Kit();
  k.add(new C.SphereGeometry(0.35, 10, 8), color, { p: [0, 0.6, 0], s: [1, 1.1, 1] });
  eyes(k, 0.62, 0.3, 0.12, 0.07);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    for (let j = 0; j < 3; j++) k.add(new C.SphereGeometry(0.08 - j * 0.015, 6, 4), shade(color, j * 0.03), { p: [Math.cos(a) * (0.25 + j * 0.15), 0.25 - j * 0.08, Math.sin(a) * (0.25 + j * 0.15)] });
  }
  const obj = new THREE.Group(); obj.add(k.build('octopus'));
  return { obj, parts: {} };
}

export function crab(color = '#e5533d'): Critter {
  const k = new Kit();
  k.add(new C.SphereGeometry(0.22, 9, 6), color, { p: [0, 0.15, 0], s: [1.3, 0.6, 1] });
  for (const sx of [-1, 1]) {
    k.add(new C.CylinderGeometry(0.015, 0.015, 0.15, 4), color, { p: [sx * 0.07, 0.3, 0.12] });
    k.add(new C.SphereGeometry(0.04, 5, 4), '#ffffff', { p: [sx * 0.07, 0.38, 0.12] });
    k.add(new C.SphereGeometry(0.1, 6, 4), color, { p: [sx * 0.33, 0.2, 0.2], s: [1, 0.7, 1] });
    for (let i = 0; i < 3; i++) k.add(new C.CylinderGeometry(0.015, 0.015, 0.2, 3), color, { p: [sx * 0.3, 0.06, -0.08 + i * 0.08], r: [0, 0, sx * 1.1] });
  }
  const obj = new THREE.Group(); obj.add(k.build('krab'));
  return { obj, parts: {} };
}

export function parrot(): Critter {
  const k = new Kit();
  k.add(new C.SphereGeometry(0.14, 8, 6), '#e5484d', { p: [0, 0.2, 0], s: [0.9, 1.3, 0.9] });
  k.add(new C.SphereGeometry(0.11, 8, 6), '#e5484d', { p: [0, 0.42, 0.04] });
  k.add(new C.ConeGeometry(0.04, 0.09, 4), '#f6d36b', { p: [0, 0.4, 0.15], r: [Math.PI / 2 + 0.5, 0, 0] });
  eyes(k, 0.46, 0.1, 0.06, 0.03);
  for (const sx of [-1, 1]) k.add(new C.SphereGeometry(0.08, 6, 4), '#3a8fd9', { p: [sx * 0.12, 0.22, -0.02], s: [0.4, 1.3, 0.8] });
  k.add(new C.BoxGeometry(0.08, 0.3, 0.03), '#f5c018', { p: [0, 0.02, -0.1], r: [0.4, 0, 0] });
  const obj = new THREE.Group(); obj.add(k.build('papegaai'));
  return { obj, parts: {} };
}

export function seaweed(k: Kit, x: number, z: number, h: number, color: string) {
  for (let i = 0; i < 5; i++) k.add(new C.SphereGeometry(0.09, 5, 4), i % 2 ? color : shade(color, 0.06), { p: [x + Math.sin(i * 1.3) * 0.07, 0.1 + i * h / 5, z], s: [0.8, 1.8, 0.5] });
}

export function egg(k: Kit, x: number, z: number, s: number, color: string, spot: string) {
  k.add(new C.SphereGeometry(0.2, 9, 7), color, { p: [x, 0.25 * s, z], s: [s, s * 1.3, s] });
  for (let i = 0; i < 3; i++) k.add(new C.SphereGeometry(0.04 * s, 5, 3), spot, { p: [x + Math.cos(i * 2.1) * 0.17 * s, (0.3 + i * 0.05) * s, z + Math.sin(i * 2.1) * 0.17 * s] });
}

export function nest(k: Kit, x: number, z: number, s: number, color = '#a7773f') {
  k.at([x, 0, z], 0, s, () => {
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; k.add(new C.CylinderGeometry(0.06, 0.06, 0.6, 4), i % 2 ? color : shade(color, -0.08), { p: [Math.cos(a) * 0.5, 0.15, Math.sin(a) * 0.5], r: [Math.PI / 2, -a + 0.4, 0.2] }); }
    k.add(new C.CylinderGeometry(0.55, 0.4, 0.18, 12), shade(color, -0.15), { p: [0, 0.07, 0] });
  });
}

export function clam(k: Kit, x: number, z: number, s: number, shell = '#f2b8c6', pearl = '#fffaf0') {
  k.at([x, 0, z], 0, s, () => {
    k.add(new C.SphereGeometry(0.7, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), shell, { p: [0, 0.02, 0], s: [1, 0.35, 0.9], r: [Math.PI, 0, 0] });
    k.add(new C.SphereGeometry(0.7, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), shade(shell, 0.04), { p: [0, 0.2, -0.45], s: [1, 0.35, 0.9], r: [-1.1, 0, 0] });
    for (let i = 0; i < 7; i++) k.add(new C.BoxGeometry(0.04, 0.02, 0.9), shade(shell, -0.08), { p: [-0.45 + i * 0.15, 0.48, -0.75], r: [-1.1 + Math.PI / 2, (i - 3) * 0.12, 0] });
    k.add(new C.SphereGeometry(0.2, 12, 9), pearl, { p: [0, 0.22, 0.05], layer: 'glow' });
  });
}
