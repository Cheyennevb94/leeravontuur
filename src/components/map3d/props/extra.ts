// Extra decor voor de maandwerelden: regenboog, vulkaan, ster, lichtjesslinger,
// vliegende schotel, kraters, ijspegels, rugzak ... Alles procedureel en lowpoly.
import * as THREE from 'three';
import { Kit, lumpy, shade } from './kit';

type K = Kit;
const C = THREE;

/** Regenboog als zes halve ringen (staat rechtop, opening naar beneden). */
export function rainbow(k: K, x: number, z: number, r: number, rotY = 0, colors = ['#e5484d', '#f28c28', '#f5c518', '#4fb06a', '#3a8fd9', '#8a5bd1']) {
  k.at([x, 0, z], rotY, 1, () => {
    colors.forEach((c, i) => k.add(new C.TorusGeometry(r - i * 0.17, 0.09, 4, 28, Math.PI), c, { p: [0, -0.05, 0], layer: 'glow' }));
  });
}

/** Vulkaan met gloeiende krater. Geeft de hoogte van de krater terug. */
export function volcano(k: K, x: number, z: number, h: number, rock: string, lava: string, rnd: () => number): number {
  const g = lumpy(new C.CylinderGeometry(h * 0.22, h * 0.62, h, 9, 2), h * 0.05, rnd);
  k.add(g, rock, { p: [x, h / 2 - 0.05, z] });
  k.add(new C.CylinderGeometry(h * 0.18, h * 0.2, 0.08, 9), lava, { p: [x, h - 0.02, z], layer: 'glow' });
  // gloeiende lavabollen rond de krater
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    k.add(new C.DodecahedronGeometry(0.13, 0), i % 2 ? lava : shade(lava, 0.08), { p: [x + Math.cos(a) * h * 0.2, h - 0.02, z + Math.sin(a) * h * 0.2], layer: 'glow' });
  }
  return h;
}

/** Vijfpuntige ster (dik), rechtop. */
export function star(k: K, x: number, y: number, z: number, s: number, color = '#ffd34d', glow = true) {
  const shape = new C.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.42 : 1;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r); else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  const g = new C.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: false });
  g.translate(0, 0, -0.15);
  k.add(g, color, { p: [x, y, z], s, layer: glow ? 'glow' : 'solid' });
}

/** Slinger met gloeiende lampjes tussen twee punten (doorhangend). */
export function fairyLights(k: K, a: [number, number, number], b: [number, number, number], colors: string[], n = 10) {
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const sag = Math.sin(t * Math.PI) * 0.35;
    k.add(new C.SphereGeometry(0.07, 6, 4), colors[i % colors.length], { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag, a[2] + (b[2] - a[2]) * t], layer: 'glow' });
  }
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n;
    const p0 = new C.Vector3(a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0 - Math.sin(t0 * Math.PI) * 0.35, a[2] + (b[2] - a[2]) * t0);
    const p1 = new C.Vector3(a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1 - Math.sin(t1 * Math.PI) * 0.35, a[2] + (b[2] - a[2]) * t1);
    const d = p1.clone().sub(p0);
    const g = new C.CylinderGeometry(0.012, 0.012, d.length(), 3);
    g.applyQuaternion(new C.Quaternion().setFromUnitVectors(new C.Vector3(0, 1, 0), d.normalize()));
    k.add(g, '#3b3b46', { p: [(p0.x + p1.x) / 2, (p0.y + p1.y) / 2, (p0.z + p1.z) / 2] });
  }
}

/** Paal (voor slingers). */
export function pole(k: K, x: number, z: number, h: number, color = '#6e4426') {
  k.add(new C.CylinderGeometry(0.04, 0.05, h, 5), color, { p: [x, h / 2, z] });
}

