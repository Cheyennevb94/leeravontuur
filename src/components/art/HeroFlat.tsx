// Lichte 2D-versie van de 'Held'-avatar (upgrade december 2026).
// Zelfde maten (avatar3d/heroParts.ts), kleuren, kapsels, kleren en gezicht als
// het 3D-figuur, als één kleine SVG zonder Three.js. Gebruikt voor trage
// toestellen, zonder WebGL, bij "minder bewegingen", in lijsten en als
// tijdelijke weergave tot de 3D-versie klaar is.
import { useId, type ReactNode } from 'react';
import { CLOTH_COLORS, EYE_COLORS, HAIR_COLORS, PET_BY_ID, SKIN_TONES, isScarf, type AvatarLook, type EyeStyle } from '../../domain/avatar';
import { FOREARM, HEAD, HEAD_C, HEAD_S, HIP_Y, NECK_LIFT, NECK_Y, SHOULDER, UPPER_ARM, capSpec, hairVolume, heroClothes, luminance, shade } from '../avatar3d/heroParts';

const K = 62; // px per eenheid
const X = 100;
const Y = (u: number) => 204 - u * K;
/** Hoofdgroep geschaald zoals in 3D (HEAD_S, NECK_LIFT): rond het nekpunt. */
const HEAD_T = `translate(${X},${Y(NECK_Y + NECK_LIFT)}) scale(${HEAD_S}) translate(${-X},${-Y(NECK_Y)})`;
/** Lijnkleur zoals in 3D: eigen kleur gemengd met warm donkerpaars. */
function inkOf(hex: string): string {
  const a = parseInt(hex.slice(1), 16), b = 0x3a2438;
  const t = luminance(hex) > 0.55 ? 0.62 : 0.5;
  const ch = (sh: number) => Math.round(((a >> sh) & 255) * (1 - t) + ((b >> sh) & 255) * t);
  return '#' + [16, 8, 0].map((sh) => ch(sh).toString(16).padStart(2, '0')).join('');
}

