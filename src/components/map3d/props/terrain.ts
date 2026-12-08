// Zwevend eiland, bergen, heuvels en paden.
import * as THREE from 'three';
import { Kit, lumpy, paint, shade } from './kit';
import { seeded, type Pt } from '../layout';

export type IslandStyle = 'rock' | 'cloud' | 'sea';
export interface IslandOpts { radius: number; top: string; side: string; rock: [string, string]; seed: number; style?: IslandStyle; lip?: string }

/** Rand van het eiland: niet perfect rond, wel altijd dezelfde vorm per wereld. */
export function edgeFactor(angle: number, seed: number): number {
  return 1 + 0.05 * Math.sin(3 * angle + seed) + 0.035 * Math.sin(7 * angle + seed * 2.1) + 0.02 * Math.sin(13 * angle + seed * 0.7);
}

function shapeEdge(g: THREE.BufferGeometry, seed: number) {
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r < 0.01) continue;
    const f = edgeFactor(Math.atan2(z, x), seed);
    pos.setX(i, x * f); pos.setZ(i, z * f);
  }
}

/** Kleur per vertex: bovenkant = gras/zand/sneeuw, zijkant = aarde met verloop. */
function colorByNormal(g: THREE.BufferGeometry, top: string, side: string, sideLow: string, yTop: number, yBottom: number) {
  const ng = g.index ? g.toNonIndexed() : g;
  ng.computeVertexNormals();
  const pos = ng.attributes.position as THREE.BufferAttribute;
  const nor = ng.attributes.normal as THREE.BufferAttribute;
  const cols = new Float32Array(pos.count * 3);
  const cTop = new THREE.Color(top), cSide = new THREE.Color(side), cLow = new THREE.Color(sideLow), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    if (nor.getY(i) > 0.7) c.copy(cTop);
    else c.copy(cSide).lerp(cLow, THREE.MathUtils.clamp((yTop - pos.getY(i)) / (yTop - yBottom || 1), 0, 1));
    cols.set([c.r, c.g, c.b], i * 3);
  }
  ng.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return ng;
}

export function island(k: Kit, o: IslandOpts) {
  const R = o.radius;
  const rnd = seeded(o.seed);
  const style = o.style ?? 'rock';
  if (style === 'cloud') {
    // Wolkeneiland: plat bovenvlak met dikke wolkenbollen rondom en eronder.
    const top = new THREE.CylinderGeometry(R, R * 0.95, 0.5, 40, 1);
    shapeEdge(top, o.seed);
    top.translate(0, -0.25, 0);
    k.addColored(colorByNormal(top, o.top, o.side, o.side, 0, -0.5));
    const puff = (x: number, y: number, z: number, r: number, c: string) => k.add(new THREE.IcosahedronGeometry(r, 1), c, { p: [x, y, z] });
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      const f = edgeFactor(a, o.seed) * R;
      puff(Math.cos(a) * f, -0.35 + rnd() * 0.2, Math.sin(a) * f, 0.7 + rnd() * 0.45, i % 3 ? o.top : o.side);
    }
    for (let i = 0; i < 16; i++) {
      const a = rnd() * Math.PI * 2, r = rnd() * R * 0.75;
      puff(Math.cos(a) * r, -1.1 - rnd() * 1.2, Math.sin(a) * r, 1.1 + rnd() * 0.8, i % 2 ? o.rock[0] : o.rock[1]);
    }
    return;
  }
  // Bovenste laag (gras/zand/sneeuw) met een klein "randje" eroverheen
  const top = new THREE.CylinderGeometry(R, R * 0.97, 0.7, 44, 1);
  shapeEdge(top, o.seed);
  top.translate(0, -0.35, 0);
  k.addColored(colorByNormal(top, o.top, o.side, shade(o.side, -0.08), 0, -0.7));
  const lip = new THREE.CylinderGeometry(R * 1.015, R * 1.0, 0.16, 44, 1);
  shapeEdge(lip, o.seed);
  lip.translate(0, -0.06, 0);
  k.addColored(colorByNormal(lip, o.top, o.lip ?? shade(o.top, -0.06), o.lip ?? shade(o.top, -0.1), 0, -0.14));
  if (style === 'sea') {
    // Strand dat in de zee loopt (geen zwevende rots eronder).
    const beach = new THREE.CylinderGeometry(R * 1.18, R * 1.3, 0.8, 44, 1);
    shapeEdge(beach, o.seed + 1);
    beach.translate(0, -0.75, 0);
    k.addColored(colorByNormal(beach, o.side, o.side, shade(o.side, -0.1), -0.35, -1.15));
    return;
  }
  // Zwevende rotsonderkant in twee lagen
  const layers: [number, number, number, string][] = [[R * 0.97, 1.6, -0.7, o.rock[0]], [R * 0.78, 3.4, -2.3, o.rock[1]]];
  for (const [r, h, y, c] of layers) {
    const g = new THREE.ConeGeometry(r, h, 16, 2);
    g.rotateX(Math.PI);
    shapeEdge(g, o.seed + 3);
    lumpy(g, 0.35, rnd);
    k.add(g, c, { p: [0, y - h / 2, 0] });
  }
  const tip = new THREE.ConeGeometry(R * 0.42, 3.4, 9, 1);
  tip.rotateX(Math.PI);
  lumpy(tip, 0.3, rnd);
  k.add(tip, shade(o.rock[1], -0.08), { p: [0.6, -5.5, -0.4] });
}

