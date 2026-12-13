/**
 * Procedureel 3D-chibi-personage (Three.js, geen externe modellen of afbeeldingen).
 *
 * PUBLIEKE API (ook voor de 3D-avonturenkaart):
 *
 *   import { buildAvatarMesh, disposeAvatarMesh, animateAvatar, AVATAR_HEIGHT } from '../avatar3d/buildAvatar';
 *
 *   const g = buildAvatarMesh(look, { pet: true, shadow: true });
 *   g.scale.setScalar(0.35);          // het figuurtje is ±AVATAR_HEIGHT (3,1) eenheden hoog
 *   g.position.set(x, 0, z);          // voeten staan op y = 0, het gezicht kijkt naar +z
 *   scene.add(g);
 *   // optioneel, in je eigen render-lus (t = seconden sinds de start van de animatie):
 *   const busy = animateAvatar(g, 'zwaaien', t, reducedMotion);   // false = animatie klaar
 *   // opruimen (geometrieën, materialen, texturen):
 *   scene.remove(g); disposeAvatarMesh(g);
 *
 * - `look` is een AvatarLook (src/domain/avatar.ts); gebruik `lookOf(child.avatar)`.
 *   Geen look (emoji-avatar)? Dan `DEFAULT_LOOK` of een eigen markering.
 * - Lage polycount (± 25–45k driehoeken met huisdier), geen schaduwen nodig
 *   (een zachte schaduwvlek zit in de groep als `shadow: true`).
 * - Materialen zijn MeshStandardMaterial; met een omgevingslicht (RoomEnvironment)
 *   glanzen de ogen mooier, maar een Hemisphere- + DirectionalLight volstaat.
 * - Alle geometrieën/materialen/texturen horen bij deze groep: disposeAvatarMesh ruimt alles op.
 */
import * as THREE from 'three';
import {
  ACCESSORY_BY_ID, CLOTH_COLORS, EYE_COLORS, HAIR_COLORS, OUTFIT_BY_ID, PET_BY_ID, SKIN_TONES, isScarf,
  type AvatarAnimation, type AvatarLook, type FaceShape, type ShoeStyle
} from '../../domain/avatar';

export const AVATAR_HEIGHT = 3.1;

export interface BuildOptions {
  /** Huisdier mee tonen (standaard true). */
  pet?: boolean;
  /** Zachte schaduwvlek onder de voeten (standaard true). */
  shadow?: boolean;
  /** Aantal segmenten: 'laag' voor kleine plekken of veel figuren (kaart). */
  detail?: 'laag' | 'normaal';
}

export interface AvatarRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  pet: THREE.Group | null;
  smile: THREE.Object3D;
  open: THREE.Object3D;
}

// ---------------------------------------------------------------------------
// Hulpjes: één "kit" per figuur houdt alles bij wat opgeruimd moet worden.
// ---------------------------------------------------------------------------
type MatOpts = { rough?: number; metal?: number; emissive?: string; emissiveIntensity?: number; opacity?: number; map?: THREE.Texture; side?: THREE.Side; basic?: boolean };

class Kit {
  disposables: { dispose(): void }[] = [];
  private mats = new Map<string, THREE.Material>();
  private geos = new Map<string, { dispose(): void }>();
  constructor(public seg: number) {}
  mat(color: string, o: MatOpts = {}): THREE.Material {
    const key = `${color}|${o.rough ?? ''}|${o.metal ?? ''}|${o.emissive ?? ''}|${o.emissiveIntensity ?? ''}|${o.opacity ?? ''}|${o.map?.uuid ?? ''}|${o.side ?? ''}|${o.basic ? 1 : 0}`;
    let m = this.mats.get(key);
    if (!m) {
      if (o.basic) m = new THREE.MeshBasicMaterial({ color, transparent: o.opacity !== undefined, opacity: o.opacity ?? 1, side: o.side ?? THREE.FrontSide, map: o.map ?? null });
      else m = new THREE.MeshStandardMaterial({
        color, roughness: o.rough ?? 0.62, metalness: o.metal ?? 0, map: o.map ?? null,
        emissive: o.emissive ?? '#000000', emissiveIntensity: o.emissiveIntensity ?? 0,
        transparent: o.opacity !== undefined, opacity: o.opacity ?? 1, side: o.side ?? THREE.FrontSide, depthWrite: o.opacity === undefined || o.opacity > 0.6
      });
      this.mats.set(key, m);
      this.disposables.push(m);
    }
    return m;
  }
  /** Huid: een vleugje eigen licht maakt de schaduwen zacht en warm. */
  skin(hex: string) { return this.mat(hex, { rough: 0.55, emissive: hex, emissiveIntensity: 0.12 }); }
  geo<G extends { dispose(): void }>(key: string, make: () => G): G {
    let g = this.geos.get(key) as G | undefined;
    if (!g) { g = make(); this.geos.set(key, g); this.disposables.push(g); }
    return g;
  }
  own<T extends { dispose(): void }>(x: T): T { this.disposables.push(x); return x; }
  sphere() { return this.geo('sphere', () => new THREE.SphereGeometry(1, Math.max(12, this.seg), Math.max(8, Math.round(this.seg * 0.66)))); }
  capsule(r: number, l: number) { return this.geo(`cap${r}|${l}`, () => new THREE.CapsuleGeometry(r, l, 4, Math.max(10, Math.round(this.seg * 0.6)))); }
  cyl(rt: number, rb: number, h: number, open = false, ts = 0, tl = Math.PI * 2) {
    return this.geo(`cyl${rt}|${rb}|${h}|${open}|${ts}|${tl}`, () => new THREE.CylinderGeometry(rt, rb, h, Math.max(10, this.seg), 1, open, ts, tl));
  }
  cone(r: number, h: number, s = 12) { return this.geo(`cone${r}|${h}|${s}`, () => new THREE.ConeGeometry(r, h, s)); }
  torus(r: number, t: number, arc = Math.PI * 2) { return this.geo(`tor${r}|${t}|${arc}`, () => new THREE.TorusGeometry(r, t, 8, Math.max(12, this.seg), arc)); }
  box(w: number, h: number, d: number) { return this.geo(`box${w}|${h}|${d}`, () => new THREE.BoxGeometry(w, h, d)); }
}

const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, pos?: [number, number, number], scale?: [number, number, number] | number, rot?: [number, number, number]) {
  const m = new THREE.Mesh(geo, mat);
  if (pos) m.position.set(...pos);
  if (scale !== undefined) typeof scale === 'number' ? m.scale.setScalar(scale) : m.scale.set(...scale);
  if (rot) m.rotation.set(...rot);
  return m;
}

/** Ellipsoïde = bol met schaal. */
function ell(k: Kit, mat: THREE.Material, pos: [number, number, number], s: [number, number, number], rot?: [number, number, number]) {
  return mesh(k.sphere(), mat, pos, s, rot);
}

function shade(hex: string, l: number): string {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.max(0, Math.min(1, hsl.l + l)));
  return `#${c.getHexString()}`;
}

// ---------------------------------------------------------------------------
// Patronen (CanvasTexture, procedureel)
// ---------------------------------------------------------------------------
type Pattern = 'sterren' | 'strepen' | 'stippen' | 'regenboog' | 'ruit';
function patternTexture(k: Kit, kind: Pattern, base: string, accent: string): THREE.Texture {
  return k.geo(`pat${kind}${base}${accent}`, () => {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const g = c.getContext('2d')!;
    g.fillStyle = base; g.fillRect(0, 0, 128, 128);
    g.fillStyle = accent;
    if (kind === 'strepen') for (let y = 0; y < 128; y += 32) g.fillRect(0, y, 128, 14);
    else if (kind === 'stippen') for (let y = 12; y < 128; y += 32) for (let x = (y / 32) % 2 ? 28 : 12; x < 128; x += 32) { g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.fill(); }
    else if (kind === 'regenboog') { const cols = ['#ff8fab', '#ffb38a', '#ffd166', '#9be3b0', '#7bd3f2', '#b69cff']; cols.forEach((col, i) => { g.fillStyle = col; g.fillRect(0, (i * 128) / 6, 128, 128 / 6 + 1); }); }
    else if (kind === 'ruit') { for (let y = 0; y < 128; y += 32) for (let x = 0; x < 128; x += 32) if (((x + y) / 32) % 2 === 0) g.fillRect(x, y, 32, 32); }
    else {
      const star = (cx: number, cy: number, r: number) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? r * 0.45 : r; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); g.fill(); };
      star(24, 26, 11); star(84, 18, 8); star(60, 70, 12); star(110, 84, 9); star(20, 104, 8); star(96, 118, 6);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(kind === 'regenboog' ? 1 : 2, kind === 'regenboog' ? 1 : 2);
    return t;
  });
}

function radialTexture(k: Kit, inner: string, outer: string): THREE.Texture {
  return k.geo(`rad${inner}${outer}`, () => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, inner); gr.addColorStop(1, outer);
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
}

// ---------------------------------------------------------------------------
// Hoofd en gezicht
// ---------------------------------------------------------------------------
const R = 0.86; // straal van het hoofd
const HEAD_Y = 2.3;

function shapeFn(face: FaceShape): (v: THREE.Vector3) => void {
  switch (face) {
    case 'ovaal': return (v) => { v.x *= 0.92; v.y *= 1.05; v.z *= 0.93; };
    case 'hart': return (v) => { v.x *= 1.05 - (v.y < 0 ? 0.24 * v.y * v.y : 0); v.y *= 0.96; v.z *= 0.93; };
    case 'breed': return (v) => { v.x *= 1.1; v.y *= 0.92; v.z *= 0.95; };
    default: return (v) => { v.x *= 1.0; v.y *= 0.95; v.z *= 0.93; };
  }
}

