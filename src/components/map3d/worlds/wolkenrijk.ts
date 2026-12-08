// Mei: het wolkenrijk. Een eiland van wolken, een regenboog naar het
// wolkenkasteel, luchtballonnen, vliegers, duiven en een zon met stralen.
import * as THREE from 'three';
import { Kit } from '../props/kit';
import { begin, drift, orbit, tallOk } from './common';
import { flower, roundTree } from '../props/nature';
import { balloonParts, castle, flag } from '../props/buildings';
import { bird, flapWings } from '../props/creatures';
import { cloud, particles } from '../props/sky';
import { balloon, rainbow, star } from '../props/extra';
import { FINALE_SPOT } from '../layout';
import type { ThemeBuilder } from './types';

const build: ThemeBuilder = (ctx) => {
  const b = begin(ctx, { island: { top: '#ffffff', side: '#e3ecfb', rock: ['#dfe8f8', '#cfdcf3'], style: 'cloud' }, pebbles: '#cfe0f7', floating: 0, clouds: { count: 8, y: 1.2, color: '#ffffff', size: 1.2, radius: 10 } });
  const { kit: k, rnd } = b;

  // Wolkenkasteel (eindmissie) met regenboog erachter
  const fk = new Kit();
  castle(fk, FINALE_SPOT.x, FINALE_SPOT.z - 0.3, 0.95, '#ffffff', '#5b8fd1', { flag: '#f5c518', window: '#ffe7a3', gate: '#9fc6f0', keepH: 2.6 });
  rainbow(fk, FINALE_SPOT.x, FINALE_SPOT.z - 1.8, 3.6, 0);
  for (const sx of [-3.6, 3.6]) cloud(fk, FINALE_SPOT.x + sx, 0.15, FINALE_SPOT.z - 1.8, 0.9, '#ffffff', rnd);
  if (ctx.chestOpen) star(fk, FINALE_SPOT.x, 5.9, FINALE_SPOT.z - 0.5, 0.3);
  const fin = b.place(fk.build('eindmissie'), 0, 0, 0);
  b.reserve(0, -6.6, 3.0);

  // Zon met stralen en een kleine regenboog links
  const sun = new Kit();
  sun.add(new THREE.IcosahedronGeometry(1.1, 1), '#ffd34d', { layer: 'glow' });
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; sun.add(new THREE.ConeGeometry(0.22, 0.6, 4), '#ffe48a', { p: [Math.cos(a) * 1.55, Math.sin(a) * 1.55, 0], r: [0, 0, a - Math.PI / 2], layer: 'glow' }); }
  const sunObj = b.place(sun.build('zon'), 7.5, 7.0, -9, 0, 1, { sound: 'pling' });
  rainbow(k, -5.0, -1.2, 1.8, 1.2);
  b.reserve(-5.0, -1.2, 1.4);

  // Wolkenbolletjes, wolkenboompjes en bloemen
  for (const p of b.spots(18, { spacing: 1.0, clearance: 1.4 })) {
    if (tallOk(p) && rnd() < 0.5) roundTree(k, p.x, p.z, 0.75 + rnd() * 0.3, rnd() < 0.5 ? '#ffd1e6' : '#cfe6ff', '#e8d6c0');
    else cloud(k, p.x, 0.25, p.z, 0.45 + rnd() * 0.25, '#ffffff', rnd);
  }
  for (const p of b.spots(16, { spacing: 0.5, clearance: 0.95, seed: 4 })) flower(k, p.x, p.z, 1.2, ['#ff8ac6', '#ffd34d', '#8fd0ff', '#c58be8'][Math.floor(rnd() * 4)]);
  for (const [x, z, c] of [[-6.0, 2.4, '#e5484d'], [5.8, -2.6, '#3a8fd9'], [6.2, 2.0, '#4fb06a']] as const) { flag(k, x, z, 1.6, c); b.reserve(x, z, 0.4); }

  // Luchtballonnen zweven rond, ballonnetjes en duiven
  const bk = new Kit();
  balloonParts(bk, '#e5484d', '#ffd34d');
  const hb1 = bk.build('luchtballon');
  balloonParts(bk, '#3a8fd9', '#ffffff');
  const hb2 = bk.build('luchtballon');
  b.place(hb1, 0, 0, 0, 0, 1.0, { sound: 'woesj' });
  b.place(hb2, 0, 0, 0, 0, 0.75, { sound: 'woesj' });
  const balloons: THREE.Object3D[] = [];
  for (const [x, z, c] of [[4.6, 4.2, '#ff8ac6'], [5.0, 3.6, '#ffd34d'], [-4.4, 3.8, '#8fd0ff']] as const) { balloons.push(b.place(balloon(c), x, 0, z, 0, 1.1, { sound: 'pling' })); b.reserve(x, z, 0.4); }
  const d1 = bird('#ffffff'), d2 = bird('#ffffff'), d3 = bird('#ffe0f0');
  b.root.add(d1.obj, d2.obj, d3.obj);
  const glitter = particles({ seed: 16, count: 50, color: '#fff7c2', size: 0.14, radius: 8, yMin: 0.5, yMax: 6, kind: 'twinkle', additive: true });
  b.root.add(glitter.points);
  b.tick((t, dt) => {
    glitter.tick(dt, t);
    drift(hb1, t, { r: 8.8, y: 3.2, speed: 0.12, bob: 0.4 });
    drift(hb2, t, { r: 9.6, y: 4.6, speed: 0.09, phase: 2.5, bob: 0.35 });
    hb1.rotation.y = 0; hb2.rotation.y = 0;
    orbit(d1.obj, t, { r: 6.0, y: 4.5, speed: 0.35 });
    orbit(d2.obj, t, { r: 6.4, y: 4.7, speed: 0.35, phase: 0.25 });
    orbit(d3.obj, t, { r: 5.0, y: 3.6, speed: -0.4, phase: 2 });
    flapWings(d1, t, 9); flapWings(d2, t, 9.5); flapWings(d3, t, 10);
    balloons.forEach((bl, i) => { bl.rotation.z = Math.sin(t * 1.2 + i) * 0.08; });
    sunObj.rotation.z = t * 0.1;
  });

  return b.done({
    sky: { top: '#76b2f0', mid: '#bfe0ff', bottom: '#fff1dc' },
    fog: { color: '#e6f1ff', near: 28, far: 64 },
    hemi: { sky: '#ffffff', ground: '#c5d4f0', intensity: 2.0 },
    sun: { color: '#fff6e0', intensity: 1.5 },
    path: { color: '#ffe9b8', edge: '#e2c88e' },
    stone: { base: '#ffffff', rim: '#b8c9e6' },
    finale: fin,
    voice: { base: 783.99, wave: 'sine' }
  });
};
export default build;
