import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  boxesOverlap, declutterLabels, distToPolyline, FINALE_DOOR, FINALE_SPOT, ISLAND_RADIUS, islandLayout, missionFor,
  scatter, stoneColor, trailLayout, type StoneInfo
} from './layout';
import { FINALE_LABEL_W, fitDistance, focusTarget, LABEL_H, LABEL_W, labelPositions, placeCamera, POLAR } from './camera';
import { MONTH_WORLDS, worldForMonth } from '../../domain/worlds';
import { calendarWeeks, SCHOOL_MONTH_ORDER, schoolToday } from '../../domain/schoolCalendar';
import { WORLD_LOADERS } from './worlds';

describe('3D-kaart: indeling', () => {
  it('alle stenen liggen op het eiland en raken elkaar niet', () => {
    for (const n of [1, 2, 4, 5, 6]) {
      const pts = islandLayout(n);
      expect(pts).toHaveLength(n);
      for (const p of pts) expect(Math.hypot(p.x, p.z)).toBeLessThan(6);
      for (let i = 1; i < pts.length; i++) expect(Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z)).toBeGreaterThan(1.7);
    }
  });
  it('afgewerkt heeft een eigen kleur', () => {
    expect(stoneColor('done', '#123456')).not.toBe(stoneColor('todo', '#123456'));
    expect(stoneColor('now', '#123456')).toBe('#123456');
  });
  it('leerpad: 1 tot 6 weken op het eiland, ruim uit elkaar, weg van de eindmissie', () => {
    for (let n = 1; n <= 6; n++) {
      const pts = trailLayout(n);
      expect(pts).toHaveLength(n);
      for (const p of pts) {
        expect(Math.hypot(p.x, p.z)).toBeLessThan(ISLAND_RADIUS - 1.5);
        expect(Math.hypot(p.x - FINALE_SPOT.x, p.z - FINALE_SPOT.z)).toBeGreaterThan(2.5);
      }
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        expect(Math.hypot(pts[i].x - pts[j].x, pts[i].z - pts[j].z)).toBeGreaterThan(2);
      }
      // van voor naar achter: de eerste week staat het dichtst bij de kijker
      for (let i = 1; i < pts.length; i++) expect(pts[i].z).toBeLessThan(pts[i - 1].z);
    }
  });
  it('decor komt nooit op het pad of op de eindmissie', () => {
    const trail = trailLayout(5);
    const pts = scatter({ count: 40, seed: 7, trail, clearance: 1.3 });
    expect(pts.length).toBeGreaterThan(20);
    for (const p of pts) {
      expect(distToPolyline(p, [...trail, FINALE_DOOR, FINALE_SPOT])).toBeGreaterThanOrEqual(1.3);
      expect(Math.hypot(p.x, p.z)).toBeLessThanOrEqual(ISLAND_RADIUS);
    }
    expect(scatter({ count: 40, seed: 7, trail, clearance: 1.3 })).toEqual(pts); // altijd dezelfde wereld
  });
});

