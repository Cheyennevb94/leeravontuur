// April: de onderwaterwereld. Zandbodem met koraal, zeewier, een gezonken
// schip, lichtstralen door het water, scholen visjes, een schildpad, een
// octopus, krabben, zeesterren en bubbels. Eindmissie: de parel in de schelp.
import * as THREE from 'three';
import { Kit } from '../props/kit';
import { begin, drift, orbit, tallOk } from './common';
import { coral, rock } from '../props/nature';
import { ship } from '../props/buildings';
import { clam, crab, fish, octopus, seaweed, turtle } from '../props/creatures';
import { particles } from '../props/sky';
import { arch, lightRays, starfish } from '../props/extra';
import { FINALE_SPOT } from '../layout';
import type { ThemeBuilder } from './types';

const CORAL = ['#ff7a8a', '#ff9f43', '#c58be8', '#ffd34d', '#ff8ac6'];

const build: ThemeBuilder = (ctx) => {
  const b = begin(ctx, { island: { top: '#e6cc92', side: '#c29a5e', rock: ['#3f8f98', '#2f6f7a'], lip: '#e8cf94' }, pebbles: '#fff4d8', floating: 0 });
  const { kit: k, rnd } = b;

  // Lichtstralen (doorschijnend, stil)
  const rays = new Kit();
  lightRays(rays, 7, rnd, '#e9fdff');
  const rayObj = rays.build('licht');
  rayObj.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m) { m.opacity = 0.14; m.depthWrite = false; } });
  b.root.add(rayObj);

  // Eindmissie: grote schelp met parel op een rotsje
  const fk = new Kit();
  fk.add(new THREE.CylinderGeometry(1.3, 1.6, 0.4, 9), '#5aa8b0', { p: [FINALE_SPOT.x, 0.2, FINALE_SPOT.z] });
  fk.at([0, 0.38, 0], 0, 1, () => clam(fk, FINALE_SPOT.x, FINALE_SPOT.z, 1.5, ctx.chestOpen ? '#ffd1e0' : '#f2b8c6', ctx.chestOpen ? '#fff6c2' : '#fffaf0'));
  for (const sx of [-1.8, 1.8]) coral(fk, FINALE_SPOT.x + sx, FINALE_SPOT.z + 0.2, 1.2, sx < 0 ? '#ff7a8a' : '#c58be8', rnd);
  const fin = b.place(fk.build('eindmissie'), 0, 0, 0);

  // Gezonken schip rechtsachter, rotsboog links
  const sk = new Kit();
  ship(sk, 1.1, '#7a5a3c', '#d8e6e6', '#3a3a3a');
  const wreck = sk.build('wrak');
  b.place(wreck, 4.8, -0.2, -3.2, 0.9, 1);
  wreck.rotation.z = 0.35;
  b.reserve(4.8, -3.2, 2.2);
  arch(k, -5.0, -2.8, 0.6, 1.2, '#5aa0a8');
  rock(k, -5.9, -4.2, 2.0, '#4f9098', rnd);
  b.reserve(-5.2, -3.2, 2.0);

  // Koraalrif links en rechts
  for (const p of b.spots(22, { spacing: 0.9, clearance: 1.45 })) {
    const r = rnd();
    if (r < 0.5 && tallOk(p)) coral(k, p.x, p.z, 0.8 + rnd() * 0.6, CORAL[Math.floor(rnd() * CORAL.length)], rnd);
    else if (r < 0.8) seaweed(k, p.x, p.z, tallOk(p) ? 1.4 + rnd() * 0.8 : 0.6, rnd() < 0.5 ? '#3f9b6b' : '#5fb07a');
    else rock(k, p.x, p.z, 0.8, '#6fa8ae', rnd);
  }
  for (const p of b.spots(24, { spacing: 0.5, clearance: 0.95, seed: 8 })) {
    const q = rnd();
    if (q < 0.25) coral(k, p.x, p.z, 0.45, CORAL[Math.floor(rnd() * CORAL.length)], rnd);
    else if (q < 0.6) starfish(k, p.x, p.z, 1.0, rnd() < 0.5 ? '#f28c28' : '#ff7a8a');
    else seaweed(k, p.x, p.z, 0.7, '#4fae7a');
  }

  // Dieren
  const oct = octopus();
  b.place(oct.obj, -4.6, 0, 2.6, 0.5, 0.9, { sound: 'dier' });
  b.reserve(-4.6, 2.6, 0.9);
  const crabs: THREE.Object3D[] = [];
  for (const [x, z] of [[4.2, 4.4], [-3.5, 5.2]] as const) { crabs.push(b.place(crab().obj, x, 0, z, 0, 1.0, { sound: 'pling' })); b.reserve(x, z, 0.5); }
  const tur = turtle();
  b.place(tur.obj, 0, 3, 0, 0, 0.9, { sound: 'dier' });
  const school: THREE.Object3D[] = [];
  const fc: [string, string][] = [['#ffb03a', '#ffffff'], ['#5ab0ff', '#ffd34d'], ['#ff7ab6', '#ffe0f0'], ['#ffd34d', '#3a8fd9']];
  for (let i = 0; i < 10; i++) { const [c1, c2] = fc[i % fc.length]; school.push(b.place(fish(c1, c2).obj, 0, 0, 0, 0, 0.9 + (i % 3) * 0.2, { sound: 'pling' })); }
  const bubbles = particles({ seed: 18, count: 70, color: '#e6fbff', size: 0.18, radius: 8, yMin: 0, yMax: 8, kind: 'rise', speed: 0.7 });
  b.root.add(bubbles.points);
  b.tick((t, dt) => {
    bubbles.tick(dt, t);
    drift(tur.obj, t, { r: 7.0, y: 2.6, speed: 0.16, bob: 0.3 });
    school.forEach((f, i) => orbit(f, t, { r: 4.0 + (i % 4) * 0.9, y: 1.8 + (i % 3) * 0.8, speed: (i % 2 ? 0.45 : -0.4) + i * 0.01, phase: i * 0.7, bob: 0.25 }));
    oct.obj.scale.y = 0.9 * (1 + Math.sin(t * 2) * 0.05);
    crabs.forEach((c, i) => { c.userData.x0 ??= c.position.x; c.position.x = c.userData.x0 + Math.sin(t * 0.8 + i) * 0.35; });
  });

  return b.done({
    sky: { top: '#0c5f7a', mid: '#2fa5bf', bottom: '#b4ecf0' },
    fog: { color: '#3fa8bd', near: 30, far: 66 },
    hemi: { sky: '#c9f6ff', ground: '#2f7f8f', intensity: 1.7 },
    sun: { color: '#e6fbff', intensity: 1.4 },
    path: { color: '#fff2d2', edge: '#d0b27a' },
    stone: { base: '#fff6e0', rim: '#c9a46a' },
    finale: fin,
    voice: { base: 493.88, wave: 'sine' }
  });
};
export default build;
