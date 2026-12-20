/**
 * Avatar 9.0 – drie stijlconcepten (herontwerp 13 dec): procedureel 3D-personage
 * met natuurlijkere verhoudingen, matte materialen en een geschilderd gezicht.
 *
 *   'verhaal'  – avonturier uit een geïllustreerd verhaal: ±4,4 hoofden hoog,
 *                zachte stoffen (fijne weeftextuur), rustige gelaatstrekken.
 *   'cartoon'  – expressief cartoonpersonage: ±3,4 hoofden, cel-shading met
 *                omlijning, grote ogen en duidelijke wenkbrauwen.
 *   'fantasie' – fantasie-avonturier: ±3,9 hoofden, gestileerde amandelogen,
 *                dezelfde kleren met een rand en cape van de maandwereld.
 *
 * Zelfde publieke vorm als buildAvatar.ts: een THREE.Group met userData.rig
 * (zodat animateAvatar/resetPose werken), userData.disposables en userData.frame
 * (voor de camera). Geen externe modellen of afbeeldingen: alles wordt hier
 * getekend (eigen werk, geen licentie nodig).
 *
 * Techniek: het gezicht is een CanvasTexture op de hoofdbol (UV-midden voor =
 * u 0,25 / v 0,5). Haar en hoofddoek zijn iets grotere bollen met een
 * alpha-masker op dezelfde UV-indeling (haarlijn, gezichtsopening), aangevuld
 * met krullen, vlechten, staarten of een knot als losse vormen.
 */
import * as THREE from 'three';
import {
  CLOTH_COLORS, EYE_COLORS, HAIR_COLORS, OUTFIT_BY_ID, SKIN_TONES, isScarf,
  type AvatarLook, type HairStyle
} from '../../domain/avatar';
import { MONTH_WORLDS } from '../../domain/worlds';

import { buildHeroAvatar } from './hero';
export type { AvatarStyle } from './styleList';
export { AVATAR_STYLES } from './styleList';
import type { AvatarStyle } from './styleList';
type OldStyle = Exclude<AvatarStyle, 'held'>;

export interface StyledOptions {
  /** Kies de maandwereld voor de fantasierand (JS-maand 0..11). Standaard: december (Sneeuwkoninkrijk). */
  month?: number;
  shadow?: boolean;
  detail?: 'laag' | 'normaal';
  /** Enkel 'held': huisdier naast het figuur. */
  pet?: boolean;
}

interface StyleSpec {
  headR: number;
  headSY: number;
  hipY: number;
  shoulderHalf: number;
  waistHalf: number;
  limb: number;
  legR: number;
  neck: number;
  outline: number; // 0 = geen omlijning
}

const SPECS: Record<OldStyle, StyleSpec> = {
  verhaal: { headR: 0.34, headSY: 1.08, hipY: 1.24, shoulderHalf: 0.4, waistHalf: 0.33, limb: 0.095, legR: 0.122, neck: 0.11, outline: 0 },
  cartoon: { headR: 0.45, headSY: 1.02, hipY: 1.0, shoulderHalf: 0.42, waistHalf: 0.37, limb: 0.11, legR: 0.13, neck: 0.06, outline: 0.015 },
  fantasie: { headR: 0.375, headSY: 1.1, hipY: 1.3, shoulderHalf: 0.37, waistHalf: 0.3, limb: 0.088, legR: 0.112, neck: 0.1, outline: 0 }
};

const TOP_Y = 3.1;

// ---------------------------------------------------------------------------
// Kit: materialen per stijl en alles wat opgeruimd moet worden
// ---------------------------------------------------------------------------
class Kit {
  disposables: { dispose(): void }[] = [];
  outlineTargets: THREE.Mesh[] = [];
  private mats = new Map<string, THREE.Material>();
  private gradient: THREE.DataTexture | null = null;
  constructor(public style: AvatarStyle, public seg: number) {}
  own<T extends { dispose(): void }>(x: T): T { this.disposables.push(x); return x; }

  private toonGradient() {
    if (!this.gradient) {
      const data = new Uint8Array([185, 185, 185, 255, 255, 255, 255, 255]);
      this.gradient = this.own(new THREE.DataTexture(data, 2, 1, THREE.RGBAFormat));
      this.gradient.minFilter = THREE.NearestFilter;
      this.gradient.magFilter = THREE.NearestFilter;
      this.gradient.needsUpdate = true;
    }
    return this.gradient;
  }

  /** Mat materiaal in de stijl van dit personage. kind bepaalt de afwerking. */
  mat(color: string, kind: 'skin' | 'cloth' | 'hair' | 'shoe' | 'detail' = 'cloth', map?: THREE.Texture | null, alphaMap?: THREE.Texture | null): THREE.Material {
    const key = `${color}|${kind}|${map?.uuid ?? ''}|${alphaMap?.uuid ?? ''}`;
    let m = this.mats.get(key);
    if (m) return m;
    // Met een textuur (gezicht) draagt de textuur de kleur: anders telt de huidskleur dubbel.
    const tint = map && kind === 'skin' ? '#ffffff' : color;
    const common = { color: tint, map: map ?? null, alphaMap: alphaMap ?? null, alphaTest: alphaMap ? 0.5 : 0, side: alphaMap ? THREE.DoubleSide : THREE.FrontSide };
    if (this.style === 'cartoon') {
      m = new THREE.MeshToonMaterial({ ...common, gradientMap: this.toonGradient() });
    } else {
      const rough = kind === 'skin' ? 0.8 : kind === 'hair' ? 0.88 : kind === 'shoe' ? 0.75 : 0.95;
      m = new THREE.MeshStandardMaterial({
        ...common, roughness: rough, metalness: 0,
        emissive: kind === 'skin' ? color : '#000000', emissiveIntensity: kind === 'skin' ? 0.1 : 0,
        envMapIntensity: 0.12
      });
    }
    this.mats.set(key, m);
    return this.own(m);
  }

