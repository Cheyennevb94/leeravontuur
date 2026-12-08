// Gebouwen en dingen: huisjes, torens, kastelen, bruggen, schatkisten ...
import * as THREE from 'three';
import { Kit, shade } from './kit';

type K = Kit;
const C = THREE;

export function house(k: K, x: number, z: number, rot: number, s: number, wall: string, roof: string, opts: { window?: string; snow?: string; chimney?: boolean } = {}) {
  k.at([x, 0, z], rot, s, () => {
    k.add(new C.BoxGeometry(1, 0.8, 0.9), wall, { p: [0, 0.4, 0] });
    const r = new C.ConeGeometry(0.85, 0.65, 4);
    r.rotateY(Math.PI / 4);
    k.add(r, roof, { p: [0, 1.12, 0], s: [1.05, 1, 0.95] });
    if (opts.snow) { const sn = new C.ConeGeometry(0.6, 0.3, 4); sn.rotateY(Math.PI / 4); k.add(sn, opts.snow, { p: [0, 1.32, 0], s: [1.05, 1, 0.95] }); }
    k.add(new C.BoxGeometry(0.26, 0.42, 0.05), '#5a3720', { p: [0, 0.21, 0.46] });
    const win = opts.window ?? '#ffe7a3';
    k.add(new C.BoxGeometry(0.2, 0.2, 0.04), win, { p: [-0.3, 0.5, 0.46], layer: 'glow' });
    k.add(new C.BoxGeometry(0.2, 0.2, 0.04), win, { p: [0.3, 0.5, 0.46], layer: 'glow' });
    if (opts.chimney !== false) k.add(new C.BoxGeometry(0.16, 0.4, 0.16), shade(wall, -0.2), { p: [0.28, 1.25, -0.15] });
  });
}

export function tower(k: K, x: number, z: number, s: number, wall: string, roof: string, h = 2.2, opts: { window?: string; flag?: string } = {}) {
  k.at([x, 0, z], 0, s, () => {
    k.add(new C.CylinderGeometry(0.42, 0.48, h, 10), wall, { p: [0, h / 2, 0] });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; k.add(new C.BoxGeometry(0.14, 0.18, 0.14), wall, { p: [Math.cos(a) * 0.45, h + 0.08, Math.sin(a) * 0.45], r: [0, -a, 0] }); }
    k.add(new C.ConeGeometry(0.56, 1.0, 10), roof, { p: [0, h + 0.62, 0] });
    k.add(new C.BoxGeometry(0.14, 0.24, 0.04), opts.window ?? '#ffe7a3', { p: [0, h * 0.65, 0.46], layer: 'glow' });
    if (opts.flag) {
      k.add(new C.CylinderGeometry(0.02, 0.02, 0.55, 4), '#5b4636', { p: [0, h + 1.35, 0] });
      k.add(new C.BoxGeometry(0.34, 0.2, 0.02), opts.flag, { p: [0.18, h + 1.5, 0] });
    }
  });
}

