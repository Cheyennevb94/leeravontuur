// Avonturenkaart 7.0: volgt het echte Vlaamse schooljaar.
// - Standaard zie je enkel de wereld van de huidige maand (december = sneeuwkoninkrijk).
// - Maandkeuze bovenaan; elke week is een echte HTML-knop (toetsenbord, schermlezer).
// - Rijen hebben een vaste hoogte en de labels staan in kaartjes naast de steen,
//   dus niets overlapt, ook niet op een smalle gsm (320 px).
// - Afgewerkt = alle lessen van die week echt gedaan. Eerdere maanden worden
//   nooit automatisch als afgewerkt getoond.
// - Vakantieweken: oefenen mag, hoeft niet. Geen straf, geen verlies.
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import type * as THREE from 'three';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { initialMapMode, MAP_MODE_KEY, supports3D, type MapMode, type StoneInfo } from './map3d/layout';

// Three.js laadt pas als de 3D-kaart echt getoond wordt.
const Map3D = lazy(() => import('./map3d/Map3D'));
import type { Week } from '../domain/types';
import { Lumi } from './art/Lumi';
import { calendarWeeks, MONTHS, SCHOOL_MONTH_ORDER, schoolToday, shortDate, type Period } from '../domain/schoolCalendar';
import { worldForMonth } from '../domain/worlds';
import { lookOf } from '../domain/avatar';
import { useAppOptional } from '../app/AppContext';
import { WorldAreas } from './adventure/WorldAreas';

type State = 'done' | 'now' | 'busy' | 'todo';

export interface AdventureMapProps {
  weeks: Week[];
  done: (w: Week) => number;
  now: number;
  selected: number;
  onSelect: (w: number) => void;
  simple?: boolean;
  schoolDays?: Period[];
  /** Testbaar: datum van vandaag (YYYY-MM-DD). */
  today?: string;
  /**
   * Optioneel: persoonlijke 3D-avatar voor op het eiland, bv.
   * `() => buildAvatarMesh(look)`. Zonder factory wandelt de avatar van het
   * actieve kind (uit de kleerkast); heeft het kind enkel een emoji, dan Lumi.
   */
  avatarFactory?: () => THREE.Object3D;
}