  /** Fijne weeftextuur voor stoffen (verhaal en fantasie); cartoon blijft effen. */
  private fabricTex: THREE.Texture | null = null;
  fabric(): THREE.Texture | null {
    if (this.style === 'cartoon') return null;
    if (this.fabricTex) return this.fabricTex;
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 64; y += 2) { g.fillStyle = `rgba(0,0,0,${y % 4 ? 0.035 : 0.06})`; g.fillRect(0, y, 64, 1); }
    for (let x = 0; x < 64; x += 2) { g.fillStyle = `rgba(0,0,0,${x % 4 ? 0.03 : 0.05})`; g.fillRect(x, 0, 1, 64); }
    // zachte vlekjes: geeft de stof leven zonder ruis
    let s = 7;
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${0.05 + rnd() * 0.06})`; g.fillRect(rnd() * 64, rnd() * 64, 2, 2); }
    const t = this.own(new THREE.CanvasTexture(c));
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(5, 5);
    t.colorSpace = THREE.SRGBColorSpace;
    this.fabricTex = t;
    return t;
  }

  sphere(ws = this.seg, hs = Math.round(this.seg * 0.7)) { return this.own(new THREE.SphereGeometry(1, ws, hs)); }
  capsule(r: number, len: number) { return this.own(new THREE.CapsuleGeometry(r, len, 6, Math.max(12, Math.round(this.seg * 0.6)))); }
  lathe(points: [number, number][]) {
    // Profiel altijd van onder naar boven: dan wijzen de normalen naar buiten.
    if (points[0][1] > points[points.length - 1][1]) points = [...points].reverse();
    return this.own(new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), Math.max(16, this.seg)));
  }
}

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, pos?: [number, number, number], scale?: [number, number, number] | number, rot?: [number, number, number]) {
  const m = new THREE.Mesh(geo, mat);
  if (pos) m.position.set(...pos);
  if (scale !== undefined) typeof scale === 'number' ? m.scale.setScalar(scale) : m.scale.set(...scale);
  if (rot) m.rotation.set(...rot);
  return m;
}

function shade(hex: string, dl: number, ds = 0): string {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(hsl.h, Math.max(0, Math.min(1, hsl.s + ds)), Math.max(0, Math.min(1, hsl.l + dl)));
  return `#${c.getHexString()}`;
}

function canvasTex(k: Kit, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, color = true): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = k.own(new THREE.CanvasTexture(c));
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ---------------------------------------------------------------------------
// Gezicht (geschilderd op de UV van de hoofdbol: 1024 × 512, voorkant = (256, 256))
// ---------------------------------------------------------------------------
const FW = 1024;
const FH = 512;
const FX = 256; // midden van het gezicht
const FY = 256;

type Expression = 'smile' | 'open';