/** Kasteel met muren, vier torens, toegangspoort en een hoge middentoren. */
export function castle(k: K, x: number, z: number, s: number, wall: string, roof: string, opts: { flag?: string; window?: string; gate?: string; keepH?: number; snow?: string } = {}) {
  k.at([x, 0, z], 0, s, () => {
    const w = 2.4;
    // muren
    k.add(new C.BoxGeometry(w, 0.9, 0.25), wall, { p: [0, 0.45, w / 2] });
    k.add(new C.BoxGeometry(w, 0.9, 0.25), wall, { p: [0, 0.45, -w / 2] });
    k.add(new C.BoxGeometry(0.25, 0.9, w), wall, { p: [w / 2, 0.45, 0] });
    k.add(new C.BoxGeometry(0.25, 0.9, w), wall, { p: [-w / 2, 0.45, 0] });
    for (let i = 0; i < 6; i++) {
      const t = -w / 2 + 0.2 + i * ((w - 0.4) / 5);
      k.add(new C.BoxGeometry(0.16, 0.18, 0.28), wall, { p: [t, 0.98, w / 2] });
      k.add(new C.BoxGeometry(0.28, 0.18, 0.16), wall, { p: [w / 2, 0.98, t] });
      k.add(new C.BoxGeometry(0.28, 0.18, 0.16), wall, { p: [-w / 2, 0.98, t] });
    }
    // poort
    k.add(new C.BoxGeometry(0.6, 0.65, 0.08), opts.gate ?? '#5a3720', { p: [0, 0.33, w / 2 + 0.11] });
    k.add(new C.CylinderGeometry(0.3, 0.3, 0.08, 10, 1, false, 0, Math.PI), opts.gate ?? '#5a3720', { p: [0, 0.65, w / 2 + 0.11], r: [Math.PI / 2, 0, Math.PI / 2] });
    // torens
    for (const [tx, tz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) tower(k, tx * w / 2, tz * w / 2, 0.8, wall, roof, 1.7, { window: opts.window, flag: tz < 0 ? opts.flag : undefined });
    // middentoren
    const kh = opts.keepH ?? 2.6;
    k.add(new C.BoxGeometry(1.1, kh, 1.1), shade(wall, 0.03), { p: [0, kh / 2, -0.2] });
    const r = new C.ConeGeometry(0.95, 1.1, 4);
    r.rotateY(Math.PI / 4);
    k.add(r, roof, { p: [0, kh + 0.55, -0.2] });
    if (opts.snow) { const sr = new C.ConeGeometry(0.5, 0.45, 4); sr.rotateY(Math.PI / 4); k.add(sr, opts.snow, { p: [0, kh + 0.88, -0.2] }); }
    tower(k, 0, -0.2, 0.55, wall, roof, kh + 1.4, { window: opts.window, flag: opts.flag });
    for (const wx of [-0.3, 0.3]) k.add(new C.BoxGeometry(0.18, 0.3, 0.04), opts.window ?? '#ffe7a3', { p: [wx, kh * 0.6, 0.36], layer: 'glow' });
  });
}

/** Houten boogbrug (planken met leuningen). */
export function bridge(k: K, x: number, z: number, rot: number, len: number, wood = '#a26b3c', rail = '#6e4426') {
  k.at([x, 0, z], rot, 1, () => {
    const n = Math.max(5, Math.round(len / 0.22));
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const px = (t - 0.5) * len;
      const y = 0.12 + Math.sin(t * Math.PI) * 0.35;
      k.add(new C.BoxGeometry(0.2, 0.07, 0.9), i % 2 ? wood : shade(wood, -0.05), { p: [px, y, 0], r: [0, 0, Math.cos(t * Math.PI) * -0.5] });
      if (i % 2 === 0) for (const side of [-0.42, 0.42]) k.add(new C.CylinderGeometry(0.03, 0.03, 0.38, 4), rail, { p: [px, y + 0.2, side] });
    }
    for (const side of [-0.42, 0.42]) for (let i = 0; i < n - 1; i++) {
      const t0 = i / (n - 1), t1 = (i + 1) / (n - 1);
      const a = new C.Vector3((t0 - 0.5) * len, 0.5 + Math.sin(t0 * Math.PI) * 0.35, side);
      const b = new C.Vector3((t1 - 0.5) * len, 0.5 + Math.sin(t1 * Math.PI) * 0.35, side);
      const d = b.clone().sub(a);
      k.add(new C.BoxGeometry(d.length(), 0.04, 0.04), rail, { p: [(a.x + b.x) / 2, (a.y + b.y) / 2, side], r: [0, 0, Math.atan2(d.y, d.x)] });
    }
  });
}

