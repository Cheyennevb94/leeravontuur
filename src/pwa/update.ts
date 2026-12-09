// Veilige updates (7.0).
//
// De service worker staat op registerType 'prompt': een nieuwe versie wordt op
// de achtergrond gedownload maar neemt NIET vanzelf over. De ouder of het kind
// tikt op "Bijwerken". Die melding verschijnt nooit tijdens een les.
//
// Lesvlag: zet hem aan bij het begin van een les (of spel/dictee/toets) en uit
// op het einde:
//   import { setLessonActive } from '../pwa/update';
//   useEffect(() => { setLessonActive(true); return () => setLessonActive(false); }, []);
// De vlag staat in het geheugen (window.__lvLessonActive) én in localStorage
// 'lv-lesson-active' (tijdstempel), zodat ook een tweede tabblad weet dat er
// een les bezig is. Een vergeten vlag vervalt na LESSON_FLAG_MAX_MS.
//
// Updaten wist nooit IndexedDB: enkel de oude bestanden in de cache (Cache
// Storage van workbox) worden vervangen. Profielen, punten, huiswerk en
// woordenlijsten staan in IndexedDB en blijven staan.

export const LESSON_FLAG_KEY = 'lv-lesson-active';
export const LESSON_FLAG_MAX_MS = 3 * 60 * 60 * 1000;

/** Schermen (route-namen) waarin een kind bezig is: daar nooit een updatemelding. */
export const BUSY_ROUTES = ['lesson', 'game', 'dicteeRun', 'dicteeCheck', 'spelling', 'lezen', 'toets', 'coach', 'scan', 'french', 'religion', 'arabic', 'atelier'] as const;
export const isBusyRoute = (name: string) => (BUSY_ROUTES as readonly string[]).includes(name);

declare global {
  interface Window { __lvLessonActive?: boolean }
}

export interface UpdateState {
  /** Er staat een nieuwe versie klaar (wacht op toestemming). */
  needRefresh: boolean;
  /** De app is net voor het eerst offline klaar. */
  offlineReady: boolean;
  /** Er is een les bezig (in dit of een ander tabblad). */
  lessonActive: boolean;
  /** Bezig met bijwerken (herladen volgt). */
  updating: boolean;
}

let state: UpdateState = { needRefresh: false, offlineReady: false, lessonActive: false, updating: false };
const listeners = new Set<() => void>();
let doUpdate: ((reload?: boolean) => Promise<void>) | null = null;
let started = false;

function set(patch: Partial<UpdateState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export const getUpdateState = () => state;
export function subscribeUpdate(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }

function storedFlagActive(now = Date.now()): boolean {
  return Object.values(readFlags()).some((t) => Number.isFinite(t) && t > 0 && now - t < LESSON_FLAG_MAX_MS);
}

/** Is er nu een les bezig? (geheugen of localStorage, max. 3 uur oud) */
export function isLessonActive(now = Date.now()): boolean {
  return (typeof window !== 'undefined' && window.__lvLessonActive === true) || storedFlagActive(now);
}

/** Zet de lesvlag. Tijdens een les wordt geen updatemelding getoond en niet bijgewerkt. */
// Elk tabblad heeft een eigen id: een tabblad zonder les wist nooit de vlag van een ander tabblad.
const TAB_ID = Math.random().toString(36).slice(2);
function readFlags(): Record<string, number> {
  try {
    const raw = localStorage.getItem(LESSON_FLAG_KEY);
    if (!raw) return {};
    const v = JSON.parse(raw);
    if (typeof v === 'number') return { oud: v }; // oud formaat: één tijdstempel
    return v && typeof v === 'object' ? (v as Record<string, number>) : {};
  } catch { return {}; }
}
export function setLessonActive(active: boolean) {
  if (typeof window !== 'undefined') window.__lvLessonActive = active;
  try {
    const now = Date.now();
    const flags = Object.fromEntries(Object.entries(readFlags()).filter(([k, t]) => k !== TAB_ID && now - t < LESSON_FLAG_MAX_MS));
    if (active) flags[TAB_ID] = now;
    if (Object.keys(flags).length) localStorage.setItem(LESSON_FLAG_KEY, JSON.stringify(flags));
    else localStorage.removeItem(LESSON_FLAG_KEY);
  } catch { /* privémodus: enkel geheugen */ }
  set({ lessonActive: isLessonActive() });
}

/**
 * Automatisch bijwerken (9/12): staat er een nieuwe versie klaar en gaat de app
 * naar de achtergrond (tabblad weg, app dicht, scherm uit) terwijl er GEEN les
 * bezig is, dan wordt meteen bijgewerkt. Het kind ziet bij terugkeer gewoon de
 * nieuwe versie; niemand hoeft opnieuw te installeren. Tijdens een les gebeurt
 * er niets: dan wacht de update tot de volgende keer.
 */
export function autoUpdateWhenHidden(hidden: boolean): boolean {
  if (!hidden || !state.needRefresh || state.updating || !doUpdate) return false;
  if (isLessonActive()) return false;
  void applyUpdate();
  return true;
}

/** Moet de melding "Er is een nieuwe versie" nu zichtbaar zijn? */
export const shouldShowUpdate = (s: UpdateState = state) => s.needRefresh && !s.lessonActive && !s.updating;

/**
 * Werkt bij naar de nieuwe versie (herlaadt de pagina). Weigert tijdens een les.
 * Raakt IndexedDB niet aan.
 */
export async function applyUpdate(): Promise<'bijgewerkt' | 'les-bezig' | 'geen-update'> {
  if (isLessonActive()) { set({ lessonActive: true }); return 'les-bezig'; }
  if (!state.needRefresh || !doUpdate) return 'geen-update';
  set({ updating: true });
  try { await doUpdate(true); } catch { set({ updating: false }); return 'geen-update'; }
  return 'bijgewerkt';
}

/** Melding later opnieuw tonen (bij de volgende controle of herstart). */
export const dismissUpdate = () => set({ needRefresh: false });
export const dismissOfflineReady = () => set({ offlineReady: false });

/** Testhaak: doe alsof er een update klaarstaat (enkel voor unit tests en het testcentrum). */
export function __simulateUpdate(fn: (reload?: boolean) => Promise<void> = async () => {}) {
  doUpdate = fn;
  set({ needRefresh: true, updating: false });
}

/**
 * Registreert de service worker (één keer, vanuit main.tsx).
 * Zoekt elk uur en bij terugkeer naar de app naar een nieuwe versie.
 * Installeert die nooit tijdens een les: ofwel via de knop "Bijwerken",
 * ofwel vanzelf wanneer de app naar de achtergrond gaat (autoUpdateWhenHidden).
 */
export async function initUpdates() {
  if (started || typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  started = true;
  window.addEventListener('storage', (e) => { if (e.key === LESSON_FLAG_KEY) set({ lessonActive: isLessonActive() }); });
  set({ lessonActive: isLessonActive() });
  const { registerSW } = await import('virtual:pwa-register');
  doUpdate = registerSW({
    immediate: true,
    onNeedRefresh: () => set({ needRefresh: true }),
    onOfflineReady: () => set({ offlineReady: true }),
    onRegisteredSW(_url, reg) {
      if (!reg) return;
      const check = () => { if (navigator.onLine) reg.update().catch(() => {}); };
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') check();
        else autoUpdateWhenHidden(true);
      });
      setInterval(check, 60 * 60 * 1000);
    }
  });
}
