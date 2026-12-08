// Bouwdoos voor procedurele 3D-objecten.
// Alle kleine vormen (boom, dak, steen ...) worden met hun kleur in één
// geometrie samengevoegd: zo tekent een hele wereld in een handvol draw calls.
// Lage polycount, flat shading, geen texturen van buitenaf.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type Layer = 'solid' | 'glow' | 'glass';
type V3 = [number, number, number];
export interface PartOpts { p?: V3; r?: V3; s?: number | V3; layer?: Layer }

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();
const tmpS = new THREE.Vector3();
const tmpP = new THREE.Vector3();

function prep(g: THREE.BufferGeometry, keepColor = false): THREE.BufferGeometry {
  const ng = g.index ? g.toNonIndexed() : g.clone();
  g.dispose();
  for (const name of Object.keys(ng.attributes)) if (name !== 'position' && name !== 'normal' && !(keepColor && name === 'color')) ng.deleteAttribute(name);
  if (!ng.attributes.normal) ng.computeVertexNormals();
  return ng;
}

export class Kit {
  private parts: Record<Layer, THREE.BufferGeometry[]> = { solid: [], glow: [], glass: [] };
  private stack: THREE.Matrix4[] = [new THREE.Matrix4()];

  private get top() { return this.stack[this.stack.length - 1]; }

  /** Werk tijdelijk in een verschoven/gedraaide/geschaalde ruimte. */
  at(p: V3, rotY: number, scale: number | V3, fn: () => void): this {
    tmpE.set(0, rotY, 0);
    tmpQ.setFromEuler(tmpE);
    if (typeof scale === 'number') tmpS.set(scale, scale, scale); else tmpS.set(...scale);
    tmpP.set(...p);
    const m = new THREE.Matrix4().compose(tmpP, tmpQ, tmpS);
    this.stack.push(this.top.clone().multiply(m));
    try { fn(); } finally { this.stack.pop(); }
    return this;
  }

  /** Voeg een vorm toe in een effen kleur. De geometrie wordt overgenomen. */
  add(geo: THREE.BufferGeometry, color: THREE.ColorRepresentation, o: PartOpts = {}): this {
    const g = prep(geo);
    tmpE.set(...(o.r ?? [0, 0, 0]));
    tmpQ.setFromEuler(tmpE);
    const s = o.s ?? 1;
    if (typeof s === 'number') tmpS.set(s, s, s); else tmpS.set(...s);
    tmpP.set(...(o.p ?? [0, 0, 0]));
    tmpM.compose(tmpP, tmpQ, tmpS);
    g.applyMatrix4(this.top.clone().multiply(tmpM));
    paint(g, color);
    this.parts[o.layer ?? 'solid'].push(g);
    return this;
  }

  /** Voeg een geometrie toe die al vertex-kleuren heeft (bv. terrein). */
  addColored(geo: THREE.BufferGeometry, layer: Layer = 'solid'): this {
    const g = prep(geo, true);
    if (!g.getAttribute('color')) paint(g, '#ffffff');
    g.applyMatrix4(this.top);
    this.parts[layer].push(g);
    return this;
  }

  get empty() { return !this.parts.solid.length && !this.parts.glow.length && !this.parts.glass.length; }

  /** Eén object met maximaal drie meshes (gewoon, gloeiend, doorschijnend). */
  build(name = 'kit'): THREE.Group {
    const group = new THREE.Group();
    group.name = name;
    const mk = (layer: Layer) => {
      const list = this.parts[layer];
      if (!list.length) return;
      const merged = mergeGeometries(list, false);
      list.forEach((g) => g.dispose());
      if (!merged) return;
      merged.computeBoundingSphere();
      const mat = layer === 'glow'
        ? new THREE.MeshBasicMaterial({ vertexColors: true })
        : layer === 'glass'
          ? new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.72, roughness: 0.25, flatShading: true, depthWrite: false })
          : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, flatShading: true });
      const mesh = new THREE.Mesh(merged, mat);
      mesh.name = `${name}-${layer}`;
      if (layer === 'glass') mesh.renderOrder = 2;
      group.add(mesh);
    };
    mk('solid'); mk('glow'); mk('glass');
    this.parts = { solid: [], glow: [], glass: [] };
    return group;
  }
}

const tmpC = new THREE.Color();
export function paint(g: THREE.BufferGeometry, color: THREE.ColorRepresentation) {
  tmpC.set(color);
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = tmpC.r; arr[i * 3 + 1] = tmpC.g; arr[i * 3 + 2] = tmpC.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
}

/** Kleur iets lichter of donkerder maken (voor variatie). */
export function shade(color: string, l: number, s = 0): string {
  return '#' + new THREE.Color(color).offsetHSL(0, s, l).getHexString();
}

/** Ruim alles onder een object op (geometrie, materialen, texturen). */
export function disposeTree(root: THREE.Object3D) {
  const seen = new Set<unknown>();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry && !seen.has(m.geometry)) { seen.add(m.geometry); m.geometry.dispose(); }
    const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
    for (const mat of mats) {
      if (seen.has(mat)) continue;
      seen.add(mat);
      for (const v of Object.values(mat as unknown as Record<string, unknown>)) {
        if (v && typeof v === 'object' && (v as THREE.Texture).isTexture && !seen.has(v)) { seen.add(v); (v as THREE.Texture).dispose(); }
      }
      (mat as THREE.Material).dispose();
    }
  });
}

/** Wiebelige rots of berg: vertices een beetje verplaatst (deterministisch). */
export function lumpy<G extends THREE.BufferGeometry>(g: G, amount: number, rnd: () => number): G {
  const pos = g.attributes.position as THREE.BufferAttribute;
  const map = new Map<string, [number, number, number]>();
  for (let i = 0; i < pos.count; i++) {
    const key = `${pos.getX(i).toFixed(3)},${pos.getY(i).toFixed(3)},${pos.getZ(i).toFixed(3)}`;
    let d = map.get(key);
    if (!d) { d = [(rnd() - 0.5) * amount, (rnd() - 0.5) * amount, (rnd() - 0.5) * amount]; map.set(key, d); }
    pos.setXYZ(i, pos.getX(i) + d[0], pos.getY(i) + d[1], pos.getZ(i) + d[2]);
  }
  g.computeVertexNormals();
  return g;
}
