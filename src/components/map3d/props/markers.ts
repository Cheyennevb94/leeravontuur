// Leerlocaties (één per week) en hun markering.
import * as THREE from 'three';
import { Kit, shade } from './kit';
import type { StoneInfo } from '../layout';
import { stoneColor } from '../layout';

/** Een leerlocatie: stenen platform met een vlaggetje in de toestandskleur. */
export function station(s: StoneInfo, accent: string, base: string, rim: string): THREE.Group {
  const k = new Kit();
  const top = stoneColor(s.state, accent);
  k.add(new THREE.CylinderGeometry(0.86, 0.95, 0.22, 14), rim, { p: [0, 0.11, 0] });
  k.add(new THREE.CylinderGeometry(0.74, 0.8, 0.14, 14), base, { p: [0, 0.27, 0] });
  k.add(new THREE.CylinderGeometry(0.6, 0.6, 0.06, 14), top, { p: [0, 0.36, 0] });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; k.add(new THREE.BoxGeometry(0.16, 0.08, 0.1), shade(rim, -0.06), { p: [Math.cos(a) * 0.9, 0.2, Math.sin(a) * 0.9], r: [0, -a, 0] }); }
  // vlaggenstok achteraan links, zodat het label vrij blijft
  k.add(new THREE.CylinderGeometry(0.025, 0.03, 0.9, 5), '#5b4636', { p: [-0.5, 0.8, -0.35] });
  k.add(new THREE.BoxGeometry(0.34, 0.22, 0.02), s.state === 'todo' ? '#ffffff' : top, { p: [-0.32, 1.1, -0.35] });
  if (s.state === 'done') {
    k.add(new THREE.OctahedronGeometry(0.22, 0), '#ffd34d', { p: [0, 0.75, 0], s: [1, 1.2, 0.5], layer: 'glow' });
  }
  if (s.holiday) {
    k.add(new THREE.CylinderGeometry(0.02, 0.02, 0.8, 4), '#ffffff', { p: [0.5, 0.75, -0.25] });
    k.add(new THREE.ConeGeometry(0.42, 0.22, 8), '#ff9f43', { p: [0.5, 1.2, -0.25] });
  }
  const g = k.build(`week-${s.week}`);
  g.userData.week = s.week;
  g.traverse((o) => { o.userData.week = s.week; });
  return g;
}

/** Gloeiende ring onder de gekozen leerlocatie. */
export function selectRing(color: string): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.07, 6, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.08;
  m.name = 'selectie';
  return m;
}

/** Lichtbundel boven de eindmissie als de schatkist open is. */
export function finaleBeam(color = '#ffe48a'): THREE.Mesh {
  const g = new THREE.CylinderGeometry(0.5, 1.2, 6, 16, 1, true);
  g.translate(0, 3, 0);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
  m.name = 'lichtbundel';
  return m;
}