function drawFace(g: CanvasRenderingContext2D, style: AvatarStyle, look: AvatarLook, expr: Expression) {
  const skin = SKIN_TONES[look.skin].hex;
  const dark = look.skin >= 8;
  const iris = EYE_COLORS[look.eyeColor].hex;
  const brow = isScarf(look.hair) ? shade(HAIR_COLORS[1].hex, 0) : shade(HAIR_COLORS[look.hairColor].hex, -0.08);
  const line = dark ? '#2a1712' : '#4a2a22';
  g.fillStyle = skin;
  g.fillRect(0, 0, FW, FH);
  // zachte schaduw onder de kin en aan de zijkanten (geeft vorm, ook bij toonshading)
  const grd = g.createRadialGradient(FX, FY + 30, 40, FX, FY + 30, 260);
  grd.addColorStop(0, 'rgba(255,255,255,0.0)');
  grd.addColorStop(1, `rgba(90,40,30,${style === 'cartoon' ? 0 : 0.10})`);
  g.fillStyle = grd;
  g.fillRect(0, 0, FW, FH);

  // wangen
  const blush = (x: number) => {
    const b = g.createRadialGradient(x, FY + 46, 0, x, FY + 46, style === 'cartoon' ? 30 : 34);
    b.addColorStop(0, dark ? 'rgba(190,70,70,0.32)' : 'rgba(255,120,120,0.40)');
    b.addColorStop(1, 'rgba(255,120,120,0)');
    g.fillStyle = b;
    g.beginPath(); g.ellipse(x, FY + 46, 40, 26, 0, 0, Math.PI * 2); g.fill();
  };

  const eyeDX = style === 'cartoon' ? 50 : style === 'fantasie' ? 46 : 44;
  const eyeY = style === 'cartoon' ? FY + 2 : FY;

  const drawEye = (cx: number, side: number) => {
    g.save();
    g.translate(cx, eyeY);
    if (look.eyes === 'lachend' && style !== 'fantasie') {
      g.strokeStyle = line; g.lineWidth = style === 'cartoon' ? 7 : 5; g.lineCap = 'round';
      g.beginPath(); g.arc(0, 8, style === 'cartoon' ? 20 : 15, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
      g.restore();
      return;
    }
    let w: number, h: number;
    if (style === 'cartoon') { w = 24; h = 30; }
    else if (style === 'fantasie') { w = 25; h = 18; }
    else { w = 19; h = 16; }
    // oogwit
    g.fillStyle = '#fffdfb';
    g.beginPath();
    if (style === 'fantasie') {
      // amandelvorm met opgetrokken buitenhoek
      g.moveTo(-w * side, 4);
      g.quadraticCurveTo(-w * 0.1 * side, -h * 1.25, w * 1.05 * side, -h * 0.55);
      g.quadraticCurveTo(w * 0.4 * side, h * 1.05, -w * side, 4);
    } else g.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
    g.fill();
    g.save();
    g.clip();
    // iris + pupil
    const ir = style === 'cartoon' ? 19 : style === 'fantasie' ? 15 : 12;
    const ix = style === 'fantasie' ? 2 * side : 1 * side;
    const grad = g.createRadialGradient(ix, 0, 2, ix, 0, ir);
    grad.addColorStop(0, shade(iris, 0.12));
    grad.addColorStop(0.75, iris);
    grad.addColorStop(1, shade(iris, -0.2));
    g.fillStyle = grad;
    g.beginPath(); g.arc(ix, style === 'cartoon' ? 3 : 1, ir, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1a1014';
    g.beginPath(); g.arc(ix, style === 'cartoon' ? 3 : 1, ir * 0.5, 0, Math.PI * 2); g.fill();
    // bovenste ooglid-schaduw
    g.fillStyle = 'rgba(80,40,30,0.18)';
    g.fillRect(-40, -h - 4, 80, 8);
    g.restore();
    // lichtpuntjes
    g.fillStyle = '#ffffff';
    if (look.eyes === 'sterren') {
      g.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 ? 3 : 7; g.lineTo(ix - 5 + Math.cos(a) * r, -5 + Math.sin(a) * r); }
      g.fill();
    } else {
      g.beginPath(); g.arc(ix - ir * 0.35, -ir * 0.35, style === 'cartoon' ? 6 : 4, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(ix + ir * 0.35, ir * 0.3, style === 'cartoon' ? 3 : 2, 0, Math.PI * 2); g.fill();
    }
    // bovenlijn (ooglid)
    g.strokeStyle = line; g.lineCap = 'round';
    g.lineWidth = style === 'cartoon' ? 6 : style === 'fantasie' ? 5 : 3.5;
    g.beginPath();
    if (style === 'fantasie') {
      g.moveTo(-w * side, 4);
      g.quadraticCurveTo(-w * 0.1 * side, -h * 1.25, w * 1.05 * side, -h * 0.55);
      g.lineTo(w * 1.3 * side, -h * 0.95); // vleugje "eyeliner"
    } else g.ellipse(0, 0, w, h, 0, Math.PI * 1.08, Math.PI * 1.92);
    g.stroke();
    if (look.eyes === 'wimpers') {
      g.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        const a = Math.PI * (1.62 + i * 0.12);
        const x0 = side > 0 ? Math.cos(a) * w : -Math.cos(a) * w;
        const y0 = Math.sin(a) * h;
        g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + 8 * side, y0 - 7); g.stroke();
      }
    }
    g.restore();
  };

  // wenkbrauwen
  const drawBrow = (cx: number, side: number) => {
    g.strokeStyle = brow; g.lineCap = 'round';
    g.lineWidth = style === 'cartoon' ? 10 : style === 'fantasie' ? 6 : 6;
    const by = eyeY - (style === 'cartoon' ? 48 : style === 'fantasie' ? 38 : 32);
    g.beginPath();
    if (style === 'fantasie') { g.moveTo(cx - 20 * side, by + 6); g.quadraticCurveTo(cx + 2 * side, by - 6, cx + 26 * side, by + 2); }
    else if (style === 'cartoon') { g.moveTo(cx - 20 * side, by + 4); g.quadraticCurveTo(cx, by - 8, cx + 22 * side, by + 2); }
    else { g.moveTo(cx - 18 * side, by + 3); g.quadraticCurveTo(cx, by - 5, cx + 20 * side, by + 3); }
    g.stroke();
  };

  blush(FX - (eyeDX + 18));
  blush(FX + (eyeDX + 18));
  drawEye(FX - eyeDX, -1);
  drawEye(FX + eyeDX, 1);
  drawBrow(FX - eyeDX, -1);
  drawBrow(FX + eyeDX, 1);

  // neus: een zachte schaduw (de vorm zelf is 3D)
  g.fillStyle = dark ? 'rgba(40,15,10,0.22)' : 'rgba(150,70,50,0.2)';
  g.beginPath(); g.ellipse(FX, FY + 36, style === 'cartoon' ? 9 : 7, 4, 0, 0, Math.PI * 2); g.fill();

  // sproetjes (enkel bij lichte huid, verhaalstijl)
  if (style === 'verhaal' && look.skin <= 4) {
    g.fillStyle = 'rgba(160,90,60,0.35)';
    for (const [x, y] of [[-62, 34], [-52, 42], [-70, 44], [62, 34], [52, 42], [70, 44]]) { g.beginPath(); g.arc(FX + x, FY + y, 2.2, 0, Math.PI * 2); g.fill(); }
  }

  // mond
  const my = FY + (style === 'cartoon' ? 66 : 62);
  g.lineCap = 'round';
  if (expr === 'open') {
    g.fillStyle = '#7a2b35';
    g.beginPath();
    g.moveTo(FX - 24, my - 4);
    g.quadraticCurveTo(FX, my - 8, FX + 24, my - 4);
    g.quadraticCurveTo(FX, my + 34, FX - 24, my - 4);
    g.fill();
    g.fillStyle = '#ff8a9a';
    g.beginPath(); g.ellipse(FX, my + 12, 11, 6, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff';
    g.fillRect(FX - 14, my - 5, 28, 5);
  } else if (style === 'cartoon') {
    g.fillStyle = '#7a2b35';
    g.beginPath();
    g.moveTo(FX - 26, my - 6);
    g.quadraticCurveTo(FX, my - 2, FX + 26, my - 6);
    g.quadraticCurveTo(FX, my + 26, FX - 26, my - 6);
    g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.moveTo(FX - 20, my - 5); g.quadraticCurveTo(FX, my - 1, FX + 20, my - 5); g.lineTo(FX + 17, my + 1); g.quadraticCurveTo(FX, my + 4, FX - 17, my + 1); g.fill();
  } else {
    g.strokeStyle = dark ? '#3a1a1a' : '#9a4a4a';
    g.lineWidth = style === 'fantasie' ? 4.5 : 4;
    g.beginPath(); g.moveTo(FX - 17, my - 3); g.quadraticCurveTo(FX, my + 11, FX + 17, my - 3); g.stroke();
    g.fillStyle = dark ? 'rgba(120,40,50,0.35)' : 'rgba(230,110,120,0.35)';
    g.beginPath(); g.ellipse(FX, my + 9, 8, 3, 0, 0, Math.PI * 2); g.fill();
  }
}

// ---------------------------------------------------------------------------
// Haar: masker op dezelfde UV-indeling (wit = haar, zwart = huid/gezicht)
// ---------------------------------------------------------------------------
function hairMask(g: CanvasRenderingContext2D, hair: HairStyle, style: AvatarStyle) {
  g.fillStyle = '#000';
  g.fillRect(0, 0, FW, FH);
  g.fillStyle = '#fff';
  if (isScarf(hair)) {
    // hoofddoek: alles bedekt behalve een ovale gezichtsopening
    g.fillRect(0, 0, FW, FH);
    g.fillStyle = '#000';
    const ry = hair === 'hoofddoek-sport' ? 150 : 140;
    const rx = hair === 'hoofddoek-sport' ? 118 : 112;
    g.beginPath(); g.ellipse(FX, FY + 30, rx, ry, 0, 0, Math.PI * 2); g.fill();
    return;
  }
  const short = hair === 'kort' || hair === 'heelkort' || hair === 'stekels';
  const hairline = style === 'cartoon' ? FY - 112 : FY - 100; // haarlijn boven het gezicht
  const tied = hair === 'knot' || hair === 'paardenstaart' || hair === 'staartjes';
  const back = short ? FY + 70 : tied ? FY + 90 : FY + 150; // hoe ver het haar achteraan en opzij zakt
  g.fillRect(0, 0, FW, back);
  // gezicht vrij: van slaap tot slaap, met de vorm van de pony bovenaan
  g.fillStyle = '#000';
  const L = FX - 165;
  const R = FX + 165;
  g.beginPath();
  g.moveTo(L, FH);
  g.lineTo(L, FY - 30);
  if (short) {
    g.quadraticCurveTo(FX - 120, hairline + 8, FX - 60, hairline + 34);
    g.quadraticCurveTo(FX - 10, hairline + 12, FX + 40, hairline + 30);
    g.quadraticCurveTo(FX + 120, hairline - 2, R, FY - 30);
  } else if (hair === 'krullen' || hair === 'afro') {
    g.quadraticCurveTo(FX - 110, hairline - 6, FX, hairline + 2);
    g.quadraticCurveTo(FX + 110, hairline - 6, R, FY - 30);
  } else {
    // middenscheiding, zacht naar opzij
    g.quadraticCurveTo(FX - 130, hairline + 18, FX - 8, hairline - 4);
    g.lineTo(FX + 8, hairline - 4);
    g.quadraticCurveTo(FX + 130, hairline + 18, R, FY - 30);
  }
  g.lineTo(R, FH);
  g.closePath();
  g.fill();
  // bij kort haar blijven de oren vrij (u 0 en 0,5 = zijkanten)
  if (short || tied) for (const x of [0, FW / 2, FW]) { g.beginPath(); g.ellipse(x, FY + 14, 36, 46, 0, 0, Math.PI * 2); g.fill(); }
}

/** Lokken/strepen in de haarkleur (geeft richting, geen glans). */
function hairColorTex(g: CanvasRenderingContext2D, base: string, style: AvatarStyle, curly: boolean) {
  g.fillStyle = base;
  g.fillRect(0, 0, FW, FH);
  if (style === 'cartoon') {
    g.fillStyle = shade(base, 0.08);
    g.beginPath(); g.ellipse(FX - 40, 110, 120, 30, -0.2, 0, Math.PI * 2); g.fill();
    return;
  }
  let s = 11;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 260; i++) {
    const x = rnd() * FW;
    const y = rnd() * FH;
    g.strokeStyle = rnd() > 0.5 ? shade(base, 0.07) : shade(base, -0.06);
    g.lineWidth = curly ? 3 : 2;
    g.beginPath();
    if (curly) g.arc(x, y, 6 + rnd() * 6, 0, Math.PI * 1.4);
    else { g.moveTo(x, y); g.quadraticCurveTo(x + 6, y + 30, x - 2, y + 70); }
    g.stroke();
  }
}

