// Herkent eenvoudige gesproken of getypte vragen lokaal (gratis, zonder AI).
export type Intent = 'moe' | 'trager' | 'sneller' | 'herhaal' | 'voorbeeld' | 'snap-niet' | 'is-juist' | 'tip' | 'stop' | null;

const RULES: [Intent, RegExp][] = [
  ['stop', /^(stop|hou op|zwijg|stil)\b/],
  ['moe', /\b(ik ben moe|moe|pauze|ik kan niet meer|ik heb geen zin|slaap)\b/],
  ['trager', /\b(trager|langzamer|niet zo snel|te snel|rustiger)\b/],
  ['sneller', /\b(sneller|vlugger|te traag)\b/],
  ['herhaal', /\b(nog (eens|een keer)|herhaal|opnieuw (zeggen|uitleggen)|wat zei je|leg .*nog eens uit)\b/],
  ['voorbeeld', /\b(voorbeeld)\b/],
  ['snap-niet', /\b(ik (snap|begrijp|versta) (het|dit|deze oefening)? ?niet|snap er niks van|help(en)?)\b/],
  ['is-juist', /\b(is (mijn antwoord|het|dat) (juist|goed)|klopt (het|dat))\b/],
  ['tip', /\b(tip|hint)\b/]
];

export function detectIntent(text: string): Intent {
  const t = text.toLowerCase().replace(/[!?.,]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!t || t.length > 120) return null;
  for (const [intent, re] of RULES) if (re.test(t)) return intent;
  return null;
}

export const BREAK_TEXT = 'Goed dat je het zegt. Even pauzeren is slim. Drink wat water, rek je uit of loop even rond. Kom terug wanneer je klaar bent: je werk blijft bewaard.';
