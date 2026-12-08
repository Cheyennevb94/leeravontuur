// De figuur die over de kaart wandelt.
// Standaard: een eenvoudige Lumi (lantaarnwezentje). Een andere module kan via
// `avatarFactory` een persoonlijke avatar leveren (bv. buildAvatarMesh(look)).
import * as THREE from 'three';
import { Kit } from './props/kit';

/** Hoogte van de avatar op de kaart (wereldeenheden). */
export const AVATAR_HEIGHT = 1.35;

export function placeholderAvatar(): THREE.Group {
  const k = new Kit();
  const body = '#ffc94d', ink = '#3a2c1c';
  k.add(new THREE.CylinderGeometry(0.34, 0.4, 0.62, 12), body, { p: [0, 0.5, 0] });
  k.add(new THREE.SphereGeometry(0.34, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), body, { p: [0, 0.81, 0] });
  k.add(new THREE.SphereGeometry(0.4, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), body, { p: [0, 0.2, 0], s: [1, 0.35, 1] });
  // gezichtje (licht schijnt door)
  k.add(new THREE.CylinderGeometry(0.24, 0.27, 0.42, 12, 1, true, -0.9, 1.8), '#fff8e6', { p: [0, 0.55, 0.11], layer: 'glow' });
  for (const sx of [-0.1, 0.1]) {
    k.add(new THREE.SphereGeometry(0.055, 8, 6), ink, { p: [sx, 0.62, 0.36] });
    k.add(new THREE.SphereGeometry(0.018, 5, 4), '#ffffff', { p: [sx + 0.015, 0.64, 0.405] });
    k.add(new THREE.SphereGeometry(0.04, 6, 4), '#ff9e9e', { p: [sx * 1.9, 0.5, 0.33], s: [1, 0.6, 0.5] });
  }
  k.add(new THREE.TorusGeometry(0.06, 0.016, 4, 10, Math.PI), ink, { p: [0, 0.5, 0.37], r: [0, 0, Math.PI] });
  // hengsel
  k.add(new THREE.TorusGeometry(0.16, 0.035, 5, 14, Math.PI), ink, { p: [0, 1.0, 0] });
  // armpjes en voetjes
  for (const sx of [-1, 1]) {
    k.add(new THREE.CapsuleGeometry(0.05, 0.18, 3, 6), ink, { p: [sx * 0.42, 0.52, 0.02], r: [0, 0, sx * 0.6] });
    k.add(new THREE.SphereGeometry(0.09, 8, 5), ink, { p: [sx * 0.16, 0.06, 0.06], s: [1, 0.6, 1.3] });
  }
  const g = k.build('lumi');
  const wrap = new THREE.Group();
  wrap.name = 'avatar';
  wrap.add(g);
  // zachte lichtkrans
  const halo = new THREE.Mesh(new THREE.CircleGeometry(0.62, 20), new THREE.MeshBasicMaterial({ color: '#fff1b0', transparent: true, opacity: 0.35, depthWrite: false }));
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.04;
  wrap.add(halo);
  return wrap;
}

/** Schaal een (vreemde) avatar naar de kaarthoogte en zet hem met de voeten op de grond. */
export function fitAvatar(obj: THREE.Object3D, height = AVATAR_HEIGHT): THREE.Group {
  const holder = new THREE.Group();
  holder.name = 'avatar-houder';
  holder.add(obj);
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  const h = box.max.y - box.min.y;
  if (Number.isFinite(h) && h > 0.001) {
    const s = height / h;
    obj.scale.multiplyScalar(s);
    obj.updateMatrixWorld(true);
    const b2 = new THREE.Box3().setFromObject(obj);
    obj.position.y -= b2.min.y;
    obj.position.x -= (b2.min.x + b2.max.x) / 2;
    obj.position.z -= (b2.min.z + b2.max.z) / 2;
  }
  return holder;
}