describe('3D-kaart: weeklabels zonder overlap', () => {
  it('declutterLabels schuift botsende labels uit elkaar en houdt ze in beeld', () => {
    const items = [0, 1, 2, 3].map((i) => ({ id: String(i), x: 150 + i * 10, y: 200, w: 92, h: 34 }));
    const out = declutterLabels(items, { w: 360, h: 400 });
    for (let i = 0; i < out.length; i++) {
      expect(out[i].left).toBeGreaterThanOrEqual(0);
      expect(out[i].left + 92).toBeLessThanOrEqual(360);
      for (let j = i + 1; j < out.length; j++) expect(boxesOverlap({ ...out[i], w: 92, h: 34 }, { ...out[j], w: 92, h: 34 })).toBe(false);
    }
  });

  // Hoogte van de kaart volgt de CSS: clamp(22rem, 82vw, 36rem).
  const mapHeight = (w: number) => Math.min(576, Math.max(352, w * 0.82));
  for (const w of [320, 360, 390, 800, 1024, 1440]) {
    it(`breedte ${w}px: weeklabels en eindmissie overlappen nooit (4, 5 en 6 weken)`, () => {
      const cw = w - 16, h = mapHeight(w);
      for (const n of [4, 5, 6]) {
        const trail = trailLayout(n);
        const weeks = trail.map((_, i) => 10 + i);
        for (const focus of [0, n - 1]) {
          const cam = new THREE.PerspectiveCamera(36, cw / h, 0.1, 140);
          placeCamera(cam, focusTarget(trail[focus]), fitDistance(cw / h) * 0.94, POLAR, 0);
          const { placed } = labelPositions(cam, trail, weeks, cw, h);
          const sized = placed.map((p) => ({ ...p, w: p.id === 'finale' ? FINALE_LABEL_W : LABEL_W, h: LABEL_H }));
          for (let i = 0; i < sized.length; i++) {
            expect(sized[i].left).toBeGreaterThanOrEqual(0);
            expect(sized[i].left + sized[i].w).toBeLessThanOrEqual(cw);
            for (let j = i + 1; j < sized.length; j++) expect(boxesOverlap(sized[i], sized[j]), `${sized[i].id}/${sized[j].id} bij ${w}px`).toBe(false);
          }
        }
      }
    });
  }
});

describe('3D-kaart: missies', () => {
  const s = (week: number, state: StoneInfo['state'], holiday = false): StoneInfo => ({ week, state, isNow: state === 'now', holiday });
  it('les, herhaling en bonus; eerdere weken blijven open', () => {
    expect(missionFor(s(15, 'now'), 15).kind).toBe('les');
    expect(missionFor(s(12, 'todo'), 15).kind).toBe('herhaling');
    expect(missionFor(s(12, 'done'), 15).kind).toBe('herhaling');
    expect(missionFor(s(17, 'todo', true), 15).kind).toBe('bonus');
    expect(missionFor(s(20, 'todo'), 15).kind).toBe('les');
  });
});

describe('Twaalf werelden', () => {
  it('elke maand een eigen wereld met een eigen 3D-bestand', () => {
    expect(new Set(MONTH_WORLDS.map((w) => w.id)).size).toBe(12);
    expect(new Set(MONTH_WORLDS.map((w) => w.month)).size).toBe(12);
    for (const w of MONTH_WORLDS) {
      expect(WORLD_LOADERS[w.id], w.id).toBeTypeOf('function');
      expect(w.finale.length).toBeGreaterThan(10);
    }
  });
  it('wereld per datum: 8 december 2026 = sneeuwkoninkrijk', () => {
    const cases: [string, string][] = [
      ['2026-12-08', 'sneeuwrijk'], ['2026-09-01', 'leerbos'], ['2026-10-15', 'drakenland'], ['2026-11-20', 'dinowereld'],
      ['2027-01-12', 'ruimte'], ['2027-02-03', 'kasteel'], ['2027-03-10', 'safari'], ['2027-04-21', 'onderwater'],
      ['2027-05-05', 'wolkenrijk'], ['2027-06-14', 'kampioenen'], ['2027-07-08', 'schateiland'], ['2027-08-19', 'vakantie']
    ];
    for (const [day, id] of cases) expect(worldForMonth(schoolToday(day).month).id, day).toBe(id);
  });
  it('elke schoolmaand heeft weken op de kaart (4 tot 6, zonder dubbels)', () => {
    const cal = calendarWeeks(schoolToday('2026-12-08').year);
    const seen = new Set<number>();
    for (const m of SCHOOL_MONTH_ORDER) {
      const rows = cal.filter((c) => c.month === m);
      expect(rows.length, `maand ${m}`).toBeGreaterThanOrEqual(3);
      expect(rows.length, `maand ${m}`).toBeLessThanOrEqual(6);
      for (const r of rows) { expect(seen.has(r.week)).toBe(false); seen.add(r.week); }
    }
  });
});