/** Vervormt een eenheidsbol-geometrie volgens de gezichtsvorm en schaalt ze. */
function deform(geo: THREE.BufferGeometry, face: FaceShape, radius: number) {
  const f = shapeFn(face);
  const p = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    f(v);
    v.multiplyScalar(radius);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

interface Surface { (x: number, y: number): { p: THREE.Vector3; n: THREE.Vector3 } }

/** Punt + normaal op het gezicht (raycast van voren), in lokale hoofdcoördinaten. */
function makeSurface(headGeo: THREE.BufferGeometry): Surface {
  const probe = new THREE.Mesh(headGeo, new THREE.MeshBasicMaterial({ side: THREE.FrontSide }));
  probe.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  return (x, y) => {
    ray.set(v3(x, y, 4), v3(0, 0, -1));
    const hit = ray.intersectObject(probe, false)[0];
    if (!hit) return { p: v3(x, y, 0.5), n: v3(0, 0, 1) };
    const n = hit.face ? hit.face.normal.clone() : v3(0, 0, 1);
    // Gladde normaal: richting vanuit het centrum, licht gemengd met de vlaknormaal.
    const smooth = hit.point.clone().normalize();
    return { p: hit.point.clone(), n: smooth.lerp(n, 0.3).normalize() };
  };
}

/** Zet een object op het gezicht, met z-as langs de normaal. */
function onFace(obj: THREE.Object3D, s: { p: THREE.Vector3; n: THREE.Vector3 }, lift = 0, roll = 0) {
  obj.position.copy(s.p).addScaledVector(s.n, lift);
  obj.quaternion.setFromUnitVectors(v3(0, 0, 1), s.n);
  if (roll) obj.rotateZ(roll);
  return obj;
}

function starShape(r: number): THREE.Shape {
  const sh = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    i ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  return sh;
}

/** Groot glanzend oog met iris, pupil en twee lichtpuntjes. Ook gebruikt voor huisdieren. */
function eye(k: Kit, iris: string, size = 1, style: 'glans' | 'wimpers' | 'sterren' = 'glans', side = 1): THREE.Group {
  const g = new THREE.Group();
  const dark = k.mat('#1f1526', { rough: 0.2 });
  g.add(ell(k, dark, [0, 0, 0], [0.155 * size, 0.2 * size, 0.06 * size]));
  g.add(ell(k, k.mat(iris, { rough: 0.15, emissive: iris, emissiveIntensity: 0.25 }), [0, -0.035 * size, 0.022 * size], [0.12 * size, 0.14 * size, 0.045 * size]));
  g.add(ell(k, k.mat('#140d18', { rough: 0.15 }), [0, -0.02 * size, 0.04 * size], [0.07 * size, 0.09 * size, 0.035 * size]));
  const white = k.mat('#ffffff', { basic: true });
  if (style === 'sterren') {
    const sg = k.geo('star', () => new THREE.ShapeGeometry(starShape(0.07), 1));
    g.add(mesh(sg, white, [-0.035 * size, 0.06 * size, 0.08 * size], size));
  } else {
    const disc = k.geo('disc', () => new THREE.CircleGeometry(1, 16));
    g.add(mesh(disc, white, [-0.045 * size, 0.07 * size, 0.075 * size], [0.055 * size, 0.06 * size, 1]));
    g.add(mesh(disc, white, [0.05 * size, -0.065 * size, 0.07 * size], 0.026 * size));
  }
  if (style === 'wimpers') {
    const lash = k.capsule(0.012, 0.06);
    const lm = k.mat('#1f1526');
    for (let i = 0; i < 3; i++) {
      const a = 0.5 + i * 0.35;
      g.add(mesh(lash, lm, [side * (0.11 + i * 0.03) * size, (0.16 - i * 0.04) * size, 0.01], size, [0, 0, -side * a]));
    }
  }
  return g;
}

function buildHead(k: Kit, look: AvatarLook, rig: Partial<AvatarRig>): THREE.Group {
  const head = new THREE.Group();
  const skinHex = SKIN_TONES[look.skin].hex;
  const skin = k.skin(skinHex);
  const headGeo = k.own(deform(new THREE.SphereGeometry(1, Math.max(24, k.seg + 8), Math.max(18, k.seg)), look.face, R));
  head.add(new THREE.Mesh(headGeo, skin));
  const surf = makeSurface(headGeo);

  // oren (verstopt onder een hoofddoek)
  if (!isScarf(look.hair)) {
    for (const s of [-1, 1]) {
      const ear = ell(k, skin, [s * R * 0.93 * (look.face === 'breed' ? 1.1 : look.face === 'ovaal' ? 0.92 : 1), -0.05, 0], [0.12, 0.17, 0.11]);
      ear.add(ell(k, k.skin(shade(skinHex, -0.05)), [s * 0.25, 0, 0.3], [0.5, 0.6, 0.4]));
      head.add(ear);
    }
  }

  // ogen
  const iris = EYE_COLORS[look.eyeColor].hex;
  for (const s of [-1, 1]) {
    const at = surf(s * 0.3, -0.04);
    if (look.eyes === 'lachend') {
      const arc = mesh(k.torus(0.1, 0.028, Math.PI), k.mat('#2a1b2e'));
      head.add(onFace(arc, at, 0.01));
    } else {
      const e = eye(k, iris, 1, look.eyes === 'wimpers' ? 'wimpers' : look.eyes === 'sterren' ? 'sterren' : 'glans', s);
      head.add(onFace(e, at, 0.0));
    }
    // wenkbrauw
    const brow = mesh(k.capsule(0.022, 0.1), k.mat(shade(HAIR_COLORS[look.hairColor].hex, -0.08)), undefined, 1);
    onFace(brow, surf(s * 0.31, 0.25), 0.01, Math.PI / 2 + s * 0.1);
    head.add(brow);
    // blosjes
    const blush = ell(k, k.mat('#ff8fa3', { opacity: 0.5, rough: 0.9 }), [0, 0, 0], [0.13, 0.075, 0.02]);
    head.add(onFace(blush, surf(s * 0.52, -0.27), 0.012));
  }
  // neusje
  head.add(onFace(ell(k, k.skin(shade(skinHex, -0.03)), [0, 0, 0], [0.055, 0.04, 0.035]), surf(0, -0.15), 0.01));
  // mond: glimlach en open lach (voor juichen)
  const mouthAt = surf(0, -0.34);
  const smile = onFace(new THREE.Group(), mouthAt, 0.008);
  smile.add(mesh(k.torus(0.1, 0.022, Math.PI), k.mat('#7a2e3a'), [0, 0.04, 0], 1, [0, 0, Math.PI]));
  const open = onFace(new THREE.Group(), mouthAt, 0.004);
  const ms = k.geo('mouthOpen', () => new THREE.CircleGeometry(0.12, 16, Math.PI, Math.PI));
  open.add(mesh(ms, k.mat('#7a2e3a', { rough: 0.8 }), [0, 0.03, 0]));
  open.add(mesh(k.geo('tongue', () => new THREE.CircleGeometry(0.06, 12, Math.PI, Math.PI)), k.mat('#ff8fa3'), [0, -0.035, 0.003], [1, 0.8, 1]));
  open.visible = false;
  head.add(smile, open);
  rig.smile = smile;
  rig.open = open;

  head.add(buildHair(k, look, surf));
  head.userData.surface = surf;
  return head;
}

// ---------------------------------------------------------------------------
// Haar en hoofddoeken
// ---------------------------------------------------------------------------
function capGeo(k: Kit, face: FaceShape, radius: number, theta: number, tilt: number) {
  const g = new THREE.SphereGeometry(1, Math.max(24, k.seg + 8), Math.max(12, Math.round(k.seg * 0.7)), 0, Math.PI * 2, 0, theta);
  g.rotateX(tilt);
  return k.own(deform(g, face, radius));
}

function bumpyGeo(k: Kit, radius: number, amp: number, freq: number) {
  const g = new THREE.SphereGeometry(1, Math.max(28, k.seg + 12), Math.max(20, k.seg + 2));
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * freq) * Math.sin(v.y * freq * 1.1) * Math.sin(v.z * freq * 0.9);
    v.multiplyScalar(radius * (1 + amp * n));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return k.own(g);
}

function buildHair(k: Kit, look: AvatarLook, surf: Surface): THREE.Group {
  const g = new THREE.Group();
  const hex = HAIR_COLORS[look.hairColor].hex;
  const hm = k.mat(hex, { rough: 0.42, emissive: hex, emissiveIntensity: 0.06 });
  const hmSide = k.mat(hex, { rough: 0.42, emissive: hex, emissiveIntensity: 0.06, side: THREE.DoubleSide });
  const len = look.hairLength === 'kort' ? 0.75 : look.hairLength === 'lang' ? 1.35 : 1;
  const cap = (theta = 1.42, tilt = -0.42, rad = 1.06) => g.add(new THREE.Mesh(capGeo(k, look.face, R * rad, theta, tilt), hm));
  const bangs = (xs: number[], y = 0.5, s: [number, number, number] = [0.3, 0.2, 0.14]) => {
    for (const x of xs) g.add(onFace(ell(k, hm, [0, 0, 0], s), surf(x, y), 0.02, x * 0.5));
  };
  const sideTufts = (y = 0.05, s = 0.16) => {
    for (const sx of [-1, 1]) g.add(ell(k, hm, [sx * R * 0.92, y, 0.12], [s * 0.7, s * 1.4, s]));
  };

  switch (look.hair) {
    case 'heelkort':
      cap(1.3, -0.4, 1.02);
      break;
    case 'kort':
      cap();
      bangs([-0.36, 0, 0.36]);
      sideTufts();
      break;
    case 'lang': {
      cap(1.45, -0.42);
      bangs([-0.3, 0.12], 0.52, [0.42, 0.22, 0.15]);
      const h = 1.0 * len;
      const curtain = mesh(k.cyl(R * 0.98, R * 1.12, h, true, 1.05, Math.PI * 2 - 2.1), hmSide, [0, 0.25 - h / 2, -0.06]);
      g.add(curtain);
      g.add(ell(k, hm, [0, 0.25 - h, -0.1], [R * 1.1, 0.12, R * 0.9]));
      for (const sx of [-1, 1]) g.add(mesh(k.capsule(0.15, 0.5 * len), hm, [sx * 0.8, -0.35 * len, 0.18], 1, [0.1, 0, sx * 0.1]));
      break;
    }
    case 'krullen': {
      cap(1.5, -0.42, 1.05);
      const n = 16;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const y = 0.35 + Math.sin(a * 2) * 0.08;
        const r = R * 1.02;
        const x = Math.sin(a) * r;
        const z = Math.cos(a) * r * 0.95 - 0.1;
        if (z > 0.45 && Math.abs(x) < 0.5) continue; // gezicht vrij
        g.add(ell(k, hm, [x, y, z], [0.24, 0.24, 0.24]));
      }
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        g.add(ell(k, hm, [Math.sin(a) * 0.5, 0.82 + Math.cos(a * 3) * 0.04, Math.cos(a) * 0.45 - 0.1], [0.26, 0.22, 0.26]));
      }
      for (const x of [-0.42, -0.14, 0.14, 0.42]) g.add(onFace(ell(k, hm, [0, 0, 0], [0.17, 0.17, 0.14]), surf(x, 0.56), 0.05));
      if (len > 1) for (const sx of [-1, 1]) for (let j = 0; j < 3; j++) g.add(ell(k, hm, [sx * 0.86, -0.1 - j * 0.25, -0.05], [0.2, 0.2, 0.2]));
      break;
    }
    case 'paardenstaart': {
      cap(1.4, -0.36);
      bangs([-0.38, 0.38], 0.48, [0.34, 0.2, 0.14]);
      g.add(mesh(k.torus(0.11, 0.045), k.mat(CLOTH_COLORS[look.topColor].hex), [0, 0.42, -0.86], 1, [0.3, 0, 0]));
      const tail = new THREE.Group();
      tail.position.set(0, 0.42, -0.92);
      tail.rotation.x = 0.35;
      tail.add(mesh(k.capsule(0.16, 0.55 * len), hm, [0, -0.35 * len, -0.06], [1, 1, 0.9]));
      tail.add(ell(k, hm, [0, -0.7 * len, -0.04], [0.2, 0.18, 0.2]));
      g.add(tail);
      break;
    }
    case 'staartjes':
      cap(1.42, -0.4);
      bangs([-0.34, 0, 0.34]);
      for (const sx of [-1, 1]) {
        const t = new THREE.Group();
        t.position.set(sx * 0.86, 0.38, -0.2);
        t.rotation.z = sx * 0.55;
        t.add(mesh(k.torus(0.08, 0.04), k.mat(CLOTH_COLORS[look.topColor].hex), [0, 0, 0], 1, [Math.PI / 2, 0, 0]));
        t.add(mesh(k.capsule(0.15, 0.35 * len), hm, [0, -0.28 * len, 0]));
        t.add(ell(k, hm, [0, -0.55 * len, 0], [0.19, 0.19, 0.19]));
        g.add(t);
      }
      break;
    case 'knot':
      cap(1.42, -0.38);
      bangs([-0.3, 0.3], 0.5, [0.3, 0.18, 0.13]);
      g.add(ell(k, hm, [0, 0.98, -0.2], [0.34, 0.3, 0.34]));
      g.add(mesh(k.torus(0.24, 0.05), k.mat(CLOTH_COLORS[look.topColor].hex), [0, 0.8, -0.16], 1, [Math.PI / 2 - 0.2, 0, 0]));
      break;
    case 'vlechten':
      cap(1.42, -0.4);
      bangs([-0.28, 0.28], 0.5, [0.36, 0.2, 0.14]);
      for (const sx of [-1, 1]) {
        const n = Math.round(5 * len);
        for (let i = 0; i < n; i++) g.add(ell(k, hm, [sx * (0.8 - i * 0.02), -0.05 - i * 0.2, 0.05 + i * 0.03], [0.14 - i * 0.008, 0.13, 0.13]));
        g.add(ell(k, k.mat(CLOTH_COLORS[look.topColor].hex), [sx * (0.8 - n * 0.02), -0.05 - n * 0.2 + 0.06, 0.05 + n * 0.03], [0.08, 0.06, 0.08]));
        g.add(mesh(k.cone(0.09, 0.2, 8), hm, [sx * (0.8 - n * 0.02), -0.05 - n * 0.2 - 0.06, 0.05 + n * 0.03], 1, [Math.PI, 0, 0]));
      }
      break;
    case 'stekels': {
      cap(1.35, -0.35, 1.04);
      const spikes: [number, number, number, number][] = [[0, 1.0, 0.15, 0], [-0.35, 0.95, 0.12, 0.35], [0.35, 0.95, 0.12, -0.35], [-0.6, 0.72, -0.05, 0.8], [0.6, 0.72, -0.05, -0.8], [0, 0.88, -0.45, 0], [-0.3, 0.75, -0.6, 0.4], [0.3, 0.75, -0.6, -0.4], [0, 0.55, 0.62, 0]];
      for (const [x, y, z, rz] of spikes) g.add(mesh(k.cone(0.17, 0.42, 8), hm, [x, y, z], 1, [z > 0.3 ? 0.9 : z < -0.3 ? -0.6 : 0.2, 0, rz]));
      break;
    }
    case 'afro': {
      const afro = new THREE.Mesh(bumpyGeo(k, 1, 0.06, 9), hm);
      afro.position.set(0, 0.32, -0.28);
      afro.scale.set(1.22, 1.08, 1.0);
      g.add(afro);
      for (const x of [-0.5, -0.17, 0.17, 0.5]) g.add(onFace(ell(k, hm, [0, 0, 0], [0.2, 0.17, 0.16]), surf(x, 0.55), 0.06));
      break;
    }
    case 'hoofddoek':
    case 'hoofddoek-sport':
    case 'hoofddoek-wikkel': {
      const sc = CLOTH_COLORS[look.scarfColor].hex;
      const sm = k.mat(sc, { rough: 0.78, emissive: sc, emissiveIntensity: 0.05 });
      // Een iets grotere bol, wat naar achter: het gezicht komt er vanzelf ovaal doorheen.
      const cover = new THREE.Mesh(k.geo(`cover${look.face}`, () => deform(new THREE.SphereGeometry(1, Math.max(28, k.seg + 12), Math.max(20, k.seg + 2)), look.face, 1)), sm);
      cover.scale.setScalar(R * 1.2);
      cover.position.set(0, -0.02, -0.25);
      g.add(cover);
      if (look.hair === 'hoofddoek') {
        g.add(mesh(k.torus(0.6, 0.055), k.mat(shade(sc, -0.07), { rough: 0.8 }), [0, -0.03, 0.6], [1.0, 1.12, 1]));
        g.add(mesh(k.cyl(0.62, 0.98, 0.7), sm, [0, -0.95, -0.05], [1, 1, 0.85]));
      } else if (look.hair === 'hoofddoek-sport') {
        g.add(mesh(k.cyl(0.6, 0.78, 0.42), sm, [0, -0.86, -0.06], [1, 1, 0.85]));
        g.add(mesh(k.torus(0.62, 0.03), k.mat('#ffffff'), [0, -0.03, 0.56], [1.0, 1.1, 1]));
      } else {
        g.add(mesh(k.cyl(0.62, 0.9, 0.55), sm, [0, -0.9, -0.05], [1, 1, 0.85]));
        const band = k.mat(shade(sc, 0.08), { rough: 0.8 });
        g.add(mesh(k.torus(0.92, 0.09), band, [0, 0.42, -0.2], [1, 1, 1], [Math.PI / 2 - 0.5, 0, 0.15]));
        g.add(mesh(k.torus(0.9, 0.08), band, [0, 0.52, -0.25], [1, 1, 1], [Math.PI / 2 - 0.7, 0, -0.2]));
        g.add(ell(k, sm, [0.55, -0.55, 0.3], [0.2, 0.42, 0.16], [0.2, 0, 0.25]));
      }
      break;
    }
  }
  return g;
}

