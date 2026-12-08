// Juni: het kampioenenrijk. Een voetbalveld met doelen, een tribune vol
// kleur, een loopbaan, vlaggenslingers, medailles en confetti. Eindmissie:
// het erepodium met de grote beker: kijk terug op alles wat je leerde.
import * as THREE from 'three';
import { Kit } from '../props/kit';
import { begin, orbit, tallOk } from './common';
import { bush, flower, roundTree } from '../props/nature';
import { ball, bunting, flag, goal, podium, stands, trophy } from '../props/buildings';
import { bird, flapWings } from '../props/creatures';
import { particles } from '../props/sky';
import { medal, pole, track } from '../props/extra';
import { FINALE_SPOT } from '../layout';
import type { ThemeBuilder } from './types';

const TEAM = ['#e5484d', '#f5c518', '#3a8fd9', '#4fb06a', '#ff8ac6', '#ffffff'];

const build: ThemeBuilder = (ctx) => {
  const b = begin(ctx, { island: { top: '#7cc15a', side: '#9a6a3a', rock: ['#7d6a58', '#5f5146'] }, pebbles: '#ffffff', clouds: { count: 6, y: 4 } });
  const { kit: k, rnd } = b;

  // Eindmissie: podium met grote beker en medailles
  const fk = new Kit();
  fk.add(new THREE.CylinderGeometry(2.0, 2.1, 0.12, 16), '#e9e4d8', { p: [FINALE_SPOT.x, 0.06, FINALE_SPOT.z] });
  podium(fk, FINALE_SPOT.x, FINALE_SPOT.z, 1.0);
  trophy(fk, FINALE_SPOT.x, 0.9, FINALE_SPOT.z, 1.6, ctx.chestOpen ? '#ffd34d' : '#f5c518');
  medal(fk, FINALE_SPOT.x - 0.92, 0.95, FINALE_SPOT.z + 0.2, 1.2, '#c9d3df');
  medal(fk, FINALE_SPOT.x + 0.92, 0.75, FINALE_SPOT.z + 0.2, 1.2, '#d99a5b');
  for (const sx of [-1.9, 1.9]) flag(fk, FINALE_SPOT.x + sx, FINALE_SPOT.z - 0.4, 2.2, sx < 0 ? '#e5484d' : '#3a8fd9');
  bunting(fk, [FINALE_SPOT.x - 1.9, 2.1, FINALE_SPOT.z - 0.4], [FINALE_SPOT.x + 1.9, 2.1, FINALE_SPOT.z - 0.4], TEAM);
  const fin = b.place(fk.build('eindmissie'), 0, 0, 0);

  // Voetbalveld rechts
  const field = new Kit();
  field.add(new THREE.BoxGeometry(3.0, 0.04, 4.6), '#5fae4e', { p: [5.0, 0.02, -0.6] });
  for (let i = 0; i < 5; i++) field.add(new THREE.BoxGeometry(3.0, 0.045, 0.46), '#6cbb58', { p: [5.0, 0.025, -2.5 + i * 0.92] });
  for (const [w, d, x, z] of [[3.0, 0.05, 5.0, 1.7], [3.0, 0.05, 5.0, -2.9], [0.05, 4.6, 3.5, -0.6], [0.05, 4.6, 6.5, -0.6], [3.0, 0.05, 5.0, -0.6]] as const) field.add(new THREE.BoxGeometry(w, 0.05, d), '#ffffff', { p: [x, 0.05, z] });
  field.add(new THREE.TorusGeometry(0.5, 0.03, 3, 20), '#ffffff', { p: [5.0, 0.05, -0.6], r: [Math.PI / 2, 0, 0] });
  b.place(field.build('veld'), 0, 0, 0);
  goal(k, 5.0, 1.5, Math.PI);
  goal(k, 5.0, -2.7, 0);
  ball(k, 5.3, -0.3);
  b.reserve(5.0, -0.6, 2.6); b.reserve(5.0, 1.4, 1.4); b.reserve(5.0, -2.7, 1.4);

  // Tribune en loopbaan links
  stands(k, -5.0, -2.8, 0.9, TEAM);
  b.reserve(-5.0, -2.8, 1.6);
  track(k, -5.0, 1.4, 1.4, 1.9);
  b.reserve(-5.0, 1.4, 2.0);
  for (let i = 0; i < 3; i++) k.add(new THREE.BoxGeometry(0.5, 0.25, 0.08), ['#f5c518', '#c9d3df', '#d99a5b'][i], { p: [-5.0 + (i - 1) * 0.6, 0.12, 1.4] });

  // Vlaggen en slingers langs het pad
  const poles: [number, number][] = [];
  ctx.trail.forEach((p, i) => { if (i % 2 === 0) { const x = p.x + (p.x < 0 ? -1.3 : 1.3); poles.push([x, p.z]); pole(k, x, p.z, 1.8, '#e8e2d4'); b.reserve(x, p.z, 0.4); } });
  for (let i = 1; i < poles.length; i++) bunting(k, [poles[i - 1][0], 1.75, poles[i - 1][1]], [poles[i][0], 1.75, poles[i][1]], TEAM);

  for (const p of b.spots(16, { spacing: 1.0, clearance: 1.5 })) {
    if (tallOk(p)) roundTree(k, p.x, p.z, 0.8 + rnd() * 0.3, rnd() < 0.5 ? '#4f9a45' : '#5fae4e');
    else bush(k, p.x, p.z, 0.8, '#4f9a45', '#ffd34d');
  }
  for (const p of b.spots(14, { spacing: 0.5, clearance: 0.95, seed: 2 })) {
    if (rnd() < 0.4) ball(k, p.x, p.z, 0.14);
    else flower(k, p.x, p.z, 1.1, TEAM[Math.floor(rnd() * 5)]);
  }

  // Ballen om op te tikken: stuiteren
  const bounce: THREE.Object3D[] = [];
  for (const [x, z] of [[3.9, 4.4], [-4.0, 4.6]] as const) {
    const bk = new Kit(); ball(bk, 0, 0, 0.22);
    bounce.push(b.place(bk.build('bal'), x, 0, z, 0, 1, { sound: 'pling' }));
    b.reserve(x, z, 0.5);
  }
  const v1 = bird('#ffffff'), v2 = bird('#f5c518');
  b.root.add(v1.obj, v2.obj);
  const confetti = particles({ seed: 22, count: ctx.chestOpen ? 120 : 50, color: '#ffffff', size: 0.13, radius: 7, yMin: 0, yMax: 7, kind: 'fall', speed: 0.4 });
  // gekleurde confetti: kleuren per deeltje
  const cols = new Float32Array(confetti.points.geometry.attributes.position.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < cols.length / 3; i++) { c.set(TEAM[i % 5]); cols.set([c.r, c.g, c.b], i * 3); }
  confetti.points.geometry.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  (confetti.points.material as THREE.PointsMaterial).vertexColors = true;
  b.root.add(confetti.points);
  b.tick((t, dt) => {
    confetti.tick(dt, t);
    orbit(v1.obj, t, { r: 6.5, y: 4.3, speed: 0.32 });
    orbit(v2.obj, t, { r: 5.4, y: 3.7, speed: -0.4, phase: 2 });
    flapWings(v1, t, 9); flapWings(v2, t, 10);
    bounce.forEach((o, i) => { o.position.y = Math.abs(Math.sin(t * 2.4 + i * 1.6)) * 0.5; });
  });

  return b.done({
    sky: { top: '#86cdf5', mid: '#cfeafa', bottom: '#fff4cf' },
    fog: { color: '#eef6ea', near: 26, far: 62 },
    hemi: { sky: '#ffffff', ground: '#5f8f3a', intensity: 2.1 },
    sun: { color: '#fff4d6', intensity: 1.65 },
    path: { color: '#f0e2c0', edge: '#b9a074' },
    stone: { base: '#ffffff', rim: '#9aa3b5' },
    finale: fin,
    voice: { base: 523.25, wave: 'square' }
  });
};
export default build;
