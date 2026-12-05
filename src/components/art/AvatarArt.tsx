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
