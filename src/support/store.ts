// Kleine globale toestand voor de leesondersteuning: de instellingen van het
// actieve kind, "Rustig lezen" (enkel deze sessie) en welke hulp tijdens de
// huidige vraag gebruikt werd. Werkt ook buiten de AppProvider (tests, demo).
import { useSyncExternalStore } from 'react';
import { activeSupportUses, defaultSupport, sanitizeSupport, type SupportSettings, type SupportUse } from '../domain/support';

export interface SupportState {
  childId: string | null;
  settings: SupportSettings;
  /** Prikkelarme leesomgeving (knop "Rustig lezen"); blijft enkel deze sessie. */
  calmReading: boolean;
  /** Leesliniaal tijdelijk weggeklikt door het kind. */
  rulerHidden: boolean;
}

const CALM_KEY = 'lv-rustig-lezen';
const readCalm = () => { try { return sessionStorage.getItem(CALM_KEY) === '1'; } catch { return false; } };

let state: SupportState = { childId: null, settings: defaultSupport(), calmReading: false, rulerHidden: false };
const listeners = new Set<() => void>();
const emit = () => { for (const l of listeners) l(); };

export function getSupportState(): SupportState { return state; }

/** Zet de instellingen van het actieve kind (SupportLayer). Geen kind = alles standaard. */
export function setActiveSupport(childId: string | null, raw: unknown) {
  const settings = childId ? sanitizeSupport(raw) : defaultSupport();
  const calm = childId ? (state.childId === childId ? state.calmReading : readCalm()) : false;
  if (state.childId === childId && JSON.stringify(state.settings) === JSON.stringify(settings) && state.calmReading === calm) return;
  // Ander kind (of geen kind): hulp van de vorige vraag telt niet mee.
  if (state.childId !== childId) used = new Set();
  state = { ...state, childId, settings, calmReading: calm, rulerHidden: state.childId === childId ? state.rulerHidden : false };
  emit();
}

export function setCalmReading(on: boolean) {
  try { if (on) sessionStorage.setItem(CALM_KEY, '1'); else sessionStorage.removeItem(CALM_KEY); } catch { /* privémodus */ }
  state = { ...state, calmReading: on };
  if (on) noteSupport('rustig-lezen');
  emit();
}

export function setRulerHidden(hidden: boolean) {
  state = { ...state, rulerHidden: hidden };
  emit();
}

export function subscribeSupport(l: () => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}

/** Huidige leesondersteuning in een component. */
export function useSupport(): SupportState {
  return useSyncExternalStore(subscribeSupport, getSupportState, getSupportState);
}

// ---------- Registratie per vraag ----------
let used = new Set<SupportUse>();
/** Het kind gebruikte een hulpmiddel (voorlezen, woord aantikken, ...). */
export function noteSupport(u: SupportUse) { used.add(u); }
/** Begin van een nieuwe vraag. */
export function resetSupportUses() { used = new Set(); }
/**
 * Alle ondersteuning bij deze vraag: actieve instellingen + wat het kind
 * aantikte. Enkel ter info voor de ouder; telt nooit mee voor XP, munten of juist.
 */
export function supportUsesNow(): string[] {
  return [...new Set([...activeSupportUses(state.childId ? state.settings : undefined, state.calmReading), ...used])].sort();
}
