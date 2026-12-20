/**
 * Avatar 'Held' (upgrade december 2026): een volledig procedureel, eigen
 * ontworpen 3D-personage. Geen modellen, afbeeldingen of lettertypes van het
 * net: alles wordt hier met Three.js-vormen en kleine canvastexturen gemaakt.
 *
 * Ontwerp
 * - Verhoudingen ±2,7 hoofden: groot, vriendelijk hoofd (±37 % van de hoogte,
 *   geen chibi), korte ronde ledematen, ogen iets onder het midden van het hoofd.
 * - Zachte toonshading (verloop in 4 stappen) met een warm randlicht in de
 *   shader en een zachte contactschaduw. Gekleurde (geen zwarte) omlijning.
 * - Gezicht = kleine gebogen "stickers" (decals) op het hoofd: grote ogen met
 *   twee glimlichtjes, wenkbrauwen, mond (lach of juichen), blosjes, sproetjes.
 *   Zo kan het figuur knipperen en van uitdrukking wisselen.
 * - Haar = een bol rond het hoofd die binnen de haarlijn in het hoofd zakt:
 *   een zachte, ronde haarlijn zonder gaten. Daarbij staarten, vlechten, knot,
 *   krullen, afro, stekels en drie hoofddoeken (die het hele gezicht vrijlaten).
 *
 * Publieke vorm zoals buildAvatar/styled: THREE.Group met userData.rig
 * (animateAvatar/resetPose werken), userData.disposables, userData.frame,
 * userData.idle (ademen, knipperen, wiegen) en userData.animate.
 */
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  CLOTH_COLORS, EYE_COLORS, HAIR_COLORS, PET_BY_ID, SKIN_TONES, isScarf,
  type AvatarAnimation, type AvatarLook, type EyeStyle, type FaceShape
} from '../../domain/avatar';
import { FOREARM, HEAD, HEAD_C, HEAD_S, HF, NECK_LIFT, HIP_Y, NECK_Y, SHOULDER, UPPER_ARM, capSpec, hairVolume, heroClothes, luminance, shade, type HairCap, type HeroClothes } from './heroParts';

export interface HeroOptions {
  shadow?: boolean;
  detail?: 'laag' | 'normaal';
  /** Huisdier naast het figuur (standaard: ja, behalve bij detail 'laag'). */
  pet?: boolean;
}

export interface HeroRig {
  root: THREE.Group; body: THREE.Group; head: THREE.Group;
  armL: THREE.Group; armR: THREE.Group; legL: THREE.Group; legR: THREE.Group;
  foreL: THREE.Group; foreR: THREE.Group; chest: THREE.Group;
  pet: THREE.Group | null; smile: THREE.Object3D; open: THREE.Object3D;
  eyes: THREE.Object3D[]; brows: THREE.Object3D[];
  hipY: number;
}

// ---------------------------------------------------------------------------
// Kit: materialen (gedeeld per figuur) en alles wat opgeruimd moet worden
// ---------------------------------------------------------------------------
let gradientTex: THREE.DataTexture | null = null;
/** Zacht verloop in 4 stappen: geeft de "geschilderde" toonlook zonder harde randen. */
function toonGradient(): THREE.DataTexture {
  if (gradientTex) return gradientTex;
  const v = [118, 172, 236, 255];
  const data = new Uint8Array(v.flatMap((x) => [x, x, x, 255]));
  gradientTex = new THREE.DataTexture(data, v.length, 1, THREE.RGBAFormat);
  gradientTex.minFilter = THREE.LinearFilter;
  gradientTex.magFilter = THREE.LinearFilter;
  gradientTex.needsUpdate = true;
  return gradientTex;
}

