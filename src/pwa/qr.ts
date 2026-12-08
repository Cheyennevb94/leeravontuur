// Kleine QR-encoder zonder externe bibliotheek (ISO/IEC 18004).
// Enkel wat het installatiecentrum nodig heeft: byte-modus, foutcorrectie M,
// versies 1 t/m 6 (tot 106 bytes, ruim genoeg voor een app-adres),
// met de standaard maskerkeuze (laagste strafpunten).
// Geeft een vierkante matrix terug: true = donker moduul. De stille zone
// (4 modules rand) zit er niet in; die voegt de weergave toe.

export type QrMatrix = boolean[][];

/** Per versie (index = versie): [totaal codewoorden, EC-codewoorden per blok, aantal blokken] voor niveau M. */
const M_TABLE: Record<number, { total: number; ecPerBlock: number; blocks: number }> = {
  1: { total: 26, ecPerBlock: 10, blocks: 1 },
  2: { total: 44, ecPerBlock: 16, blocks: 1 },
  3: { total: 70, ecPerBlock: 26, blocks: 1 },
  4: { total: 100, ecPerBlock: 18, blocks: 2 },
  5: { total: 134, ecPerBlock: 24, blocks: 2 },
  6: { total: 172, ecPerBlock: 16, blocks: 4 }
};
export const MAX_VERSION = 6;

/** Aantal datacodewoorden (zonder foutcorrectie) bij niveau M. */
export const dataCodewords = (version: number) => {
  const t = M_TABLE[version];
  return t.total - t.ecPerBlock * t.blocks;
};
/** Max. aantal bytes in byte-modus (4 bits modus + 8 bits lengte). */
export const byteCapacity = (version: number) => Math.floor((dataCodewords(version) * 8 - 12) / 8);

// ---------- Reed-Solomon over GF(256), polynoom 0x11d ----------
const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
}
export const gfMul = (a: number, b: number) => (a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]]);

/** Generatorpolynoom (a^0..a^(n-1)), hoogste macht eerst, leidende 1 weggelaten. */
function generator(degree: number): number[] {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], EXP[i]);
    }
    poly = next;
  }
  return poly.slice(1);
}

/** Foutcorrectiecodewoorden voor één blok. */
export function reedSolomon(data: number[], ecCount: number): number[] {
  const gen = generator(ecCount);
  const rem = new Array(ecCount).fill(0);
  for (const d of data) {
    const factor = d ^ rem.shift()!;
    rem.push(0);
    for (let i = 0; i < ecCount; i++) rem[i] ^= gfMul(gen[i], factor);
  }
  return rem;
}

// ---------- Formaatinformatie ----------
/** 15 bits formaatinformatie voor niveau M (bits 00) en masker 0..7. */
export function formatBits(mask: number): number {
  const data = (0b00 << 3) | mask;
  let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >> 9) & 1 ? 0x537 : 0);
  return ((data << 10) | (rem & 0x3ff)) ^ 0x5412;
}

// ---------- Codewoorden ----------
export function utf8Bytes(text: string): number[] {
  return Array.from(new TextEncoder().encode(text));
}

export function chooseVersion(byteLength: number): number {
  for (let v = 1; v <= MAX_VERSION; v++) if (byteLength <= byteCapacity(v)) return v;
  throw new Error(`Tekst te lang voor een QR-code tot versie ${MAX_VERSION} (max ${byteCapacity(MAX_VERSION)} bytes)`);
}

/** Datacodewoorden: modus, lengte, data, eindmarkering, opvulling 0xEC/0x11. */
export function encodeData(bytes: number[], version: number): number[] {
  const bits: number[] = [];
  const put = (val: number, len: number) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
  put(0b0100, 4);
  put(bytes.length, 8);
  for (const b of bytes) put(b, 8);
  const capacity = dataCodewords(version) * 8;
  put(0, Math.min(4, capacity - bits.length));
  while (bits.length % 8) bits.push(0);
  const out: number[] = [];
  for (let i = 0; i < bits.length; i += 8) out.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
  for (let pad = 0xec; out.length < dataCodewords(version); pad ^= 0xec ^ 0x11) out.push(pad);
  return out;
}

