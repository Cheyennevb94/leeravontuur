// Beeldbewerking op een canvas: draaien, bijsnijden, verbeteren en een
// eenvoudige kwaliteitscontrole (te donker, te klein, wazig).

export async function blobToCanvas(blob: Blob, maxSide = 2400): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' } as ImageBitmapOptions).catch(() => createImageBitmap(blob));
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close?.();
  return c;
}

export function rotate(src: HTMLCanvasElement, quarterTurns: number): HTMLCanvasElement {
  const q = ((quarterTurns % 4) + 4) % 4;
  if (q === 0) return src;
  const c = document.createElement('canvas');
  c.width = q % 2 ? src.height : src.width;
  c.height = q % 2 ? src.width : src.height;
  const g = c.getContext('2d')!;
  g.translate(c.width / 2, c.height / 2);
  g.rotate((q * Math.PI) / 2);
  g.drawImage(src, -src.width / 2, -src.height / 2);
  return c;
}

/** rect in fracties 0..1 van breedte/hoogte */
export function crop(src: HTMLCanvasElement, r: { x: number; y: number; w: number; h: number }): HTMLCanvasElement {
  const x = Math.round(r.x * src.width), y = Math.round(r.y * src.height);
  const w = Math.max(8, Math.round(r.w * src.width)), h = Math.max(8, Math.round(r.h * src.height));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  c.getContext('2d')!.drawImage(src, x, y, w, h, 0, 0, w, h);
  return c;
}

/** Grijswaarden + contrast rekken (1e/99e percentiel), optioneel zwart-wit. */
export function enhance(src: HTMLCanvasElement, opts: { binarize?: boolean } = {}): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(src, 0, 0);
  const img = g.getImageData(0, 0, c.width, c.height);
  enhancePixels(img.data, opts.binarize ?? false);
  g.putImageData(img, 0, 0);
  return c;
}

/** Pure pixelbewerking (getest zonder browser). */
export function enhancePixels(d: Uint8ClampedArray, binarize: boolean): void {
  const hist = new Uint32Array(256);
  const n = d.length / 4;
  for (let i = 0; i < d.length; i += 4) {
    const v = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
    d[i] = d[i + 1] = d[i + 2] = v;
    hist[v]++;
  }
  let lo = 0, hi = 255, acc = 0;
  for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc > n * 0.01) { lo = v; break; } }
  acc = 0;
  for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc > n * 0.01) { hi = v; break; } }
  const span = Math.max(1, hi - lo);
  // Otsu-drempel voor zwart-wit
  let threshold = 128;
  if (binarize) {
    let sum = 0;
    for (let v = 0; v < 256; v++) sum += v * hist[v];
    let sumB = 0, wB = 0, best = 0;
    for (let v = 0; v < 256; v++) {
      wB += hist[v];
      if (!wB) continue;
      const wF = n - wB;
      if (!wF) break;
      sumB += v * hist[v];
      const mB = sumB / wB, mF = (sum - sumB) / wF;
      const between = wB * wF * (mB - mF) ** 2;
      if (between > best) { best = between; threshold = v; }
    }
    threshold = Math.round(((threshold - lo) / span) * 255);
  }
  for (let i = 0; i < d.length; i += 4) {
    let v = Math.round(((d[i] - lo) / span) * 255);
    v = Math.max(0, Math.min(255, v));
    if (binarize) v = v > threshold ? 255 : 0;
    d[i] = d[i + 1] = d[i + 2] = v;
  }
}

export interface PhotoQuality { ok: boolean; problems: string[]; brightness: number; sharpness: number }

/** Kwaliteitscontrole op een verkleinde kopie. */
export function photoQuality(src: HTMLCanvasElement): PhotoQuality {
  const s = Math.min(1, 600 / Math.max(src.width, src.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(src.width * s));
  c.height = Math.max(1, Math.round(src.height * s));
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(src, 0, 0, c.width, c.height);
  const { data } = g.getImageData(0, 0, c.width, c.height);
  return qualityFromPixels(data, c.width, c.height, Math.min(src.width, src.height));
}

export function qualityFromPixels(d: Uint8ClampedArray, w: number, h: number, shortSide: number): PhotoQuality {
  const gray = new Float32Array(w * h);
  let sum = 0;
  for (let i = 0; i < w * h; i++) {
    gray[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
    sum += gray[i];
  }
  const brightness = sum / (w * h);
  // Variantie van de Laplaciaan als maat voor scherpte
  let lap = 0, lap2 = 0, cnt = 0;
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const v = 4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - w] - gray[i + w];
      lap += v; lap2 += v * v; cnt++;
    }
  const sharpness = cnt ? lap2 / cnt - (lap / cnt) ** 2 : 0;
  const problems: string[] = [];
  if (brightness < 70) problems.push('De foto is te donker. Zoek meer licht.');
  if (brightness > 245) problems.push('De foto is te licht of overbelicht.');
  if (sharpness < 40) problems.push('De foto lijkt wazig. Houd de tablet stil en tik op het blad om scherp te stellen.');
  if (shortSide < 500) problems.push('De foto is erg klein. Kom wat dichterbij.');
  return { ok: problems.length === 0, problems, brightness, sharpness };
}

export function canvasToBlob(c: HTMLCanvasElement, type = 'image/jpeg', q = 0.85): Promise<Blob> {
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Kon afbeelding niet maken'))), type, q));
}
