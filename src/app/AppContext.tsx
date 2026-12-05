import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { ChildProfile, Lesson } from '../domain/types';
import * as repo from '../db/repo';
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
  | { name: 'print' };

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

export function AppProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<Route>({ name: 'pick' });
  const [profiles, setProfiles] = useState<ChildProfile[]>([]);
  const [childId, setChildId] = useState<string | null>(() => sessionStorage.getItem('childId'));
  const [balance, setBalance] = useState({ xp: 0, coins: 0 });
  const [parentUnlocked, setParentUnlocked] = useState(false);
  const [ready, setReady] = useState(false);

  const reloadProfiles = useCallback(async () => {
    setProfiles(await repo.listProfiles());
  }, []);

  useEffect(() => {
    reloadProfiles().then(() => setReady(true));
    // Vraag persistente opslag aan zodat de browser de gegevens niet zomaar wist.
    navigator.storage?.persist?.().catch(() => undefined);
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
    if (r.name !== 'parent' && r.name !== 'print' && (route.name === 'parent' || route.name === 'print')) setParentUnlocked(false);
    setRoute(r);
    window.scrollTo?.(0, 0);
  };

  return (
    <AppCtx.Provider value={{ route, go, profiles, child, selectChild, reloadProfiles, balance, refreshBalance, parentUnlocked, setParentUnlocked, ready }}>
      {children}
    </AppCtx.Provider>
  );
}

export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error('useApp buiten AppProvider');
  return c;
}
