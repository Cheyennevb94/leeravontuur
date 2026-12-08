// Gemeenschappelijke vorm van een 3D-maandwereld.
import type * as THREE from 'three';
import type { Pt } from '../layout';
import type { SfxName } from '../sound';

export interface ThemeCtx {
  /** Leerlocaties (één per week), van voor naar achter. */
  trail: Pt[];
  seed: number;
  accent: string;
  chestOpen: boolean;
}

export interface Interactive {
  obj: THREE.Object3D;
  /** Geluidje bij aantikken. */
  sound?: SfxName;
  /** Eigen reactie; anders een vrolijk sprongetje. */
  react?: (t: number) => void;
}

export interface WorldTheme {
  root: THREE.Group;
  sky: { top: string; bottom: string; mid?: string };
  fog: { color: string; near: number; far: number };
  hemi: { sky: string; ground: string; intensity: number };
  sun: { color: string; intensity: number };
  path: { color: string; edge: string };
  stone: { base: string; rim: string };
  /** Het eindmissie-object (kasteel, schatkist ...). Tikbaar. */
  finale: THREE.Object3D;
  /** Omgevingsanimatie; wordt niet aangeroepen bij "minder beweging". */
  tick?: (t: number, dt: number) => void;
  interactives?: Interactive[];
  /** Klankkleur voor de geluidjes van deze wereld. */
  voice: { base: number; wave: OscillatorType };
}

export type ThemeBuilder = (ctx: ThemeCtx) => WorldTheme;
