// Originele SVG-avatars. Alle kapsels, kleuren en accessoires zijn voor
// iedereen beschikbaar, los van jongen of meisje.
export interface AvatarParts {
  skin: number;
  hair: number;
  hairColor: number;
  shirt: number;
  eyes: number;
}

export const SKINS = ['#fde2c8', '#f2c49b', '#d9a066', '#a86b3c', '#6b3f22'];
export const HAIR_COLORS = ['#2b1d14', '#5b3a1e', '#a0522d', '#e2b04a', '#d4d4d4', '#7c3aed'];
export const SHIRTS = ['#2563eb', '#dc2626', '#16a34a', '#f59e0b', '#db2777', '#0e7490', '#6d28d9', '#334155'];
export const HAIR_STYLES = ['Kort', 'Krullen', 'Paardenstaart', 'Twee staartjes', 'Lang', 'Hoofddoek', 'Stekels', 'Opgebonden'];
export const EYE_STYLES = ['Rond', 'Lachend', 'Met wimpers'];

export const DEFAULT_PARTS: AvatarParts = { skin: 1, hair: 0, hairColor: 1, shirt: 0, eyes: 0 };

export const ACCESSORY_ART: Record<string, { title: string; level: number; price?: number }> = {
  pet: { title: 'Pet', level: 2 },
  strik: { title: 'Strik', level: 2 },
  bril: { title: 'Zonnebril', level: 3 },
  helm: { title: 'Fietshelm', level: 4 },
  kroon: { title: 'Kroon', level: 5 },
  hoed: { title: 'Hoge hoed', level: 6 },
  sjaal: { title: 'Sjaal', level: 7 },
  medaille: { title: 'Medaille', level: 8 },
  raket: { title: 'Raketrugzak', level: 10 },
  toverstaf: { title: 'Toverstaf', level: 12 },
  koptelefoon: { title: 'Koptelefoon', level: 1, price: 30 },
  bloem: { title: 'Bloem in het haar', level: 1, price: 30 },
  sterren: { title: 'Sterrenbril', level: 1, price: 40 },
  cape: { title: 'Heldencape', level: 1, price: 60 },
  voetbal: { title: 'Voetbal', level: 1, price: 40 },
  vlinder: { title: 'Vlindervleugels', level: 1, price: 60 }
};

function Hair({ style, color, front }: { style: number; color: string; front: boolean }) {
  // front = laag voor het gezicht (pony), anders achter het hoofd
  switch (style) {
    case 0: // kort
      return front ? <path d="M34 46 Q40 22 64 22 Q88 22 94 46 Q80 34 64 36 Q46 34 34 46Z" fill={color} /> : null;
    case 1: // krullen
      return front ? (
        <g fill={color}>
          {[30, 40, 52, 64, 76, 88, 98].map((x, i) => <circle key={i} cx={x} cy={i % 2 ? 30 : 36} r="11" />)}
        </g>
      ) : <g fill={color}>{[28, 100].map((x) => <circle key={x} cx={x} cy={56} r="11" />)}</g>;
    case 2: // paardenstaart
      return front ? <path d="M34 48 Q38 20 64 20 Q92 20 94 48 Q76 30 50 38 Z" fill={color} /> : <path d="M94 40 Q118 50 106 88 Q100 70 92 58 Z" fill={color} />;
    case 3: // twee staartjes
      return front ? <path d="M34 48 Q38 20 64 20 Q92 20 94 48 Q64 30 34 48Z" fill={color} /> : (
        <g fill={color}><ellipse cx="22" cy="58" rx="10" ry="18" /><ellipse cx="106" cy="58" rx="10" ry="18" /></g>
      );
    case 4: // lang
      return front ? <path d="M32 52 Q34 18 64 18 Q94 18 96 52 Q80 30 64 32 Q48 30 32 52Z" fill={color} /> : <path d="M28 46 Q24 100 40 112 L88 112 Q104 100 100 46 Z" fill={color} />;
    case 5: // hoofddoek
      return front ? <path d="M28 64 Q26 18 64 16 Q102 18 100 64 Q96 40 64 36 Q32 40 28 64Z" fill={color} /> : <path d="M24 60 Q20 112 64 118 Q108 112 104 60 Q104 100 64 104 Q24 100 24 60Z" fill={color} />;
    case 6: // stekels
      return front ? <path d="M32 46 L36 24 L46 34 L52 16 L62 32 L70 14 L78 32 L88 20 L90 36 L98 30 L94 48 Q64 34 32 46Z" fill={color} /> : null;
    default: // opgebonden knot
      return front ? <path d="M34 46 Q40 24 64 24 Q88 24 94 46 Q64 34 34 46Z" fill={color} /> : <circle cx="64" cy="14" r="12" fill={color} />;
  }
}

function Accessory({ id }: { id: string }) {
  switch (id) {
    case 'pet':
      return <g><path d="M34 40 Q36 16 64 16 Q92 16 94 40 Z" fill="#dc2626" /><path d="M86 38 Q108 38 112 44 L88 44 Z" fill="#991b1b" /></g>;
    case 'strik':
      return <g transform="translate(86 26)"><path d="M0 0 L-12 -8 L-12 8 Z M0 0 L12 -8 L12 8 Z" fill="#ec4899" /><circle r="4" fill="#be185d" /></g>;
    case 'bril':
      return <g fill="#111827"><rect x="38" y="52" width="20" height="12" rx="4" /><rect x="70" y="52" width="20" height="12" rx="4" /><rect x="56" y="55" width="16" height="3" /></g>;
    case 'sterren':
      return <g fill="#f59e0b" stroke="#92400e" strokeWidth="1.5"><path d="M48 48 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1z" /><path d="M80 48 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1z" /></g>;
    case 'helm':
      return <g><path d="M30 46 Q32 12 64 12 Q96 12 98 46 Z" fill="#0ea5e9" /><path d="M40 22 L48 40 M64 14 L64 38 M88 22 L80 40" stroke="#e0f2fe" strokeWidth="4" /></g>;
    case 'kroon':
      return <path d="M40 30 L44 8 L54 22 L64 4 L74 22 L84 8 L88 30 Z" fill="#facc15" stroke="#a16207" strokeWidth="2" />;
    case 'hoed':
      return <g fill="#1f2937"><rect x="44" y="0" width="40" height="30" rx="3" /><rect x="32" y="28" width="64" height="7" rx="3" /><rect x="44" y="20" width="40" height="5" fill="#dc2626" /></g>;
    case 'sjaal':
      return <g fill="#dc2626"><rect x="40" y="92" width="48" height="10" rx="5" /><rect x="74" y="96" width="10" height="22" rx="4" /></g>;
    case 'medaille':
      return <g><path d="M58 98 L64 110 L70 98" stroke="#2563eb" strokeWidth="5" fill="none" /><circle cx="64" cy="114" r="7" fill="#facc15" stroke="#a16207" strokeWidth="2" /></g>;
    case 'raket':
      return <g transform="translate(100 70)"><path d="M0 -16 Q8 -6 8 10 L-8 10 Q-8 -6 0 -16Z" fill="#e5e7eb" stroke="#475569" strokeWidth="2" /><path d="M-6 10 L0 22 L6 10Z" fill="#f97316" /></g>;
    case 'toverstaf':
      return <g transform="translate(102 84) rotate(-30)"><rect x="-2" y="-2" width="4" height="34" fill="#4c1d95" /><path d="M0 -14 l4 9 10 1 -7 7 2 10 -9 -5 -9 5 2 -10 -7 -7 10 -1z" fill="#facc15" /></g>;
    case 'koptelefoon':
      return <g fill="#334155"><path d="M30 60 Q30 14 64 14 Q98 14 98 60" fill="none" stroke="#334155" strokeWidth="6" /><rect x="24" y="52" width="12" height="20" rx="5" /><rect x="92" y="52" width="12" height="20" rx="5" /></g>;
    case 'bloem':
      return <g transform="translate(40 30)">{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 6} cy={Math.sin((a * Math.PI) / 180) * 6} r="5" fill="#f472b6" />)}<circle r="4" fill="#facc15" /></g>;
    case 'cape':
      return <path d="M36 96 Q20 124 28 128 L100 128 Q108 124 92 96 Z" fill="#b91c1c" opacity=".9" />;
    case 'voetbal':
      return <g transform="translate(104 108)"><circle r="11" fill="#fff" stroke="#111" strokeWidth="2" /><path d="M0 -5 l5 3 -2 6 -6 0 -2 -6z" fill="#111" /></g>;
    case 'vlinder':
      return <g fill="#a855f7" opacity=".85"><ellipse cx="22" cy="96" rx="14" ry="20" /><ellipse cx="106" cy="96" rx="14" ry="20" /></g>;
    default:
      return null;
  }
}