/** Splits in blokken, voegt foutcorrectie toe en verweeft (interleave). */
export function finalCodewords(data: number[], version: number): number[] {
  const { ecPerBlock, blocks } = M_TABLE[version];
  // Bij niveau M voor v1–6 zijn alle blokken even groot.
  const size = data.length / blocks;
  const dataBlocks = Array.from({ length: blocks }, (_, i) => data.slice(i * size, (i + 1) * size));
  const ecBlocks = dataBlocks.map((b) => reedSolomon(b, ecPerBlock));
  const out: number[] = [];
  for (let i = 0; i < size; i++) for (const b of dataBlocks) out.push(b[i]);
  for (let i = 0; i < ecPerBlock; i++) for (const b of ecBlocks) out.push(b[i]);
  return out;
}

// ---------- Matrix ----------
export const alignmentCenter = (version: number) => (version === 1 ? null : 4 * version + 10);

export interface Grid { size: number; mod: boolean[][]; fixed: boolean[][] }

/** Matrix met enkel de vaste patronen, plus welke modules vast (geen data) zijn. */
export function baseGrid(version: number): Grid {
  const size = 17 + 4 * version;
  const mod = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const fixed = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const set = (r: number, c: number, dark: boolean) => { mod[r][c] = dark; fixed[r][c] = true; };
  // Zoekpatronen + scheiding
  for (const [fr, fc] of [[0, 0], [0, size - 7], [size - 7, 0]]) {
    for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
      const rr = fr + r, cc = fc + c;
      if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue;
      const inRing = r >= 0 && r <= 6 && c >= 0 && c <= 6 && (r === 0 || r === 6 || c === 0 || c === 6);
      const inCore = r >= 2 && r <= 4 && c >= 2 && c <= 4;
      set(rr, cc, inRing || inCore);
    }
  }
  // Tijdpatronen
  for (let i = 8; i < size - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  // Uitlijningspatroon (versie 2–6: precies één)
  const a = alignmentCenter(version);
  if (a !== null) for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) set(a + r, a + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
  // Donker moduul
  set(size - 8, 8, true);
  // Formaatgebieden reserveren (worden later ingevuld)
  for (let i = 0; i < 9; i++) { if (!fixed[8][i]) set(8, i, false); if (!fixed[i][8]) set(i, 8, false); }
  for (let i = 0; i < 8; i++) { set(8, size - 1 - i, false); if (!fixed[size - 1 - i][8]) set(size - 1 - i, 8, false); }
  return { size, mod, fixed };
}

function placeData(g: Grid, codewords: number[]) {
  const bits: number[] = [];
  for (const cw of codewords) for (let i = 7; i >= 0; i--) bits.push((cw >>> i) & 1);
  let k = 0;
  let upward = true;
  for (let right = g.size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5; // verticaal tijdpatroon overslaan
    for (let n = 0; n < g.size; n++) {
      const r = upward ? g.size - 1 - n : n;
      for (const c of [right, right - 1]) {
        if (g.fixed[r][c]) continue;
        g.mod[r][c] = k < bits.length ? bits[k] === 1 : false; // restbits = 0
        k++;
      }
    }
    upward = !upward;
  }
}

const MASKS: ((r: number, c: number) => boolean)[] = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
];

function applyMask(g: Grid, mask: number): boolean[][] {
  const fn = MASKS[mask];
  return g.mod.map((row, r) => row.map((v, c) => (g.fixed[r][c] ? v : v !== fn(r, c))));
}

