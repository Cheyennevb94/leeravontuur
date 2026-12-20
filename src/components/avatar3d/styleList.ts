// Avatarstijlen als lijst, zonder Three.js (licht genoeg voor elk scherm).
// 'held' = upgrade december 2026: zachte toonshading, groot vriendelijk hoofd,
// knipperende ogen. De drie stijlen van 13/12 blijven kiesbaar.
export type AvatarStyle = 'held' | 'verhaal' | 'cartoon' | 'fantasie';

export const AVATAR_STYLES: { id: AvatarStyle; title: string; short: string; sub: string }[] = [
  { id: 'held', title: 'Held', short: 'Held', sub: 'Zacht getekend, met grote stralende ogen. Knippert, ademt en juicht mee.' },
  { id: 'verhaal', title: 'Verhaalheld', short: 'Verhaal', sub: 'Zoals in een prentenboek: echte verhoudingen en zachte stoffen.' },
  { id: 'cartoon', title: 'Cartoonheld', short: 'Cartoon', sub: 'Vrolijk en expressief, met duidelijke lijnen en grote gebaren.' },
  { id: 'fantasie', title: 'Fantasieheld', short: 'Fantasie', sub: 'Een avonturier met een cape die past bij de wereld van de maand.' }
];

export function isAvatarStyle(x: unknown): x is AvatarStyle {
  return x === 'held' || x === 'verhaal' || x === 'cartoon' || x === 'fantasie';
}