export function fence(k: K, x0: number, z0: number, x1: number, z1: number, color = '#c89a62') {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.max(2, Math.round(len / 0.45));
  const rot = -Math.atan2(z1 - z0, x1 - x0);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    k.add(new C.BoxGeometry(0.07, 0.4, 0.07), color, { p: [x0 + (x1 - x0) * t, 0.2, z0 + (z1 - z0) * t] });
  }
  for (const y of [0.15, 0.3]) k.add(new C.BoxGeometry(len, 0.05, 0.04), shade(color, -0.05), { p: [(x0 + x1) / 2, y, (z0 + z1) / 2], r: [0, rot, 0] });
}

export function lantern(k: K, x: number, z: number, s: number, light = '#ffd36b', pole = '#40362e') {
  k.at([x, 0, z], 0, s, () => {
    k.add(new C.CylinderGeometry(0.035, 0.05, 1.0, 5), pole, { p: [0, 0.5, 0] });
    k.add(new C.BoxGeometry(0.2, 0.24, 0.2), light, { p: [0, 1.1, 0], layer: 'glow' });
    k.add(new C.ConeGeometry(0.17, 0.14, 4), pole, { p: [0, 1.29, 0], r: [0, Math.PI / 4, 0] });
  });
}

export function chest(k: K, x: number, z: number, rot: number, s: number, open: boolean, wood = '#9a5a2c', metal = '#f2c14e') {
  k.at([x, 0, z], rot, s, () => {
    k.add(new C.BoxGeometry(0.9, 0.5, 0.6), wood, { p: [0, 0.25, 0] });
    for (const bx of [-0.3, 0.3]) k.add(new C.BoxGeometry(0.08, 0.52, 0.62), metal, { p: [bx, 0.25, 0] });
    if (open) {
      k.add(new C.SphereGeometry(0.28, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), '#ffd34d', { p: [0, 0.48, 0], s: [1.3, 0.6, 0.9], layer: 'glow' });
      k.at([0, 0.5, -0.3], 0, 1, () => {
        const lid = new C.CylinderGeometry(0.3, 0.3, 0.9, 10, 1, false, 0, Math.PI);
        lid.rotateZ(Math.PI / 2);
        lid.translate(0, 0, 0.3);
        lid.rotateX(-1.9);
        k.add(lid, wood);
      });
    } else {
      const lid = new C.CylinderGeometry(0.3, 0.3, 0.9, 10, 1, false, 0, Math.PI);
      lid.rotateZ(Math.PI / 2);
      lid.rotateX(Math.PI / 2);
      k.add(lid, shade(wood, 0.04), { p: [0, 0.5, 0], s: [1, 0.6, 1] });
      k.add(new C.BoxGeometry(0.14, 0.18, 0.05), metal, { p: [0, 0.42, 0.32] });
    }
  });
}

export function flag(k: K, x: number, z: number, h: number, color: string, pole = '#e8e2d4') {
  k.add(new C.CylinderGeometry(0.03, 0.035, h, 5), pole, { p: [x, h / 2, z] });
  k.add(new C.BoxGeometry(0.5, 0.3, 0.02), color, { p: [x + 0.26, h - 0.18, z] });
  k.add(new C.SphereGeometry(0.05, 5, 4), '#f2c14e', { p: [x, h + 0.02, z] });
}

export function tent(k: K, x: number, z: number, rot: number, s: number, color: string, stripe: string) {
  k.at([x, 0, z], rot, s, () => {
    const g = new C.CylinderGeometry(0.02, 0.75, 1.0, 3, 1);
    k.add(g, color, { p: [0, 0.5, 0], s: [1, 1, 1.4] });
    k.add(new C.BoxGeometry(0.06, 0.6, 0.02), stripe, { p: [0, 0.3, 0.52], r: [-0.35, 0, 0] });
    k.add(new C.ConeGeometry(0.22, 0.55, 3), '#3b2a1e', { p: [0, 0.27, 0.36], s: [1, 1, 0.3] });
  });
}