/** Hoe hoog een hoed boven het hoofd moet, afhankelijk van het kapsel. */
function hatLift(look: AvatarLook): number {
  switch (look.hair) {
    case 'afro': return 0.42;
    case 'krullen': return 0.14;
    case 'stekels': return 0.12;
    case 'knot': return 0.1;
    default: return isScarf(look.hair) ? 0.12 : 0.06;
  }
}

// ---------------------------------------------------------------------------
// Kleren: alles wordt herleid tot één eenvoudige beschrijving
// ---------------------------------------------------------------------------
type Extra =
  | 'hood' | 'pocket' | 'collar' | 'buttons' | 'belt' | 'bib' | 'puff' | 'cape' | 'spikes' | 'emblem' | 'epaulettes' | 'shield'
  | 'astrohelm' | 'astropack' | 'wizardhat' | 'explorerhat' | 'bandana' | 'tiara' | 'crown' | 'beanie' | 'strawhat' | 'goggles'
  | 'hoodears' | 'hoodhorns' | 'fur' | 'medal' | 'lei' | 'zip' | 'bow' | 'sash' | 'cap' | 'backpack' | 'number' | 'scarf' | 'antenna' | 'belly';
interface Clothes {
  torso: string; torsoMap?: THREE.Texture; metal?: boolean;
  sleeve: 'geen' | 'kort' | 'lang' | 'wijd'; sleeveColor: string; sleeveMap?: THREE.Texture;
  leg: 'huid' | 'lang' | 'kort'; legColor: string; legMap?: THREE.Texture; hips: string;
  skirt?: { color: string; length: number; flare: number; tiers?: number; map?: THREE.Texture };
  shoe: ShoeStyle; shoeColor: string;
  jacket?: { color: string; style: 'jas' | 'regenjas' | 'winterjas' | 'vest' };
  extras: { kind: Extra; color: string; color2?: string }[];
}

function clothesFor(k: Kit, look: AvatarLook): Clothes {
  const C = (i: number) => CLOTH_COLORS[i].hex;
  const o = look.outfit !== 'geen' ? OUTFIT_BY_ID[look.outfit] : undefined;
  const shoeColor = C(look.shoeColor);
  if (!o) {
    const top = C(look.topColor);
    const c: Clothes = {
      torso: top, sleeve: look.top === 'tshirt' ? 'kort' : 'lang', sleeveColor: top,
      leg: look.bottom === 'broek' || look.bottom === 'legging' || look.bottom === 'tuinbroek' ? 'lang' : look.bottom === 'kortebroek' ? 'kort' : 'huid',
      legColor: C(look.bottomColor), hips: C(look.bottomColor), shoe: look.shoes, shoeColor, extras: []
    };
    if (look.top === 'trui') c.extras.push({ kind: 'collar', color: shade(top, -0.08) });
    if (look.top === 'hoodie') c.extras.push({ kind: 'hood', color: top }, { kind: 'pocket', color: shade(top, -0.06) });
    if (look.top === 'blouse') c.extras.push({ kind: 'collar', color: '#ffffff' }, { kind: 'buttons', color: '#ffffff' });
    if (look.bottom === 'rokje') c.skirt = { color: C(look.bottomColor), length: 0.34, flare: 0.2 };
    if (look.bottom === 'tuinbroek') c.extras.push({ kind: 'bib', color: C(look.bottomColor) });
    if (look.dress !== 'geen') {
      const d = C(look.dressColor);
      c.torso = d; c.hips = d; c.leg = 'huid';
      c.sleeve = look.dress === 'zomerjurk' ? 'geen' : look.dress === 'feestjurk' ? 'kort' : 'kort';
      c.sleeveColor = d;
      c.skirt = { color: d, length: look.dress === 'feestjurk' ? 0.56 : 0.46, flare: look.dress === 'feestjurk' ? 0.42 : 0.26, tiers: look.dress === 'feestjurk' ? 2 : 0, map: look.dress === 'zomerjurk' ? patternTexture(k, 'stippen', d, '#ffffff') : undefined };
      c.extras = c.extras.filter((e) => e.kind !== 'bib' && e.kind !== 'hood' && e.kind !== 'pocket');
      if (look.dress === 'feestjurk') c.extras.push({ kind: 'puff', color: d }, { kind: 'belt', color: '#ffd166' });
    }
    if (look.jacket !== 'geen') c.jacket = { color: C(look.jacketColor), style: look.jacket };
    return c;
  }
  const [a, b, x] = o.colors;
  const base: Clothes = { torso: a, sleeve: 'lang', sleeveColor: a, leg: 'lang', legColor: a, hips: a, shoe: 'sneakers', shoeColor: b, extras: [] };
  switch (o.id) {
    case 'pyjama-sterren': { const t = patternTexture(k, 'sterren', a, x); return { ...base, torsoMap: t, sleeveMap: t, legMap: t, shoe: 'pantoffels', shoeColor: b, extras: [{ kind: 'buttons', color: x }] }; }
    case 'pyjama-strepen': { const t = patternTexture(k, 'strepen', b, a); return { ...base, torso: b, sleeveColor: b, legColor: b, hips: b, torsoMap: t, sleeveMap: t, legMap: t, shoe: 'pantoffels', shoeColor: a, extras: [{ kind: 'collar', color: x }] }; }
    case 'onesie-beer': return { ...base, shoe: 'pantoffels', shoeColor: a, extras: [{ kind: 'belly', color: b }, { kind: 'hoodears', color: a, color2: b }] };
    case 'avonturier': return { ...base, sleeve: 'kort', leg: 'kort', legColor: b, hips: b, shoe: 'laarzen', shoeColor: x, jacket: { color: b, style: 'vest' }, extras: [{ kind: 'belt', color: x }, { kind: 'explorerhat', color: a, color2: x }, { kind: 'backpack', color: x }] };
    case 'sport': return { ...base, sleeve: 'kort', leg: 'kort', torsoMap: patternTexture(k, 'strepen', a, shade(a, 0.12)), shoe: 'sneakers', shoeColor: b, extras: [{ kind: 'number', color: b }, { kind: 'cap', color: x }] };
    case 'prinses': return { ...base, sleeve: 'kort', leg: 'huid', skirt: { color: a, length: 0.62, flare: 0.5, tiers: 3 }, shoe: 'ballerinas', shoeColor: x, extras: [{ kind: 'puff', color: b }, { kind: 'belt', color: x }, { kind: 'tiara', color: x }, { kind: 'lei', color: b }] };
    case 'prins': return { ...base, legColor: b, hips: b, shoe: 'laarzen', shoeColor: '#3d405b', extras: [{ kind: 'buttons', color: x }, { kind: 'epaulettes', color: x }, { kind: 'sash', color: '#ff6b6b' }, { kind: 'cape', color: '#d64545', color2: x }, { kind: 'crown', color: x }] };
    case 'ridder': return { ...base, metal: true, legColor: '#8d99ae', hips: b, shoe: 'laarzen', shoeColor: '#8d99ae', extras: [{ kind: 'emblem', color: b, color2: x }, { kind: 'shield', color: b, color2: x }, { kind: 'belt', color: '#7a4a2a' }] };
    case 'astronaut': return { ...base, shoe: 'laarzen', shoeColor: '#f4f6fb', extras: [{ kind: 'zip', color: b }, { kind: 'emblem', color: x, color2: b }, { kind: 'astropack', color: '#e3e7f0' }, { kind: 'astrohelm', color: x }] };
    case 'piraat': { const t = patternTexture(k, 'strepen', a, b); return { ...base, torsoMap: t, sleeveMap: t, legColor: x, hips: x, shoe: 'laarzen', shoeColor: '#2b2d42', jacket: { color: x, style: 'vest' }, extras: [{ kind: 'belt', color: '#2b2d42' }, { kind: 'bandana', color: b }] }; }
    case 'tovenaar': { const t = patternTexture(k, 'sterren', a, b); return { ...base, torsoMap: t, sleeve: 'wijd', sleeveMap: t, leg: 'huid', skirt: { color: a, length: 0.72, flare: 0.3, map: t }, shoe: 'pantoffels', shoeColor: x, extras: [{ kind: 'wizardhat', color: a, color2: b }, { kind: 'belt', color: b }] }; }
    case 'superheld': return { ...base, legColor: b, hips: b, shoe: 'laarzen', shoeColor: b, extras: [{ kind: 'emblem', color: x, color2: a }, { kind: 'cape', color: b, color2: x }, { kind: 'belt', color: x }] };
    case 'seizoen-leerbos': return { ...base, legColor: b, hips: b, shoe: 'laarzen', shoeColor: x, jacket: { color: a, style: 'regenjas' }, extras: [] };
    case 'seizoen-drakenland': return { ...base, extras: [{ kind: 'belly', color: b }, { kind: 'spikes', color: x }, { kind: 'hoodhorns', color: a, color2: b }], shoe: 'pantoffels', shoeColor: a };
    case 'seizoen-dinowereld': return { ...base, extras: [{ kind: 'belly', color: b }, { kind: 'spikes', color: x }, { kind: 'hood', color: a }], shoe: 'pantoffels', shoeColor: a };
    case 'seizoen-sneeuwrijk': return { ...base, shoe: 'laarzen', shoeColor: b, jacket: { color: a, style: 'winterjas' }, extras: [{ kind: 'scarf', color: x }, { kind: 'beanie', color: x, color2: b }] };
    case 'seizoen-ruimte': { const t = patternTexture(k, 'sterren', a, x); return { ...base, torsoMap: t, sleeveMap: t, legMap: t, shoe: 'laarzen', shoeColor: b, extras: [{ kind: 'belt', color: x }, { kind: 'antenna', color: x }] }; }
    case 'seizoen-kasteel': return { ...base, torso: b, sleeveColor: b, legColor: a, hips: a, shoe: 'laarzen', shoeColor: a, extras: [{ kind: 'cape', color: a, color2: x }, { kind: 'belt', color: x }, { kind: 'buttons', color: x }] };
    case 'seizoen-safari': return { ...base, sleeve: 'kort', leg: 'kort', legColor: a, hips: a, shoe: 'laarzen', shoeColor: x, extras: [{ kind: 'pocket', color: shade(a, -0.08) }, { kind: 'explorerhat', color: a, color2: x }, { kind: 'belt', color: x }] };
    case 'seizoen-onderwater': { const t = patternTexture(k, 'strepen', a, x); return { ...base, torsoMap: t, sleeveMap: t, shoe: 'sandalen', shoeColor: x, extras: [{ kind: 'zip', color: b }, { kind: 'goggles', color: x }] }; }
    case 'seizoen-wolkenrijk': { const t = patternTexture(k, 'regenboog', a, b); return { ...base, torsoMap: t, sleeveMap: t, legColor: '#f9f7f3', hips: '#f9f7f3', shoe: 'sneakers', shoeColor: '#ffffff', extras: [{ kind: 'collar', color: '#ffffff' }] }; }
    case 'seizoen-kampioenen': return { ...base, torsoMap: patternTexture(k, 'strepen', a, shade(a, 0.1)), shoe: 'sneakers', shoeColor: b, extras: [{ kind: 'zip', color: b }, { kind: 'medal', color: '#ffd166', color2: x }] };
    case 'seizoen-schateiland': return { ...base, sleeve: 'kort', leg: 'kort', legColor: b, hips: b, shoe: 'sandalen', shoeColor: x, extras: [{ kind: 'lei', color: x }, { kind: 'strawhat', color: '#f3dca0', color2: x }] };
    case 'seizoen-vakantie': return { ...base, sleeve: 'kort', leg: 'kort', legColor: b, hips: b, shoe: 'sneakers', shoeColor: x, extras: [{ kind: 'backpack', color: b }, { kind: 'cap', color: a }] };
    default: return base;
  }
}