const BEHIND = new Set(['cape', 'vlinder', 'raket']);

export function AvatarArt({ parts = DEFAULT_PARTS, accessories = [], size = 96, label }: { parts?: AvatarParts; accessories?: string[]; size?: number; label?: string }) {
  const hair = HAIR_COLORS[parts.hairColor] ?? HAIR_COLORS[0];
  const skin = SKINS[parts.skin] ?? SKINS[0];
  const shirt = SHIRTS[parts.shirt] ?? SHIRTS[0];
  return (
    <svg viewBox="0 0 128 128" width={size} height={size} role="img" aria-label={label ?? 'Avatar'} className="shrink-0">
      <circle cx="64" cy="64" r="64" fill="var(--c-soft)" />
      {accessories.filter((a) => BEHIND.has(a)).map((a) => <Accessory key={a} id={a} />)}
      <Hair style={parts.hair} color={hair} front={false} />
      {/* romp */}
      <path d="M26 128 Q28 96 64 94 Q100 96 102 128 Z" fill={shirt} />
      <rect x="56" y="82" width="16" height="16" rx="6" fill={skin} />
      {/* hoofd */}
      <ellipse cx="64" cy="58" rx="32" ry="34" fill={skin} />
      <ellipse cx="31" cy="60" rx="5" ry="7" fill={skin} />
      <ellipse cx="97" cy="60" rx="5" ry="7" fill={skin} />
      {/* ogen */}
      {parts.eyes === 1 ? (
        <g stroke="#1f2937" strokeWidth="3.5" fill="none" strokeLinecap="round"><path d="M43 60 Q49 54 55 60" /><path d="M73 60 Q79 54 85 60" /></g>
      ) : (
        <g>
          <circle cx="49" cy="60" r="5" fill="#1f2937" /><circle cx="79" cy="60" r="5" fill="#1f2937" />
          <circle cx="50.5" cy="58.5" r="1.6" fill="#fff" /><circle cx="80.5" cy="58.5" r="1.6" fill="#fff" />
          {parts.eyes === 2 && <g stroke="#1f2937" strokeWidth="2" strokeLinecap="round"><path d="M43 54 l-3 -3 M47 52 l-1 -4 M85 54 l3 -3 M81 52 l1 -4" /></g>}
        </g>
      )}
      <circle cx="42" cy="72" r="5" fill="#f9a8b8" opacity=".6" /><circle cx="86" cy="72" r="5" fill="#f9a8b8" opacity=".6" />
      <path d="M54 76 Q64 86 74 76" fill="none" stroke="#7f1d1d" strokeWidth="3.5" strokeLinecap="round" />
      <Hair style={parts.hair} color={hair} front />
      {accessories.filter((a) => !BEHIND.has(a)).map((a) => <Accessory key={a} id={a} />)}
    </svg>
  );
}

// ===========================================================================
// 8.0: hoogwaardige 2D-weergave van het volledige uiterlijk (AvatarLook).
// Gebruikt als WebGL ontbreekt, tijdens tests, als 2D gekozen is, en op
// kleine plekken. Zelfde keuzes als in 3D: kapsels, hoofddoeken, kleren,
// kostuums, seizoenskleding, accessoires en huisdieren.
// ===========================================================================
import { useId } from 'react';
import {
  CLOTH_COLORS as LC, EYE_COLORS as LE, HAIR_COLORS as LH, OUTFIT_BY_ID as LO, PET_BY_ID as LP, SKIN_TONES as LS, isScarf as lookIsScarf,
  type AvatarLook
} from '../../domain/avatar';

