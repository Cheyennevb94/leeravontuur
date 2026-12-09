// Oudertabblad "Leeranalyse" (deel 4, punt 7). Lazy te laden: props { child }.
// Neutrale taal, geen diagnose. Alles blijft op dit toestel; afdrukken of PDF gebeurt
// lokaal via de browser (de ouder beslist zelf of hij het deelt met leerkracht of logopedist).
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer } from 'lucide-react';
import * as repo from '../../db/repo';
import { listHw } from '../../homework/hwRepo';
import type { Attempt, ChildProfile, LedgerEntry, LessonResult } from '../../domain/types';
import type { DictationResult, ReadingSession, SpellingItem } from '../../homework/types';
import { difficultGoals, goalStats } from '../../domain/adaptive';
import { breakdown, bySubject, CATEGORIES, CATEGORY_NAME, recommendedLessons, SUBJECT_NAME, SUBJECTS } from '../../domain/report';
import { DAY_LABELS, weekPlan } from '../../domain/planning';
import { childWeek, getProgram } from '../../content/program';
import { goalLabel } from '../../content/goals';
import { StackedBars } from '../../components/Charts';
import { CATEGORIES as SPELLING_CATEGORIES } from '../../spelling/spelling';
import { syllables } from '../../literacy/syllables';
import {
  DOMAIN_NAME, RULE_STATUS_TEXT, domainDevelopment, gameSessions, practicedSounds, practicedWords, recommendedGames, spellingRules,
  supportName, supportUsage, wordsToPractise, type Domain
} from '../../domain/learningAnalysis';
import '@fontsource/opendyslexic/400.css';
import '@fontsource/opendyslexic/700.css';
import './learningAnalysis.css';

interface Data { attempts: Attempt[]; results: LessonResult[]; ledger: LedgerEntry[]; dictations: DictationResult[]; reading: ReadingSession[]; spelling: SpellingItem[] }
type PrintKind = 'oefenblad' | 'rapport';
export interface SheetOptions { font: 'arial' | 'verdana' | 'opendyslexic'; large: boolean; syllables: boolean }
const FONT_CSS: Record<SheetOptions['font'], string> = { arial: 'Arial, Helvetica, sans-serif', verdana: 'Verdana, Geneva, sans-serif', opendyslexic: "'OpenDyslexic', Arial, sans-serif" };
const DOMAINS: Domain[] = ['lezen', 'spelling', 'rekenen'];
const monthLabel = (m: string) => new Date(`${m}-01T12:00:00`).toLocaleDateString('nl-BE', { month: 'long', year: 'numeric' });