// ---------------------------------------------------------------------------
// Lichaam
// ---------------------------------------------------------------------------
const SHOULDER_Y = 1.56;
const HIP_Y = 0.8;

function cloth(k: Kit, color: string, map?: THREE.Texture, metal = false) {
  return metal ? k.mat(color, { rough: 0.3, metal: 0.65 }) : k.mat(map ? '#ffffff' : color, { rough: 0.72, map, emissive: color, emissiveIntensity: 0.04 });
}

function buildShoe(k: Kit, style: ShoeStyle, color: string, skinHex: string): THREE.Group {
  const g = new THREE.Group();
  const m = k.mat(color, { rough: 0.5 });
  const sole = k.mat('#fbf7f2', { rough: 0.7 });
  switch (style) {
    case 'laarzen':
      g.add(mesh(k.cyl(0.155, 0.16, 0.34), m, [0, 0.16, 0]));
      g.add(ell(k, m, [0, 0.03, 0.06], [0.17, 0.12, 0.24]));
      g.add(mesh(k.torus(0.155, 0.03), k.mat(shade(color, 0.12)), [0, 0.33, 0], 1, [Math.PI / 2, 0, 0]));
      break;
    case 'sandalen':
      g.add(ell(k, k.skin(skinHex), [0, 0.05, 0.05], [0.14, 0.09, 0.22]));
      g.add(mesh(k.box(0.3, 0.05, 0.46), m, [0, -0.04, 0.05]));
      g.add(mesh(k.torus(0.13, 0.025, Math.PI), m, [0, 0.0, 0.1], [1, 0.8, 1], [0, 0, 0]));
      break;
    case 'pantoffels':
      g.add(ell(k, m, [0, 0.03, 0.06], [0.19, 0.14, 0.27]));
      for (const s of [-1, 1]) g.add(ell(k, m, [s * 0.08, 0.17, 0.22], [0.05, 0.08, 0.04]));
      g.add(ell(k, k.mat('#2b2d42'), [-0.05, 0.11, 0.3], [0.02, 0.025, 0.015]));
      g.add(ell(k, k.mat('#2b2d42'), [0.05, 0.11, 0.3], [0.02, 0.025, 0.015]));
      break;
    case 'ballerinas':
      g.add(ell(k, m, [0, 0.02, 0.06], [0.155, 0.1, 0.23]));
      g.add(ell(k, k.mat(shade(color, 0.15)), [0, 0.09, 0.2], [0.06, 0.04, 0.03]));
      break;
    default:
      g.add(ell(k, m, [0, 0.04, 0.06], [0.17, 0.12, 0.25]));
      g.add(mesh(k.cyl(0.17, 0.18, 0.06), sole, [0, -0.05, 0.06], [1, 1, 1.45]));
      g.add(ell(k, k.mat('#ffffff', { rough: 0.6 }), [0, 0.1, 0.18], [0.08, 0.04, 0.06]));
  }
  return g;
}

function buildBody(k: Kit, look: AvatarLook, rig: Partial<AvatarRig>): THREE.Group {
  const body = new THREE.Group();
  const skinHex = SKIN_TONES[look.skin].hex;
  const skin = k.skin(skinHex);
  const c = clothesFor(k, look);
  const torsoMat = cloth(k, c.torso, c.torsoMap, c.metal);

  // romp
  const torso = mesh(k.capsule(0.37, 0.34), torsoMat, [0, 1.2, 0], [1.06, 1, 0.86]);
  body.add(torso);
  body.add(ell(k, cloth(k, c.hips), [0, HIP_Y + 0.06, 0], [0.38, 0.22, 0.32]));
  // hals
  body.add(mesh(k.cyl(0.14, 0.16, 0.2), skin, [0, 1.72, 0]));

  // rok of jurk
  if (c.skirt) {
    const s = c.skirt;
    const tiers = Math.max(1, s.tiers ?? 1);
    for (let i = 0; i < tiers; i++) {
      const h = s.length / tiers + 0.06;
      const top = 0.36 + i * 0.06;
      const bottom = 0.36 + s.flare * ((i + 1) / tiers) + 0.04;
      const y = 0.98 - i * (s.length / tiers) - h / 2;
      body.add(mesh(k.cyl(top, bottom, h, false), cloth(k, i % 2 && tiers > 1 ? shade(s.color, 0.07) : s.color, s.map), [0, y, 0], [1, 1, 0.92]));
    }
  }

  // armen
  const mkArm = (side: 1 | -1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.43, SHOULDER_Y, 0);
    pivot.rotation.z = side * 0.16;
    const sl = c.jacket && c.jacket.style !== 'vest' ? 'lang' : c.sleeve;
    const slColor = c.jacket && c.jacket.style !== 'vest' ? c.jacket.color : c.sleeveColor;
    const slMat = c.jacket && c.jacket.style !== 'vest' ? cloth(k, slColor) : c.metal ? cloth(k, c.sleeveColor, undefined, true) : cloth(k, c.sleeveColor, c.sleeveMap);
    pivot.add(ell(k, sl === 'geen' ? skin : slMat, [0, -0.02, 0], [0.16, 0.16, 0.16]));
    if (sl === 'lang' || sl === 'wijd') {
      pivot.add(mesh(k.capsule(0.125, 0.36), slMat, [0, -0.3, 0]));
      if (sl === 'wijd') pivot.add(mesh(k.cyl(0.13, 0.22, 0.22, true), k.mat(c.sleeveColor, { side: THREE.DoubleSide, rough: 0.7 }), [0, -0.5, 0]));
    } else {
      pivot.add(mesh(k.capsule(0.11, 0.36), skin, [0, -0.3, 0]));
      if (sl === 'kort') pivot.add(mesh(k.capsule(0.135, 0.1), slMat, [0, -0.1, 0]));
    }
    pivot.add(ell(k, skin, [0, -0.6, 0.01], [0.125, 0.13, 0.12]));
    const hand = new THREE.Group();
    hand.position.set(0, -0.64, 0.04);
    pivot.add(hand);
    pivot.userData.hand = hand;
    return pivot;
  };
  // armR = rechterarm van het figuur (links in beeld), armL = linkerarm (rechts in beeld)
  const armL = mkArm(1);
  const armR = mkArm(-1);
  body.add(armL, armR);
  rig.armL = armL; rig.armR = armR;

  // benen (aparte groep zodat ze kunnen stappen)
  const mkLeg = (side: 1 | -1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.17, HIP_Y, 0);
    const legMat = c.leg === 'lang' ? cloth(k, c.legColor, c.legMap) : skin;
    pivot.add(mesh(k.capsule(0.14, 0.4), legMat, [0, -0.34, 0]));
    if (c.leg === 'kort') pivot.add(mesh(k.capsule(0.158, 0.12), cloth(k, c.legColor, c.legMap), [0, -0.1, 0]));
    const shoe = buildShoe(k, c.shoe, c.shoeColor, skinHex);
    shoe.position.set(0, -0.68, 0);
    pivot.add(shoe);
    return pivot;
  };
  const legL = mkLeg(1);
  const legR = mkLeg(-1);
  rig.legL = legL; rig.legR = legR;

  // jas
  if (c.jacket) {
    const j = c.jacket;
    const jm = cloth(k, j.color);
    if (j.style === 'winterjas') {
      body.add(mesh(k.capsule(0.4, 0.32), jm, [0, 1.18, 0], [1.08, 1, 0.92]));
      for (const y of [0.95, 1.2, 1.45]) body.add(mesh(k.torus(0.39, 0.035), k.mat(shade(j.color, -0.06)), [0, y, 0], [1.08, 0.92, 1], [Math.PI / 2, 0, 0]));
      body.add(mesh(k.torus(0.22, 0.09), k.mat('#ffffff', { rough: 0.95 }), [0, 1.7, 0], 1, [Math.PI / 2, 0, 0]));
    } else {
      // open jas: achterkant en zijkanten, voorkant toont het T-shirt
      body.add(mesh(k.cyl(0.4, 0.44, 0.9, true, 0.55, Math.PI * 2 - 1.1), k.mat(j.color, { rough: 0.7, side: THREE.DoubleSide }), [0, 1.17, 0], [1.06, 1, 0.92]));
      for (const s of [-1, 1]) body.add(mesh(k.box(0.06, 0.86, 0.05), k.mat(shade(j.color, -0.08)), [s * 0.2, 1.17, 0.38], 1, [0, 0, 0]));
      if (j.style === 'regenjas') body.add(mesh(k.torus(0.26, 0.09, Math.PI), jm, [0, 1.74, -0.15], [1.1, 1, 1], [-0.3, 0, 0]));
      if (j.style === 'jas') body.add(mesh(k.torus(0.24, 0.06), jm, [0, 1.7, 0], 1, [Math.PI / 2, 0, 0]));
    }
  }

  // extra's
  const ext = (kind: Extra) => c.extras.find((e) => e.kind === kind);
  for (const e of c.extras) {
    const m = k.mat(e.color, { rough: 0.65 });
    switch (e.kind) {
      case 'collar': body.add(mesh(k.torus(0.2, 0.06), m, [0, 1.7, 0.02], [1, 1, 0.9], [Math.PI / 2 + 0.25, 0, 0])); break;
      case 'buttons': for (const y of [1.0, 1.2, 1.4]) body.add(ell(k, m, [0, y, 0.33], [0.04, 0.04, 0.02])); break;
      case 'belt': body.add(mesh(k.torus(0.37, 0.05), m, [0, 0.9, 0], [1.08, 0.92, 1], [Math.PI / 2, 0, 0])); body.add(mesh(k.box(0.14, 0.11, 0.04), k.mat('#ffd166', { metal: 0.4, rough: 0.35 }), [0, 0.9, 0.34])); break;
      case 'pocket': body.add(ell(k, m, [0, 0.98, 0.3], [0.2, 0.1, 0.06])); break;
      case 'hood': body.add(mesh(k.torus(0.26, 0.11), m, [0, 1.72, -0.18], [1.1, 1, 1.2], [Math.PI / 2 + 0.6, 0, 0])); break;
      case 'bib': body.add(mesh(k.box(0.46, 0.42, 0.08), m, [0, 1.12, 0.29])); for (const s of [-1, 1]) body.add(mesh(k.box(0.07, 0.62, 0.06), m, [s * 0.2, 1.45, 0.06], 1, [-0.55, 0, 0])); break;
      case 'puff': for (const s of [-1, 1]) body.add(ell(k, m, [s * 0.47, SHOULDER_Y - 0.02, 0], [0.2, 0.17, 0.2])); break;
      case 'cape': {
        const cape = mesh(k.cyl(0.38, 0.75, 1.45, true, Math.PI - 1.35, 2.7), k.mat(e.color, { rough: 0.6, side: THREE.DoubleSide }), [0, 0.98, -0.06], [1.05, 1, 0.75]);
        body.add(cape);
        body.add(mesh(k.torus(0.2, 0.04), k.mat(e.color2 ?? '#ffd166', { metal: 0.3, rough: 0.4 }), [0, 1.7, 0.02], [1, 1, 0.9], [Math.PI / 2 + 0.25, 0, 0]));
        break;
      }
      case 'spikes': for (let i = 0; i < 5; i++) body.add(mesh(k.cone(0.1, 0.22, 6), m, [0, 1.6 - i * 0.2, -0.32 - Math.sin((i / 4) * Math.PI) * 0.05], 1, [-1.3, 0, 0])); break;
      case 'belly': body.add(ell(k, m, [0, 1.12, 0.24], [0.28, 0.36, 0.14])); break;
      case 'emblem': {
        const sg = k.geo('emblemStar', () => new THREE.ExtrudeGeometry(starShape(0.13), { depth: 0.03, bevelEnabled: false }));
        body.add(ell(k, k.mat(e.color2 ?? '#ffffff'), [0, 1.32, 0.31], [0.17, 0.17, 0.04]));
        body.add(mesh(sg, k.mat(e.color, { metal: 0.2, rough: 0.4 }), [0, 1.32, 0.33]));
        break;
      }
      case 'epaulettes': for (const s of [-1, 1]) body.add(ell(k, k.mat(e.color, { metal: 0.4, rough: 0.35 }), [s * 0.42, SHOULDER_Y + 0.08, 0], [0.18, 0.06, 0.16])); break;
      case 'sash': body.add(mesh(k.box(0.12, 0.95, 0.05), m, [0, 1.2, 0.3], 1, [0, 0, 0.62])); break;
      case 'zip': body.add(mesh(k.box(0.05, 0.85, 0.03), m, [0, 1.2, 0.315])); break;
      case 'number': {
        const tex = k.geo(`num${e.color}`, () => {
          const cv = document.createElement('canvas'); cv.width = cv.height = 64;
          const g2 = cv.getContext('2d')!; g2.fillStyle = e.color; g2.font = 'bold 52px system-ui, sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText('7', 32, 36);
          const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
        });
        body.add(mesh(k.geo('plane', () => new THREE.PlaneGeometry(1, 1)), k.mat('#ffffff', { basic: true, map: tex, opacity: 0.999 }), [0, 1.24, 0.335], 0.32));
        break;
      }
      case 'medal': body.add(mesh(k.torus(0.2, 0.025), k.mat(e.color2 ?? '#4d96ff'), [0, 1.62, 0.12], [1, 1.3, 1], [Math.PI / 2 + 0.5, 0, 0])); body.add(mesh(k.cyl(0.1, 0.1, 0.03), k.mat(e.color, { metal: 0.6, rough: 0.3 }), [0, 1.36, 0.34], 1, [Math.PI / 2, 0, 0])); break;
      case 'lei': for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; body.add(ell(k, k.mat(i % 2 ? e.color : '#ff8fab'), [Math.sin(a) * 0.27, 1.62 + Math.cos(a) * 0.03, Math.cos(a) * 0.25], [0.06, 0.06, 0.06])); } break;
      case 'scarf': body.add(mesh(k.torus(0.22, 0.08), m, [0, 1.68, 0], [1, 1, 0.95], [Math.PI / 2, 0, 0])); body.add(mesh(k.box(0.14, 0.4, 0.06), m, [0.13, 1.45, 0.3], 1, [0, 0, 0.1])); break;
      case 'shield': break; // in de hand, hieronder
      case 'backpack': case 'astropack': break; // op de rug, hieronder
      default: break; // hoofddeksels: bij het hoofd
    }
  }
  if (ext('shield')) {
    const e = ext('shield')!;
    const sh = new THREE.Group();
    sh.add(ell(k, k.mat(e.color, { rough: 0.4, metal: 0.2 }), [0, 0, 0], [0.3, 0.36, 0.06]));
    sh.add(ell(k, k.mat(e.color2 ?? '#ffd166', { metal: 0.5, rough: 0.3 }), [0, 0.02, 0.04], [0.1, 0.1, 0.04]));
    sh.position.set(0.05, 0.05, 0.12);
    sh.rotation.y = 0.5;
    (armL.userData.hand as THREE.Group).add(sh);
  }
  for (const kind of ['backpack', 'astropack'] as const) {
    const e = ext(kind);
    if (!e) continue;
    body.add(mesh(k.box(0.5, 0.58, 0.24), k.mat(e.color, { rough: 0.6 }), [0, 1.22, -0.38]));
    body.add(mesh(k.box(0.36, 0.22, 0.08), k.mat(shade(e.color, -0.08)), [0, 1.08, -0.52]));
  }
  return body;
}

