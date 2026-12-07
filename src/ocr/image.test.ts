import { describe, expect, it } from 'vitest';
import { enhancePixels, paperBoxFromPixels, qualityFromPixels } from './image';

function img(w: number, h: number, f: (x: number, y: number) => number) {
  const d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = f(x, y); const i = (y * w + x) * 4; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
  return d;
}

describe('beeldbewerking', () => {
  it('rekt contrast en maakt zwart-wit', () => {
    const d = img(10, 10, (x) => (x < 5 ? 100 : 140));
    enhancePixels(d, true);
    expect(d[0]).toBe(0);
    expect(d[9 * 4]).toBe(255);
  });
  it('vindt donkere en wazige foto\'s', () => {
    const dark = qualityFromPixels(img(50, 50, () => 30), 50, 50, 1000);
    expect(dark.problems.join(' ')).toMatch(/donker/);
    expect(dark.problems.join(' ')).toMatch(/wazig/);
    const sharp = qualityFromPixels(img(50, 50, (x, y) => ((x + y) % 4 < 2 ? 20 : 235)), 50, 50, 1000);
    expect(sharp.ok).toBe(true);
    expect(qualityFromPixels(img(50, 50, (x, y) => ((x + y) % 4 < 2 ? 20 : 235)), 50, 50, 300).problems.join()).toMatch(/klein/);
  });
});

describe('automatisch bijsnijden', () => {
  it('vindt het lichte blad op een donkere tafel', () => {
    const d = img(100, 100, (x, y) => (x >= 20 && x < 80 && y >= 10 && y < 90 ? (x % 7 === 0 ? 30 : 235) : 60));
    const b = paperBoxFromPixels(d, 100, 100)!;
    expect(b.x).toBeCloseTo(0.2, 1);
    expect(b.w).toBeCloseTo(0.6, 1);
    expect(b.y).toBeCloseTo(0.1, 1);
  });
  it('snijdt niets als het blad al de hele foto vult', () => {
    expect(paperBoxFromPixels(img(50, 50, () => 230), 50, 50)).toBeNull();
  });
});