// ---------------------------------------------------------------------------
// Omlijning (cartoon): achterkant iets uitgezet in kijkruimte
// ---------------------------------------------------------------------------
function outlineMaterial(k: Kit, thick: number) {
  return k.own(new THREE.ShaderMaterial({
    uniforms: { thick: { value: thick }, color: { value: new THREE.Color('#2d1f3a') } },
    vertexShader: 'uniform float thick; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vec3 n = normalize(normalMatrix * normal); mv.xyz += n * thick; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 color; void main(){ gl_FragColor = vec4(color,1.0); }',
    side: THREE.BackSide
  }));
}

function addOutlines(k: Kit, thick: number) {
  if (!thick) return;
  const m = outlineMaterial(k, thick);
  for (const target of k.outlineTargets) {
    const o = new THREE.Mesh(target.geometry, m);
    o.name = 'omlijning';
    o.raycast = () => undefined;
    target.add(o);
  }
}

// ---------------------------------------------------------------------------
// Bouwen
// ---------------------------------------------------------------------------
export interface StyledRig {
  root: THREE.Group; body: THREE.Group; head: THREE.Group;
  armL: THREE.Group; armR: THREE.Group; legL: THREE.Group; legR: THREE.Group;
  pet: THREE.Group | null; smile: THREE.Object3D; open: THREE.Object3D;
  hipY: number;
}

function clothesColors(look: AvatarLook, style: AvatarStyle, month: number) {
  // Pyjama, kostuum of seizoenskleding vervangt de gewone kleren (zelfde regel als de klassieke avatar).
  const outfit = look.outfit !== 'geen' ? OUTFIT_BY_ID[look.outfit] : undefined;
  const top = outfit ? outfit.colors[0] : CLOTH_COLORS[look.topColor].hex;
  const bottom = outfit ? outfit.colors[1] : CLOTH_COLORS[look.bottomColor].hex;
  const dress = !outfit && look.dress !== 'geen' ? CLOTH_COLORS[look.dressColor].hex : outfit?.id === 'prinses' ? outfit.colors[0] : null;
  const shoe = CLOTH_COLORS[look.shoeColor].hex;
  const world = MONTH_WORLDS.find((w) => w.month === month) ?? MONTH_WORLDS[0];
  return { top, bottom, dress, shoe, world, fantasy: style === 'fantasie', outfit };
}

/** Trim-textuur in het motief van de maandwereld (sneeuwvlokjes in december, sterren, golfjes …). */
function worldTrim(k: Kit, month: number, base: string, accent: string) {
  return canvasTex(k, 256, 64, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, 256, 64);
    g.strokeStyle = accent; g.fillStyle = accent; g.lineWidth = 3; g.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const cx = 16 + i * 32;
      const cy = 32;
      if (month === 11 || month === 0 || month === 1) {
        // sneeuwvlok
        for (let a = 0; a < 6; a++) {
          const ang = (a * Math.PI) / 3;
          g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(ang) * 11, cy + Math.sin(ang) * 11); g.stroke();
        }
      } else if (month >= 3 && month <= 6) {
        g.beginPath(); g.arc(cx, cy + 6, 10, Math.PI, 0); g.stroke(); // golfje
      } else {
        g.beginPath();
        for (let j = 0; j < 10; j++) { const ang = -Math.PI / 2 + (j * Math.PI) / 5; const r = j % 2 ? 4 : 10; g.lineTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r); }
        g.fill();
      }
    }
    g.fillRect(0, 0, 256, 5); g.fillRect(0, 59, 256, 5);
  });
}

