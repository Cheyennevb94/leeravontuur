// Oktober: Drakenland. Herfstkleuren, een rokende vulkaan met een lavarivier
// en lavaval, een drakenburcht, fakkels, drakeneieren en vriendelijke draken
// die rond het eiland vliegen. Eindmissie: het nest van de kleine draak.
import * as THREE from 'three';
import { Kit } from '../props/kit';
import { begin, drift, orbit, tallOk } from './common';
import { bush, crystal, pine, rock, roundTree } from '../props/nature';
import { bridge, castle, flame, tower } from '../props/buildings';
import { river, waterFlow, waterfall } from '../props/water';
import { mountain } from '../props/terrain';
import { dragon, egg, flapWings, nest } from '../props/creatures';
import { particles } from '../props/sky';
import { torch, volcano } from '../props/extra';
import { FINALE_SPOT } from '../layout';
import type { ThemeBuilder } from './types';

/** Herfstpompoen. */
function pumpkin(k: Kit, x: number, z: number, s: number) {
  k.at([x, 0, z], x, s, () => {
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; k.add(new THREE.SphereGeometry(0.17, 7, 5), i % 2 ? '#f28c28' : '#e5771f', { p: [Math.cos(a) * 0.08, 0.16, Math.sin(a) * 0.08], s: [0.8, 0.85, 0.8] }); }
    k.add(new THREE.CylinderGeometry(0.025, 0.035, 0.12, 4), '#4f6f3a', { p: [0, 0.34, 0] });
  });
}

