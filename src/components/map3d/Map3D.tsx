// 7.0 fase 8: twaalf interactieve 3D-maandwerelden (Three.js, alles lokaal).
// - Elke maand een eigen zwevend eiland (worlds/*.ts, apart geladen).
// - Leerlocaties = de weken van de maand; de eindmissie staat achteraan.
// - De avatar wandelt over het pad naar de gekozen plek.
// - Tik op een plek → missiekaart onder de kaart → "Open week …" kiest die
//   week (zelfde route als de weekknoppen eronder).
// - Eén WebGL-context, tekenen op aanvraag, alles opgeruimd bij sluiten.
// - De canvas en de weeklabels zijn decoratief (aria-hidden): de echte,
//   toegankelijke weekknoppen staan onder de kaart.
import { useCallback, useEffect, useRef, useState } from 'react';
import type * as THREE from 'three';
import { Crosshair, Minus, Plus, Volume2, VolumeX } from 'lucide-react';
import type { MonthWorld } from '../../domain/worlds';
import type { AvatarLook } from '../../domain/avatar';
import { animateAvatar, ANIMATION_SECONDS, buildAvatarMesh, resetPose } from '../avatar3d/buildAvatar';
import { buildStyledAvatar, type AvatarStyle } from '../avatar3d/styled';
import { initialMapSound, MAP_SOUND_KEY, missionFor, trailLayout, type StoneInfo } from './layout';
import { MapEngine, type Pick } from './engine';
import { loadWorld } from './worlds';
import { createSfx, type Sfx, type SfxName } from './sound';

export interface FinaleInfo {
  /** Tekst van de eindmissie (uit worlds.ts). */
  text: string;
  done: number;
  total: number;
  /** Eerste week van de maand die nog niet af is (of null als alles af is). */
  nextWeek: number | null;
}

export interface Map3DProps {
  world: MonthWorld;
  stones: StoneInfo[];
  /** Huidige schoolweek (voor het soort missie). */
  now: number;
  selected: number;
  onSelect: (week: number) => void;
  reducedMotion: boolean;
  chestOpen: boolean;
  finale: FinaleInfo;
  /**
   * Optioneel: maakt de persoonlijke avatar (bv. () => buildAvatarMesh(look)).
   * Wordt één keer per kaart aangeroepen; de kaart schaalt de figuur naar
   * ±1,35 eenheden hoog, zet hem op de grond en ruimt hem op bij het sluiten.
   * Zonder factory: de persoonlijke avatar uit `avatarLook`, anders Lumi.
   */
  avatarFactory?: () => THREE.Object3D;
  /** Uiterlijk van het kind (lookOf(child.avatar)); undefined = Lumi wandelt. */
  avatarLook?: AvatarLook;
  /** Herontwerp 13/12: gekozen avatarstijl van het kind (leeg = klassiek). */
  avatarStyle?: AvatarStyle;
}

/** Persoonlijke 3D-avatar (zelfde figuur als in de kleerkast), zonder huisdier, weinig polygonen. */
function lookFactory(look: AvatarLook, style?: AvatarStyle, month?: number) {
  if (style) return () => buildStyledAvatar(look, style, { shadow: true, detail: 'laag', month });
  return () => buildAvatarMesh(look, { pet: false, shadow: true, detail: 'laag' });
}

// Stapanimatie van de kleerkast-avatar; loopt in een lus zolang de wandeling duurt.
const STEP_LOOP = (Math.PI * 2 / 8) * 3;
function walkPose(fig: THREE.Object3D, t: number | null) {
  if (!fig.userData.rig) return;
  if (t === null) { resetPose(fig); return; }
  const tt = t < 0.3 ? t : 0.3 + ((t - 0.3) % STEP_LOOP);
  animateAvatar(fig, 'wandelen', Math.min(tt, ANIMATION_SECONDS.wandelen - 0.31));
}

type Focus = { kind: 'week'; week: number } | { kind: 'finale' } | null;

const STATE_ICON: Record<StoneInfo['state'], string> = { done: '★', now: '●', busy: '◐', todo: '○' };