export default function LearningAnalysis({ child }: { child: ChildProfile }) {
  const [data, setData] = useState<Data | null>(null);
  const [printing, setPrinting] = useState<PrintKind | null>(null);
  const [opts, setOpts] = useState<SheetOptions>({ font: 'arial', large: true, syllables: true });
  useEffect(() => {
    let live = true;
    (async () => {
      const [attempts, results, ledger, dictations, reading, spelling] = await Promise.all([
        repo.byChild('attempts', child.id), repo.byChild('results', child.id), repo.byChild('ledger', child.id),
        listHw('dictations', child.id), listHw('reading', child.id), listHw('spelling', child.id)
      ]);
      if (live) setData({ attempts, results, ledger, dictations, reading, spelling });
    })();
    return () => { live = false; };
  }, [child.id]);
  useEffect(() => {
    if (!printing) return;
    document.documentElement.classList.add('la-printing');
    const done = () => { document.documentElement.classList.remove('la-printing'); setPrinting(null); };
    const t = window.setTimeout(() => { window.print(); done(); }, 50);
    return () => { window.clearTimeout(t); document.documentElement.classList.remove('la-printing'); };
  }, [printing]);

  const program = useMemo(() => getProgram(child.grade), [child.grade]);
  if (!data) return <p>Laden…</p>;

  const school = data.attempts.filter((a) => a.subject !== 'arabisch');
  const hard = difficultGoals(goalStats(school));
  const nowWeek = childWeek(child);
  const recs = recommendedLessons(program, hard.map((h) => h.goal), data.results, nowWeek);
  const plan = weekPlan(program[Math.max(0, Math.min(program.length - 1, nowWeek - 1))], { arabicEnabled: child.arabicEnabled, lessonDays: child.plan?.lessonDays, arabicDays: child.plan?.arabicDays });
  const doneIds = new Set(data.results.map((r) => r.lessonId));
  const rules = spellingRules(data.dictations);
  const words = practicedWords(data.dictations, data.reading, data.spelling);
  const sounds = practicedSounds(words).slice(0, 12);
  const toPractise = wordsToPractise(data.spelling);
  const support = supportUsage(data.attempts);
  const supported = data.attempts.filter((a) => a.support?.length).length;
  const dev = domainDevelopment(school).slice(-6);
  const subj = bySubject(data.attempts);
  const games = gameSessions(data.ledger, child.id);
  const recGames = recommendedGames(rules, hard.map((h) => h.goal));
  const report = { child, rules, words, sounds, support, supported, dev, subj, hard, recs, recGames, games, total: breakdown(data.attempts) };

  return (
    <div className="grid gap-4" data-testid="learning-analysis">
      <section className="card grid gap-2 no-print">
        <h2 className="text-2xl font-bold">Leeranalyse van {child.name}</h2>
        <p>Een overzicht van wat {child.name} oefende en waar extra oefening kan helpen. Dit is geen diagnose of beoordeling. Alles blijft op dit toestel en gaat nooit naar de AI-coach.</p>
      </section>

      <section className="card grid gap-3 no-print">
        <h3 className="text-xl font-bold">Voortgang per vak</h3>
        <StackedBars title="Antwoorden per vak (alle oefeningen)" categories={CATEGORIES.map((c) => CATEGORY_NAME[c])} rows={SUBJECTS.map((s) => ({ label: SUBJECT_NAME[s], values: CATEGORIES.map((c) => subj[s][c]) }))} />
      </section>

      <section className="card grid gap-3 no-print">
        <h3 className="text-xl font-bold">Ontwikkeling lezen, spelling en rekenen</h3>
        {dev.length === 0 ? <p>Nog te weinig oefeningen om een ontwikkeling te tonen.</p> : (
          <>
            <StackedBars title="Per maand: in één keer juist tegenover nog niet in één keer" categories={['In één keer juist (%)', 'Andere (%)']}
              rows={dev.flatMap((m) => DOMAINS.filter((d) => m.values[d] !== null).map((d) => ({ label: `${DOMAIN_NAME[d]} ${m.month}`, values: [m.values[d]!, 100 - m.values[d]!] })))} />
            <DevTable dev={dev} />
          </>
        )}
      </section>

      <section className="card grid gap-3 no-print">
        <h3 className="text-xl font-bold">Spellingregels</h3>
        {rules.length === 0 ? <p>Nog geen nagekeken dictees. Twijfelgevallen bij handschrift tellen nooit mee.</p> : <RulesTable rules={rules} />}
        <h3 className="text-xl font-bold">Geoefende woorden en klanken</h3>
        {words.length === 0 ? <p>Nog geen woorden geoefend in dictee, spellingtrainer of leescoach.</p> : (
          <>
            <p><strong>{words.length}</strong> verschillende woorden. Vaakst: {words.slice(0, 10).map((w) => w.word).join(', ')}.</p>
            {sounds.length > 0 && <p>Klankgroepen in deze woorden: {sounds.map((s) => `${s.sound} (${s.count})`).join(', ')}.</p>}
            {toPractise.length > 0 && <p>Nog in herhaling: {toPractise.join(', ')}.</p>}
          </>
        )}
      </section>

      <section className="card grid gap-2 no-print">
        <h3 className="text-xl font-bold">Gebruikte ondersteuning</h3>
        {support.length === 0 ? <p>Er is nog geen hulpmiddel geregistreerd bij oefeningen.</p> : (
          <>
            <p>Bij {supported} van {data.attempts.length} oefeningen gebruikte {child.name} een hulpmiddel. Hulp gebruiken is goed: het telt niet als fout.</p>
            <ul className="list-disc pl-6">{support.map((s) => <li key={s.support}>{supportName(s.support)}: {s.count}×</li>)}</ul>
          </>
        )}
      </section>

      <section className="card grid gap-2 no-print">
        <h3 className="text-xl font-bold">Leerdoelen met extra oefening</h3>
        {hard.length === 0 ? <p>Er springt geen leerdoel uit. Gewoon verder oefenen.</p> : <ul className="list-disc pl-6">{hard.map((h) => <li key={h.goal}>{goalLabel(h.goal)}: {Math.round((h.firstTry / h.attempts) * 100)}% in één keer juist, {h.afterHint} met hulp.</li>)}</ul>}
        <h3 className="mt-2 text-xl font-bold">Aanbevolen oefeningen</h3>
        <ul className="list-disc pl-6">
          {recs.map((l) => <li key={l.id}>Les: {l.title} (week {l.week})</li>)}
          {recGames.map((g) => <li key={g.game}>Spel: {g.title} (bij Spelletjes › Rustige spelletjes). {g.why}</li>)}
          {recs.length === 0 && recGames.length === 0 && <li>Volg gewoon de weekplanning.</li>}
        </ul>
        {games.length > 0 && <p className="text-sm">Rustige spelletjes gespeeld: {games.map((g) => `${g.title} (${g.sessions}×)`).join(', ')}.</p>}
      </section>

      <section className="card grid gap-2 no-print">
        <h3 className="text-xl font-bold">Weekplanning (week {nowWeek})</h3>
        <ul className="grid gap-1 sm:grid-cols-2">
          {plan.map((d) => (
            <li key={d.day}><strong>{DAY_LABELS[d.day]}:</strong> {d.items.map((it) => it.kind === 'les' ? `${it.lesson.title}${doneIds.has(it.lesson.id) ? ' ✓' : ''}` : it.kind === 'vrij' ? 'vrij' : it.kind).join(', ')}</li>
          ))}
        </ul>
      </section>

      <section className="card grid gap-3 no-print" aria-labelledby="la-print">
        <h3 id="la-print" className="text-xl font-bold">Afdrukken of bewaren als PDF</h3>
        <p>Kies hoe het oefenblad eruitziet. In het afdrukvenster kies je je printer of "Opslaan als PDF". Er wordt niets verstuurd.</p>
        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2">Lettertype
            <select className="option !min-h-10" value={opts.font} onChange={(e) => setOpts({ ...opts, font: e.target.value as SheetOptions['font'] })}>
              <option value="arial">Arial</option><option value="verdana">Verdana</option><option value="opendyslexic">OpenDyslexic</option>
            </select>
          </label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={opts.large} onChange={(e) => setOpts({ ...opts, large: e.target.checked })} /> Grote letters</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={opts.syllables} onChange={(e) => setOpts({ ...opts, syllables: e.target.checked })} /> Lettergrepen tonen</label>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn" onClick={() => setPrinting('oefenblad')}><Printer size={18} aria-hidden /> Oefenblad afdrukken</button>
          <button className="btn btn-soft" onClick={() => setPrinting('rapport')}><Printer size={18} aria-hidden /> Voortgangsrapport afdrukken</button>
        </div>
      </section>

      {printing && createPortal(
        <div className="la-print" style={{ fontFamily: FONT_CSS[opts.font] }} data-large={opts.large}>
          {printing === 'oefenblad'
            ? <PracticeSheet name={child.name} words={toPractise.length ? toPractise : words.slice(0, 10).map((w) => w.word)} rules={rules.filter((r) => r.status === 'extra-oefening')} opts={opts} />
            : <ProgressReport {...report} />}
        </div>,
        document.body
      )}
    </div>
  );
}

