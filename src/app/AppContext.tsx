import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { ChildProfile, Lesson } from '../domain/types';
import * as repo from '../db/repo';
import { shouldShowWelcome } from './welcome';
import { applyTheme } from '../themes/themes';

export type Route =
  | { name: 'pick' }
  | { name: 'onboarding' }
  | { name: 'home' }
  | { name: 'lesson'; lesson: Lesson; mode?: 'normaal' | 'klein' }
  | { name: 'games' }
  | { name: 'game'; game: string }
  | { name: 'shop' }
  | { name: 'collection' }
  | { name: 'wardrobe' }
  | { name: 'arabic' }
  | { name: 'settings' }
  | { name: 'parentGate'; next: 'parent' }
  | { name: 'parent' }
  | { name: 'print' }
  // 4.0
  | { name: 'scan'; purpose: 'help' | 'verbeter' | 'woordenlijst' | 'lezen' }
  | { name: 'coach'; homeworkId?: string; check?: boolean }
  | { name: 'dictee'; editList?: string }
  | { name: 'dicteeRun'; listId: string; mode: import('../homework/types').DictationMode; support: 'proef' | 'oefen'; method: import('../homework/types').AnswerMethod; order: 'origineel' | 'willekeurig' }
  | { name: 'dicteeCheck'; resultId: string }
  | { name: 'spelling' }
  | { name: 'lezen'; homeworkId?: string }
  | { name: 'toets' }
  | { name: 'gsmOuder' }
  | { name: 'french' }
  | { name: 'religion' }
  // Inclusief 8/12: openbare welkomstpagina en demo zonder account.
  | { name: 'welcome' }
  | { name: 'demo' }
  // Herontwerp 13/12: 'demo' = rondleiding van 2 minuten, 'demoMenu' = de tien losse demo's.
  | { name: 'demoMenu' }
  // Herontwerp 13/12: testpreview met drie avatarstijlen (?stijlen=1).
  | { name: 'stijlen' }
  // Inclusief 8/12: lees- en spellingatelier.
  | { name: 'atelier' }
  // Dyslexie en leermotor 20/12: leesinstellingen per kind (ouder, achter pincode) en dagelijkse oefensessie.
  | { name: 'leesinstellingen'; childId: string }
  | { name: 'sessie' };

interface Ctx {
  route: Route;
  go: (r: Route) => void;
  profiles: ChildProfile[];
  child: ChildProfile | null;
  selectChild: (id: string | null) => void;
  reloadProfiles: () => Promise<void>;
  balance: { xp: number; coins: number };
  refreshBalance: () => Promise<void>;
  parentUnlocked: boolean;
  setParentUnlocked: (v: boolean) => void;
  ready: boolean;
}

const AppCtx = createContext<Ctx | null>(null);

/** Startscherm uit de adresbalk. ?demo=1 is een deelbare link naar de demo (verzonnen gegevens, niets bewaard). */
export function initialRoute(search = typeof location !== 'undefined' ? location.search : '', hash = typeof location !== 'undefined' ? location.hash : ''): Route {
  if (/[?&](ouder|herstel)=1/.test(search) || /access_token=|error_description=/.test(hash)) return { name: 'gsmOuder' };
  if (/[?&]demo(=1)?(&|$)/.test(search)) return { name: 'demo' };
  if (/[?&]welkom(=1)?(&|$)/.test(search)) return { name: 'welcome' };
  if (/[?&]stijlen(=1)?(&|$)/.test(search)) return { name: 'stijlen' };
  return { name: 'pick' };
}

