// Camera-instellingen voor de 3D-kaart: het hele eiland past altijd in beeld,
// ook op een smalle gsm. Apart bestand zodat tests de schermposities kunnen
// narekenen (Three.js werkt ook zonder WebGL).
import * as THREE from 'three';
import { declutterLabels, FINALE_SPOT, ISLAND_RADIUS, type Pt } from './layout';

export const FOV = 36;
/** Hoek vanaf de verticale as: schuin van boven, zoals een isometrisch eiland. */
export const POLAR = 0.98;
export const AZIMUTH = 0;
/** Hoogte waarop het weeklabel hangt (boven de leerlocatie). */
export const LABEL_Y = 1.25;
/** Labelmaat in pixels (moet overeenkomen met .adv-3d-label in de CSS). */
export const LABEL_W = 92;
export const LABEL_H = 34;
export const FINALE_LABEL_W = 112;

/** Afstand zodat het eiland (en wat erop staat) volledig in beeld past. */
export function fitDistance(aspect: number): number {
  const half = THREE.MathUtils.degToRad(FOV / 2);
  const R = ISLAND_RADIUS + 0.6;
  const vertical = (R * Math.cos(POLAR) + 2.6) / Math.tan(half);
  const horizontal = R / (Math.tan(half) * Math.max(0.3, aspect));
  return Math.max(vertical, horizontal) * 1.02;
}

/** Waar de camera bij het openen naar kijkt: een beetje richting de huidige week. */
export function focusTarget(p: Pt | undefined): THREE.Vector3 {
  if (!p) return new THREE.Vector3(0, 0, -0.2);
  return new THREE.Vector3(p.x * 0.25, 0, -0.2 + (p.z - 0.4) * 0.3);
}

export function placeCamera(cam: THREE.PerspectiveCamera, target: THREE.Vector3, distance: number, polar = POLAR, azimuth = AZIMUTH) {
  cam.position.set(
    target.x + distance * Math.sin(polar) * Math.sin(azimuth),
    target.y + distance * Math.cos(polar),
    target.z + distance * Math.sin(polar) * Math.cos(azimuth)
  );
  cam.lookAt(target);
  cam.updateMatrixWorld();
}

const v = new THREE.Vector3();
/** Schermpositie (pixels) van een punt in de wereld. */
export function toScreen(cam: THREE.Camera, x: number, y: number, z: number, w: number, h: number): { x: number; y: number; visible: boolean } {
  v.set(x, y, z).project(cam);
  return { x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h, visible: v.z < 1 };
}

/** Bereken waar alle labels komen (gebruikt door de kaart én door de tests). */
export function labelPositions(cam: THREE.Camera, trail: Pt[], weeks: number[], w: number, h: number, withFinale = true) {
  const items = trail.map((p, i) => {
    const s = toScreen(cam, p.x, LABEL_Y, p.z, w, h);
    return { id: String(weeks[i]), x: s.x, y: s.y, w: LABEL_W, h: LABEL_H };
  });
  if (withFinale) {
    const s = toScreen(cam, FINALE_SPOT.x, 3.1, FINALE_SPOT.z, w, h);
    items.push({ id: 'finale', x: s.x, y: s.y, w: FINALE_LABEL_W, h: LABEL_H });
  }
  return { anchors: items, placed: declutterLabels(items, { w, h }) };
}