export default function Map3D({ world, stones, now, selected, onSelect, reducedMotion, chestOpen, finale, avatarFactory, avatarLook, avatarStyle }: Map3DProps) {
  const host = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<MapEngine | null>(null);
  const sfxRef = useRef<Sfx | null>(null);
  const [sound, setSound] = useState(initialMapSound);
  const soundRef = useRef(sound);
  soundRef.current = sound;
  const voiceRef = useRef<{ base: number; wave: OscillatorType }>({ base: 523.25, wave: 'sine' });
  const [loading, setLoading] = useState(true);
  const [focus, setFocus] = useState<Focus>(null);
  const factoryRef = useRef(avatarFactory ?? (avatarLook ? lookFactory(avatarLook, avatarStyle, world.month) : undefined));

  const play = useCallback((name: SfxName) => {
    if (!soundRef.current) return;
    sfxRef.current ??= createSfx();
    sfxRef.current.play(name, voiceRef.current);
  }, []);

  const indexOf = useCallback((week: number) => stones.findIndex((s) => s.week === week), [stones]);
  const stonesRef = useRef(stones);
  stonesRef.current = stones;

  const [engineGen, setEngineGen] = useState(0);
  const lastWorld = useRef<string | null>(null);
  // Motor één keer starten (één WebGL-context), opruimen bij het sluiten.
  useEffect(() => {
    const el = host.current;
    const labels = labelsRef.current;
    if (!el || !labels) return;
    let engine: MapEngine;
    try {
      engine = new MapEngine(el, {
        reducedMotion,
        avatarFactory: factoryRef.current,
        avatarAnimate: walkPose,
        labels,
        onPick: (p: Pick) => {
          play('tik');
          if (p.kind === 'finale') { setFocus({ kind: 'finale' }); engine.walkTo('finale'); return; }
          setFocus({ kind: 'week', week: p.week });
          const i = stonesRef.current.findIndex((s) => s.week === p.week);
          if (i >= 0) { engine.walkTo(i); engine.markSelected(p.week); }
        },
        onSound: play,
        onFail: () => el.dispatchEvent(new CustomEvent('lv-3d-failed', { bubbles: true }))
      });
    } catch {
      el.dataset.failed = 'true';
      el.dispatchEvent(new CustomEvent('lv-3d-failed', { bubbles: true }));
      return;
    }
    engineRef.current = engine;
    lastWorld.current = null;
    setEngineGen((g) => g + 1); // nieuwe motor (bv. andere bewegingsinstelling) → wereld opnieuw opbouwen
    return () => {
      engine.dispose();
      engineRef.current = null;
      sfxRef.current?.dispose();
      sfxRef.current = null;
    };
  }, [reducedMotion, play]);

  // Wereld (opnieuw) opbouwen bij een andere maand of andere voortgang.
  const stonesKey = stones.map((s) => `${s.week}:${s.state}:${s.holiday ? 1 : 0}`).join('|');
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    loadWorld(world.id).then((builder) => {
      const engine = engineRef.current;
      if (cancelled || !engine) return;
      const pts = trailLayout(stonesRef.current.length);
      const theme = builder({ trail: pts, seed: world.month * 97 + 13, accent: world.accent, chestOpen });
      voiceRef.current = theme.voice;
      const ss = stonesRef.current;
      const sel = ss.some((s) => s.week === selectedRef.current) ? selectedRef.current : (ss.find((s) => s.isNow)?.week ?? ss[0]?.week ?? null);
      const changed = lastWorld.current !== world.id;
      engine.setWorld(theme, ss, pts, world.accent, sel, changed);
      engine.setFinaleBeam(chestOpen);
      if (changed && lastWorld.current !== null) play('wereld');
      lastWorld.current = world.id;
      setFocus(sel !== null ? { kind: 'week', week: sel } : null);
      setLoading(false);
    }).catch(() => {
      if (!cancelled) host.current?.dispatchEvent(new CustomEvent('lv-3d-failed', { bubbles: true }));
    });
    return () => { cancelled = true; };
  }, [world.id, world.month, world.accent, stonesKey, chestOpen, play, engineGen]); // eslint-disable-line react-hooks/exhaustive-deps

  // Labels zijn React-elementen; de motor zet ze op de juiste plek.
  useEffect(() => { engineRef.current?.refreshLabels(); }, [stonesKey, loading]);

  // Week gekozen met de knoppen onder de kaart → avatar wandelt erheen.
  const firstSel = useRef(true);
  useEffect(() => {
    if (firstSel.current) { firstSel.current = false; return; }
    const i = indexOf(selected);
    if (i < 0 || !engineRef.current) return;
    setFocus({ kind: 'week', week: selected });
    engineRef.current.markSelected(selected);
    engineRef.current.walkTo(i);
  }, [selected]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleSound = () => {
    const next = !sound;
    setSound(next);
    try { localStorage.setItem(MAP_SOUND_KEY, next ? 'aan' : 'uit'); } catch { /* */ }
    if (next) { soundRef.current = true; play('pling'); }
  };

  const focusStone = focus?.kind === 'week' ? stones.find((s) => s.week === focus.week) : undefined;
  const mission = focusStone ? missionFor(focusStone, now) : null;

  return (
    <div className="adv-3d-wrap">
      <div ref={host} className="adv-3d" data-testid="kaart-3d" data-loading={loading} data-world={world.id}>
        <div ref={labelsRef} className="adv-3d-labels" aria-hidden>
          {stones.map((s) => (
            <div key={s.week} data-label-id={s.week} className="adv-3d-label" data-state={s.state} data-holiday={s.holiday} data-selected={focus?.kind === 'week' && focus.week === s.week}
              onClick={() => { play('tik'); setFocus({ kind: 'week', week: s.week }); const i = indexOf(s.week); engineRef.current?.markSelected(s.week); if (i >= 0) engineRef.current?.walkTo(i); }}>
              <span className="adv-3d-label-ico">{s.holiday ? '☀' : STATE_ICON[s.state]}</span>Week {s.week}
            </div>
          ))}
          {stones.length > 0 && (
            <div data-label-id="finale" className="adv-3d-label is-finale" data-open={chestOpen} onClick={() => { play('tik'); setFocus({ kind: 'finale' }); engineRef.current?.walkTo('finale'); }}>
              <span className="adv-3d-label-ico">{chestOpen ? '★' : '⚑'}</span>Eindmissie
            </div>
          )}
        </div>
        <div className="adv-3d-tools">
          <button type="button" className="adv-3d-btn adv-3d-sound" aria-pressed={sound} onClick={toggleSound}>
            {sound ? <Volume2 aria-hidden size={20} /> : <VolumeX aria-hidden size={20} />}
            <span>{sound ? 'Geluid aan' : 'Geluid uit'}</span>
          </button>
          <span className="flex-1" />
          <button type="button" className="adv-3d-btn" aria-label="Uitzoomen" onClick={() => engineRef.current?.zoom(1.18)}><Minus aria-hidden size={20} /></button>
          <button type="button" className="adv-3d-btn" aria-label="Inzoomen" onClick={() => engineRef.current?.zoom(1 / 1.18)}><Plus aria-hidden size={20} /></button>
          <button type="button" className="adv-3d-btn" aria-label="Terug naar je plek" onClick={() => engineRef.current?.recenter()}><Crosshair aria-hidden size={20} /></button>
        </div>
        {loading && <div className="adv-3d-loading" role="status">Wereld laden…</div>}
      </div>

      <div className="adv-3d-mission" aria-live="polite">
        {focus?.kind === 'finale' ? (
          <>
            <div className="adv-3d-mission-text">
              <p className="adv-3d-mission-kind" data-kind="finale">Eindmissie</p>
              <p className="font-bold">{finale.text}</p>
              <p className="text-sm">{chestOpen ? 'Alles gedaan. De schat is van jou!' : `${finale.done} van ${finale.total} lessen gedaan.`}</p>
            </div>
            {chestOpen ? (
              <button type="button" className="btn !min-h-12 shrink-0" onClick={() => engineRef.current?.celebrate()}>Open de schat</button>
            ) : finale.nextWeek !== null ? (
              <button type="button" className="btn !min-h-12 shrink-0" onClick={() => onSelect(finale.nextWeek!)}>Verder met week {finale.nextWeek}</button>
            ) : null}
          </>
        ) : focusStone && mission ? (
          <>
            <div className="adv-3d-mission-text">
              <p className="adv-3d-mission-kind" data-kind={mission.kind}>{mission.title} · week {focusStone.week}</p>
              <p className="text-sm">{mission.text}</p>
            </div>
            <button type="button" className="btn !min-h-12 shrink-0" onClick={() => onSelect(focusStone.week)}>Open week {focusStone.week}</button>
          </>
        ) : (
          <p className="text-sm">Tik op een week of op de eindmissie.</p>
        )}
      </div>
    </div>
  );
}