function drawFormat(m: boolean[][], mask: number) {
  const size = m.length;
  const bits = formatBits(mask);
  const bit = (i: number) => ((bits >>> i) & 1) === 1; // i = 0 is de minst significante bit
  // Kopie 1 rond het zoekpatroon linksboven
  for (let i = 0; i <= 5; i++) m[i][8] = bit(i);
  m[7][8] = bit(6);
  m[8][8] = bit(7);
  m[8][7] = bit(8);
  for (let i = 9; i < 15; i++) m[8][14 - i] = bit(i);
  // Kopie 2: rechtsboven en linksonder
  for (let i = 0; i < 8; i++) m[8][size - 1 - i] = bit(i);
  for (let i = 8; i < 15; i++) m[size - 15 + i][8] = bit(i);
  m[size - 8][8] = true; // donker moduul
}

/** Strafpunten volgens de vier regels van de standaard. */
export function penalty(m: boolean[][]): number {
  const size = m.length;
  let score = 0;
  // Regel 1: reeksen van 5+ gelijke modules in rij/kolom
  for (let r = 0; r < size; r++) for (const horiz of [true, false]) {
    let run = 1;
    for (let i = 1; i < size; i++) {
      const prev = horiz ? m[r][i - 1] : m[i - 1][r];
      const cur = horiz ? m[r][i] : m[i][r];
      if (cur === prev) run++;
      else { if (run >= 5) score += run - 2; run = 1; }
    }
    if (run >= 5) score += run - 2;
  }
  // Regel 2: 2x2-blokken
  for (let r = 0; r < size - 1; r++) for (let c = 0; c < size - 1; c++) {
    const v = m[r][c];
    if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) score += 3;
  }
  // Regel 3: 1011101 met 4 lichte modules ervoor of erna
  const P1 = [true, false, true, true, true, false, true, false, false, false, false];
  const P2 = [false, false, false, false, true, false, true, true, true, false, true];
  for (let r = 0; r < size; r++) for (let c = 0; c + 11 <= size; c++) {
    for (const horiz of [true, false]) {
      let a = true, b = true;
      for (let k = 0; k < 11; k++) {
        const v = horiz ? m[r][c + k] : m[c + k][r];
        if (v !== P1[k]) a = false;
        if (v !== P2[k]) b = false;
      }
      if (a) score += 40;
      if (b) score += 40;
    }
  }
  // Regel 4: verhouding donker/licht
  let dark = 0;
  for (const row of m) for (const v of row) if (v) dark++;
  const k = Math.floor(Math.abs((dark * 100) / (size * size) - 50) / 5);
  return score + k * 10;
}

export interface QrResult { version: number; mask: number; matrix: QrMatrix }

/**
 * Maakt een QR-code (byte-modus, niveau M).
 * @param opts.version vaste versie (anders de kleinste die past)
 * @param opts.mask vast masker 0..7 (anders het masker met de minste strafpunten)
 */
export function makeQr(text: string, opts: { version?: number; mask?: number } = {}): QrResult {
  const bytes = utf8Bytes(text);
  const version = opts.version ?? chooseVersion(bytes.length);
  if (version < 1 || version > MAX_VERSION) throw new Error('Versie moet 1 t/m 6 zijn');
  if (bytes.length > byteCapacity(version)) throw new Error('Tekst past niet in deze versie');
  const g = baseGrid(version);
  placeData(g, finalCodewords(encodeData(bytes, version), version));
  const candidates = opts.mask !== undefined ? [opts.mask] : [0, 1, 2, 3, 4, 5, 6, 7];
  let best: QrResult | null = null;
  let bestScore = Infinity;
  for (const mask of candidates) {
    const m = applyMask(g, mask);
    drawFormat(m, mask);
    const s = penalty(m);
    if (s < bestScore) { bestScore = s; best = { version, mask, matrix: m }; }
  }
  return best!;
}

/** SVG-pad (één <path>) voor de matrix, met stille zone van `quiet` modules. */
export function qrPath(matrix: QrMatrix, quiet = 4): { d: string; size: number } {
  let d = '';
  matrix.forEach((row, r) => row.forEach((v, c) => { if (v) d += `M${c + quiet} ${r + quiet}h1v1h-1z`; }));
  return { d, size: matrix.length + quiet * 2 };
}
