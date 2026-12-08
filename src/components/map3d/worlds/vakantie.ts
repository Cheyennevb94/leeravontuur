// Augustus: het vakantieavontuur. Een camping met tentjes, een kampvuur,
// een caravan, een ijskraam, een meer met bootje en steiger, zonnebloemen,
// fietsen en een luchtballon. Eindmissie: rugzak klaar voor de school.
import { Kit } from '../props/kit';
import { begin, drift, orbit, tallOk } from './common';
import { bush, flower, pine, roundTree, sunflower } from '../props/nature';
import { balloonParts, campfire, caravan, fence, flame, kiosk, school, tent } from '../props/buildings';
import { pond, river, waterFlow, waterfall } from '../props/water';
import { mountain } from '../props/terrain';
import { bird, flapWings } from '../props/creatures';
import { particles } from '../props/sky';
import { backpack, bicycle, fairyLights, pier, pole, sailboat } from '../props/extra';
import { FINALE_SPOT } from '../layout';
import type { ThemeBuilder } from './types';

const build: ThemeBuilder = (ctx) => {
  const b = begin(ctx, { island: { top: '#98cf68', side: '#a0683a', rock: ['#7d6a58', '#5f5146'] }, pebbles: '#f3e3c3', clouds: { count: 6, y: 4.2, color: '#fff6ee' } });
  const { kit: k, rnd } = b;

  // Eindmissie: de school met een rugzak klaar voor het nieuwe jaar
  const fk = new Kit();
  school(fk, FINALE_SPOT.x, FINALE_SPOT.z - 0.4, 1.1);
  backpack(fk, FINALE_SPOT.x + 1.6, FINALE_SPOT.z + 0.9, -0.4, 0.9, ctx.chestOpen ? '#4fb06a' : '#e5484d');
  for (const sx of [-2.0, 2.0]) roundTree(fk, FINALE_SPOT.x + sx, FINALE_SPOT.z - 0.6, 0.9, '#5fae4e', '#7a4b2a', '#e5484d');
  const fin = b.place(fk.build('eindmissie'), 0, 0, 0);

  // Meer links met steiger, bootje en een beekje met waterval
  const lake = b.flow(waterFlow('#4fb3d8', '#d4f2ff', { speed: [0.02, 0.02], repeat: [2, 2] }));
  b.place(pond(-5.0, 0.6, 1.6, lake, 1.2), -5.0, 0.05, 0.6);
  b.reserve(-5.0, 0.6, 2.1);
  pier(k, -3.9, 0.6, Math.PI, 1.4);
  const boat = sailboat('#ffffff', '#f28c28');
  b.place(boat, -5.4, 0.08, 0.9, 0.4, 0.8, { sound: 'woesj' });
  const brook = b.flow(waterFlow('#5cbde0', '#e0f7ff', { speed: [0, -0.3] }));
  const bl: [number, number][] = [[-6.4, 1.4], [-6.9, 2.4], [-7.2, 3.2]];
  b.place(river(bl, 0.6, brook), 0, 0, 0);
  const wf = waterfall(-7.25, 3.25, 0.6, 4.2, '#5cbde0', '#ffffff');
  b.flow(wf.flow);
  b.place(wf.mesh, wf.mesh.position.x, wf.mesh.position.y, wf.mesh.position.z, wf.mesh.rotation.y);
  mountain(k, -4.6, -5.0, 2.8, '#7fa068', '#ffffff', rnd);
  b.reserve(-4.6, -5.0, 2.0);

  // Camping rechts: tentjes, kampvuur, caravan, ijskraam, lichtjes
  tent(k, 4.6, -2.6, -0.5, 1.0, '#f28c28', '#ffd34d');
  tent(k, 6.2, -1.2, -1.0, 0.9, '#3a8fd9', '#ffffff');
  tent(k, 4.4, 0.2, -0.3, 0.85, '#4fb06a', '#ffffff');
  caravan(k, 5.2, -4.6, -0.3, '#8fd3c7');
  campfire(k, 5.4, -0.9, 0.9);
  for (const [x, z, r] of [[4.6, -2.6, 0.9], [6.2, -1.2, 0.8], [4.4, 0.2, 0.8], [5.2, -4.6, 1.1], [5.4, -0.9, 0.6]] as const) b.reserve(x, z, r);
  const fire = b.place(flame(), 5.4, 0.05, -0.9, 0, 0.9);
  pole(k, 3.7, -1.5, 1.5); pole(k, 6.8, 0.6, 1.5);
  fairyLights(k, [3.7, 1.5, -1.5], [6.8, 1.5, 0.6], ['#ffd34d', '#ff7a7a', '#8fe3ff'], 12);
  b.reserve(3.7, -1.5, 0.4); b.reserve(6.8, 0.6, 0.4);
  kiosk(k, 4.6, 3.4, -0.6, '#ff8ac6', '#ffffff');
  b.reserve(4.6, 3.4, 0.9);
  bicycle(k, 3.7, 4.6, 0.4, '#3a8fd9');
  bicycle(k, -4.2, 4.4, -0.5, '#e5484d');
  b.reserve(3.7, 4.6, 0.5); b.reserve(-4.2, 4.4, 0.5);

  // Zonnebloemenveldje met hekje
  for (let i = 0; i < 9; i++) sunflower(k, -5.8 + (i % 3) * 0.45, -2.6 + Math.floor(i / 3) * 0.45, 0.85 + rnd() * 0.2);
  fence(k, -6.3, -1.4, -4.6, -1.4);
  b.reserve(-5.4, -2.2, 1.3);

  for (const p of b.spots(20, { spacing: 1.0, clearance: 1.5 })) {
    if (!tallOk(p)) { bush(k, p.x, p.z, 0.85, '#5fae4e', rnd() < 0.5 ? '#ffd34d' : '#ff8ac6'); continue; }
    if (rnd() < 0.3) pine(k, p.x, p.z, 0.8 + rnd() * 0.4, '#3b8f55');
    else roundTree(k, p.x, p.z, 0.8 + rnd() * 0.3, rnd() < 0.5 ? '#5fae4e' : '#7cc15a', '#7a4b2a', rnd() < 0.3 ? '#f28c28' : null);
  }
  for (const p of b.spots(16, { spacing: 0.5, clearance: 0.95, seed: 4 })) flower(k, p.x, p.z, 1.1, ['#ff8ac6', '#ffd34d', '#ffffff', '#c58be8'][Math.floor(rnd() * 4)]);

  // Luchtballon, vogels en vlinders
  const bk = new Kit();
  balloonParts(bk, '#f28c28', '#ffffff');
  const hb = bk.build('luchtballon');
  b.place(hb, 0, 0, 0, 0, 0.9, { sound: 'woesj' });
  const v1 = bird('#ffffff'), v2 = bird('#3a8fd9');
  b.root.add(v1.obj, v2.obj);
  const fl = particles({ seed: 19, count: 30, color: '#ffd1e6', size: 0.16, radius: 6.5, yMin: 0.3, yMax: 2.2, kind: 'float', soft: true });
  b.root.add(fl.points);
  const sparks = particles({ seed: 23, count: 14, color: '#ffb03a', size: 0.12, radius: 0.3, yMin: 0.4, yMax: 2.0, kind: 'rise', speed: 0.8, additive: true });
  sparks.points.position.set(5.4, 0, -0.9);
  b.root.add(sparks.points);
  b.tick((t, dt) => {
    fl.tick(dt, t); sparks.tick(dt, t);
    drift(hb, t, { r: 8.8, y: 3.6, speed: 0.1, bob: 0.4 });
    hb.rotation.y = 0;
    orbit(v1.obj, t, { r: 6.4, y: 4.3, speed: 0.33 });
    orbit(v2.obj, t, { r: 5.2, y: 3.7, speed: -0.4, phase: 2 });
    flapWings(v1, t, 9); flapWings(v2, t, 10);
    const s = 0.9 + Math.sin(t * 11) * 0.08; fire.scale.set(s, s + Math.sin(t * 7) * 0.1, s);
    boat.rotation.z = Math.sin(t * 1.3) * 0.05;
  });

  return b.done({
    sky: { top: '#ffb98a', mid: '#ffe0c2', bottom: '#fff7ee' },
    fog: { color: '#ffeedd', near: 26, far: 60 },
    hemi: { sky: '#fff4e8', ground: '#6a8f4e', intensity: 2.1 },
    sun: { color: '#ffe6c8', intensity: 1.65 },
    path: { color: '#f3e0bc', edge: '#bf9d6c' },
    stone: { base: '#fbf1e2', rim: '#a8875e' },
    finale: fin,
    voice: { base: 466.16, wave: 'triangle' }
  });
};
export default build;