export function HeroFlat({ look, size = 96, framing = 'volledig', label, round = false, expression = 'lach' }: { look: AvatarLook; size?: number; framing?: 'volledig' | 'portret'; label?: string; round?: boolean; expression?: 'lach' | 'juich' }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const skin = SKIN_TONES[look.skin]?.hex ?? SKIN_TONES[3].hex;
  const skinD = shade(skin, -0.07);
  const hairC = HAIR_COLORS[look.hairColor]?.hex ?? HAIR_COLORS[1].hex;
  const iris = EYE_COLORS[look.eyeColor]?.hex ?? EYE_COLORS[0].hex;
  const cl = heroClothes(look);
  const scarf = isScarf(look.hair);
  const scarfC = shadeSafe(look.scarfColor);
  const ink = inkOf;
  const sw = 1.6;
  const vol = hairVolume(look.hair);
  const ids = new Set([...look.accessories, ...cl.extra]);

  const HY = Y(NECK_Y + HEAD_C);
  const hx = HEAD.rx * K, hy = HEAD.ry * K;
  const face = look.face;
  const taper = (face === 'hart' ? 0.34 : face === 'ovaal' ? 0.22 : face === 'breed' ? 0.1 : 0.16) * 0.6;
  const wf = face === 'breed' ? 1.06 : face === 'ovaal' ? 0.95 : 1;
  const tf = face === 'ovaal' ? 1.05 : 1;
  const headPath = (() => {
    const pts: string[] = [];
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const s = Math.sin(a);
      const low = Math.max(0, s);
      const k = 1 - taper * low * low;
      const cheek = 1 + Math.exp(-((s - 0.32) ** 2) / 0.04) * 0.04;
      pts.push(`${(X + Math.cos(a) * hx * wf * k * cheek).toFixed(1)},${(HY + s * hy * tf).toFixed(1)}`);
    }
    return `M${pts.join('L')}Z`;
  })();

  // ------------------------------------------------------------------ haar
  const spec = capSpec(look.hair, look.hairLength);
  const capPath = (() => {
    if (!spec) return '';
    const R = spec.thick;
    const sideY = (spec.nape + spec.front(0.95)) / 2;
    const outer: string[] = [];
    const a0 = Math.asin(Math.max(-0.95, Math.min(0.95, sideY)));
    // buitenrand: van links (op hoogte sideY) over de kruin naar rechts
    for (let i = 0; i <= 28; i++) {
      const a = Math.PI + a0 - ((Math.PI + 2 * a0) * i) / 28; // van links via boven naar rechts
      const yy = Math.sin(a), xx = Math.cos(a);
      outer.push(`${(X + xx * hx * wf * R).toFixed(1)},${(HY - yy * hy * tf * R).toFixed(1)}`);
    }
    // haarlijn: van rechts naar links
    const inner: string[] = [];
    for (let i = 0; i <= 24; i++) {
      const xn = 0.95 - (1.9 * i) / 24;
      const edge = Math.min(1, Math.max(0, (Math.abs(xn) - 0.72) / 0.23));
      const fy = spec.front(xn) * (1 - edge) + sideY * edge;
      const ex = Math.sqrt(Math.max(0, 1 - fy * fy));
      inner.push(`${(X + xn * ex * hx * wf * 1.01).toFixed(1)},${(HY - fy * hy * tf).toFixed(1)}`);
    }
    return `M${outer.join('L')}L${inner.join('L')}Z`;
  })();
  const back: ReactNode[] = [];
  const front: ReactNode[] = [];
  const L = look.hairLength === 'kort' ? 0.7 : look.hairLength === 'lang' ? 1.35 : 1;
  if (!scarf) {
    if (look.hair === 'lang') {
      const h = (0.55 + 0.75 * L) * K;
      back.push(<path key="lang" d={`M${X - hx * 1.08},${HY - 4} Q${X - hx * 1.14},${HY + h * 0.6} ${X - hx * 0.9},${HY + h} Q${X},${HY + h + 8} ${X + hx * 0.9},${HY + h} Q${X + hx * 1.14},${HY + h * 0.6} ${X + hx * 1.08},${HY - 4} Z`} fill={hairC} stroke={ink(hairC)} strokeWidth={sw} />);
    }
    if (look.hair === 'afro') back.push(<ellipse key="afro" cx={X} cy={HY - hy * 0.12} rx={hx * 1.34} ry={hy * 1.3} fill={hairC} stroke={ink(hairC)} strokeWidth={sw} />);
    if (look.hair === 'krullen') {
      const n = look.hairLength === 'kort' ? 6 : look.hairLength === 'lang' ? 12 : 9;
      for (let i = 0; i < n; i++) {
        const side = i % 2 ? 1 : -1;
        const j = Math.floor(i / 2);
        back.push(<circle key={`k${i}`} cx={X + side * hx * (0.98 - j * 0.04)} cy={HY + hy * (0.15 + j * 0.28)} r={8.5} fill={j % 2 ? shade(hairC, -0.06) : hairC} stroke={ink(hairC)} strokeWidth={sw} />);
      }
    }
    if (look.hair === 'paardenstaart') back.push(<path key="ps" d={`M${X + hx * 0.55},${HY - hy * 0.55} q${hx * 0.75},${hy * 0.2} ${hx * 0.55},${hy * (0.9 + 0.8 * L)} q-${hx * 0.15},-${hy * 0.5} -${hx * 0.5},-${hy * (0.75 + 0.6 * L)} Z`} fill={hairC} stroke={ink(hairC)} strokeWidth={sw} />);
    if (look.hair === 'staartjes') for (const s of [-1, 1]) back.push(<path key={`st${s}`} d={`M${X + s * hx * 0.8},${HY - hy * 0.6} q${s * hx * 0.75},${hy * 0.05} ${s * hx * 0.6},${hy * (0.85 + 0.6 * L)} q${-s * hx * 0.2},${-hy * 0.45} ${-s * hx * 0.5},${-hy * 0.75} Z`} fill={hairC} stroke={ink(hairC)} strokeWidth={sw} />);
    if (look.hair === 'knot') front.push(<g key="knot"><circle cx={X} cy={HY - hy * 1.22} r={hx * 0.44} fill={hairC} stroke={ink(hairC)} strokeWidth={sw} /><rect x={X - hx * 0.3} y={HY - hy * 0.98} width={hx * 0.6} height={4} rx={2} fill="#ff6f91" /></g>);
    if (look.hair === 'vlechten') for (const s of [-1, 1]) {
      const n = Math.round(5 + 4 * L);
      for (let i = 0; i < n; i++) front.push(<ellipse key={`v${s}${i}`} cx={X + s * hx * (0.86 + (i % 2 ? 0.04 : -0.04))} cy={HY + hy * 0.1 + i * 7.2} rx={5.4} ry={6.6} fill={i % 2 ? hairC : shade(hairC, -0.06)} stroke={ink(hairC)} strokeWidth={sw * 0.8} />);
      front.push(<circle key={`vt${s}`} cx={X + s * hx * 0.86} cy={HY + hy * 0.1 + n * 7.2 - 2} r={3.4} fill="#ff6f91" />);
    }
    if (capPath) front.push(<path key="cap" d={capPath} fill={hairC} stroke={ink(hairC)} strokeWidth={sw} strokeLinejoin="round" />);
    if (look.hair === 'stekels') for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) {
      const bx = X + Math.sin(a) * hx * 0.8, by = HY - Math.cos(a) * hy * 0.9;
      front.push(<path key={`sp${a}`} d={`M${bx - 7},${by + 4} L${bx + Math.sin(a) * 14},${by - Math.cos(a) * 16 - 4} L${bx + 7},${by + 4} Z`} fill={hairC} stroke={ink(hairC)} strokeWidth={sw} strokeLinejoin="round" />);
    }
    if (look.hair === 'kort') front.push(<ellipse key="lok" cx={X + hx * 0.25} cy={HY - hy * 0.62} rx={hx * 0.36} ry={hy * 0.14} transform={`rotate(-14 ${X + hx * 0.25} ${HY - hy * 0.62})`} fill={hairC} />);
  } else {
    // hoofddoek: alles behalve het gezichtsovaal
    const R = look.hair === 'hoofddoek-sport' ? 1.05 : 1.08;
    const outer = `M${X - hx * R * wf},${HY} a${hx * R * wf},${hy * R * 1.04} 0 1 1 ${2 * hx * R * wf},0 L${X + hx * 0.86},${HY + hy * 1.08} Q${X},${HY + hy * 1.32} ${X - hx * 0.86},${HY + hy * 1.08} Z`;
    const faceO = `M${X - hx * 0.7 * wf},${HY + hy * 0.1} a${hx * 0.7 * wf},${hy * 0.68} 0 1 0 ${2 * hx * 0.7 * wf},0 a${hx * 0.7 * wf},${hy * 0.68} 0 1 0 -${2 * hx * 0.7 * wf},0 Z`;
    if (look.hair === 'hoofddoek') back.push(<path key="drape" d={`M${X - hx * 0.6},${HY + hy * 0.6} Q${X - hx * 1.0},${Y(SHOULDER.y - 0.1)} ${X - hx * 0.92},${Y(SHOULDER.y - 0.32)} L${X + hx * 0.92},${Y(SHOULDER.y - 0.32)} Q${X + hx * 1.0},${Y(SHOULDER.y - 0.1)} ${X + hx * 0.6},${HY + hy * 0.6} Z`} fill={shade(scarfC, -0.07)} stroke={ink(scarfC)} strokeWidth={sw} />);
    else back.push(<rect key="neck" x={X - 15} y={HY + hy * 0.6} width={30} height={Y(SHOULDER.y - 0.12) - HY - hy * 0.6} rx={8} fill={shade(scarfC, -0.07)} />);
    front.push(<path key="scarf" d={`${outer} ${faceO}`} fillRule="evenodd" fill={scarfC} stroke={ink(scarfC)} strokeWidth={sw} />);
    if (look.hair === 'hoofddoek-wikkel') front.push(<g key="wik"><path d={`M${X - hx * 1.05},${HY - hy * 0.45} Q${X},${HY - hy * 0.85} ${X + hx * 1.05},${HY - hy * 0.45}`} stroke={shade(scarfC, -0.1)} strokeWidth={7} fill="none" strokeLinecap="round" /><ellipse cx={X} cy={HY - hy * 1.08} rx={hx * 0.36} ry={hy * 0.26} fill={scarfC} stroke={ink(scarfC)} strokeWidth={sw} /></g>);
  }

  // ------------------------------------------------------------------ lichaam
  const shY = Y(SHOULDER.y);
  const hipY = Y(HIP_Y);
  const legTop = Y(HIP_Y - 0.02);
  const ankle = Y(0.12);
  const pants = cl.dress ? null : cl.bottomStyle;
  const legCol = pants === 'broek' || pants === 'tuinbroek' || pants === 'legging' ? cl.bottom : skin;
  const legW = pants === 'broek' || pants === 'tuinbroek' ? 0.3 * K : 0.26 * K;
  const torsoPath = `M${X - 0.3 * K},${Y(0.86)} L${X + 0.3 * K},${Y(0.86)} Q${X + 0.31 * K},${Y(1.2)} ${X + 0.3 * K},${Y(1.4)} Q${X + 0.28 * K},${Y(1.62)} ${X},${Y(1.67)} Q${X - 0.28 * K},${Y(1.62)} ${X - 0.3 * K},${Y(1.4)} Q${X - 0.31 * K},${Y(1.2)} ${X - 0.3 * K},${Y(0.86)} Z`;
  const pat = cl.pattern !== 'geen' ? `url(#p${uid})` : cl.top;
  const longDress = cl.dressStyle === 'feestjurk';
  const hem = longDress ? 0.38 : 0.6;
  const dressPath = `M${X - (longDress ? 0.5 : 0.44) * K},${Y(hem)} Q${X - 0.36 * K},${Y(0.95)} ${X - 0.3 * K},${Y(1.12)} Q${X - 0.31 * K},${Y(1.4)} ${X - 0.21 * K},${Y(1.6)} Q${X},${Y(1.7)} ${X + 0.21 * K},${Y(1.6)} Q${X + 0.31 * K},${Y(1.4)} ${X + 0.3 * K},${Y(1.12)} Q${X + 0.36 * K},${Y(0.95)} ${X + (longDress ? 0.5 : 0.44) * K},${Y(hem)} Q${X},${Y(hem - 0.06)} ${X - (longDress ? 0.5 : 0.44) * K},${Y(hem)} Z`;
  const sleeve = cl.dressStyle === 'zomerjurk' ? 'geen' : cl.dress ? 'kort' : cl.topStyle === 'tshirt' ? 'kort' : 'lang';
  const sleeveC = cl.jacket && cl.jacketStyle !== 'vest' ? cl.jacket : cl.dress ?? cl.top;
  const longSleeve = sleeve === 'lang' || (cl.jacket && cl.jacketStyle !== 'vest');
  const arm = (side: number) => {
    const x0 = X + side * SHOULDER.x * K, y0 = shY + 4;
    const x1 = x0 + side * UPPER_ARM * K * 0.16, y1 = y0 + UPPER_ARM * K;
    const x2 = x1 + side * 1.5, y2 = y1 + FOREARM * K;
    const wU = 0.21 * K, wL = 0.18 * K;
    return (
      <g key={`arm${side}`}>
        <path d={`M${x0},${y0} L${x1},${y1} L${x2},${y2}`} stroke={ink(longSleeve ? sleeveC : skin)} strokeWidth={wU + sw * 2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d={`M${x0},${y0} L${x1},${y1} L${x2},${y2}`} stroke={longSleeve ? sleeveC : skin} strokeWidth={wL} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        {longSleeve && <line x1={x0} y1={y0} x2={x1} y2={y1} stroke={sleeveC} strokeWidth={wU} strokeLinecap="round" />}
        {sleeve === 'kort' && !longSleeve && <line x1={x0} y1={y0} x2={x0 + side * 2} y2={y0 + 10} stroke={sleeveC} strokeWidth={0.21 * K} strokeLinecap="round" />}
        {longSleeve && <line x1={x2 - side * 0.5} y1={y2 - 5} x2={x2} y2={y2 - 3} stroke={shade(sleeveC, -0.08)} strokeWidth={wL + 1} strokeLinecap="round" />}
        <ellipse cx={x2} cy={y2 + 5} rx={0.1 * K} ry={0.115 * K} fill={skin} stroke={ink(skin)} strokeWidth={sw * 0.8} />
      </g>
    );
  };
  const shoe = (side: number) => {
    const x = X + side * 0.155 * K;
    const st = cl.shoeStyle;
    return (
      <g key={`sh${side}`}>
        {st === 'laarzen' && <rect x={x - 0.14 * K} y={Y(0.48)} width={0.28 * K} height={0.4 * K} rx={5} fill={cl.shoe} stroke={ink(cl.shoe)} strokeWidth={sw} />}
        {st === 'sandalen' ? (
          <g><ellipse cx={x} cy={Y(0.06)} rx={0.13 * K} ry={0.07 * K} fill={skin} stroke={ink(skin)} strokeWidth={sw} /><rect x={x - 0.12 * K} y={Y(0.1)} width={0.24 * K} height={4} rx={2} fill={cl.shoe} /><ellipse cx={x} cy={Y(0.015)} rx={0.14 * K} ry={2.4} fill={shade(cl.shoe, -0.1)} /></g>
        ) : (
          <g>
            <ellipse cx={x} cy={Y(0.09)} rx={0.15 * K} ry={(st === 'ballerinas' ? 0.07 : 0.1) * K} fill={cl.shoe} stroke={ink(cl.shoe)} strokeWidth={sw} />
            {st === 'sneakers' && <ellipse cx={x} cy={Y(0.025)} rx={0.155 * K} ry={2.6} fill="#fbf7f2" stroke={ink('#fbf7f2')} strokeWidth={sw * 0.6} />}
            {st === 'pantoffels' && <circle cx={x} cy={Y(0.15)} r={4} fill={shade(cl.shoe, 0.12)} />}
          </g>
        )}
      </g>
    );
  };

  // ------------------------------------------------------------------ gezicht
  const eye = (side: number) => {
    const cx = X + side * Math.sin(0.37) * hx * wf * 1.02, cy = HY + Math.sin(0.08) * hy;
    const W = 0.22 * K, Hh = 0.275 * K;
    return <g key={`eye${side}`} transform={`translate(${cx - W / 2},${cy - Hh * 0.56}) ${side === -1 ? `translate(${W},0) scale(-1,1)` : ''}`}>{svgEye(W, Hh, look.eyes, iris, uid)}</g>;
  };
  const browC = luminance(hairC) > 0.6 ? shade(hairC, -0.35) : shade(hairC, -0.05);
  const brow = (side: number) => {
    const cx = X + side * Math.sin(0.37) * hx * wf, cy = HY - Math.sin(0.2) * hy;
    const w = 0.19 * K;
    return <path key={`b${side}`} d={`M${cx - side * w * 0.36},${cy + 1.6} Q${cx},${cy - 2.6} ${cx + side * w * 0.36},${cy + 0.4}`} stroke={browC} strokeWidth={2.6} strokeLinecap="round" fill="none" />;
  };
  const mY = HY + Math.sin(0.4) * hy * tf * 0.98;
  const lip = shade(skin, -0.15, 0.1);
  const mouth = expression === 'juich'
    ? <g><path d={`M${X - 6},${mY - 2.5} Q${X},${mY - 1.2} ${X + 6},${mY - 2.5} Q${X + 5},${mY + 7} ${X},${mY + 7} Q${X - 5},${mY + 7} ${X - 6},${mY - 2.5} Z`} fill="#5a2430" /><ellipse cx={X} cy={mY + 4.4} rx={2.6} ry={1.6} fill="#ff8f9c" /></g>
    : <g><path d={`M${X - 5.2},${mY - 1.6} Q${X},${mY - 0.6} ${X + 5.2},${mY - 1.6} Q${X},${mY + 4.4} ${X - 5.2},${mY - 1.6} Z`} fill="#5a2430" /><path d={`M${X - 3.4},${mY - 1.2} Q${X},${mY - 0.3} ${X + 3.4},${mY - 1.2} L${X + 3},${mY - 0.2} Q${X},${mY + 0.3} ${X - 3},${mY - 0.2} Z`} fill="#fff" /><path d={`M${X - 6.2},${mY - 2.2} q0.6,0.9 1.3,0.6 M${X + 6.2},${mY - 2.2} q-0.6,0.9 -1.3,0.6`} stroke={lip} strokeWidth={1} fill="none" strokeLinecap="round" /></g>;
  const blush = luminance(skin) < 0.45 ? 'rgba(255,110,120,0.42)' : 'rgba(255,120,140,0.5)';

  // ------------------------------------------------------------------ accessoires (vereenvoudigd)
  const acc = cl.accent;
  const topH = HY - hy * vol.top;
  const hats: ReactNode[] = [];
  const s = vol.side / 1.07;
  if (ids.has('muts')) hats.push(<g key="muts"><path d={`M${X - hx * 1.1 * s},${HY - hy * 0.3} Q${X - hx * 1.05 * s},${topH - 8} ${X},${topH - 8} Q${X + hx * 1.05 * s},${topH - 8} ${X + hx * 1.1 * s},${HY - hy * 0.3} Z`} fill={acc} stroke={ink(acc)} strokeWidth={sw} /><rect x={X - hx * 1.12 * s} y={HY - hy * 0.42} width={hx * 2.24 * s} height={9} rx={4.5} fill={shade(acc, -0.08)} stroke={ink(acc)} strokeWidth={sw} /><circle cx={X} cy={topH - 10} r={7} fill="#fff8ef" stroke={ink('#fff8ef')} strokeWidth={sw} /></g>);
  if (ids.has('zonnehoed')) hats.push(<g key="zh"><ellipse cx={X} cy={topH + 10} rx={hx * 1.75 * s} ry={7} fill={acc} stroke={ink(acc)} strokeWidth={sw} /><path d={`M${X - hx * 0.95 * s},${topH + 9} Q${X},${topH - 26} ${X + hx * 0.95 * s},${topH + 9} Z`} fill={acc} stroke={ink(acc)} strokeWidth={sw} /><rect x={X - hx * 0.9 * s} y={topH + 1} width={hx * 1.8 * s} height={5} fill="#ff6f91" /></g>);
  if (ids.has('pet')) hats.push(<g key="pet"><path d={`M${X - hx * 1.06 * s},${HY - hy * 0.38} Q${X - hx},${topH - 6} ${X},${topH - 6} Q${X + hx},${topH - 6} ${X + hx * 1.06 * s},${HY - hy * 0.38} Z`} fill={acc} stroke={ink(acc)} strokeWidth={sw} /><path d={`M${X - hx * 0.7},${HY - hy * 0.4} Q${X},${HY - hy * 0.2} ${X + hx * 0.7},${HY - hy * 0.4}`} stroke={shade(acc, -0.1)} strokeWidth={6} fill="none" strokeLinecap="round" /></g>);
  if (ids.has('helm')) hats.push(<path key="helm" d={`M${X - hx * 1.14 * s},${HY - hy * 0.28} Q${X - hx * 1.1},${topH - 12} ${X},${topH - 12} Q${X + hx * 1.1},${topH - 12} ${X + hx * 1.14 * s},${HY - hy * 0.28} Z`} fill={acc} stroke={ink(acc)} strokeWidth={sw} />);
  if (ids.has('kroon')) hats.push(<path key="kroon" d={`M${X - 20},${topH + 6} L${X - 22},${topH - 14} L${X - 11},${topH - 4} L${X},${topH - 18} L${X + 11},${topH - 4} L${X + 22},${topH - 14} L${X + 20},${topH + 6} Z`} fill="#ffc93c" stroke={ink('#ffc93c')} strokeWidth={sw} strokeLinejoin="round" />);
  if (ids.has('hoed')) hats.push(<g key="hoed"><rect x={X - 21} y={topH - 30} width={42} height={34} rx={3} fill="#2b2d42" /><rect x={X - 21} y={topH - 6} width={42} height={6} fill={acc} /><ellipse cx={X} cy={topH + 4} rx={36} ry={5} fill="#2b2d42" /></g>);
  if (ids.has('tovenaarshoed')) hats.push(<g key="tov"><ellipse cx={X} cy={topH + 6} rx={hx * 1.5} ry={6} fill={cl.top} stroke={ink(cl.top)} strokeWidth={sw} /><path d={`M${X - 30},${topH + 5} L${X + 8},${topH - 62} L${X + 30},${topH + 5} Z`} fill={cl.top} stroke={ink(cl.top)} strokeWidth={sw} strokeLinejoin="round" /><circle cx={X + 2} cy={topH - 22} r={4} fill="#ffc93c" /></g>);
  if (ids.has('piratenhoed')) hats.push(<g key="pir"><path d={`M${X - hx * 1.3},${topH + 8} Q${X},${topH - 40} ${X + hx * 1.3},${topH + 8} Q${X},${topH - 4} ${X - hx * 1.3},${topH + 8} Z`} fill="#2b2d42" /><circle cx={X} cy={topH - 8} r={4.5} fill="#fff" /></g>);
  if (ids.has('tiara')) hats.push(<g key="tiara"><path d={`M${X - 22},${topH + 12} Q${X},${topH - 2} ${X + 22},${topH + 12}`} stroke="#ffc93c" strokeWidth={3.5} fill="none" /><path d={`M${X - 5},${topH + 5} L${X},${topH - 10} L${X + 5},${topH + 5} Z`} fill="#ffc93c" /><circle cx={X} cy={topH + 2} r={3} fill="#ff8fc8" /></g>);
  if (ids.has('koptelefoon')) hats.push(<g key="kop"><path d={`M${X - hx * 1.08 * s},${HY - 2} Q${X},${topH - 30} ${X + hx * 1.08 * s},${HY - 2}`} stroke={acc} strokeWidth={4.5} fill="none" /><rect x={X - hx * 1.2 * s - 3} y={HY - 12} width={11} height={20} rx={5} fill={acc} stroke={ink(acc)} strokeWidth={sw} /><rect x={X + hx * 1.2 * s - 8} y={HY - 12} width={11} height={20} rx={5} fill={acc} stroke={ink(acc)} strokeWidth={sw} /></g>);
  if (ids.has('oren')) for (const sd of [-1, 1]) hats.push(<g key={`or${sd}`}><circle cx={X + sd * 22} cy={topH} r={8} fill={cl.top} stroke={ink(cl.top)} strokeWidth={sw} /><circle cx={X + sd * 22} cy={topH} r={4.5} fill={cl.bottom} /></g>);
  if (ids.has('kattenoren')) for (const sd of [-1, 1]) hats.push(<path key={`ko${sd}`} d={`M${X + sd * 12},${topH + 8} L${X + sd * 24},${topH - 12} L${X + sd * 30},${topH + 10} Z`} fill={acc} stroke={ink(acc)} strokeWidth={sw} strokeLinejoin="round" />);
  if (ids.has('haarband')) hats.push(<path key="hb" d={`M${X - hx * 1.05},${HY - hy * 0.1} Q${X},${HY - hy * 1.4} ${X + hx * 1.05},${HY - hy * 0.1}`} stroke={acc} strokeWidth={4} fill="none" />);
  if (ids.has('strik')) hats.push(<g key="strik" transform={`translate(${X + hx * 0.6},${HY - hy * 0.82}) rotate(-22)`}><path d="M0,0 L-11,-7 L-11,7 Z M0,0 L11,-7 L11,7 Z" fill={acc} stroke={ink(acc)} strokeWidth={sw} strokeLinejoin="round" /><circle r={3} fill={shade(acc, -0.08)} /></g>);
  if (ids.has('bloem')) hats.push(<g key="bl" transform={`translate(${X - hx * 0.66},${HY - hy * 0.75})`}>{[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={Math.cos((i / 5) * Math.PI * 2) * 4.5} cy={Math.sin((i / 5) * Math.PI * 2) * 4.5} r={3.6} fill="#ff8fc8" />)}<circle r={2.8} fill="#ffd166" /></g>);
  const glasses = ids.has('leesbril') ? '#7a4a2a' : ids.has('bril') ? '#2b2d42' : ids.has('sterren') ? '#ff6f91' : null;
  const eyeY = HY + Math.sin(0.07) * hy;
  const eyeX = Math.sin(0.37) * hx * wf * 1.02;

  const body = (
    <g>
      <g transform={HEAD_T}>{back}</g>
      {(ids.has('cape')) && <path d={`M${X - 0.24 * K},${shY - 4} L${X - 0.5 * K},${Y(0.5)} Q${X},${Y(0.44)} ${X + 0.5 * K},${Y(0.5)} L${X + 0.24 * K},${shY - 4} Z`} fill={look.accessories.includes('cape') ? '#ff5c7a' : shade(cl.top, -0.12)} stroke={ink(cl.top)} strokeWidth={sw} />}
      {(ids.has('vlinder') || ids.has('feevleugels')) && [-1, 1].map((sd) => <path key={`w${sd}`} d={`M${X},${Y(1.32)} q${sd * 18},-26 ${sd * 34},-14 q${sd * 4},12 ${-sd * 8},16 q${sd * 10},12 ${-sd * 4},22 q${-sd * 12},2 ${-sd * 22},-24 Z`} fill={ids.has('feevleugels') ? 'rgba(200,235,255,0.8)' : '#ff9fd0'} stroke={ink('#ff9fd0')} strokeWidth={sw * 0.8} />)}
      {(ids.has('rugzak') || ids.has('raket')) && <rect x={X - 0.26 * K} y={Y(1.42)} width={0.52 * K} height={0.44 * K} rx={10} fill={ids.has('raket') ? '#e8ecf5' : acc} stroke={ink(acc)} strokeWidth={sw} />}
      {/* benen */}
      {[-1, 1].map((sd) => <g key={`l${sd}`}><line x1={X + sd * 0.145 * K} y1={legTop} x2={X + sd * 0.15 * K} y2={ankle} stroke={ink(legCol)} strokeWidth={legW + sw * 2} strokeLinecap="round" /><line x1={X + sd * 0.145 * K} y1={legTop} x2={X + sd * 0.15 * K} y2={ankle} stroke={legCol} strokeWidth={legW} strokeLinecap="round" />{pants === 'kortebroek' && <line x1={X + sd * 0.145 * K} y1={legTop} x2={X + sd * 0.146 * K} y2={legTop + 0.2 * K} stroke={cl.bottom} strokeWidth={0.28 * K} strokeLinecap="round" />}</g>)}
      {[-1, 1].map(shoe)}
      {/* heup / rok */}
      {!cl.dress && <path d={`M${X - 0.3 * K},${Y(0.98)} L${X + 0.3 * K},${Y(0.98)} Q${X + 0.31 * K},${hipY + 0.08 * K} ${X + 0.26 * K},${Y(0.77)} L${X - 0.26 * K},${Y(0.77)} Q${X - 0.31 * K},${hipY + 0.08 * K} ${X - 0.3 * K},${Y(0.98)} Z`} fill={pants === 'rokje' ? cl.bottom : cl.bottom} stroke={ink(cl.bottom)} strokeWidth={sw} />}
      {pants === 'rokje' && <path d={`M${X - 0.31 * K},${Y(0.97)} L${X + 0.31 * K},${Y(0.97)} L${X + 0.43 * K},${Y(0.62)} Q${X},${Y(0.57)} ${X - 0.43 * K},${Y(0.62)} Z`} fill={cl.bottom} stroke={ink(cl.bottom)} strokeWidth={sw} strokeLinejoin="round" />}
      {/* romp */}
      {cl.dress ? <path d={dressPath} fill={cl.pattern !== 'geen' && cl.pattern !== 'strepen' ? pat : cl.dress} stroke={ink(cl.dress)} strokeWidth={sw} /> : <path d={torsoPath} fill={pat} stroke={ink(cl.top)} strokeWidth={sw} />}
      {!cl.dress && <rect x={X - 0.3 * K} y={Y(0.9)} width={0.6 * K} height={4} rx={2} fill={shade(cl.top, -0.07)} />}
      {cl.dress && <rect x={X - 0.31 * K} y={Y(1.1)} width={0.62 * K} height={4.5} rx={2} fill={longDress ? acc : shade(cl.dress, -0.08)} />}
      {!cl.dress && cl.topStyle === 'hoodie' && <g><rect x={X - 0.15 * K} y={Y(1.08)} width={0.3 * K} height={0.13 * K} rx={3} fill={shade(cl.top, -0.07)} /><line x1={X - 4} y1={Y(1.6)} x2={X - 4} y2={Y(1.42)} stroke="#fff" strokeWidth={1.6} /><line x1={X + 4} y1={Y(1.6)} x2={X + 4} y2={Y(1.42)} stroke="#fff" strokeWidth={1.6} /></g>}
      {!cl.dress && cl.topStyle === 'blouse' && <g><path d={`M${X},${Y(1.62)} l-9,-2 l3,9 Z M${X},${Y(1.62)} l9,-2 l-3,9 Z`} fill={shade(cl.top, 0.08)} />{[0, 1, 2].map((i) => <circle key={i} cx={X} cy={Y(1.45 - i * 0.16)} r={1.5} fill={acc} />)}</g>}
      {!cl.dress && cl.bottomStyle === 'tuinbroek' && <g><rect x={X - 0.15 * K} y={Y(1.27)} width={0.3 * K} height={0.3 * K} rx={3} fill={cl.bottom} stroke={ink(cl.bottom)} strokeWidth={sw * 0.7} /><line x1={X - 8} y1={Y(1.27)} x2={X - 12} y2={shY} stroke={cl.bottom} strokeWidth={3.6} /><line x1={X + 8} y1={Y(1.27)} x2={X + 12} y2={shY} stroke={cl.bottom} strokeWidth={3.6} /></g>}
      {cl.jacket && <g>{[-1, 1].map((sd) => <path key={`j${sd}`} d={`M${X + sd * 4},${Y(1.64)} Q${X + sd * 0.26 * K},${Y(1.62)} ${X + sd * 0.33 * K},${Y(1.38)} L${X + sd * 0.35 * K},${Y(cl.jacketStyle === 'regenjas' || cl.jacketStyle === 'winterjas' ? 0.68 : 0.84)} L${X + sd * 0.1 * K},${Y(cl.jacketStyle === 'regenjas' || cl.jacketStyle === 'winterjas' ? 0.68 : 0.84)} L${X + sd * 0.08 * K},${Y(1.5)} Z`} fill={cl.jacket!} stroke={ink(cl.jacket!)} strokeWidth={sw} strokeLinejoin="round" />)}</g>}
      {ids.has('buikje') && <ellipse cx={X} cy={Y(1.12)} rx={0.18 * K} ry={0.23 * K} fill={cl.bottom} />}
      {ids.has('embleem') && <path d={star(X, Y(1.33), 6.5, 3)} fill={acc} />}
      {[-1, 1].map(arm)}
      {/* hals */}
      <rect x={X - 0.085 * K} y={Y(NECK_Y + 0.04)} width={0.17 * K} height={0.2 * K} rx={4} fill={skinD} />
      {ids.has('sjaal') && <g><rect x={X - 0.2 * K} y={Y(1.7)} width={0.4 * K} height={0.14 * K} rx={6} fill={acc} stroke={ink(acc)} strokeWidth={sw} /><rect x={X + 3} y={Y(1.6)} width={0.12 * K} height={0.3 * K} rx={3} fill={acc} stroke={ink(acc)} strokeWidth={sw} /></g>}
      {ids.has('kraag') && <rect x={X - 0.22 * K} y={Y(1.7)} width={0.44 * K} height={0.1 * K} rx={5} fill={acc} stroke={ink(acc)} strokeWidth={sw} />}
      {(ids.has('ketting') || ids.has('parelketting')) && <path d={`M${X - 0.16 * K},${Y(1.64)} Q${X},${Y(1.48)} ${X + 0.16 * K},${Y(1.64)}`} stroke={ids.has('parelketting') ? '#fffaf0' : '#ff6f91'} strokeWidth={3.4} strokeDasharray="0.1 4" strokeLinecap="round" fill="none" />}
      {ids.has('medaille') && <g><path d={`M${X - 6},${Y(1.64)} L${X},${Y(1.4)} L${X + 6},${Y(1.64)}`} stroke="#4d6bff" strokeWidth={3} fill="none" /><circle cx={X} cy={Y(1.38)} r={5} fill="#ffc93c" stroke={ink('#ffc93c')} strokeWidth={sw * 0.6} /></g>}
      {/* hoofd */}
      <g transform={HEAD_T}>
      {!scarf && [-1, 1].map((sd) => <ellipse key={`ear${sd}`} cx={X + sd * hx * wf * 0.98} cy={HY + hy * 0.12} rx={0.06 * K} ry={0.1 * K} fill={skin} stroke={ink(skin)} strokeWidth={sw * 0.8} />)}
      <path d={headPath} fill={skin} stroke={ink(skin)} strokeWidth={sw} />
      {[-1, 1].map((sd) => <ellipse key={`bl${sd}`} cx={X + sd * hx * 0.56} cy={HY + hy * 0.3} rx={0.1 * K} ry={0.06 * K} fill={blush} filter={`url(#zacht${uid})`} />)}
      {look.freckles && [-1, 1].flatMap((sd) => [[0.5, 0.22], [0.62, 0.28], [0.54, 0.34]].map(([fx, fy], i) => <circle key={`fr${sd}${i}`} cx={X + sd * hx * fx} cy={HY + hy * fy} r={1} fill={shade(skin, -0.22)} />))}
      <ellipse cx={X} cy={HY + hy * 0.19} rx={2.4} ry={1.8} fill={shade(skin, -0.06)} />
      {[-1, 1].map(eye)}
      {[-1, 1].map(brow)}
      {mouth}
      {front}
      {glasses && <g>{[-1, 1].map((sd) => ids.has('sterren') ? <path key={`g${sd}`} d={star(X + sd * eyeX, eyeY, 8.5, 4)} fill="none" stroke={glasses} strokeWidth={2} /> : <circle key={`g${sd}`} cx={X + sd * eyeX} cy={eyeY} r={6.8} fill={ids.has('bril') ? 'rgba(48,52,74,0.85)' : 'none'} stroke={glasses} strokeWidth={1.8} />)}<path d={`M${X - eyeX + 6.6},${eyeY - 1} Q${X},${eyeY - 4} ${X + eyeX - 6.6},${eyeY - 1}`} stroke={glasses} strokeWidth={1.6} fill="none" /></g>}
      {hats}
      </g>
      {/* in de hand */}
      {ids.has('toverstaf') && <g><line x1={X - SHOULDER.x * K - 6} y1={Y(0.86)} x2={X - SHOULDER.x * K - 14} y2={Y(1.2)} stroke="#3d405b" strokeWidth={2.4} strokeLinecap="round" /><path d={star(X - SHOULDER.x * K - 15, Y(1.24), 6.5, 3)} fill="#ffc93c" /></g>}
      {ids.has('ballon') && <g><line x1={X + SHOULDER.x * K + 8} y1={Y(0.82)} x2={X + SHOULDER.x * K + 14} y2={Y(2.1)} stroke="#6b6b7b" strokeWidth={0.8} /><ellipse cx={X + SHOULDER.x * K + 15} cy={Y(2.3)} rx={13} ry={16} fill={acc} stroke={ink(acc)} strokeWidth={sw} /></g>}
      {ids.has('voetbal') && <circle cx={X + SHOULDER.x * K + 10} cy={Y(0.72)} r={9} fill="#fff" stroke="#2b2d42" strokeWidth={1.4} />}
      {ids.has('knuffel') && <g><circle cx={X + SHOULDER.x * K + 9} cy={Y(0.78)} r={8} fill="#c99a6e" /><circle cx={X + SHOULDER.x * K + 9} cy={Y(0.98)} r={6.5} fill="#c99a6e" /><circle cx={X + SHOULDER.x * K + 4} cy={Y(1.06)} r={2.6} fill="#c99a6e" /><circle cx={X + SHOULDER.x * K + 14} cy={Y(1.06)} r={2.6} fill="#c99a6e" /></g>}
    </g>
  );
  const pet = look.pet !== 'geen' && framing === 'volledig' ? PET_BY_ID[look.pet] : undefined;
  const pHY = Y(NECK_Y + NECK_LIFT) + (HY - Y(NECK_Y)) * HEAD_S, phx = hx * HEAD_S;
  const vb = framing === 'portret' ? `${X - phx * 1.75} ${pHY - hy * HEAD_S * 1.5} ${phx * 3.5} ${phx * 3.5}` : pet ? '6 2 214 214' : '10 0 180 210';
  return (
    <svg viewBox={vb} width={size} height={size} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} data-stijl-2d="held" data-testid="held-2d" style={round ? { borderRadius: '50%', background: 'radial-gradient(circle at 50% 35%, #fffaf3, var(--c-soft) 70%)' } : undefined}>
      <defs>
        <filter id={`zacht${uid}`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" /></filter>
        <radialGradient id={`iris${uid}`} cx="50%" cy="70%" r="70%"><stop offset="0" stopColor={shade(iris, 0.22, 0.1)} /><stop offset="0.6" stopColor={iris} /><stop offset="1" stopColor={shade(iris, -0.2)} /></radialGradient>
        {cl.pattern !== 'geen' && (
          <pattern id={`p${uid}`} width="16" height="16" patternUnits="userSpaceOnUse">
            <rect width="16" height="16" fill={cl.top} />
            {cl.pattern === 'strepen' && <rect y="0" width="16" height="5" fill={acc} />}
            {cl.pattern === 'sterren' && <path d={star(8, 8, 3.6, 1.6)} fill="#ffe27a" />}
            {cl.pattern === 'regenboog' && ['#ff8fab', '#ffd166', '#9be3b0', '#7bd3f2'].map((c, i) => <rect key={c} y={i * 4} width="16" height="4" fill={c} />)}
          </pattern>
        )}
      </defs>
      {framing === 'volledig' && <ellipse cx={X} cy={Y(0)} rx={0.62 * K} ry={0.1 * K} fill="rgba(50,30,70,0.18)" />}
      {body}
      {pet && <PetFlat pet={pet.id} colors={pet.colors} x={X + 0.95 * K} y={Y(0)} />}
    </svg>
  );
}

