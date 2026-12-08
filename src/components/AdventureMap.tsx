// Avonturenkaart 7.0: volgt het echte Vlaamse schooljaar.
// - Standaard zie je enkel de wereld van de huidige maand (december = sneeuwkoninkrijk).
// - Maandkeuze bovenaan; elke week is een echte HTML-knop (toetsenbord, schermlezer).
// - Rijen hebben een vaste hoogte en de labels staan in kaartjes naast de steen,
//   dus niets overlapt, ook niet op een smalle gsm (320 px).
// - Afgewerkt = alle lessen van die week echt gedaan. Eerdere maanden worden
//   nooit automatisch als afgewerkt getoond.
// - Vakantieweken: oefenen mag, hoeft niet. Geen straf, geen verlies.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Week } from '../domain/types';
import { Lumi } from './art/Lumi';
import { calendarWeeks, MONTHS, SCHOOL_MONTH_ORDER, schoolToday, shortDate, type Period } from '../domain/schoolCalendar';
import { worldForMonth } from '../domain/worlds';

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
}

export function AdventureMap({ weeks, done, now, selected, onSelect, simple, schoolDays = [], today }: AdventureMapProps) {
  const st = useMemo(() => schoolToday(today, schoolDays), [today, schoolDays]);
  const cal = useMemo(() => calendarWeeks(st.year), [st.year]);
  const nowMonth = cal[now - 1]?.month ?? st.month;
  const [month, setMonth] = useState<number>(nowMonth);
  const world = worldForMonth(month);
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
          <span className="adv-decor" aria-hidden>{world.decor.slice(0, 3).join(' ')}</span>
          <h3 className="display text-xl">{world.emoji} {world.name}</h3>
          <span className="adv-decor" aria-hidden>{world.decor.slice(3).join(' ')}</span>
        </header>

        <ol className={simple ? 'grid gap-2 p-3' : 'adv-trail'} style={simple ? undefined : { height: `${rows.length * ROW + 1}rem` }} aria-label={`Weken in ${MONTHS[month]}`}>
          {!simple && rows.length > 0 && (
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
              <li key={w.week} className={simple ? 'adv-row-simple' : `adv-row ${left ? 'is-left' : 'is-right'}`} style={simple ? undefined : { top: `${i * ROW + 0.5}rem`, height: `${ROW}rem` }}>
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
      </section>
      {month !== nowMonth && (
        <button type="button" className="btn btn-soft justify-self-start !min-h-11" onClick={() => setMonth(nowMonth)}>Terug naar {MONTHS[nowMonth]}</button>
      )}
    </div>
  );
}