export function campfire(k: K, x: number, z: number, s: number) {
  k.at([x, 0, z], 0, s, () => {
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; k.add(new C.DodecahedronGeometry(0.1, 0), '#8a8a8a', { p: [Math.cos(a) * 0.35, 0.06, Math.sin(a) * 0.35] }); }
    for (let i = 0; i < 3; i++) k.add(new C.CylinderGeometry(0.05, 0.05, 0.6, 5), '#6e4426', { p: [0, 0.1, 0], r: [Math.PI / 2, i * 1.05, 0.3] });
  });
}

/** Vlammetje (apart object zodat het kan flakkeren). */
export function flame(color = '#ffb03a', core = '#fff1a8'): THREE.Group {
  const k = new Kit();
  k.add(new C.ConeGeometry(0.2, 0.55, 6), color, { p: [0, 0.32, 0], layer: 'glow' });
  k.add(new C.ConeGeometry(0.11, 0.33, 6), core, { p: [0, 0.25, 0.02], layer: 'glow' });
  return k.build('vlam');
}

export function signpost(k: K, x: number, z: number, rot: number, color = '#b07a45') {
  k.at([x, 0, z], rot, 1, () => {
    k.add(new C.CylinderGeometry(0.04, 0.05, 1.1, 5), shade(color, -0.15), { p: [0, 0.55, 0] });
    k.add(new C.BoxGeometry(0.7, 0.18, 0.05), color, { p: [0.18, 0.92, 0], r: [0, 0, 0.05] });
    k.add(new C.BoxGeometry(0.6, 0.16, 0.05), shade(color, 0.05), { p: [-0.15, 0.68, 0.02], r: [0, 0.4, -0.04] });
  });
}

/** Podium met drie treden en een grote beker (eindmissie kampioenen). */
export function podium(k: K, x: number, z: number, s: number) {
  k.at([x, 0, z], 0, s, () => {
    k.add(new C.BoxGeometry(0.9, 0.9, 0.9), '#f2c14e', { p: [0, 0.45, 0] });
    k.add(new C.BoxGeometry(0.9, 0.62, 0.9), '#c9d3df', { p: [-0.92, 0.31, 0] });
    k.add(new C.BoxGeometry(0.9, 0.42, 0.9), '#d99a5b', { p: [0.92, 0.21, 0] });
    k.add(new C.BoxGeometry(0.12, 0.3, 0.02), '#7a5d00', { p: [0, 0.55, 0.46] });
    k.add(new C.BoxGeometry(0.2, 0.06, 0.02), '#5b6676', { p: [-0.92, 0.4, 0.46] });
    k.add(new C.BoxGeometry(0.2, 0.06, 0.02), '#7a4a20', { p: [0.92, 0.28, 0.46] });
  });
}

export function trophy(k: K, x: number, y: number, z: number, s: number, gold = '#f5c518') {
  k.at([x, y, z], 0, s, () => {
    k.add(new C.BoxGeometry(0.4, 0.14, 0.4), '#6e4426', { p: [0, 0.07, 0] });
    k.add(new C.CylinderGeometry(0.06, 0.12, 0.3, 8), gold, { p: [0, 0.29, 0] });
    k.add(new C.CylinderGeometry(0.32, 0.12, 0.45, 10), gold, { p: [0, 0.65, 0] });
    for (const sx of [-1, 1]) k.add(new C.TorusGeometry(0.12, 0.035, 5, 10), gold, { p: [sx * 0.34, 0.68, 0], r: [0, 0, 0] });
  });
}

export function goal(k: K, x: number, z: number, rot: number) {
  k.at([x, 0, z], rot, 1, () => {
    for (const sx of [-0.9, 0.9]) k.add(new C.CylinderGeometry(0.04, 0.04, 0.8, 6), '#ffffff', { p: [sx, 0.4, 0] });
    k.add(new C.CylinderGeometry(0.04, 0.04, 1.84, 6), '#ffffff', { p: [0, 0.8, 0], r: [0, 0, Math.PI / 2] });
    k.add(new C.BoxGeometry(1.8, 0.78, 0.02), '#e8eef5', { p: [0, 0.4, -0.35], layer: 'glass' });
  });
}