export function AdventureMap({ weeks, done, now, selected, onSelect, simple, schoolDays = [], today, avatarFactory }: AdventureMapProps) {
  const app = useAppOptional();
  const avatarLook = useMemo(() => lookOf(app?.child?.avatar), [app?.child?.avatar]);
  const st = useMemo(() => schoolToday(today, schoolDays), [today, schoolDays]);
  const cal = useMemo(() => calendarWeeks(st.year), [st.year]);
  const nowMonth = cal[now - 1]?.month ?? st.month;
  const [month, setMonth] = useState<number>(nowMonth);
  const world = worldForMonth(month);
  const [mode, setModeState] = useState<MapMode>(() => (simple ? '2d' : initialMapMode()));
  const [can3D] = useState(() => !simple && supports3D());
  const setMode = (m: MapMode) => { setModeState(m); try { localStorage.setItem(MAP_MODE_KEY, m); } catch { /* */ } };
  const show3D = mode === '3d' && can3D && !simple;
  const reducedMotion = typeof document !== 'undefined' && (document.documentElement.dataset.reducedMotion === 'true' || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches));
  useEffect(() => {
    const fail = () => setModeState('2d');
    window.addEventListener('lv-3d-failed', fail);
    return () => window.removeEventListener('lv-3d-failed', fail);
  }, []);
  const chips = useRef<HTMLDivElement>(null);
  // Gekozen maand horizontaal in beeld brengen (zonder de pagina te verschuiven).
  useEffect(() => {
    const box = chips.current;
    const el = box?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (box && el) box.scrollLeft = Math.max(0, el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2);
  }, [month]);
  const rows = cal.filter((c) => c.month === month && weeks[c.week - 1]);
  const lessonsInMonth = rows.reduce((s, c) => s + weeks[c.week - 1].lessons.length, 0);
  const doneInMonth = rows.reduce((s, c) => s + done(weeks[c.week - 1]), 0);
  const chestOpen = lessonsInMonth > 0 && doneInMonth >= lessonsInMonth;
  const doneKey = rows.map((c) => done(weeks[c.week - 1])).join(',');
  const stones3d = useMemo<StoneInfo[]>(() => rows.map((c) => {
    const w = weeks[c.week - 1];
    const n = done(w);
    const complete = n >= w.lessons.length;
    return { week: w.week, state: complete ? 'done' : w.week === now ? 'now' : n > 0 ? 'busy' : 'todo', isNow: w.week === now, holiday: !!c.holiday };
  }), [month, now, doneKey, weeks]); // eslint-disable-line react-hooks/exhaustive-deps
  const nextWeek = rows.find((c) => done(weeks[c.week - 1]) < weeks[c.week - 1].lessons.length)?.week ?? null;
  const mi = SCHOOL_MONTH_ORDER.indexOf(month);
  const prevMonth = mi > 0 ? SCHOOL_MONTH_ORDER[mi - 1] : null;
  const nextMonth = mi < SCHOOL_MONTH_ORDER.length - 1 ? SCHOOL_MONTH_ORDER[mi + 1] : null;
  // Buurwerelden alvast op de achtergrond laden (enkel in 3D).
  useEffect(() => {
    if (!show3D) return;
    void import('./map3d/worlds').then((m) => {
      for (const n of [prevMonth, nextMonth]) if (n !== null) m.prefetchWorld(worldForMonth(n).id);
    }).catch(() => {});
  }, [show3D, prevMonth, nextMonth]);
  const ROW = 6.25; // rem, vaste rijhoogte zodat het pad exact klopt
  const xOf = (i: number) => (i % 2 === 0 ? 15 : 85);
  let path = '';
  rows.forEach((_, i) => {
    const x = xOf(i);
    const y = i * 10 + 5;
    if (i === 0) path = `M ${x} ${y}`;
    else path += ` C ${xOf(i - 1)} ${y - 2} ${x} ${y - 8} ${x} ${y}`;
  });
  const vbH = Math.max(10, rows.length * 10);

  return (
    <div className="adv grid gap-3" data-world={world.id} style={{ ['--w-sky' as string]: world.sky, ['--w-ground' as string]: world.ground, ['--w-path' as string]: world.path, ['--w-accent' as string]: world.accent }}>
      <p className="text-sm font-bold">
        Schooljaar {st.year.label} · nu: {MONTHS[st.month]}
        {st.holiday ? ` · ${st.holiday.name}: oefenen mag, het hoeft niet` : ''}
      </p>
      {can3D && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Soort kaart">
          <button type="button" className="option !min-h-11" aria-pressed={show3D} onClick={() => setMode('3d')}>3D-eiland</button>
          <button type="button" className="option !min-h-11" aria-pressed={!show3D} onClick={() => setMode('2d')}>Gewone kaart</button>
        </div>
      )}
      <div ref={chips} className="adv-months" role="group" aria-label="Kies een maand">
        {SCHOOL_MONTH_ORDER.map((m) => {
          const w = worldForMonth(m);
          return (
            <button key={m} type="button" className="adv-month" aria-pressed={m === month} aria-label={`${MONTHS[m]}: ${w.name}${m === st.month ? ', deze maand' : ''}`} onClick={() => setMonth(m)}>
              <span aria-hidden className="text-xl">{w.emoji}</span>
              <span>{MONTHS[m].slice(0, 3)}</span>
              {m === st.month && <span className="adv-now-dot" aria-hidden />}
            </button>
          );
        })}
      </div>

      <section className="adv-world" aria-label={`${world.name}, ${MONTHS[month]}`}>
        <header className="adv-banner">
          {prevMonth !== null ? (
            <button type="button" className="adv-nav" aria-label={`Wereld van ${MONTHS[prevMonth]}`} onClick={() => setMonth(prevMonth)}><ChevronLeft aria-hidden size={22} /><span className="adv-nav-emoji" aria-hidden>{worldForMonth(prevMonth).emoji}</span></button>
          ) : <span className="adv-nav-spacer" aria-hidden />}
          <span className="adv-decor" aria-hidden>{world.decor.slice(0, 3).join(' ')}</span>
          <h3 className="display text-xl">{world.emoji} {world.name}</h3>
          <span className="adv-decor" aria-hidden>{world.decor.slice(3).join(' ')}</span>
          {nextMonth !== null ? (
            <button type="button" className="adv-nav" aria-label={`Wereld van ${MONTHS[nextMonth]}`} onClick={() => setMonth(nextMonth)}><span className="adv-nav-emoji" aria-hidden>{worldForMonth(nextMonth).emoji}</span><ChevronRight aria-hidden size={22} /></button>
          ) : <span className="adv-nav-spacer" aria-hidden />}
        </header>

        {show3D && rows.length > 0 && (
          <Suspense fallback={<div className="adv-3d-wrap"><div className="adv-3d grid place-items-center">3D-wereld laden…</div></div>}>
            <Map3D world={world} stones={stones3d} now={now} selected={selected} onSelect={onSelect} reducedMotion={reducedMotion} chestOpen={chestOpen}
              finale={{ text: world.finale, done: doneInMonth, total: lessonsInMonth, nextWeek }} avatarFactory={avatarFactory} avatarLook={avatarLook} avatarStyle={app?.child?.avatar.style} key={avatarLook ? JSON.stringify(avatarLook) + (app?.child?.avatar.style ?? '') : 'lumi'} />
          </Suspense>
        )}
        {show3D && <p className="px-3 pt-2 text-sm">Draai het eiland met je vinger. Tik op een week of op de eindmissie: je figuurtje wandelt erheen. Alle weken staan ook hieronder.</p>}
        <ol className={simple || show3D ? 'grid gap-2 p-3' : 'adv-trail'} style={simple || show3D ? undefined : { height: `${rows.length * ROW + 1}rem` }} aria-label={`Weken in ${MONTHS[month]}`}>
          {!simple && !show3D && rows.length > 0 && (
            <svg className="adv-path" viewBox={`0 0 100 ${vbH}`} preserveAspectRatio="none" aria-hidden style={{ height: `${(vbH / 10) * ROW}rem` }}>
              <path d={path} fill="none" stroke="var(--w-path)" strokeWidth="22" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              <path d={path} fill="none" stroke="var(--w-accent)" strokeOpacity=".35" strokeWidth="3" strokeDasharray="2 8" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            </svg>
          )}
          {rows.map((c, i) => {
            const w = weeks[c.week - 1];
            const n = done(w);
            const complete = n >= w.lessons.length;
            const state: State = complete ? 'done' : w.week === now ? 'now' : n > 0 ? 'busy' : 'todo';
            const left = i % 2 === 0;
            const past = w.week < now && !complete;
            const label = `Week ${w.week}, ${shortDate(c.monday)} tot ${shortDate(c.sunday)}${c.holiday ? `, ${c.holiday.name}` : ''}: ${n} van ${w.lessons.length} lessen${w.week === now ? ', deze week' : ''}`;
            return (
              <li key={w.week} className={simple || show3D ? 'adv-row-simple' : `adv-row ${left ? 'is-left' : 'is-right'}`} style={simple || show3D ? undefined : { top: `${i * ROW + 0.5}rem`, height: `${ROW}rem` }}>
                <button className="stone adv-stone" data-state={state} data-kind={w.kind} data-holiday={!!c.holiday} aria-pressed={selected === w.week} aria-current={w.week === now ? 'step' : undefined} aria-label={label} onClick={() => onSelect(w.week)}>
                  <span aria-hidden>{complete ? '★' : c.holiday ? '☀' : w.kind === 'start-evaluatie' || w.kind === 'eind-evaluatie' ? '⚑' : w.week}</span>
                </button>
                <div className="adv-card" aria-hidden>
                  <p className="adv-card-title">Week {w.week} · {shortDate(c.monday)}–{shortDate(c.sunday)}</p>
                  <p className="adv-card-sub">
                    {c.holiday ? `${c.holiday.name}: vrij oefenen` : complete ? 'Klaar!' : `${n}/${w.lessons.length} lessen${past ? ' · mag nog' : ''}`}
                    {c.freeDays.length > 0 && !c.holiday ? ` · vrij: ${c.freeDays.map((f) => f.name).join(', ')}` : ''}
                  </p>
                  {w.week === now && (
                    <span className="adv-here"><Lumi size={30} mood="zwaait" /> Hier ben je!</span>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
        {rows.length === 0 && <p className="p-4">In deze maand vallen geen weken van dit schooljaar.</p>}

        <footer className="adv-finale" data-open={chestOpen}>
          <span className="text-3xl" aria-hidden>{chestOpen ? '🎁' : '🧰'}</span>
          <div className="flex-1">
            <p className="font-bold">Eindmissie: {world.finale}</p>
            <p className="text-sm">{chestOpen ? 'De schatkist is open. Knap gewerkt!' : `${doneInMonth} van ${lessonsInMonth} lessen van ${MONTHS[month]} gedaan. Elke les telt.`}</p>
          </div>
        </footer>
        {!simple && <WorldAreas world={world} yearLabel={st.year.label} done={doneInMonth} total={lessonsInMonth} />}
      </section>
      {month !== nowMonth && (
        <button type="button" className="btn btn-soft justify-self-start !min-h-11" onClick={() => setMonth(nowMonth)}>Terug naar {MONTHS[nowMonth]}</button>
      )}
    </div>
  );
}
