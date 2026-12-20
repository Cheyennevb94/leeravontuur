// Lichte 2D-weergave van de drie nieuwe avatarstijlen (herontwerp 13/12).
// Zelfde verhoudingen, kleuren en gezicht als het 3D-figuur in
// components/avatar3d/styled.ts, maar als kleine SVG: voor tragere toestellen,
// "Tekening"-weergave, minder bewegingen en wanneer WebGL ontbreekt.
import { useId } from 'react';
import { CLOTH_COLORS, EYE_COLORS, HAIR_COLORS, OUTFIT_BY_ID, SKIN_TONES, isScarf, type AvatarLook } from '../../domain/avatar';
import type { AvatarStyle } from '../avatar3d/styleList';
import { HeroFlat } from './HeroFlat';

// Maten in eenheden van het 3D-figuur (voeten op 0, top op 3,1): zie SPECS in styled.ts.
const SPEC: Record<Exclude<AvatarStyle, 'held'>, { headR: number; headSY: number; hipY: number; sh: number; waist: number; limb: number; leg: number; neck: number }> = {
  verhaal: { headR: 0.34, headSY: 1.08, hipY: 1.24, sh: 0.4, waist: 0.33, limb: 0.095, leg: 0.122, neck: 0.11 },
  cartoon: { headR: 0.45, headSY: 1.02, hipY: 1.0, sh: 0.42, waist: 0.37, limb: 0.11, leg: 0.13, neck: 0.06 },
  fantasie: { headR: 0.375, headSY: 1.1, hipY: 1.3, sh: 0.37, waist: 0.3, limb: 0.088, leg: 0.112, neck: 0.1 }
};

const shadeHex = (hex: string, f: number) => {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `#${((c(n >> 16) << 16) | (c((n >> 8) & 255) << 8) | c(n & 255)).toString(16).padStart(6, '0')}`;
};