/** Randlicht in de toonshader: een warme gloed langs de rand van elke vorm. */
function addRim(m: THREE.MeshToonMaterial, strength: number) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uRim = { value: strength };
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', 'uniform float uRim;\nvoid main() {')
      .replace('#include <opaque_fragment>', `
        {
          vec3 vdir = normalize( vViewPosition );
          float fres = 1.0 - clamp( dot( normalize( normal ), vdir ), 0.0, 1.0 );
          float rimf = smoothstep( 0.55, 1.0, fres );
          outgoingLight += vec3( 1.0, 0.95, 0.9 ) * rimf * uRim;
          // warme schaduwkant: nooit grauw
          outgoingLight = mix( outgoingLight, outgoingLight * vec3( 1.04, 0.98, 1.0 ), 0.5 );
        }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'held-toon';
}

class Kit {
  disposables: { dispose(): void }[] = [];
  outlines: { mesh: THREE.Mesh; color: string; t: number }[] = [];
  private mats = new Map<string, THREE.Material>();
  private texs = new Map<string, THREE.Texture>();
  constructor(public seg: number, public outline: boolean) {}
  /** Fijner raster voor hoofd en haarkap: een gladde haarlijn zonder kartels. */
  get hiSeg() { return this.seg * (this.outline ? 1.8 : 1.25); }
  own<T extends { dispose(): void }>(x: T): T { this.disposables.push(x); return x; }

  toon(color: string, opts: { map?: THREE.Texture | null; rim?: number; emissive?: number; side?: THREE.Side } = {}): THREE.Material {
    const key = `t|${color}|${opts.map?.uuid ?? ''}|${opts.rim ?? 0.22}|${opts.emissive ?? 0}|${opts.side ?? 0}`;
    let m = this.mats.get(key);
    if (m) return m;
    const t = new THREE.MeshToonMaterial({ color, gradientMap: toonGradient(), map: opts.map ?? null, side: opts.side ?? THREE.FrontSide });
    if (opts.emissive) { t.emissive = new THREE.Color(color); t.emissiveIntensity = opts.emissive; }
    addRim(t, opts.rim ?? 0.22);
    m = this.own(t);
    this.mats.set(key, m);
    return m;
  }

  basic(color: string, opts: { map?: THREE.Texture; transparent?: boolean; opacity?: number; side?: THREE.Side; decal?: boolean } = {}): THREE.Material {
    const key = `b|${color}|${opts.map?.uuid ?? ''}|${opts.transparent ? 1 : 0}|${opts.opacity ?? 1}|${opts.side ?? 0}|${opts.decal ? 1 : 0}`;
    let m = this.mats.get(key);
    if (m) return m;
    m = this.own(new THREE.MeshBasicMaterial({
      color, map: opts.map ?? null, transparent: !!opts.transparent || !!opts.decal, opacity: opts.opacity ?? 1, side: opts.side ?? THREE.FrontSide,
      depthWrite: !opts.decal, polygonOffset: !!opts.decal, polygonOffsetFactor: opts.decal ? -2 : 0, polygonOffsetUnits: opts.decal ? -2 : 0
    }));
    this.mats.set(key, m);
    return m;
  }

  tex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
    const hit = this.texs.get(key);
    if (hit) return hit as THREE.CanvasTexture;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    if (!g) throw new Error('Geen 2D-canvas');
    draw(g);
    const t = this.own(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 2;
    this.texs.set(key, t);
    return t;
  }

  geo<T extends THREE.BufferGeometry>(g: T): T { return this.own(g); }
}

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, pos?: [number, number, number], scale?: [number, number, number] | number, rot?: [number, number, number]): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  if (pos) m.position.set(...pos);
  if (scale !== undefined) typeof scale === 'number' ? m.scale.setScalar(scale) : m.scale.set(...scale);
  if (rot) m.rotation.set(...rot);
  return m;
}

/** Voegt een omlijning (binnenstebuiten iets grotere kopie) toe, in een donkere tint van de kleur. */
function outlined(k: Kit, m: THREE.Mesh, color: string, t = 0.014): THREE.Mesh {
  if (k.outline) k.outlines.push({ mesh: m, color, t });
  return m;
}

/** Lijnkleur: de eigen kleur gemengd met warm donkerpaars, nooit fel oranje of zwart. */
function inkOf(hex: string): string {
  const a = new THREE.Color(hex), b = new THREE.Color('#3a2438');
  const l = luminance(hex);
  return '#' + a.lerp(b, l > 0.55 ? 0.62 : 0.5).getHexString();
}

function applyOutlines(k: Kit) {
  for (const { mesh: m, color, t } of k.outlines) {
    const geo = m.geometry;
    geo.computeBoundingSphere();
    const r = geo.boundingSphere?.radius ?? 1;
    const s = Math.max(Math.abs(m.scale.x), Math.abs(m.scale.y), Math.abs(m.scale.z));
    const f = 1 + t / Math.max(0.03, r * s);
    const ol = new THREE.Mesh(geo, k.basic(inkOf(color), { side: THREE.BackSide }));
    ol.scale.setScalar(f);
    ol.position.copy(geo.boundingSphere?.center ?? new THREE.Vector3()).multiplyScalar(1 - f);
    ol.raycast = () => undefined;
    m.add(ol);
  }
}

// ---------------------------------------------------------------------------
// Hoofd: vorm en oppervlak
// ---------------------------------------------------------------------------
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Punt op het hoofdoppervlak in richting d (eenheidsvector), voor elke gezichtsvorm. Hoofdmiddelpunt = oorsprong. */
function headPoint(d: THREE.Vector3, face: FaceShape, out = new THREE.Vector3()): THREE.Vector3 {
  const low = Math.max(0, -d.y);
  const taper = face === 'hart' ? 0.34 : face === 'ovaal' ? 0.22 : face === 'breed' ? 0.1 : 0.16;
  const w = face === 'breed' ? 1.06 : face === 'ovaal' ? 0.95 : 1;
  const tall = face === 'ovaal' ? 1.05 : 1;
  const k = 1 - taper * low * low;
  // bolle wangen vooraan, iets onder het midden
  const cheek = Math.exp(-((d.y + 0.32) ** 2) / 0.04) * Math.max(0, d.z) * (face === 'rond' || face === 'breed' ? 0.05 : 0.035);
  // iets plattere achterkant onderaan (nek), voorhoofd net iets voller
  const brow = Math.exp(-((d.y - 0.35) ** 2) / 0.05) * Math.max(0, d.z) * 0.015;
  out.set(d.x * HEAD.rx * w * k * (1 + cheek), d.y * HEAD.ry * tall, d.z * HEAD.rz * (1 - 0.1 * low * low) * (1 + cheek * 0.6 + brow));
  return out;
}

/** Richting voor yaw (naar rechts van de kijker = -x) en pitch (omhoog). */
function dirOf(yaw: number, pitch: number): THREE.Vector3 {
  return new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
}

function headGeometry(k: Kit, face: FaceShape): THREE.BufferGeometry {
  const g0 = new THREE.SphereGeometry(1, Math.round(k.hiSeg * 2), Math.round(k.hiSeg * 1.5));
  g0.deleteAttribute('uv');
  const g = mergeVertices(g0);
  g0.dispose();
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    headPoint(v, face, v);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return k.geo(g);
}

/**
 * Een gebogen sticker op het hoofd (ogen, mond, wenkbrauwen, blosjes).
 * Elke hoek wordt op het hoofdoppervlak geprojecteerd; de mesh staat in het
 * middelpunt van de sticker, zodat schalen (knipperen) rond dat punt gebeurt.
 */
function decal(k: Kit, face: FaceShape, yaw: number, pitch: number, w: number, h: number, mat: THREE.Material, lift = 0.006, roll = 0): THREE.Mesh {
  const d0 = dirOf(yaw, pitch);
  const c = headPoint(d0, face);
  // raakvlak: t = horizontaal, b = verticaal
  const n = c.clone().normalize();
  const t = new THREE.Vector3(0, 1, 0).cross(n).normalize();
  if (t.lengthSq() < 0.01) t.set(1, 0, 0);
  const b = n.clone().cross(t).normalize();
  if (roll) { t.applyAxisAngle(n, roll); b.applyAxisAngle(n, roll); }
  const geo = new THREE.PlaneGeometry(w, h, 6, 6);
  const p = geo.attributes.position as THREE.BufferAttribute;
  const q = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    q.copy(c).addScaledVector(t, p.getX(i)).addScaledVector(b, p.getY(i));
    const dir = q.clone().normalize();
    const s = headPoint(dir, face);
    s.addScaledVector(dir, lift).sub(c);
    p.setXYZ(i, s.x, s.y, s.z);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(k.geo(geo), mat);
  m.position.copy(c);
  m.renderOrder = 2;
  return m;
}

// ---------------------------------------------------------------------------
// Gezichtstexturen (canvas)
// ---------------------------------------------------------------------------
function drawEye(g: CanvasRenderingContext2D, W: number, H: number, style: EyeStyle, iris: string, mirror: boolean, skinDark: boolean) {
  g.clearRect(0, 0, W, H);
  g.save();
  if (mirror) { g.translate(W, 0); g.scale(-1, 1); }
  const cx = W / 2, cy = H * 0.56;
  const ink = '#2a1c22';
  if (style === 'lachend') {
    // gesloten lachoogjes: een dikke boog
    g.strokeStyle = ink; g.lineCap = 'round'; g.lineWidth = W * 0.13;
    g.beginPath(); g.arc(cx, cy + H * 0.12, W * 0.3, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
    g.restore();
    return;
  }
  const rx = W * 0.4, ry = H * 0.4;
  // oogwit met zachte schaduw van het ooglid
  g.fillStyle = '#ffffff';
  g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fill();
  const sh = g.createLinearGradient(0, cy - ry, 0, cy);
  sh.addColorStop(0, 'rgba(90,70,110,0.32)'); sh.addColorStop(1, 'rgba(90,70,110,0)');
  g.fillStyle = sh; g.fill();
  // iris: groot, met verloop (onder lichter), donkere rand
  const ix = cx + rx * 0.04, iy = cy + ry * 0.06, ir = rx * 0.8, iry = ry * 0.84;
  g.save();
  g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.clip();
  const ig = g.createLinearGradient(0, iy - iry, 0, iy + iry);
  ig.addColorStop(0, shade(iris, -0.2)); ig.addColorStop(0.55, iris); ig.addColorStop(1, shade(iris, 0.22, 0.1));
  g.fillStyle = ig;
  g.beginPath(); g.ellipse(ix, iy, ir, iry, 0, 0, Math.PI * 2); g.fill();
  g.lineWidth = W * 0.035; g.strokeStyle = shade(iris, -0.3); g.stroke();
  // pupil
  g.fillStyle = '#1b1220';
  g.beginPath(); g.ellipse(ix, iy + iry * 0.02, ir * 0.5, iry * 0.52, 0, 0, Math.PI * 2); g.fill();
  // glimlichtjes
  g.fillStyle = '#ffffff';
  if (style === 'sterren') {
    const star = (x: number, y: number, r: number) => {
      g.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? r * 0.42 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
      g.closePath(); g.fill();
    };
    star(ix + ir * 0.32, iy - iry * 0.36, ir * 0.42);
    star(ix - ir * 0.38, iy + iry * 0.42, ir * 0.2);
  } else {
    g.beginPath(); g.ellipse(ix + ir * 0.34, iy - iry * 0.36, ir * 0.3, iry * 0.26, -0.4, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(ix - ir * 0.36, iy + iry * 0.42, ir * 0.13, iry * 0.11, 0, 0, Math.PI * 2); g.fill();
  }
  g.restore();
  // bovenste wimperlijn, met een zwierig puntje naar buiten
  g.strokeStyle = ink; g.lineCap = 'round'; g.lineJoin = 'round';
  g.lineWidth = W * (style === 'wimpers' ? 0.11 : 0.085);
  g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, Math.PI * 1.06, Math.PI * 1.98); g.stroke();
  g.fillStyle = ink;
  g.beginPath();
  g.moveTo(cx + rx * 0.92, cy - ry * 0.32);
  g.quadraticCurveTo(cx + rx * 1.22, cy - ry * 0.55, cx + rx * 1.18, cy - ry * 0.85);
  g.quadraticCurveTo(cx + rx * 1.02, cy - ry * 0.62, cx + rx * 0.78, cy - ry * 0.62);
  g.fill();
  if (style === 'wimpers') {
    g.lineWidth = W * 0.05;
    for (const [a, l] of [[1.62, 0.2], [1.78, 0.24], [1.9, 0.22]] as const) {
      const x = cx + Math.cos(Math.PI * a) * rx, y = cy + Math.sin(Math.PI * a) * ry;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(Math.PI * a) * W * l * 0.5, y + Math.sin(Math.PI * a) * H * l * 0.45); g.stroke();
    }
  }
  // onderste lijntje: heel licht
  g.lineWidth = W * 0.025; g.strokeStyle = skinDark ? 'rgba(20,10,10,0.35)' : 'rgba(120,70,70,0.35)';
  g.beginPath(); g.ellipse(cx, cy, rx * 0.96, ry * 0.98, 0, Math.PI * 0.2, Math.PI * 0.8); g.stroke();
  g.restore();
}

function drawBrow(g: CanvasRenderingContext2D, W: number, H: number, color: string, mirror: boolean) {
  g.clearRect(0, 0, W, H);
  g.save();
  if (mirror) { g.translate(W, 0); g.scale(-1, 1); }
  g.strokeStyle = color; g.lineCap = 'round';
  g.lineWidth = H * 0.34;
  g.beginPath();
  g.moveTo(W * 0.14, H * 0.66);
  g.quadraticCurveTo(W * 0.5, H * 0.16, W * 0.86, H * 0.46);
  g.stroke();
  g.restore();
}

function drawMouth(g: CanvasRenderingContext2D, W: number, H: number, open: boolean, lip: string) {
  g.clearRect(0, 0, W, H);
  const ink = '#5a2430';
  if (!open) {
    // vriendelijke, licht open lach
    g.fillStyle = ink;
    g.beginPath();
    g.moveTo(W * 0.2, H * 0.34);
    g.quadraticCurveTo(W * 0.5, H * 0.44, W * 0.8, H * 0.34);
    g.quadraticCurveTo(W * 0.5, H * 0.95, W * 0.2, H * 0.34);
    g.fill();
    g.fillStyle = '#ff8f9c';
    g.beginPath(); g.ellipse(W * 0.5, H * 0.66, W * 0.13, H * 0.1, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.moveTo(W * 0.3, H * 0.4); g.quadraticCurveTo(W * 0.5, H * 0.47, W * 0.7, H * 0.4); g.lineTo(W * 0.66, H * 0.48); g.quadraticCurveTo(W * 0.5, H * 0.52, W * 0.34, H * 0.48); g.fill();
    g.strokeStyle = lip; g.lineWidth = H * 0.06; g.lineCap = 'round';
    g.beginPath(); g.moveTo(W * 0.14, H * 0.3); g.quadraticCurveTo(W * 0.18, H * 0.36, W * 0.22, H * 0.34); g.stroke();
    g.beginPath(); g.moveTo(W * 0.86, H * 0.3); g.quadraticCurveTo(W * 0.82, H * 0.36, W * 0.78, H * 0.34); g.stroke();
    return;
  }
  // juichen: grote open mond
  g.fillStyle = ink;
  g.beginPath();
  g.moveTo(W * 0.16, H * 0.22);
  g.quadraticCurveTo(W * 0.5, H * 0.32, W * 0.84, H * 0.22);
  g.quadraticCurveTo(W * 0.78, H * 1.0, W * 0.5, H * 0.98);
  g.quadraticCurveTo(W * 0.22, H * 1.0, W * 0.16, H * 0.22);
  g.fill();
  g.fillStyle = '#ff8f9c';
  g.beginPath(); g.ellipse(W * 0.5, H * 0.8, W * 0.2, H * 0.14, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff';
  g.beginPath(); g.moveTo(W * 0.24, H * 0.27); g.quadraticCurveTo(W * 0.5, H * 0.36, W * 0.76, H * 0.27); g.lineTo(W * 0.72, H * 0.38); g.quadraticCurveTo(W * 0.5, H * 0.44, W * 0.28, H * 0.38); g.fill();
}

function drawBlush(g: CanvasRenderingContext2D, W: number, H: number, color: string, freckles: boolean, freckleColor: string) {
  g.clearRect(0, 0, W, H);
  const gr = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
  gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(255,120,140,0)');
  g.fillStyle = gr;
  g.save(); g.scale(1, H / W); g.beginPath(); g.arc(W / 2, W / 2, W / 2, 0, Math.PI * 2); g.restore(); g.fill();
  if (freckles) {
    g.fillStyle = freckleColor;
    for (const [x, y, r] of [[0.3, 0.38, 0.035], [0.5, 0.3, 0.03], [0.66, 0.44, 0.035], [0.42, 0.56, 0.028], [0.58, 0.62, 0.03]] as const) {
      g.beginPath(); g.arc(W * x, H * y, W * r, 0, Math.PI * 2); g.fill();
    }
  }
}

// ---------------------------------------------------------------------------
// Haar
// ---------------------------------------------------------------------------
/** Bol rond het hoofd; binnen de haarlijn (of het gezichtsovaal bij een hoofddoek) zakt het oppervlak in het hoofd. */
function capGeometry(k: Kit, face: FaceShape, cover: (d: THREE.Vector3) => number, thick: (d: THREE.Vector3) => number): THREE.BufferGeometry {
  const g0 = new THREE.SphereGeometry(1, Math.round(k.hiSeg * 2), Math.round(k.hiSeg * 1.5));
  g0.deleteAttribute('uv');
  const g = mergeVertices(g0);
  g0.dispose();
  const p = g.attributes.position as THREE.BufferAttribute;
  const d = new THREE.Vector3();
  const s = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize();
    const c = cover(d);
    headPoint(d, face, s);
    s.multiplyScalar(lerp(0.93, thick(d), c));
    p.setXYZ(i, s.x, s.y, s.z);
  }
  g.computeVertexNormals();
  return k.geo(g);
}

function hairCap(k: Kit, face: FaceShape, spec: HairCap): THREE.BufferGeometry {
  const cover = (d: THREE.Vector3) => {
    const hl = lerp(spec.nape, spec.front(d.x), smooth(-0.2, 0.35, d.z));
    return smooth(-spec.soft, spec.soft, d.y - hl);
  };
  const thick = (d: THREE.Vector3) => {
    let t = spec.thick;
    if (spec.bump) {
      const f = spec.freq ?? 10;
      t += spec.bump * (Math.sin(d.x * f + 1.3) * Math.sin(d.y * f * 1.1 + 0.4) * Math.sin(d.z * f * 0.9 + 2.1) + 0.5 * Math.sin((d.x + d.z) * f * 1.7));
    }
    if (spec.strands) t += spec.strands * Math.sin(Math.atan2(d.x, d.z) * 34) * smooth(-0.2, 0.6, d.y);
    // iets voller bovenaan
    return t + 0.02 * Math.max(0, d.y);
  };
  return capGeometry(k, face, cover, thick);
}

/** Buis met verlopende dikte langs een kromme (staarten). */
function taperTube(k: Kit, curve: THREE.Curve<THREE.Vector3>, r0: number, r1: number, segs = 24, radial = 12, bulge = 0.2): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(segs, false);
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const c = curve.getPointAt(t);
    const r = lerp(r0, r1, t) * (1 + bulge * Math.sin(Math.PI * Math.min(1, t * 1.6))) * (i === segs ? 0.35 : 1);
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const n = frames.normals[i].clone().multiplyScalar(Math.cos(a)).add(frames.binormals[i].clone().multiplyScalar(Math.sin(a)));
      pos.push(c.x + n.x * r, c.y + n.y * r, c.z + n.z * r);
    }
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < radial; j++) {
    const a = i * (radial + 1) + j, b = a + radial + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return k.geo(g);
}

function buildHair(k: Kit, look: AvatarLook, head: THREE.Group): void {
  const face = look.face;
  const hc = HAIR_COLORS[look.hairColor].hex;
  const hm = k.toon(hc, { rim: 0.3 });
  const dark = k.toon(shade(hc, -0.06), { rim: 0.25 });
  const hg = new THREE.Group();
  hg.position.y = HEAD_C;
  head.add(hg);
  const len = look.hairLength;
  const L = len === 'kort' ? 0.7 : len === 'lang' ? 1.35 : 1;
  const sph = k.geo(new THREE.SphereGeometry(1, k.seg, Math.round(k.seg * 0.75)));
  const tie = k.toon('#ff6f91');

  if (isScarf(look.hair)) {
    buildScarf(k, look, hg);
    return;
  }
  const spec = capSpec(look.hair, len);
  if (spec) hg.add(outlined(k, mesh(hairCap(k, face, spec), hm), hc));
  const cap = hg;
  const ex = new THREE.Group();
  ex.scale.setScalar(HF);
  cap.add(ex);

  switch (look.hair) {
    case 'lang': {
      // haargordijn achter en naast het hoofd, tot kin, schouders of halverwege de rug
      const h = 0.55 + 0.75 * L;
      // enkel naast en achter het hoofd (vanaf net voor het oor): nooit over de wang
      const geo = new THREE.CylinderGeometry(1, 1, h, k.seg * 2, 12, true, Math.PI * 0.4, Math.PI * 1.2);
      const p = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const v = 0.5 - y / h; // 0 boven, 1 onder
        const a = Math.atan2(x, z);
        const r = lerp(1.0, 0.82, smooth(0.1, 0.6, v)) + 0.03 * Math.sin(a * 9 + v * 3) * v + 0.06 * v * v;
        const tip = v > 0.92 ? 0.05 * Math.cos(a * 7) : 0;
        p.setXYZ(i, x * HEAD.rx * 1.07 * r, -v * h + 0.1 + tip, z * HEAD.rz * 1.05 * r - 0.06 * v);
      }
      geo.computeVertexNormals();
      hg.add(mesh(k.geo(geo), k.toon(hc, { rim: 0.3, side: THREE.DoubleSide })));
      break;
    }
    case 'krullen': {
      // krullen langs de zijkant en achteraan
      const n = len === 'kort' ? 14 : len === 'lang' ? 30 : 22;
      for (let i = 0; i < n; i++) {
        const a = Math.PI * 0.62 + (i / (n - 1)) * Math.PI * 0.76;
        const row = i % 3;
        const y = -0.22 - row * 0.12 - (len === 'lang' ? 0.3 * Math.sin((i / n) * Math.PI) : len === 'kort' ? -0.08 : 0);
        const r = 0.085 + 0.015 * ((i * 7) % 3);
        ex.add(mesh(sph, i % 3 ? hm : dark, [Math.sin(a) * 0.54 * 1.0, y, Math.cos(a) * 0.5 * 1.0], r));
      }
      break;
    }
    case 'paardenstaart': {
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.38, -0.5), new THREE.Vector3(0, 0.3, -0.72), new THREE.Vector3(0, -0.1, -0.74), new THREE.Vector3(0, -0.25 - 0.45 * L, -0.6)]);
      ex.add(outlined(k, mesh(taperTube(k, curve, 0.14, 0.07, 24, 14, 0.45), hm), hc));
      ex.add(mesh(k.geo(new THREE.TorusGeometry(0.1, 0.035, 8, 18)), tie, [0, 0.36, -0.55], 1, [0.5, 0, 0]));
      break;
    }
    case 'staartjes': {
      for (const sx of [-1, 1]) {
        const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(sx * 0.42, 0.3, -0.14), new THREE.Vector3(sx * 0.66, 0.3, -0.16), new THREE.Vector3(sx * 0.82, 0.05, -0.12), new THREE.Vector3(sx * 0.8, -0.15 - 0.35 * L, -0.04)]);
        ex.add(outlined(k, mesh(taperTube(k, curve, 0.12, 0.06, 20, 12, 0.5), hm), hc));
        ex.add(mesh(k.geo(new THREE.TorusGeometry(0.085, 0.03, 8, 16)), tie, [sx * 0.5, 0.3, -0.14], 1, [0, Math.PI / 2, 0]));
      }
      break;
    }
    case 'knot': {
      ex.add(outlined(k, mesh(sph, hm, [0, 0.53 * 1.0, -0.2], [0.23, 0.21, 0.23]), hc));
      ex.add(mesh(sph, dark, [0.05, 0.53 * 1.06, -0.17], [0.12, 0.1, 0.12]));
      ex.add(mesh(k.geo(new THREE.TorusGeometry(0.17, 0.035, 8, 20)), tie, [0, 0.53 * 0.86, -0.17], 1, [Math.PI / 2 - 0.35, 0, 0]));
      break;
    }
    case 'vlechten': {
      for (const sx of [-1, 1]) {
        const n = Math.round(5 + 4 * L);
        const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(sx * 0.46, -0.05, -0.12), new THREE.Vector3(sx * 0.5, -0.4, 0.02), new THREE.Vector3(sx * 0.46, -0.6 - 0.6 * L, 0.12)]);
        for (let i = 0; i < n; i++) {
          const t = i / (n - 1);
          const c = curve.getPointAt(t);
          const tan = curve.getTangentAt(t);
          const m = mesh(sph, i % 2 ? hm : dark, [c.x, c.y, c.z], [0.085, 0.11, 0.08]);
          m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan.clone().negate());
          m.rotateZ(i % 2 ? 0.45 : -0.45);
          ex.add(m);
        }
        const end = curve.getPointAt(1);
        ex.add(mesh(k.geo(new THREE.TorusGeometry(0.06, 0.025, 8, 14)), tie, [end.x, end.y - 0.06, end.z], 1, [Math.PI / 2, 0, 0]));
        ex.add(mesh(k.geo(new THREE.ConeGeometry(0.07, 0.14, 10)), hm, [end.x, end.y - 0.15, end.z], 1, [Math.PI, 0, 0]));
      }
      break;
    }
    case 'stekels': {
      const cone = k.geo(new THREE.ConeGeometry(0.13, 0.26, 10));
      const dirs: [number, number][] = [[0, 1.2], [0.6, 1.0], [-0.6, 1.0], [1.4, 0.95], [-1.4, 0.95], [2.4, 0.9], [-2.4, 0.9], [3.1, 0.95], [0.25, 0.75], [-0.3, 0.72]];
      for (const [yaw, pitch] of dirs) {
        const d = dirOf(yaw, pitch);
        const p = headPoint(d, face).multiplyScalar(1.02);
        const m = mesh(cone, hm, [p.x, p.y, p.z]);
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p.clone().normalize().add(new THREE.Vector3(0, 0.4, -0.25)).normalize());
        hg.add(m);
      }
      break;
    }
    default: break;
  }
}

function buildScarf(k: Kit, look: AvatarLook, hg: THREE.Group) {
  const sc = heroScarfColor(look);
  const sm = k.toon(sc, { rim: 0.26 });
  const sm2 = k.toon(shade(sc, -0.07), { rim: 0.22, side: THREE.DoubleSide });
  // gezichtsovaal blijft helemaal vrij (voorhoofd tot kin)
  const open = (d: THREE.Vector3) => {
    const e = (d.x / 0.7) ** 2 + ((d.y + 0.1) / 0.66) ** 2;
    return (1 - smooth(0.8, 1.0, e)) * smooth(0.05, 0.4, d.z);
  };
  const thick = look.hair === 'hoofddoek-sport' ? 1.03 : 1.045;
  const geo = capGeometry(k, look.face, (d) => 1 - open(d), (d) => thick + 0.02 * Math.max(0, d.y) - 0.05 * Math.max(0, -d.y) * Math.abs(d.x) + (look.hair === 'hoofddoek' ? 0.012 * Math.sin(Math.atan2(d.x, d.z) * 7) * Math.max(0, -d.y) : 0));
  hg.add(outlined(k, mesh(geo, sm), sc));
  // hals en schouders (in hoofdcoördinaten: de schouders liggen ±0,7 onder het hoofdmidden)
  const neckTop = -HEAD.ry * 0.62, base = -HEAD_C - (NECK_Y - SHOULDER.y) - 0.05;
  if (look.hair === 'hoofddoek') {
    const pts = [new THREE.Vector2(0.5, base - 0.1), new THREE.Vector2(0.47, base + 0.0), new THREE.Vector2(0.36, base + 0.09), new THREE.Vector2(0.27, base + 0.2), new THREE.Vector2(0.29, neckTop - 0.06), new THREE.Vector2(0.42, neckTop + 0.15)];
    const lathe = new THREE.LatheGeometry(pts, k.seg * 2);
    const lp = lathe.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < lp.count; i++) {
      const x = lp.getX(i), y = lp.getY(i), z = lp.getZ(i);
      const front = Math.max(0, z / 0.47);
      const lowY = y < base ? (base - y) : 0;
      lp.setXYZ(i, x * 1.02, y - front * front * lowY * 0.9 - (y < base - 0.05 ? front * 0.1 : 0), z * 0.82 - 0.02);
    }
    lathe.computeVertexNormals();
    hg.add(mesh(k.geo(lathe), sm2));
  } else {
    const tube = new THREE.CylinderGeometry(0.25, 0.36, 0.75, k.seg, 1, true);
    hg.add(mesh(k.geo(tube), sm2, [0, -0.475, -0.02], [1, 1, 0.85]));
  }
  if (look.hair === 'hoofddoek-wikkel') {
    // gewikkelde band met een knoop bovenaan
    hg.add(outlined(k, mesh(k.geo(new THREE.SphereGeometry(0.2, k.seg, k.seg / 2)), sm, [0, HEAD.ry * 1.0, -0.1], [1.2, 0.8, 1]), sc));
    hg.add(mesh(k.geo(new THREE.SphereGeometry(0.12, k.seg, k.seg / 2)), sm2, [0.12, HEAD.ry * 1.06, -0.02], [1, 0.8, 1]));
  }
}

export function heroScarfColor(look: AvatarLook): string {
  return CLOTH_COLORS[look.scarfColor]?.hex ?? '#b69cff';
}

// ---------------------------------------------------------------------------
// Patronen voor kleren (pyjama's, strepen, regenboog)
// ---------------------------------------------------------------------------
function patternTex(k: Kit, kind: HeroClothes['pattern'], base: string, accent: string): THREE.Texture | null {
  if (kind === 'geen') return null;
  const t = k.tex(`pat|${kind}|${base}|${accent}`, 128, 128, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, 128, 128);
    if (kind === 'strepen') {
      g.fillStyle = accent;
      for (let y = 0; y < 128; y += 32) g.fillRect(0, y, 128, 12);
    } else if (kind === 'regenboog') {
      const cs = ['#ff8fab', '#ffb38a', '#ffd166', '#9be3b0', '#7bd3f2', '#b69cff'];
      cs.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, (i * 128) / 6, 128, 128 / 6 + 1); });
    } else {
      g.fillStyle = accent;
      for (const [x, y, r] of [[24, 24, 9], [88, 40, 7], [52, 84, 8], [110, 100, 6], [16, 104, 6]] as const) {
        g.beginPath();
        for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
        g.closePath(); g.fill();
      }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(kind === 'strepen' ? 1 : 3, kind === 'strepen' ? 2.5 : 2);
  return t;
}

// ---------------------------------------------------------------------------
// Lichaam en kleren
// ---------------------------------------------------------------------------
const v2 = (r: number, y: number) => new THREE.Vector2(r, y);
/** Romp (van onder naar boven), dieptefactor 0,8. */
const TORSO = [v2(0, 0.84), v2(0.3, 0.85), v2(0.33, 0.93), v2(0.325, 1.08), v2(0.32, 1.22), v2(0.335, 1.38), v2(0.31, 1.5), v2(0.22, 1.6), v2(0.11, 1.66), v2(0, 1.68)];
const DEPTH = 0.8;

function lathe(k: Kit, pts: THREE.Vector2[], grow = 0, open = 0): THREE.BufferGeometry {
  const p = pts.map((q) => v2(q.x > 0 ? q.x + grow : 0, q.y));
  const g = open ? new THREE.LatheGeometry(p, k.seg * 2, open / 2, Math.PI * 2 - open) : new THREE.LatheGeometry(p, k.seg * 2);
  return k.geo(g);
}

function buildBody(k: Kit, _look: AvatarLook, cl: HeroClothes, rig: Partial<HeroRig>, skinHex: string) {
  const body = rig.body!;
  const chest = new THREE.Group();
  body.add(chest);
  rig.chest = chest;
  const skin = k.toon(skinHex, { emissive: 0.05, rim: 0.24 });
  const pat = patternTex(k, cl.pattern, cl.top, cl.pattern === 'sterren' ? '#ffe27a' : cl.accent);
  const topM = k.toon(cl.top, { map: pat });
  const sph = k.geo(new THREE.SphereGeometry(1, k.seg, Math.round(k.seg * 0.75)));

  // romp: bovenstuk of jurk
  if (!cl.dress) {
    const torso = outlined(k, mesh(lathe(k, TORSO), topM, [0, 0, 0], [1, 1, DEPTH]), cl.top);
    chest.add(torso);
    chest.userData.torso = torso;
  }
  // hals
  chest.add(mesh(k.geo(new THREE.CylinderGeometry(0.085, 0.095, 0.2, k.seg)), skin, [0, NECK_Y - 0.06, 0]));
  // kraag/zoom per bovenstuk
  const trim = k.toon(shade(cl.top, -0.07));
  if (!cl.dress && (cl.topStyle === 'trui' || cl.topStyle === 'hoodie')) chest.add(mesh(k.geo(new THREE.TorusGeometry(0.115, 0.035, 8, k.seg)), trim, [0, 1.63, 0], [1, 1, 0.9], [Math.PI / 2, 0, 0]));
  if (!cl.dress && (cl.topStyle === 'tshirt' || cl.topStyle === 'langemouw')) chest.add(mesh(k.geo(new THREE.TorusGeometry(0.11, 0.022, 6, k.seg)), trim, [0, 1.635, 0.005], [1, 1, 0.9], [Math.PI / 2, 0, 0]));
  if (!cl.dress) chest.add(mesh(k.geo(new THREE.TorusGeometry(0.33, 0.032, 6, k.seg * 2)), trim, [0, 0.87, 0], [1, DEPTH, 1], [Math.PI / 2, 0, 0]));
  if (!cl.dress && cl.topStyle === 'hoodie') {
    chest.add(mesh(sph, trim, [0, 1.58, -0.2], [0.27, 0.16, 0.12]));
    chest.add(mesh(k.geo(new THREE.CapsuleGeometry(0.012, 0.16, 2, 6)), k.toon('#ffffff'), [-0.06, 1.48, 0.27], 1, [0.1, 0, 0]));
    chest.add(mesh(k.geo(new THREE.CapsuleGeometry(0.012, 0.16, 2, 6)), k.toon('#ffffff'), [0.06, 1.48, 0.27], 1, [0.1, 0, 0]));
    chest.add(mesh(k.geo(new THREE.BoxGeometry(0.3, 0.13, 0.04)), trim, [0, 1.02, 0.265]));
  }
  if (!cl.dress && cl.topStyle === 'blouse') {
    for (const sx of [-1, 1]) chest.add(mesh(k.geo(new THREE.ConeGeometry(0.07, 0.13, 3)), k.toon(shade(cl.top, 0.08)), [sx * 0.07, 1.6, 0.13], [1, 1, 0.35], [Math.PI + 0.3, 0, sx * 0.5]));
    for (let i = 0; i < 3; i++) chest.add(mesh(sph, k.toon(cl.accent), [0, 1.45 - i * 0.16, 0.275 - i * 0.004], 0.022));
  }

  // jurk
  if (cl.dress) {
    const dm = k.toon(cl.dress, { map: cl.pattern !== 'geen' && cl.pattern !== 'strepen' ? pat : null, side: THREE.DoubleSide });
    const long = cl.dressStyle === 'feestjurk';
    const hem = long ? 0.38 : 0.6;
    const pts = [v2(long ? 0.54 : 0.48, hem), v2(long ? 0.5 : 0.44, hem + 0.12), v2(0.36, 1.0), v2(0.33, 1.12), v2(0.34, 1.38), v2(0.32, 1.5), v2(0.23, 1.6), v2(0.12, 1.655)];
    const g = lathe(k, pts, 0.008);
    const pp = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pp.count; i++) {
      const y = pp.getY(i);
      if (y < 0.9) { const a = Math.atan2(pp.getX(i), pp.getZ(i)); const f = 1 + 0.05 * Math.sin(a * 8) * (0.9 - y) * 2; pp.setX(i, pp.getX(i) * f); pp.setZ(i, pp.getZ(i) * f); }
    }
    g.computeVertexNormals();
    const dressMesh = outlined(k, mesh(g, dm, [0, 0, 0], [1, 1, 0.86]), cl.dress);
    chest.add(dressMesh);
    chest.userData.torso = dressMesh;
    chest.add(mesh(k.geo(new THREE.TorusGeometry(0.335, 0.035, 8, k.seg * 2)), k.toon(long ? cl.accent : shade(cl.dress, -0.08)), [0, 1.08, 0], [1, 0.86, 1], [Math.PI / 2, 0, 0]));
    if (long) chest.add(mesh(sph, k.toon(cl.accent), [0, 1.08, 0.27], [0.07, 0.06, 0.04]));
  }

  // armen: schouder → bovenarm → elleboog → onderarm → hand
  const sleeve = cl.dressStyle === 'zomerjurk' ? 'geen' : cl.dress ? 'kort' : cl.topStyle === 'tshirt' ? 'kort' : 'lang';
  const sleeveColor = cl.dress ?? cl.top;
  const sleeveM = cl.dress ? k.toon(cl.dress) : topM;
  const jacketM = cl.jacket ? k.toon(cl.jacket) : null;
  const jacketSleeves = cl.jacket && cl.jacketStyle !== 'vest';
  const upper = k.geo(new THREE.CapsuleGeometry(0.095, UPPER_ARM - 0.06, 6, k.seg));
  const lower = k.geo(new THREE.CapsuleGeometry(0.088, FOREARM - 0.06, 6, k.seg));
  const upperS = k.geo(new THREE.CapsuleGeometry(0.11, UPPER_ARM - 0.06, 6, k.seg));
  const lowerS = k.geo(new THREE.CapsuleGeometry(0.1, FOREARM - 0.08, 6, k.seg));
  const shortSleeve = k.geo(new THREE.CapsuleGeometry(0.118, 0.1, 6, k.seg));
  for (const side of [1, -1]) {
    const arm = new THREE.Group();
    arm.position.set(side * SHOULDER.x, SHOULDER.y, 0);
    const fore = new THREE.Group();
    fore.position.y = -UPPER_ARM;
    arm.add(fore);
    const upMat = jacketSleeves ? jacketM! : sleeve === 'geen' ? skin : sleeveM;
    if (jacketSleeves || sleeve === 'lang') arm.add(outlined(k, mesh(upperS, upMat, [0, -UPPER_ARM / 2, 0]), jacketSleeves ? cl.jacket! : sleeveColor));
    else {
      arm.add(outlined(k, mesh(upper, skin, [0, -UPPER_ARM / 2, 0]), skinHex));
      if (sleeve === 'kort') arm.add(outlined(k, mesh(shortSleeve, sleeveM, [0, -0.07, 0]), sleeveColor));
    }
    // schoudertje (pofmouw bij de feestjurk)
    arm.add(mesh(sph, sleeve === 'geen' && !jacketSleeves ? skin : upMat, [0, -0.02, 0], cl.dressStyle === 'feestjurk' && !jacketSleeves ? 0.15 : 0.12));
    const lowMat = jacketSleeves ? jacketM! : sleeve === 'lang' ? sleeveM : skin;
    fore.add(outlined(k, mesh(sleeve === 'lang' || jacketSleeves ? lowerS : lower, lowMat, [0, -FOREARM / 2, 0]), jacketSleeves ? cl.jacket! : sleeve === 'lang' ? sleeveColor : skinHex));
    if (sleeve === 'lang' || jacketSleeves) fore.add(mesh(k.geo(new THREE.TorusGeometry(0.088, 0.027, 6, k.seg)), k.toon(shade(jacketSleeves ? cl.jacket! : sleeveColor, -0.08)), [0, -FOREARM + 0.04, 0], 1, [Math.PI / 2, 0, 0]));
    // hand: zachte want met duimpje
    const hand = new THREE.Group();
    hand.position.y = -FOREARM - 0.06;
    hand.add(outlined(k, mesh(sph, skin, [0, 0, 0], [0.1, 0.115, 0.085]), skinHex, 0.01));
    hand.add(mesh(sph, skin, [side * -0.06, 0.035, 0.045], [0.04, 0.058, 0.04], [0, 0, side * 0.5]));
    fore.add(hand);
    fore.userData.hand = hand;
    fore.rotation.x = -0.18;
    chest.add(arm);
    if (side === 1) { rig.armL = arm; rig.foreL = fore; } else { rig.armR = arm; rig.foreR = fore; }
  }

  // jas: open voorkant
  if (cl.jacket && jacketM) {
    const longCoat = cl.jacketStyle === 'regenjas' || cl.jacketStyle === 'winterjas';
    const jPts = [v2(longCoat ? 0.36 : 0.33, longCoat ? 0.68 : 0.84), v2(0.33, 0.95), v2(0.315, 1.1), v2(0.32, 1.38), v2(0.3, 1.5), v2(0.22, 1.6), v2(0.15, 1.65)];
    const g = lathe(k, jPts, 0.015, 0.55);
    chest.add(outlined(k, mesh(g, k.toon(cl.jacket, { side: THREE.DoubleSide }), [0, 0, 0], [1, 1, DEPTH + 0.02]), cl.jacket));
    if (cl.jacketStyle === 'winterjas') {
      for (const y of [0.85, 1.05, 1.25]) chest.add(mesh(k.geo(new THREE.TorusGeometry(0.335, 0.03, 6, k.seg * 2, Math.PI * 2 - 0.6)), jacketM, [0, y, 0], [1, DEPTH + 0.04, 1], [Math.PI / 2, 0, Math.PI / 2 + 0.3]));
      chest.add(mesh(k.geo(new THREE.TorusGeometry(0.17, 0.06, 8, k.seg)), k.toon('#fff8ef'), [0, 1.62, 0], [1, 1, 0.85], [Math.PI / 2, 0, 0]));
    }
    if (cl.jacketStyle === 'regenjas') chest.add(mesh(sph, jacketM, [0, 1.6, -0.2], [0.28, 0.18, 0.13]));
    if (cl.jacketStyle === 'jas' || cl.jacketStyle === 'vest') {
      for (const sx of [-1, 1]) chest.add(mesh(k.geo(new THREE.BoxGeometry(0.1, 0.08, 0.03)), k.toon(shade(cl.jacket, -0.08)), [sx * 0.19, 1.05, 0.29], 1, [0, sx * 0.4, 0]));
    }
  }
  // tuinbroek: borststuk en bandjes
  if (!cl.dress && cl.bottomStyle === 'tuinbroek') {
    const bm = k.toon(cl.bottom);
    chest.add(mesh(k.geo(new THREE.BoxGeometry(0.3, 0.3, 0.04)), bm, [0, 1.12, 0.268]));
    for (const sx of [-1, 1]) {
      chest.add(mesh(k.geo(new THREE.BoxGeometry(0.06, 0.56, 0.03)), bm, [sx * 0.13, 1.32, 0.16], 1, [-0.35, 0, 0]));
      chest.add(mesh(sph, k.toon(cl.accent), [sx * 0.12, 1.24, 0.29], 0.025));
    }
  }
}

function buildLegs(k: Kit, cl: HeroClothes, rig: Partial<HeroRig>, root: THREE.Group, skinHex: string) {
  const skin = k.toon(skinHex, { emissive: 0.05, rim: 0.24 });
  const pants = cl.dress ? null : cl.bottomStyle;
  const bm = k.toon(cl.bottom);
  const sph = k.geo(new THREE.SphereGeometry(1, k.seg, Math.round(k.seg * 0.75)));
  // heup/broek bovenaan
  if (!cl.dress) {
    const hip = [v2(0.0, 0.74), v2(0.29, 0.75), v2(0.33, 0.83), v2(0.335, 0.92), v2(0.31, 0.98), v2(0, 0.99)];
    const g = lathe(k, hip);
    root.add(outlined(k, mesh(g, pants === 'rokje' ? skin : bm, [0, 0, 0], [1, 1, DEPTH]), cl.bottom));
    if (pants === 'rokje') {
      const sk = [v2(0.47, 0.6), v2(0.43, 0.68), v2(0.35, 0.88), v2(0.34, 0.97)];
      const sg = lathe(k, sk, 0.005);
      const pp = sg.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pp.count; i++) { const y = pp.getY(i); if (y < 0.8) { const a = Math.atan2(pp.getX(i), pp.getZ(i)); const f = 1 + 0.06 * Math.sin(a * 10); pp.setX(i, pp.getX(i) * f); pp.setZ(i, pp.getZ(i) * f); } }
      sg.computeVertexNormals();
      root.add(outlined(k, mesh(sg, k.toon(cl.bottom, { side: THREE.DoubleSide }), [0, 0, 0], [1, 1, 0.86]), cl.bottom));
    }
  }
  const legLen = HIP_Y - 0.1;
  const thick = pants === 'broek' || pants === 'tuinbroek' || pants === 'legging';
  const legGeo = k.geo(new THREE.CapsuleGeometry(thick && pants !== 'legging' ? 0.15 : 0.13, legLen - 0.18, 6, k.seg));
  const shortGeo = k.geo(new THREE.CylinderGeometry(0.16, 0.16, 0.24, k.seg, 1, false));
  for (const side of [1, -1]) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.16, HIP_Y, 0);
    leg.add(outlined(k, mesh(legGeo, thick ? bm : skin, [0, -legLen / 2 + 0.02, 0]), thick ? cl.bottom : skinHex));
    if (pants === 'kortebroek') leg.add(mesh(shortGeo, bm, [0, -0.1, 0]));
    // schoen
    leg.add(buildShoe(k, cl, side, skin, sph));
    root.add(leg);
    if (side === 1) rig.legL = leg; else rig.legR = leg;
  }
}

function buildShoe(k: Kit, cl: HeroClothes, side: number, skin: THREE.Material, sph: THREE.BufferGeometry): THREE.Group {
  const g = new THREE.Group();
  g.position.set(side * 0.01, -HIP_Y, 0.02);
  g.scale.setScalar(1.12);
  const c = cl.shoe;
  const m = k.toon(c);
  const sole = k.toon(cl.shoeStyle === 'laarzen' ? shade(c, -0.25) : '#fbf7f2');
  switch (cl.shoeStyle) {
    case 'laarzen':
      g.add(mesh(k.geo(new THREE.CylinderGeometry(0.14, 0.135, 0.38, k.seg)), m, [0, 0.27, 0]));
      g.add(outlined(k, mesh(sph, m, [0, 0.09, 0.06], [0.145, 0.1, 0.22]), c));
      g.add(mesh(k.geo(new THREE.TorusGeometry(0.14, 0.022, 6, k.seg)), k.toon(shade(c, 0.1)), [0, 0.46, 0], 1, [Math.PI / 2, 0, 0]));
      g.add(mesh(sph, sole, [0, 0.025, 0.06], [0.15, 0.03, 0.23]));
      break;
    case 'sandalen':
      g.add(mesh(sph, skin, [0, 0.07, 0.06], [0.12, 0.08, 0.2]));
      g.add(mesh(sph, k.toon(shade(c, -0.1)), [0, 0.02, 0.06], [0.14, 0.03, 0.22]));
      g.add(mesh(k.geo(new THREE.TorusGeometry(0.11, 0.022, 6, k.seg, Math.PI)), m, [0, 0.05, 0.12], [1, 1, 1], [0, 0, 0]));
      g.add(mesh(k.geo(new THREE.TorusGeometry(0.11, 0.022, 6, k.seg, Math.PI)), m, [0, 0.08, -0.02], [1, 1, 1], [0, 0, 0]));
      break;
    case 'pantoffels':
      g.add(outlined(k, mesh(sph, m, [0, 0.09, 0.06], [0.16, 0.11, 0.24]), c));
      g.add(mesh(sph, k.toon(shade(c, 0.12)), [0, 0.15, 0.2], 0.06));
      break;
    case 'ballerinas':
      g.add(outlined(k, mesh(sph, m, [0, 0.07, 0.06], [0.13, 0.08, 0.21]), c));
      g.add(mesh(sph, skin, [0, 0.12, 0.0], [0.1, 0.05, 0.12]));
      for (const sx of [-1, 1]) g.add(mesh(sph, k.toon(shade(c, -0.12)), [sx * 0.03, 0.13, 0.17], [0.03, 0.022, 0.015]));
      break;
    default:
      g.add(outlined(k, mesh(sph, m, [0, 0.1, 0.06], [0.15, 0.11, 0.24]), c));
      g.add(mesh(sph, sole, [0, 0.03, 0.065], [0.155, 0.04, 0.245]));
      g.add(mesh(k.geo(new THREE.BoxGeometry(0.1, 0.02, 0.07)), sole, [0, 0.18, 0.12], 1, [-0.5, 0, 0]));
  }
  return g;
}

// ---------------------------------------------------------------------------
// Accessoires en kostuum-extra's
// ---------------------------------------------------------------------------
function buildAccessories(k: Kit, look: AvatarLook, cl: HeroClothes, rig: Partial<HeroRig>) {
  const head = rig.head!;
  const chest = rig.chest!;
  const vol = hairVolume(look.hair);
  const topY = HEAD_C + HEAD.ry * vol.top;
  const acc = cl.accent;
  const sph = k.geo(new THREE.SphereGeometry(1, k.seg, Math.round(k.seg * 0.75)));
  const gold = k.toon('#ffc93c', { rim: 0.35 });
  const ids = new Set([...look.accessories, ...cl.extra]);
  const hatGroup = new THREE.Group();
  hatGroup.position.y = HEAD_C + 0.16 * vol.top * HF;
  hatGroup.rotation.x = -0.12;
  head.add(hatGroup);
  const hs = (vol.side / 1.07) * HF;
  hatGroup.scale.setScalar(hs);

  const domeGeo = (r: number) => k.geo(new THREE.SphereGeometry(r, k.seg * 2, k.seg, 0, Math.PI * 2, 0, Math.PI / 2));
  // op het hoofd
  if (ids.has('muts')) {
    const c = look.accessories.includes('muts') ? acc : cl.accent;
    hatGroup.add(outlined(k, mesh(domeGeo(0.6), k.toon(c), [0, 0, -0.02], [1, 0.82, 0.95]), c));
    hatGroup.add(mesh(k.geo(new THREE.TorusGeometry(0.585, 0.075, 8, k.seg * 2)), k.toon(shade(c, -0.08)), [0, 0.02, -0.02], [1, 0.93, 1], [Math.PI / 2, 0, 0]));
    hatGroup.add(mesh(sph, k.toon('#fff8ef'), [0, 0.52, -0.02], 0.13));
  }
  if (ids.has('zonnehoed')) {
    const c = look.accessories.includes('zonnehoed') ? acc : cl.accent;
    hatGroup.add(outlined(k, mesh(k.geo(new THREE.CylinderGeometry(0.95, 1.0, 0.04, k.seg * 2)), k.toon(c), [0, 0.2, 0]), c));
    hatGroup.add(mesh(domeGeo(0.55), k.toon(c), [0, 0.2, 0], [1, 0.75, 1]));
    hatGroup.add(mesh(k.geo(new THREE.CylinderGeometry(0.56, 0.56, 0.09, k.seg * 2, 1, true)), k.toon('#ff6f91', { side: THREE.DoubleSide }), [0, 0.26, 0]));
  }
  if (ids.has('pet')) {
    hatGroup.add(outlined(k, mesh(domeGeo(0.6), k.toon(acc), [0, 0, -0.02], [1, 0.8, 1]), acc));
    hatGroup.add(mesh(k.geo(new THREE.CylinderGeometry(0.34, 0.34, 0.03, k.seg, 1, false, -Math.PI / 2, Math.PI)), k.toon(shade(acc, -0.1)), [0, 0.04, 0.46], [1, 1, 1.1], [0.12, 0, 0]));
    hatGroup.add(mesh(sph, k.toon(shade(acc, -0.1)), [0, 0.48, -0.02], 0.05));
  }
  if (ids.has('helm')) {
    hatGroup.add(outlined(k, mesh(domeGeo(0.64), k.toon(acc, { rim: 0.4 }), [0, -0.02, -0.04], [1, 0.85, 1.08]), acc));
    for (const x of [-0.18, 0, 0.18]) hatGroup.add(mesh(k.geo(new THREE.BoxGeometry(0.07, 0.03, 0.6)), k.toon('#3d405b'), [x, 0.53, -0.04], 1, [0, 0, x * -1.2]));
  }
  if (ids.has('kroon')) {
    const g = new THREE.CylinderGeometry(0.33, 0.3, 0.22, 10, 1, true);
    hatGroup.add(mesh(k.geo(g), k.toon('#ffc93c', { rim: 0.4, side: THREE.DoubleSide }), [0, 0.42, 0]));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      hatGroup.add(mesh(k.geo(new THREE.ConeGeometry(0.07, 0.16, 6)), gold, [Math.sin(a) * 0.32, 0.6, Math.cos(a) * 0.32]));
      hatGroup.add(mesh(sph, k.toon(i % 2 ? '#ff6f91' : '#58c4ff'), [Math.sin(a) * 0.335, 0.42, Math.cos(a) * 0.335], 0.035));
    }
  }
  if (ids.has('hoed')) {
    hatGroup.add(outlined(k, mesh(k.geo(new THREE.CylinderGeometry(0.34, 0.36, 0.48, k.seg * 2)), k.toon('#2b2d42'), [0, 0.6, 0]), '#2b2d42'));
    hatGroup.add(mesh(k.geo(new THREE.CylinderGeometry(0.6, 0.6, 0.04, k.seg * 2)), k.toon('#2b2d42'), [0, 0.36, 0]));
    hatGroup.add(mesh(k.geo(new THREE.CylinderGeometry(0.365, 0.365, 0.09, k.seg * 2, 1, true)), k.toon(acc, { side: THREE.DoubleSide }), [0, 0.44, 0]));
  }
  if (ids.has('tovenaarshoed')) {
    hatGroup.add(outlined(k, mesh(k.geo(new THREE.ConeGeometry(0.5, 0.95, k.seg * 2)), k.toon(cl.top), [0, 0.68, -0.06], 1, [-0.15, 0, 0.08]), cl.top));
    hatGroup.add(mesh(k.geo(new THREE.CylinderGeometry(0.85, 0.85, 0.04, k.seg * 2)), k.toon(cl.top), [0, 0.24, 0]));
    hatGroup.add(mesh(sph, gold, [0.05, 0.66, 0.2], 0.06));
  }
  if (ids.has('piratenhoed')) {
    const pm = k.toon('#2b2d42');
    hatGroup.add(outlined(k, mesh(domeGeo(0.6), pm, [0, 0.06, 0], [1, 0.75, 1]), '#2b2d42'));
    hatGroup.add(mesh(k.geo(new THREE.CylinderGeometry(0.9, 0.9, 0.04, 3)), pm, [0, 0.12, 0], [1, 1, 0.75], [0, Math.PI / 6 + Math.PI, 0]));
    hatGroup.add(mesh(sph, k.toon('#ffffff'), [0, 0.32, 0.52], [0.07, 0.07, 0.02]));
  }
  if (ids.has('tiara')) {
    hatGroup.add(mesh(k.geo(new THREE.TorusGeometry(0.5, 0.028, 6, k.seg * 2, Math.PI)), gold, [0, 0.12, 0.05], [1, 0.6, 1], [-0.7, 0, 0]));
    hatGroup.add(mesh(k.geo(new THREE.ConeGeometry(0.06, 0.2, 6)), gold, [0, 0.5, 0.2], 1, [0.4, 0, 0]));
    hatGroup.add(mesh(sph, k.toon('#ff8fc8'), [0, 0.42, 0.26], 0.05));
  }
  if (ids.has('koptelefoon')) {
    const km = k.toon(acc);
    hatGroup.add(mesh(k.geo(new THREE.TorusGeometry(0.62, 0.04, 8, k.seg * 2, Math.PI)), km, [0, -0.18, 0], [1.0, 0.95, 1], [0, 0, 0]));
    for (const sx of [-1, 1]) hatGroup.add(outlined(k, mesh(k.geo(new THREE.CylinderGeometry(0.15, 0.15, 0.1, k.seg)), km, [sx * 0.62, -0.24, 0], 1, [0, 0, Math.PI / 2]), acc));
  }
  if (ids.has('oren')) {
    const om = k.toon(cl.top);
    for (const sx of [-1, 1]) {
      hatGroup.add(outlined(k, mesh(sph, om, [sx * 0.36, 0.45, 0], [0.13, 0.13, 0.07]), cl.top));
      hatGroup.add(mesh(sph, k.toon(cl.bottom), [sx * 0.36, 0.45, 0.04], [0.08, 0.08, 0.04]));
    }
  }
  // in het haar
  if (ids.has('haarband')) head.add(mesh(k.geo(new THREE.TorusGeometry(HEAD.rx * vol.side * 0.99, 0.035, 8, k.seg * 2, Math.PI)), k.toon(acc), [0, HEAD_C + 0.12, 0.08], [1, 1.02, 1], [-0.75, 0, 0]));
  if (ids.has('strik')) {
    const g = new THREE.Group();
    g.position.set(0.32 * vol.side, HEAD_C + HEAD.ry * 0.78 * vol.top, 0.2);
    g.rotation.z = -0.4;
    const bm = k.toon(acc);
    for (const sx of [-1, 1]) g.add(outlined(k, mesh(k.geo(new THREE.ConeGeometry(0.1, 0.2, 12)), bm, [sx * 0.1, 0, 0], 1, [0, 0, sx * Math.PI / 2]), acc));
    g.add(mesh(sph, k.toon(shade(acc, -0.08)), [0, 0, 0], 0.05));
    head.add(g);
  }
  if (ids.has('bloem')) {
    const g = new THREE.Group();
    g.position.set(-0.36 * vol.side, HEAD_C + HEAD.ry * 0.7 * vol.top, 0.22);
    g.lookAt(new THREE.Vector3(-1.5, HEAD_C + 1.5, 2));
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; g.add(mesh(sph, k.toon('#ff8fc8'), [Math.cos(a) * 0.07, Math.sin(a) * 0.07, 0], [0.055, 0.055, 0.025])); }
    g.add(mesh(sph, k.toon('#ffd166'), [0, 0, 0.02], 0.04));
    head.add(g);
  }
  if (ids.has('kattenoren')) {
    for (const sx of [-1, 1]) {
      const e = mesh(k.geo(new THREE.ConeGeometry(0.12, 0.22, 4)), k.toon(acc), [sx * 0.3 * vol.side, topY - 0.06, 0], [1, 1, 0.5], [0, Math.PI / 4, sx * -0.35]);
      head.add(outlined(k, e, acc));
      head.add(mesh(k.geo(new THREE.ConeGeometry(0.07, 0.14, 4)), k.toon('#ffb3c7'), [sx * 0.3 * vol.side, topY - 0.07, 0.035], [1, 1, 0.4], [0, Math.PI / 4, sx * -0.35]));
    }
  }
  // brillen (gezicht)
  const glasses = ids.has('leesbril') ? 'leesbril' : ids.has('bril') ? 'bril' : ids.has('sterren') ? 'sterren' : null;
  if (glasses) {
    const g = new THREE.Group();
    const eye = headPoint(dirOf(0.36, -0.06), look.face);
    g.position.set(0, HEAD_C + eye.y, eye.z + 0.05);
    const frame = k.toon(glasses === 'leesbril' ? '#7a4a2a' : glasses === 'bril' ? '#2b2d42' : '#ff6f91', { rim: 0.4 });
    for (const sx of [-1, 1]) {
      if (glasses === 'sterren') {
        const s = new THREE.Shape();
        for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 ? 0.06 : 0.13; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) s.lineTo(x, y); else s.moveTo(x, y); }
        g.add(mesh(k.geo(new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false })), frame, [sx * eye.x, 0, 0]));
      } else {
        g.add(mesh(k.geo(new THREE.TorusGeometry(0.11, 0.018, 8, k.seg)), frame, [sx * eye.x, 0, 0]));
        if (glasses === 'bril') g.add(mesh(k.geo(new THREE.CircleGeometry(0.105, k.seg)), k.basic('#30344a', { transparent: true, opacity: 0.85 }), [sx * eye.x, 0, 0]));
      }
      g.add(mesh(k.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.4, 6)), frame, [sx * (eye.x + 0.11), 0.02, -0.2], 1, [Math.PI / 2, 0, 0]));
    }
    g.add(mesh(k.geo(new THREE.TorusGeometry(0.06, 0.015, 6, 10, Math.PI)), frame, [0, 0.0, 0.0]));
    head.add(g);
  }
  // hals
  if (ids.has('sjaal')) {
    const c = acc;
    chest.add(outlined(k, mesh(k.geo(new THREE.TorusGeometry(0.16, 0.08, 10, k.seg)), k.toon(c), [0, 1.63, 0.0], [1, 1, 0.9], [Math.PI / 2, 0, 0]), c));
    chest.add(mesh(k.geo(new THREE.BoxGeometry(0.12, 0.34, 0.05)), k.toon(c), [0.1, 1.44, 0.28], 1, [0.15, 0, 0.12]));
  }
  if (ids.has('ketting') || ids.has('parelketting')) {
    const pearl = ids.has('parelketting');
    for (let i = 0; i < 11; i++) {
      const a = -Math.PI * 0.42 + (i / 10) * Math.PI * 0.84;
      chest.add(mesh(sph, k.toon(pearl ? '#fffaf0' : ['#ff6f91', '#ffd166', '#58c4ff'][i % 3], { rim: 0.4 }), [Math.sin(a) * 0.17, 1.6 - Math.cos(a) * 0.09, Math.cos(a) * 0.15 + 0.06], 0.028));
    }
  }
  if (ids.has('medaille')) {
    chest.add(mesh(k.geo(new THREE.BoxGeometry(0.05, 0.22, 0.02)), k.toon('#4d6bff'), [-0.06, 1.5, 0.275], 1, [0.2, 0, 0.3]));
    chest.add(mesh(k.geo(new THREE.BoxGeometry(0.05, 0.22, 0.02)), k.toon('#ff5c7a'), [0.06, 1.5, 0.275], 1, [0.2, 0, -0.3]));
    chest.add(mesh(k.geo(new THREE.CylinderGeometry(0.07, 0.07, 0.02, k.seg)), gold, [0, 1.38, 0.29], 1, [Math.PI / 2 - 0.15, 0, 0]));
  }
  if (ids.has('embleem')) {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 ? 0.045 : 0.1; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) s.lineTo(x, y); else s.moveTo(x, y); }
    chest.add(mesh(k.geo(new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false })), k.toon(cl.accent, { rim: 0.4 }), [0, 1.33, 0.275]));
  }
  if (ids.has('kraag')) chest.add(outlined(k, mesh(k.geo(new THREE.TorusGeometry(0.2, 0.06, 10, k.seg)), k.toon(cl.accent), [0, 1.61, 0], [1, 1, 0.9], [Math.PI / 2, 0, 0]), cl.accent));
  if (ids.has('buikje')) chest.add(mesh(sph, k.toon(cl.bottom), [0, 1.12, 0.2], [0.21, 0.26, 0.1]));
  if (ids.has('stekels')) for (let i = 0; i < 5; i++) chest.add(mesh(k.geo(new THREE.ConeGeometry(0.07, 0.16, 4)), k.toon(cl.accent), [0, 1.6 - i * 0.17, -0.25 + i * 0.003], 1, [-Math.PI / 2 - 0.1, 0, 0]));
  // rug
  if (ids.has('cape')) {
    const c = look.accessories.includes('cape') ? '#ff5c7a' : shade(cl.top, -0.12);
    const geo = new THREE.CylinderGeometry(0.3, 0.55, 1.15, k.seg * 2, 6, true, Math.PI * 0.62, Math.PI * 0.76);
    const p = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); const a = Math.atan2(p.getX(i), p.getZ(i)); p.setZ(i, p.getZ(i) * 0.75 - 0.03 * (0.6 - y)); p.setY(i, y + 0.03 * Math.sin(a * 6) * (y < -0.4 ? 1 : 0)); }
    geo.computeVertexNormals();
    chest.add(outlined(k, mesh(k.geo(geo), k.toon(c, { side: THREE.DoubleSide }), [0, 1.04, -0.04]), c));
    chest.add(mesh(sph, gold, [-0.15, 1.6, 0.19], 0.04));
    chest.add(mesh(sph, gold, [0.15, 1.6, 0.19], 0.04));
  }
  if (ids.has('rugzak')) {
    const c = look.accessories.includes('rugzak') ? acc : cl.accent;
    chest.add(outlined(k, mesh(k.geo(new THREE.CapsuleGeometry(0.2, 0.2, 6, k.seg)), k.toon(c), [0, 1.22, -0.33], [1.05, 1, 0.65]), c));
    chest.add(mesh(k.geo(new THREE.BoxGeometry(0.26, 0.14, 0.06)), k.toon(shade(c, -0.08)), [0, 1.12, -0.46]));
    for (const sx of [-1, 1]) chest.add(mesh(k.geo(new THREE.TorusGeometry(0.2, 0.025, 6, k.seg, Math.PI)), k.toon(shade(c, -0.12)), [sx * 0.17, 1.3, -0.04], [1, 1.25, 1], [0, Math.PI / 2, 0]));
  }
  if (ids.has('raket')) {
    for (const sx of [-1, 1]) {
      chest.add(outlined(k, mesh(k.geo(new THREE.CapsuleGeometry(0.09, 0.32, 6, k.seg)), k.toon('#e8ecf5', { rim: 0.4 }), [sx * 0.12, 1.2, -0.32]), '#e8ecf5'));
      chest.add(mesh(k.geo(new THREE.ConeGeometry(0.09, 0.16, k.seg)), k.toon('#ff5c7a'), [sx * 0.12, 1.5, -0.32]));
      chest.add(mesh(k.geo(new THREE.ConeGeometry(0.07, 0.18, k.seg)), k.basic('#ffb347', { transparent: true, opacity: 0.9 }), [sx * 0.12, 0.92, -0.32], 1, [Math.PI, 0, 0]));
    }
  }
  if (ids.has('vlinder') || ids.has('feevleugels')) {
    const fee = ids.has('feevleugels');
    const wm = fee ? k.basic('#d9f2ff', { transparent: true, opacity: 0.7, side: THREE.DoubleSide }) : k.toon('#ff9fd0', { side: THREE.DoubleSide, rim: 0.35 });
    for (const sx of [-1, 1]) {
      const s = new THREE.Shape();
      s.moveTo(0, 0); s.bezierCurveTo(0.2, 0.35, 0.55, 0.45, 0.55, 0.15); s.bezierCurveTo(0.55, 0.0, 0.3, -0.05, 0.0, 0.0);
      s.bezierCurveTo(0.25, -0.08, 0.42, -0.3, 0.3, -0.4); s.bezierCurveTo(0.18, -0.45, 0.05, -0.2, 0, 0);
      const m = mesh(k.geo(new THREE.ShapeGeometry(s, 12)), wm, [sx * 0.05, 1.32, -0.3], [sx, 1, 1], [0, sx * 0.5, 0]);
      chest.add(m);
    }
  }
  // in de hand
  const handR = (rig.foreR!.userData.hand as THREE.Group);
  const handL = (rig.foreL!.userData.hand as THREE.Group);
  if (ids.has('toverstaf')) {
    handR.add(mesh(k.geo(new THREE.CylinderGeometry(0.018, 0.022, 0.5, 8)), k.toon('#3d405b'), [0, 0.05, 0.12], 1, [Math.PI / 2 - 0.4, 0, 0]));
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 ? 0.04 : 0.09; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) s.lineTo(x, y); else s.moveTo(x, y); }
    handR.add(mesh(k.geo(new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: false })), gold, [0, 0.16, 0.36]));
  }
  if (ids.has('voetbal')) {
    const t = k.tex('voetbal', 128, 64, (g) => {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#2b2d42';
      for (const [x, y] of [[16, 16], [48, 40], [80, 16], [112, 40], [0, 40], [32, 60], [96, 60], [64, 4]]) { g.beginPath(); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; g.lineTo(x + Math.cos(a) * 8, y + Math.sin(a) * 8); } g.fill(); }
    });
    handL.add(mesh(k.geo(new THREE.SphereGeometry(0.15, k.seg, k.seg / 2)), k.toon('#ffffff', { map: t }), [0, -0.12, 0.08]));
  }
  if (ids.has('ballon')) {
    handL.add(mesh(k.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.9, 4)), k.basic('#6b6b7b'), [0, 0.45, 0]));
    handL.add(outlined(k, mesh(sph, k.toon(acc, { rim: 0.45 }), [0, 1.0, 0], [0.22, 0.27, 0.22]), acc));
    handL.add(mesh(k.geo(new THREE.ConeGeometry(0.03, 0.05, 6)), k.toon(acc), [0, 0.72, 0], 1, [Math.PI, 0, 0]));
  }
  if (ids.has('knuffel')) {
    const bm = k.toon('#c99a6e');
    const g = new THREE.Group();
    g.position.set(0, -0.1, 0.12);
    g.add(outlined(k, mesh(sph, bm, [0, 0, 0], [0.12, 0.14, 0.1]), '#c99a6e'));
    g.add(mesh(sph, bm, [0, 0.17, 0], 0.1));
    for (const sx of [-1, 1]) g.add(mesh(sph, bm, [sx * 0.08, 0.25, 0], 0.04));
    g.add(mesh(sph, k.toon('#f3dcc3'), [0, 0.15, 0.08], [0.045, 0.035, 0.03]));
    handL.add(g);
  }
}

// ---------------------------------------------------------------------------
// Huisdier: klein, rond en vriendelijk
// ---------------------------------------------------------------------------
function buildPet(k: Kit, id: string): THREE.Group | null {
  const def = PET_BY_ID[id];
  if (!def) return null;
  const [a, b, c] = def.colors;
  const g = new THREE.Group();
  const sph = k.geo(new THREE.SphereGeometry(1, k.seg, Math.round(k.seg * 0.75)));
  const ma = k.toon(a), mb = k.toon(b), mc = k.toon(c);
  const bird = id === 'uil';
  g.add(outlined(k, mesh(sph, ma, [0, 0.28, 0], bird ? [0.26, 0.32, 0.24] : [0.24, 0.2, 0.32]), a));
  const head = new THREE.Group();
  head.position.set(0, bird ? 0.62 : 0.55, bird ? 0.02 : 0.2);
  g.add(head);
  head.add(outlined(k, mesh(sph, id === 'panda' ? ma : ma, [0, 0, 0], [0.22, 0.2, 0.2]), a));
  head.add(mesh(sph, id === 'panda' ? ma : mb, [0, -0.05, 0.13], [0.11, 0.08, 0.08]));
  for (const sx of [-1, 1]) {
    if (id === 'panda') head.add(mesh(sph, mb, [sx * 0.08, 0.03, 0.15], [0.06, 0.07, 0.04]));
    head.add(mesh(sph, k.basic('#1b1220'), [sx * 0.08, 0.03, 0.18], [0.035, 0.042, 0.02]));
    head.add(mesh(sph, k.basic('#ffffff'), [sx * 0.08 + 0.012, 0.05, 0.197], 0.011));
    head.add(mesh(sph, k.basic('#ff9fb0', { transparent: true, opacity: 0.6 }), [sx * 0.14, -0.05, 0.15], [0.03, 0.02, 0.01]));
    if (id === 'kat' || id === 'vos') head.add(mesh(k.geo(new THREE.ConeGeometry(0.07, 0.14, 4)), ma, [sx * 0.12, 0.2, 0], [1, 1, 0.6], [0, Math.PI / 4, sx * -0.3]));
    if (id === 'konijn') head.add(outlined(k, mesh(sph, ma, [sx * 0.07, 0.28, -0.02], [0.05, 0.16, 0.04], [0, 0, sx * -0.15]), a));
    if (id === 'panda') head.add(mesh(sph, mb, [sx * 0.15, 0.16, 0], 0.06));
    if (id === 'uil') head.add(mesh(k.geo(new THREE.ConeGeometry(0.05, 0.1, 4)), mc, [sx * 0.13, 0.17, 0], 1, [0, 0, sx * -0.4]));
    if (id === 'draak') head.add(mesh(k.geo(new THREE.ConeGeometry(0.04, 0.12, 6)), mb, [sx * 0.08, 0.2, -0.03], 1, [-0.3, 0, sx * -0.2]));
    if (bird || id === 'draak') g.add(mesh(sph, id === 'draak' ? mc : mb, [sx * 0.24, 0.32, -0.05], [0.06, 0.16, 0.12], [0, 0, sx * 0.4]));
    else for (const z of [0.18, -0.16]) g.add(mesh(sph, ma, [sx * 0.12, 0.08, z], [0.07, 0.08, 0.08]));
  }
  if (id === 'eenhoorn') { head.add(mesh(k.geo(new THREE.ConeGeometry(0.035, 0.18, 8)), mc, [0, 0.24, 0.05], 1, [0.3, 0, 0])); head.add(mesh(sph, k.toon(b), [0, 0.12, -0.12], [0.08, 0.14, 0.1])); }
  if (id === 'uil') head.add(mesh(k.geo(new THREE.ConeGeometry(0.03, 0.06, 4)), mc, [0, -0.02, 0.2], 1, [Math.PI / 2, 0, 0]));
  // staart
  if (!bird) {
    const tail = id === 'vos' || id === 'kat' || id === 'draak' ? mesh(k.geo(new THREE.CapsuleGeometry(0.05, 0.25, 4, 8)), id === 'vos' ? ma : ma, [0, 0.38, -0.34], 1, [-0.7, 0, 0]) : mesh(sph, mb, [0, 0.32, -0.32], 0.07);
    g.add(tail);
    if (id === 'vos') g.add(mesh(sph, mb, [0, 0.5, -0.43], 0.055));
  }
  return g;
}

// ---------------------------------------------------------------------------
// Bouwen
// ---------------------------------------------------------------------------
export function buildHeroAvatar(look: AvatarLook, opts: HeroOptions = {}): THREE.Group {
  const low = opts.detail === 'laag';
  const k = new Kit(low ? 16 : 28, !low);
  const cl = heroClothes(look);
  const skinHex = SKIN_TONES[look.skin].hex;
  const skinDark = luminance(skinHex) < 0.45;
  const root = new THREE.Group();
  root.name = 'held';
  const body = new THREE.Group();
  root.add(body);
  const rig: Partial<HeroRig> = { root, body, hipY: HIP_Y, pet: null };

  buildBody(k, look, cl, rig, skinHex);
  buildLegs(k, cl, rig, root, skinHex);

  // hoofd
  const head = new THREE.Group();
  head.position.y = NECK_Y + NECK_LIFT;
  head.scale.setScalar(HEAD_S);
  rig.chest!.add(head);
  rig.head = head;
  const skin = k.toon(skinHex, { emissive: 0.05, rim: 0.24 });
  const hm = outlined(k, mesh(headGeometry(k, look.face), skin, [0, HEAD_C, 0]), skinHex);
  head.add(hm);
  const face = new THREE.Group();
  face.position.y = HEAD_C;
  head.add(face);
  // oren (onder het haar of de hoofddoek)
  if (!isScarf(look.hair)) {
    for (const sx of [-1, 1]) {
      const p = headPoint(dirOf(sx * 1.52, -0.1), look.face);
      face.add(mesh(k.geo(new THREE.SphereGeometry(1, 16, 12)), skin, [p.x, p.y, p.z - 0.02], [0.066, 0.12, 0.088]));
    }
  }
  // neusje
  const np = headPoint(dirOf(0, -0.2), look.face);
  face.add(mesh(k.geo(new THREE.SphereGeometry(1, 16, 12)), k.toon(shade(skinHex, -0.04), { rim: 0.1 }), [np.x, np.y, np.z - 0.005], [0.05, 0.038, 0.032]));

  // ogen
  const iris = EYE_COLORS[look.eyeColor].hex;
  const eyes: THREE.Object3D[] = [];
  for (const side of [1, -1]) {
    const t = k.tex(`oog|${look.eyes}|${iris}|${side}|${skinDark}`, 128, 160, (g) => drawEye(g, 128, 160, look.eyes, iris, side === -1, skinDark));
    const e = decal(k, look.face, side * 0.37, -0.08, 0.22, 0.275, k.basic('#ffffff', { map: t, decal: true }));
    face.add(e);
    eyes.push(e);
  }
  // wenkbrauwen
  const hair = HAIR_COLORS[look.hairColor].hex;
  const browC = luminance(hair) > 0.6 ? shade(hair, -0.35) : shade(hair, -0.05);
  const brows: THREE.Object3D[] = [];
  for (const side of [1, -1]) {
    const t = k.tex(`wenk|${browC}|${side}`, 128, 48, (g) => drawBrow(g, 128, 48, browC, side === -1));
    const b = decal(k, look.face, side * 0.37, 0.2, 0.19, 0.07, k.basic('#ffffff', { map: t, decal: true }), 0.006, side * -0.08);
    face.add(b);
    brows.push(b);
  }
  // mond: lach en juichen
  const lip = shade(skinHex, -0.15, 0.1);
  const smile = decal(k, look.face, 0, -0.37, 0.3, 0.19, k.basic('#ffffff', { map: k.tex(`mond|0|${lip}`, 128, 84, (g) => drawMouth(g, 128, 84, false, lip)), decal: true }));
  const open = decal(k, look.face, 0, -0.4, 0.27, 0.2, k.basic('#ffffff', { map: k.tex(`mond|1`, 128, 96, (g) => drawMouth(g, 128, 96, true, lip)), decal: true }));
  open.visible = false;
  face.add(smile, open);
  // blosjes (en sproetjes)
  const blush = skinDark ? 'rgba(255,110,120,0.42)' : 'rgba(255,120,140,0.5)';
  const freck = shade(skinHex, -0.22);
  for (const side of [1, -1]) {
    const t = k.tex(`blos|${blush}|${look.freckles ? 1 : 0}|${freck}`, 96, 64, (g) => drawBlush(g, 96, 64, blush, !!look.freckles, freck));
    face.add(decal(k, look.face, side * 0.6, -0.3, 0.22, 0.14, k.basic('#ffffff', { map: t, decal: true }), 0.004));
  }

  buildHair(k, look, head);
  buildAccessories(k, look, cl, rig);

  // huisdier
  const withPet = opts.pet ?? !low;
  if (withPet && look.pet !== 'geen') {
    const pet = buildPet(k, look.pet);
    if (pet) {
      pet.position.set(0.95, 0, 0.35);
      pet.rotation.y = -0.45;
      pet.scale.setScalar(1.15);
      root.add(pet);
      rig.pet = pet;
    }
  }

  // zachte contactschaduw
  if (opts.shadow !== false) {
    const t = k.tex('schaduw', 64, 64, (g) => {
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(50,30,70,0.42)'); gr.addColorStop(0.6, 'rgba(50,30,70,0.18)'); gr.addColorStop(1, 'rgba(50,30,70,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    });
    const sh = mesh(k.geo(new THREE.CircleGeometry(1, 32)), k.basic('#ffffff', { map: t, transparent: true }), [0, 0.006, 0.04], [0.62, 0.5, 1], [-Math.PI / 2, 0, 0]);
    (sh.material as THREE.MeshBasicMaterial).depthWrite = false;
    sh.renderOrder = -1;
    root.add(sh);
    if (rig.pet) root.add(mesh(sh.geometry, sh.material as THREE.Material, [0.95, 0.007, 0.35], [0.34, 0.3, 1], [-Math.PI / 2, 0, 0]));
  }

  applyOutlines(k);
  rig.smile = smile;
  rig.open = open;
  rig.eyes = eyes;
  rig.brows = brows;
  root.userData.rig = rig as HeroRig;
  root.userData.disposables = k.disposables;
  const vol = hairVolume(look.hair);
  const top = 0.1 + NECK_Y + NECK_LIFT + HEAD_S * (HEAD_C + HEAD.ry * vol.top + (look.accessories.some((a) => ['hoed', 'kroon', 'muts', 'tiara'].includes(a)) || cl.extra.includes('tovenaarshoed') ? 0.36 : 0.16));
  root.userData.frame = { headY: NECK_Y + NECK_LIFT + HEAD_C * HEAD_S, headR: HEAD.ry * 1.05 * HEAD_S, top, w: rig.pet ? 2.5 : 1.7, cx: rig.pet ? 0.3 : 0, pad: 1.1 };
  root.userData.armRest = 0.16;
  root.userData.idle = (t: number) => idleHero(root, t);
  root.userData.animate = (name: AvatarAnimation, t: number, rm: boolean, base: (g: THREE.Object3D, n: AvatarAnimation, t: number, rm: boolean) => boolean) => animateHero(root, name, t, rm, base);
  resetHero(root);
  return root;
}

/** Rustpose van de extra gewrichten (ellebogen, ogen). */
function resetHero(g: THREE.Object3D) {
  const r = g.userData.rig as HeroRig | undefined;
  if (!r) return;
  r.foreL.rotation.set(-0.18, 0, 0.05);
  r.foreR.rotation.set(-0.18, 0, -0.05);
  r.chest.position.set(0, 0, 0);
  for (const e of r.eyes) e.scale.set(1, 1, 1);
  for (const b of r.brows) b.position.y = b.userData.y0 ?? (b.userData.y0 = b.position.y);
  r.armL.rotation.set(0, 0, 0.16);
  r.armR.rotation.set(0, 0, -0.16);
}

/**
 * Rustige levendigheid: ademen, af en toe knipperen, licht wiegen en het
 * hoofd een beetje bewegen. Deterministisch in t (seconden).
 */
export function idleHero(g: THREE.Object3D, t: number) {
  const r = g.userData.rig as HeroRig | undefined;
  if (!r) return;
  const breath = Math.sin(t * 1.9);
  const torso = r.chest.userData.torso as THREE.Object3D | undefined;
  if (torso) torso.scale.set(1 + breath * 0.008, 1 + breath * 0.01, (torso.userData.z0 ??= torso.scale.z) * (1 + breath * 0.012));
  r.chest.position.y = breath * 0.006;
  r.body.rotation.z = Math.sin(t * 0.7) * 0.018;
  r.head.rotation.z = Math.sin(t * 0.55 + 1) * 0.045;
  r.head.rotation.y = Math.sin(t * 0.35) * 0.09;
  r.head.rotation.x = Math.sin(t * 0.8 + 2) * 0.02;
  r.armL.rotation.z = 0.16 + breath * 0.02;
  r.armR.rotation.z = -0.16 - breath * 0.02;
  r.armL.rotation.x = Math.sin(t * 0.7) * 0.03;
  r.armR.rotation.x = -Math.sin(t * 0.7) * 0.03;
  // knipperen: elke ±3,7 s, soms dubbel
  const cyc = t % 3.7;
  const blinkAt = (c: number) => Math.max(0, 1 - Math.abs(c - 0.09) / 0.09);
  const bl = Math.max(blinkAt(cyc), Math.floor(t / 3.7) % 3 === 1 ? blinkAt(cyc - 0.28) : 0);
  for (const e of r.eyes) e.scale.y = 1 - bl * 0.9;
  for (const b of r.brows) b.position.y = (b.userData.y0 ?? b.position.y) - bl * 0.012;
  if (r.pet) { r.pet.position.y = Math.abs(Math.sin(t * 1.4)) * 0.03; r.pet.rotation.z = Math.sin(t * 1.4) * 0.03; }
}

/** De gewone animaties (rig zoals buildAvatar) plus ellebogen en wenkbrauwen. */
export function animateHero(g: THREE.Object3D, name: AvatarAnimation, t: number, rm: boolean, base: (g: THREE.Object3D, n: AvatarAnimation, t: number, rm: boolean) => boolean): boolean {
  const r = g.userData.rig as HeroRig | undefined;
  const busy = base(g, name, t, rm);
  if (!r) return busy;
  resetHeroJoints(r);
  const happy = name === 'juichen' || name === 'zwaaien' || name === 'dansen';
  if (happy) for (const b of r.brows) b.position.y = (b.userData.y0 ?? b.position.y) + 0.02;
  if (name === 'zwaaien') {
    r.foreR.rotation.z = rm ? -0.6 : -0.5 - Math.sin(t * 11) * 0.45;
    r.foreR.rotation.x = 0;
  }
  if (name === 'juichen') { r.foreL.rotation.z = 0.3; r.foreR.rotation.z = -0.3; }
  if (name === 'wandelen') { r.foreL.rotation.x = -0.35; r.foreR.rotation.x = -0.35; }
  if (!busy && !rm) resetHero(g);
  return busy;
}

function resetHeroJoints(r: HeroRig) {
  r.foreL.rotation.set(-0.18, 0, 0.05);
  r.foreR.rotation.set(-0.18, 0, -0.05);
}
