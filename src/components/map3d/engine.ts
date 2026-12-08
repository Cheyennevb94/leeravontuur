// Motor van de 3D-kaart (zonder React).
// - Eén WebGLRenderer voor de hele levensduur van de kaart: bij een andere
//   maand wordt enkel de scène vervangen (en de oude netjes opgeruimd).
// - Tekenen op aanvraag: enkel als er iets beweegt (draaien, wandelen,
//   omgevingsanimatie). Omgevingsanimatie max. 30 beelden/s, stopt buiten
//   beeld, in een verborgen tabblad en na 45 s zonder aanraking.
// - pixelRatio hoogstens 2 (1,5 op toestellen met weinig geheugen).
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { FINALE_DOOR, FINALE_SPOT, declutterLabels, type Pt, type StoneInfo } from './layout';
import { FINALE_LABEL_W, fitDistance, focusTarget, LABEL_H, LABEL_W, LABEL_Y, placeCamera, POLAR, toScreen } from './camera';
import { disposeTree, Kit } from './props/kit';
import { trailPath } from './props/terrain';
import { finaleBeam, selectRing, station } from './props/markers';
import { skyTexture } from './props/sky';
import { fitAvatar, placeholderAvatar } from './avatar';
import type { Interactive, WorldTheme } from './worlds/types';
import type { SfxName } from './sound';

export type Pick = { kind: 'week'; week: number } | { kind: 'finale' };

export interface EngineOpts {
  reducedMotion: boolean;
  avatarFactory?: () => THREE.Object3D;
  /**
   * Optioneel: laat de figuur stappen tijdens het wandelen
   * (t = seconden sinds de start van de wandeling, null = rusthouding).
   */
  avatarAnimate?: (fig: THREE.Object3D, t: number | null) => void;
  onPick: (p: Pick) => void;
  onSound: (name: SfxName) => void;
  onFail: () => void;
  /** Labelcontainer: kinderen met data-label-id = weeknummer of 'finale'. */
  labels: HTMLElement;
}

const IDLE_MS = 45_000;
const AMBIENT_FPS = 30;
const LABEL_MIN_TOP = 58; // onder de knoppen bovenaan

export class MapEngine {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private hemi = new THREE.HemisphereLight('#ffffff', '#888888', 2);
  private sun = new THREE.DirectionalLight('#ffffff', 1.4);
  private themeRoot: THREE.Group | null = null;
  private markers: THREE.Group | null = null;
  private theme: WorldTheme | null = null;
  private avatar: THREE.Group;
  private fig: THREE.Object3D | null = null;
  private ring: THREE.Mesh | null = null;
  private curve: THREE.CatmullRomCurve3 | null = null;
  private pts: Pt[] = [];
  private stones: StoneInfo[] = [];
  private avatarT = 0;
  private walk: { from: number; to: number; start: number; dur: number; steps: number; lastStep: number } | null = null;
  private reacts: { obj: THREE.Object3D; start: number; y: number; ry: number; custom?: (t: number) => void }[] = [];
  private raf = 0;
  private needs = true;
  private lastAmbient = 0;
  private t0 = performance.now();
  private lastTouch = performance.now();
  private inView = true;
  private disposed = false;
  private bg: THREE.Texture | null = null;
  private ro: ResizeObserver;
  private io: IntersectionObserver | null = null;
  private down: { x: number; y: number } | null = null;
  private ray = new THREE.Raycaster();
  private ptr = new THREE.Vector2();
  private labelEls = new Map<string, HTMLElement>();
  private baseDistance = 20;
  private aspect = 1;

  constructor(private host: HTMLElement, private o: EngineOpts) {
    const mem = (navigator as { deviceMemory?: number }).deviceMemory;
    this.renderer = new THREE.WebGLRenderer({ antialias: mem === undefined || mem >= 4, alpha: false, powerPreference: 'low-power' });
    this.renderer.setPixelRatio(Math.min(mem !== undefined && mem < 4 ? 1.5 : 2, window.devicePixelRatio || 1));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    const c = this.renderer.domElement;
    c.setAttribute('aria-hidden', 'true');
    c.style.touchAction = 'pan-y';
    host.prepend(c);

    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 140);
    this.scene.add(this.hemi, this.sun);
    this.sun.position.set(6, 12, 8);

    this.avatar = new THREE.Group();
    this.avatar.name = 'avatar';
    let fig: THREE.Object3D | null = null;
    try { fig = o.avatarFactory ? o.avatarFactory() : null; } catch { fig = null; }
    this.fig = fig;
    this.avatar.add(fig ? fitAvatar(fig) : placeholderAvatar());
    this.scene.add(this.avatar);