function shadeSafe(i: number): string {
  // dezelfde stofkleuren als het 3D-figuur
  return CLOTH[i] ?? '#b69cff';
}
const CLOTH = CLOTH_COLORS.map((c) => c.hex);

function star(x: number, y: number, r: number, r2: number): string {
  let d = '';
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? r2 : r; d += `${i ? 'L' : 'M'}${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr).toFixed(1)}`; }
  return d + 'Z';
}

/** Oog als SVG, zelfde opbouw als drawEye in hero.ts. W×H px, links-boven op 0,0. */
function svgEye(W: number, H: number, style: EyeStyle, iris: string, uid: string): ReactNode {
  const cx = W / 2, cy = H * 0.56;
  const ink = '#2a1c22';
  if (style === 'lachend') return <path d={`M${cx - W * 0.3},${cy + H * 0.06} Q${cx},${cy - H * 0.3} ${cx + W * 0.3},${cy + H * 0.06}`} stroke={ink} strokeWidth={W * 0.13} strokeLinecap="round" fill="none" />;
  const rx = W * 0.4, ry = H * 0.4;
  const ix = cx + rx * 0.04, iy = cy + ry * 0.06, ir = rx * 0.8, iry = ry * 0.84;
  const clip = `oc${uid}${Math.round(W * 10)}`;
  return (
    <g>
      <clipPath id={clip}><ellipse cx={cx} cy={cy} rx={rx} ry={ry} /></clipPath>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#fff" />
      <g clipPath={`url(#${clip})`}>
        <ellipse cx={ix} cy={iy} rx={ir} ry={iry} fill={`url(#iris${uid})`} stroke={shade(iris, -0.3)} strokeWidth={W * 0.035} />
        <ellipse cx={ix} cy={iy} rx={ir * 0.5} ry={iry * 0.52} fill="#1b1220" />
        {style === 'sterren'
          ? <path d={star(ix + ir * 0.32, iy - iry * 0.36, ir * 0.42, ir * 0.18)} fill="#fff" />
          : <ellipse cx={ix + ir * 0.34} cy={iy - iry * 0.36} rx={ir * 0.3} ry={iry * 0.26} fill="#fff" />}
        <ellipse cx={ix - ir * 0.36} cy={iy + iry * 0.42} rx={ir * 0.13} ry={iry * 0.11} fill="#fff" />
      </g>
      <path d={`M${cx - rx * 0.98},${cy - ry * 0.2} A${rx},${ry} 0 0 1 ${cx + rx * 0.99},${cy - ry * 0.1}`} stroke={ink} strokeWidth={W * (style === 'wimpers' ? 0.11 : 0.085)} fill="none" strokeLinecap="round" />
      <path d={`M${cx + rx * 0.92},${cy - ry * 0.32} Q${cx + rx * 1.22},${cy - ry * 0.55} ${cx + rx * 1.18},${cy - ry * 0.85} Q${cx + rx * 1.02},${cy - ry * 0.62} ${cx + rx * 0.78},${cy - ry * 0.62} Z`} fill={ink} />
    </g>
  );
}