export function ball(k: K, x: number, z: number, r = 0.16) {
  k.add(new C.IcosahedronGeometry(r, 1), '#ffffff', { p: [x, r, z] });
  k.add(new C.IcosahedronGeometry(r * 0.45, 0), '#222222', { p: [x, r * 1.6, z + r * 0.4] });
}

/** Tribune met gekleurde zitjes. */
export function stands(k: K, x: number, z: number, rot: number, colors: string[]) {
  k.at([x, 0, z], rot, 1, () => {
    for (let r = 0; r < 3; r++) {
      k.add(new C.BoxGeometry(2.4, 0.25, 0.4), '#c9ced6', { p: [0, 0.12 + r * 0.25, -r * 0.4] });
      for (let i = 0; i < 7; i++) k.add(new C.BoxGeometry(0.22, 0.18, 0.18), colors[(i + r) % colors.length], { p: [-1.05 + i * 0.35, 0.33 + r * 0.25, -r * 0.4] });
    }
  });
}

export function bunting(k: K, a: [number, number, number], b: [number, number, number], colors: string[]) {
  const n = 9;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const sag = Math.sin(t * Math.PI) * 0.25;
    const p: [number, number, number] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag - 0.1, a[2] + (b[2] - a[2]) * t];
    const g = new C.ConeGeometry(0.1, 0.2, 3);
    g.rotateX(Math.PI);
    k.add(g, colors[i % colors.length], { p, r: [0, -Math.atan2(b[2] - a[2], b[0] - a[0]), 0], s: [1, 1, 0.2] });
  }
}

/** Hut met strodak (schateiland, safari). */
export function hut(k: K, x: number, z: number, rot: number, s: number, wall = '#c8995a', roof = '#d9b45a') {
  k.at([x, 0, z], rot, s, () => {
    k.add(new C.CylinderGeometry(0.55, 0.6, 0.7, 9), wall, { p: [0, 0.35, 0] });
    k.add(new C.ConeGeometry(0.85, 0.8, 9), roof, { p: [0, 1.05, 0] });
    k.add(new C.BoxGeometry(0.28, 0.45, 0.05), '#5a3720', { p: [0, 0.23, 0.57] });
  });
}

export function lighthouse(k: K, x: number, z: number, s: number) {
  k.at([x, 0, z], 0, s, () => {
    for (let i = 0; i < 4; i++) k.add(new C.CylinderGeometry(0.42 - i * 0.05 - 0.05, 0.42 - i * 0.05, 0.6, 10), i % 2 ? '#e23d3d' : '#ffffff', { p: [0, 0.3 + i * 0.6, 0] });
    k.add(new C.CylinderGeometry(0.28, 0.28, 0.35, 8), '#fff2b0', { p: [0, 2.6, 0], layer: 'glow' });
    k.add(new C.ConeGeometry(0.34, 0.4, 8), '#e23d3d', { p: [0, 2.97, 0] });
  });
}

export function ship(k: K, s: number, hull = '#8a4f2a', sail = '#fffaf0', flagC = '#2b2b2b') {
  k.at([0, 0, 0], 0, s, () => {
    const g = new C.CylinderGeometry(0.6, 0.35, 2.4, 8, 1, false, 0, Math.PI);
    g.rotateZ(Math.PI / 2);
    g.rotateX(Math.PI);
    k.add(g, hull, { p: [0, 0.35, 0], s: [1, 1, 1] });
    k.add(new C.BoxGeometry(2.3, 0.08, 1.1), shade(hull, 0.1), { p: [0, 0.36, 0] });
    k.add(new C.BoxGeometry(0.6, 0.4, 0.9), shade(hull, 0.05), { p: [-0.85, 0.55, 0] });
    for (const mx of [-0.2, 0.55]) {
      k.add(new C.CylinderGeometry(0.04, 0.05, 2.0, 5), '#5a3720', { p: [mx, 1.35, 0] });
      k.add(new C.BoxGeometry(0.04, 0.8, 1.0), sail, { p: [mx + 0.05, 1.45, 0], s: [1, 1, 1] });
    }
    k.add(new C.BoxGeometry(0.02, 0.22, 0.35), flagC, { p: [0.55, 2.4, 0.18] });
  });
}