/** Kleine zwevende rotsjes rond het eiland (bewegen zachtjes op en neer). */
export function floatingRocks(o: IslandOpts, count = 5): THREE.Group {
  const rnd = seeded(o.seed + 77);
  const g = new THREE.Group();
  g.name = 'zwevende-rotsjes';
  for (let i = 0; i < count; i++) {
    const k = new Kit();
    // niet vooraan (tussen camera en eiland), wel achter en opzij
    const a = Math.PI * 0.9 + (i / Math.max(1, count - 1)) * Math.PI * 1.2 + (rnd() - 0.5) * 0.3;
    const r = o.radius + 1.6 + rnd() * 1.6;
    const s = 0.35 + rnd() * 0.45;
    const rock = lumpy(new THREE.ConeGeometry(s * 1.3, s * 2.4, 7, 1), 0.15, rnd);
    rock.rotateX(Math.PI);
    k.add(rock, o.rock[0], { p: [0, -s * 1.2, 0] });
    k.add(new THREE.CylinderGeometry(s * 1.32, s * 1.3, 0.2, 7), o.top, { p: [0, 0, 0] });
    const m = k.build('rotsje');
    m.position.set(Math.cos(a) * r, -0.8 - rnd() * 1.8, Math.sin(a) * r);
    m.userData.bob = rnd() * Math.PI * 2;
    g.add(m);
  }
  return g;
}

export function mountain(k: Kit, x: number, z: number, h: number, color: string, cap: string | null, rnd: () => number, r = h * 0.6) {
  const g = lumpy(new THREE.ConeGeometry(r, h, 7, 2), h * 0.06, rnd);
  k.add(g, color, { p: [x, h / 2 - 0.05, z] });
  if (cap) {
    const c = new THREE.ConeGeometry(r * 0.38, h * 0.36, 7, 1);
    k.add(c, cap, { p: [x, h * 0.83, z] });
  }
}

export function hill(k: Kit, x: number, z: number, r: number, color: string) {
  const g = new THREE.SphereGeometry(r, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2);
  k.add(g, color, { p: [x, -0.02, z], s: [1, 0.55, 1] });
}

/** Plat lint langs een kromme (pad, rivier). Heeft uv's voor stromend water. */
export function ribbon(points: THREE.Vector3[], width: number, segments = 64, closed = false): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points, closed, 'catmullrom', 0.5);
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const len = curve.getLength();
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t);
    const side = new THREE.Vector3().crossVectors(up, tan).normalize().multiplyScalar(width / 2);
    pos.push(p.x - side.x, p.y, p.z - side.z, p.x + side.x, p.y, p.z + side.z);
    uv.push(0, t * len / width, 1, t * len / width);
    if (i < segments) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Het leerpad: zandweg met donkere rand, door alle weken naar de eindmissie. */
export function trailPath(k: Kit, pts: Pt[], color: string, edge: string) {
  if (pts.length < 2) return;
  const v = pts.map((p) => new THREE.Vector3(p.x, 0.035, p.z));
  const under = ribbon(v.map((p) => p.clone().setY(0.02)), 1.15, 90);
  k.add(under, edge);
  k.add(ribbon(v, 0.85, 90), color);
}

/** Stapstenen langs het pad (sfeer, geen betekenis). */
export function pathPebbles(k: Kit, pts: Pt[], color: string, rnd: () => number) {
  if (pts.length < 2) return;
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p.x, 0, p.z)));
  for (let i = 1; i < 40; i++) {
    const t = i / 40;
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t);
    const side = (i % 2 ? 1 : -1) * (0.62 + rnd() * 0.1);
    k.add(new THREE.DodecahedronGeometry(0.08 + rnd() * 0.05, 0), color, { p: [p.x - tan.z * side, 0.04, p.z + tan.x * side], s: [1, 0.5, 1] });
  }
}

export { paint };