export function StyledFlat({ look, styleId, size = 96, framing = 'volledig', label, round = false }: { look: AvatarLook; styleId: AvatarStyle; size?: number; framing?: 'volledig' | 'portret'; label?: string; round?: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  if (styleId === 'held') return <HeroFlat look={look} size={size} framing={framing} label={label} round={round} />;
  const S = SPEC[styleId];
  const K = 60; // px per eenheid
  const X = 100; // midden
  const Y = (u: number) => 200 - u * K; // y in px (voeten op 200)
  const skin = SKIN_TONES[look.skin]?.hex ?? SKIN_TONES[3].hex;
  const hair = HAIR_COLORS[look.hairColor]?.hex ?? HAIR_COLORS[1].hex;
  const iris = EYE_COLORS[look.eyeColor]?.hex ?? EYE_COLORS[0].hex;
  const outfit = look.outfit !== 'geen' ? OUTFIT_BY_ID[look.outfit] : undefined;
  const top = outfit ? outfit.colors[0] : look.dress !== 'geen' ? CLOTH_COLORS[look.dressColor].hex : CLOTH_COLORS[look.topColor].hex;
  const bottom = outfit ? outfit.colors[1] : CLOTH_COLORS[look.bottomColor].hex;
  const shoe = CLOTH_COLORS[look.shoeColor].hex;
  const scarfOn = isScarf(look.hair);
  const scarf = CLOTH_COLORS[look.scarfColor].hex;
  const line = styleId === 'cartoon' ? '#2d1f3a' : 'none';
  const sw = styleId === 'cartoon' ? 2.2 : 0;

  const headCY = 3.1 - S.headR * S.headSY - 0.035;
  const hx = S.headR * K;
  const hy = S.headR * S.headSY * K;
  const HY = Y(headCY);
  const chin = headCY - S.headR * S.headSY * 0.9;
  const shoulder = chin - S.neck;
  const torsoTop = Y(shoulder + 0.06);
  const hip = Y(S.hipY);
  const skirt = look.dress !== 'geen' || look.bottom === 'rokje';
  const longSleeve = (look.top !== 'tshirt' && look.top !== 'blouse') || look.jacket !== 'geen' || !!outfit;
  const legsCovered = !skirt && look.bottom !== 'kortebroek';

  // gezicht (vereenvoudigd uit drawFace in styled.ts)
  const eyeDX = hx * (styleId === 'cartoon' ? 0.36 : 0.33);
  const eyeY = HY + (styleId === 'cartoon' ? 1 : 0);
  const eyeR = styleId === 'cartoon' ? hx * 0.17 : styleId === 'fantasie' ? hx * 0.13 : hx * 0.11;
  const mouthY = HY + hy * 0.42;

  const vb = framing === 'portret' ? `${X - hx * 1.6} ${HY - hy * 1.45} ${hx * 3.2} ${hx * 3.2}` : '20 0 160 205';
  const armLen = (shoulder - S.hipY) * 0.95 + 0.12;
  const arm = (side: number) => {
    const x0 = X + side * (S.sh * 0.86 + S.limb * 0.45) * K;
    const y0 = Y(shoulder - S.limb * 1.3);
    const x1 = x0 + side * armLen * K * 0.17;
    const y1 = y0 + armLen * K;
    return (
      <g key={side}>
        <line x1={x0} y1={y0} x2={x1} y2={y1} stroke={longSleeve ? top : skin} strokeWidth={S.limb * 2 * K} strokeLinecap="round" />
        {!longSleeve && <line x1={x0} y1={y0} x2={x0 + side * 2} y2={y0 + armLen * K * 0.3} stroke={top} strokeWidth={S.limb * 2.6 * K} strokeLinecap="round" />}
        <circle cx={x1} cy={y1 + S.limb * K * 0.5} r={S.limb * K * 1.15} fill={skin} stroke={line} strokeWidth={sw} />
      </g>
    );
  };
  const leg = (side: number) => {
    const x = X + side * S.waist * 0.48 * K;
    return (
      <g key={side}>
        <line x1={x} y1={hip} x2={x} y2={Y(0.12)} stroke={legsCovered || look.bottom === 'legging' ? bottom : skin} strokeWidth={S.leg * 2 * K} strokeLinecap="round" />
        {look.bottom === 'kortebroek' && !skirt && <line x1={x} y1={hip} x2={x} y2={hip + 14} stroke={bottom} strokeWidth={S.leg * 2.5 * K} strokeLinecap="round" />}
        <ellipse cx={x + side * 1} cy={Y(0.06)} rx={S.leg * K * 1.3} ry={7} fill={shoe} stroke={line} strokeWidth={sw} />
        {styleId === 'fantasie' && <rect x={x - S.leg * K * 1.2} y={Y(0.32)} width={S.leg * K * 2.4} height={16} rx={6} fill={shoe} />}
      </g>
    );
  };

  const hairBack = () => {
    if (scarfOn) return <path d={`M${X - hx * 1.15} ${HY} Q${X - hx * 1.2} ${HY + hy * 1.5} ${X - S.sh * K * 1.05} ${torsoTop + 22} L${X + S.sh * K * 1.05} ${torsoTop + 22} Q${X + hx * 1.2} ${HY + hy * 1.5} ${X + hx * 1.15} ${HY} Z`} fill={scarf} stroke={line} strokeWidth={sw} />;
    switch (look.hair) {
      case 'afro': return <ellipse cx={X} cy={HY - hy * 0.25} rx={hx * 1.5} ry={hy * 1.3} fill={hair} stroke={line} strokeWidth={sw} />;
      case 'lang': return <rect x={X - hx * 1.05} y={HY - hy * 0.6} width={hx * 2.1} height={hy * 2.1} rx={hx * 0.6} fill={hair} />;
      case 'vlechten': return (
        <g fill={hair} stroke={line} strokeWidth={sw}>
          {[-1, 1].map((s) => Array.from({ length: 6 }, (_, j) => <ellipse key={`${s}${j}`} cx={X + s * (hx * 0.95 - j * 0.4)} cy={HY + hy * 0.25 + j * 4.6} rx={4} ry={3.4} />))}
        </g>
      );
      default: return null;
    }
  };
  const hairFront = () => {
    if (scarfOn) return <path d={`M${X - hx * 1.12} ${HY + hy * 0.3} A${hx * 1.12} ${hy * 1.12} 0 1 1 ${X + hx * 1.12} ${HY + hy * 0.3} L${X + hx * 0.8} ${HY + hy * 0.3} A${hx * 0.82} ${hy * 0.9} 0 1 0 ${X - hx * 0.8} ${HY + hy * 0.3} Z`} fill={scarf} stroke={line} strokeWidth={sw} />;
    if (look.hair === 'krullen') {
      return <g fill={hair} stroke={line} strokeWidth={sw * 0.6}>{Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (1.02 + (i / 12) * 0.96); return <circle key={i} cx={X + Math.cos(a) * hx * 1.02} cy={HY + Math.sin(a) * hy * 1.0} r={hx * 0.2} />; })}</g>;
    }
    const capTop = HY - hy * 1.07;
    const fringe = look.hair === 'kort' || look.hair === 'heelkort' || look.hair === 'stekels' ? HY - hy * 0.45 : HY - hy * 0.55;
    return (
      <g>
        <path d={`M${X - hx * 1.04} ${HY - hy * 0.05} Q${X - hx * 1.1} ${capTop} ${X} ${capTop} Q${X + hx * 1.1} ${capTop} ${X + hx * 1.04} ${HY - hy * 0.05} Q${X + hx * 0.8} ${fringe - 4} ${X + 2} ${fringe} Q${X - hx * 0.8} ${fringe - 4} ${X - hx * 1.04} ${HY - hy * 0.05} Z`} fill={hair} stroke={line} strokeWidth={sw} />
        {look.hair === 'knot' && <circle cx={X} cy={capTop - 5} r={hx * 0.38} fill={hair} stroke={line} strokeWidth={sw} />}
        {look.hair === 'paardenstaart' && <path d={`M${X + hx * 0.7} ${HY - hy * 0.6} Q${X + hx * 1.7} ${HY} ${X + hx * 1.1} ${HY + hy * 1.1}`} stroke={hair} strokeWidth={hx * 0.35} fill="none" strokeLinecap="round" />}
        {look.hair === 'staartjes' && [-1, 1].map((s) => <ellipse key={s} cx={X + s * hx * 1.2} cy={HY - hy * 0.2} rx={hx * 0.25} ry={hy * 0.45} fill={hair} />)}
      </g>
    );
  };
  const eye = (cx: number) => look.eyes === 'lachend' ? (
    <path d={`M${cx - eyeR} ${eyeY + 1} Q${cx} ${eyeY - eyeR} ${cx + eyeR} ${eyeY + 1}`} stroke="#3a2420" strokeWidth={1.6} fill="none" strokeLinecap="round" />
  ) : (
    <g>
      <ellipse cx={cx} cy={eyeY} rx={eyeR * (styleId === 'fantasie' ? 1.4 : 1.15)} ry={eyeR * (styleId === 'fantasie' ? 0.85 : 1.1)} fill="#fffdfb" />
      <circle cx={cx} cy={eyeY + 0.3} r={eyeR * 0.78} fill={iris} />
      <circle cx={cx} cy={eyeY + 0.3} r={eyeR * 0.38} fill="#1a1014" />
      <circle cx={cx - eyeR * 0.3} cy={eyeY - eyeR * 0.3} r={eyeR * 0.22} fill="#fff" />
    </g>
  );

  const body = (
    <g>
      {styleId === 'fantasie' && <path d={`M${X - S.sh * K * 0.9} ${torsoTop + 4} L${X - S.sh * K * 1.35} ${hip + 22} L${X + S.sh * K * 1.35} ${hip + 22} L${X + S.sh * K * 0.9} ${torsoTop + 4} Z`} fill="#3d5a9e" />}
      {[-1, 1].map(leg)}
      {[-1, 1].map(arm)}
      <path d={`M${X - S.sh * K * 0.9} ${torsoTop + 6} Q${X - S.sh * K} ${torsoTop} ${X - S.sh * K * 0.5} ${torsoTop - 2} L${X + S.sh * K * 0.5} ${torsoTop - 2} Q${X + S.sh * K} ${torsoTop} ${X + S.sh * K * 0.9} ${torsoTop + 6} L${X + S.waist * K * 1.04} ${hip + 2} L${X - S.waist * K * 1.04} ${hip + 2} Z`} fill={top} stroke={line} strokeWidth={sw} />
      {skirt ? (
        <path d={`M${X - S.waist * K * 1.02} ${hip - 6} L${X - S.waist * K * 1.5} ${hip + (look.dress !== 'geen' ? 28 : 20)} L${X + S.waist * K * 1.5} ${hip + (look.dress !== 'geen' ? 28 : 20)} L${X + S.waist * K * 1.02} ${hip - 6} Z`} fill={look.dress !== 'geen' ? top : bottom} stroke={line} strokeWidth={sw} />
      ) : (
        <rect x={X - S.waist * K} y={hip - 6} width={S.waist * K * 2} height={14} rx={6} fill={bottom} stroke={line} strokeWidth={sw} />
      )}
      {styleId === 'fantasie' && <rect x={X - S.waist * K * 1.05} y={hip - 10} width={S.waist * K * 2.1} height={5} fill="#3d5a9e" />}
      {look.accessories.includes('rugzak') && [-1, 1].map((s) => <line key={s} x1={X + s * S.sh * K * 0.55} y1={torsoTop} x2={X + s * S.sh * K * 0.6} y2={torsoTop + 26} stroke={CLOTH_COLORS[(look.topColor + 3) % CLOTH_COLORS.length].hex} strokeWidth={4} strokeLinecap="round" />)}
      <rect x={X - S.headR * K * 0.28} y={Y(shoulder + S.neck + 0.05)} width={S.headR * K * 0.56} height={S.neck * K + 8} fill={skin} />
    </g>
  );

  return (
    <svg viewBox={vb} width={size} height={size} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} data-stijl-2d={styleId}
      style={round ? { borderRadius: '50%', background: 'radial-gradient(circle at 50% 35%, #fffaf3, var(--c-soft) 70%)' } : undefined}>
      <defs>
        <radialGradient id={`sk${uid}`} cx="45%" cy="40%" r="70%"><stop offset="0%" stopColor={shadeHex(skin, 1.04)} /><stop offset="100%" stopColor={shadeHex(skin, styleId === 'cartoon' ? 1 : 0.9)} /></radialGradient>
      </defs>
      {framing === 'volledig' && <ellipse cx={X} cy={201} rx={36} ry={5} fill="rgba(60,40,80,.18)" />}
      {hairBack()}
      {body}
      {!scarfOn && ['kort', 'heelkort', 'stekels', 'knot', 'paardenstaart', 'staartjes'].includes(look.hair) && [-1, 1].map((s) => <ellipse key={s} cx={X + s * hx * 0.98} cy={HY + 2} rx={4} ry={6} fill={skin} />)}
      <ellipse cx={X} cy={HY} rx={hx} ry={hy} fill={`url(#sk${uid})`} stroke={line} strokeWidth={sw} />
      {[-1, 1].map((s) => <ellipse key={s} cx={X + s * (eyeDX + 5)} cy={HY + hy * 0.28} rx={hx * 0.14} ry={hx * 0.09} fill="rgba(255,120,120,.35)" />)}
      {eye(X - eyeDX)}
      {eye(X + eyeDX)}
      {[-1, 1].map((s) => <path key={s} d={`M${X + s * eyeDX - 4} ${eyeY - eyeR * 2.1} Q${X + s * eyeDX} ${eyeY - eyeR * 2.6} ${X + s * eyeDX + 4.5} ${eyeY - eyeR * 2.0}`} stroke={scarfOn ? HAIR_COLORS[1].hex : shadeHex(hair, 0.85)} strokeWidth={styleId === 'cartoon' ? 2.2 : 1.4} fill="none" strokeLinecap="round" />)}
      {styleId === 'cartoon'
        ? <path d={`M${X - 6} ${mouthY - 1} Q${X} ${mouthY + 6} ${X + 6} ${mouthY - 1} Z`} fill="#7a2b35" />
        : <path d={`M${X - 4.5} ${mouthY} Q${X} ${mouthY + 3.5} ${X + 4.5} ${mouthY}`} stroke="#9a4a4a" strokeWidth={1.3} fill="none" strokeLinecap="round" />}
      {hairFront()}
    </svg>
  );
}