export function rocket(k: K, s: number, body = '#f4f4f8', accent = '#e5484d', windowC = '#6cc7ff') {
  k.at([0, 0, 0], 0, s, () => {
    k.add(new C.CylinderGeometry(0.42, 0.42, 1.6, 12), body, { p: [0, 1.2, 0] });
    k.add(new C.ConeGeometry(0.42, 0.8, 12), accent, { p: [0, 2.4, 0] });
    k.add(new C.CylinderGeometry(0.3, 0.42, 0.3, 12), shade(body, -0.1), { p: [0, 0.27, 0] });
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; k.add(new C.BoxGeometry(0.06, 0.6, 0.5), accent, { p: [Math.cos(a) * 0.45, 0.55, Math.sin(a) * 0.45], r: [0, -a, 0] }); }
    k.add(new C.CylinderGeometry(0.17, 0.17, 0.06, 12), windowC, { p: [0, 1.55, 0.42], r: [Math.PI / 2, 0, 0], layer: 'glow' });
    k.add(new C.TorusGeometry(0.17, 0.035, 5, 12), '#9aa3b5', { p: [0, 1.55, 0.43] });
  });
}

export function launchPad(k: K, x: number, z: number) {
  k.add(new C.CylinderGeometry(1.1, 1.25, 0.2, 10), '#7b7f93', { p: [x, 0.1, z] });
  k.add(new C.CylinderGeometry(0.8, 0.8, 0.04, 10), '#f2c14e', { p: [x, 0.22, z] });
  k.add(new C.BoxGeometry(0.15, 2.6, 0.15), '#c4c8d6', { p: [x + 0.95, 1.3, z - 0.3] });
  for (let i = 0; i < 4; i++) k.add(new C.BoxGeometry(0.5, 0.06, 0.06), '#c4c8d6', { p: [x + 0.72, 0.6 + i * 0.55, z - 0.3] });
}

export function dome(k: K, x: number, z: number, r: number, glass = '#9fe3ff', base = '#d7d9e4') {
  k.add(new C.CylinderGeometry(r, r * 1.05, 0.2, 14), base, { p: [x, 0.1, z] });
  k.add(new C.SphereGeometry(r, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), glass, { p: [x, 0.2, z], layer: 'glass' });
  k.add(new C.BoxGeometry(0.3, 0.4, 0.2), base, { p: [x, 0.22, z + r * 0.95] });
}

export function balloonParts(k: K, envelope: string, stripe: string) {
  k.add(new C.SphereGeometry(0.7, 12, 9), envelope, { p: [0, 1.6, 0], s: [1, 1.15, 1] });
  for (let i = 0; i < 4; i++) k.add(new C.SphereGeometry(0.705, 12, 9, (i / 4) * Math.PI * 2, 0.35), stripe, { p: [0, 1.6, 0], s: [1, 1.15, 1] });
  k.add(new C.ConeGeometry(0.4, 0.5, 10), envelope, { p: [0, 0.85, 0], r: [Math.PI, 0, 0] });
  for (const [sx, sz] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]]) k.add(new C.CylinderGeometry(0.01, 0.01, 0.45, 3), '#5a3720', { p: [sx, 0.42, sz] });
  k.add(new C.BoxGeometry(0.35, 0.25, 0.35), '#a26b3c', { p: [0, 0.1, 0] });
}