function tint(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(v + (amt > 0 ? (255 - v) * amt : v * amt))));
  return `#${[ch(n >> 16), ch((n >> 8) & 255), ch(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

interface Flat { torso: string; sleeve: 'geen' | 'kort' | 'lang'; sleeveColor: string; leg: 'huid' | 'lang' | 'kort'; legColor: string; skirt?: { color: string; len: number; flare: number }; shoe: string; jacket?: string; stripes?: string; stars?: string; extras: Set<string>; c3: string; c2: string }

function flatClothes(l: AvatarLook): Flat {
  const C = (i: number) => LC[i].hex;
  const o = l.outfit !== 'geen' ? LO[l.outfit] : undefined;
  if (!o) {
    const f: Flat = { torso: C(l.topColor), sleeve: l.top === 'tshirt' ? 'kort' : 'lang', sleeveColor: C(l.topColor), leg: l.bottom === 'kortebroek' ? 'kort' : l.bottom === 'rokje' ? 'huid' : 'lang', legColor: C(l.bottomColor), shoe: C(l.shoeColor), extras: new Set(), c2: '#fff', c3: '#ffd166' };
    if (l.top === 'hoodie') f.extras.add('hood');
    if (l.top === 'blouse' || l.top === 'trui') f.extras.add('collar');
    if (l.bottom === 'rokje') f.skirt = { color: C(l.bottomColor), len: 26, flare: 12 };
    if (l.bottom === 'tuinbroek') f.extras.add('bib');
    if (l.dress !== 'geen') { f.torso = f.sleeveColor = C(l.dressColor); f.sleeve = l.dress === 'zomerjurk' ? 'geen' : 'kort'; f.leg = 'huid'; f.skirt = { color: C(l.dressColor), len: l.dress === 'feestjurk' ? 44 : 36, flare: l.dress === 'feestjurk' ? 30 : 18 }; f.extras.delete('hood'); f.extras.delete('bib'); }
    if (l.jacket !== 'geen') { f.jacket = C(l.jacketColor); if (l.jacket !== 'vest') { f.sleeve = 'lang'; f.sleeveColor = f.jacket; } }
    return f;
  }
  const [a, b, x] = o.colors;
  const f: Flat = { torso: a, sleeve: 'lang', sleeveColor: a, leg: 'lang', legColor: a, shoe: b, extras: new Set(), c2: b, c3: x };
  const set = (...e: string[]) => e.forEach((v) => f.extras.add(v));
  switch (o.id) {
    case 'pyjama-sterren': f.stars = x; break;
    case 'pyjama-strepen': f.torso = f.sleeveColor = f.legColor = b; f.stripes = a; break;
    case 'onesie-beer': set('belly', 'hoodears'); break;
    case 'avonturier': f.sleeve = 'kort'; f.leg = 'kort'; f.legColor = b; f.jacket = b; f.shoe = x; set('belt', 'explorerhat'); break;
    case 'sport': f.sleeve = 'kort'; f.leg = 'kort'; set('number', 'cap'); break;
    case 'prinses': f.sleeve = 'kort'; f.leg = 'huid'; f.skirt = { color: a, len: 48, flare: 34 }; f.shoe = x; set('belt', 'tiara', 'puff'); break;
    case 'prins': f.legColor = b; f.shoe = '#3d405b'; set('buttons', 'cape', 'crown', 'sash'); break;
    case 'ridder': f.legColor = '#8d99ae'; f.shoe = '#8d99ae'; set('emblem', 'shield', 'belt'); break;
    case 'astronaut': f.shoe = '#f4f6fb'; set('zip', 'emblem', 'astrohelm'); break;
    case 'piraat': f.stripes = b; f.legColor = x; f.jacket = x; f.shoe = '#2b2d42'; set('belt', 'bandana'); break;
    case 'tovenaar': f.stars = b; f.leg = 'huid'; f.skirt = { color: a, len: 56, flare: 18 }; set('wizardhat', 'belt'); break;
    case 'superheld': f.legColor = b; set('emblem', 'cape', 'belt'); break;
    case 'seizoen-leerbos': f.legColor = b; f.jacket = a; f.shoe = x; set('hood'); break;
    case 'seizoen-drakenland': set('belly', 'horns'); f.shoe = a; break;
    case 'seizoen-dinowereld': set('belly', 'spikes'); f.shoe = a; break;
    case 'seizoen-sneeuwrijk': f.jacket = a; set('scarf', 'beanie'); break;
    case 'seizoen-ruimte': f.stars = x; set('belt', 'antenna'); break;
    case 'seizoen-kasteel': f.torso = f.sleeveColor = b; f.legColor = a; f.shoe = a; set('cape', 'belt', 'buttons'); break;
    case 'seizoen-safari': f.sleeve = 'kort'; f.leg = 'kort'; f.shoe = x; set('explorerhat', 'belt'); break;
    case 'seizoen-onderwater': f.stripes = x; f.shoe = x; set('zip', 'goggles'); break;
    case 'seizoen-wolkenrijk': f.stripes = 'regenboog'; f.legColor = '#f9f7f3'; f.shoe = '#ffffff'; break;
    case 'seizoen-kampioenen': set('zip', 'medal'); break;
    case 'seizoen-schateiland': f.sleeve = 'kort'; f.leg = 'kort'; f.legColor = b; f.shoe = x; set('strawhat', 'lei'); break;
    case 'seizoen-vakantie': f.sleeve = 'kort'; f.leg = 'kort'; f.legColor = b; f.shoe = x; set('cap', 'backpack'); break;
  }
  return f;
}

function Star({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) {
  const pts = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? r * 0.45 : r; return `${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr).toFixed(1)}`; }).join(' ');
  return <polygon points={pts} fill={fill} />;
}

function Pet2D({ id }: { id: string }) {
  const p = LP[id];
  if (!p) return null;
  const [a, b, x] = p.colors;
  const dark = '#2f2f3a';
  const ears = () => {
    switch (id) {
      case 'kat': case 'vos': return <g fill={a}><path d="M-20 -14 L-16 -34 L-4 -20Z" /><path d="M20 -14 L16 -34 L4 -20Z" /><path d="M-15 -18 L-14 -28 L-8 -20Z" fill={id === 'vos' ? x : '#ffc2d1'} /><path d="M15 -18 L14 -28 L8 -20Z" fill={id === 'vos' ? x : '#ffc2d1'} /></g>;
      case 'konijn': return <g><ellipse cx="-9" cy="-34" rx="6" ry="16" fill={a} /><ellipse cx="9" cy="-34" rx="6" ry="16" fill={a} /><ellipse cx="-9" cy="-33" rx="3" ry="11" fill={b} /><ellipse cx="9" cy="-33" rx="3" ry="11" fill={b} /></g>;
      case 'panda': return <g fill={dark}><circle cx="-17" cy="-17" r="7" /><circle cx="17" cy="-17" r="7" /></g>;
      case 'uil': return <g fill={a}><path d="M-18 -10 L-16 -28 L-6 -16Z" /><path d="M18 -10 L16 -28 L6 -16Z" /></g>;
      case 'draak': return <g fill="#fff1b8"><path d="M-12 -18 L-16 -32 L-6 -20Z" /><path d="M12 -18 L16 -32 L6 -20Z" /></g>;
      case 'eenhoorn': return <g><path d="M-3 -20 L0 -44 L3 -20Z" fill="#ffd166" stroke="#e0a800" strokeWidth="1" /><g fill="#c9a7ff"><circle cx="-14" cy="-16" r="6" /><circle cx="-18" cy="-6" r="6" fill="#ff9ccf" /><circle cx="-20" cy="5" r="5" fill="#7bd3f2" /></g></g>;
      default: return null;
    }
  };
  return (
    <g>
      <ellipse cx="0" cy="44" rx="26" ry="5" fill="#46285a" opacity=".15" />
      {id === 'draak' && <g fill={x}><path d="M-14 12 Q-40 -6 -34 22 Q-26 14 -14 22Z" /><path d="M14 12 Q40 -6 34 22 Q26 14 14 22Z" /></g>}
      {id === 'vos' && <g><ellipse cx="-24" cy="28" rx="10" ry="18" fill={a} transform="rotate(-40 -24 28)" /><ellipse cx="-32" cy="16" rx="5" ry="6" fill={b} /></g>}
      <ellipse cx="0" cy="26" rx="20" ry="20" fill={a} />
      <ellipse cx="0" cy="28" rx="12" ry="13" fill={id === 'panda' ? '#fff' : b} />
      {id === 'panda' && <g fill={dark}><ellipse cx="-16" cy="26" rx="6" ry="10" /><ellipse cx="16" cy="26" rx="6" ry="10" /></g>}
      {ears()}
      <ellipse cx="0" cy="-4" rx="24" ry="21" fill={a} />
      {id === 'panda' && <g fill={dark}><ellipse cx="-9" cy="-3" rx="7" ry="8" transform="rotate(25 -9 -3)" /><ellipse cx="9" cy="-3" rx="7" ry="8" transform="rotate(-25 9 -3)" /></g>}
      {id === 'uil' && <g fill={b}><circle cx="-9" cy="-4" r="9" /><circle cx="9" cy="-4" r="9" /></g>}
      {(['kat', 'vos', 'konijn', 'eenhoorn', 'draak'].includes(id)) && <ellipse cx="0" cy="6" rx="9" ry="6" fill={id === 'draak' ? a : b} />}
      {[-1, 1].map((s) => (
        <g key={s}>
          <ellipse cx={s * 9} cy="-4" rx="5" ry="6.5" fill="#1f1526" />
          <ellipse cx={s * 9} cy="-3" rx="3.6" ry="4.6" fill={id === 'uil' ? '#ffb300' : '#5a3d2b'} />
          <circle cx={s * 9 - 1.8} cy="-6.5" r="1.8" fill="#fff" />
          <circle cx={s * 9 + 1.6} cy="-1" r=".9" fill="#fff" />
          <ellipse cx={s * 15} cy="5" rx="4" ry="2.4" fill="#ff8fa3" opacity=".55" />
        </g>
      ))}
      {id === 'uil' ? <path d="M-3 4 L3 4 L0 10Z" fill={x} /> : <ellipse cx="0" cy="4" rx="2.4" ry="1.8" fill={id === 'panda' || id === 'vos' ? dark : '#ff8fab'} />}
    </g>
  );
}

/** Los huisdier (2D), bv. voor de knoppen in de kledingkast. */
export function PetArt({ id, size = 64, label }: { id: string; size?: number; label?: string }) {
  return (
    <svg viewBox="-46 -50 92 100" width={size} height={size} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} className="shrink-0">
      <Pet2D id={id} />
    </svg>
  );
}

/**
 * Statische 2D-avatar (SVG). `framing="portret"` = hoofd en schouders (rond icoon),
 * `volledig` = heel het figuur met huisdier.
 */
export function LookArt({ look, size = 96, label, framing = 'portret', round = true }: { look: AvatarLook; size?: number; label?: string; framing?: 'portret' | 'volledig' | 'buste'; round?: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const skin = LS[look.skin]?.hex ?? LS[3].hex;
  const hair = LH[look.hairColor]?.hex ?? LH[1].hex;
  const scarf = LC[look.scarfColor]?.hex ?? LC[6].hex;
  const iris = LE[look.eyeColor]?.hex ?? LE[0].hex;
  const f = flatClothes(look);
  const acc = new Set(look.accessories);
  const scarfOn = lookIsScarf(look.hair);
  const headAcc = look.accessories.some((a) => ['pet', 'helm', 'kroon', 'hoed', 'muts', 'zonnehoed', 'koptelefoon', 'tiara'].includes(a));
  const ex = (k: string) => f.extras.has(k) && !(headAcc && ['crown', 'tiara', 'explorerhat', 'wizardhat', 'bandana', 'cap', 'beanie', 'strawhat'].includes(k));
  const pet = framing === 'volledig' && look.pet !== 'geen';
  const vb = framing === 'portret' ? '38 8 124 124' : framing === 'buste' ? '22 10 156 156' : pet ? '10 0 250 250' : '0 0 200 250';
  const rx = look.face === 'breed' ? 60 : look.face === 'ovaal' ? 50 : 55;
  const ry = look.face === 'ovaal' ? 57 : look.face === 'breed' ? 50 : 53;
  const HX = 100, HY = 74;
  const len = look.hairLength === 'kort' ? 0.75 : look.hairLength === 'lang' ? 1.35 : 1;
  const fill = (base: string) => (f.stripes ? `url(#st${uid})` : f.stars ? `url(#sr${uid})` : base);
  const top = HY - ry;
  const lift = look.hair === 'afro' ? 22 : look.hair === 'krullen' ? 8 : look.hair === 'knot' ? 6 : 2;

  const backHair = () => {
    if (scarfOn) return <path d={`M${HX - 66} ${HY} Q${HX - 70} ${HY + 70} ${HX - 46} ${HY + 86} L${HX + 46} ${HY + 86} Q${HX + 70} ${HY + 70} ${HX + 66} ${HY} Z`} fill={scarf} />;
    switch (look.hair) {
      case 'lang': return <path d={`M${HX - 58} ${HY - 10} Q${HX - 66} ${HY + 50 * len} ${HX - 50} ${HY + 62 * len} L${HX + 50} ${HY + 62 * len} Q${HX + 66} ${HY + 50 * len} ${HX + 58} ${HY - 10} Z`} fill={hair} />;
      case 'paardenstaart': return <path d={`M${HX + 40} ${HY - 36} Q${HX + 82} ${HY} ${HX + 62} ${HY + 50 * len} Q${HX + 56} ${HY + 20} ${HX + 44} ${HY - 4} Z`} fill={hair} />;
      case 'staartjes': return <g fill={hair}><ellipse cx={HX - 66} cy={HY + 6} rx="13" ry={22 * len} /><ellipse cx={HX + 66} cy={HY + 6} rx="13" ry={22 * len} /></g>;
      case 'knot': return <circle cx={HX} cy={top - 4} r="19" fill={hair} />;
      case 'afro': return <g fill={hair}>{Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return <circle key={i} cx={HX + Math.cos(a) * 58} cy={HY - 14 + Math.sin(a) * 54} r="24" />; })}<ellipse cx={HX} cy={HY - 14} rx="70" ry="64" /></g>;
      case 'krullen': return <g fill={hair}>{Array.from({ length: 12 }, (_, i) => { const a = Math.PI * (0.95 + (i / 11) * 1.1); return <circle key={i} cx={HX + Math.cos(a) * 56} cy={HY - 6 + Math.sin(a) * 52} r="16" />; })}{len > 1 && [-1, 1].map((s) => <g key={s}><circle cx={HX + s * 58} cy={HY + 20} r="14" /><circle cx={HX + s * 56} cy={HY + 42} r="13" /></g>)}</g>;
      case 'vlechten': return null;
      default: return null;
    }
  };
  const frontHair = () => {
    if (scarfOn) {
      return (
        <g>
          <path d={`M${HX - 64} ${HY + 8} Q${HX - 66} ${top - 14} ${HX} ${top - 14} Q${HX + 66} ${top - 14} ${HX + 64} ${HY + 8} Q${HX + 58} ${HY + 60} ${HX} ${HY + 62} Q${HX - 58} ${HY + 60} ${HX - 64} ${HY + 8} Z M${HX - 42} ${HY + 2} Q${HX - 44} ${HY - 40} ${HX} ${HY - 42} Q${HX + 44} ${HY - 40} ${HX + 42} ${HY + 2} Q${HX + 40} ${HY + 44} ${HX} ${HY + 48} Q${HX - 40} ${HY + 44} ${HX - 42} ${HY + 2} Z`} fill={scarf} fillRule="evenodd" />
          {look.hair === 'hoofddoek' && <ellipse cx={HX} cy={HY + 3} rx="44" ry="47" fill="none" stroke={tint(scarf, -0.15)} strokeWidth="4" />}
          {look.hair === 'hoofddoek-sport' && <ellipse cx={HX} cy={HY + 3} rx="44" ry="47" fill="none" stroke="#fff" strokeWidth="2.5" />}
          {look.hair === 'hoofddoek-wikkel' && <g fill="none" stroke={tint(scarf, 0.18)} strokeWidth="7" strokeLinecap="round"><path d={`M${HX - 58} ${HY - 24} Q${HX} ${top - 30} ${HX + 58} ${HY - 34}`} /><path d={`M${HX - 56} ${HY - 40} Q${HX + 6} ${top - 20} ${HX + 54} ${HY - 18}`} /></g>}
        </g>
      );
    }
    const capPath = `M${HX - rx - 4} ${HY + 4} Q${HX - rx - 6} ${top - 8} ${HX} ${top - 8} Q${HX + rx + 6} ${top - 8} ${HX + rx + 4} ${HY + 4}`;
    switch (look.hair) {
      case 'heelkort': return <path d={`M${HX - rx + 2} ${HY - 10} Q${HX - rx} ${top - 2} ${HX} ${top - 3} Q${HX + rx} ${top - 2} ${HX + rx - 2} ${HY - 10} Q${HX} ${top + 12} ${HX - rx + 2} ${HY - 10}Z`} fill={hair} />;
      case 'stekels': return <path d={`M${HX - rx} ${HY - 4} L${HX - rx + 4} ${top - 2} L${HX - 30} ${top - 8} L${HX - 22} ${top - 30} L${HX - 6} ${top - 10} L${HX + 6} ${top - 34} L${HX + 16} ${top - 10} L${HX + 32} ${top - 26} L${HX + 34} ${top - 4} L${HX + rx} ${top + 4} L${HX + rx} ${HY - 4} Q${HX} ${top + 18} ${HX - rx} ${HY - 4}Z`} fill={hair} />;
      case 'afro': return <g fill={hair}>{[-36, -12, 12, 36].map((x) => <circle key={x} cx={HX + x} cy={top + 10} r="15" />)}</g>;
      case 'krullen': return <g fill={hair}>{[-44, -26, -8, 10, 28, 46].map((x, i) => <circle key={x} cx={HX + x} cy={top + 8 + (i % 2) * 5} r="15" />)}</g>;
      case 'vlechten':
        return <g fill={hair}><path d={`${capPath} Q${HX} ${top + 18} ${HX - rx - 4} ${HY + 4}Z`} />{[-1, 1].map((s) => <g key={s}>{Array.from({ length: Math.round(4 * len) }, (_, i) => <ellipse key={i} cx={HX + s * (rx - 2)} cy={HY + 6 + i * 15} rx={11 - i * 0.6} ry="9" />)}<circle cx={HX + s * (rx - 2)} cy={HY + 6 + Math.round(4 * len) * 15 - 4} r="5" fill={f.torso} /></g>)}</g>;
      default:
        return (
          <g fill={hair}>
            <path d={`${capPath} Q${HX + 30} ${top + 6} ${HX + 4} ${top + 22} Q${HX - 18} ${top + 6} ${HX - 30} ${top + 20} Q${HX - 50} ${top + 16} ${HX - rx - 4} ${HY + 4}Z`} />
            {look.hair === 'lang' && <g><path d={`M${HX - rx - 2} ${HY - 4} Q${HX - rx - 6} ${HY + 30} ${HX - rx + 4} ${HY + 44 * len} L${HX - rx + 14} ${HY + 10} Z`} /><path d={`M${HX + rx + 2} ${HY - 4} Q${HX + rx + 6} ${HY + 30} ${HX + rx - 4} ${HY + 44 * len} L${HX + rx - 14} ${HY + 10} Z`} /></g>}
            {(look.hair === 'staartjes' || look.hair === 'paardenstaart' || look.hair === 'knot') && <g fill={f.torso}>{look.hair === 'staartjes' ? [-1, 1].map((s) => <circle key={s} cx={HX + s * 58} cy={HY - 14} r="5" />) : look.hair === 'knot' ? <rect x={HX - 14} y={top + 8} width="28" height="6" rx="3" /> : <circle cx={HX + 44} cy={HY - 34} r="5" />}</g>}
          </g>
        );
    }
  };

  const eyes = [-1, 1].map((s) => {
    const ex0 = HX + s * 20, ey = HY + 4;
    if (look.eyes === 'lachend') return <path key={s} d={`M${ex0 - 9} ${ey + 2} Q${ex0} ${ey - 9} ${ex0 + 9} ${ey + 2}`} fill="none" stroke="#2a1b2e" strokeWidth="4" strokeLinecap="round" />;
    return (
      <g key={s}>
        <ellipse cx={ex0} cy={ey} rx="10" ry="12.5" fill="#1f1526" />
        <ellipse cx={ex0} cy={ey + 2} rx="7.6" ry="9" fill={iris} />
        <ellipse cx={ex0} cy={ey + 2.5} rx="4.4" ry="5.6" fill="#140d18" />
        {look.eyes === 'sterren' ? <Star x={ex0 - 3} y={ey - 4} r={5} fill="#fff" /> : <><ellipse cx={ex0 - 3.2} cy={ey - 4.5} rx="3.6" ry="4" fill="#fff" /><circle cx={ex0 + 3.4} cy={ey + 5} r="1.7" fill="#fff" /></>}
        {look.eyes === 'wimpers' && <path d={`M${ex0 + s * 8} ${ey - 9} l${s * 5} -4 M${ex0 + s * 4} ${ey - 12} l${s * 3} -5`} stroke="#1f1526" strokeWidth="2.2" strokeLinecap="round" />}
      </g>
    );
  });

  const headwear = () => (
    <g>
      {(acc.has('kroon') || ex('crown')) && <g transform={`translate(${HX} ${top - lift + 4}) rotate(-6)`}><path d="M-26 4 L-30 -20 L-14 -8 L0 -26 L14 -8 L30 -20 L26 4 Z" fill="#ffcf4d" stroke="#d99a00" strokeWidth="2" /><circle cx="0" cy="-4" r="4" fill="#ff5c8a" /></g>}
      {(acc.has('tiara') || ex('tiara')) && <g transform={`translate(${HX} ${top - lift + 10})`}><path d="M-30 6 Q0 -8 30 6" fill="none" stroke="#ffcf4d" strokeWidth="4" /><path d="M-6 0 L0 -16 L6 0Z" fill="#ffcf4d" /><circle cx="0" cy="-3" r="3.5" fill="#ff8fd0" /><circle cx="-16" cy="2" r="2.5" fill="#7bd3f2" /><circle cx="16" cy="2" r="2.5" fill="#7bd3f2" /></g>}
      {(acc.has('pet') || ex('cap')) && <g><path d={`M${HX - 52} ${top + 22} Q${HX - 50} ${top - 14 - lift} ${HX} ${top - 14 - lift} Q${HX + 50} ${top - 14 - lift} ${HX + 52} ${top + 22}Z`} fill={acc.has('pet') ? '#ff6b6b' : f.c3} /><path d={`M${HX - 30} ${top + 20} Q${HX - 6} ${top + 10} ${HX + 52} ${top + 22} Q${HX + 76} ${top + 26} ${HX + 72} ${top + 30} L${HX - 30} ${top + 26}Z`} fill={tint(acc.has('pet') ? '#ff6b6b' : f.c3, -0.15)} /></g>}
      {acc.has('helm') && <g><path d={`M${HX - 58} ${top + 26} Q${HX - 58} ${top - 22 - lift} ${HX} ${top - 22 - lift} Q${HX + 58} ${top - 22 - lift} ${HX + 58} ${top + 26}Z`} fill="#4fc3f7" /><path d={`M${HX - 20} ${top - 18} L${HX - 24} ${top + 18} M${HX} ${top - 22} L${HX} ${top + 18} M${HX + 20} ${top - 18} L${HX + 24} ${top + 18}`} stroke="#e1f5fe" strokeWidth="5" /></g>}
      {acc.has('hoed') && <g transform={`translate(${HX} ${top - lift + 6}) rotate(5)`}><rect x="-26" y="-40" width="52" height="40" rx="4" fill="#2b2d42" /><rect x="-26" y="-12" width="52" height="7" fill="#ff6b6b" /><rect x="-44" y="-4" width="88" height="8" rx="4" fill="#2b2d42" /></g>}
      {(acc.has('muts') || ex('beanie')) && <g><path d={`M${HX - 56} ${top + 22} Q${HX - 56} ${top - 22 - lift} ${HX} ${top - 22 - lift} Q${HX + 56} ${top - 22 - lift} ${HX + 56} ${top + 22}Z`} fill={acc.has('muts') ? '#ff8fab' : f.c3} /><rect x={HX - 58} y={top + 12} width="116" height="14" rx="7" fill={tint(acc.has('muts') ? '#ff8fab' : f.c3, -0.1)} /><circle cx={HX} cy={top - 24 - lift} r="11" fill="#fff" /></g>}
      {(acc.has('zonnehoed') || ex('strawhat') || ex('explorerhat')) && <g><ellipse cx={HX} cy={top + 10 - lift} rx={ex('explorerhat') && !acc.has('zonnehoed') ? 70 : 84} ry="14" fill={ex('explorerhat') && !acc.has('zonnehoed') ? f.torso : '#f3dca0'} /><path d={`M${HX - 40} ${top + 8 - lift} Q${HX - 40} ${top - 30 - lift} ${HX} ${top - 30 - lift} Q${HX + 40} ${top - 30 - lift} ${HX + 40} ${top + 8 - lift}Z`} fill={ex('explorerhat') && !acc.has('zonnehoed') ? f.torso : '#f3dca0'} /><rect x={HX - 40} y={top - 4 - lift} width="80" height="8" fill={ex('explorerhat') && !acc.has('zonnehoed') ? f.c3 : '#ff8fab'} /></g>}
      {ex('wizardhat') && <g transform={`translate(${HX} ${top - lift + 8}) rotate(8)`}><ellipse cx="0" cy="0" rx="70" ry="12" fill={f.torso} /><path d="M-40 0 L6 -84 L40 0Z" fill={f.torso} /><Star x={0} y={-30} r={11} fill={f.c2} /></g>}
      {ex('bandana') && <path d={`M${HX - 56} ${top + 26} Q${HX - 56} ${top - 16 - lift} ${HX} ${top - 16 - lift} Q${HX + 56} ${top - 16 - lift} ${HX + 56} ${top + 26} L${HX + 70} ${top + 40} L${HX + 62} ${top + 20}Z`} fill={f.c2} />}
      {(ex('hoodears') || ex('horns') || ex('spikes')) && <g><path d={`M${HX - 64} ${HY + 30} Q${HX - 70} ${top - 16 - lift} ${HX} ${top - 18 - lift} Q${HX + 70} ${top - 16 - lift} ${HX + 64} ${HY + 30} L${HX + 50} ${HY + 34} Q${HX + 54} ${top - 2} ${HX} ${top - 4} Q${HX - 54} ${top - 2} ${HX - 50} ${HY + 34}Z`} fill={f.torso} />{ex('hoodears') && [-1, 1].map((s) => <g key={s}><circle cx={HX + s * 44} cy={top - 10} r="15" fill={f.torso} /><circle cx={HX + s * 44} cy={top - 10} r="8" fill={f.c2} /></g>)}{ex('horns') && [-1, 1].map((s) => <path key={s} d={`M${HX + s * 26} ${top - 8} l${s * 6} -24 l${s * 6} 22Z`} fill="#fff1b8" />)}{ex('spikes') && [0, 1, 2].map((i) => <path key={i} d={`M${HX - 12 + i * 14} ${top - 14} l7 -16 l7 16Z`} fill={f.c3} />)}</g>}
      {ex('antenna') && [-1, 1].map((s) => <g key={s}><path d={`M${HX + s * 20} ${top + 4} L${HX + s * 30} ${top - 26}`} stroke="#3d405b" strokeWidth="3" /><circle cx={HX + s * 30} cy={top - 28} r="6" fill={f.c3} /></g>)}
      {ex('goggles') && <g fill="#bfe9ff" stroke={f.c3} strokeWidth="4"><circle cx={HX - 16} cy={top + 18} r="11" /><circle cx={HX + 16} cy={top + 18} r="11" /></g>}
      {acc.has('koptelefoon') && <g><path d={`M${HX - 58} ${HY} Q${HX - 60} ${top - 18 - lift} ${HX} ${top - 18 - lift} Q${HX + 60} ${top - 18 - lift} ${HX + 58} ${HY}`} fill="none" stroke="#3d405b" strokeWidth="7" /><rect x={HX - 70} y={HY - 14} width="16" height="28" rx="7" fill="#ff6b9a" /><rect x={HX + 54} y={HY - 14} width="16" height="28" rx="7" fill="#ff6b9a" /></g>}
      {acc.has('strik') && <g transform={`translate(${HX + 34} ${top + 10})`}><path d="M0 0 L-14 -9 L-14 9Z M0 0 L14 -9 L14 9Z" fill="#ff6b9a" /><circle r="4.5" fill="#e0447c" /></g>}
      {acc.has('bloem') && <g transform={`translate(${HX - 40} ${top + 16})`}>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 7} cy={Math.sin((a * Math.PI) / 180) * 7} r="6" fill="#ff9ccf" />)}<circle r="4.5" fill="#ffd166" /></g>}
      {acc.has('haarband') && <path d={`M${HX - rx} ${HY - 18} Q${HX} ${top - 16 - lift / 2} ${HX + rx} ${HY - 18}`} fill="none" stroke="#b69cff" strokeWidth="7" strokeLinecap="round" />}
      {acc.has('kattenoren') && <g fill="#3d405b"><path d={`M${HX - 46} ${top + 8} L${HX - 40} ${top - 22 - lift} L${HX - 20} ${top - 2}Z`} /><path d={`M${HX + 46} ${top + 8} L${HX + 40} ${top - 22 - lift} L${HX + 20} ${top - 2}Z`} /><path d={`M${HX - 40} ${top + 2} L${HX - 38} ${top - 12 - lift} L${HX - 28} ${top}Z M${HX + 40} ${top + 2} L${HX + 38} ${top - 12 - lift} L${HX + 28} ${top}Z`} fill="#ff9ccf" /></g>}
    </g>
  );

  const glasses = () => (
    <g>
      {acc.has('leesbril') && <g fill="#e8f6ff" fillOpacity=".35" stroke="#c0392b" strokeWidth="3"><circle cx={HX - 20} cy={HY + 4} r="14" /><circle cx={HX + 20} cy={HY + 4} r="14" /><path d={`M${HX - 6} ${HY + 2} Q${HX} ${HY - 2} ${HX + 6} ${HY + 2}`} fill="none" /></g>}
      {acc.has('bril') && <g fill="#2b2d42" stroke="#2b2d42" strokeWidth="3"><rect x={HX - 34} y={HY - 6} width="28" height="20" rx="8" /><rect x={HX + 6} y={HY - 6} width="28" height="20" rx="8" /><path d={`M${HX - 6} ${HY} L${HX + 6} ${HY}`} /></g>}
      {acc.has('sterren') && <g><Star x={HX - 20} y={HY + 4} r={17} fill="#ffcf4d" /><Star x={HX + 20} y={HY + 4} r={17} fill="#ffcf4d" /><path d={`M${HX - 6} ${HY + 2} L${HX + 6} ${HY + 2}`} stroke="#d99a00" strokeWidth="3" /></g>}
    </g>
  );

  const BY = 132; // bovenkant romp
  const armColor = f.sleeve === 'geen' ? skin : f.sleeveColor;
  return (
    <svg viewBox={vb} width={size} height={size} role="img" aria-label={label ?? 'Avatar'} className="shrink-0" style={round && framing === 'portret' ? { borderRadius: '50%' } : undefined}>
      <defs>
        <radialGradient id={`sk${uid}`} cx="40%" cy="35%" r="70%"><stop offset="0" stopColor={tint(skin, 0.18)} /><stop offset="1" stopColor={tint(skin, -0.06)} /></radialGradient>
        <pattern id={`st${uid}`} width="16" height="16" patternUnits="userSpaceOnUse">{f.stripes === 'regenboog' ? ['#ff8fab', '#ffd166', '#9be3b0', '#7bd3f2'].map((c, i) => <rect key={c} y={i * 4} width="16" height="4" fill={c} />) : <><rect width="16" height="16" fill={f.torso} /><rect width="16" height="6" fill={f.stripes ?? f.torso} /></>}</pattern>
        <pattern id={`sr${uid}`} width="26" height="26" patternUnits="userSpaceOnUse"><rect width="26" height="26" fill={f.torso} /><Star x={7} y={7} r={4} fill={f.stars ?? '#fff'} /><Star x={19} y={19} r={3} fill={f.stars ?? '#fff'} /></pattern>
      </defs>
      {framing === 'portret' && round && <circle cx="100" cy="70" r="62" fill="var(--c-soft)" />}
      {framing === 'volledig' && <ellipse cx={pet ? 120 : 100} cy="238" rx={pet ? 100 : 56} ry="8" fill="#46285a" opacity=".14" />}
      {/* achter */}
      {(ex('cape') || acc.has('cape')) && <path d={`M70 ${BY + 4} Q46 ${BY + 90} 52 226 L148 226 Q154 ${BY + 90} 130 ${BY + 4}Z`} fill={acc.has('cape') ? '#d64545' : f.c2} />}
      {(acc.has('vlinder') || acc.has('feevleugels')) && <g fill={acc.has('vlinder') ? '#c49bff' : '#bfe9ff'} opacity=".9"><ellipse cx="58" cy={BY + 20} rx="30" ry="22" transform={`rotate(-25 58 ${BY + 20})`} /><ellipse cx="142" cy={BY + 20} rx="30" ry="22" transform={`rotate(25 142 ${BY + 20})`} /><ellipse cx="66" cy={BY + 48} rx="18" ry="14" /><ellipse cx="134" cy={BY + 48} rx="18" ry="14" /></g>}
      {(acc.has('rugzak') || acc.has('raket') || ex('backpack')) && <g>{acc.has('raket') ? [-1, 1].map((s) => <g key={s}><rect x={100 + s * 34 - 8} y={BY} width="16" height="46" rx="8" fill="#e8ecf5" /><path d={`M${100 + s * 34 - 8} ${BY + 4} L${100 + s * 34} ${BY - 12} L${100 + s * 34 + 8} ${BY + 4}Z`} fill="#ff6b6b" /><path d={`M${100 + s * 34 - 6} ${BY + 46} L${100 + s * 34} ${BY + 60} L${100 + s * 34 + 6} ${BY + 46}Z`} fill="#ffb347" /></g>) : <rect x="58" y={BY + 2} width="84" height="54" rx="14" fill={acc.has('rugzak') ? '#ff9f1c' : f.c2} />}</g>}
      {backHair()}
      {/* benen */}
      {[-1, 1].map((s) => (
        <g key={s}>
          <rect x={100 + s * 17 - 12} y="186" width="24" height="44" rx="12" fill={f.leg === 'lang' ? fill(f.legColor) : skin} />
          {f.leg === 'kort' && <rect x={100 + s * 17 - 13} y="184" width="26" height="20" rx="10" fill={fill(f.legColor)} />}
          <ellipse cx={100 + s * 17} cy="232" rx="16" ry="10" fill={f.shoe} />
          <ellipse cx={100 + s * 17 + 3} cy="229" rx="6" ry="3" fill="#fff" opacity=".55" />
        </g>
      ))}
      {/* rok */}
      {f.skirt && <path d={`M66 ${178} L${66 - f.skirt.flare} ${178 + f.skirt.len} Q100 ${186 + f.skirt.len} ${134 + f.skirt.flare} ${178 + f.skirt.len} L134 178Z`} fill={fill(f.skirt.color)} />}
      {/* romp */}
      <path d={`M62 ${BY + 18} Q62 ${BY} 82 ${BY - 4} L118 ${BY - 4} Q138 ${BY} 138 ${BY + 18} L136 186 Q100 196 64 186Z`} fill={fill(f.torso)} />
      {ex('belly') && <ellipse cx="100" cy="164" rx="22" ry="26" fill={f.c2} />}
      {ex('bib') && <rect x="80" y="150" width="40" height="34" rx="6" fill={f.legColor} />}
      {f.jacket && <g fill={f.jacket}><path d={`M62 ${BY + 18} Q62 ${BY} 82 ${BY - 4} L90 ${BY - 4} L88 188 L64 186Z`} /><path d={`M138 ${BY + 18} Q138 ${BY} 118 ${BY - 4} L110 ${BY - 4} L112 188 L136 186Z`} /></g>}
      {ex('zip') && <rect x="98" y={BY} width="4" height="54" fill={f.c2} />}
      {ex('buttons') && [150, 162, 174].map((y) => <circle key={y} cx="100" cy={y} r="3" fill={f.c3} />)}
      {ex('belt') && <g><rect x="62" y="176" width="76" height="8" fill={f.c3 === f.torso ? '#7a4a2a' : f.c3} /><rect x="94" y="174" width="12" height="12" rx="2" fill="#ffd166" /></g>}
      {ex('emblem') && <g><circle cx="100" cy="156" r="13" fill={f.c2} /><Star x={100} y={156} r={11} fill={f.c3} /></g>}
      {ex('number') && <text x="100" y="166" textAnchor="middle" fontSize="22" fontWeight="800" fill={f.c2}>7</text>}
      {ex('sash') && <path d="M66 140 L134 182 L130 188 L64 148Z" fill="#ff6b6b" />}
      {(ex('lei') || ex('medal')) && <g>{ex('lei') && Array.from({ length: 9 }, (_, i) => <circle key={i} cx={78 + i * 5.5} cy={BY + 6 + Math.sin((i / 8) * Math.PI) * 10} r="4" fill={i % 2 ? f.c3 : '#ff8fab'} />)}{ex('medal') && <g><path d={`M86 ${BY} L100 ${BY + 22} L114 ${BY}`} fill="none" stroke={f.c3} strokeWidth="4" /><circle cx="100" cy={BY + 26} r="8" fill="#ffd166" /></g>}</g>}
      {acc.has('ketting') && Array.from({ length: 9 }, (_, i) => <circle key={i} cx={80 + i * 5} cy={BY + 4 + Math.sin((i / 8) * Math.PI) * 10} r="3.2" fill={['#ff8fab', '#ffd166', '#7bd3f2'][i % 3]} />)}
      {acc.has('parelketting') && Array.from({ length: 9 }, (_, i) => <circle key={i} cx={80 + i * 5} cy={BY + 4 + Math.sin((i / 8) * Math.PI) * 10} r="3" fill="#fffaf0" stroke="#e6dccb" strokeWidth=".6" />)}
      {acc.has('medaille') && <g><path d={`M86 ${BY} L100 ${BY + 22} L114 ${BY}`} fill="none" stroke="#4d96ff" strokeWidth="4" /><circle cx="100" cy={BY + 26} r="8" fill="#ffcf4d" /></g>}
      {(acc.has('sjaal') || ex('scarf')) && <g fill={acc.has('sjaal') ? '#ff6b6b' : f.c3}><rect x="76" y={BY - 6} width="48" height="12" rx="6" /><rect x="106" y={BY} width="12" height="28" rx="5" /></g>}
      {/* armen */}
      {[-1, 1].map((s) => (
        <g key={s} transform={`rotate(${s * 10} ${100 + s * 40} ${BY + 6})`}>
          <rect x={100 + s * 40 - 11} y={BY} width="22" height="56" rx="11" fill={f.sleeve === 'kort' ? skin : f.sleeve === 'geen' ? skin : fill(armColor)} />
          {f.sleeve === 'kort' && <rect x={100 + s * 40 - 13} y={BY - 2} width="26" height="22" rx="11" fill={fill(f.sleeveColor)} />}
          {ex('puff') && <circle cx={100 + s * 40} cy={BY + 6} r="15" fill={f.c2} />}
          <circle cx={100 + s * 40} cy={BY + 58} r="11" fill={skin} />
        </g>
      ))}
      {ex('shield') && <path d={`M146 ${BY + 34} q12 -6 24 0 q0 26 -12 34 q-12 -8 -12 -34Z`} fill={f.c2} stroke={f.c3} strokeWidth="3" />}
      {acc.has('toverstaf') && <g transform={`translate(58 ${BY + 58}) rotate(-25)`}><rect x="-2" y="-40" width="4" height="42" fill="#6a4cc7" /><Star x={0} y={-44} r={10} fill="#ffd166" /></g>}
      {acc.has('ballon') && <g><path d={`M58 ${BY + 56} Q52 ${BY} 56 ${BY - 40}`} stroke="#999" fill="none" /><ellipse cx="56" cy={BY - 58} rx="18" ry="22" fill="#ff6b9a" /></g>}
      {acc.has('knuffel') && <g transform={`translate(58 ${BY + 54})`}><circle r="10" fill="#c99a6e" /><circle cy="-14" r="9" fill="#c99a6e" /><circle cx="-7" cy="-21" r="3.5" fill="#c99a6e" /><circle cx="7" cy="-21" r="3.5" fill="#c99a6e" /></g>}
      {acc.has('voetbal') && <g transform="translate(148 226)"><circle r="11" fill="#fff" stroke="#2b2d42" strokeWidth="1.5" /><path d="M0 -5 l5 3 -2 6 -6 0 -2 -6z" fill="#2b2d42" /></g>}
      {/* hals en hoofd */}
      <rect x="90" y={BY - 18} width="20" height="20" rx="8" fill={skin} />
      {!scarfOn && [-1, 1].map((s) => <ellipse key={s} cx={HX + s * (rx - 1)} cy={HY + 6} rx="9" ry="12" fill={skin} />)}
      <ellipse cx={HX} cy={HY} rx={rx} ry={ry} fill={`url(#sk${uid})`} />
      {look.face === 'hart' && <path d={`M${HX - rx + 4} ${HY + 18} Q${HX - 30} ${HY + ry + 8} ${HX} ${HY + ry + 2} Q${HX + 30} ${HY + ry + 8} ${HX + rx - 4} ${HY + 18}`} fill={skin} opacity="0" />}
      {eyes}
      {[-1, 1].map((s) => <path key={s} d={`M${HX + s * 13} ${HY - 15} q${s * 7} -5 ${s * 14} -1`} stroke={tint(hair, -0.2)} strokeWidth="3.4" fill="none" strokeLinecap="round" />)}
      {[-1, 1].map((s) => <ellipse key={s} cx={HX + s * 34} cy={HY + 22} rx="9" ry="5.5" fill="#ff8fa3" opacity=".55" />)}
      <ellipse cx={HX} cy={HY + 15} rx="3.4" ry="2.4" fill={tint(skin, -0.12)} />
      <path d={`M${HX - 9} ${HY + 26} Q${HX} ${HY + 35} ${HX + 9} ${HY + 26}`} fill="none" stroke="#7a2e3a" strokeWidth="3.4" strokeLinecap="round" />
      {frontHair()}
      {headwear()}
      {glasses()}
      {ex('astrohelm') && <g><circle cx={HX} cy={HY - 2} r="72" fill="#dff4ff" opacity=".28" stroke="#e3e7f0" strokeWidth="5" /><path d={`M${HX - 44} ${HY - 50} Q${HX - 30} ${HY - 64} ${HX - 10} ${HY - 68}`} stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" opacity=".8" /></g>}
      {pet && <g transform="translate(202 192) scale(1.05)"><Pet2D id={look.pet} /></g>}
    </svg>
  );
}