// ---------------------------------------------------------------------------
// Accessoires en hoofddeksels
// ---------------------------------------------------------------------------
function addHeadwear(k: Kit, look: AvatarLook, head: THREE.Group, extras: Clothes['extras']) {
  const surf = head.userData.surface as Surface;
  const top = 0.78 + hatLift(look);
  const acc = new Set(look.accessories);
  const headSlot = look.accessories.find((a) => ACCESSORY_BY_ID[a]?.slot === 'hoofd');
  const gold = k.mat('#ffcf4d', { metal: 0.55, rough: 0.28, emissive: '#7a5600', emissiveIntensity: 0.15 });
  const gem = (c: string) => k.mat(c, { rough: 0.1, emissive: c, emissiveIntensity: 0.35 });
  const add = (o: THREE.Object3D) => head.add(o);

  // Hoofddeksels van een kostuum enkel als er geen eigen hoofd-accessoire is.
  const ex = (kind: Extra) => (headSlot ? undefined : extras.find((e) => e.kind === kind));
  const crown = (y: number, scale = 1) => {
    const g = new THREE.Group();
    g.add(mesh(k.cyl(0.42, 0.4, 0.2, true), k.mat('#ffcf4d', { metal: 0.55, rough: 0.28, side: THREE.DoubleSide, emissive: '#7a5600', emissiveIntensity: 0.15 })));
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; g.add(mesh(k.cone(0.09, 0.2, 6), gold, [Math.sin(a) * 0.4, 0.18, Math.cos(a) * 0.4])); g.add(ell(k, gold, [Math.sin(a) * 0.4, 0.3, Math.cos(a) * 0.4], [0.045, 0.045, 0.045])); }
    g.add(ell(k, gem('#ff5c8a'), [0, 0.02, 0.42], [0.06, 0.06, 0.03]));
    g.position.set(0, y, -0.05); g.rotation.x = -0.15; g.scale.setScalar(scale);
    return g;
  };
  const tiara = (y: number) => {
    const g = new THREE.Group();
    g.add(mesh(k.torus(0.62, 0.03, Math.PI), gold, [0, 0, 0], [1, 1, 1], [0, 0, 0]));
    g.add(mesh(k.cone(0.08, 0.24, 6), gold, [0, 0.66, 0]));
    g.add(ell(k, gem('#ff8fd0'), [0, 0.6, 0.05], [0.07, 0.07, 0.04]));
    for (const s of [-1, 1]) { g.add(ell(k, gem('#7bd3f2'), [s * 0.36, 0.5, 0.04], [0.05, 0.05, 0.03])); g.add(mesh(k.cone(0.05, 0.14, 6), gold, [s * 0.36, 0.57, 0], 1, [0, 0, -s * 0.5])); }
    g.position.set(0, y - 0.62, 0.2); g.rotation.x = -0.5;
    return g;
  };
  if (acc.has('kroon')) add(crown(top + 0.05));
  else if (ex('crown')) add(crown(top + 0.02, 0.8));
  if (acc.has('tiara')) add(tiara(top + 0.02));
  else if (ex('tiara')) add(tiara(top + 0.02));
  if (acc.has('pet') || ex('cap')) {
    const col = acc.has('pet') ? '#ff6b6b' : ex('cap')!.color;
    const g = new THREE.Group();
    g.add(mesh(k.geo('halfsphere', () => new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2)), k.mat(col, { rough: 0.6 }), [0, 0, 0], [0.9, 0.62, 0.9]));
    g.add(mesh(k.cyl(0.5, 0.52, 0.04), k.mat(shade(col, -0.1)), [0, 0.0, 0.55], [1, 1, 0.9]));
    g.add(ell(k, k.mat(shade(col, 0.1)), [0, 0.6, 0], [0.06, 0.04, 0.06]));
    g.position.set(0, top - 0.25, 0); g.rotation.x = -0.18;
    add(g);
  }
  if (acc.has('helm')) {
    const g = new THREE.Group();
    g.add(mesh(k.geo('halfsphere', () => new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2)), k.mat('#4fc3f7', { rough: 0.3 }), [0, 0, 0], [0.98, 0.75, 0.98]));
    for (const x of [-0.3, 0, 0.3]) g.add(mesh(k.box(0.08, 0.06, 0.9), k.mat('#e1f5fe'), [x, 0.66, 0], 1, [0, 0, x * -0.6]));
    g.position.set(0, top - 0.3, -0.04); g.rotation.x = -0.15;
    add(g);
  }
  if (acc.has('hoed')) {
    const g = new THREE.Group();
    g.add(mesh(k.cyl(0.42, 0.42, 0.62), k.mat('#2b2d42', { rough: 0.5 }), [0, 0.32, 0]));
    g.add(mesh(k.cyl(0.72, 0.72, 0.05), k.mat('#2b2d42', { rough: 0.5 }), [0, 0.02, 0]));
    g.add(mesh(k.cyl(0.43, 0.43, 0.12), k.mat('#ff6b6b'), [0, 0.12, 0]));
    g.position.set(0, top - 0.04, -0.05); g.rotation.set(-0.12, 0, 0.08);
    add(g);
  }
  if (acc.has('muts') || ex('beanie')) {
    const e = ex('beanie');
    const col = acc.has('muts') ? '#ff8fab' : e!.color;
    const g = new THREE.Group();
    g.add(mesh(k.geo('halfsphere', () => new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2)), k.mat(col, { rough: 0.9 }), [0, 0, 0], [0.95, 0.8, 0.95]));
    g.add(mesh(k.torus(0.88, 0.1), k.mat(shade(col, -0.06), { rough: 0.9 }), [0, 0.04, 0], 1, [Math.PI / 2, 0, 0]));
    g.add(ell(k, k.mat(acc.has('muts') ? '#ffffff' : e!.color2 ?? '#ffffff', { rough: 1 }), [0, 0.86, 0], [0.18, 0.18, 0.18]));
    g.position.set(0, top - 0.32, -0.05); g.rotation.x = -0.2;
    add(g);
  }
  const brimHat = (col: string, band: string, y: number, wide = 0.95) => {
    const g = new THREE.Group();
    g.add(mesh(k.cyl(wide, wide, 0.04), k.mat(col, { rough: 0.8 }), [0, 0, 0]));
    g.add(mesh(k.geo('halfsphere', () => new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2)), k.mat(col, { rough: 0.8 }), [0, 0, 0], [0.58, 0.48, 0.58]));
    g.add(mesh(k.cyl(0.59, 0.59, 0.1), k.mat(band), [0, 0.07, 0]));
    g.position.set(0, y, -0.03); g.rotation.x = -0.15;
    return g;
  };
  if (acc.has('zonnehoed')) add(brimHat('#f3dca0', '#ff8fab', top - 0.02, 1.0));
  else if (ex('strawhat')) add(brimHat(ex('strawhat')!.color, ex('strawhat')!.color2 ?? '#ff8fab', top - 0.02, 1.0));
  if (ex('explorerhat')) add(brimHat(ex('explorerhat')!.color, ex('explorerhat')!.color2 ?? '#7a4a2a', top - 0.02, 0.8));
  if (ex('wizardhat')) {
    const e = ex('wizardhat')!;
    const g = new THREE.Group();
    g.add(mesh(k.cyl(0.95, 0.95, 0.04), k.mat(e.color, { rough: 0.7 })));
    g.add(mesh(k.cone(0.55, 1.1, 16), k.mat(e.color, { rough: 0.7 }), [0, 0.55, 0], 1, [0, 0, 0]));
    g.add(mesh(k.geo('hatStar', () => new THREE.ExtrudeGeometry(starShape(0.13), { depth: 0.03, bevelEnabled: false })), k.mat(e.color2 ?? '#ffd166', { emissive: '#ffd166', emissiveIntensity: 0.4 }), [0, 0.42, 0.36], 1, [-0.45, 0, 0]));
    g.position.set(0, top - 0.04, -0.06); g.rotation.set(-0.18, 0, 0.1);
    add(g);
  }
  if (ex('bandana')) {
    const e = ex('bandana')!;
    const g = new THREE.Group();
    g.add(mesh(k.geo('halfsphere', () => new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2)), k.mat(e.color), [0, 0, 0], [0.93, 0.75, 0.93]));
    g.add(ell(k, k.mat(e.color), [0.25, -0.05, -0.85], [0.14, 0.12, 0.12]));
    g.add(ell(k, k.mat('#ffffff'), [-0.3, 0.45, 0.62], [0.06, 0.06, 0.03]));
    g.add(ell(k, k.mat('#ffffff'), [0.3, 0.5, 0.58], [0.05, 0.05, 0.03]));
    g.position.set(0, top - 0.42, -0.05); g.rotation.x = -0.28;
    add(g);
  }
  if (ex('hoodears') || ex('hoodhorns') || (ex('hood') && OUTFIT_BY_ID[look.outfit]?.kind === 'seizoen')) {
    const e = ex('hoodears') ?? ex('hoodhorns') ?? ex('hood')!;
    const hood = new THREE.Mesh(k.geo(`hoodcov${look.face}`, () => deform(new THREE.SphereGeometry(1, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.62), look.face, 1)), k.mat(e.color, { rough: 0.85 }));
    hood.scale.setScalar(R * 1.18 + hatLift(look) * 0.5);
    hood.position.set(0, 0.0, -0.22);
    hood.rotation.x = -0.55;
    add(hood);
    if (ex('hoodears')) for (const s of [-1, 1]) { add(ell(k, k.mat(e.color, { rough: 0.85 }), [s * 0.62, top - 0.05, -0.1], [0.22, 0.22, 0.12])); add(ell(k, k.mat(e.color2 ?? '#ffffff'), [s * 0.62, top - 0.05, -0.02], [0.13, 0.13, 0.06])); }
    if (ex('hoodhorns')) for (const s of [-1, 1]) add(mesh(k.cone(0.09, 0.3, 8), k.mat(e.color2 ?? '#fff1b8'), [s * 0.42, top + 0.06, -0.1], 1, [0, 0, -s * 0.35]));
    if (ex('hood')) for (let i = 0; i < 3; i++) add(mesh(k.cone(0.1, 0.24, 6), k.mat('#ffb347'), [0, top + 0.02 - i * 0.28, -0.25 - i * 0.28], 1, [-0.4 - i * 0.4, 0, 0]));
  }
  if (ex('antenna')) {
    const e = ex('antenna')!;
    for (const s of [-1, 1]) { add(mesh(k.cyl(0.02, 0.02, 0.4), k.mat('#3d405b'), [s * 0.3, top + 0.12, 0], 1, [0, 0, -s * 0.3])); add(ell(k, k.mat(e.color, { emissive: e.color, emissiveIntensity: 0.5 }), [s * 0.36, top + 0.32, 0], [0.08, 0.08, 0.08])); }
    add(mesh(k.torus(0.82, 0.04, Math.PI), k.mat('#3d405b'), [0, top - 0.82, -0.05], 1, [0, 0, 0]));
  }
  if (ex('goggles')) {
    const e = ex('goggles')!;
    const g = new THREE.Group();
    for (const s of [-1, 1]) { g.add(mesh(k.torus(0.13, 0.035), k.mat(e.color), [s * 0.17, 0, 0])); g.add(ell(k, k.mat('#bfe9ff', { opacity: 0.5, rough: 0.05 }), [s * 0.17, 0, 0], [0.12, 0.12, 0.03])); }
    onFace(g, surf(0, 0.5), 0.05);
    add(g);
  }
  if (acc.has('koptelefoon')) {
    add(mesh(k.torus(0.92, 0.05, Math.PI), k.mat('#3d405b', { rough: 0.4 }), [0, -0.05 + hatLift(look) * 0.4, 0]));
    for (const s of [-1, 1]) add(mesh(k.cyl(0.2, 0.2, 0.14), k.mat('#ff6b9a', { rough: 0.4 }), [s * 0.9, -0.05, 0], 1, [0, 0, Math.PI / 2]));
  }

  // haar-plek
  if (acc.has('strik')) {
    const g = new THREE.Group();
    const m = k.mat('#ff6b9a', { rough: 0.5 });
    g.add(ell(k, m, [-0.14, 0, 0], [0.16, 0.11, 0.06], [0, 0, 0.3]));
    g.add(ell(k, m, [0.14, 0, 0], [0.16, 0.11, 0.06], [0, 0, -0.3]));
    g.add(ell(k, k.mat('#e0447c'), [0, 0, 0.03], [0.06, 0.06, 0.05]));
    onFace(g, surf(0.42, 0.55), 0.12);
    add(g);
  }
  if (acc.has('bloem')) {
    const g = new THREE.Group();
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; g.add(ell(k, k.mat('#ff9ccf', { rough: 0.5 }), [Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0], [0.08, 0.08, 0.04])); }
    g.add(ell(k, k.mat('#ffd166'), [0, 0, 0.03], [0.06, 0.06, 0.04]));
    onFace(g, surf(-0.5, 0.5), 0.12);
    add(g);
  }
  if (acc.has('haarband')) add(mesh(k.torus(0.84, 0.05, Math.PI), k.mat('#b69cff', { rough: 0.5 }), [0, 0.2 + hatLift(look) * 0.3, 0.05], [1.03, 1, 1], [-0.45, 0, 0]));
  if (acc.has('kattenoren')) {
    add(mesh(k.torus(0.84, 0.04, Math.PI), k.mat('#3d405b'), [0, 0.2 + hatLift(look) * 0.3, 0.02], [1.03, 1, 1], [-0.35, 0, 0]));
    for (const s of [-1, 1]) { add(mesh(k.cone(0.17, 0.3, 4), k.mat('#3d405b'), [s * 0.48, top + 0.06, 0.05], 1, [0, Math.PI / 4, -s * 0.3])); add(mesh(k.cone(0.09, 0.17, 4), k.mat('#ff9ccf'), [s * 0.48, top + 0.03, 0.11], 1, [0, Math.PI / 4, -s * 0.3])); }
  }

  // gezicht
  const glasses = (lens: THREE.Material, frame: THREE.Material, starLens = false) => {
    const g = new THREE.Group();
    for (const s of [-1, 1]) {
      if (starLens) g.add(mesh(k.geo('glassStar', () => new THREE.ExtrudeGeometry(starShape(0.2), { depth: 0.03, bevelEnabled: false })), frame, [s * 0.3, 0, 0]));
      else { g.add(mesh(k.torus(0.17, 0.025), frame, [s * 0.3, 0, 0])); g.add(ell(k, lens, [s * 0.3, 0, -0.005], [0.16, 0.16, 0.015])); }
    }
    g.add(mesh(k.capsule(0.02, 0.14), frame, [0, 0.03, 0], 1, [0, 0, Math.PI / 2]));
    const at = surf(0, -0.04);
    g.position.copy(at.p).add(v3(0, 0, 0.1));
    add(g);
  };
  if (acc.has('leesbril')) glasses(k.mat('#e8f6ff', { opacity: 0.25, rough: 0.05 }), k.mat('#c0392b', { rough: 0.4 }));
  if (acc.has('bril')) glasses(k.mat('#2b2d42', { opacity: 0.85, rough: 0.1 }), k.mat('#2b2d42', { rough: 0.3 }));
  if (acc.has('sterren')) glasses(k.mat('#ffd166'), k.mat('#ffcf4d', { emissive: '#ffcf4d', emissiveIntensity: 0.3 }), true);
  // astronautenhelm over alles heen
  if (extras.some((e) => e.kind === 'astrohelm')) {
    add(ell(k, k.mat('#dff4ff', { opacity: 0.22, rough: 0.02, metal: 0.1 }), [0, 0.05, 0.02], [1.2, 1.2, 1.15]));
    add(mesh(k.torus(0.72, 0.09), k.mat('#e3e7f0', { rough: 0.5 }), [0, -0.82, 0], [1.05, 1, 1], [Math.PI / 2, 0, 0]));
  }
}

