// September: het magische leerbos. Dennen, paddenstoelen, een rivier met brug,
// een waterval over de rand, vuurvliegjes en de wijze uil in de grote boom.
import { Kit } from '../props/kit';
import { begin, orbit, tallOk } from './common';
import { bigTree, bush, fern, flower, mushroom, pine, rock, roundTree } from '../props/nature';
import { bridge, chest, house, lantern } from '../props/buildings';
import { river, waterFlow, waterfall } from '../props/water';
import { mountain } from '../props/terrain';
import { deer, owl, bird, flapWings } from '../props/creatures';
import { particles } from '../props/sky';
import { FINALE_SPOT } from '../layout';
import type { ThemeBuilder } from './types';

const build: ThemeBuilder = (ctx) => {
  const b = begin(ctx, { island: { top: '#7cc46a', side: '#8a5a33', rock: ['#7d6a58', '#5f5146'] }, pebbles: '#cbbb9a', clouds: { count: 6, y: 3.5 } });
  const { kit: k, rnd } = b;

  // Rivier rechts, met een brug en een waterval over de rand
  const riv: [number, number][] = [[3.6, -6.4], [4.6, -3.6], [5.0, -0.6], [5.6, 2.4], [6.9, 4.1]];
  const flow = b.flow(waterFlow('#5fb6e0', '#bfe8ff', { repeat: [1, 1], speed: [0, -0.35] }));
  b.place(river(riv, 0.95, flow), 0, 0, 0);
  b.reserveLine(riv, 0.9);
  const wf = waterfall(6.95, 4.15, 0.95, 5.5, '#5fb6e0', '#e6f7ff');
  b.flow(wf.flow);
  b.place(wf.mesh, wf.mesh.position.x, wf.mesh.position.y, wf.mesh.position.z, wf.mesh.rotation.y);
  bridge(k, 5.05, -0.6, 0.1, 1.8);
  for (const [x, z] of riv) rock(k, x - 0.6, z + 0.2, 0.6, '#8d8f86', rnd);

  // Bergen achteraan, huisjes en lantaarns
  mountain(k, -5.2, -4.2, 3.2, '#6f8f61', '#f4f1e8', rnd);
  mountain(k, -3.6, -5.6, 2.4, '#7a9b6a', null, rnd);
  b.reserve(-4.6, -4.6, 2.2);
  house(k, -5.6, 0.6, 0.6, 0.9, '#f3e3c6', '#c4553b');
  house(k, 6.0, -1.6, -0.9, 0.75, '#eadbc4', '#3d7a8c');
  b.reserve(-5.6, 0.6, 1.1); b.reserve(6.0, -1.6, 1.0);
  for (const [x, z] of [[-4.4, 1.6], [3.9, 0.9], [-1.4, -3.6], [1.4, -3.6]]) { lantern(k, x, z, 0.8); b.reserve(x, z, 0.4); }

  // Eindmissie: de wijze boom met de uil
  const fk = new Kit();
  bigTree(fk, FINALE_SPOT.x, FINALE_SPOT.z - 0.4, 0.95, '#3f8f4e');
  chest(fk, FINALE_SPOT.x + 1.3, FINALE_SPOT.z + 0.9, -0.4, 0.8, ctx.chestOpen);
  const o = owl();
  b.place(o.obj, FINALE_SPOT.x + 0.85, 2.55, FINALE_SPOT.z - 0.1, 0, 0.9, { sound: 'dier' });
  const fin = b.place(fk.build('eindmissie'), 0, 0, 0);

  // Bos: veel bomen in vrije plekken
  for (const p of b.spots(28, { spacing: 1.0, clearance: 1.5 })) {
    const r = rnd();
    if (!tallOk(p)) bush(k, p.x, p.z, 0.9 + rnd() * 0.3, rnd() < 0.5 ? '#4f9a45' : '#6fb04f', rnd() < 0.5 ? '#f7a8c8' : '#ffffff');
    else if (r < 0.55) pine(k, p.x, p.z, 0.8 + rnd() * 0.5, rnd() < 0.5 ? '#2f7d4a' : '#3b8f55');
    else roundTree(k, p.x, p.z, 0.75 + rnd() * 0.35, rnd() < 0.5 ? '#5fae4e' : '#e3a73b', '#7a4b2a', rnd() < 0.3 ? '#e2493b' : null);
  }
  for (const p of b.spots(14, { spacing: 0.5, clearance: 0.9, seed: 4 })) {
    const r = rnd();
    if (r < 0.35) mushroom(k, p.x, p.z, 0.7 + rnd() * 0.5);
    else if (r < 0.6) fern(k, p.x, p.z, 0.7, '#4f9a45');
    else if (r < 0.8) bush(k, p.x, p.z, 0.8, '#4f9a45', '#f7a8c8');
    else flower(k, p.x, p.z, 1, rnd() < 0.5 ? '#f7a8c8' : '#ffffff');
  }

  const hert = deer();
  b.place(hert.obj, -3.6, 0, 3.2, 0.7, 0.8, { sound: 'dier' });
  const v1 = bird('#f4f1e8'), v2 = bird('#ffd7a8');
  b.root.add(v1.obj, v2.obj);
  b.tick((t) => {
    orbit(v1.obj, t, { r: 6.5, y: 4.2, speed: 0.35 });
    orbit(v2.obj, t, { r: 5.2, y: 3.6, speed: -0.42, phase: 2 });
    flapWings(v1, t, 9); flapWings(v2, t, 10);
    o.obj.rotation.y = Math.sin(t * 0.6) * 0.5;
  });
  const ff = particles({ seed: 3, count: 40, color: '#fff39a', size: 0.16, radius: 6.5, yMin: 0.4, yMax: 2.6, kind: 'float', additive: true, soft: true });
  b.root.add(ff.points);
  b.tick((t, dt) => ff.tick(dt, t));

  return b.done({
    sky: { top: '#8fd3ee', mid: '#cdeccf', bottom: '#fff3cf' },
    fog: { color: '#e6f4dc', near: 26, far: 60 },
    hemi: { sky: '#ffffff', ground: '#6a8f4e', intensity: 2.1 },
    sun: { color: '#fff1d6', intensity: 1.6 },
    path: { color: '#ead6ad', edge: '#b99b6c' },
    stone: { base: '#e9e4d8', rim: '#9a9488' },
    finale: fin,
    voice: { base: 523.25, wave: 'sine' }
  });
};
export default build;
