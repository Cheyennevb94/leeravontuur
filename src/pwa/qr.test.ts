import { describe, expect, it } from 'vitest';
import { alignmentCenter, baseGrid, byteCapacity, chooseVersion, formatBits, gfMul, makeQr, qrPath, reedSolomon, type QrMatrix } from './qr';

// ---- Onafhankelijke controle: een kleine QR-lezer voor byte-modus ----

const MASK_FNS: ((r: number, c: number) => boolean)[] = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
];
const BLOCKS: Record<number, [number, number]> = { 1: [1, 10], 2: [1, 16], 3: [1, 26], 4: [2, 18], 5: [2, 24], 6: [4, 16] };

/** Leest formaatbits (kopie 1, rond linksboven), MSB eerst. */
function readFormat(m: QrMatrix): number {
  const cells: [number, number][] = [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]];
  return cells.reduce((acc, [r, c]) => (acc << 1) | (m[r][c] ? 1 : 0), 0);
}
function readFormatCopy2(m: QrMatrix): number {
  const n = m.length;
  const cells: [number, number][] = [];
  for (let i = 0; i < 7; i++) cells.push([n - 1 - i, 8]);
  for (let i = 0; i < 8; i++) cells.push([8, n - 8 + i]);
  return cells.reduce((acc, [r, c]) => (acc << 1) | (m[r][c] ? 1 : 0), 0);
}

/** Syndroom-controle: een geldig RS-codewoord heeft wortels a^0..a^(ec-1). */
function syndromesZero(block: number[], ec: number): boolean {
  for (let i = 0; i < ec; i++) {
    let alphaI = 1;
    for (let k = 0; k < i; k++) alphaI = gfMul(alphaI, 2);
    let s = 0;
    for (const c of block) s = gfMul(s, alphaI) ^ c; // Horner
    if (s !== 0) return false;
  }
  return true;
}

function decode(m: QrMatrix): { text: string; mask: number; blocksOk: boolean } {
  const size = m.length;
  const version = (size - 17) / 4;
  const fmt = readFormat(m) ^ 0x5412;
  expect(fmt >> 13).toBe(0); // niveau M = 00
  const mask = (fmt >> 10) & 7;
  const fixed = baseGrid(version).fixed;
  const bits: number[] = [];
  let upward = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let n = 0; n < size; n++) {
      const r = upward ? size - 1 - n : n;
      for (const c of [right, right - 1]) if (!fixed[r][c]) bits.push((m[r][c] !== MASK_FNS[mask](r, c)) ? 1 : 0);
    }
    upward = !upward;
  }
  const cws: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) cws.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
  const [nb, ec] = BLOCKS[version];
  const total = { 1: 26, 2: 44, 3: 70, 4: 100, 5: 134, 6: 172 }[version]!;
  const dataLen = (total - nb * ec) / nb;
  const blocks = Array.from({ length: nb }, () => [] as number[]);
  let k = 0;
  for (let i = 0; i < dataLen; i++) for (let b = 0; b < nb; b++) blocks[b].push(cws[k++]);
  for (let i = 0; i < ec; i++) for (let b = 0; b < nb; b++) blocks[b].push(cws[k++]);
  const blocksOk = blocks.every((b) => syndromesZero(b, ec));
  const data = blocks.flatMap((b) => b.slice(0, dataLen));
  // byte-modus: 0100, 8 bits lengte
  const bitStr = data.map((d) => d.toString(2).padStart(8, '0')).join('');
  expect(bitStr.slice(0, 4)).toBe('0100');
  const len = parseInt(bitStr.slice(4, 12), 2);
  const bytes = Array.from({ length: len }, (_, i) => parseInt(bitStr.slice(12 + i * 8, 20 + i * 8), 2));
  return { text: new TextDecoder().decode(new Uint8Array(bytes)), mask, blocksOk };
}

function expectFinder(m: QrMatrix, r0: number, c0: number) {
  for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) {
    const ring = r === 0 || r === 6 || c === 0 || c === 6;
    const core = r >= 2 && r <= 4 && c >= 2 && c <= 4;
    expect(m[r0 + r][c0 + c], `zoekpatroon ${r0},${c0} @ ${r},${c}`).toBe(ring || core);
  }
}

