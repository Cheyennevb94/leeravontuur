// Past de persoonlijke leerondersteuning van het actieve kind toe op de hele app:
// CSS-variabelen en data-attributen op <html>, de leesliniaal (met regelfocus)
// en de zwevende knop "Rustig lezen". Alles blijft lokaal; er gaat niets naar
// het net of naar een AI-dienst.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { BookOpen, X } from 'lucide-react';
import './support.css';
import { readingActive, readingVars, sanitizeSupport, type SupportSettings } from '../domain/support';
import { speaker } from '../speech/tts';
import { setActiveSupport, setCalmReading, setRulerHidden, useSupport } from './store';
import type { ChildProfile } from '../domain/types';

const VAR_KEYS = ['--rd-font', '--rd-letter', '--rd-word', '--rd-line', '--rd-scale'];
const ATTRS = ['read', 'readFont', 'readBg', 'calm', 'lessDistraction', 'soundOff', 'oneTask', 'shortInstr', 'visualSupport'] as const;

/** Zet of wist de leesmodus op <html>. Exporteerbaar voor tests. */
export function applySupportToRoot(s: SupportSettings | null, calm: boolean, root: HTMLElement = document.documentElement) {
  const ds = root.dataset;
  if (!s) {
    for (const k of VAR_KEYS) root.style.removeProperty(k);
    for (const a of ATTRS) delete ds[a];
    return;
  }
  const r = s.reading;
  const on = readingActive(r) || calm;
  if (on) for (const [k, v] of Object.entries(readingVars(r))) root.style.setProperty(k, v);
  else for (const k of VAR_KEYS) root.style.removeProperty(k);
  ds.read = on ? 'on' : 'off';
  ds.readFont = r.font;
  ds.readBg = r.background;
  ds.calm = calm || s.sensory.calmScreen ? 'true' : 'false';
  ds.lessDistraction = s.focus.lessDistraction ? 'true' : 'false';
  ds.soundOff = s.sensory.soundOff ? 'true' : 'false';
  ds.oneTask = s.focus.oneAtATime ? 'true' : 'false';
  ds.shortInstr = s.focus.shortInstructions ? 'true' : 'false';
  ds.visualSupport = s.focus.visualSupport ? 'true' : 'false';
}

/**
 * Voorleesstem en -snelheid van het kind. De snelheid uit de leesinstellingen
 * geldt enkel als de ouder ze veranderde (anders blijft de toestelkeuze).
 */
export function childVoiceFrom(s: SupportSettings | null): { voiceURI?: string; rate?: number } | null {
  if (!s) return null;
  const r = s.reading;
  const rate = Math.abs(r.rate - 0.85) > 0.001 ? r.rate : undefined;
  return r.voiceURI || rate ? { voiceURI: r.voiceURI, rate } : null;
}

/**
 * "2D in plaats van 3D" en "geluid uit" overschrijven de toestelkeuze van de
 * kaart en de avatar (dezelfde sleutels als map3d/avatar3d). Idempotent.
 */
export function applyDevicePrefs(s: SupportSettings) {
  try {
    if (s.sensory.prefer2D) {
      let changed = false;
      for (const k of ['lv-kaart-modus', 'lv-avatar-modus']) if (localStorage.getItem(k) !== '2d') { localStorage.setItem(k, '2d'); changed = true; }
      if (changed) window.dispatchEvent(new Event('lv-avatar-modus'));
    }
    if (s.sensory.soundOff && localStorage.getItem('lv-kaart-geluid') !== 'uit') localStorage.setItem('lv-kaart-geluid', 'uit');
  } catch { /* geen opslag */ }
}