function DevTable({ dev }: { dev: ReturnType<typeof domainDevelopment> }) {
  return (
    <table className="w-full text-left text-sm">
      <caption className="sr-only">In één keer juist per maand en domein</caption>
      <thead><tr><th>Maand</th>{DOMAINS.map((d) => <th key={d}>{DOMAIN_NAME[d]}</th>)}</tr></thead>
      <tbody>{dev.map((m) => <tr key={m.month}><td>{monthLabel(m.month)}</td>{DOMAINS.map((d) => <td key={d}>{m.values[d] === null ? '–' : `${m.values[d]}%`}</td>)}</tr>)}</tbody>
    </table>
  );
}

function RulesTable({ rules }: { rules: ReturnType<typeof spellingRules> }) {
  return (
    <table className="w-full text-left text-sm">
      <caption className="sr-only">Spellingregels in de dictees</caption>
      <thead><tr><th>Regel</th><th>Geoefend</th><th>Nog niet juist</th><th>Samenvatting</th></tr></thead>
      <tbody>{rules.map((r) => <tr key={r.category}><td>{r.label}</td><td>{r.practiced}</td><td>{r.errors}</td><td>{RULE_STATUS_TEXT[r.status]}</td></tr>)}</tbody>
    </table>
  );
}

function SheetWord({ word, marks }: { word: string; marks: boolean }) {
  if (!marks) return <>{word}</>;
  return <>{word.split(/(\s+)/).map((part, i) => /\s/.test(part) || !part ? part : <span key={i}>{syllables(part).join('·')}</span>)}</>;
}