/** Vliegende schotel (apart object, kan rondvliegen). */
export function ufo(body = '#c4c8d6', glass = '#9fe3ff', lights = '#ffd34d'): THREE.Group {
  const k = new Kit();
  k.add(new C.CylinderGeometry(0.25, 0.9, 0.22, 16), body, { p: [0, 0, 0] });
  k.add(new C.CylinderGeometry(0.9, 0.55, 0.14, 16), shade(body, -0.12), { p: [0, -0.18, 0] });
  k.add(new C.SphereGeometry(0.42, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), glass, { p: [0, 0.1, 0], layer: 'glass' });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; k.add(new C.SphereGeometry(0.06, 5, 4), i % 2 ? lights : '#ff7ab6', { p: [Math.cos(a) * 0.78, -0.08, Math.sin(a) * 0.78], layer: 'glow' }); }
  // klein ruimtevriendje in de koepel
  k.add(new C.SphereGeometry(0.16, 8, 6), '#8fe07a', { p: [0, 0.25, 0] });
  for (const sx of [-0.06, 0.06]) k.add(new C.SphereGeometry(0.035, 5, 4), '#1d2430', { p: [sx, 0.29, 0.14] });
  return k.build('ufo');
}

/** Krater in de maangrond. */
export function crater(k: K, x: number, z: number, r: number, rim: string, floor: string) {
  k.add(new C.TorusGeometry(r, r * 0.22, 4, 14), rim, { p: [x, 0.02, z], r: [Math.PI / 2, 0, 0], s: [1, 1, 0.6] });
  k.add(new C.CircleGeometry(r * 0.92, 14), floor, { p: [x, 0.015, z], r: [-Math.PI / 2, 0, 0] });
}

/** Termietenheuvel (safari). */
export function mound(k: K, x: number, z: number, s: number, color = '#b7773e', rnd: () => number = Math.random) {
  k.add(lumpy(new C.ConeGeometry(0.35, 1.2, 6, 2), 0.06, rnd), color, { p: [x, 0.55 * s, z], s });
  k.add(lumpy(new C.ConeGeometry(0.18, 0.6, 5, 1), 0.04, rnd), shade(color, 0.04), { p: [x + 0.25 * s, 0.28 * s, z + 0.1 * s], s });
}

/** Rietpluimen (rond vijvers). */
export function reeds(k: K, x: number, z: number, s: number, color = '#6f8f3a', top = '#7a4a20') {
  k.at([x, 0, z], x * 1.3, s, () => {
    for (let i = 0; i < 4; i++) {
      const dx = (i - 1.5) * 0.09, tilt = (i - 1.5) * 0.12;
      k.add(new C.CylinderGeometry(0.015, 0.02, 0.8, 3), color, { p: [dx, 0.4, (i % 2) * 0.06], r: [0, 0, tilt] });
      if (i % 2 === 0) k.add(new C.CapsuleGeometry(0.035, 0.14, 2, 5), top, { p: [dx - tilt * 0.8, 0.82, (i % 2) * 0.06], r: [0, 0, tilt] });
    }
  });
}

/** Waterlelieblad met bloem. */
export function lilyPad(k: K, x: number, z: number, s: number, flower = '#ffb3c7') {
  k.add(new C.CylinderGeometry(0.28, 0.28, 0.02, 9, 1, false, 0.4, Math.PI * 1.8), '#4f9a45', { p: [x, 0.07, z], s });
  if (flower) k.add(new C.ConeGeometry(0.09, 0.12, 6), flower, { p: [x + 0.05 * s, 0.13, z], s });
}

/** Zeester. */
export function starfish(k: K, x: number, z: number, s: number, color = '#f28c28') {
  k.at([x, 0, z], x + z, s, () => {
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; k.add(new C.ConeGeometry(0.07, 0.3, 4), color, { p: [Math.cos(a) * 0.12, 0.04, Math.sin(a) * 0.12], r: [0, -a, Math.PI / 2], s: [1, 1, 0.5] }); }
    k.add(new C.CylinderGeometry(0.08, 0.08, 0.06, 6), shade(color, 0.04), { p: [0, 0.04, 0] });
  });
}

/** Lichtbundels door het water (onderwaterwereld). */
export function lightRays(k: K, n: number, rnd: () => number, color = '#e9fdff') {
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, r = 2 + rnd() * 4.5;
    const g = new C.CylinderGeometry(0.25, 0.9, 9, 6, 1, true);
    k.add(g, color, { p: [Math.cos(a) * r, 4.2, Math.sin(a) * r], r: [0.18, 0, 0.12], layer: 'glass' });
  }
}

