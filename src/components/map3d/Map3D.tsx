// 7.0 fase 5: interactieve 3D-avonturenkaart (Three.js, alles lokaal).
// - Eén eiland per maandwereld, met een kronkelpad van stenen (één per week).
// - Tik op een steen = die week kiezen (zelfde als de knoppen eronder).
// - Draaien met de vinger of muis; geen zoom-chaos (grenzen ingesteld).
// - Zuinig voor tablets: geen schaduwen, pixelratio max. 1,5, enkel tekenen
//   als er iets verandert, alles opgeruimd bij het sluiten.
// - Bewegen enkel als reactie (geen eindeloze animatie bij "minder beweging").
// - De canvas is decoratief (aria-hidden): de echte weekknoppen staan eronder.
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { MonthWorld } from '../../domain/worlds';
import { islandLayout, stoneColor, type StoneInfo } from './layout';

export interface Map3DProps {
  world: MonthWorld;
  stones: StoneInfo[];
  selected: number;
  onSelect: (week: number) => void;
  reducedMotion: boolean;
  chestOpen: boolean;
}

export default function Map3D({ world, stones, selected, onSelect, reducedMotion, chestOpen }: Map3DProps) {
  const host = useRef<HTMLDivElement>(null);
  const selectRef = useRef(onSelect);
  selectRef.current = onSelect;
  const selectedRef = useRef(selected);
  const highlightRef = useRef<(week: number) => void>(() => {});

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const width = () => Math.max(1, el.clientWidth);
    const height = () => Math.max(1, el.clientHeight);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: (navigator as { deviceMemory?: number }).deviceMemory ? (navigator as { deviceMemory?: number }).deviceMemory! >= 4 : true, alpha: false, powerPreference: 'low-power' });
    } catch {
      el.dataset.failed = 'true';
      el.dispatchEvent(new CustomEvent('lv-3d-failed', { bubbles: true }));
      return;
    }
    renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
    renderer.setSize(width(), height());
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    renderer.domElement.style.touchAction = 'pan-y';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(world.sky);
    scene.fog = new THREE.Fog(world.sky, 18, 34);

    const camera = new THREE.PerspectiveCamera(45, width() / height(), 0.1, 100);
    // Smal scherm (gsm): iets verder weg zodat het hele eiland past.
    const fit = () => { const a = width() / height(); const d = a < 1.3 ? 1.35 : 1; camera.position.set(0, 9.5 * d, 12.5 * d); };
    fit();

    scene.add(new THREE.HemisphereLight('#ffffff', world.ground, 2.2));
    const sun = new THREE.DirectionalLight('#ffffff', 1.4);
    sun.position.set(5, 10, 6);
    scene.add(sun);

    const disposables: { dispose(): void }[] = [];
    const mat = (color: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => {
      const m = new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, flatShading: true, ...extra });
      disposables.push(m);
      return m;
    };
    const geo = <G extends THREE.BufferGeometry>(g: G) => { disposables.push(g); return g; };

    // Eiland
    const island = new THREE.Mesh(geo(new THREE.CylinderGeometry(7.2, 6.2, 1.2, 28)), mat(world.ground));
    island.position.y = -0.6;
    scene.add(island);
    const water = new THREE.Mesh(geo(new THREE.CircleGeometry(30, 40)), mat('#bfe3f2', { roughness: 0.4 }));
    water.rotation.x = -Math.PI / 2;
    water.position.y = -1.15;
    scene.add(water);

    // Pad en stenen
    const layout = islandLayout(stones.length);
    if (layout.length > 1) {
      const curve = new THREE.CatmullRomCurve3(layout.map((p) => new THREE.Vector3(p.x, 0.02, p.z)));
      const path = new THREE.Mesh(geo(new THREE.TubeGeometry(curve, 80, 0.45, 6, false)), mat(world.path));
      path.scale.y = 0.15;
      scene.add(path);
    }
    const pickables: THREE.Object3D[] = [];
    const stoneMeshes = new Map<number, THREE.Mesh>();
    stones.forEach((s, i) => {
      const p = layout[i];
      const m = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.75, 0.85, 0.35, 10)), mat(stoneColor(s.state, world.accent)));
      m.position.set(p.x, 0.18, p.z);
      m.userData.week = s.week;
      scene.add(m);
      pickables.push(m);
      stoneMeshes.set(s.week, m);
      // Weeknummer boven de steen (getekend op een klein canvas, geen lettertype van het net)
      const c = document.createElement('canvas');
      c.width = 128; c.height = 64;
      const g2 = c.getContext('2d');
      if (g2) {
        g2.fillStyle = 'rgba(255,255,255,0.92)';
        g2.beginPath(); g2.roundRect(4, 4, 120, 56, 26); g2.fill();
        g2.fillStyle = '#1f2937';
        g2.font = 'bold 40px system-ui, sans-serif';
        g2.textAlign = 'center'; g2.textBaseline = 'middle';
        g2.fillText(String(s.week), 64, 34);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        disposables.push(tex);
        const sm = new THREE.SpriteMaterial({ map: tex, depthTest: false });
        disposables.push(sm);
        const label = new THREE.Sprite(sm);
        label.scale.set(1.2, 0.6, 1);
        label.position.set(p.x, s.state === 'done' ? 1.35 : 0.85, p.z);
        label.userData.week = s.week;
        scene.add(label);
        pickables.push(label);
      }
      if (s.state === 'done') {
        const star = new THREE.Mesh(geo(new THREE.OctahedronGeometry(0.32)), mat('#f5c518', { emissive: '#7a5d00', emissiveIntensity: 0.4 }));
        star.position.set(p.x, 0.75, p.z);
        star.userData.week = s.week;
        scene.add(star);
        pickables.push(star);
      }
      if (s.holiday) {
        const sunBall = new THREE.Mesh(geo(new THREE.SphereGeometry(0.22, 10, 8)), mat('#ffb703'));
        sunBall.position.set(p.x + 0.55, 0.7, p.z - 0.3);
        scene.add(sunBall);
      }
    });

    // Lumi-baken bij de huidige week
    const nowIdx = stones.findIndex((s) => s.isNow);
    let beacon: THREE.Group | null = null;
    if (nowIdx >= 0) {
      const p = layout[nowIdx];
      beacon = new THREE.Group();
      const body = new THREE.Mesh(geo(new THREE.SphereGeometry(0.42, 16, 12)), mat('#fff4c2', { emissive: '#ffd34d', emissiveIntensity: 0.6 }));
      const eyeG = geo(new THREE.SphereGeometry(0.06, 6, 6));
      const eyeM = mat('#2b2b2b');
      const e1 = new THREE.Mesh(eyeG, eyeM); e1.position.set(-0.13, 0.08, 0.37);
      const e2 = new THREE.Mesh(eyeG, eyeM); e2.position.set(0.13, 0.08, 0.37);
      body.add(e1, e2);
      beacon.add(body);
      beacon.position.set(p.x, 1.3, p.z);
      scene.add(beacon);
    }

    // Decor: eenvoudige vormen in de kleuren van de wereld (geen externe modellen)
    const decorSpots = [[-5.2, -2.5], [5.4, -1.8], [-4.6, 3.6], [4.8, 3.8], [0, -5.4], [-1.8, 5.6], [2.6, -4.6]];
    decorSpots.forEach(([x, z], i) => {
      const g = new THREE.Group();
      const kind = (i + world.month) % 3;
      if (kind === 0) {
        const trunk = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.12, 0.16, 0.6, 6)), mat('#8b5a2b'));
        trunk.position.y = 0.3;
        const top = new THREE.Mesh(geo(new THREE.ConeGeometry(0.7, 1.5, 7)), mat(world.accent));
        top.position.y = 1.2;
        g.add(trunk, top);
      } else if (kind === 1) {
        const rock = new THREE.Mesh(geo(new THREE.DodecahedronGeometry(0.55)), mat(world.path));
        rock.position.y = 0.3;
        g.add(rock);
      } else {
        const hill = new THREE.Mesh(geo(new THREE.ConeGeometry(1.1, 1.8, 6)), mat(world.ground, { color: new THREE.Color(world.ground).offsetHSL(0, 0, -0.12) }));
        hill.position.y = 0.9;
        g.add(hill);
      }
      g.position.set(x, 0, z);
      scene.add(g);
    });

    // Schatkist aan het einde van het pad
    if (layout.length) {
      const last = layout[layout.length - 1];
      const chest = new THREE.Group();
      const box = new THREE.Mesh(geo(new THREE.BoxGeometry(0.9, 0.55, 0.6)), mat('#a0522d'));
      box.position.y = 0.28;
      const lid = new THREE.Mesh(geo(new THREE.BoxGeometry(0.95, 0.18, 0.65)), mat(chestOpen ? '#f5c518' : '#7a3b12'));
      lid.position.set(0, chestOpen ? 0.75 : 0.62, chestOpen ? -0.25 : 0);
      if (chestOpen) lid.rotation.x = -0.9;
      chest.add(box, lid);
      chest.position.set(last.x + 1.4, 0, last.z + 0.6);
      scene.add(chest);
    }

    // Bediening: draaien binnen grenzen
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.minDistance = 9;
    controls.maxDistance = 24;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = 1.2;
    controls.enableDamping = !reducedMotion;
    controls.target.set(0, 0, 0);
    controls.update();

    let needs = true;
    let raf = 0;
    const request = () => { needs = true; };
    controls.addEventListener('change', request);

    const highlight = (sel: number) => {
      stoneMeshes.forEach((m, week) => {
        const on = week === sel;
        m.scale.setScalar(on ? 1.25 : 1);
        (m.material as THREE.MeshStandardMaterial).emissive.set(on ? world.accent : '#000000');
        (m.material as THREE.MeshStandardMaterial).emissiveIntensity = on ? 0.35 : 0;
      });
      request();
    };
    highlight(selectedRef.current);
    highlightRef.current = highlight;

    const start = performance.now();
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      let anim = false;
      if (beacon && !reducedMotion) {
        const k = (t - start) / 1000;
        if (k < 6) { beacon.position.y = 1.3 + Math.sin(k * 3) * 0.15; anim = true; } // kort zweven, daarna stil
      }
      if (controls.enableDamping) anim = controls.update() || anim;
      if (needs || anim) {
        renderer.render(scene, camera);
        needs = false;
      }
    };
    raf = requestAnimationFrame(loop);

    // Tikken op een steen
    const ray = new THREE.Raycaster();
    const ptr = new THREE.Vector2();
    let downAt: { x: number; y: number } | null = null;
    const onDown = (e: PointerEvent) => { downAt = { x: e.clientX, y: e.clientY }; };
    const onUp = (e: PointerEvent) => {
      if (!downAt || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 8) { downAt = null; return; } // dat was draaien
      downAt = null;
      const r = renderer.domElement.getBoundingClientRect();
      ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ptr, camera);
      const hit = ray.intersectObjects(pickables, false)[0];
      if (hit) selectRef.current(hit.object.userData.week as number);
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);

    const ro = new ResizeObserver(() => {
      camera.aspect = width() / height();
      camera.updateProjectionMatrix();
      fit();
      controls.update();
      renderer.setSize(width(), height());
      request();
    });
    ro.observe(el);

    const onLost = (e: Event) => { e.preventDefault(); el.dispatchEvent(new CustomEvent('lv-3d-failed', { bubbles: true })); };
    renderer.domElement.addEventListener('webglcontextlost', onLost);

    return () => {
      highlightRef.current = () => {};
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
    // De scène wordt enkel opnieuw opgebouwd bij een andere maand of andere voortgang.
  }, [world, stones, reducedMotion, chestOpen]);

  // Een andere week kiezen: enkel de markering aanpassen (camera blijft staan).
  useEffect(() => {
    selectedRef.current = selected;
    highlightRef.current(selected);
  }, [selected]);

  return <div ref={host} className="adv-3d" data-testid="kaart-3d" />;
}