function PetFlat({ pet, colors, x, y }: { pet: string; colors: [string, string, string]; x: number; y: number }) {
  const [a, b, c] = colors;
  const o = shade(a, luminance(a) > 0.55 ? -0.32 : -0.2);
  const bird = pet === 'uil';
  return (
    <g transform={`translate(${x},${y})`}>
      <ellipse cx={0} cy={2} rx={22} ry={4} fill="rgba(50,30,70,0.16)" />
      <ellipse cx={0} cy={-18} rx={bird ? 16 : 19} ry={bird ? 20 : 14} fill={a} stroke={o} strokeWidth={1.4} />
      {pet === 'konijn' && [-1, 1].map((s) => <ellipse key={s} cx={s * 5} cy={-58} rx={3.6} ry={10} fill={a} stroke={o} strokeWidth={1.2} />)}
      {(pet === 'kat' || pet === 'vos') && [-1, 1].map((s) => <path key={s} d={`M${s * 4},-48 L${s * 10},-60 L${s * 14},-46 Z`} fill={a} stroke={o} strokeWidth={1.2} />)}
      {pet === 'panda' && [-1, 1].map((s) => <circle key={s} cx={s * 10} cy={-49} r={4} fill={b} />)}
      {pet === 'eenhoorn' && <path d="M-2,-50 L1,-64 L3,-50 Z" fill={c} />}
      <circle cx={0} cy={-38} r={13} fill={a} stroke={o} strokeWidth={1.4} />
      <ellipse cx={0} cy={-34} rx={6} ry={4} fill={pet === 'panda' ? a : b} />
      {[-1, 1].map((s) => <g key={s}>{pet === 'panda' && <ellipse cx={s * 5} cy={-40} rx={3.6} ry={4} fill={b} />}<circle cx={s * 5} cy={-40} r={2.2} fill="#1b1220" /><circle cx={s * 5 + 0.8} cy={-41} r={0.7} fill="#fff" /></g>)}
      {pet === 'uil' && <path d="M-2,-36 L0,-32 L2,-36 Z" fill={c} />}
    </g>
  );
}