export function kiosk(k: K, x: number, z: number, rot: number, stripeA: string, stripeB: string) {
  k.at([x, 0, z], rot, 1, () => {
    k.add(new C.BoxGeometry(1.0, 0.6, 0.6), '#ffffff', { p: [0, 0.3, 0] });
    for (let i = 0; i < 5; i++) k.add(new C.BoxGeometry(0.2, 0.06, 0.75), i % 2 ? stripeA : stripeB, { p: [-0.4 + i * 0.2, 1.05, 0.08], r: [0.25, 0, 0] });
    for (const sx of [-0.45, 0.45]) k.add(new C.CylinderGeometry(0.03, 0.03, 0.5, 4), '#888888', { p: [sx, 0.8, 0.25] });
    // ijsje op de toonbank
    k.add(new C.ConeGeometry(0.08, 0.22, 6), '#d9a35f', { p: [0, 0.71, 0.22], r: [Math.PI, 0, 0] });
    k.add(new C.SphereGeometry(0.09, 7, 5), '#ffb3c7', { p: [0, 0.86, 0.22] });
  });
}

export function caravan(k: K, x: number, z: number, rot: number, color = '#8fd3c7') {
  k.at([x, 0, z], rot, 1, () => {
    k.add(new C.BoxGeometry(1.6, 0.75, 0.85), '#fffaf2', { p: [0, 0.6, 0] });
    k.add(new C.BoxGeometry(1.62, 0.25, 0.87), color, { p: [0, 0.4, 0] });
    k.add(new C.CylinderGeometry(0.43, 0.43, 1.6, 10, 1, false, 0, Math.PI), '#fffaf2', { p: [0, 0.97, 0], r: [0, 0, Math.PI / 2], s: [1, 1, 0.35] });
    for (const sx of [-0.4, 0.4]) k.add(new C.CylinderGeometry(0.16, 0.16, 0.1, 10), '#333333', { p: [sx, 0.17, 0.44], r: [Math.PI / 2, 0, 0] });
    k.add(new C.BoxGeometry(0.4, 0.25, 0.03), '#9fe3ff', { p: [0.35, 0.75, 0.43] });
    k.add(new C.BoxGeometry(0.25, 0.5, 0.03), '#7a4a20', { p: [-0.4, 0.55, 0.43] });
  });
}

/** Schoolgebouwtje (eindmissie vakantie: klaar voor het nieuwe schooljaar). */
export function school(k: K, x: number, z: number, s: number) {
  k.at([x, 0, z], 0, s, () => {
    k.add(new C.BoxGeometry(2.2, 1.0, 1.0), '#e9c48f', { p: [0, 0.5, 0] });
    k.add(new C.BoxGeometry(0.8, 1.6, 1.05), '#f1d3a5', { p: [0, 0.8, 0.02] });
    const r = new C.ConeGeometry(0.7, 0.6, 4); r.rotateY(Math.PI / 4);
    k.add(r, '#c2553c', { p: [0, 1.9, 0.02], s: [1.0, 1, 1.05] });
    k.add(new C.BoxGeometry(2.3, 0.12, 1.1), '#c2553c', { p: [0, 1.06, 0] });
    k.add(new C.CylinderGeometry(0.2, 0.2, 0.05, 12), '#ffffff', { p: [0, 1.3, 0.56], r: [Math.PI / 2, 0, 0] });
    k.add(new C.BoxGeometry(0.02, 0.14, 0.02), '#333333', { p: [0, 1.35, 0.59] });
    k.add(new C.BoxGeometry(0.36, 0.55, 0.04), '#5a3720', { p: [0, 0.28, 0.54] });
    for (const wx of [-0.8, -0.55, 0.55, 0.8]) k.add(new C.BoxGeometry(0.18, 0.28, 0.04), '#bfe6ff', { p: [wx, 0.6, 0.51] });
    flag(k, 1.3, 0.3, 2.0, '#e5484d');
  });
}
