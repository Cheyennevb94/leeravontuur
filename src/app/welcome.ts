// Openbare welkomstpagina: enkel voor een nieuw toestel.
// Bestaande gebruikers (minstens één lokaal profiel, of een toestel dat al
// gekoppeld/aangemeld is, of een koppelcode via de QR-code) gaan rechtstreeks
// naar de profielkeuze. De welkomstpagina blijft daarna bereikbaar via
// "Over Mijn Leeravontuur". Leest enkel; schrijft niets.

/** Sleutel waaronder de Supabase-sessie bewaard wordt (zie src/ai/cloud.ts › storageKey). */
export const AUTH_STORAGE_KEY = 'leeravontuur-auth';

function has(store: 'localStorage' | 'sessionStorage', key: string): boolean {
  try {
    return !!globalThis[store]?.getItem(key);
  } catch {
    return false;
  }
}

/** Is dit toestel al gekoppeld of is er een ouder aangemeld (of komt er een koppelcode binnen)? */
export function deviceKnown(): boolean {
  return has('localStorage', AUTH_STORAGE_KEY) || has('sessionStorage', 'lv-koppelcode');
}

export function shouldShowWelcome(profileCount: number, known = deviceKnown()): boolean {
  return profileCount === 0 && !known;
}
