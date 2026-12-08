// Juli: het zomerse schateiland. Een zandeiland in een glinsterende zee met
// palmen, een vuurtoren, een steiger, een piratenschip dat rondvaart,
// krabben, een papegaai en zandkastelen. Eindmissie: graaf de schat op.
import * as THREE from 'three';
import { Kit } from '../props/kit';
import { begin, orbit, tallOk } from './common';
import { bush, palm, rock } from '../props/nature';
import { chest, hut, lighthouse, ship, signpost } from '../props/buildings';
import { river, sea, waterFlow } from '../props/water';
import { hill } from '../props/terrain';
import { bird, crab, flapWings, parrot, turtle } from '../props/creatures';
import { particles } from '../props/sky';
import { pier, sailboat, sandcastle, shovel, starfish, xMark } from '../props/extra';
import { FINALE_SPOT } from '../layout';
import type { ThemeBuilder } from './types';

const build: ThemeBuilder = (ctx) => {
  const b = begin(ctx, { island: { top: '#9fcf6a', side: '#f2d99c', rock: ['#c9a46a', '#a8844f'], style: 'sea', lip: '#e9cf8e' }, pebbles: '#fff6df', clouds: { count: 5, y: 4.4 } });
  const { kit: k, rnd } = b;

  // Zee rondom (golfjes bewegen)
  const water = b.flow(waterFlow('#2cb5c4', '#c6f6f2', { speed: [0.03, 0.02], repeat: [10, 10] }));
  b.place(sea(34, water), 0, -0.55, 0);
  const shore = b.flow(waterFlow('#7fd8d8', '#ffffff', { speed: [0.05, 0], repeat: [12, 1], opacity: 0.8 }));
  const ring: [number, number][] = [];
  for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2; ring.push([Math.cos(a) * 9.5, Math.sin(a) * 9.5]); }
  const surf = river(ring, 0.6, shore);
  b.place(surf, 0, -0.52, 0);

  // Eindmissie: schatkist op de X, met schep en kaartpaal
  const fk = new Kit();
  fk.add(new THREE.CylinderGeometry(1.6, 1.9, 0.18, 12), '#f2d99c', { p: [FINALE_SPOT.x, 0.09, FINALE_SPOT.z] });
  xMark(fk, FINALE_SPOT.x, FINALE_SPOT.z + 0.2, 1.6, '#c4553b');
  chest(fk, FINALE_SPOT.x, FINALE_SPOT.z, 0, 1.5, ctx.chestOpen);
  shovel(fk, FINALE_SPOT.x + 1.3, FINALE_SPOT.z + 0.4, -0.5);
  signpost(fk, FINALE_SPOT.x - 1.4, FINALE_SPOT.z + 0.2, 0.3);
  for (const sx of [-2.2, 2.2]) palm(fk, FINALE_SPOT.x + sx, FINALE_SPOT.z - 0.4, 1.15, sx > 0 ? 0.4 : 2.6);
  const fin = b.place(fk.build('eindmissie'), 0, 0, 0);
  if (ctx.chestOpen) {
    const glint = particles({ seed: 3, count: 40, color: '#ffe48a', size: 0.2, radius: 1.2, yMin: 0.8, yMax: 3, kind: 'twinkle', additive: true });
    glint.points.position.set(FINALE_SPOT.x, 0, FINALE_SPOT.z);
    b.root.add(glint.points);
    b.tick((t, dt) => glint.tick(dt, t));
  }

  // Vuurtoren rechtsachter, hutjes en een steiger in zee links
  lighthouse(k, 5.4, -4.2, 1.15);
  b.reserve(5.4, -4.2, 1.0);
  hut(k, -5.4, -2.6, 0.5, 1.0);
  hut(k, -6.2, -0.6, 1.4, 0.8, '#b98a4e');
  b.reserve(-5.4, -2.6, 1.0); b.reserve(-6.2, -0.6, 0.8);
  pier(k, 6.8, 1.0, 0.0, 3.4);
  b.reserve(7.2, 1.0, 1.0);
  const lagoonFlow = b.flow(waterFlow('#4fc8d0', '#e0ffff', { speed: [0.02, 0.01], repeat: [2, 2] }));
  const lagoon: [number, number][] = [[-4.2, 2.0], [-5.4, 3.0], [-6.6, 3.6], [-7.6, 4.0]];
  b.place(river(lagoon, 1.0, lagoonFlow), 0, 0, 0);
  b.reserveLine(lagoon, 0.9);

  // Palmen, zandkastelen, zeesterren
  for (const p of b.spots(20, { spacing: 1.1, clearance: 1.5 })) {
    if (tallOk(p)) palm(k, p.x, p.z, 0.85 + rnd() * 0.4, rnd() * 6, rnd() < 0.5 ? '#3f9b4b' : '#4fae55');
    else bush(k, p.x, p.z, 0.8, '#5fae4e', '#ff8ac6');
  }
  for (const p of b.spots(14, { spacing: 0.6, clearance: 0.95, seed: 9 })) {
    const r = rnd();
    if (r < 0.3) starfish(k, p.x, p.z, 1.1, rnd() < 0.5 ? '#f28c28' : '#ff7a8a');
    else if (r < 0.5) sandcastle(k, p.x, p.z, 0.8);
    else if (r < 0.75) rock(k, p.x, p.z, 0.7, '#c9b08a', rnd);
    else hill(k, p.x, p.z, 0.35, '#f2d99c');
  }

  // Dieren en schepen
  const cr: THREE.Object3D[] = [];
  for (const [x, z] of [[3.8, 4.8], [-3.2, 5.6], [4.8, 2.4]] as const) { cr.push(b.place(crab().obj, x, 0, z, 0, 1.0, { sound: 'pling' })); b.reserve(x, z, 0.5); }
  const pg = parrot();
  b.place(pg.obj, -5.4, 1.55, -2.6, 0.4, 1.4, { sound: 'dier' });
  const tu = turtle();
  b.place(tu.obj, 0, -0.45, 0, 0, 0.9, { sound: 'dier' });
  const sk = new Kit();
  ship(sk, 1.2, '#8a4f2a', '#fffaf0', '#2b2b2b');
  const pirate = sk.build('piratenschip');
  b.place(pirate, 0, -0.55, 0, 0, 1, { sound: 'woesj' });
  const boat = sailboat();
  b.place(boat, 0, -0.55, 0, 0, 1.1, { sound: 'woesj' });
  const g1 = bird('#ffffff'), g2 = bird('#ffffff');
  b.root.add(g1.obj, g2.obj);
  b.tick((t) => {
    orbit(pirate, t, { r: 12.5, y: -0.4, speed: 0.06, bob: 0.08 });
    pirate.rotation.y += Math.PI / 2;
    orbit(boat, t, { r: 10.6, y: -0.45, speed: -0.09, phase: 2, bob: 0.06 });
    boat.rotation.y += Math.PI / 2;
    orbit(tu.obj, t, { r: 9.0, y: -0.48, speed: 0.12, phase: 4, bob: 0.03 });
    orbit(g1.obj, t, { r: 6.8, y: 4.4, speed: 0.3 });
    orbit(g2.obj, t, { r: 7.4, y: 4.7, speed: 0.3, phase: 0.3 });
    flapWings(g1, t, 7); flapWings(g2, t, 7.5);
    cr.forEach((c, i) => { c.userData.x0 ??= c.position.x; c.position.x = c.userData.x0 + Math.sin(t * 0.9 + i) * 0.3; });
    pg.obj.rotation.y = 0.4 + Math.sin(t * 1.1) * 0.4;
  });

  return b.done({
    sky: { top: '#5cc6e8', mid: '#bfeef2', bottom: '#fff5d6' },
    fog: { color: '#d8f3f2', near: 30, far: 70 },
    hemi: { sky: '#ffffff', ground: '#c9a46a', intensity: 2.0 },
    sun: { color: '#fff4d0', intensity: 1.7 },
    path: { color: '#fff1cc', edge: '#d9bb7f' },
    stone: { base: '#fff8e6', rim: '#c9a46a' },
    finale: fin,
    voice: { base: 587.33, wave: 'triangle' }
  });
};
export default build;