function addBodyAccessories(k: Kit, look: AvatarLook, body: THREE.Group, rig: Partial<AvatarRig>) {
  const acc = new Set(look.accessories);
  const hand = (rig.armR!.userData.hand as THREE.Group);
  if (acc.has('sjaal')) { body.add(mesh(k.torus(0.22, 0.08), k.mat('#ff6b6b', { rough: 0.9 }), [0, 1.68, 0], [1, 1, 0.95], [Math.PI / 2, 0, 0])); body.add(mesh(k.box(0.14, 0.42, 0.07), k.mat('#ff6b6b', { rough: 0.9 }), [0.14, 1.44, 0.31], 1, [0, 0, 0.1])); }
  if (acc.has('ketting')) for (let i = 0; i < 12; i++) { const a = -Math.PI / 2 + (i / 11) * Math.PI; body.add(ell(k, k.mat(['#ff8fab', '#ffd166', '#7bd3f2', '#9be3b0'][i % 4], { rough: 0.3 }), [Math.cos(a) * 0.24, 1.6 - Math.sin(a + Math.PI / 2) * 0.12, Math.abs(Math.sin(a + Math.PI / 2)) * 0.27 + 0.02], [0.045, 0.045, 0.045])); }
  if (acc.has('parelketting')) for (let i = 0; i < 12; i++) { const a = -Math.PI / 2 + (i / 11) * Math.PI; body.add(ell(k, k.mat('#fffaf0', { rough: 0.15, metal: 0.1 }), [Math.cos(a) * 0.24, 1.6 - Math.sin(a + Math.PI / 2) * 0.12, Math.abs(Math.sin(a + Math.PI / 2)) * 0.27 + 0.02], [0.04, 0.04, 0.04])); }
  if (acc.has('medaille')) { body.add(mesh(k.torus(0.2, 0.025), k.mat('#4d96ff'), [0, 1.62, 0.12], [1, 1.3, 1], [Math.PI / 2 + 0.5, 0, 0])); body.add(mesh(k.cyl(0.1, 0.1, 0.03), k.mat('#ffcf4d', { metal: 0.6, rough: 0.3 }), [0, 1.36, 0.34], 1, [Math.PI / 2, 0, 0])); }
  if (acc.has('rugzak')) { body.add(mesh(k.box(0.5, 0.56, 0.24), k.mat('#ff9f1c', { rough: 0.6 }), [0, 1.22, -0.4])); body.add(mesh(k.box(0.36, 0.2, 0.08), k.mat('#ffd166'), [0, 1.08, -0.54])); for (const s of [-1, 1]) body.add(mesh(k.box(0.07, 0.5, 0.05), k.mat('#ff9f1c'), [s * 0.22, 1.4, 0.28], 1, [-0.3, 0, 0])); }
  if (acc.has('raket')) {
    for (const s of [-1, 1]) {
      body.add(mesh(k.capsule(0.13, 0.4), k.mat('#e8ecf5', { metal: 0.3, rough: 0.35 }), [s * 0.17, 1.25, -0.42]));
      body.add(mesh(k.cone(0.13, 0.22, 10), k.mat('#ff6b6b'), [s * 0.17, 1.62, -0.42]));
      body.add(mesh(k.cone(0.1, 0.22, 10), k.mat('#ffb347', { emissive: '#ff9f1c', emissiveIntensity: 0.8 }), [s * 0.17, 0.86, -0.42], 1, [Math.PI, 0, 0]));
    }
  }
  if (acc.has('cape')) body.add(mesh(k.cyl(0.38, 0.75, 1.45, true, Math.PI - 1.35, 2.7), k.mat('#d64545', { rough: 0.6, side: THREE.DoubleSide }), [0, 0.98, -0.06], [1.05, 1, 0.75]));
  const wings = (col: string, col2: string, glitter: boolean) => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0); sh.bezierCurveTo(0.3, 0.7, 1.0, 0.8, 0.9, 0.2); sh.bezierCurveTo(0.85, -0.1, 0.5, -0.1, 0, 0);
    sh.bezierCurveTo(0.45, -0.15, 0.7, -0.6, 0.35, -0.65); sh.bezierCurveTo(0.15, -0.6, 0.05, -0.3, 0, 0);
    const g = k.geo('wingShape', () => new THREE.ShapeGeometry(sh, 10));
    const m = k.mat(col, { side: THREE.DoubleSide, opacity: 0.85, rough: 0.3, emissive: col2, emissiveIntensity: glitter ? 0.35 : 0.15 });
    for (const s of [-1, 1]) {
      const w = mesh(g, m, [s * 0.08, 1.35, -0.34], [s * 1, 1, 1], [0, s * -0.5, 0]);
      body.add(w);
    }
  };
  if (acc.has('vlinder')) wings('#c49bff', '#ff9ccf', false);
  if (acc.has('feevleugels')) wings('#bfe9ff', '#ffd1f0', true);
  // in de hand
  if (acc.has('toverstaf')) {
    const g = new THREE.Group();
    g.add(mesh(k.cyl(0.025, 0.03, 0.6), k.mat('#6a4cc7'), [0, 0.2, 0]));
    g.add(mesh(k.geo('wandStar', () => new THREE.ExtrudeGeometry(starShape(0.13), { depth: 0.04, bevelEnabled: false })), k.mat('#ffd166', { emissive: '#ffd166', emissiveIntensity: 0.6 }), [0, 0.55, -0.02]));
    g.rotation.x = 0.6;
    hand.add(g);
  }
  if (acc.has('voetbal')) {
    const ball = new THREE.Group();
    ball.add(mesh(k.geo('ico', () => new THREE.IcosahedronGeometry(0.22, 1)), k.mat('#ffffff', { rough: 0.5 })));
    for (const [x, y, z] of [[0, 0.22, 0], [0.2, 0.05, 0.08], [-0.15, 0.05, 0.15], [0.05, -0.12, 0.18], [-0.1, -0.18, -0.08]] as [number, number, number][]) ball.add(onFace(ell(k, k.mat('#2b2d42'), [0, 0, 0], [0.07, 0.07, 0.02]), { p: v3(x, y, z).setLength(0.215), n: v3(x, y, z).normalize() }));
    ball.position.set(0.75, 0.22, 0.45);
    body.add(ball);
  }
  if (acc.has('ballon')) {
    const g = new THREE.Group();
    g.add(mesh(k.cyl(0.006, 0.006, 1.2), k.mat('#ffffff'), [0, 0.6, 0]));
    g.add(ell(k, k.mat('#ff6b9a', { rough: 0.2, emissive: '#ff6b9a', emissiveIntensity: 0.15 }), [0, 1.42, 0], [0.32, 0.38, 0.32]));
    g.add(mesh(k.cone(0.05, 0.08, 6), k.mat('#ff6b9a'), [0, 1.03, 0], 1, [Math.PI, 0, 0]));
    hand.add(g);
  }
  if (acc.has('knuffel')) {
    const g = new THREE.Group();
    const m = k.mat('#c99a6e', { rough: 0.95 });
    g.add(ell(k, m, [0, 0, 0], [0.16, 0.18, 0.13]));
    g.add(ell(k, m, [0, 0.24, 0], [0.14, 0.13, 0.13]));
    for (const s of [-1, 1]) g.add(ell(k, m, [s * 0.11, 0.35, 0], [0.05, 0.05, 0.04]));
    g.add(ell(k, k.mat('#f3dcc3'), [0, 0.21, 0.11], [0.06, 0.05, 0.03]));
    for (const s of [-1, 1]) g.add(ell(k, k.mat('#2b2d42'), [s * 0.05, 0.27, 0.12], [0.02, 0.02, 0.01]));
    g.position.set(0, -0.05, 0.14);
    hand.add(g);
  }
}

