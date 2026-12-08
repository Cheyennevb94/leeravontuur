// Januari: het ruimteavontuur. Een paarse maan met kraters, een maanbasis
// met koepels, gloeiende kristallen, planeten die rondzweven, een vliegende
// schotel en sterren. Eindmissie: de raket op het lanceerplatform.
import * as THREE from 'three';
import { Kit } from '../props/kit';
import { begin, drift, tallOk } from './common';
import { crystal, rock } from '../props/nature';
import { dome, launchPad, rocket } from '../props/buildings';
import { alien, planet } from '../props/creatures';
import { particles, starDome } from '../props/sky';
import { crater, dish, fairyLights, pole, star, ufo } from '../props/extra';
import { FINALE_SPOT } from '../layout';
import type { ThemeBuilder } from './types';

const build: ThemeBuilder = (ctx) => {
  const b = begin(ctx, { island: { top: '#cfc8ee', side: '#6f66a8', rock: ['#544b8a', '#3c3470'], lip: '#e4defa' }, pebbles: '#f4f2ff', floating: 7 });
  const { kit: k, rnd } = b;

  b.root.add(starDome(41, 420, 55, '#ffffff', 0.5));

  // Eindmissie: raket op het lanceerplatform
  const fk = new Kit();
  launchPad(fk, FINALE_SPOT.x, FINALE_SPOT.z);
  fk.at([FINALE_SPOT.x, 0.22, FINALE_SPOT.z], 0, 1, () => rocket(fk, 1.05, '#f4f4f8', '#e5484d', '#6cc7ff'));
  for (const sx of [-1.7, 1.7]) star(fk, FINALE_SPOT.x + sx, 0.9, FINALE_SPOT.z + 0.6, 0.28, '#ffd34d');
  const fin = b.place(fk.build('eindmissie'), 0, 0, 0);
  const exhaust = particles({ seed: 2, count: ctx.chestOpen ? 40 : 14, color: ctx.chestOpen ? '#ffb03a' : '#e6e0ff', size: 0.35, radius: 0.35, yMin: 0.3, yMax: 1.6, kind: 'rise', speed: 0.6, additive: ctx.chestOpen, soft: true });
  exhaust.points.position.set(FINALE_SPOT.x, 0, FINALE_SPOT.z);
  b.root.add(exhaust.points);

  // Maanbasis links (koepels, schotel, lichtjes)
  dome(k, -5.0, -2.6, 1.15, '#9fe3ff', '#d7d9e4');
  dome(k, -5.8, -0.2, 0.75, '#ffc6f0', '#d7d9e4');
  dome(k, -3.8, -4.5, 0.85, '#b5f5c9', '#d7d9e4');
  b.reserve(-5.0, -2.6, 1.5); b.reserve(-5.8, -0.2, 1.0); b.reserve(-3.8, -4.5, 1.1);
  dish(k, -6.3, -2.0, 0.8, 1.0);
  b.reserve(-6.3, -2.0, 0.6);
  k.add(new THREE.BoxGeometry(0.35, 0.3, 1.5), '#c4c8d6', { p: [-5.4, 0.15, -1.4], r: [0, 0.35, 0] });
  pole(k, -4.2, -0.9, 1.3, '#9aa3b5'); pole(k, -3.9, 1.0, 1.3, '#9aa3b5');
  fairyLights(k, [-4.2, 1.3, -0.9], [-3.9, 1.3, 1.0], ['#ffd34d', '#ff7ab6', '#7ae0ff'], 8);
  b.reserve(-4.05, 0, 1.0);

  // Kraters en kristallen rechts
  for (const [x, z, r] of [[5.0, -1.8, 1.0], [5.8, 1.6, 0.7], [3.9, -4.6, 0.8], [-1.6, 5.9, 0.6]] as const) { crater(k, x, z, r, '#b3abdc', '#8e86c4'); b.reserve(x, z, r + 0.3); }
  for (const p of b.spots(22, { spacing: 0.9, clearance: 1.4 })) {
    const r = rnd();
    if (r < 0.45 && tallOk(p)) crystal(k, p.x, p.z, 0.8 + rnd() * 0.6, ['#7ae0ff', '#ff7ab6', '#b58cff', '#7affc1'][Math.floor(rnd() * 4)]);
    else if (r < 0.7) rock(k, p.x, p.z, 0.6 + rnd() * 0.6, '#8e86c4', rnd);
    else crater(k, p.x, p.z, 0.35 + rnd() * 0.25, '#b3abdc', '#8e86c4');
  }

  // Ruimtevriendjes (tikbaar)
  const al: THREE.Object3D[] = [];
  for (const [x, z, c] of [[4.6, 3.9, '#8fe07a'], [5.6, -3.4, '#ffb3e6'], [-4.6, 3.2, '#7ae0ff']] as const) {
    al.push(b.place(alien(c).obj, x, 0, z, -0.3, 0.9, { sound: 'pling' }));
    b.reserve(x, z, 0.6);
  }

  // Planeten en een vliegende schotel
  const p1 = planet(1.2, '#ffb36b', '#f6d6a8', '#e58a4a');
  const p2 = planet(0.7, '#7ad0ff', null, '#4fa3e0');
  const p3 = planet(0.45, '#ff8ab6', '#ffd1e6');
  p1.position.set(-8.5, 6, -9); p2.position.set(9, 4.5, -6); p3.position.set(-9.5, 2.5, 3);
  b.root.add(p1, p2, p3);
  const saucer = ufo();
  b.place(saucer, 0, 4, 0, 0, 0.8, { sound: 'woesj' });
  const tw = particles({ seed: 8, count: 60, color: '#fff7c2', size: 0.18, radius: 9, yMin: 0.5, yMax: 7, kind: 'twinkle', additive: true });
  b.root.add(tw.points);
  b.tick((t, dt) => {
    tw.tick(dt, t);
    exhaust.tick(dt, t);
    p1.rotation.y += dt * 0.2; p2.rotation.y -= dt * 0.35;
    p3.position.y = 2.5 + Math.sin(t * 0.6) * 0.4;
    drift(saucer, t, { r: 7.4, y: 3.8, speed: 0.22, bob: 0.3 });
    saucer.rotation.y = t * 1.5;
    al.forEach((a, i) => { a.position.y = Math.abs(Math.sin(t * 2.2 + i * 1.3)) * 0.12; });
  });

  return b.done({
    sky: { top: '#15123d', mid: '#33297a', bottom: '#6a58b8' },
    fog: { color: '#2e2766', near: 30, far: 75 },
    hemi: { sky: '#e0dcff', ground: '#463d86', intensity: 2.0 },
    sun: { color: '#ffffff', intensity: 1.5 },
    path: { color: '#efecff', edge: '#a69ed8' },
    stone: { base: '#f4f2ff', rim: '#8e86c4' },
    finale: fin,
    voice: { base: 587.33, wave: 'square' }
  });
};
export default build;