/** Rugzak (eindmissie vakantie). */
export function backpack(k: K, x: number, z: number, rot: number, s: number, color = '#e5484d', pocket = '#f5c518') {
  k.at([x, 0, z], rot, s, () => {
    k.add(new C.BoxGeometry(0.6, 0.75, 0.35), color, { p: [0, 0.38, 0] });
    k.add(new C.CylinderGeometry(0.3, 0.3, 0.35, 10, 1, false, 0, Math.PI), color, { p: [0, 0.75, 0], r: [Math.PI / 2, 0, Math.PI / 2], s: [1, 1, 1] });
    k.add(new C.BoxGeometry(0.42, 0.3, 0.08), pocket, { p: [0, 0.28, 0.2] });
    k.add(new C.TorusGeometry(0.12, 0.025, 4, 10, Math.PI), shade(color, -0.2), { p: [0, 1.0, 0] });
    for (const sx of [-0.18, 0.18]) k.add(new C.BoxGeometry(0.07, 0.6, 0.05), shade(color, -0.2), { p: [sx, 0.45, -0.2] });
  });
}

/** Fiets (lowpoly). */
export function bicycle(k: K, x: number, z: number, rot: number, frame = '#3a8fd9') {
  k.at([x, 0, z], rot, 1, () => {
    for (const sx of [-0.38, 0.38]) k.add(new C.TorusGeometry(0.22, 0.03, 4, 14), '#2b2b2b', { p: [sx, 0.24, 0] });
    k.add(new C.CylinderGeometry(0.025, 0.025, 0.62, 4), frame, { p: [0, 0.34, 0], r: [0, 0, Math.PI / 2 - 0.25] });
    k.add(new C.CylinderGeometry(0.025, 0.025, 0.45, 4), frame, { p: [-0.18, 0.42, 0], r: [0, 0, -0.5] });
    k.add(new C.CylinderGeometry(0.025, 0.025, 0.45, 4), frame, { p: [0.28, 0.42, 0], r: [0, 0, 0.3] });
    k.add(new C.BoxGeometry(0.18, 0.04, 0.08), '#2b2b2b', { p: [-0.26, 0.62, 0] });
    k.add(new C.BoxGeometry(0.04, 0.04, 0.34), '#2b2b2b', { p: [0.34, 0.66, 0] });
  });
}

/** IJskristal / ijspiek. */
export function iceSpike(k: K, x: number, z: number, s: number, color = '#bfe6ff') {
  k.at([x, 0, z], x * 2, s, () => {
    k.add(new C.ConeGeometry(0.22, 1.1, 5), color, { p: [0, 0.55, 0], layer: 'glass' });
    k.add(new C.ConeGeometry(0.14, 0.7, 5), shade(color, 0.05), { p: [0.22, 0.35, 0.05], r: [0, 0, -0.3], layer: 'glass' });
    k.add(new C.ConeGeometry(0.12, 0.55, 5), shade(color, -0.04), { p: [-0.2, 0.28, 0.06], r: [0, 0, 0.35], layer: 'glass' });
  });
}

/** Vuurtoren-lichtje / toorts: paal met schaaltje (vlam apart). */
export function torch(k: K, x: number, z: number, h = 1.0, pole = '#5a3a24') {
  k.add(new C.CylinderGeometry(0.04, 0.05, h, 5), pole, { p: [x, h / 2, z] });
  k.add(new C.CylinderGeometry(0.13, 0.07, 0.14, 6), '#3a3a3a', { p: [x, h + 0.05, z] });
}

/** Steenboog (poort over het pad of decor). */
export function arch(k: K, x: number, z: number, rot: number, s: number, color: string) {
  k.at([x, 0, z], rot, s, () => {
    for (const sx of [-0.7, 0.7]) k.add(new C.BoxGeometry(0.3, 1.3, 0.3), color, { p: [sx, 0.65, 0] });
    k.add(new C.TorusGeometry(0.7, 0.15, 4, 12, Math.PI), shade(color, 0.04), { p: [0, 1.3, 0] });
  });
}

/** Fontein met gloeiend water. */
export function fountain(k: K, x: number, z: number, s: number, stone = '#e9e4f0', water = '#9fe3ff') {
  k.at([x, 0, z], 0, s, () => {
    k.add(new C.CylinderGeometry(0.75, 0.8, 0.28, 12), stone, { p: [0, 0.14, 0] });
    k.add(new C.CylinderGeometry(0.62, 0.62, 0.04, 12), water, { p: [0, 0.27, 0], layer: 'glow' });
    k.add(new C.CylinderGeometry(0.08, 0.12, 0.6, 6), stone, { p: [0, 0.55, 0] });
    k.add(new C.CylinderGeometry(0.32, 0.18, 0.1, 10), stone, { p: [0, 0.85, 0] });
    k.add(new C.SphereGeometry(0.2, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), water, { p: [0, 0.88, 0], layer: 'glow' });
  });
}

