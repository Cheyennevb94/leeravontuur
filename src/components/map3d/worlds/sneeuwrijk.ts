// December: het sneeuwkoninkrijk. Een ijspaleis met torens en een ster,
// besneeuwde dennen, een dorpje met warme lichtjes, een bevroren meer met
// pinguïns, een ijswaterval, een sneeuwman en zachte sneeuwvlokjes.
import * as THREE from 'three';
import { Kit } from '../props/kit';
import { begin, orbit, tallOk } from './common';
import { pine, rock } from '../props/nature';
import { bridge, castle, house, lantern } from '../props/buildings';
import { pond, river, waterFlow, waterfall } from '../props/water';
import { mountain, hill } from '../props/terrain';
import { bird, deer, flapWings, penguin, snowman } from '../props/creatures';
import { particles } from '../props/sky';
import { fairyLights, iceSpike, pole, star } from '../props/extra';
import { FINALE_SPOT } from '../layout';
import type { ThemeBuilder } from './types';

const LIGHTS = ['#ffd34d', '#ff7a7a', '#8fe3ff', '#b7f28a'];

const build: ThemeBuilder = (ctx) => {
  const b = begin(ctx, { island: { top: '#f7fbff', side: '#9fb9d4', rock: ['#7b8fa8', '#5d6f88'], lip: '#ffffff' }, pebbles: '#c9dcef', clouds: { count: 5, y: 4, color: '#ffffff' } });
  const { kit: k, rnd } = b;

  // Ijspaleis (eindmissie) met ster op de hoogste toren
  const fk = new Kit();
  castle(fk, FINALE_SPOT.x, FINALE_SPOT.z - 0.3, 0.95, '#e8f2fb', '#4f86c6', { window: '#ffe7a3', snow: '#ffffff', flag: '#e5484d', keepH: 2.7, gate: '#7fb2e0' });
  star(fk, FINALE_SPOT.x, 6.15, FINALE_SPOT.z - 0.5, 0.32, ctx.chestOpen ? '#ffd34d' : '#fff3c4');
  for (const sx of [-1.9, 1.9]) iceSpike(fk, FINALE_SPOT.x + sx, FINALE_SPOT.z + 1.2, 0.8);
  fairyLights(fk, [-1.14, 1.0, FINALE_SPOT.z + 0.85], [1.14, 1.0, FINALE_SPOT.z + 0.85], LIGHTS, 9);
  const fin = b.place(fk.build('eindmissie'), 0, 0, 0);

  // Bergen met sneeuwtoppen achteraan
  mountain(k, -5.0, -4.6, 3.4, '#8fa6c2', '#ffffff', rnd);
  mountain(k, -3.6, -6.0, 2.5, '#a2b6cf', '#ffffff', rnd);
  mountain(k, 4.6, -5.2, 2.9, '#8fa6c2', '#ffffff', rnd);
  b.reserve(-4.6, -5.0, 2.3); b.reserve(4.6, -5.2, 1.9);

  // Bevroren meer links met pinguïns en een ijswaterval over de rand
  const ice = b.flow(waterFlow('#5b9fd0', '#cfeaff', { speed: [0.02, 0.01], repeat: [2, 2] }));
  b.place(pond(-5.1, 1.3, 1.5, ice, 1.25), -5.1, 0.05, 1.3);
  b.reserve(-5.1, 1.3, 2.0);
  const stream = b.flow(waterFlow('#9fd2f0', '#f4fbff', { speed: [0, -0.15] }));
  const sr: [number, number][] = [[-6.0, 1.9], [-6.7, 2.6], [-7.15, 3.2]];
  b.place(river(sr, 0.7, stream), 0, 0, 0);
  const wf = waterfall(-7.2, 3.25, 0.7, 4.2, '#bfe3f7', '#ffffff');
  b.flow(wf.flow);
  wf.flow.speed = [0, 0.35];
  b.place(wf.mesh, wf.mesh.position.x, wf.mesh.position.y, wf.mesh.position.z, wf.mesh.rotation.y);
  bridge(k, -6.3, 2.25, -0.8, 1.2, '#b98a5c', '#7a5230');
  for (const [x, z] of [[-3.9, 0.6], [-4.4, 2.4], [-6.2, 0.2]] as const) iceSpike(k, x, z, 0.7);
  const pingu: THREE.Object3D[] = [];
  for (const [x, z, r] of [[-4.6, 0.8, 0.4], [-5.5, 1.9, -0.3], [-5.9, 0.7, 0.9]] as const) {
    const p = penguin();
    pingu.push(b.place(p.obj, x, 0.06, z, r, 0.9, { sound: 'dier' }));
  }

  // Dorpje met besneeuwde daken en lichtjes rechts
  const village: [number, number, number, number, string, string][] = [
    [5.2, -2.0, -0.5, 0.85, '#f3e3c6', '#c4553b'],
    [6.4, -0.2, -1.1, 0.75, '#e6eef7', '#3d7a8c'],
    [5.6, 1.9, -1.4, 0.7, '#f7ead8', '#7d4a8c']
  ];
  for (const [x, z, r, s, wall, roof] of village) { house(k, x, z, r, s, wall, roof, { snow: '#ffffff', window: '#ffd97a' }); b.reserve(x, z, 1.1); }
  pole(k, 4.3, -1.0, 1.4); pole(k, 4.6, 0.9, 1.4);
  fairyLights(k, [4.3, 1.4, -1.0], [4.6, 1.4, 0.9], LIGHTS, 8);
  fairyLights(k, [4.6, 1.4, 0.9], [4.9, 1.2, 2.8], LIGHTS, 8);
  pole(k, 4.9, 2.8, 1.2);
  b.reserve(4.4, 0, 0.5); b.reserve(4.9, 2.8, 0.4);

  // Lantaarns langs het pad
  for (let i = 0; i < ctx.trail.length; i++) {
    const p = ctx.trail[i];
    const side = p.x < 0 ? -1 : 1;
    const x = p.x + side * 1.25, z = p.z + 0.55;
    lantern(k, x, z, 0.75, '#ffd97a', '#2f3e55');
    b.reserve(x, z, 0.4);
  }

  // Sneeuwman (tikbaar) en een rendier
  const sm = snowman('#e5484d');
  b.place(sm.obj, 3.9, 0, 4.9, -0.4, 0.85, { sound: 'pling' });
  b.reserve(3.9, 4.9, 0.8);
  const rd = deer('#9a6b45');
  b.place(rd.obj, -3.4, 0, -3.6, 0.6, 0.85, { sound: 'dier' });
  b.reserve(-3.4, -3.6, 0.9);

  // Besneeuwde dennen en sneeuwheuveltjes
  for (const p of b.spots(34, { spacing: 0.95, clearance: 1.5 })) {
    if (tallOk(p)) pine(k, p.x, p.z, 0.75 + rnd() * 0.55, rnd() < 0.5 ? '#2f6f57' : '#3d8066', '#ffffff');
    else if (rnd() < 0.75) pine(k, p.x, p.z, 0.45 + rnd() * 0.15, rnd() < 0.5 ? '#2f6f57' : '#3d8066', '#ffffff');
    else iceSpike(k, p.x, p.z, 0.55);
  }
  for (const p of b.spots(10, { spacing: 0.7, clearance: 1.0, seed: 9 })) {
    if (rnd() < 0.5) hill(k, p.x, p.z, 0.22 + rnd() * 0.18, '#ffffff');
    else rock(k, p.x, p.z, 0.7, '#a9bcd3', rnd);
  }

  // Vogeltjes en sneeuw
  const v1 = bird('#ffffff'), v2 = bird('#e5484d');
  b.root.add(v1.obj, v2.obj);
  const snow = particles({ seed: 12, count: 160, color: '#ffffff', size: 0.14, radius: 9, yMin: -1, yMax: 8, kind: 'fall', speed: 0.55, soft: true });
  b.root.add(snow.points);
  b.tick((t, dt) => {
    snow.tick(dt, t);
    orbit(v1.obj, t, { r: 6.8, y: 4.6, speed: 0.3 });
    orbit(v2.obj, t, { r: 5.4, y: 3.9, speed: -0.38, phase: 1.5 });
    flapWings(v1, t, 9); flapWings(v2, t, 11);
    pingu.forEach((p, i) => { p.rotation.z = Math.sin(t * 3 + i * 2) * 0.12; });
  });

  return b.done({
    sky: { top: '#8ec1ee', mid: '#d4e8fa', bottom: '#f4f8ff' },
    fog: { color: '#e3eefa', near: 26, far: 62 },
    hemi: { sky: '#ffffff', ground: '#9fb9d4', intensity: 2.0 },
    sun: { color: '#fff6e6', intensity: 1.45 },
    path: { color: '#dceaf7', edge: '#a8c2dc' },
    stone: { base: '#f4f8fc', rim: '#9fb4cc' },
    finale: fin,
    voice: { base: 659.25, wave: 'sine' }
  });
};
export default build;
