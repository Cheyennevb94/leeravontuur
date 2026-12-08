// Maart: de wilde safari. Gouden savanne met acacia's, termietenheuvels,
// een rotsheuvel met een leeuw, giraffen, zebra's, olifanten, een lodge en
// vogels. Eindmissie: tel alle dieren bij de grote waterplaats.
import * as THREE from 'three';
import { Kit } from '../props/kit';
import { begin, orbit, tallOk } from './common';
import { acacia, bush, grassTuft, rock } from '../props/nature';
import { fence, hut } from '../props/buildings';
import { pond, river, waterFlow, waterfall } from '../props/water';
import { mountain, hill } from '../props/terrain';
import { bird, elephant, flapWings, giraffe, lion, zebra } from '../props/creatures';
import { particles } from '../props/sky';
import { mound, reeds } from '../props/extra';
import { FINALE_SPOT } from '../layout';
import type { ThemeBuilder } from './types';

const build: ThemeBuilder = (ctx) => {
  const b = begin(ctx, { island: { top: '#d8c46a', side: '#b07a45', rock: ['#9a6a3f', '#7a5230'] }, pebbles: '#f2e2b8', clouds: { count: 4, y: 4.4, color: '#fffaf0' } });
  const { kit: k, rnd } = b;

  // Eindmissie: grote waterplaats met stenen rand, riet en dieren eromheen
  const wf0 = b.flow(waterFlow('#4fb3c8', '#c8f1ff', { speed: [0.02, 0.02], repeat: [2, 2] }));
  const fk = new Kit();
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; rock(fk, FINALE_SPOT.x + Math.cos(a) * 1.75, FINALE_SPOT.z + Math.sin(a) * 1.25, 0.6, '#a58a6a', rnd); }
  for (const [dx, dz] of [[-1.6, -0.9], [1.7, -0.6], [-0.8, -1.3]] as const) reeds(fk, FINALE_SPOT.x + dx, FINALE_SPOT.z + dz, 1);
  const fin = b.place(fk.build('eindmissie'), 0, 0, 0);
  const wp = pond(FINALE_SPOT.x, FINALE_SPOT.z, 1.55, wf0, 1.3);
  wp.scale.z = 0.8;
  fin.add(wp);
  const ele = elephant();
  b.place(ele.obj, FINALE_SPOT.x + 2.4, 0, FINALE_SPOT.z - 0.2, -1.2, 0.85, { sound: 'dier' });
  b.reserve(FINALE_SPOT.x + 2.4, FINALE_SPOT.z - 0.2, 1.1);
  const ele2 = elephant();
  b.place(ele2.obj, FINALE_SPOT.x - 2.5, 0, FINALE_SPOT.z - 0.4, 1.3, 0.6, { sound: 'dier' });
  b.reserve(FINALE_SPOT.x - 2.5, FINALE_SPOT.z - 0.4, 0.9);

  // Rivier rechts met waterval
  const water = b.flow(waterFlow('#5ab8c8', '#d0f3ff', { speed: [0, -0.3] }));
  const rv: [number, number][] = [[4.2, -4.6], [5.3, -2.4], [5.8, 0.2], [6.3, 2.2], [7.05, 3.4]];
  b.place(river(rv, 0.75, water), 0, 0, 0);
  b.reserveLine(rv, 0.75);
  const wf = waterfall(7.1, 3.45, 0.75, 4.5, '#5ab8c8', '#e6faff');
  b.flow(wf.flow);
  b.place(wf.mesh, wf.mesh.position.x, wf.mesh.position.y, wf.mesh.position.z, wf.mesh.rotation.y);

  // Rotsheuvel met leeuw linksachter, tafelberg
  const rk = new Kit();
  rk.add(new THREE.CylinderGeometry(0.9, 1.5, 1.4, 7), '#b5895a', { p: [-5.0, 0.7, -2.6] });
  rk.add(new THREE.BoxGeometry(1.6, 0.25, 0.9), '#a57a4c', { p: [-4.4, 1.45, -2.3], r: [0, 0.4, 0.08] });
  b.place(rk.build('rots'), 0, 0, 0);
  b.reserve(-5.0, -2.6, 1.7);
  const ln = lion();
  b.place(ln.obj, -4.2, 1.55, -2.1, 0.6, 0.9, { sound: 'dier' });
  mountain(k, 4.4, -5.8, 2.2, '#c49a64', null, rnd, 2.2);
  b.reserve(4.4, -5.8, 1.8);

  // Lodge met hek
  hut(k, -5.8, 1.4, 0.6, 1.0, '#c8995a', '#d9b45a');
  hut(k, -6.3, -0.3, 1.2, 0.75, '#b98a4e', '#d9b45a');
  fence(k, -4.6, 2.6, -4.3, 0.6, '#b07a45');
  b.reserve(-5.8, 1.4, 1.0); b.reserve(-6.3, -0.3, 0.8); b.reserve(-4.45, 1.6, 0.9);

  // Giraffen en zebra's
  const gir = giraffe();
  b.place(gir.obj, 4.4, 0, -0.9, -0.5, 0.95, { sound: 'dier' });
  b.reserve(4.4, -0.9, 0.9);
  const gir2 = giraffe();
  b.place(gir2.obj, 3.7, 0, -3.0, 0.3, 0.75, { sound: 'dier' });
  b.reserve(3.7, -3.0, 0.8);
  const zebras: THREE.Object3D[] = [];
  for (const [x, z, r] of [[4.3, 3.9, -0.8], [5.1, 4.6, -1.2], [-4.4, 4.2, 0.9]] as const) { zebras.push(b.place(zebra().obj, x, 0, z, r, 0.85, { sound: 'dier' })); b.reserve(x, z, 0.8); }

  // Savanne: acacia's, termietenheuvels, gras
  for (const p of b.spots(14, { spacing: 1.3, clearance: 1.6 })) {
    if (tallOk(p)) acacia(k, p.x, p.z, 0.8 + rnd() * 0.35, rnd() < 0.5 ? '#7a9a3a' : '#8aa844');
    else bush(k, p.x, p.z, 0.8, '#9aa84a');
  }
  for (const p of b.spots(26, { spacing: 0.55, clearance: 0.95, seed: 6 })) {
    const r = rnd();
    if (r < 0.15) mound(k, p.x, p.z, 0.8, '#b7773e', rnd);
    else if (r < 0.3) rock(k, p.x, p.z, 0.7, '#b59a74', rnd);
    else if (r < 0.4) hill(k, p.x, p.z, 0.4, '#c9b25a');
    else grassTuft(k, p.x, p.z, 1.1, rnd() < 0.5 ? '#c9a94a' : '#a8a04a');
  }

  const v1 = bird('#ffffff'), v2 = bird('#3a8fd9'), v3 = bird('#f28c28');
  b.root.add(v1.obj, v2.obj, v3.obj);
  const fl = particles({ seed: 15, count: 24, color: '#ffe9a8', size: 0.12, radius: 6, yMin: 0.3, yMax: 2, kind: 'float', soft: true });
  b.root.add(fl.points);
  b.tick((t, dt) => {
    fl.tick(dt, t);
    orbit(v1.obj, t, { r: 6.6, y: 4.2, speed: 0.33 });
    orbit(v2.obj, t, { r: 5.2, y: 3.6, speed: -0.4, phase: 2 });
    orbit(v3.obj, t, { r: 7.4, y: 4.8, speed: 0.27, phase: 4 });
    flapWings(v1, t, 9); flapWings(v2, t, 10); flapWings(v3, t, 8);
    zebras.forEach((z, i) => { z.rotation.x = Math.sin(t * 1.5 + i) * 0.03; });
    gir.obj.rotation.y = -0.5 + Math.sin(t * 0.5) * 0.15;
  });

  return b.done({
    sky: { top: '#ffc380', mid: '#ffe2b0', bottom: '#fff8e6' },
    fog: { color: '#ffeccc', near: 26, far: 60 },
    hemi: { sky: '#fff6e0', ground: '#a8783e', intensity: 2.0 },
    sun: { color: '#ffe6b8', intensity: 1.7 },
    path: { color: '#f2dfb2', edge: '#b98f58' },
    stone: { base: '#f6ead2', rim: '#a8875e' },
    finale: fin,
    voice: { base: 349.23, wave: 'triangle' }
  });
};
export default build;
