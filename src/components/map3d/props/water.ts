// Water, lava en watervallen met een zelfgetekende golftextuur (canvas, lokaal).
import * as THREE from 'three';
import { ribbon } from './terrain';

export interface Flow { material: THREE.Material; tex: THREE.Texture; speed: [number, number] }

/** Kleine golftextuur: basiskleur met lichte golflijntjes. */
export function waveTexture(base: string, light: string, lines = 7): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = base;
  g.fillRect(0, 0, 64, 64);
  g.strokeStyle = light;
  g.lineWidth = 2.2;
  g.lineCap = 'round';
  for (let i = 0; i < lines; i++) {
    const y = (i + 0.5) * (64 / lines);
    const x0 = (i * 23) % 64;
    g.beginPath();
    g.moveTo(x0, y);
    g.quadraticCurveTo(x0 + 7, y - 3, x0 + 14, y);
    g.stroke();
    g.beginPath();
    g.moveTo((x0 + 34) % 64, y + 3);
    g.quadraticCurveTo(((x0 + 34) % 64) + 5, y + 1, ((x0 + 34) % 64) + 10, y + 3);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter;
  return t;
}

function fadeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 64;
  const g = c.getContext('2d')!;
  const gr = g.createLinearGradient(0, 0, 0, 64);
  gr.addColorStop(0, '#fff');
  gr.addColorStop(0.55, '#ddd');
  gr.addColorStop(1, '#000');
  g.fillStyle = gr;
  g.fillRect(0, 0, 4, 64);
  return new THREE.CanvasTexture(c);
}

export function waterFlow(base: string, light: string, opts: { glow?: boolean; repeat?: [number, number]; speed?: [number, number]; opacity?: number } = {}): Flow {
  const tex = waveTexture(base, light);
  tex.repeat.set(...(opts.repeat ?? [1, 1]));
  const material = opts.glow
    ? new THREE.MeshBasicMaterial({ map: tex })
    : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.25, metalness: 0.05, transparent: (opts.opacity ?? 1) < 1, opacity: opts.opacity ?? 1 });
  return { material, tex, speed: opts.speed ?? [0, -0.25] };
}

export function tickFlow(f: Flow, dt: number) {
  f.tex.offset.x = (f.tex.offset.x + f.speed[0] * dt) % 1;
  f.tex.offset.y = (f.tex.offset.y + f.speed[1] * dt) % 1;
}

/** Rivier als lint over het eiland. */
export function river(points: [number, number][], width: number, flow: Flow): THREE.Mesh {
  const g = ribbon(points.map(([x, z]) => new THREE.Vector3(x, 0.045, z)), width, 60);
  const m = new THREE.Mesh(g, flow.material);
  m.name = 'rivier';
  return m;
}

/** Vijver of meer (rond, iets onregelmatig). */
export function pond(x: number, z: number, r: number, flow: Flow, sx = 1): THREE.Mesh {
  const g = new THREE.CircleGeometry(r, 20);
  g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, flow.material);
  m.position.set(x, 0.05, z);
  m.scale.set(sx, 1, 1);
  m.name = 'vijver';
  return m;
}

/** Waterval die van de rand van het eiland naar beneden valt en vervaagt. */
export function waterfall(x: number, z: number, width: number, drop: number, base: string, light: string): { mesh: THREE.Mesh; flow: Flow } {
  const tex = waveTexture(base, light, 5);
  tex.repeat.set(1, 3);
  const alpha = fadeTexture();
  const mat = new THREE.MeshBasicMaterial({ map: tex, alphaMap: alpha, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  const g = new THREE.PlaneGeometry(width, drop, 1, 1);
  g.translate(0, -drop / 2, 0);
  const mesh = new THREE.Mesh(g, mat);
  const a = Math.atan2(z, x);
  mesh.position.set(x, 0.05, z);
  mesh.rotation.y = -a + Math.PI / 2;
  mesh.name = 'waterval';
  mesh.renderOrder = 3;
  return { mesh, flow: { material: mat, tex, speed: [0, 0.9] } };
}

/** Zee rond een eiland (schateiland): grote schijf met golfjes. */
export function sea(radius: number, flow: Flow): THREE.Mesh {
  const g = new THREE.CircleGeometry(radius, 40);
  g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, flow.material);
  m.position.y = -0.55;
  m.name = 'zee';
  return m;
}