function Ruler({ lineFocus, canClose }: { lineFocus: boolean; canClose: boolean }) {
  const [y, setY] = useState(() => (typeof window !== 'undefined' ? Math.round(window.innerHeight * 0.4) : 200));
  const band = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const move = (e: PointerEvent) => {
      // Niet springen als het kind op de sluitknop tikt.
      if ((e.target as HTMLElement | null)?.closest?.('.lv-ruler-close')) return;
      setY(e.clientY);
    };
    const key = (e: KeyboardEvent) => {
      if (!e.altKey) return;
      if (e.key === 'ArrowDown') { setY((v) => Math.min(window.innerHeight - 20, v + 28)); e.preventDefault(); }
      if (e.key === 'ArrowUp') { setY((v) => Math.max(20, v - 28)); e.preventDefault(); }
    };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', move, { passive: true });
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerdown', move); window.removeEventListener('keydown', key); };
  }, []);
  const h = band.current?.offsetHeight ?? 44;
  const top = Math.max(0, y - h / 2);
  return (
    <>
      {lineFocus && <div className="lv-ruler-dim" style={{ top: 0, height: top }} aria-hidden />}
      {lineFocus && <div className="lv-ruler-dim" style={{ top: top + h, bottom: 0 }} aria-hidden />}
      <div className="lv-ruler" style={{ top }} data-testid="leesliniaal" role="presentation">
        <div ref={band} className="lv-ruler-band" />
      </div>
      {/* Vaste plaats rechtsonder: de knop loopt niet mee en zit dus nooit in de weg. */}
      {canClose && (
        <button type="button" className="btn btn-soft lv-ruler-close" onClick={() => setRulerHidden(true)}>
          <X aria-hidden size={18} /> Liniaal weg
        </button>
      )}
    </>
  );
}

/** Routes waar het kind leest (geen ouderomgeving, profielkeuze, welkom of demo). */
const CHILD_ROUTES = new Set(['home', 'lesson', 'games', 'game', 'shop', 'collection', 'wardrobe', 'arabic', 'settings', 'coach', 'dictee', 'dicteeRun', 'dicteeCheck', 'spelling', 'lezen', 'toets', 'french', 'religion', 'atelier', 'sessie']);

export function SupportLayer({ child, route }: { child: ChildProfile | null; route: string }) {
  const childRoute = !!child && CHILD_ROUTES.has(route);
  const raw = childRoute ? child!.support : undefined;
  // Voorkeuren voor kaart en avatar vóór die schermen tekenen (localStorage, geen React-state).
  if (childRoute) applyDevicePrefs(sanitizeSupport(raw));

  useLayoutEffect(() => {
    setActiveSupport(childRoute ? child!.id : null, raw);
  }, [childRoute, child?.id, raw]); // eslint-disable-line react-hooks/exhaustive-deps

  const st = useSupport();
  const active = !!st.childId;
  useLayoutEffect(() => {
    applySupportToRoot(active ? st.settings : null, active && st.calmReading);
    speaker.setChildVoice(childVoiceFrom(active ? st.settings : null));
  }, [active, st.settings, st.calmReading]);
  useEffect(() => () => { applySupportToRoot(null, false); speaker.setChildVoice(null); }, []);

  if (!active) return null;
  const r = st.settings.reading;
  const showCalm = readingActive(r) || st.calmReading;
  const showRuler = (r.ruler || r.focus === 'regel') && !st.rulerHidden && route !== 'home';
  return (
    <>
      {showRuler && <Ruler lineFocus={r.focus === 'regel'} canClose />}
      {st.rulerHidden && (r.ruler || r.focus === 'regel') && route !== 'home' && (
        <button type="button" className="btn btn-soft lv-ruler-close" onClick={() => setRulerHidden(false)}>
          Liniaal terug
        </button>
      )}
      {showCalm && (
        <button type="button" className="btn lv-calm-btn" aria-pressed={st.calmReading} onClick={() => setCalmReading(!st.calmReading)}>
          <BookOpen aria-hidden /> {st.calmReading ? 'Rustig lezen aan' : 'Rustig lezen'}
        </button>
      )}
    </>
  );
}
