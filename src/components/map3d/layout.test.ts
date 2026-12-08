import { describe, expect, it } from 'vitest';
import { islandLayout, stoneColor } from './layout';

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
});