/** Rozenstruik (kasteel). */
export function roseBush(k: K, x: number, z: number, s: number, leaf = '#3f8f4e', rose = '#e5484d') {
  k.at([x, 0, z], x, s, () => {
    k.add(new C.IcosahedronGeometry(0.34, 0), leaf, { p: [0, 0.3, 0], s: [1, 0.85, 1] });
    for (let i = 0; i < 5; i++) { const a = i * 1.26; k.add(new C.DodecahedronGeometry(0.08, 0), rose, { p: [Math.cos(a) * 0.26, 0.42 + (i % 2) * 0.1, Math.sin(a) * 0.26] }); }
  });
}

/** Snoeiboompje (bol op stam), voor kasteeltuinen. */
export function topiary(k: K, x: number, z: number, s: number, leaf = '#4f9a45', pot = '#c4553b') {
  k.at([x, 0, z], 0, s, () => {
    k.add(new C.CylinderGeometry(0.2, 0.16, 0.28, 8), pot, { p: [0, 0.14, 0] });
    k.add(new C.CylinderGeometry(0.03, 0.03, 0.5, 4), '#6e4426', { p: [0, 0.5, 0] });
    k.add(new C.IcosahedronGeometry(0.3, 1), leaf, { p: [0, 0.85, 0] });
  });
}

/** Zandkasteeltje. */
export function sandcastle(k: K, x: number, z: number, s: number, sand = '#e8c98a') {
  k.at([x, 0, z], 0, s, () => {
    k.add(new C.CylinderGeometry(0.45, 0.5, 0.3, 8), sand, { p: [0, 0.15, 0] });
    for (const [tx, tz] of [[-0.3, 0.2], [0.3, 0.2], [0, -0.3]]) {
      k.add(new C.CylinderGeometry(0.13, 0.15, 0.4, 6), shade(sand, 0.03), { p: [tx, 0.5, tz] });
      k.add(new C.ConeGeometry(0.15, 0.2, 6), shade(sand, -0.04), { p: [tx, 0.8, tz] });
    }
    k.add(new C.BoxGeometry(0.02, 0.12, 0.1), '#e5484d', { p: [0, 1.0, -0.25] });
    k.add(new C.CylinderGeometry(0.008, 0.008, 0.3, 3), '#5b4636', { p: [0, 0.95, -0.3] });
  });
}

/** Steiger met palen (schateiland). */
export function pier(k: K, x: number, z: number, rot: number, len: number, wood = '#a26b3c') {
  k.at([x, 0, z], rot, 1, () => {
    for (let i = 0; i < Math.round(len / 0.24); i++) k.add(new C.BoxGeometry(0.2, 0.06, 0.9), i % 2 ? wood : shade(wood, -0.06), { p: [i * 0.24, 0.05, 0] });
    for (let i = 0; i <= Math.round(len / 0.8); i++) for (const sz of [-0.42, 0.42]) k.add(new C.CylinderGeometry(0.05, 0.05, 1.0, 5), shade(wood, -0.15), { p: [i * 0.8, -0.35, sz] });
  });
}

/** Zeilbootje (apart object). */
export function sailboat(hull = '#ffffff', sail = '#e5484d'): THREE.Group {
  const k = new Kit();
  const g = new C.CylinderGeometry(0.35, 0.22, 1.2, 8, 1, false, 0, Math.PI);
  g.rotateZ(Math.PI / 2); g.rotateX(Math.PI);
  k.add(g, hull, { p: [0, 0.2, 0] });
  k.add(new C.CylinderGeometry(0.025, 0.03, 1.1, 4), '#5a3720', { p: [0, 0.75, 0] });
  const s = new C.ConeGeometry(0.4, 0.9, 3);
  k.add(s, sail, { p: [0.12, 0.8, 0], s: [1, 1, 0.08] });
  return k.build('bootje');
}

