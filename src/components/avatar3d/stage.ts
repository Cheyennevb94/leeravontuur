// Gedeelde belichting, camera-kadrering en momentopnames voor de 3D-avatar.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { AvatarLook } from '../../domain/avatar';
import { buildAvatarMesh, disposeAvatarMesh } from './buildAvatar';
import { buildStyledAvatar, frameStyled, type AvatarStyle } from './styled';

export type Framing = 'volledig' | 'portret';

/** Zachte, warme studiobelichting met randlicht. Geeft de op te ruimen objecten terug. */
export interface StageLights { dispose(): void; /** Upgrade dec 2026: belichting voor de toonshading van 'held' (meer contrast, warm randlicht). */ setHero(on: boolean): void }

export function setupLights(scene: THREE.Scene, renderer: THREE.WebGLRenderer): StageLights {
  const hemi = new THREE.HemisphereLight('#fff7ef', '#f1d9ff', 1.25);
  scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff1df', 2.1);
  key.position.set(2.5, 4.5, 5);
  const rim = new THREE.DirectionalLight('#d9e8ff', 2.2);
  rim.position.set(-3.5, 3.5, -4.5);
  const rim2 = new THREE.DirectionalLight('#ffd6ea', 1.3);
  rim2.position.set(4, 2, -3.5);
  const fill = new THREE.DirectionalLight('#ffe3ef', 0.6);
  fill.position.set(-4, 1, 3);
  scene.add(key, rim, rim2, fill);
  // Omgevingslicht voor glans in de ogen (procedureel, geen afbeelding van het net).
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.04).texture;
  scene.environment = env;
  scene.environmentIntensity = 0.45;
  room.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose?.(); (m.material as THREE.Material | undefined)?.dispose?.(); });
  pmrem.dispose();
  return {
    dispose: () => env.dispose(),
    setHero(on) {
      hemi.intensity = on ? 0.8 : 1.25;
      hemi.groundColor.set(on ? '#c9b6e8' : '#f1d9ff');
      key.intensity = on ? 2.7 : 2.1;
      key.position.set(on ? 3.2 : 2.5, on ? 4.2 : 4.5, on ? 3.6 : 5);
      fill.intensity = on ? 0.35 : 0.6;
      rim.intensity = on ? 1.6 : 2.2;
      rim2.intensity = on ? 1.0 : 1.3;
    }
  };
}

/** Camera zo zetten dat het hele figuur (en het huisdier) of enkel hoofd en schouders past. */
export function frameCamera(camera: THREE.PerspectiveCamera, framing: Framing, hasPet: boolean, zoom = 1): THREE.Vector3 {
  const aspect = camera.aspect || 1;
  const target = framing === 'portret' ? new THREE.Vector3(0, 2.15, 0) : new THREE.Vector3(hasPet ? 0.35 : 0, 1.78, 0);
  const h = framing === 'portret' ? 2.15 : 4.5;
  const w = framing === 'portret' ? 2.1 : hasPet ? 3.4 : 2.4;
  const fov = THREE.MathUtils.degToRad(camera.fov);
  const dH = h / 2 / Math.tan(fov / 2);
  const dW = w / 2 / (Math.tan(fov / 2) * aspect);
  const d = Math.max(dH, dW) / zoom;
  camera.position.set(target.x + d * 0.08, target.y + d * 0.12, target.z + d);
  camera.lookAt(target);
  return target;
}

export function prepareRenderer(r: THREE.WebGLRenderer) {
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.NeutralToneMapping;
  r.toneMappingExposure = 1.05;
}

// ---------------------------------------------------------------------------
// Momentopnames: één gedeelde, onzichtbare renderer maakt een PNG van de 3D-avatar.
// Zo staat er op het dashboard of in een spel geen WebGL-canvas open.
// De renderer wordt na 20 s zonder werk opgeruimd.
// ---------------------------------------------------------------------------
let shared: { renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera; lights: StageLights } | null = null;
let idleTimer: ReturnType<typeof setTimeout> | undefined;
const cache = new Map<string, string>();
const MAX_CACHE = 40;

function getShared() {
  if (shared) return shared;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
  prepareRenderer(renderer);
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
  const lights = setupLights(scene, renderer);
  shared = { renderer, scene, camera, lights };
  return shared;
}

function releaseSoon() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    if (!shared) return;
    shared.lights.dispose();
    shared.renderer.dispose();
    shared.renderer.forceContextLoss();
    shared = null;
  }, 20000);
}

/** PNG (data-URL) van het figuur. Gooit een fout als WebGL niet lukt (dan toont de oproeper 2D). */
export function snapshotAvatar(look: AvatarLook, px: number, framing: Framing): string {
  const size = Math.max(32, Math.min(512, Math.round(px)));
  const key = `${framing}|${size}|${JSON.stringify(look)}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const s = getShared();
  s.renderer.setPixelRatio(1);
  s.renderer.setSize(size, size, false);
  s.camera.aspect = 1;
  s.camera.updateProjectionMatrix();
  s.lights.setHero(false);
  const g = buildAvatarMesh(look, { pet: framing === 'volledig', shadow: framing === 'volledig', detail: size < 140 ? 'laag' : 'normaal' });
  s.scene.add(g);
  frameCamera(s.camera, framing, framing === 'volledig' && look.pet !== 'geen', framing === 'volledig' ? 1.15 : 1);
  s.renderer.render(s.scene, s.camera);
  const url = s.renderer.domElement.toDataURL('image/png');
  s.scene.remove(g);
  disposeAvatarMesh(g);
  if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value as string);
  cache.set(key, url);
  releaseSoon();
  return url;
}

/**
 * PNG van een gestileerde avatar (herontwerp 13/12), van voren (yaw 0) of op
 * driekwart (yaw ±0,6). Zelfde gedeelde renderer en cache als hierboven.
 */
export function snapshotStyled(look: AvatarLook, style: AvatarStyle, px: number, framing: Framing, yaw = 0, month?: number): string {
  const size = Math.max(32, Math.min(768, Math.round(px)));
  const key = `stijl|${style}|${framing}|${size}|${yaw}|${month ?? ''}|${JSON.stringify(look)}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const s = getShared();
  s.renderer.setPixelRatio(1);
  s.renderer.setSize(size, size, false);
  s.camera.aspect = 1;
  s.camera.updateProjectionMatrix();
  s.lights.setHero(style === 'held');
  const g = buildStyledAvatar(look, style, { month, shadow: framing === 'volledig', detail: size < 140 ? 'laag' : 'normaal', pet: framing === 'volledig' && size >= 140 });
  g.rotation.y = yaw;
  s.scene.add(g);
  frameStyled(s.camera, g, framing);
  s.renderer.render(s.scene, s.camera);
  const url = s.renderer.domElement.toDataURL('image/png');
  s.scene.remove(g);
  disposeAvatarMesh(g);
  if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value as string);
  cache.set(key, url);
  releaseSoon();
  return url;
}