export function AppProvider({ children }: { children: ReactNode }) {
  // Terug van de aanmeldlink in de e-mail: meteen naar 'Ouder op gsm'.
  const [route, setRoute] = useState<Route>(() => initialRoute());
  const [profiles, setProfiles] = useState<ChildProfile[]>([]);
  const [childId, setChildId] = useState<string | null>(() => sessionStorage.getItem('childId'));
  const [balance, setBalance] = useState({ xp: 0, coins: 0 });
  const [parentUnlocked, setParentUnlocked] = useState(false);
  const [ready, setReady] = useState(false);

  const reloadProfiles = useCallback(async () => {
    setProfiles(await repo.listProfiles());
  }, []);

  useEffect(() => {
    // Inclusief 8/12: een nieuw toestel (geen profiel, niet gekoppeld) start op de
    // welkomstpagina. Route en 'ready' in dezelfde render: geen flits van de profielkeuze.
    repo.listProfiles().then((ps) => {
      setProfiles(ps);
      if (shouldShowWelcome(ps.length)) setRoute((r) => (r.name === 'pick' ? { name: 'welcome' } : r));
      setReady(true);
    }).catch(() => {
      // Database niet leesbaar: nooit als nieuw toestel behandelen (geen welkomstpagina),
      // gewoon de profielkeuze tonen zodat back-up/herstel bereikbaar blijft.
      setReady(true);
    });
    // Vraag persistente opslag aan zodat de browser de gegevens niet zomaar wist.
    navigator.storage?.persist?.().catch(() => undefined);
    // Tijdelijke foto's van huiswerk automatisch wissen na de bewaartermijn.
    import('../homework/hwRepo').then((m) => m.purgeExpiredScans()).catch(() => undefined);
    // Gekoppelde tablet: stil synchroniseren bij het opstarten (enkel als cloud ingesteld is).
    if (import.meta.env.VITE_SUPABASE_URL) {
      const sync = (force = false) => import('../sync/sync').then((m) => m.syncNow(force)).catch(() => undefined);
      sync(true);
      // 7.0: opnieuw synchroniseren zodra internet terug is en wanneer de app op de achtergrond gaat.
      const onOnline = () => sync(true);
      const onHide = () => { if (document.visibilityState === 'hidden') sync(); };
      const onProfiles = () => reloadProfiles();
      window.addEventListener('online', onOnline);
      document.addEventListener('visibilitychange', onHide);
      window.addEventListener('lv-profiles-changed', onProfiles);
      return () => { window.removeEventListener('online', onOnline); document.removeEventListener('visibilitychange', onHide); window.removeEventListener('lv-profiles-changed', onProfiles); };
    }
  }, [reloadProfiles]);

  const child = profiles.find((p) => p.id === childId) ?? null;

  const refreshBalance = useCallback(async () => {
    if (child) setBalance(await repo.balances(child.id));
  }, [child]);

  useEffect(() => {
    refreshBalance();
  }, [refreshBalance]);

  useEffect(() => {
    if (child) applyTheme(child.theme, child.a11y);
    else applyTheme('regenboog');
  }, [child]);

  useEffect(() => {
    if (ready && child && route.name === 'pick') setRoute({ name: 'home' });
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectChild = (id: string | null) => {
    setChildId(id);
    if (id) sessionStorage.setItem('childId', id);
    else sessionStorage.removeItem('childId');
  };

  const go = (r: Route) => {
    // Ouderomgeving vergrendelt zodra je ze verlaat.
    const parentRoutes = ['parent', 'print', 'leesinstellingen'];
    if (!parentRoutes.includes(r.name) && parentRoutes.includes(route.name)) setParentUnlocked(false);
    setRoute(r);
    window.scrollTo?.(0, 0);
  };

  return (
    <AppCtx.Provider value={{ route, go, profiles, child, selectChild, reloadProfiles, balance, refreshBalance, parentUnlocked, setParentUnlocked, ready }}>
      {children}
    </AppCtx.Provider>
  );
}

/** Zoals useApp, maar geeft null buiten de AppProvider (bv. in losse componenttests). */
export function useAppOptional(): Ctx | null {
  return useContext(AppCtx);
}

export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error('useApp buiten AppProvider');
  return c;
}
