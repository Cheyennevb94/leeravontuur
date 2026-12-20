// Live 3D-weergave van de avatar (lazy geladen; Three.js zit enkel in deze chunk).
// - Eén renderer per canvas, pixelratio max. 2, geen schaduwen (zachte vlek).
// - Tekent enkel als er iets verandert, of zolang een animatie of uitbollen loopt.
// - Draaien met vinger/muis (360°), knijpen of scrollen om te zoomen (interactive).
// - "Minder bewegingen": geen damping, animaties worden een stilstaande pose.
// - Bij unmount wordt alles opgeruimd (geometrie, materialen, renderer).
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { AvatarAnimation, AvatarLook } from '../../domain/avatar';
import { animateAvatar, buildAvatarMesh, disposeAvatarMesh, resetPose } from './buildAvatar';
import { frameCamera, prepareRenderer, setupLights, type Framing } from './stage';
import { buildStyledAvatar, frameStyled, type AvatarStyle } from './styled';

export interface AvatarControls {
  rotate(deltaRad: number): void;
  zoom(factor: number): void;
  reset(): void;
}

export interface Avatar3DCanvasProps {
  look: AvatarLook;
  framing?: Framing;
  /** Speel deze animatie af; verander `key` om dezelfde opnieuw te starten. */
  animation?: { name: AvatarAnimation; key: number } | null;
  reducedMotion?: boolean;
  interactive?: boolean;
  sparkles?: boolean;
  className?: string;
  onControls?: (c: AvatarControls | null) => void;
  onFail?: () => void;
  /** Herontwerp 13/12: een van de drie nieuwe stijlen i.p.v. het chibi-figuur. */
  styleId?: AvatarStyle;
  /** Wereld (JS-maand) voor de fantasiestijl. */
  month?: number;
}

function sparkleTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,240,200,0.9)'); gr.addColorStop(1, 'rgba(255,220,240,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  g.fillStyle = 'rgba(255,255,255,0.95)';
  g.fillRect(30, 4, 4, 56); g.fillRect(4, 30, 56, 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export default function Avatar3DCanvas({ look, framing = 'volledig', animation, reducedMotion = false, interactive = false, sparkles = false, className, onControls, onFail, styleId, month }: Avatar3DCanvasProps) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<{ setLook(l: AvatarLook): void; play(a: AvatarAnimation): void } | null>(null);
  const lookRef = useRef(look);
  lookRef.current = look;
  const failRef = useRef(onFail);
  failRef.current = onFail;
  const controlsCb = useRef(onControls);
  controlsCb.current = onControls;

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const width = () => Math.max(1, el.clientWidth);
    const height = () => Math.max(1, el.clientHeight);
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch {
      failRef.current?.();
      return;
    }
    prepareRenderer(renderer);
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(width(), height());
    renderer.domElement.setAttribute('aria-hidden', 'true');
    renderer.domElement.style.touchAction = interactive ? 'none' : 'auto';
    renderer.domElement.style.display = 'block';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, width() / height(), 0.1, 60);
    const lights = setupLights(scene, renderer);
    lights.setHero(styleId === 'held');

    const build = (l: AvatarLook) => (styleId ? buildStyledAvatar(l, styleId, { month }) : buildAvatarMesh(l, { pet: framing === 'volledig' }));
    const place = (l: AvatarLook) => (styleId ? frameStyled(camera, figure, framing) : frameCamera(camera, framing, framing === 'volledig' && l.pet !== 'geen'));
    let figure = build(lookRef.current);
    scene.add(figure);
    let target = place(lookRef.current);
    const baseDist = camera.position.distanceTo(target);

    // glinsters
    let points: THREE.Points | null = null;
    const extra: { dispose(): void }[] = [];
    if (sparkles) {
      const n = 26;
      const pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + (i % 3) * 0.4;
        const r = 1.5 + ((i * 37) % 10) / 10;
        pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = 0.3 + ((i * 53) % 30) / 10; pos[i * 3 + 2] = Math.sin(a) * r * 0.6 - 0.6;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const tex = sparkleTexture();
      const mat = new THREE.PointsMaterial({ size: 0.22, map: tex, transparent: true, depthWrite: false, color: '#fff3c4', blending: THREE.AdditiveBlending });
      points = new THREE.Points(geo, mat);
      scene.add(points);
      extra.push(geo, tex, mat);
    }

    let controls: OrbitControls | null = null;
    if (interactive) {
      controls = new OrbitControls(camera, renderer.domElement);
      controls.target.copy(target);
      controls.enablePan = false;
      controls.minDistance = baseDist * 0.45;
      controls.maxDistance = baseDist * 1.5;
      controls.minPolarAngle = 0.5;
      controls.maxPolarAngle = 1.75;
      controls.enableDamping = !reducedMotion;
      controls.dampingFactor = 0.12;
      controls.rotateSpeed = 0.9;
      controls.update();
    }

    let raf = 0;
    let anim: { name: AvatarAnimation; start: number } | null = null;
    let dirty = true;
    let stopped = false;
    // Upgrade dec 2026: rustige levendigheid (ademen, knipperen) voor figuren die dat kunnen.
    // Enkel zolang het canvas zichtbaar is (tab zichtbaar én in beeld) en niet bij "minder bewegingen".
    let onScreen = true;
    const visible = () => onScreen && document.visibilityState !== 'hidden';
    const play = (name: AvatarAnimation, t: number) => {
      const own = figure.userData.animate as ((n: AvatarAnimation, t: number, rm: boolean, base: typeof animateAvatar) => boolean) | undefined;
      return own ? own(name, t, reducedMotion, animateAvatar) : animateAvatar(figure, name, t, reducedMotion);
    };
    const loop = (now: number) => {
      raf = 0;
      if (stopped || !visible()) return;
      let busy = false;
      if (anim) {
        busy = play(anim.name, (now - anim.start) / 1000);
        if (!busy) { if (!reducedMotion) resetPose(figure); anim = null; dirty = true; }
      } else if (!reducedMotion && typeof figure.userData.idle === 'function') {
        (figure.userData.idle as (t: number) => void)(now / 1000);
        busy = true;
      }
      if (controls?.enableDamping && controls.update()) busy = true;
      if (points && busy && !reducedMotion) {
        (points.material as THREE.PointsMaterial).opacity = 0.65 + Math.sin(now / 160) * 0.35;
        points.rotation.y = now / 4000;
      }
      if (busy || dirty) { renderer.render(scene, camera); dirty = false; }
      if (busy && !raf) raf = requestAnimationFrame(loop);
    };
    const kick = () => { dirty = true; if (!raf && !stopped && visible()) raf = requestAnimationFrame(loop); };
    const io = typeof IntersectionObserver === 'function' ? new IntersectionObserver((es) => { onScreen = es.some((e) => e.isIntersecting); if (onScreen) kick(); }) : null;
    io?.observe(el);
    const onVis = () => { if (visible()) kick(); };
    document.addEventListener('visibilitychange', onVis);
    controls?.addEventListener('change', kick);
    controls?.addEventListener('start', kick);

    api.current = {
      setLook(l) {
        scene.remove(figure);
        disposeAvatarMesh(figure);
        figure = build(l);
        scene.add(figure);
        if (!controls) target = place(l);
        kick();
      },
      play(name) {
        anim = { name, start: performance.now() };
        if (reducedMotion) { play(name, 0); anim = null; }
        kick();
      }
    };

    controlsCb.current?.({
      rotate(d) {
        if (controls) {
          const off = camera.position.clone().sub(controls.target);
          off.applyAxisAngle(new THREE.Vector3(0, 1, 0), d);
          camera.position.copy(controls.target).add(off);
          controls.update();
        } else figure.rotation.y += d;
        kick();
      },
      zoom(f) {
        if (controls) {
          const off = camera.position.clone().sub(controls.target);
          const len = THREE.MathUtils.clamp(off.length() / f, controls.minDistance, controls.maxDistance);
          camera.position.copy(controls.target).add(off.setLength(len));
          controls.update();
        }
        kick();
      },
      reset() {
        target = place(lookRef.current);
        if (controls) { controls.target.copy(target); controls.update(); }
        figure.rotation.y = 0;
        kick();
      }
    });

    const ro = new ResizeObserver(() => {
      camera.aspect = width() / height();
      camera.updateProjectionMatrix();
      renderer.setSize(width(), height());
      // Nieuwe maat (bv. na het laden of draaien van het scherm): opnieuw kadreren.
      target = place(lookRef.current);
      if (controls) {
        const d = camera.position.distanceTo(target);
        controls.target.copy(target);
        controls.minDistance = d * 0.45;
        controls.maxDistance = d * 1.5;
        controls.update();
      }
      kick();
    });
    ro.observe(el);
    const onLost = (e: Event) => { e.preventDefault(); failRef.current?.(); };
    renderer.domElement.addEventListener('webglcontextlost', onLost);
    kick();

    return () => {
      api.current = null;
      controlsCb.current?.(null);
      stopped = true; cancelAnimationFrame(raf);
      ro.disconnect();
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      controls?.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      scene.remove(figure);
      disposeAvatarMesh(figure);
      extra.forEach((d) => d.dispose());
      lights.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [framing, interactive, reducedMotion, sparkles, styleId, month]);

  // Ander uiterlijk: enkel het figuur opnieuw opbouwen (renderer en camera blijven).
  const lookKey = JSON.stringify(look);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    api.current?.setLook(lookRef.current);
  }, [lookKey]);

  useEffect(() => {
    if (animation) api.current?.play(animation.name);
  }, [animation?.name, animation?.key]);

  return <div ref={host} className={className ?? 'h-full w-full'} data-testid="avatar-3d" />;
}
