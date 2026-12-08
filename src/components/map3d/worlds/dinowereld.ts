// November: de dinosauruswereld. Een groene oerjungle met palmen en varens,
// een kleine vulkaan, een rivier met waterval, een langnek die knikt, een
// vrolijke T-rex en vliegende pterosauriërs. Eindmissie: het dino-nest.
import { Kit } from '../props/kit';
import { begin, orbit, tallOk } from './common';
import { bush, fern, palm, rock, roundTree } from '../props/nature';
import { bridge } from '../props/buildings';
import { pond, river, waterFlow, waterfall } from '../props/water';
import { mountain } from '../props/terrain';
import { brachio, egg, flapWings, nest, pterodactyl, rex } from '../props/creatures';
import { particles } from '../props/sky';
import { lilyPad, reeds, volcano } from '../props/extra';
import { FINALE_SPOT } from '../layout';
import type { ThemeBuilder } from './types';

const build: ThemeBuilder = (ctx) => {
  const b = begin(ctx, { island: { top: '#86bd4a', side: '#9a6a3a', rock: ['#7b6450', '#5a4a3d'] }, pebbles: '#d8c79a', clouds: { count: 6, y: 3.8 } });
  const { kit: k, rnd } = b;

  // Vulkaan en rotsen linksachter
  const vh = volcano(k, -5.0, -4.3, 3.0, '#6f5a4a', '#ff8a3a', rnd);
  mountain(k, -3.3, -6.0, 2.2, '#7b8a4a', null, rnd);
  b.reserve(-5.0, -4.3, 2.2); b.reserve(-3.3, -6.0, 1.4);
  const smoke = particles({ seed: 31, count: 20, color: '#e6e0d8', size: 0.5, radius: 0.45, yMin: vh, yMax: vh + 3, kind: 'rise', speed: 0.45, soft: true });
  smoke.points.position.set(-5.0, 0, -4.3);
  b.root.add(smoke.points);

  // Rivier rechts met waterval en brug, vijver met waterlelies links
  const water = b.flow(waterFlow('#4fb3c8', '#c8f1ff', { speed: [0, -0.35] }));
  const rv: [number, number][] = [[3.4, -6.5], [4.4, -3.8], [5.6, -1.4], [6.2, 1.2], [7.05, 3.3]];
  b.place(river(rv, 0.9, water), 0, 0, 0);
  b.reserveLine(rv, 0.85);
  const wf = waterfall(7.1, 3.35, 0.9, 5, '#4fb3c8', '#e6faff');
  b.flow(wf.flow);
  b.place(wf.mesh, wf.mesh.position.x, wf.mesh.position.y, wf.mesh.position.z, wf.mesh.rotation.y);
  bridge(k, 5.55, -1.35, 0.45, 1.7, '#8a6a3c', '#5a4026');
  const pw = b.flow(waterFlow('#5cb9c9', '#d6f6ff', { speed: [0.02, 0.02], repeat: [2, 2] }));
  b.place(pond(-5.3, 1.6, 1.3, pw, 1.2), -5.3, 0.05, 1.6);
  b.reserve(-5.3, 1.6, 1.8);
  for (const [x, z] of [[-5.7, 1.3], [-4.9, 2.0], [-5.4, 2.1]] as const) lilyPad(k, x, z, 1, rnd() < 0.5 ? '#ffb3c7' : '#ffffff');
  for (const [x, z] of [[-6.6, 1.2], [-4.0, 1.0], [-6.2, 2.6]] as const) reeds(k, x, z, 0.9);

  // Eindmissie: groot nest met drie eieren
  const fk = new Kit();
  nest(fk, FINALE_SPOT.x, FINALE_SPOT.z, 2.0, '#a7773f');
  fk.at([0, 0.2, 0], 0, 1, () => {
    egg(fk, FINALE_SPOT.x - 0.45, FINALE_SPOT.z + 0.2, 1.3, '#f3ead0', '#5b7a1f');
    egg(fk, FINALE_SPOT.x + 0.45, FINALE_SPOT.z + 0.15, 1.2, '#cfe0a8', '#8a5a00');
    egg(fk, FINALE_SPOT.x, FINALE_SPOT.z - 0.35, 1.4, ctx.chestOpen ? '#ffd34d' : '#f6d68a', '#b4441f');
  });
  for (const sx of [-1.8, 1.8]) palm(fk, FINALE_SPOT.x + sx, FINALE_SPOT.z - 0.2, 1.0, sx > 0 ? 0.4 : 2.6);
  for (const sx of [-1.2, 1.2]) fern(fk, FINALE_SPOT.x + sx, FINALE_SPOT.z + 0.9, 1.0, '#4f9a45');
  const fin = b.place(fk.build('eindmissie'), 0, 0, 0);

  // Dinosaurussen (tikbaar)
  const br = brachio();
  b.place(br.obj, 4.6, 0, 1.5, -0.9, 0.95, { sound: 'dier' });
  b.reserve(4.6, 1.5, 1.6);
  const tr = rex();
  b.place(tr.obj, -5.0, 0, -1.4, 0.8, 0.95, { sound: 'dier' });
  b.reserve(-5.0, -1.4, 1.0);
  const baby = rex('#7fc6a4', '#e6f6d8');
  b.place(baby.obj, 4.0, 0, 4.7, -0.6, 0.55, { sound: 'dier' });
  b.reserve(4.0, 4.7, 0.7);

  // Jungle
  for (const p of b.spots(26, { spacing: 1.0, clearance: 1.5 })) {
    if (!tallOk(p)) { fern(k, p.x, p.z, 1.0, rnd() < 0.5 ? '#4f9a45' : '#5fae4e'); continue; }
    const r = rnd();
    if (r < 0.55) palm(k, p.x, p.z, 0.75 + rnd() * 0.4, rnd() * 6, rnd() < 0.5 ? '#3f9b4b' : '#4fae55');
    else roundTree(k, p.x, p.z, 0.85 + rnd() * 0.3, '#4f9a45', '#6b4423');
  }
  for (const p of b.spots(14, { spacing: 0.6, clearance: 1.0, seed: 3 })) {
    const r = rnd();
    if (r < 0.45) fern(k, p.x, p.z, 0.8 + rnd() * 0.4, '#3f8f3f');
    else if (r < 0.75) bush(k, p.x, p.z, 0.8, '#5fae4e', '#ffcf5a');
    else rock(k, p.x, p.z, 0.8, '#8d8070', rnd);
  }

  const p1 = pterodactyl(), p2 = pterodactyl('#d98a4a');
  b.root.add(p1.obj, p2.obj);
  b.tick((t, dt) => {
    smoke.tick(dt, t);
    orbit(p1.obj, t, { r: 7.0, y: 4.6, speed: 0.28, bob: 0.3 });
    orbit(p2.obj, t, { r: 5.6, y: 3.8, speed: -0.34, phase: 1.4 });
    flapWings(p1, t, 5, 0.7); flapWings(p2, t, 6, 0.7);
    br.parts.neck.rotation.x = Math.sin(t * 0.9) * 0.12;
    tr.obj.rotation.z = Math.sin(t * 2) * 0.04;
  });

  return b.done({
    sky: { top: '#a8dcc0', mid: '#dcefcf', bottom: '#f6f0d6' },
    fog: { color: '#e4f0d4', near: 26, far: 60 },
    hemi: { sky: '#ffffff', ground: '#5f7a3a', intensity: 2.1 },
    sun: { color: '#fff1d0', intensity: 1.6 },
    path: { color: '#e8d6a8', edge: '#a88a5a' },
    stone: { base: '#efe7cf', rim: '#8f8268' },
    finale: fin,
    voice: { base: 392, wave: 'triangle' }
  });
};
export default build;