/** Graafplek met een X (schatkaart). */
export function xMark(k: K, x: number, z: number, s: number, color = '#c4553b') {
  for (const r of [Math.PI / 4, -Math.PI / 4]) k.add(new C.BoxGeometry(0.9, 0.03, 0.16), color, { p: [x, 0.04, z], r: [0, r, 0], s });
}

/** Schep. */
export function shovel(k: K, x: number, z: number, rot: number) {
  k.at([x, 0, z], rot, 1, () => {
    k.add(new C.CylinderGeometry(0.03, 0.03, 0.9, 4), '#8a5a2c', { p: [0, 0.55, 0], r: [0, 0, 0.35] });
    k.add(new C.BoxGeometry(0.22, 0.28, 0.03), '#9aa3b5', { p: [0.17, 0.1, 0], r: [0, 0, 0.35] });
  });
}

/** Satellietschotel. */
export function dish(k: K, x: number, z: number, rot: number, s: number) {
  k.at([x, 0, z], rot, s, () => {
    k.add(new C.CylinderGeometry(0.06, 0.1, 0.8, 6), '#9aa3b5', { p: [0, 0.4, 0] });
    k.add(new C.SphereGeometry(0.5, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2.6), '#e8ebf3', { p: [0, 0.95, 0.12], r: [-2.1, 0, 0] });
    k.add(new C.SphereGeometry(0.06, 6, 4), '#ff7ab6', { p: [0, 1.0, 0.5], layer: 'glow' });
  });
}

/** Zwevend gloeiend boek (betoverd kasteel), apart object. */
export function magicBook(cover = '#7d2f82', page = '#fffaf0'): THREE.Group {
  const k = new Kit();
  k.add(new C.BoxGeometry(0.5, 0.06, 0.36), cover, { p: [-0.13, 0, 0], r: [0, 0, 0.25] });
  k.add(new C.BoxGeometry(0.5, 0.06, 0.36), cover, { p: [0.13, 0, 0], r: [0, 0, -0.25] });
  k.add(new C.BoxGeometry(0.22, 0.05, 0.32), page, { p: [-0.12, 0.05, 0], r: [0, 0, 0.25], layer: 'glow' });
  k.add(new C.BoxGeometry(0.22, 0.05, 0.32), page, { p: [0.12, 0.05, 0], r: [0, 0, -0.25], layer: 'glow' });
  return k.build('toverboek');
}

/** Ballon aan een touwtje (apart object). */
export function balloon(color: string): THREE.Group {
  const k = new Kit();
  k.add(new C.SphereGeometry(0.22, 9, 7), color, { p: [0, 0.9, 0], s: [1, 1.15, 1] });
  k.add(new C.ConeGeometry(0.04, 0.06, 4), color, { p: [0, 0.63, 0], r: [Math.PI, 0, 0] });
  k.add(new C.CylinderGeometry(0.006, 0.006, 0.6, 3), '#ffffff', { p: [0, 0.3, 0] });
  return k.build('ballon');
}

/** Medaille aan een lint. */
export function medal(k: K, x: number, y: number, z: number, s: number, color = '#f5c518') {
  k.add(new C.CylinderGeometry(0.16, 0.16, 0.04, 12), color, { p: [x, y, z], r: [Math.PI / 2, 0, 0], s, layer: 'glow' });
  k.add(new C.BoxGeometry(0.1, 0.3, 0.02), '#3a8fd9', { p: [x, y + 0.25 * s, z - 0.01], s });
}

/** Loopbaan: ovaal lint met witte lijnen. */
export function track(k: K, x: number, z: number, rx: number, rz: number, color = '#d8664a') {
  const n = 40;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
    const p0 = new C.Vector2(Math.cos(a0) * rx, Math.sin(a0) * rz), p1 = new C.Vector2(Math.cos(a1) * rx, Math.sin(a1) * rz);
    const d = p1.clone().sub(p0);
    k.add(new C.BoxGeometry(d.length() + 0.02, 0.03, 0.55), color, { p: [x + (p0.x + p1.x) / 2, 0.03, z + (p0.y + p1.y) / 2], r: [0, -Math.atan2(d.y, d.x), 0] });
    if (i % 2 === 0) k.add(new C.BoxGeometry(d.length() * 0.8, 0.035, 0.03), '#ffffff', { p: [x + (p0.x + p1.x) / 2, 0.04, z + (p0.y + p1.y) / 2], r: [0, -Math.atan2(d.y, d.x), 0] });
  }
}