describe('QR-encoder', () => {
  it('Reed-Solomon klopt met het gekende voorbeeld (HELLO WORLD 1-M, thonky.com)', () => {
    const data = [32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17];
    expect(reedSolomon(data, 10)).toEqual([196, 35, 39, 119, 235, 215, 231, 226, 93, 23]);
  });

  it('formaatinformatie voor niveau M komt overeen met de tabel uit de standaard', () => {
    const table = ['101010000010010', '101000100100101', '101111001111100', '101101101001011', '100010111111001', '100000011001110', '100111110010111', '100101010100000'];
    table.forEach((bits, mask) => expect(formatBits(mask).toString(2).padStart(15, '0')).toBe(bits));
  });

  it('versie 1-M "HELLO WORLD" (byte-modus): 21×21, zoekpatronen, tijdpatronen, formaat en inhoud', () => {
    const { version, mask, matrix } = makeQr('HELLO WORLD');
    expect(version).toBe(1);
    expect(matrix.length).toBe(21);
    expectFinder(matrix, 0, 0);
    expectFinder(matrix, 0, 14);
    expectFinder(matrix, 14, 0);
    // scheidingslijnen licht
    for (let i = 0; i < 8; i++) { expect(matrix[7][i]).toBe(false); expect(matrix[i][7]).toBe(false); expect(matrix[7][20 - i]).toBe(false); expect(matrix[20 - i][7]).toBe(false); }
    // tijdpatronen afwisselend, beginnend met donker
    for (let i = 8; i <= 12; i++) { expect(matrix[6][i]).toBe(i % 2 === 0); expect(matrix[i][6]).toBe(i % 2 === 0); }
    // donker moduul
    expect(matrix[13][8]).toBe(true);
    // beide kopieën van de formaatinformatie zijn gelijk en kloppen met het masker
    expect(readFormat(matrix)).toBe(formatBits(mask));
    expect(readFormatCopy2(matrix)).toBe(formatBits(mask));
    const d = decode(matrix);
    expect(d.mask).toBe(mask);
    expect(d.blocksOk).toBe(true);
    expect(d.text).toBe('HELLO WORLD');
  });

  it('elk masker geeft een leesbare code; de keuze is het masker met de laagste strafpunten', () => {
    for (let mask = 0; mask < 8; mask++) {
      const q = makeQr('HELLO WORLD', { mask });
      expect(q.mask).toBe(mask);
      expect(decode(q.matrix).text).toBe('HELLO WORLD');
    }
  });

  it('versies 2–6 (ook met meerdere blokken): uitlijningspatroon en leesbare inhoud', () => {
    for (let v = 2; v <= 6; v++) {
      const text = 'https://lv.be/' + 'x'.repeat(byteCapacity(v) - 14);
      expect(chooseVersion(new TextEncoder().encode(text).length)).toBe(v);
      const { matrix, version } = makeQr(text);
      expect(version).toBe(v);
      expect(matrix.length).toBe(17 + 4 * v);
      const a = alignmentCenter(v)!;
      for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) expect(matrix[a + r][a + c]).toBe(Math.max(Math.abs(r), Math.abs(c)) !== 1);
      const d = decode(matrix);
      expect(d.blocksOk).toBe(true);
      expect(d.text).toBe(text);
    }
  });

  it('UTF-8 tekst en te lange tekst', () => {
    expect(decode(makeQr('Één leeravontuur ✓').matrix).text).toBe('Één leeravontuur ✓');
    expect(() => makeQr('x'.repeat(byteCapacity(6) + 1))).toThrow();
  });

  it('SVG-pad heeft stille zone', () => {
    const { matrix } = makeQr('A');
    const { size, d } = qrPath(matrix);
    expect(size).toBe(29);
    expect(d.startsWith('M4 4h1v1h-1z')).toBe(true); // linksboven = donker hoekje van het zoekpatroon
  });
});