/** Oefenblad: zwart-wit A4, korte instructies, ruime schrijflijnen; antwoordblad apart. */
export function PracticeSheet({ name, words, rules, opts }: { name: string; words: string[]; rules: { category: string; label: string }[]; opts: SheetOptions }) {
  const list = words.slice(0, 10);
  return (
    <>
      <section className="la-page">
        <h1>Oefenblad voor {name}</h1>
        <p className="la-small">Naam: ____________________ Datum: ____________</p>
        <h2>1. Lees het woord. Schrijf het twee keer.</h2>
        <ol className="la-words">
          {list.map((w) => <li key={w}><span className="la-word"><SheetWord word={w} marks={opts.syllables} /></span><span className="la-line" /><span className="la-line" /></li>)}
        </ol>
        {rules.length > 0 && (
          <>
            <h2>2. Onthoud de regel.</h2>
            <ul>{rules.slice(0, 3).map((r) => <li key={r.category}><strong>{r.label}:</strong> {SPELLING_CATEGORIES[r.category as keyof typeof SPELLING_CATEGORIES]?.rule}</li>)}</ul>
          </>
        )}
        <p className="la-small">Rustig werken. Fouten maken mag: zo leer je.</p>
      </section>
      <section className="la-page">
        <h1>Antwoordblad</h1>
        <p className="la-small">Voor de volwassene. Kijk samen na.</p>
        <ol className="la-answers">{list.map((w) => <li key={w}>{w}{opts.syllables ? ` (${syllables(w.split(/\s+/)[0] ?? w).join(' - ')})` : ''}</li>)}</ol>
      </section>
    </>
  );
}

type ReportProps = {
  child: ChildProfile; rules: ReturnType<typeof spellingRules>; words: { word: string; count: number }[]; sounds: { sound: string; count: number }[];
  support: { support: string; count: number }[]; supported: number; dev: ReturnType<typeof domainDevelopment>; subj: ReturnType<typeof bySubject>;
  hard: ReturnType<typeof difficultGoals>; recs: { id: string; title: string; week: number }[]; recGames: { game: string; title: string; why: string }[];
  games: { title: string; sessions: number }[]; total: ReturnType<typeof breakdown>;
};

/** Voortgangsrapport om te delen met leerkracht of logopedist (op papier of als PDF). */
export function ProgressReport(p: ReportProps) {
  const today = new Date().toLocaleDateString('nl-BE', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <section className="la-page">
      <h1>Voortgangsrapport – {p.child.name}</h1>
      <p className="la-small">Opgemaakt op {today} met Mijn Leeravontuur, op het toestel van het gezin. Dit is een overzicht van oefeningen thuis, geen diagnose of schoolrapport.</p>
      <h2>Voortgang per vak</h2>
      <table><thead><tr><th>Vak</th><th>Oefeningen</th><th>In één keer juist</th><th>Met hulp</th></tr></thead>
        <tbody>{SUBJECTS.filter((s) => p.subj[s].total > 0).map((s) => <tr key={s}><td>{SUBJECT_NAME[s]}</td><td>{p.subj[s].total}</td><td>{Math.round((p.subj[s].eerste / p.subj[s].total) * 100)}%</td><td>{p.subj[s].hulp}</td></tr>)}</tbody>
      </table>
      {p.dev.length > 0 && (<><h2>Ontwikkeling (in één keer juist)</h2><DevTable dev={p.dev} /></>)}
      <h2>Spellingregels</h2>
      {p.rules.length ? <RulesTable rules={p.rules} /> : <p>Nog geen nagekeken dictees.</p>}
      <h2>Geoefende woorden en klanken</h2>
      <p>{p.words.length ? `${p.words.length} woorden, onder andere: ${p.words.slice(0, 15).map((w) => w.word).join(', ')}.` : 'Nog geen.'}</p>
      {p.sounds.length > 0 && <p>Klankgroepen: {p.sounds.map((s) => s.sound).join(', ')}.</p>}
      <h2>Gebruikte ondersteuning</h2>
      <p>{p.support.length ? `${p.support.map((s) => `${supportName(s.support)} (${s.count}×)`).join(', ')}. Hulp telt niet als fout.` : 'Geen hulpmiddelen geregistreerd.'}</p>
      <h2>Leerdoelen met extra oefening</h2>
      {p.hard.length ? <ul>{p.hard.map((h) => <li key={h.goal}>{goalLabel(h.goal)}</li>)}</ul> : <p>Geen leerdoel springt eruit.</p>}
      <h2>Volgende stappen thuis</h2>
      <ul>{p.recs.map((l) => <li key={l.id}>Les: {l.title} (week {l.week})</li>)}{p.recGames.map((g) => <li key={g.game}>Spel: {g.title}. {g.why}</li>)}{!p.recs.length && !p.recGames.length && <li>Verder oefenen volgens de weekplanning.</li>}</ul>
      <p className="la-small">Ruimte voor opmerkingen van leerkracht of logopedist:</p>
      <div className="la-notes" />
    </section>
  );
}
