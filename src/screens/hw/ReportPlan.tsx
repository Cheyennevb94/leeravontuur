// Fase 7: persoonlijk leerplan, voortgang over meerdere rapporten en een
// afdrukbaar persoonlijk overzicht + oefenblad. Enkel voor de ouder, alles
// lokaal. Alle logica zit in src/homework/learningPlan.ts (pure functies).
import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { CalendarDays, Play, Printer } from 'lucide-react';
import type { ChildProfile } from '../../domain/types';
import { useAppOptional } from '../../app/AppContext';
import { localDay } from '../../domain/dates';
import { SERIES } from '../../components/Charts';
import { analyzeReport, lineLabel, previousReport, scoreText, SENSITIVE_SUBJECTS, type SchoolReport } from '../../homework/report';
import { checkedLines, practiceLesson, practiceSheet, progressSeries, type LearningPlan, type ProgressSeries } from '../../homework/learningPlan';

/** Het leerplan met weekschema en een knop om meteen een oefening te starten. */
export function LearningPlanView({ child, plan }: { child: ChildProfile; plan: LearningPlan }) {
  const app = useAppOptional();
  const today = localDay();
  if (!plan.items.length) return <p>Geen extra oefenonderwerpen nodig. Het gewone weekprogramma volstaat.</p>;
  function start(topic: string) {
    const it = plan.items.find((i) => i.topic === topic);
    if (!it || !app) return;
    const lesson = practiceLesson(it, child.grade, child.id, today);
    if (!lesson) return;
    app.selectChild(child.id);
    app.go({ name: 'lesson', lesson });
  }
  return (
    <div className="grid gap-3">
      <ol className="grid gap-2">
        {plan.items.map((i) => (
          <li key={i.topic} className="grid gap-1 rounded-xl border-2 p-3">
            <span className="flex flex-wrap items-center gap-2">
              <strong className="flex-1">{i.label}{i.tables?.length ? ` (tafels van ${i.tables.join(', ')})` : ''}</strong>
              <span className="rounded-full bg-soft px-2 py-0.5 text-sm font-bold">{i.priority === 1 ? 'eerst' : i.priority === 2 ? 'daarna' : 'korte verkenning'}</span>
            </span>
            <span className="text-sm">{i.reason}{i.returning ? ' Dit stond ook op het vorige rapport.' : ''}</span>
            <span className="text-sm">{i.sessionsPerWeek}× per week, {i.minutesPerSession} minuten. Oefeningen uit de app, voor het {child.grade}de leerjaar.</span>
            {app && <button className="btn btn-soft justify-self-start !min-h-11" onClick={() => start(i.topic)}><Play aria-hidden /> Start een oefening met {child.name}</button>}
          </li>
        ))}
      </ol>
      <div>
        <h4 className="flex items-center gap-2 font-bold"><CalendarDays aria-hidden /> Weekschema (voorstel)</h4>
        <ul className="mt-1 grid gap-1">
          {plan.week.map((w) => <li key={w.day} className="grid grid-cols-[6rem_1fr_auto] gap-2"><span className="capitalize">{w.day}</span><span>{w.label}</span><span>{w.minutes} min</span></li>)}
        </ul>
        <p className="mt-1 text-sm">Samen ongeveer {plan.minutesPerWeek} minuten per week. Woensdagnamiddag en weekend mogen vrij blijven: dat is ook goed.</p>
      </div>
      {plan.notes.length > 0 && <ul className="list-disc pl-6 text-sm">{plan.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
    </div>
  );
}

/**
 * Voortgang over meerdere rapporten: per onderdeel een kleine lijn (small
 * multiples). Elke lijn heeft één schaal; de score staat altijd als tekst
 * bij het punt, en er is een tabelweergave.
 */
export function ProgressChart({ reports }: { reports: SchoolReport[] }) {
  const series = useMemo(() => progressSeries(reports), [reports]);
  if (reports.length < 2) return <p>Vanaf twee nagekeken rapporten zie je hier de evolutie per onderdeel.</p>;
  if (!series.length) return <p>Er zijn nog geen onderdelen die op twee rapporten met dezelfde schaal staan.</p>;
  return (
    <figure className="viz-root grid gap-3 rounded-2xl bg-white p-4 text-gray-900">
      <figcaption className="font-bold">Evolutie per onderdeel (deel van het maximum, of plaats op de schaal)</figcaption>
      <ul className="grid gap-3">
        {series.map((s) => <SeriesRow key={s.key} s={s} />)}
      </ul>
      <details className="text-sm">
        <summary className="cursor-pointer font-bold">Toon als tabel</summary>
        <table className="mt-2 w-full text-left">
          <caption className="sr-only">Evolutie per onderdeel</caption>
          <thead><tr><th className="pr-3">Onderdeel</th>{[...new Set(series.flatMap((s) => s.points.map((p) => p.title)))].map((t) => <th key={t} className="pr-3">{t}</th>)}</tr></thead>
          <tbody>
            {series.map((s) => {
              const titles = [...new Set(series.flatMap((x) => x.points.map((p) => p.title)))];
              return <tr key={s.key}><td className="pr-3">{s.label}</td>{titles.map((t) => <td key={t} className="pr-3">{s.points.find((p) => p.title === t)?.score ?? '—'}</td>)}</tr>;
            })}
          </tbody>
        </table>
      </details>
      <p className="text-xs">Enkel nagekeken resultaten. Verschillende schalen (bv. punten en ZG/G/V/O) worden nooit met elkaar verbonden. Godsdienst en zedenleer worden niet getoond.</p>
    </figure>
  );
}

function SeriesRow({ s }: { s: ProgressSeries }) {
  const W = 260, H = 64, pad = 18;
  const x = (i: number) => pad + (s.points.length === 1 ? 0 : (i / (s.points.length - 1)) * (W - 2 * pad));
  const y = (f: number) => H - 14 - f * (H - 28);
  const d = s.points.map((p, i) => `${i ? 'L' : 'M'} ${x(i)} ${y(p.frac)}`).join(' ');
  return (
    <li className="grid items-center gap-2 sm:grid-cols-[12rem_1fr]">
      <span className="text-sm font-bold">{s.label}</span>
      <svg width={W} height={H} role="img" aria-label={`${s.label}: ${s.points.map((p) => `${p.title} ${p.score}`).join(', ')}`}>
        <line x1={pad} x2={W - pad} y1={y(0)} y2={y(0)} stroke="#e5e7eb" />
        <line x1={pad} x2={W - pad} y1={y(1)} y2={y(1)} stroke="#e5e7eb" />
        <path d={d} fill="none" stroke={SERIES[0]} strokeWidth={2} />
        {s.points.map((p, i) => (
          <g key={p.reportId}>
            <circle cx={x(i)} cy={y(p.frac)} r={4} fill={SERIES[0]}><title>{`${p.title}: ${p.score}`}</title></circle>
            <text x={x(i)} y={y(p.frac) - 7} textAnchor="middle" fontSize={11} fill="#4b5563">{p.score}</text>
          </g>
        ))}
      </svg>
    </li>
  );
}

const PRINT_CSS = `
.rp-print-root { display: none; }
@media print {
  body.rp-printing > *:not(.rp-print-root) { display: none !important; }
  body.rp-printing .rp-print-root { display: block !important; color: #000; font-size: 12pt; }
  .rp-print-root h1 { font-size: 20pt; margin: 0 0 4mm; }
  .rp-print-root h2 { font-size: 15pt; margin: 6mm 0 2mm; }
  .rp-print-root table { border-collapse: collapse; width: 100%; }
  .rp-print-root td, .rp-print-root th { border: 1px solid #999; padding: 1.5mm 2mm; text-align: left; }
  .rp-print-root .rp-sheet { break-before: page; }
  .rp-print-root .rp-ex { break-inside: avoid; margin: 0 0 4mm; }
  .rp-print-root .rp-line { border-bottom: 1px dotted #666; height: 9mm; }
  .rp-print-root .rp-answers { break-before: page; font-size: 10pt; }
}`;

/**
 * Afdrukbaar persoonlijk overzicht (en oefenblad). Wordt via een portaal
 * buiten de app getekend en is enkel zichtbaar bij het afdrukken.
 */
export function PrintPersonalReport({ child, report, all, plan }: { child: ChildProfile; report: SchoolReport; all: SchoolReport[]; plan: LearningPlan }) {
  const [withComment, setWithComment] = useState(false);
  const [withSheet, setWithSheet] = useState(true);
  const [withAnswers, setWithAnswers] = useState(true);
  const a = useMemo(() => analyzeReport({ ...report, lines: checkedLines(report) }, previousReport(all, report)), [report, all]);
  const sheet = useMemo(() => (withSheet ? practiceSheet(plan.items, child.grade, child.id, report.id, 6) : []), [withSheet, plan, child.grade, child.id, report.id]);
  const lines = checkedLines(report).filter((l) => !SENSITIVE_SUBJECTS.has(l.subject));
  const date = new Date(report.date + 'T12:00:00').toLocaleDateString('nl-BE');

  function print() {
    document.body.classList.add('rp-printing');
    const done = () => { document.body.classList.remove('rp-printing'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    window.print();
    setTimeout(done, 1000); // sommige browsers sturen geen 'afterprint'
  }

  const doc = (
    <div className="rp-print-root" aria-hidden>
      <style>{PRINT_CSS}</style>
      <h1>Persoonlijk oefenoverzicht – {child.name}</h1>
      <p>Op basis van: {report.title}{report.period && report.period !== report.title ? ` (${report.period})` : ''}, {date}. Hulpmiddel voor thuis, geen officieel rapport. Er is geen totaal of gemiddelde berekend.</p>
      <h2>Resultaten (zoals nagekeken door de ouder)</h2>
      <table><thead><tr><th>Onderdeel</th><th>Score</th></tr></thead><tbody>{lines.map((l) => <tr key={l.id}><td>{lineLabel(l)}</td><td>{scoreText(l)}</td></tr>)}</tbody></table>
      {a.strengths.length > 0 && <><h2>Wat goed gaat</h2><ul>{a.strengths.filter((s) => lines.some((l) => l.id === s.lineId)).map((s) => <li key={s.lineId}>{s.label} ({s.score})</li>)}</ul></>}
      {a.trends.length > 0 && <><h2>Evolutie</h2><ul>{a.trends.map((t) => <li key={t.label}>{t.text}</li>)}</ul></>}
      <h2>Oefenplan</h2>
      {plan.items.length ? (
        <>
          <ul>{plan.items.map((i) => <li key={i.topic}>{i.label}{i.tables?.length ? ` (tafels van ${i.tables.join(', ')})` : ''}: {i.sessionsPerWeek}× per week, {i.minutesPerSession} minuten. {i.reason}</li>)}</ul>
          <table><thead><tr><th>Dag</th><th>Oefenen</th><th>Minuten</th><th>Gedaan</th></tr></thead><tbody>{plan.week.map((w) => <tr key={w.day}><td>{w.day}</td><td>{w.label}</td><td>{w.minutes}</td><td>☐</td></tr>)}</tbody></table>
        </>
      ) : <p>Geen extra oefenonderwerpen nodig.</p>}
      {withComment && report.teacherComment && <><h2>Opmerking van de leerkracht (letterlijk)</h2><p>{report.teacherComment}</p></>}
      {sheet.length > 0 && (
        <div className="rp-sheet">
          <h1>Mijn oefenblad</h1>
          <p>Naam: ______________________ Datum: ____________</p>
          {sheet.map((sec) => (
            <section key={sec.topic}>
              <h2>{sec.label}</h2>
              <ol>
                {sec.exercises.map((e, k) => (
                  <li key={k} className="rp-ex">
                    <div>{e.prompt}</div>
                    {e.visual && <div style={{ fontSize: '16pt' }}>{e.visual}</div>}
                    {e.options && <div>{e.options.map((o) => `☐ ${o}`).join('    ')}</div>}
                    {e.tokens && <div>Zet in de juiste volgorde: {e.tokens.join(' · ')}</div>}
                    {!e.options && <div className="rp-line" />}
                  </li>
                ))}
              </ol>
            </section>
          ))}
          {withAnswers && (
            <div className="rp-answers">
              <h2>Oplossingen (voor de ouder)</h2>
              {sheet.map((sec) => <p key={sec.topic}><b>{sec.label}:</b> {sec.exercises.map((e, k) => `${k + 1}) ${e.answer}`).join('   ')}</p>)}
            </div>
          )}
        </div>
      )}
      <p style={{ fontSize: '9pt', marginTop: '6mm' }}>Gemaakt met Mijn Leeravontuur op dit toestel. Oefeningen uit de app voor het {child.grade}de leerjaar.</p>
    </div>
  );

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-4">
        <label className="flex items-center gap-2"><input type="checkbox" className="h-5 w-5" checked={withSheet} onChange={(e) => setWithSheet(e.target.checked)} /> Met oefenblad</label>
        <label className="flex items-center gap-2"><input type="checkbox" className="h-5 w-5" checked={withAnswers} disabled={!withSheet} onChange={(e) => setWithAnswers(e.target.checked)} /> Met oplossingen</label>
        <label className="flex items-center gap-2"><input type="checkbox" className="h-5 w-5" checked={withComment} onChange={(e) => setWithComment(e.target.checked)} /> Met opmerking van de leerkracht</label>
      </div>
      <button className="btn justify-self-start" onClick={print}><Printer aria-hidden /> Afdrukken of bewaren als PDF</button>
      <p className="text-xs">Godsdienst/zedenleer staat niet op het overzicht. De opmerking van de leerkracht staat er enkel op als je dat aanvinkt.</p>
      {typeof document !== 'undefined' && createPortal(doc, document.body)}
    </div>
  );
}