    this.controls = new OrbitControls(this.camera, c);
    this.controls.enablePan = false;
    this.controls.minPolarAngle = 0.5;
    this.controls.maxPolarAngle = 1.22;
    this.controls.rotateSpeed = 0.7;
    this.controls.zoomSpeed = 0.8;
    this.controls.enableDamping = !o.reducedMotion;
    this.controls.dampingFactor = 0.12;
    this.controls.addEventListener('change', this.request);
    this.controls.addEventListener('start', this.touch);

    c.addEventListener('pointerdown', this.onDown);
    c.addEventListener('pointerup', this.onUp);
    c.addEventListener('webglcontextlost', this.onLost);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);
    if ('IntersectionObserver' in window) {
      this.io = new IntersectionObserver((e) => { this.inView = e.some((x) => x.isIntersecting); if (this.inView) this.request(); });
      this.io.observe(host);
    }
    document.addEventListener('visibilitychange', this.request);
    this.resize();
  }

  // ---------- publieke API ----------

  setWorld(theme: WorldTheme, stones: StoneInfo[], pts: Pt[], accent: string, focusWeek: number | null, resetCamera: boolean) {
    if (this.themeRoot) { this.scene.remove(this.themeRoot); disposeTree(this.themeRoot); }
    if (this.markers) { this.scene.remove(this.markers); disposeTree(this.markers); }
    this.bg?.dispose();
    this.theme = theme;
    this.themeRoot = theme.root;
    this.scene.add(theme.root);
    this.bg = skyTexture(theme.sky.top, theme.sky.bottom, theme.sky.mid);
    this.scene.background = this.bg;
    this.scene.fog = new THREE.Fog(theme.fog.color, theme.fog.near, theme.fog.far);
    this.hemi.color.set(theme.hemi.sky);
    this.hemi.groundColor.set(theme.hemi.ground);
    this.hemi.intensity = theme.hemi.intensity;
    this.sun.color.set(theme.sun.color);
    this.sun.intensity = theme.sun.intensity;
    theme.finale.traverse((x) => { x.userData.finale = true; });
    (theme.interactives ?? []).forEach((it, i) => it.obj.traverse((x) => { x.userData.interactive = i; }));

    // Leerpad + leerlocaties
    this.stones = stones;
    this.pts = pts;
    const m = new THREE.Group();
    m.name = 'leerlocaties';
    const k = new Kit();
    trailPath(k, [...pts, FINALE_DOOR], theme.path.color, theme.path.edge);
    m.add(k.build('pad'));
    stones.forEach((s, i) => {
      const st = station(s, accent, theme.stone.base, theme.stone.rim);
      st.position.set(pts[i].x, 0, pts[i].z);
      m.add(st);
    });
    this.ring = selectRing(accent);
    this.ring.visible = false;
    m.add(this.ring);
    this.markers = m;
    this.scene.add(m);
    const ctrl = [...pts, FINALE_DOOR].map((p) => new THREE.Vector3(p.x, 0.32, p.z));
    this.curve = new THREE.CatmullRomCurve3(ctrl.length > 1 ? ctrl : [ctrl[0], ctrl[0].clone().add(new THREE.Vector3(0, 0, 0.01))]);

    const idx = Math.max(0, stones.findIndex((s) => s.week === focusWeek));
    this.walk = null;
    this.setAvatarT(this.tOf(idx), 0);
    this.markSelected(focusWeek);
    this.refreshLabels();
    if (resetCamera) this.recenter(true);
    this.touch();
    this.request();
  }

  setFinaleBeam(on: boolean) {
    if (!this.markers) return;
    const old = this.markers.getObjectByName('lichtbundel');
    if (old) { this.markers.remove(old); disposeTree(old); }
    if (on) { const b = finaleBeam(); b.position.set(FINALE_SPOT.x, 0, FINALE_SPOT.z); this.markers.add(b); }
    this.request();
  }

  /** Avatar wandelt naar een leerlocatie (index) of naar de eindmissie (-1). */
  walkTo(target: number | 'finale') {
    const to = target === 'finale' ? 1 : this.tOf(target);
    this.touch();
    if (Math.abs(to - this.avatarT) < 1e-4) { this.o.onSound('aangekomen'); this.request(); return; }
    if (this.o.reducedMotion) {
      this.setAvatarT(to, 0);
      this.followCamera(1);
      this.o.onSound('aangekomen');
      this.request();
      return;
    }
    const segs = Math.abs(to - this.avatarT) * Math.max(1, this.pts.length);
    const dur = Math.min(2600, Math.max(500, segs * 600));
    this.walk = { from: this.avatarT, to, start: performance.now(), dur, steps: Math.max(2, Math.round(segs * 3)), lastStep: -1 };
    this.kick();
  }

  markSelected(week: number | null) {
    const i = this.stones.findIndex((s) => s.week === week);
    if (this.ring) {
      this.ring.visible = i >= 0;
      if (i >= 0) this.ring.position.set(this.pts[i].x, 0.08, this.pts[i].z);
    }
    this.markers?.children.forEach((c) => {
      if (c.userData.week === undefined || c === this.ring) return;
      c.scale.setScalar(c.userData.week === week ? 1.12 : 1);
    });
    this.request();
  }

  zoom(factor: number) {
    const dir = this.camera.position.clone().sub(this.controls.target);
    const d = THREE.MathUtils.clamp(dir.length() * factor, this.controls.minDistance, this.controls.maxDistance);
    this.camera.position.copy(this.controls.target).add(dir.setLength(d));
    this.controls.update();
    this.touch();
    this.request();
  }

  recenter(hard = false) {
    const i = this.stones.length ? Math.round(this.avatarT * this.pts.length) : -1;
    const p = this.avatarT >= 0.999 ? FINALE_DOOR : this.pts[Math.min(this.pts.length - 1, Math.max(0, i))];
    const target = focusTarget(p);
    this.controls.target.copy(target);
    placeCamera(this.camera, target, this.baseDistance * 0.94, POLAR, 0);
    this.controls.update();
    if (hard) this.controls.saveState();
    this.touch();
    this.request();
  }

  /** Iets aantikken via code (bv. schatkist bij de eindmissie). */
  celebrate() {
    if (!this.theme) return;
    this.react({ obj: this.theme.finale });
    this.o.onSound('schat');
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.io?.disconnect();
    document.removeEventListener('visibilitychange', this.request);
    this.controls.dispose();
    const c = this.renderer.domElement;
    c.removeEventListener('pointerdown', this.onDown);
    c.removeEventListener('pointerup', this.onUp);
    c.removeEventListener('webglcontextlost', this.onLost);
    if (this.themeRoot) disposeTree(this.themeRoot);
    if (this.markers) disposeTree(this.markers);
    try { (this.fig?.userData.dispose as (() => void) | undefined)?.(); } catch { /* al opgeruimd */ }
    disposeTree(this.avatar);
    this.bg?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    c.remove();
  }

  refreshLabels() {
    this.labelEls.clear();
    this.o.labels.querySelectorAll<HTMLElement>('[data-label-id]').forEach((el) => this.labelEls.set(el.dataset.labelId!, el));
    this.request();
  }

  // ---------- intern ----------

  private tOf(i: number) { return this.pts.length ? i / this.pts.length : 0; }

  private setAvatarT(t: number, hop: number) {
    this.avatarT = t;
    if (!this.curve) return;
    const p = this.curve.getPoint(Math.min(1, Math.max(0, t)));
    this.avatar.position.set(p.x, 0.32 + hop, p.z);
  }

  private followCamera(k: number) {
    const target = focusTarget({ x: this.avatar.position.x, z: this.avatar.position.z });
    this.controls.target.lerp(target, k);
    this.controls.update();
  }

  private touch = () => { this.lastTouch = performance.now(); this.kick(); };
  private request = () => { this.needs = true; this.kick(); };

  private ambientOn(now: number) {
    return !this.o.reducedMotion && !!this.theme?.tick && this.inView && !document.hidden && now - this.lastTouch < IDLE_MS;
  }

  private kick() {
    if (this.disposed || this.raf) return;
    this.raf = requestAnimationFrame(this.loop);
  }

  private loop = (now: number) => {
    this.raf = 0;
    if (this.disposed) return;
    const t = (now - this.t0) / 1000;
    let busy = false;

    if (this.walk) {
      const w = this.walk;
      const p = Math.min(1, (now - w.start) / w.dur);
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      const tt = w.from + (w.to - w.from) * e;
      const hop = Math.abs(Math.sin(p * Math.PI * w.steps)) * 0.14;
      this.setAvatarT(tt, hop);
      const step = Math.floor(p * w.steps);
      if (step !== w.lastStep) { w.lastStep = step; if (step > 0 && step < w.steps) this.o.onSound('stap'); }
      if (this.curve) {
        const tan = this.curve.getTangent(Math.min(0.999, Math.max(0.001, tt)));
        const dir = w.to > w.from ? 1 : -1;
        this.avatar.rotation.y = Math.atan2(tan.x * dir, tan.z * dir);
      }
      this.followCamera(0.06);
      if (this.fig && this.o.avatarAnimate) this.o.avatarAnimate(this.fig, p >= 1 ? null : (now - w.start) / 1000);
      if (p >= 1) { this.walk = null; this.avatar.rotation.y = 0; this.o.onSound('aangekomen'); }
      busy = true;
    }

    if (this.reacts.length) {
      this.reacts = this.reacts.filter((r) => {
        const p = (now - r.start) / 900;
        if (p >= 1) { r.obj.position.y = r.y; r.obj.rotation.y = r.ry; return false; }
        if (r.custom) r.custom(p);
        else { r.obj.position.y = r.y + Math.sin(p * Math.PI) * 0.45; r.obj.rotation.y = r.ry + p * Math.PI * 2; }
        return true;
      });
      busy = true;
    }

    if (this.controls.enableDamping && this.controls.update()) busy = true;

    let ambient = false;
    if (this.ambientOn(now)) {
      ambient = true;
      if (now - this.lastAmbient >= 1000 / AMBIENT_FPS - 2) {
        this.theme!.tick!(t, Math.min(0.1, (now - (this.lastAmbient || now)) / 1000));
        this.lastAmbient = now;
        this.needs = true;
      }
      if (this.ring) { const s = 1 + Math.sin(t * 3) * 0.05; this.ring.scale.set(s, s, s); }
    }

    if (this.needs || busy) {
      this.renderer.render(this.scene, this.camera);
      this.placeLabels();
      this.needs = false;
    }
    if (busy || ambient || this.needs) this.kick();
  };

  private placeLabels() {
    if (!this.labelEls.size) return;
    const w = this.host.clientWidth, h = this.host.clientHeight;
    const items = this.stones.map((s, i) => {
      const p = toScreen(this.camera, this.pts[i].x, LABEL_Y, this.pts[i].z, w, h);
      return { id: String(s.week), x: p.x, y: p.y, w: LABEL_W, h: LABEL_H };
    });
    const f = toScreen(this.camera, FINALE_SPOT.x, 3.1, FINALE_SPOT.z, w, h);
    if (this.labelEls.has('finale')) items.push({ id: 'finale', x: f.x, y: f.y, w: FINALE_LABEL_W, h: LABEL_H });
    const placed = declutterLabels(items, { w, h, minTop: LABEL_MIN_TOP });
    for (const p of placed) {
      const el = this.labelEls.get(p.id);
      if (el) el.style.transform = `translate(${p.left}px, ${p.top}px)`;
    }
  }

  private resize() {
    const w = Math.max(1, this.host.clientWidth), h = Math.max(1, this.host.clientHeight);
    this.aspect = w / h;
    this.camera.aspect = this.aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    const prev = this.baseDistance;
    this.baseDistance = fitDistance(this.aspect);
    this.controls.minDistance = this.baseDistance * 0.5;
    this.controls.maxDistance = this.baseDistance * 1.25;
    if (Math.abs(prev - this.baseDistance) > 0.01) {
      const dir = this.camera.position.clone().sub(this.controls.target);
      if (dir.lengthSq() < 0.01) this.recenter(true);
      else { this.camera.position.copy(this.controls.target).add(dir.multiplyScalar(this.baseDistance / prev)); this.controls.update(); }
    }
    this.request();
  }

  private react(r: { obj: THREE.Object3D; custom?: (t: number) => void }) {
    if (this.o.reducedMotion || this.reacts.some((x) => x.obj === r.obj)) return;
    this.reacts.push({ obj: r.obj, start: performance.now(), y: r.obj.position.y, ry: r.obj.rotation.y, custom: r.custom });
    this.kick();
  }

  private onDown = (e: PointerEvent) => { this.down = { x: e.clientX, y: e.clientY }; this.touch(); };
  private onUp = (e: PointerEvent) => {
    if (!this.down || Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y) > 8) { this.down = null; return; }
    this.down = null;
    const r = this.renderer.domElement.getBoundingClientRect();
    this.ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(this.ptr, this.camera);
    const targets: THREE.Object3D[] = [];
    if (this.markers) targets.push(this.markers);
    if (this.theme) { targets.push(this.theme.finale); for (const it of this.theme.interactives ?? []) targets.push(it.obj); }
    const hits = this.ray.intersectObjects(targets, true);
    for (const h of hits) {
      const u = h.object.userData;
      if (typeof u.week === 'number') { this.o.onPick({ kind: 'week', week: u.week }); return; }
      if (u.finale) { this.o.onPick({ kind: 'finale' }); return; }
      if (typeof u.interactive === 'number') {
        const it: Interactive | undefined = this.theme?.interactives?.[u.interactive];
        if (it) { this.react({ obj: it.obj, custom: it.react }); this.o.onSound(it.sound ?? 'pling'); }
        return;
      }
    }
  };
  private onLost = (e: Event) => { e.preventDefault(); this.o.onFail(); };
}