// ---------------------------------------------------------------------------
// Huisdieren
// ---------------------------------------------------------------------------
function buildPet(k: Kit, id: string): THREE.Group | null {
  const def = PET_BY_ID[id];
  if (!def) return null;
  const [a, b, x] = def.colors;
  const g = new THREE.Group();
  const ma = k.mat(a, { rough: 0.8, emissive: a, emissiveIntensity: 0.08 });
  const mb = k.mat(b, { rough: 0.85, emissive: b, emissiveIntensity: 0.06 });
  const mx = k.mat(x, { rough: 0.5 });
  const headY = id === 'uil' ? 0.55 : 0.78;
  const head = new THREE.Group();
  head.position.y = headY;
  g.add(head);
  const eyes = (iris: string, y = 0.04, dx = 0.15, z = 0.3, size = 0.75) => {
    for (const s of [-1, 1]) { const e = eye(k, iris, size, 'glans', s); e.position.set(s * dx, y, z); e.rotation.y = s * 0.3; head.add(e); }
  };
  const blush = (y = -0.08, dx = 0.24, z = 0.27) => { for (const s of [-1, 1]) head.add(ell(k, k.mat('#ff8fa3', { opacity: 0.5 }), [s * dx, y, z], [0.07, 0.04, 0.02], [0, s * 0.5, 0])); };
  const paws = (m: THREE.Material) => { for (const s of [-1, 1]) g.add(ell(k, m, [s * 0.13, 0.07, 0.24], [0.09, 0.07, 0.11])); };

  switch (id) {
    case 'kat':
    case 'vos': {
      g.add(ell(k, ma, [0, 0.3, 0], [0.3, 0.32, 0.28]));
      g.add(ell(k, mb, [0, 0.28, 0.14], [0.2, 0.22, 0.16]));
      head.add(ell(k, ma, [0, 0, 0], [0.36, 0.32, 0.32]));
      head.add(ell(k, mb, [0, -0.1, 0.2], [0.18, 0.12, 0.13]));
      for (const s of [-1, 1]) {
        head.add(mesh(k.cone(0.12, 0.24, 4), ma, [s * 0.22, 0.3, 0], 1, [0, Math.PI / 4, -s * 0.25]));
        head.add(mesh(k.cone(0.06, 0.13, 4), k.mat(id === 'vos' ? x : '#ffc2d1'), [s * 0.22, id === 'vos' ? 0.38 : 0.29, 0.04], 1, [0, Math.PI / 4, -s * 0.25]));
      }
      if (id === 'vos') head.add(mesh(k.cone(0.12, 0.2, 10), mb, [0, -0.08, 0.34], [1, 1, 0.8], [Math.PI / 2, 0, 0]));
      head.add(ell(k, k.mat(id === 'vos' ? '#2b2d42' : '#ff8fab'), [0, -0.04, id === 'vos' ? 0.43 : 0.32], [0.04, 0.03, 0.03]));
      eyes(id === 'vos' ? '#8a5a2b' : '#4caf50', 0.04, 0.15, 0.27);
      blush();
      paws(mb);
      if (id === 'vos') {
        const tail = new THREE.Group();
        tail.add(ell(k, ma, [0, 0.2, 0], [0.16, 0.32, 0.16]));
        tail.add(ell(k, mb, [0, 0.48, 0], [0.11, 0.1, 0.11]));
        tail.position.set(-0.22, 0.12, -0.25); tail.rotation.set(-0.5, 0, 0.7);
        g.add(tail);
      } else {
        const curve = new THREE.CatmullRomCurve3([v3(0, 0.12, -0.22), v3(-0.25, 0.15, -0.3), v3(-0.35, 0.45, -0.25), v3(-0.25, 0.62, -0.2)]);
        g.add(mesh(k.geo('catTail', () => new THREE.TubeGeometry(curve, 16, 0.05, 6)), ma));
        for (let i = 0; i < 3; i++) head.add(ell(k, k.mat(shade(a, -0.1)), [(i - 1) * 0.09, 0.27 - Math.abs(i - 1) * 0.03, 0.12], [0.025, 0.06, 0.02]));
      }
      break;
    }
    case 'konijn': {
      g.add(ell(k, ma, [0, 0.3, 0], [0.3, 0.3, 0.28]));
      head.add(ell(k, ma, [0, 0, 0], [0.34, 0.3, 0.3]));
      for (const s of [-1, 1]) {
        head.add(mesh(k.capsule(0.08, 0.32), ma, [s * 0.13, 0.42, -0.04], 1, [0, 0, -s * 0.15]));
        head.add(mesh(k.capsule(0.045, 0.26), k.mat(b), [s * 0.13, 0.42, 0.03], 1, [0, 0, -s * 0.15]));
      }
      head.add(ell(k, k.mat(x), [0, -0.04, 0.3], [0.04, 0.03, 0.03]));
      head.add(mesh(k.box(0.06, 0.06, 0.02), k.mat('#ffffff'), [0, -0.14, 0.28]));
      eyes('#8a5cc7', 0.04, 0.14, 0.25);
      blush();
      paws(ma);
      g.add(ell(k, k.mat('#ffffff', { rough: 1 }), [0, 0.18, -0.3], [0.11, 0.11, 0.11]));
      break;
    }
    case 'panda': {
      const black = k.mat('#2f2f3a', { rough: 0.85 });
      g.add(ell(k, ma, [0, 0.3, 0], [0.32, 0.32, 0.3]));
      for (const s of [-1, 1]) g.add(ell(k, black, [s * 0.25, 0.32, 0.1], [0.1, 0.16, 0.1], [0.3, 0, s * 0.4]));
      paws(black);
      head.add(ell(k, ma, [0, 0, 0], [0.37, 0.33, 0.32]));
      for (const s of [-1, 1]) { head.add(ell(k, black, [s * 0.27, 0.27, -0.02], [0.1, 0.1, 0.07])); head.add(ell(k, black, [s * 0.14, 0.02, 0.25], [0.1, 0.12, 0.05], [0, s * 0.3, s * 0.5])); }
      head.add(ell(k, black, [0, -0.08, 0.31], [0.05, 0.035, 0.03]));
      eyes('#3a2a22', 0.03, 0.14, 0.29, 0.62);
      blush(-0.1, 0.25, 0.27);
      break;
    }
    case 'uil': {
      g.add(ell(k, ma, [0, 0.42, 0], [0.36, 0.42, 0.33]));
      g.add(ell(k, mb, [0, 0.32, 0.17], [0.24, 0.27, 0.18]));
      for (const s of [-1, 1]) g.add(ell(k, k.mat(shade(a, -0.1)), [s * 0.33, 0.38, -0.02], [0.08, 0.22, 0.16], [0, 0, s * 0.2]));
      for (const s of [-1, 1]) { head.add(ell(k, mb, [s * 0.14, 0.06, 0.26], [0.14, 0.14, 0.06])); head.add(mesh(k.cone(0.07, 0.17, 4), ma, [s * 0.22, 0.36, 0], 1, [0, 0, -s * 0.3])); }
      eyes('#ffb300', 0.06, 0.14, 0.3, 0.7);
      head.add(mesh(k.cone(0.05, 0.1, 6), mx, [0, -0.06, 0.32], 1, [Math.PI / 2 + 0.3, 0, 0]));
      for (const s of [-1, 1]) g.add(ell(k, mx, [s * 0.1, 0.02, 0.16], [0.06, 0.03, 0.08]));
      break;
    }
    case 'draak': {
      g.add(ell(k, ma, [0, 0.32, 0], [0.32, 0.34, 0.3]));
      g.add(ell(k, mb, [0, 0.3, 0.15], [0.2, 0.24, 0.16]));
      head.add(ell(k, ma, [0, 0, 0], [0.36, 0.32, 0.33]));
      head.add(ell(k, ma, [0, -0.1, 0.24], [0.2, 0.13, 0.14]));
      for (const s of [-1, 1]) head.add(ell(k, k.mat(shade(a, -0.2)), [s * 0.06, -0.06, 0.37], [0.02, 0.02, 0.01]));
      for (const s of [-1, 1]) head.add(mesh(k.cone(0.06, 0.2, 8), k.mat('#fff1b8', { rough: 0.4 }), [s * 0.16, 0.32, -0.05], 1, [-0.3, 0, -s * 0.3]));
      eyes('#2e7d5b', 0.06, 0.15, 0.27);
      blush(-0.06);
      paws(ma);
      const sh = new THREE.Shape();
      sh.moveTo(0, 0); sh.quadraticCurveTo(0.2, 0.45, 0.5, 0.42); sh.quadraticCurveTo(0.42, 0.25, 0.48, 0.12); sh.quadraticCurveTo(0.32, 0.12, 0.34, 0.0); sh.quadraticCurveTo(0.18, 0.04, 0, 0);
      const wg = k.geo('dragonWing', () => new THREE.ShapeGeometry(sh, 8));
      for (const s of [-1, 1]) g.add(mesh(wg, k.mat(x, { side: THREE.DoubleSide, rough: 0.5 }), [s * 0.12, 0.42, -0.2], [s, 1, 1], [0, s * -0.6, 0]));
      for (let i = 0; i < 4; i++) g.add(mesh(k.cone(0.05, 0.12, 6), mx, [0, 0.62 - i * 0.16, -0.26 - (i === 0 ? 0 : 0.04)], 1, [-0.9, 0, 0]));
      g.add(mesh(k.cone(0.1, 0.42, 8), ma, [0.18, 0.12, -0.32], 1, [-1.2, 0.5, 0]));
      break;
    }
    case 'eenhoorn': {
      g.add(ell(k, ma, [0, 0.34, 0], [0.3, 0.3, 0.36]));
      for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) g.add(mesh(k.capsule(0.07, 0.16), ma, [sx * 0.15, 0.12, sz * 0.18]));
      for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) g.add(ell(k, k.mat('#c9a7ff'), [sx * 0.15, 0.03, sz * 0.18], [0.075, 0.04, 0.075]));
      head.add(ell(k, ma, [0, 0, 0], [0.32, 0.32, 0.3]));
      head.add(ell(k, k.mat('#ffe3f0'), [0, -0.12, 0.22], [0.16, 0.12, 0.12]));
      head.add(mesh(k.geo('horn', () => { const h = new THREE.ConeGeometry(0.07, 0.36, 10, 6); return h; }), k.mat('#ffd166', { metal: 0.4, rough: 0.25, emissive: '#ffb300', emissiveIntensity: 0.2 }), [0, 0.38, 0.1], 1, [0.3, 0, 0]));
      for (const s of [-1, 1]) head.add(mesh(k.cone(0.07, 0.16, 6), ma, [s * 0.18, 0.3, -0.05], 1, [0, 0, -s * 0.3]));
      const mane = ['#c9a7ff', '#ff9ccf', '#7bd3f2', '#ffd166'];
      for (let i = 0; i < 5; i++) head.add(ell(k, k.mat(mane[i % 4], { rough: 0.6 }), [0, 0.28 - i * 0.12, -0.2 - i * 0.04], [0.1, 0.1, 0.1]));
      for (let i = 0; i < 4; i++) g.add(ell(k, k.mat(mane[i % 4]), [0, 0.42 - i * 0.07, -0.38 - i * 0.03], [0.08, 0.08, 0.08]));
      eyes('#8a5cc7', 0.03, 0.14, 0.25);
      blush(-0.06, 0.22, 0.25);
      break;
    }
  }
  return g;
}

