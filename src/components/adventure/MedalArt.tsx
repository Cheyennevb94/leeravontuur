// Medaille als kleine SVG (eigen ontwerp): lint, rand en een glanzende schijf.
// Brons, zilver of goud; nog niet verdiend = grijze, gestippelde plek.
import type { MedalTier } from '../../domain/adventure';

const TIER: Record<MedalTier, { rim: string; face: string; shine: string; ribbon: [string, string] }> = {
  brons: { rim: '#9a5b2e', face: '#d08a52', shine: '#f3c39a', ribbon: ['#4d96ff', '#2f6fd6'] },
  zilver: { rim: '#7d8796', face: '#c9d1dc', shine: '#f4f7fb', ribbon: ['#ff6f91', '#d6476b'] },
  goud: { rim: '#b07a00', face: '#ffc93c', shine: '#fff1b8', ribbon: ['#2ec4b6', '#18978b'] }
};

export function MedalArt({ tier, emoji, size = 56, earned = true, label }: { tier: MedalTier; emoji?: string; size?: number; earned?: boolean; label?: string }) {
  const t = TIER[tier];
  return (
    <svg viewBox="0 0 64 80" width={size} height={(size * 80) / 64} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} className="medal-art" data-earned={earned}>
      {earned ? (
        <>
          <path d="M18 2 L30 30 L22 34 L10 6 Z" fill={t.ribbon[0]} />
          <path d="M46 2 L34 30 L42 34 L54 6 Z" fill={t.ribbon[1]} />
          <circle cx="32" cy="50" r="24" fill={t.rim} />
          <circle cx="32" cy="50" r="19.5" fill={t.face} />
          <path d="M16 44 A17 17 0 0 1 40 33" stroke={t.shine} strokeWidth="4" strokeLinecap="round" fill="none" opacity=".9" />
          {emoji ? <text x="32" y="58" textAnchor="middle" fontSize="20">{emoji}</text> : <path d="M32 39 l3.4 7 7.6 1 -5.5 5.3 1.3 7.6 -6.8 -3.6 -6.8 3.6 1.3 -7.6 -5.5 -5.3 7.6 -1 Z" fill={t.rim} />}
        </>
      ) : (
        <>
          <circle cx="32" cy="50" r="22" fill="none" stroke="currentColor" strokeOpacity=".35" strokeWidth="3" strokeDasharray="5 5" />
          <path d="M26 50 h12 M32 44 v12" stroke="currentColor" strokeOpacity=".35" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
