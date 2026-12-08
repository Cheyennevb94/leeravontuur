// Februari: het betoverde kasteel. Een sprookjeskasteel met gouden poort,
// een slotgracht met brug, een tovenaarstoren, rozentuin, fontein,
// gloeiende kristallen, zwevende toverboeken en een eenhoorn.
import * as THREE from 'three';
import { Kit } from '../props/kit';
import { begin, orbit, tallOk } from './common';
import { crystal, mushroom, roundTree, pine } from '../props/nature';
import { bridge, castle, lantern, tower } from '../props/buildings';
import { river, waterFlow, waterfall } from '../props/water';
import { mountain } from '../props/terrain';
import { owl, unicorn } from '../props/creatures';
import { particles } from '../props/sky';
import { fountain, magicBook, roseBush, star, topiary } from '../props/extra';
import { FINALE_SPOT } from '../layout';
import type { ThemeBuilder } from './types';

const build: ThemeBuilder = (ctx) => {
  const b = begin(ctx, { island: { top: '#a3d58c', side: '#8a5a7a', rock: ['#7d5f86', '#5b4466'] }, pebbles: '#f2dff2', clouds: { count: 6, y: 4, color: '#fff2fb' } });
  const { kit: k, rnd } = b;

  // Kasteel (eindmissie) met gouden poort en sleutel
  const fk = new Kit();
  castle(fk, FINALE_SPOT.x, FINALE_SPOT.z - 0.3, 1.0, '#f4e6f7', '#7d2f82', { flag: '#f5c518', window: '#ffe7a3', gate: '#f2c14e', keepH: 2.9 });
  star(fk, FINALE_SPOT.x, 1.15, FINALE_SPOT.z + 1.05, 0.16, ctx.chestOpen ? '#ffd34d' : '#f2c14e');
  const fin = b.place(fk.build('eindmissie'), 0, 0, 0);

  // Toverrivier met waterval links, brug en tovenaarstoren
  const water = b.flow(waterFlow('#8a7ae0', '#e6dcff', { glow: true, speed: [0, -0.3] }));
  const rv: [number, number][] = [[-3.6, -6.4], [-4.6, -3.8], [-5.0, -1.2], [-5.8, 1.4], [-7.0, 3.6]];
  b.place(river(rv, 0.85, water), 0, 0, 0);
  b.reserveLine(rv, 0.85);
  const wf = waterfall(-7.05, 3.65, 0.85, 5, '#8a7ae0', '#f4eeff');
  b.flow(wf.flow);
  b.place(wf.mesh, wf.mesh.position.x, wf.mesh.position.y, wf.mesh.position.z, wf.mesh.rotation.y);
  bridge(k, -4.95, -1.2, -0.1, 1.7, '#c9a0d0', '#7d5f86');
  tower(k, -6.2, -2.3, 1.0, '#e8d8f0', '#5a3fa8', 2.6, { flag: '#f5c518', window: '#ffe7a3' });
  b.reserve(-6.2, -2.3, 0.9);
  mountain(k, 4.8, -5.2, 2.8, '#a58ab8', '#ffffff', rnd);
  b.reserve(4.8, -5.2, 1.9);

  // Kasteeltuin rechts: fontein, rozen, snoeiboompjes
  fountain(k, 5.2, -1.2, 1.0);
  b.reserve(5.2, -1.2, 1.1);
  for (const [x, z] of [[4.1, -2.4], [6.3, -2.3], [4.1, 0.0], [6.3, 0.1]] as const) { topiary(k, x, z, 1.0, '#4f9a45', '#c58be8'); b.reserve(x, z, 0.45); }
  for (const p of b.spots(8, { minR: 4.2, spacing: 0.7, clearance: 1.2, seed: 11 })) roseBush(k, p.x, p.z, 1.0, '#3f8f4e', rnd() < 0.5 ? '#e5484d' : '#ff8ac6');

  // Lantaarns met roze licht langs het pad
  ctx.trail.forEach((p) => {
    const x = p.x + (p.x < 0 ? -1.2 : 1.2), z = p.z + 0.5;
    lantern(k, x, z, 0.75, '#ffc6f0', '#5b4466');
    b.reserve(x, z, 0.4);
  });

  // Bos met paarse en roze bomen, gloeiende paddenstoelen en kristallen
  for (const p of b.spots(22, { spacing: 1.0, clearance: 1.5 })) {
    if (!tallOk(p)) { roseBush(k, p.x, p.z, 0.9, '#3f8f4e', '#ff8ac6'); continue; }
    if (rnd() < 0.35) pine(k, p.x, p.z, 0.8 + rnd() * 0.4, '#3b7a5a');
    else roundTree(k, p.x, p.z, 0.8 + rnd() * 0.3, ['#c58be8', '#ff9ad1', '#8fd18b'][Math.floor(rnd() * 3)], '#6e4426', rnd() < 0.4 ? '#fff2a8' : null);
  }
  for (const p of b.spots(12, { spacing: 0.6, clearance: 1.0, seed: 5 })) {
    if (rnd() < 0.5) mushroom(k, p.x, p.z, 0.8, '#b58cff', '#fffaf0');
    else crystal(k, p.x, p.z, 0.7, rnd() < 0.5 ? '#ff8ac6' : '#b58cff');
  }

  // Eenhoorn en uil (tikbaar), zwevende toverboeken
  const uni = unicorn();
  b.place(uni.obj, 4.4, 0, 3.6, -0.6, 0.9, { sound: 'dier' });
  b.reserve(4.4, 3.6, 0.9);
  const o = owl('#8a6aa8', '#efe0ff');
  b.place(o.obj, -6.2, 3.45, -2.3, 0.4, 0.6, { sound: 'dier' });
  const books: THREE.Object3D[] = [];
  for (let i = 0; i < 3; i++) books.push(b.place(magicBook(['#7d2f82', '#2d5aa8', '#b4441f'][i]), 0, 0, 0, 0, 0.9, { sound: 'pling' }));
  const sparkle = particles({ seed: 14, count: 70, color: '#ffe6ff', size: 0.16, radius: 7.5, yMin: 0.3, yMax: 5, kind: 'float', additive: true, soft: true });
  b.root.add(sparkle.points);
  b.tick((t, dt) => {
    sparkle.tick(dt, t);
    books.forEach((bk, i) => { orbit(bk, t, { r: 2.6 + i * 0.4, cx: FINALE_SPOT.x, cz: FINALE_SPOT.z + 0.4, y: 3.2 + i * 0.45, speed: 0.35 + i * 0.05, phase: i * 2.1, bob: 0.25 }); });
    uni.obj.position.y = Math.abs(Math.sin(t * 1.4)) * 0.08;
    o.obj.rotation.y = 0.4 + Math.sin(t * 0.7) * 0.5;
  });

  return b.done({
    sky: { top: '#c3a0e6', mid: '#f0d2ee', bottom: '#fff0f7' },
    fog: { color: '#f4e2f4', near: 26, far: 60 },
    hemi: { sky: '#fff4ff', ground: '#7d5f86', intensity: 2.0 },
    sun: { color: '#fff0f6', intensity: 1.55 },
    path: { color: '#f6e6f2', edge: '#c49ac4' },
    stone: { base: '#fbf0fb', rim: '#a88ab4' },
    finale: fin,
    voice: { base: 698.46, wave: 'sine' }
  });
};
export default build;