// ---------------------------------------------------------------------------
// Opbouw
// ---------------------------------------------------------------------------
export function buildAvatarMesh(look: AvatarLook, opts: BuildOptions = {}): THREE.Group {
  const k = new Kit(opts.detail === 'laag' ? 12 : 20);
  const root = new THREE.Group();
  root.name = 'avatar';
  const rig: Partial<AvatarRig> = { root };
  const body = new THREE.Group();
  root.add(body);
  rig.body = body;
  const torsoParts = buildBody(k, look, rig);
  body.add(torsoParts);
  root.add(rig.legL!, rig.legR!);
  const head = buildHead(k, look, rig);
  head.position.y = HEAD_Y;
  body.add(head);
  rig.head = head;
  addHeadwear(k, look, head, clothesFor(k, look).extras);
  addBodyAccessories(k, look, torsoParts, rig);

  rig.pet = null;
  if (opts.pet !== false && look.pet !== 'geen') {
    const pet = buildPet(k, look.pet);
    if (pet) {
      pet.scale.setScalar(0.9);
      pet.position.set(1.2, 0, 0.45);
      pet.rotation.y = -0.45;
      root.add(pet);
      rig.pet = pet;
    }
  }
  if (opts.shadow !== false) {
    const tex = radialTexture(k, 'rgba(70,40,90,0.45)', 'rgba(70,40,90,0)');
    const sh = mesh(k.geo('shadowDisc', () => new THREE.CircleGeometry(1, 24)), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }), [rig.pet ? 0.35 : 0, 0.005, 0.1], [rig.pet ? 1.75 : 1.05, 1, 1], [-Math.PI / 2, 0, 0]);
    k.disposables.push(sh.material as THREE.Material);
    root.add(sh);
  }
  root.userData.rig = rig as AvatarRig;
  root.userData.disposables = k.disposables;
  root.userData.dispose = () => disposeAvatarMesh(root);
  return root;
}

export function disposeAvatarMesh(g: THREE.Object3D) {
  const list = g.userData.disposables as { dispose(): void }[] | undefined;
  if (!list) return;
  for (const d of list) d.dispose();
  g.userData.disposables = [];
}

/** Hoe lang elke animatie duurt (seconden). */
export const ANIMATION_SECONDS: Record<AvatarAnimation, number> = { zwaaien: 2.4, wandelen: 3.2, springen: 1.8, dansen: 3.6, juichen: 2.4 };

/** Rustpositie terugzetten. */
/** Heuphoogte van de rig (de gestileerde avatars van styled.ts hebben andere verhoudingen). */
function hipOf(r: AvatarRig): number {
  return (r as AvatarRig & { hipY?: number }).hipY ?? HIP_Y;
}

export function resetPose(g: THREE.Object3D) {
  const r = g.userData.rig as AvatarRig | undefined;
  if (!r) return;
  const HIP_Y = hipOf(r);
  r.body.position.set(0, 0, 0); r.body.rotation.set(0, 0, 0); r.body.scale.set(1, 1, 1);
  r.head.rotation.set(0, 0, 0);
  r.armL.rotation.set(0, 0, 0.16); r.armR.rotation.set(0, 0, -0.16);
  r.legL.rotation.set(0, 0, 0); r.legR.rotation.set(0, 0, 0);
  r.legL.position.y = HIP_Y; r.legR.position.y = HIP_Y;
  r.smile.visible = true; r.open.visible = false;
  if (r.pet) { r.pet.position.y = 0; r.pet.rotation.z = 0; }
}

/**
 * Zet de pose voor animatie `name` op tijdstip t (seconden). Geeft true zolang
 * de animatie loopt. Met reducedMotion: één rustige, stilstaande pose (geen beweging).
 */
export function animateAvatar(g: THREE.Object3D, name: AvatarAnimation, t: number, reducedMotion = false): boolean {
  const r = g.userData.rig as AvatarRig | undefined;
  if (!r) return false;
  const HIP_Y = hipOf(r);
  resetPose(g);
  const dur = ANIMATION_SECONDS[name];
  if (reducedMotion) {
    // Stilstaande pose die toont wat er bedoeld is.
    if (name === 'zwaaien') r.armR.rotation.z = -2.5;
    if (name === 'juichen') { r.armR.rotation.z = -2.6; r.armL.rotation.z = 2.6; r.smile.visible = false; r.open.visible = true; }
    if (name === 'dansen') { r.armL.rotation.z = 2.3; r.body.rotation.z = 0.08; }
    return false;
  }
  if (t >= dur) return false;
  const ease = Math.min(1, t / 0.25) * Math.min(1, (dur - t) / 0.3); // zacht in en uit
  const petHop = (f: number) => { if (r.pet) r.pet.position.y = Math.abs(Math.sin(t * f)) * 0.18 * ease; };
  switch (name) {
    case 'zwaaien':
      r.armR.rotation.z = -0.16 - ease * (2.35 + Math.sin(t * 11) * 0.35);
      r.head.rotation.z = ease * 0.12;
      r.body.rotation.z = ease * 0.04;
      petHop(5);
      break;
    case 'wandelen': {
      const s = Math.sin(t * 8) * ease;
      r.legL.rotation.x = s * 0.55; r.legR.rotation.x = -s * 0.55;
      r.armL.rotation.x = -s * 0.5; r.armR.rotation.x = s * 0.5;
      r.body.position.y = Math.abs(Math.cos(t * 8)) * 0.07 * ease;
      r.legL.position.y = HIP_Y + r.body.position.y; r.legR.position.y = HIP_Y + r.body.position.y;
      r.body.rotation.y = Math.sin(t * 8) * 0.06 * ease;
      petHop(8);
      break;
    }
    case 'springen': {
      const p = (t % 0.9) / 0.9;
      const up = p > 0.12 ? Math.sin(((p - 0.12) / 0.88) * Math.PI) : 0;
      const squash = p < 0.12 ? Math.sin((p / 0.12) * Math.PI) : 0;
      const y = up * 0.6 * ease;
      r.body.position.y = y - squash * 0.08;
      r.legL.position.y = HIP_Y + y; r.legR.position.y = HIP_Y + y;
      r.body.scale.set(1 + squash * 0.06, 1 - squash * 0.06, 1 + squash * 0.06);
      r.armL.rotation.z = 0.16 + up * 1.6 * ease; r.armR.rotation.z = -0.16 - up * 1.6 * ease;
      r.legL.rotation.x = -up * 0.3; r.legR.rotation.x = -up * 0.3;
      petHop(7);
      break;
    }
    case 'dansen': {
      r.body.rotation.z = Math.sin(t * 6) * 0.14 * ease;
      r.body.rotation.y = Math.sin(t * 3) * 0.5 * ease;
      r.armL.rotation.z = 0.16 + (1.6 + Math.sin(t * 6) * 0.8) * ease;
      r.armR.rotation.z = -0.16 - (1.6 - Math.sin(t * 6) * 0.8) * ease;
      r.head.rotation.z = -Math.sin(t * 6) * 0.15 * ease;
      r.legL.rotation.z = Math.max(0, Math.sin(t * 6)) * 0.25 * ease;
      r.legR.rotation.z = -Math.max(0, -Math.sin(t * 6)) * 0.25 * ease;
      r.body.position.y = Math.abs(Math.sin(t * 6)) * 0.06 * ease;
      if (r.pet) r.pet.rotation.z = Math.sin(t * 6) * 0.2 * ease;
      petHop(6);
      break;
    }
    case 'juichen': {
      const hop = Math.abs(Math.sin(t * 7)) * 0.22 * ease;
      r.body.position.y = hop;
      r.legL.position.y = HIP_Y + hop; r.legR.position.y = HIP_Y + hop;
      r.armL.rotation.z = 0.16 + ease * (2.45 + Math.sin(t * 14) * 0.15);
      r.armR.rotation.z = -0.16 - ease * (2.45 + Math.cos(t * 14) * 0.15);
      r.head.rotation.x = -0.12 * ease;
      r.smile.visible = ease < 0.3; r.open.visible = ease >= 0.3;
      petHop(7);
      break;
    }
  }
  return true;
}