const build: ThemeBuilder = (ctx) => {
  const b = begin(ctx, { island: { top: '#b8b45c', side: '#7a4a2e', rock: ['#6b4a3a', '#4a3329'] }, pebbles: '#d9c39a', clouds: { count: 5, y: 4.2, color: '#fff1e6' } });
  const { kit: k, rnd } = b;

  // Vulkaan rechtsachter met rook en een lavarivier naar de rand
  const vh = volcano(k, 4.9, -4.3, 3.6, '#5a4038', '#ff7a2a', rnd);
  b.reserve(4.9, -4.3, 2.4);
  const lava = b.flow(waterFlow('#ff6a1f', '#ffd36b', { glow: true, speed: [0, -0.3] }));
  const lr: [number, number][] = [[5.3, -2.6], [5.7, -0.8], [6.0, 1.0], [6.5, 2.6], [7.0, 3.6]];
  b.place(river(lr, 0.75, lava), 0, 0, 0);
  b.reserveLine(lr, 0.75);
  const lf = waterfall(7.05, 3.65, 0.75, 4.5, '#ff6a1f', '#ffd36b');
  b.flow(lf.flow);
  b.place(lf.mesh, lf.mesh.position.x, lf.mesh.position.y, lf.mesh.position.z, lf.mesh.rotation.y);
  bridge(k, 5.85, 0.1, 0.25, 1.5, '#7a5a48', '#4a3329');
  for (const [x, z] of lr) rock(k, x - 0.62, z + 0.1, 0.55, '#4a3a34', rnd);
  const smoke = particles({ seed: 21, count: 26, color: '#d9cfc8', size: 0.55, radius: 0.5, yMin: vh, yMax: vh + 3.5, kind: 'rise', speed: 0.5, soft: true });
  smoke.points.position.set(4.9, 0, -4.3);
  b.root.add(smoke.points);

  // Drakenburcht linksachter en een wachttoren
  castle(k, -5.0, -3.2, 0.72, '#a08d7a', '#b4441f', { flag: '#f2c14e', window: '#ffcf6b' });
  mountain(k, -3.4, -6.0, 2.6, '#7a5a48', null, rnd);
  b.reserve(-5.0, -3.2, 2.2); b.reserve(-3.4, -6.0, 1.6);
  tower(k, -6.0, 1.4, 0.85, '#a08d7a', '#b4441f', 2.0, { flag: '#f2c14e' });
  b.reserve(-6.0, 1.4, 0.8);

  // Eindmissie: drakennest op een rotsplateau met eieren en de kleine draak
  const fk = new Kit();
  fk.add(new THREE.CylinderGeometry(1.5, 1.8, 0.3, 9), '#6b4a3a', { p: [FINALE_SPOT.x, 0.15, FINALE_SPOT.z] });
  fk.at([0, 0.28, 0], 0, 1, () => nest(fk, FINALE_SPOT.x, FINALE_SPOT.z, 1.6, '#9a6a3a'));
  fk.at([0, 0.55, 0], 0, 1, () => {
    egg(fk, FINALE_SPOT.x - 0.45, FINALE_SPOT.z + 0.15, 1.1, '#f6d68a', '#b4441f');
    egg(fk, FINALE_SPOT.x + 0.5, FINALE_SPOT.z - 0.1, 1.0, '#9ad7a8', '#2f8a52');
  });
  for (const sx of [-1.9, 1.9]) crystal(fk, FINALE_SPOT.x + sx, FINALE_SPOT.z + 0.4, 1.0, '#ffb03a');
  const fin = b.place(fk.build('eindmissie'), 0, 0, 0);
  const baby = dragon('#e98d4f', '#fbd9a9', '#c2553c', '#ffc59a');
  b.place(baby.obj, FINALE_SPOT.x + 0.1, 0.95, FINALE_SPOT.z + 0.3, 0.3, 0.6, { sound: 'dier' });
  if (ctx.chestOpen) {
    const fw = particles({ seed: 5, count: 60, color: '#ffd34d', size: 0.22, radius: 1.6, yMin: 3, yMax: 6, kind: 'twinkle', additive: true });
    fw.points.position.set(FINALE_SPOT.x, 0, FINALE_SPOT.z);
    b.root.add(fw.points);
    b.tick((t, dt) => fw.tick(dt, t));
  }

  // Fakkels langs het pad (vlammetjes flakkeren)
  const flames: THREE.Object3D[] = [];
  ctx.trail.forEach((p, i) => {
    if (i % 2) return;
    const x = p.x + (p.x < 0 ? -1.2 : 1.2), z = p.z - 0.4;
    torch(k, x, z, 1.0);
    b.reserve(x, z, 0.4);
    flames.push(b.place(flame('#ff8a2a', '#ffe08a'), x, 1.08, z, 0, 0.5));
  });

  // Herfstbos, eieren, kristallen
  for (const p of b.spots(26, { spacing: 1.0, clearance: 1.5 })) {
    if (!tallOk(p)) { bush(k, p.x, p.z, 0.9, '#c9822f', '#ffd34d'); continue; }
    const r = rnd();
    if (r < 0.35) pine(k, p.x, p.z, 0.8 + rnd() * 0.4, '#4f6f3a');
    else roundTree(k, p.x, p.z, 0.8 + rnd() * 0.3, ['#e0762f', '#d94f2b', '#e8a53a'][Math.floor(rnd() * 3)], '#6b4423');
  }
  for (const p of b.spots(18, { spacing: 0.6, clearance: 1.0, seed: 7 })) {
    const r = rnd();
    if (r < 0.2) pumpkin(k, p.x, p.z, 0.8 + rnd() * 0.5);
    else if (r < 0.35) egg(k, p.x, p.z, 0.9, ['#f6d68a', '#9ad7a8', '#c9a6e8'][Math.floor(rnd() * 3)], '#b4441f');
    else if (r < 0.6) crystal(k, p.x, p.z, 0.7, '#ff9a3a');
    else rock(k, p.x, p.z, 0.8, '#6b5a4f', rnd);
  }

  // Twee draken vliegen rond
  const d1 = dragon(), d2 = dragon('#7b5fd1', '#f6d68a', '#5a3fa8', '#c9b5f5');
  b.root.add(d1.obj, d2.obj);
  d1.obj.scale.setScalar(0.85); d2.obj.scale.setScalar(0.6);
  b.tick((t, dt) => {
    smoke.tick(dt, t);
    drift(d1.obj, t, { r: 8.0, y: 4.4, speed: 0.2, bob: 0.4 });
    orbit(d2.obj, t, { r: 5.8, y: 4.0, speed: -0.3, phase: 2.2, bob: 0.3 });
    flapWings(d1, t, 4, 0.6); flapWings(d2, t, 5, 0.6);
    flapWings(baby, t, 7, 0.35);
    flames.forEach((f, i) => { const s = 0.5 + Math.sin(t * 12 + i) * 0.06; f.scale.set(s, s + Math.sin(t * 9 + i * 2) * 0.08, s); });
  });

  return b.done({
    sky: { top: '#f4a77e', mid: '#ffd5ad', bottom: '#fff1dc' },
    fog: { color: '#ffe2c8', near: 26, far: 60 },
    hemi: { sky: '#fff1e0', ground: '#7a4a2e', intensity: 2.0 },
    sun: { color: '#ffd9b0', intensity: 1.6 },
    path: { color: '#ecd2a6', edge: '#b0855a' },
    stone: { base: '#efe1cf', rim: '#9a7f68' },
    finale: fin,
    voice: { base: 440, wave: 'triangle' }
  });
};
export default build;