export function buildStyledAvatar(look: AvatarLook, style: AvatarStyle, opts: StyledOptions = {}): THREE.Group {
  // Upgrade december 2026: de nieuwe 'Held' (eigen bouwer, zachte toonshading).
  if (style === 'held') return buildHeroAvatar(look, { shadow: opts.shadow, detail: opts.detail, pet: opts.pet });
  const S = SPECS[style];
  const k = new Kit(style, opts.detail === 'laag' ? 18 : 30);
  const month = opts.month ?? 11;
  const col = clothesColors(look, style, month);
  const skinHex = SKIN_TONES[look.skin].hex;
  const skin = k.mat(skinHex, 'skin');
  const fabric = k.fabric();
  const root = new THREE.Group();
  root.name = 'avatar';
  const body = new THREE.Group();
  root.add(body);

  // ---- maten ----
  const headCY = TOP_Y - S.headR * S.headSY - (style === 'cartoon' ? 0.04 : 0.03);
  const chinY = headCY - S.headR * S.headSY * 0.9;
  const shoulderY = chinY - S.neck;
  const hipY = S.hipY;
  const torsoH = shoulderY - hipY;

  // ---- romp (draaivorm, iets plat) ----
  const shirtTop = col.dress ?? col.top;
  const shirtMat = k.mat(shirtTop, 'cloth', fabric);
  const torsoProfile: [number, number][] = [
    [0.001, -0.04], [S.waistHalf * 1.03, -0.035], [S.waistHalf * 1.04, 0.04], [S.waistHalf * 0.97, torsoH * 0.4], [S.shoulderHalf * 0.88, torsoH * 0.68],
    [S.shoulderHalf * 0.92, torsoH * 0.82], [S.shoulderHalf * 0.86, torsoH * 0.96], [S.shoulderHalf * 0.55, torsoH * 1.05], [0.06, torsoH * 1.08], [0.001, torsoH * 1.08]
  ];
  const torso = mesh(k.lathe(torsoProfile), shirtMat, [0, hipY, 0], [1, 1, 0.68]);
  body.add(torso);
  k.outlineTargets.push(torso);
  // nek
  const neck = mesh(k.capsule(S.headR * 0.28, S.neck + 0.05), skin, [0, shoulderY + S.neck / 2 + 0.02, -0.01]);
  body.add(neck);
  // kraag / hals van de trui
  if (look.top === 'trui' || look.top === 'hoodie' || look.top === 'langemouw') {
    const tor = k.own(new THREE.TorusGeometry(S.headR * 0.3, 0.035, 8, 20));
    body.add(mesh(tor, k.mat(shade(shirtTop, -0.05), 'cloth', fabric), [0, shoulderY + 0.03, -0.01], [1, 1, 0.8], [Math.PI / 2, 0, 0]));
  }
  if (look.top === 'hoodie' && !isScarf(look.hair)) {
    // kap van de hoodie in de nek
    const hood = mesh(k.sphere(), k.mat(shade(shirtTop, -0.04), 'cloth', fabric), [0, shoulderY + 0.06, -0.17], [S.shoulderHalf * 0.75, 0.15, 0.12]);
    body.add(hood);
  }

  // ---- onderkant: broek, rok of jurk ----
  const bottomMat = k.mat(col.bottom, 'cloth', fabric);
  const legsCovered = !col.dress && look.bottom !== 'kortebroek' && look.bottom !== 'rokje';
  const pelvisProfile: [number, number][] = [
    [0.001, -0.17], [S.waistHalf * 0.86, -0.17], [S.waistHalf * 1.0, -0.08], [S.waistHalf * 1.0, 0.06], [S.waistHalf * 0.98, 0.1], [0.001, 0.1]
  ];
  if (col.dress || look.bottom === 'rokje') {
    const skirtCol = col.dress ?? col.bottom;
    const flare = style === 'cartoon' ? 1.6 : 1.45;
    const len = col.dress ? 0.5 : 0.36;
    const skirt = mesh(k.lathe([[S.waistHalf * 1.02, 0.12], [S.waistHalf * 1.15, 0.02], [S.waistHalf * flare, -len + 0.04], [S.waistHalf * flare * 1.02, -len], [0.001, -len]]), k.mat(skirtCol, 'cloth', fabric), [0, hipY, 0], [1, 1, 0.78]);
    body.add(skirt);
    k.outlineTargets.push(skirt);
  } else {
    const pelvis = mesh(k.lathe(pelvisProfile), bottomMat, [0, hipY, 0], [1, 1, 0.7]);
    body.add(pelvis);
    k.outlineTargets.push(pelvis);
  }
  if (look.bottom === 'tuinbroek' && !col.dress) {
    // slabbetje + bandjes
    body.add(mesh(k.own(new THREE.BoxGeometry(S.waistHalf * 1.1, torsoH * 0.4, 0.04)), bottomMat, [0, hipY + torsoH * 0.32, S.waistHalf * 0.68]));
  }

  // ---- armen ----
  const armLen = torsoH * 0.95 + 0.12;
  const upper = armLen * 0.48;
  const lower = armLen * 0.44;
  const longSleeve = look.top !== 'tshirt' && look.top !== 'blouse' || look.jacket !== 'geen' || look.outfit !== 'geen';
  const makeArm = (side: number) => {
    const g = new THREE.Group();
    g.position.set(side * (S.shoulderHalf * 0.86 + S.limb * 0.45), shoulderY - S.limb * 1.3, 0);
    const up = mesh(k.capsule(S.limb * 1.08, upper - S.limb), longSleeve ? shirtMat : skin, [0, -upper / 2, 0]);
    g.add(up);
    k.outlineTargets.push(up);
    // onderarm hangt aan de elleboog, licht gebogen naar voren (minder stijf)
    const elbow = new THREE.Group();
    elbow.position.y = -upper + 0.02;
    elbow.rotation.x = -0.18;
    g.add(elbow);
    const low = mesh(k.capsule(S.limb * 0.92, lower - S.limb), longSleeve ? shirtMat : skin, [0, -lower / 2, 0]);
    elbow.add(low);
    k.outlineTargets.push(low);
    if (!longSleeve) {
      // korte mouw
      const sl = mesh(k.capsule(S.limb * 1.35, upper * 0.35), shirtMat, [0, -upper * 0.22, 0]);
      g.add(sl);
      k.outlineTargets.push(sl);
    } else {
      // manchet
      elbow.add(mesh(k.own(new THREE.TorusGeometry(S.limb * 0.92, S.limb * 0.26, 8, 16)), k.mat(shade(shirtTop, -0.06), 'cloth', fabric), [0, -lower + 0.06, 0], 1, [Math.PI / 2, 0, 0]));
    }
    // hand: wantvorm + duim
    const hand = mesh(k.sphere(16, 12), skin, [0, -lower - S.limb * 0.5, 0.01], [S.limb * 1.15, S.limb * 1.4, S.limb * 0.85]);
    const thumb = mesh(k.sphere(10, 8), skin, [-side * S.limb * 0.85, -lower - S.limb * 0.3, S.limb * 0.4], [S.limb * 0.42, S.limb * 0.66, S.limb * 0.42], [0, 0, side * 0.5]);
    elbow.add(hand, thumb);
    k.outlineTargets.push(hand);
    g.rotation.z = side > 0 ? 0.16 : -0.16;
    return g;
  };
  const armL = makeArm(1);
  const armR = makeArm(-1);
  body.add(armL, armR);

  // ---- benen en schoenen ----
  const legLen = hipY - 0.1;
  const makeLeg = (side: number) => {
    const g = new THREE.Group();
    g.position.set(side * S.waistHalf * 0.48, hipY, 0);
    const legMat = legsCovered ? bottomMat : look.bottom === 'legging' ? bottomMat : skin;
    const L = legLen;
    const leg = mesh(k.lathe([[0.001, 0.06], [S.legR * 0.9, 0.04], [S.legR * 1.08, -0.04], [S.legR * 1.0, -L * 0.45], [S.legR * 0.86, -L * 0.55], [S.legR * 0.88, -L * 0.75], [S.legR * 0.72, -L * 0.98], [0.001, -L * 1.0]]), legMat, [0, 0, 0]);
    g.add(leg);
    k.outlineTargets.push(leg);
    if (look.bottom === 'kortebroek' && !col.dress) {
      const sh = mesh(k.capsule(S.legR * 1.3, legLen * 0.2), bottomMat, [0, -legLen * 0.14, 0]);
      g.add(sh);
      k.outlineTargets.push(sh);
    }
    // schoen
    const shoeCol = look.shoes === 'laarzen' ? shade(col.shoe, -0.1) : col.shoe;
    const shoe = new THREE.Group();
    shoe.position.set(0, -hipY + 0.07, 0.04);
    const upperShoe = mesh(k.sphere(18, 12), k.mat(shoeCol, 'shoe', fabric), [0, 0.04, 0.03], [S.legR * 1.25, 0.09, S.legR * 2.1]);
    const sole = mesh(k.sphere(18, 8), k.mat(style === 'cartoon' ? '#ffffff' : '#f4efe8', 'shoe'), [0, -0.01, 0.03], [S.legR * 1.32, 0.04, S.legR * 2.2]);
    shoe.add(upperShoe, sole);
    k.outlineTargets.push(upperShoe);
    if (look.shoes === 'laarzen' || col.fantasy) {
      const bootTop = mesh(k.capsule(S.legR * 1.18, 0.16), k.mat(shoeCol, 'shoe', fabric), [0, 0.15, 0]);
      shoe.add(bootTop);
      if (col.fantasy) shoe.add(mesh(k.own(new THREE.TorusGeometry(S.legR * 1.18, 0.035, 8, 18)), k.mat('#fbf7f2', 'cloth', fabric), [0, 0.26, 0], 1, [Math.PI / 2, 0, 0]));
    }
    g.add(shoe);
    return g;
  };
  const legL = makeLeg(1);
  const legR = makeLeg(-1);
  root.add(legL, legR);

  // ---- hoofd ----
  const head = new THREE.Group();
  head.position.y = headCY;
  body.add(head);
  const headGeo = k.sphere(k.seg + 16, k.seg + 6);
  const faceSmile = canvasTex(k, FW, FH, (g) => drawFace(g, style, look, 'smile'));
  const faceOpen = canvasTex(k, FW, FH, (g) => drawFace(g, style, look, 'open'));
  const faceShape = look.face === 'ovaal' ? [0.94, 1.04, 0.96] : look.face === 'breed' ? [1.06, 0.96, 0.97] : look.face === 'hart' ? [1.0, 1.0, 0.95] : [1, 1, 0.97];
  const hs: [number, number, number] = [S.headR * faceShape[0], S.headR * S.headSY * faceShape[1], S.headR * faceShape[2]];
  const smile = mesh(headGeo, k.mat(skinHex, 'skin', faceSmile), [0, 0, 0], hs);
  const open = mesh(headGeo, k.mat(skinHex, 'skin', faceOpen), [0, 0, 0], hs);
  open.visible = false;
  head.add(smile, open);
  // kin/kaak iets naar beneden (natuurlijker dan een bol), de neus en de oren als vorm
    const nose = mesh(k.sphere(12, 8), skin, [0, -S.headR * S.headSY * 0.17, S.headR * 0.96], style === 'cartoon' ? [0.045, 0.036, 0.03] : style === 'fantasie' ? [0.026, 0.034, 0.03] : [0.03, 0.036, 0.03]);
  head.add(nose);
  for (const side of [1, -1]) {
    const ear = mesh(k.sphere(12, 10), skin, [side * S.headR * 0.98 * faceShape[0], -S.headR * 0.08, -0.02], style === 'fantasie' ? [0.05, 0.1, 0.06] : [0.055, 0.085, 0.05], style === 'fantasie' ? [0, 0, -side * 0.35] : undefined);
    const earsVisible = ['kort', 'heelkort', 'stekels', 'knot', 'paardenstaart', 'staartjes'].includes(look.hair);
    if (earsVisible) head.add(ear);
  }
  k.outlineTargets.push(smile);

  // ---- haar of hoofddoek ----
  const hairHex = HAIR_COLORS[look.hairColor].hex;
  if (isScarf(look.hair)) {
    const scarfHex = CLOTH_COLORS[look.scarfColor].hex;
    const mask = canvasTex(k, FW, FH, (g) => hairMask(g, look.hair, style), false);
    const scarfMat = k.mat(scarfHex, 'cloth', fabric, mask);
    const shell = mesh(k.sphere(k.seg + 16, k.seg + 6), scarfMat, [0, 0.01, -0.005], [hs[0] * 1.09, hs[1] * 1.07, hs[2] * 1.1]);
    head.add(shell);
    k.outlineTargets.push(shell);
    // stof die over de schouders valt
    const drape = mesh(k.lathe([[S.headR * 0.62, 0.02], [S.headR * 0.78, -0.12], [S.shoulderHalf * 1.05, -0.3], [S.shoulderHalf * 1.12, -0.36], [S.headR * 0.3, -0.34]]), k.mat(scarfHex, 'cloth', fabric), [0, -S.headR * S.headSY * 0.72, -0.01], [1, 1, 0.78]);
    head.add(drape);
    k.outlineTargets.push(drape);
    if (look.hair === 'hoofddoek-wikkel') head.add(mesh(k.own(new THREE.TorusGeometry(S.headR * 0.95, 0.06, 10, 28)), k.mat(shade(scarfHex, -0.06), 'cloth', fabric), [0, S.headR * 0.35, -0.02], [1, 1, 1], [Math.PI / 2 - 0.35, 0, 0]));
  } else {
    const curly = look.hair === 'krullen' || look.hair === 'afro';
    const mask = canvasTex(k, FW, FH, (g) => hairMask(g, look.hair, style), false);
    const colorTex = canvasTex(k, FW, FH, (g) => hairColorTex(g, hairHex, style, curly));
    const hairMat = k.mat(hairHex, 'hair', colorTex, mask);
    const lift = look.hair === 'heelkort' ? 1.025 : 1.06;
    const cap = mesh(k.sphere(k.seg + 16, k.seg + 6), hairMat, [0, 0.015, -0.005], [hs[0] * lift, hs[1] * lift, hs[2] * lift]);
    head.add(cap);
    k.outlineTargets.push(cap);
    const solid = k.mat(hairHex, 'hair', colorTex);
    const lumpy = k.mat(shade(hairHex, 0.03), 'hair', colorTex);
    // volume: bovenop en achteraan
    if (look.hair !== 'heelkort') {
      const vol = mesh(k.sphere(), solid, [0, S.headR * 0.32, -S.headR * 0.12], [hs[0] * 1.02, hs[1] * 0.78, hs[2] * 0.98]);
      head.add(vol);
      k.outlineTargets.push(vol);
    }
    const len = look.hairLength === 'kort' ? 0.75 : look.hairLength === 'lang' ? 1.3 : 1;
    switch (look.hair) {
      case 'krullen': {
        // krullen rondom (gulden-hoekverdeling), kleiner in de verhaalstijl
        const n = style === 'cartoon' ? 34 : 130;
        const r = style === 'cartoon' ? 0.1 : 0.05;
        const geo = k.sphere(12, 10);
        for (let i = 0; i < n; i++) {
          const y = 1 - (i / (n - 1)) * 1.45;
          const rad = Math.sqrt(Math.max(0, 1 - y * y));
          const a = i * 2.39996;
          const x = Math.cos(a) * rad;
          const z = Math.sin(a) * rad;
          if (z > 0.55 && y < 0.55) continue; // gezicht vrij
          const c = mesh(geo, i % 3 ? solid : lumpy, [x * hs[0] * 1.08, y * hs[1] * 1.05 + 0.04, z * hs[2] * 1.08 - 0.02], r * (0.85 + ((i * 7) % 5) * 0.08));
          head.add(c);
          if (style === 'cartoon') k.outlineTargets.push(c);
        }
        if (len > 1) for (const side of [1, -1]) for (let j = 0; j < 4; j++) head.add(mesh(geo, solid, [side * hs[0] * 0.95, -0.1 - j * 0.09, -0.12], r));
        break;
      }
      case 'afro': {
        const a = mesh(k.sphere(), solid, [0, S.headR * 0.32, -S.headR * 0.42], [hs[0] * 1.42 * (0.85 + len * 0.15), hs[1] * 1.22, hs[2] * 1.12]);
        head.add(a);
        k.outlineTargets.push(a);
        break;
      }
      case 'vlechten': {
        // twee vlechten van achter het oor tot over de schouders: kralen-ketting met een elastiekje
        const geo = k.sphere(12, 10);
        for (const side of [1, -1]) {
          const n = Math.round(6 * len);
          for (let j = 0; j < n; j++) {
            const t = j / n;
            const p: [number, number, number] = [side * (hs[0] * 0.92 - t * 0.04), -S.headR * 0.2 - j * 0.075, -S.headR * 0.1 + t * 0.18];
            const b = mesh(geo, j % 2 ? solid : lumpy, p, [0.06, 0.055, 0.055], [0, 0, side * (j % 2 ? 0.4 : -0.4)]);
            head.add(b);
            if (style === 'cartoon') k.outlineTargets.push(b);
          }
          head.add(mesh(geo, k.mat(CLOTH_COLORS[look.topColor].hex, 'detail'), [side * (hs[0] * 0.92 - 0.04), -S.headR * 0.2 - n * 0.075, -S.headR * 0.1 + 0.18], 0.035));
          const tip = mesh(k.sphere(10, 8), solid, [side * (hs[0] * 0.92 - 0.04), -S.headR * 0.2 - n * 0.075 - 0.05, -S.headR * 0.1 + 0.18], [0.045, 0.06, 0.045]);
          head.add(tip);
        }
        break;
      }
      case 'paardenstaart': {
        const tail = mesh(k.capsule(0.08, 0.32 * len), solid, [0, -0.05, -hs[2] * 1.1], 1, [0.35, 0, 0]);
        head.add(tail);
        k.outlineTargets.push(tail);
        head.add(mesh(k.sphere(12, 8), k.mat(CLOTH_COLORS[look.topColor].hex, 'detail'), [0, 0.12, -hs[2] * 1.02], 0.045));
        break;
      }
      case 'staartjes': {
        for (const side of [1, -1]) {
          const t = mesh(k.capsule(0.07, 0.18 * len), solid, [side * hs[0] * 1.05, 0.02, -0.08], 1, [0, 0, side * 0.7]);
          head.add(t);
          k.outlineTargets.push(t);
        }
        break;
      }
      case 'knot': {
        const bun = mesh(k.sphere(), solid, [0, hs[1] * 1.02, -hs[2] * 0.2], 0.15);
        head.add(bun);
        k.outlineTargets.push(bun);
        break;
      }
      case 'lang': {
        const back = mesh(k.capsule(hs[0] * 0.9, 0.35 * len), solid, [0, -0.18 * len, -hs[2] * 0.38], [1, 1, 0.55]);
        head.add(back);
        k.outlineTargets.push(back);
        for (const side of [1, -1]) {
          const lock = mesh(k.capsule(0.07, 0.3 * len), solid, [side * hs[0] * 0.9, -0.15 * len, 0.02], 1, [0, 0, side * 0.08]);
          head.add(lock);
          k.outlineTargets.push(lock);
        }
        break;
      }
      case 'stekels': {
        const cone = k.own(new THREE.ConeGeometry(0.07, 0.16, 8));
        for (let i = 0; i < 9; i++) {
          const a = -0.9 + (i / 8) * 1.8;
          head.add(mesh(cone, solid, [Math.sin(a) * hs[0] * 0.7, hs[1] * 0.92, Math.cos(a) * hs[2] * 0.2 - 0.05], 1, [-0.3, 0, -a * 0.6]));
        }
        break;
      }
      default:
        break;
    }
  }

  // ---- fantasie: cape en rand in het motief van de maandwereld ----
  if (col.fantasy) {
    const w = col.world;
    const capeCol = w.month === 11 ? '#3d5a9e' : shade(col.top, -0.18);
    const accent = w.month === 11 ? '#e8f4ff' : '#ffe9a8';
    const trim = worldTrim(k, w.month, capeCol, accent);
    trim.wrapS = THREE.RepeatWrapping;
    trim.repeat.set(3, 1);
    const capeGeo = k.own(new THREE.CylinderGeometry(S.shoulderHalf * 0.95, S.shoulderHalf * 1.45, torsoH + 0.3, 24, 1, true, Math.PI * 0.62, Math.PI * 0.76));
    const cape = mesh(capeGeo, k.mat('#ffffff', 'cloth', trim), [0, hipY + torsoH / 2 - 0.12, -0.03], [1, 1, 0.78]);
    (cape.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    body.add(cape);
    // mantelkraag met speldje
    body.add(mesh(k.own(new THREE.TorusGeometry(S.headR * 0.42, 0.05, 10, 24)), k.mat(capeCol, 'cloth', fabric), [0, shoulderY + 0.02, -0.01], [1, 1, 0.8], [Math.PI / 2, 0, 0]));
    body.add(mesh(k.sphere(12, 10), k.mat(w.month === 11 ? '#bfe3ff' : '#ffd166', 'detail'), [0, shoulderY - 0.02, S.waistHalf * 0.8], 0.045));
    // riem met de wereldrand
    body.add(mesh(k.own(new THREE.CylinderGeometry(S.waistHalf * 1.1, S.waistHalf * 1.1, 0.07, 24, 1, true)), k.mat('#ffffff', 'cloth', trim), [0, hipY + 0.12, 0], [1, 1, 0.72]));
  }

  // ---- jas of vestje: open jas over de romp ----
  if (look.jacket !== 'geen' && !col.outfit) {
    const jc = CLOTH_COLORS[look.jacketColor].hex;
    const jm = k.mat(jc, 'cloth', fabric);
    const gap = look.jacket === 'vest' ? 0.75 : 0.42; // open voorkant (radialen naar elke kant)
    const coat = mesh(k.own(new THREE.CylinderGeometry(S.shoulderHalf * 0.94, S.waistHalf * 1.12, torsoH + (look.jacket === 'winterjas' ? 0.22 : 0.12), 28, 1, true, gap, Math.PI * 2 - gap * 2)), jm, [0, hipY + torsoH / 2 - 0.04, 0], [1.04, 1, 0.74]);
    (coat.material as THREE.Material).side = THREE.DoubleSide;
    body.add(coat);
    k.outlineTargets.push(coat);
    if (look.jacket === 'winterjas') body.add(mesh(k.own(new THREE.TorusGeometry(S.headR * 0.34, 0.06, 10, 24)), k.mat('#fbf7f2', 'cloth', fabric), [0, shoulderY + 0.03, -0.01], [1, 1, 0.8], [Math.PI / 2, 0, 0]));
  }

  // ---- kostuumdetails (cape, hoed) ----
  const o = col.outfit;
  if (o && ['superheld', 'tovenaar', 'prins', 'seizoen-kasteel'].includes(o.id) && !col.fantasy) {
    const cape = mesh(k.own(new THREE.CylinderGeometry(S.shoulderHalf * 0.95, S.shoulderHalf * 1.5, torsoH + 0.35, 24, 1, true, Math.PI * 0.62, Math.PI * 0.76)), k.mat(o.colors[o.id === 'superheld' ? 1 : 2], 'cloth', fabric), [0, hipY + torsoH / 2 - 0.15, -0.03], [1, 1, 0.78]);
    (cape.material as THREE.Material).side = THREE.DoubleSide;
    body.add(cape);
  }
  if (o?.id === 'tovenaar') head.add(mesh(k.own(new THREE.ConeGeometry(S.headR * 0.95, S.headR * 1.7, 24)), k.mat(o.colors[0], 'cloth', fabric), [0, S.headR * 1.55, -0.02], 1, [-0.12, 0, 0]));
  if (o && (o.id === 'prinses' || o.id === 'prins')) head.add(mesh(k.own(new THREE.TorusGeometry(S.headR * 0.55, 0.035, 8, 20)), k.mat('#ffd166', 'detail'), [0, S.headR * 0.98, -0.02], [1, 1, 1], [Math.PI / 2 + 0.15, 0, 0]));
  if (o?.id === 'astronaut') head.add(mesh(k.sphere(), k.own(new THREE.MeshStandardMaterial({ color: '#cfe9ff', transparent: true, opacity: 0.28, roughness: 0.1, depthWrite: false })), [0, 0, 0.02], [hs[0] * 1.35, hs[1] * 1.3, hs[2] * 1.35]));

  // ---- accessoires op het hoofd en gezicht (de meest gekozen) ----
  const acc = new Set(look.accessories);
  const capY = hs[1] * 0.96;
  if (acc.has('muts')) {
    const mc = CLOTH_COLORS[(look.topColor + 6) % CLOTH_COLORS.length].hex;
    head.add(mesh(k.sphere(), k.mat(mc, 'cloth', fabric), [0, S.headR * 0.42, -0.02], [hs[0] * 1.12, hs[1] * 0.82, hs[2] * 1.12]));
    head.add(mesh(k.sphere(12, 10), k.mat('#ffffff', 'cloth', fabric), [0, capY + 0.1, -0.03], 0.075));
  }
  if (acc.has('pet')) {
    const pc = CLOTH_COLORS[(look.topColor + 4) % CLOTH_COLORS.length].hex;
    head.add(mesh(k.sphere(), k.mat(pc, 'cloth', fabric), [0, S.headR * 0.42, -0.02], [hs[0] * 1.08, hs[1] * 0.62, hs[2] * 1.08]));
    head.add(mesh(k.own(new THREE.CylinderGeometry(S.headR * 0.62, S.headR * 0.62, 0.025, 20, 1, false, 0, Math.PI)), k.mat(pc, 'cloth'), [0, S.headR * 0.5, S.headR * 0.62], [1, 1, 1], [0, Math.PI / 2, 0.12]));
  }
  if (acc.has('kroon') || acc.has('tiara')) head.add(mesh(k.own(new THREE.CylinderGeometry(S.headR * 0.5, S.headR * 0.55, 0.16, 10, 1, true)), k.mat('#ffd166', 'detail'), [0, capY + 0.05, -0.02], 1));
  if (acc.has('leesbril') || acc.has('bril') || acc.has('sterren')) {
    const fc = acc.has('bril') ? '#2b2d42' : '#7a4a2a';
    for (const side of [1, -1]) head.add(mesh(k.own(new THREE.TorusGeometry(S.headR * 0.17, 0.012, 8, 20)), k.mat(fc, 'detail'), [side * S.headR * 0.32, -0.005, S.headR * 0.95], 1, [0, side * 0.3, 0]));
    head.add(mesh(k.own(new THREE.BoxGeometry(S.headR * 0.18, 0.015, 0.015)), k.mat(fc, 'detail'), [0, 0.02, S.headR * 1.0]));
  }
  if (acc.has('sjaal')) body.add(mesh(k.own(new THREE.TorusGeometry(S.headR * 0.36, 0.07, 10, 24)), k.mat(CLOTH_COLORS[(look.topColor + 7) % CLOTH_COLORS.length].hex, 'cloth', fabric), [0, shoulderY + 0.04, 0], [1, 1, 0.8], [Math.PI / 2, 0, 0]));

  // ---- rugzak (accessoire dat in elke stijl zit) ----
  if (look.accessories.includes('rugzak')) {
    const bagCol = CLOTH_COLORS[(look.topColor + 3) % CLOTH_COLORS.length].hex;
    const bag = mesh(k.capsule(0.15, 0.12), k.mat(bagCol, 'cloth', fabric), [0, hipY + torsoH * 0.55, -S.waistHalf * 0.9], [S.shoulderHalf * 2.4, 1, 0.7]);
    body.add(bag);
    k.outlineTargets.push(bag);
    for (const side of [1, -1]) body.add(mesh(k.own(new THREE.TorusGeometry(0.12, 0.02, 6, 14, Math.PI)), k.mat(shade(bagCol, -0.15), 'cloth'), [side * S.shoulderHalf * 0.55, shoulderY - 0.12, 0], [1, 1.4, 1.6], [0, Math.PI / 2, 0]));
  }

  addOutlines(k, S.outline);

  if (opts.shadow !== false) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(60,40,80,0.38)'); grd.addColorStop(1, 'rgba(60,40,80,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
    const tex = k.own(new THREE.CanvasTexture(c));
    const sh = mesh(k.own(new THREE.CircleGeometry(1, 24)), k.own(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })), [0, 0.005, 0.05], [0.75, 1, 0.75], [-Math.PI / 2, 0, 0]);
    root.add(sh);
  }

  const rig: StyledRig = { root, body, head, armL, armR, legL, legR, pet: null, smile, open, hipY };
  root.userData.rig = rig;
  root.userData.disposables = k.disposables;
  root.userData.frame = { headY: headCY, headR: S.headR * S.headSY, top: TOP_Y + 0.05 };
  root.userData.armRest = 0.12;
  return root;
}

/** Camera voor een gestileerde avatar: heel figuur, of hoofd en schouders (dashboard). */
export function frameStyled(camera: THREE.PerspectiveCamera, g: THREE.Object3D, framing: 'volledig' | 'portret', zoom = 1): THREE.Vector3 {
  const f = g.userData.frame as { headY: number; headR: number; top: number; w?: number; cx?: number; pad?: number };
  const aspect = camera.aspect || 1;
  const target = framing === 'portret' ? new THREE.Vector3(0, f.headY - f.headR * 0.35, 0) : new THREE.Vector3(f.cx ?? 0, f.top / 2 - (f.pad ? f.top * (f.pad - 1) * 0.2 : 0), 0);
  const h = framing === 'portret' ? f.headR * 3.3 : f.top * (f.pad ?? 1.02);
  const w = framing === 'portret' ? f.headR * 3.3 : f.w ?? 1.6;
  const fov = THREE.MathUtils.degToRad(camera.fov);
  const d = Math.max(h / 2 / Math.tan(fov / 2), w / 2 / (Math.tan(fov / 2) * aspect)) / zoom;
  camera.position.set(target.x, target.y + d * 0.06, target.z + d);
  camera.lookAt(target);
  return target;
}
