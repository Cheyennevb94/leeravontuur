// Ouderportaal: tabblad "Voortgang" in het ouderdashboard (achter de ouderpincode).
// Vakken, sterktes en oefenpunten, vaak fout, huiswerkhistoriek, week- en maandrapport,
// oefenadvies, eigen oefeningen, dagdoel en de leesinstellingen per kind.
// Alles wordt lokaal berekend uit echte oefeningen; er gaat niets van het toestel af.
// Foto's van huiswerk tonen we enkel zolang de bewaartermijn loopt (store 'scans').
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { BookOpenText, Camera, ChevronLeft, ChevronRight, Glasses, Lightbulb, ListChecks, NotebookPen, Plus, Printer, Target, Trash2, TrendingUp, TriangleAlert } from 'lucide-react';
import { useApp } from '../../app/AppContext';
import * as repo from '../../db/repo';
import { listHw } from '../../homework/hwRepo';
import { deleteCustomExercise, getDailyGoal, listCustomExercises, saveCustomExercise, saveDailyGoal } from '../../homework/portalRepo';
import type { ChildProfile, Question } from '../../domain/types';
import type { Homework, ScanPage } from '../../homework/types';
import {
  customLesson, customQuestion, customQuestionId, dailyGoalProgress, frequentMistakes, GOAL_LIMITS, homeworkHistory, periodFor, periodReport,
  photosForHomework, PORTAL_SUBJECT_NAME, portalGoalLabel, practiceAdvice, spellingMistakes, strengthsAndPractice, subjectProgress, validateCustomExercise,
  type CustomDraft, type CustomExercise, type DailyGoal, type PeriodKind, type PeriodReport, type PortalData
} from '../../domain/parentPortal';
import { resolveQuestion } from '../../content/resolve';
import { resolveSessionQuestion } from '../../content/itemSource';
import { goalLabel, sessionTopicLabel } from '../../content/goals';
import { loadLearner } from '../../db/learnerRepo';
import { emptyLearner, topicOverview, type LearnerState } from '../../domain/learner';
import { CATEGORIES as SPELLING } from '../../spelling/spelling';
import { Avatar, Meter } from '../../components/ui';
import { localDay } from '../../domain/dates';
import { uid } from '../../domain/rng';
import './parentPortal.css';

export type PortalSection = 'vakken' | 'sterk' | 'fout' | 'huiswerk' | 'rapport' | 'advies' | 'eigen' | 'dagdoel';
const SECTIONS: { id: PortalSection; label: string; icon: typeof Target }[] = [
  { id: 'vakken', label: 'Vakken', icon: TrendingUp },
  { id: 'sterk', label: 'Sterk en oefenen', icon: ListChecks },
  { id: 'fout', label: 'Vaak fout', icon: TriangleAlert },
  { id: 'huiswerk', label: 'Huiswerk', icon: Camera },
  { id: 'rapport', label: 'Week- en maandrapport', icon: Printer },
  { id: 'advies', label: 'Advies', icon: Lightbulb },
  { id: 'eigen', label: 'Eigen oefeningen', icon: NotebookPen },
  { id: 'dagdoel', label: 'Dagdoel', icon: Target }
];

interface Loaded extends PortalData { childId: string; scans: ScanPage[]; custom: CustomExercise[]; goal: DailyGoal; learner: LearnerState }
const label = (g: string) => portalGoalLabel(g, goalLabel);
const spellLabel = (c: string) => (SPELLING as Record<string, { label: string }>)[c]?.label ?? c;
const dateNl = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('nl-BE', { weekday: 'short', day: 'numeric', month: 'long' });
const pctText = (p: number | null) => (p === null ? '–' : `${p}%`);

export default function ParentPortal({ child, onSelectChild, onOpenTab }: { child: ChildProfile; onSelectChild: (id: string) => void; onOpenTab?: (tab: 'leerondersteuning' | 'rapporten') => void }) {
  const { profiles, go, reloadProfiles, selectChild } = useApp();
  const [section, setSection] = useState<PortalSection>('vakken');
  const [data, setData] = useState<Loaded | null>(null);
  const [family, setFamily] = useState<Record<string, { done: number; target: number; reached: boolean; unit: string }>>({});
  const [version, setVersion] = useState(0);
  const reload = () => setVersion((v) => v + 1);

  useEffect(() => {
    let live = true;
    // Enkel bij een ander kind leegmaken; na bewaren blijft het scherm staan (geen flits).
    setData((d) => (d && d.childId === child.id ? d : null));
    (async () => {
      const [attempts, results, homework, dictations, scans, custom, goal, learner] = await Promise.all([
        repo.byChild('attempts', child.id), repo.byChild('results', child.id), listHw('homework', child.id), listHw('dictations', child.id),
        listHw('scans', child.id), listCustomExercises(child.id), getDailyGoal(child.id),
        loadLearner(child.id).then((l) => l.state).catch(() => emptyLearner())
      ]);
      if (live) setData({ childId: child.id, attempts, results, homework, dictations, scans, custom, goal, learner });
    })();
    return () => { live = false; };
  }, [child.id, version]);

  // Gezinsoverzicht: dagdoel van vandaag per kind (enkel tellingen).
  useEffect(() => {
    let live = true;
    (async () => {
      const out: typeof family = {};
      for (const p of profiles) {
        const [a, r, g] = await Promise.all([repo.byChild('attempts', p.id), repo.byChild('results', p.id), getDailyGoal(p.id)]);
        const gp = dailyGoalProgress(g, p.dailyMinutesGoal, a, r);
        out[p.id] = { done: gp.done, target: gp.target, reached: gp.reached, unit: g.kind === 'minuten' ? 'min' : 'oefeningen' };
      }
      if (live) setFamily(out);
    })();
    return () => { live = false; };
  }, [profiles, version]);

  return (
    <div className="grid gap-4" data-testid="parent-portal">
      {profiles.length > 1 && (
        <section className="card grid gap-2" aria-labelledby="pp-gezin">
          <h2 id="pp-gezin" className="text-xl font-bold">Gezin vandaag</h2>
          <ul className="pp-family">
            {profiles.map((p) => {
              const f = family[p.id];
              return (
                <li key={p.id}>
                  <button type="button" className="option pp-kid" aria-pressed={p.id === child.id} onClick={() => onSelectChild(p.id)}>
                    <Avatar child={p} size={40} />
                    <span className="grid text-left"><b>{p.name}</b><small>{f ? `${f.done} van ${f.target} ${f.unit}${f.reached ? ' ✓' : ''}` : '…'}</small></span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="card flex flex-wrap items-center gap-3" aria-label={`Leesinstellingen van ${child.name}`}>
        <Glasses aria-hidden />
        <p className="min-w-0 flex-1">Lees- en dyslexie-instellingen van {child.name}: lettertype, lettergrepen, voorlezen, leesliniaal.</p>
        <button type="button" className="btn btn-soft" onClick={() => go({ name: 'leesinstellingen', childId: child.id })}>Leesinstellingen openen</button>
        {onOpenTab && <button type="button" className="btn btn-ghost" onClick={() => onOpenTab('leerondersteuning')}>Leerondersteuning</button>}
      </section>

      <nav className="pp-sections no-print" aria-label="Onderdelen van de voortgang">
        {SECTIONS.map((s) => (
          <button key={s.id} type="button" className={`btn !min-h-11 ${section === s.id ? '' : 'btn-soft'}`} aria-pressed={section === s.id} onClick={() => setSection(s.id)}>
            <s.icon aria-hidden size={18} /> {s.label}
          </button>
        ))}
      </nav>

      {!data ? <p>Even laden…</p> : (
        <>
          {section === 'vakken' && <Subjects data={data} />}
          {section === 'sterk' && <Strengths data={data} />}
          {section === 'fout' && <Mistakes data={data} />}
          {section === 'huiswerk' && <HomeworkHistory data={data} />}
          {section === 'rapport' && <Reports child={child} data={data} />}
          {section === 'advies' && <AdviceView child={child} data={data} />}
          {section === 'eigen' && <CustomExercises child={child} list={data.custom} onChange={reload} onStart={(lesson) => { selectChild(child.id); go({ name: 'lesson', lesson }); }} />}
          {section === 'dagdoel' && <GoalEditor child={child} data={data} onSaved={async () => { await reloadProfiles(); reload(); }} />}
          {onOpenTab && section === 'vakken' && (
            <p className="text-sm">Een schoolrapport toevoegen of bekijken? <button type="button" className="btn btn-ghost !min-h-10" onClick={() => onOpenTab('rapporten')}>Naar schoolrapporten</button></p>
          )}
        </>
      )}
    </div>
  );
}

const Empty = ({ children }: { children: React.ReactNode }) => <p className="pp-empty">{children}</p>;

// ---------------------------------------------------------------- vakken
function Subjects({ data }: { data: Loaded }) {
  const rows = subjectProgress(data.attempts, data.results);
  const hasAr = data.attempts.some((a) => a.subject === 'arabisch');
  return (
    <section className="card grid gap-3" aria-labelledby="pp-vakken">
      <h2 id="pp-vakken" className="display text-2xl">Voortgang per vak</h2>
      <p className="text-sm">Over alle oefeningen in de app. "In één keer juist" telt zonder nieuwe poging en zonder gekozen hulp.</p>
      <ul className="pp-subjects">
        {rows.map((r) => (
          <li key={r.subject} className="pp-subject" data-subject={r.subject}>
            <h3 className="text-lg font-bold">{PORTAL_SUBJECT_NAME[r.subject]}</h3>
            {r.questions === 0 ? <Empty>Nog niet geoefend.</Empty> : (
              <>
                <p><b>{pctText(r.firstPct)}</b> in één keer juist · {pctText(r.solvedPct)} uiteindelijk juist</p>
                <Meter value={(r.firstPct ?? 0) / 100} label={`${PORTAL_SUBJECT_NAME[r.subject]}: in één keer juist`} />
                <p className="text-sm">{r.questions} vragen · {r.lessons} lessen · {r.minutes} min{r.lastDay ? ` · laatst ${dateNl(r.lastDay)}` : ''}</p>
                {r.trend !== null && <p className="text-sm">Laatste 2 weken: {r.trend > 0 ? `${r.trend} punten meer in één keer juist` : r.trend < 0 ? `${-r.trend} punten minder in één keer juist; even rustig herhalen helpt` : 'even goed als ervoor'}.</p>}
              </>
            )}
          </li>
        ))}
      </ul>
      {hasAr && <p className="text-sm">Arabisch volg je apart op in het tabblad Overzicht.</p>}
      <LearnerOverview state={data.learner} />
    </section>
  );
}

/** Leermotor van de dagelijkse oefensessie: niveau per onderwerp (enkel over oefeningen, nooit over het kind). */
function LearnerOverview({ state }: { state: LearnerState }) {
  const rows = topicOverview(state);
  if (!rows.length) return null;
  return (
    <div className="grid gap-2" data-testid="pp-leermotor">
      <h3 className="text-lg font-bold">Leermotor: niveau per onderwerp</h3>
      <p className="text-sm">Uit de dagelijkse oefensessies. Het niveau past zich vanzelf aan: lukt het, dan wordt het een stapje moeilijker; is het moeilijk, dan eenvoudiger met meer uitleg.</p>
      <ul className="pp-subjects">
        {rows.map((t) => {
          const name = sessionTopicLabel(t.id, t.label);
          return (
            <li key={t.id} className="pp-topic">
              <span className="font-bold">{name}</span>
              <span className="text-sm">Niveau {t.level} · {t.attempts} oefeningen{t.dueCards ? ` · ${t.dueCards} om te herhalen` : ''}</span>
              <Meter value={t.mastery} label={`${name}: hoe vlot het gaat`} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------- sterktes
function Strengths({ data }: { data: Loaded }) {
  const { strengths, practice, tooFew } = strengthsAndPractice(data.attempts.filter((a) => a.subject !== 'arabisch'));
  const row = (s: (typeof strengths)[number]) => (
    <li key={s.goal} className="pp-topic">
      <span className="font-bold">{label(s.goal)}</span>
      <span className="text-sm">{s.firstTry} van {s.attempts} in één keer juist ({Math.round(s.firstRate * 100)}%){s.afterHint ? `, ${s.afterHint} met hulp` : ''}</span>
      <Meter value={s.firstRate} label={`${label(s.goal)}: in één keer juist`} />
    </li>
  );
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section className="card grid gap-2" aria-labelledby="pp-sterk">
        <h2 id="pp-sterk" className="display text-2xl">Gaat vlot</h2>
        {strengths.length ? <ul className="grid gap-3">{strengths.map(row)}</ul> : <Empty>Nog geen onderwerp met genoeg vragen (minstens 4).</Empty>}
      </section>
      <section className="card grid gap-2" aria-labelledby="pp-oefen">
        <h2 id="pp-oefen" className="display text-2xl">Hier helpt oefenen</h2>
        {practice.length ? <ul className="grid gap-3">{practice.map(row)}</ul> : <Empty>Geen onderwerpen die opvallen.</Empty>}
      </section>
      <p className="text-sm md:col-span-2">Pas vanaf 4 vragen per onderwerp. {tooFew > 0 ? `${tooFew} onderwerp(en) hebben nog te weinig vragen. ` : ''}Dit is geen diagnose, enkel een signaal over oefeningen in de app.</p>
    </div>
  );
}

// ---------------------------------------------------------------- vaak fout
function Mistakes({ data }: { data: Loaded }) {
  const custom = useMemo(() => new Map(data.custom.map((e) => [customQuestionId(e), customQuestion(e)])), [data.custom]);
  const resolve = (id: string): Question | undefined => custom.get(id) ?? resolveQuestion(id) ?? resolveSessionQuestion(id);
  const topics = frequentMistakes(data.attempts, resolve);
  const spelling = spellingMistakes(data.dictations);
  return (
    <div className="grid gap-4">
      <section className="card grid gap-3" aria-labelledby="pp-fout">
        <h2 id="pp-fout" className="display text-2xl">Waar het vaak misloopt</h2>
        <p className="text-sm">Vragen die niet in één keer lukten (nieuwe poging, hulp of nog niet juist). De app bewaart niet wat je kind antwoordde, enkel dát het niet lukte; je ziet de vraag met de juiste oplossing.</p>
        {topics.length === 0 ? <Empty>Nog niets dat vaak misliep.</Empty> : (
          <ul className="grid gap-3">
            {topics.map((t) => (
              <li key={t.goal} className="pp-topic">
                <span className="font-bold">{label(t.goal)}</span>
                <span className="text-sm">{t.missed} van {t.attempts} vragen niet in één keer{t.notYet ? `, waarvan ${t.notYet} nog niet juist` : ''}</span>
                {t.questions.some((q) => q.prompt) && (
                  <ul className="pp-qs">
                    {t.questions.filter((q) => q.prompt).map((q) => <li key={q.questionId}>“{q.prompt}” → <b>{q.answer}</b>{q.times > 1 ? ` (${q.times}×)` : ''}</li>)}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="card grid gap-2" aria-labelledby="pp-spel">
        <h2 id="pp-spel" className="text-xl font-bold">Spelling bij het dictee</h2>
        {spelling.length === 0 ? <Empty>Geen zekere spellingfouten. Twijfelgevallen (handschrift of spraak) tellen nooit mee: die kijk jij na bij Huiswerk.</Empty> : (
          <ul className="grid gap-1">{spelling.map((s) => <li key={s.category}><b>{spellLabel(s.category)}</b>: {s.count}× (bv. {s.words.join(', ')})</li>)}</ul>
        )}
      </section>
    </div>
  );
}

// ---------------------------------------------------------------- huiswerk
function HomeworkHistory({ data }: { data: Loaded }) {
  const list = homeworkHistory(data.homework);
  const [urls, setUrls] = useState<Record<string, string[]>>({});
  useEffect(() => {
    const meta = data.scans.map((s) => ({ ...s, hasImage: !!s.image }));
    const made: string[] = [];
    const out: Record<string, string[]> = {};
    for (const h of data.homework) {
      const ph = photosForHomework(h, meta);
      if (ph.length) out[h.id] = ph.sort((a, b) => a.index - b.index).map((p) => { const u = URL.createObjectURL(p.image!); made.push(u); return u; });
    }
    setUrls(out);
    return () => made.forEach((u) => URL.revokeObjectURL(u));
  }, [data.homework, data.scans]);
  const expiry = (h: Homework) => {
    const ph = photosForHomework(h, data.scans.map((s) => ({ ...s, hasImage: !!s.image })));
    return ph.length ? ph[0].expiresAt : null;
  };
  return (
    <section className="card grid gap-3" aria-labelledby="pp-hw">
      <h2 id="pp-hw" className="display text-2xl">Huiswerkhistoriek</h2>
      <p className="text-sm">Gescand of getypt huiswerk. Foto's zie je enkel zolang ze volgens je instelling op dit toestel bewaard blijven; ze worden nooit geüpload.</p>
      {list.length === 0 ? <Empty>Nog geen huiswerk. Je kind kan bij Huiswerkhulp een foto nemen of een oefening typen.</Empty> : (
        <ul className="grid gap-3">
          {list.map((h) => {
            const hw = data.homework.find((x) => x.id === h.id)!;
            const exp = expiry(hw);
            return (
              <li key={h.id} className="pp-hw">
                <div className="flex flex-wrap items-baseline gap-x-3">
                  <h3 className="text-lg font-bold">{h.title}</h3>
                  <span className="text-sm">{PORTAL_SUBJECT_NAME[h.subject]} · {dateNl(h.day)} · {h.source === 'scan' ? 'foto' : h.source === 'pdf' ? 'pdf' : h.source === 'gsm' ? 'via gsm' : 'getypt'}</span>
                </div>
                <p className="text-sm">{h.exercises} oefening(en) · {h.done} afgewerkt · {h.solo} zelfstandig · {h.hints} hint(s){h.aiCalls ? ` · ${h.aiCalls} AI-vraag(en)` : ''}</p>
                {hw.exercises.length > 0 && (
                  <details><summary className="cursor-pointer text-sm font-bold">Oefeningen bekijken</summary>
                    <ol className="pp-qs mt-1">{hw.exercises.slice(0, 20).map((e) => <li key={e.id}>{e.text}{hw.progress?.[e.id]?.done ? (hw.progress[e.id].solo ? ' ✓ zelf' : ' ✓ met hulp') : ''}</li>)}</ol>
                  </details>
                )}
                {urls[h.id]?.length ? (
                  <div className="flex flex-wrap items-end gap-2">
                    {urls[h.id].map((u, i) => <img key={u} src={u} alt={`Foto ${i + 1} van ${h.title}`} className="pp-photo" />)}
                    {exp && <small>Foto gewist op {new Date(exp).toLocaleDateString('nl-BE')}</small>}
                  </div>
                ) : h.source === 'scan' ? <p className="text-xs">Foto niet meer bewaard (bewaartermijn voorbij of meteen gewist).</p> : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

// ---------------------------------------------------------------- rapporten
function Reports({ child, data }: { child: ChildProfile; data: Loaded }) {
  const [kind, setKind] = useState<PeriodKind>('week');
  const [offset, setOffset] = useState(0);
  const [printing, setPrinting] = useState(false);
  const period = periodFor(kind, localDay(), offset);
  const rep = periodReport(data, period, data.goal, child.dailyMinutesGoal);
  useEffect(() => {
    if (!printing) return;
    document.documentElement.classList.add('pp-printing');
    const t = window.setTimeout(() => { window.print(); document.documentElement.classList.remove('pp-printing'); setPrinting(false); }, 50);
    return () => { window.clearTimeout(t); document.documentElement.classList.remove('pp-printing'); };
  }, [printing]);
  return (
    <section className="card grid gap-3" aria-labelledby="pp-rapport">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="pp-rapport" className="display flex-1 text-2xl">Week- en maandrapport</h2>
        <div role="group" aria-label="Soort rapport" className="flex gap-2">
          {(['week', 'maand'] as const).map((k) => <button key={k} type="button" className={`btn !min-h-10 ${kind === k ? '' : 'btn-soft'}`} aria-pressed={kind === k} onClick={() => { setKind(k); setOffset(0); }}>{k === 'week' ? 'Week' : 'Maand'}</button>)}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-ghost !min-h-10" onClick={() => setOffset((o) => o - 1)}><ChevronLeft aria-hidden size={18} /> Vorige</button>
        <span className="font-bold">{period.label}</span>
        <button type="button" className="btn btn-ghost !min-h-10" disabled={offset >= 0} onClick={() => setOffset((o) => Math.min(0, o + 1))}>Volgende <ChevronRight aria-hidden size={18} /></button>
        <span className="flex-1" />
        <button type="button" className="btn btn-soft" onClick={() => setPrinting(true)}><Printer aria-hidden size={18} /> Afdrukken of PDF</button>
      </div>
      <ReportBody child={child} rep={rep} />
      {printing && createPortal(<div className="pp-print"><ReportBody child={child} rep={rep} print /></div>, document.body)}
    </section>
  );
}

function ReportBody({ child, rep, print }: { child: ChildProfile; rep: PeriodReport; print?: boolean }) {
  const p = rep.previous;
  const diff = (a: number, b: number | undefined, unit: string) => (b === undefined || a === b ? '' : ` (${a > b ? '+' : ''}${a - b} ${unit} tegenover de vorige ${rep.period.kind})`);
  return (
    <article className="grid gap-3" data-testid={print ? undefined : 'pp-report'}>
      {print && <h1>Leerrapport van {child.name}</h1>}
      <p className={print ? '' : 'text-sm'}>{print ? `${rep.period.kind === 'week' ? 'Week' : 'Maand'}: ${rep.period.label}. ` : ''}Alle cijfers komen uit oefeningen in Mijn Leeravontuur op dit toestel. Geen totaalscore, geen vergelijking met andere kinderen.</p>
      {rep.questions === 0 && rep.lessons === 0 && rep.homework === 0 ? <Empty>In deze periode werd er nog niet geoefend.</Empty> : (
        <>
          <dl className="pp-stats">
            <div><dt>Lessen</dt><dd>{rep.lessons}{diff(rep.lessons, p?.lessons, 'lessen')}</dd></div>
            <div><dt>Oefentijd</dt><dd>{rep.minutes} min{diff(rep.minutes, p?.minutes, 'min')}</dd></div>
            <div><dt>Vragen</dt><dd>{rep.questions}</dd></div>
            <div><dt>In één keer juist</dt><dd>{pctText(rep.firstPct)}</dd></div>
            <div><dt>Met zelf gekozen hulp</dt><dd>{pctText(rep.helpPct)}</dd></div>
            <div><dt>Dagen geoefend</dt><dd>{rep.activeDays} (dagdoel gehaald: {rep.goalDays})</dd></div>
            <div><dt>Huiswerk</dt><dd>{rep.homework} ({rep.homeworkSolo} oefeningen zelfstandig)</dd></div>
            <div><dt>Dictees</dt><dd>{rep.dictations}</dd></div>
          </dl>
          {rep.subjects.length > 0 && (
            <table className="pp-table">
              <thead><tr><th>Vak</th><th>Vragen</th><th>In één keer juist</th><th>Lessen</th><th>Minuten</th></tr></thead>
              <tbody>{rep.subjects.map((s) => <tr key={s.subject}><td>{PORTAL_SUBJECT_NAME[s.subject]}</td><td>{s.questions}</td><td>{pctText(s.firstPct)}</td><td>{s.lessons}</td><td>{s.minutes}</td></tr>)}</tbody>
            </table>
          )}
          <div className="grid gap-2 sm:grid-cols-2">
            <div><h3 className="font-bold">Gaat vlot</h3>{rep.strengths.length ? <ul className="pp-list">{rep.strengths.map((s) => <li key={s.goal}>{label(s.goal)}</li>)}</ul> : <p className="text-sm">Nog te weinig vragen per onderwerp.</p>}</div>
            <div><h3 className="font-bold">Hier helpt oefenen</h3>{rep.practice.length ? <ul className="pp-list">{rep.practice.map((s) => <li key={s.goal}>{label(s.goal)}</li>)}</ul> : <p className="text-sm">Niets dat opvalt.</p>}</div>
          </div>
        </>
      )}
    </article>
  );
}

// ---------------------------------------------------------------- advies
function AdviceView({ child, data }: { child: ChildProfile; data: Loaded }) {
  const adv = practiceAdvice({ data, goal: data.goal, minutesGoal: child.dailyMinutesGoal, label, spellingLabel: spellLabel });
  return (
    <section className="card grid gap-3" aria-labelledby="pp-advies">
      <h2 id="pp-advies" className="display text-2xl">Oefenadvies voor {child.name}</h2>
      <p className="text-sm">Afgeleid van de oefeningen in de app. Geen diagnose en geen uitspraak over gezondheid of gedrag. Twijfel je? Praat met de juf of meester.</p>
      <ul className="grid gap-3">
        {adv.map((a) => <li key={a.id} className="pp-advice"><h3 className="font-bold">{a.title}</h3><p>{a.text}</p></li>)}
      </ul>
    </section>
  );
}

// ---------------------------------------------------------------- eigen oefeningen
const EMPTY_DRAFT: CustomDraft = { subject: 'rekenen', topic: '', question: '', answers: '', options: '' };

function CustomExercises({ child, list, onChange, onStart }: { child: ChildProfile; list: CustomExercise[]; onChange: () => void; onStart: (l: NonNullable<ReturnType<typeof customLesson>>) => void }) {
  const [draft, setDraft] = useState<CustomDraft>(EMPTY_DRAFT);
  const [errors, setErrors] = useState<string[]>([]);
  const [msg, setMsg] = useState('');
  const set = (p: Partial<CustomDraft>) => { setDraft((d) => ({ ...d, ...p })); setErrors([]); setMsg(''); };
  const lesson = customLesson(list, child);
  async function add(e: React.FormEvent) {
    e.preventDefault();
    const r = validateCustomExercise(draft);
    if (!r.ok) { setErrors(r.errors); return; }
    const now = new Date().toISOString();
    try {
      await saveCustomExercise({ id: uid(), childId: child.id, ...r.value, active: true, createdAt: now, updatedAt: now });
    } catch (err) { setErrors([(err as Error).message]); return; }
    setDraft({ ...EMPTY_DRAFT, subject: draft.subject, topic: draft.topic });
    setMsg('Oefening bewaard.');
    onChange();
  }
  const field = 'option !min-h-12 w-full text-base';
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="card grid gap-3" aria-labelledby="pp-eigen">
        <h2 id="pp-eigen" className="display text-2xl">Eigen oefening maken</h2>
        <p className="text-sm">Bijvoorbeeld de sommen of woorden van deze week. Je kind ziet ze bij "Oefeningen van thuis". Ze blijven op dit toestel.</p>
        <form className="grid gap-3" onSubmit={add} noValidate>
          <label className="grid gap-1 font-bold">Vak
            <select className={field} value={draft.subject} onChange={(e) => set({ subject: e.target.value })}>
              <option value="rekenen">Rekenen</option><option value="nederlands">Nederlands</option><option value="wo">Wereldoriëntatie</option>
            </select>
          </label>
          <label className="grid gap-1 font-bold">Onderwerp (vrij)
            <input className={field} value={draft.topic} maxLength={60} placeholder="bv. tafel van 4" onChange={(e) => set({ topic: e.target.value })} />
          </label>
          <label className="grid gap-1 font-bold">Vraag
            <input className={field} value={draft.question} maxLength={240} placeholder="bv. 6 × 4 = ?" onChange={(e) => set({ question: e.target.value })} />
          </label>
          <label className="grid gap-1 font-bold">Juist antwoord (meerdere mag: één per regel)
            <textarea className={`${field} !min-h-20`} value={draft.answers} rows={2} placeholder={'24\nvierentwintig'} onChange={(e) => set({ answers: e.target.value })} />
          </label>
          <label className="grid gap-1 font-bold">Keuzes voor meerkeuze (optioneel, één per regel)
            <textarea className={`${field} !min-h-20`} value={draft.options} rows={3} placeholder={'Leeg laten = invulvraag'} onChange={(e) => set({ options: e.target.value })} />
          </label>
          {errors.length > 0 && <ul role="alert" className="pp-errors">{errors.map((x) => <li key={x}>{x}</li>)}</ul>}
          {msg && <p role="status">{msg}</p>}
          <button type="submit" className="btn justify-self-start"><Plus aria-hidden size={20} /> Oefening bewaren</button>
        </form>
      </section>
      <section className="card grid content-start gap-3" aria-labelledby="pp-eigenlijst">
        <h2 id="pp-eigenlijst" className="display text-2xl">Oefeningen van thuis ({list.length})</h2>
        {list.length === 0 ? <Empty>Nog geen eigen oefeningen.</Empty> : (
          <ul className="grid gap-2">
            {list.map((e) => (
              <li key={e.id} className="pp-ex">
                <span className="min-w-0 flex-1"><b>{e.question}</b> → {e.answers.join(' / ')}<br /><small>{PORTAL_SUBJECT_NAME[e.subject]} · {e.topic}{e.options.length ? ` · meerkeuze (${e.options.join(', ')})` : ''}</small></span>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-5" checked={e.active} onChange={async (ev) => { await saveCustomExercise({ ...e, active: ev.target.checked }); onChange(); }} /> actief</label>
                <button type="button" className="btn btn-ghost !min-h-10" aria-label={`Verwijder oefening ${e.question}`} onClick={async () => { await deleteCustomExercise(child.id, e.id); onChange(); }}><Trash2 aria-hidden size={18} /></button>
              </li>
            ))}
          </ul>
        )}
        {lesson && <button type="button" className="btn btn-soft justify-self-start" onClick={() => onStart(lesson)}><BookOpenText aria-hidden size={20} /> Nu laten oefenen ({lesson.questions.length} vragen)</button>}
        {lesson && <p className="text-xs">"Nu laten oefenen" sluit het ouderdashboard en opent de les voor {child.name}.</p>}
      </section>
    </div>
  );
}

// ---------------------------------------------------------------- dagdoel
function GoalEditor({ child, data, onSaved }: { child: ChildProfile; data: Loaded; onSaved: () => void }) {
  const [kind, setKind] = useState<DailyGoal['kind']>(data.goal.kind);
  const [minutes, setMinutes] = useState(child.dailyMinutesGoal);
  const [exercises, setExercises] = useState(data.goal.exercises);
  const [msg, setMsg] = useState('');
  const today = dailyGoalProgress(data.goal, child.dailyMinutesGoal, data.attempts, data.results);
  const week = [6, 5, 4, 3, 2, 1, 0].map((i) => { const d = new Date(); d.setDate(d.getDate() - i); const day = localDay(d); return { day, p: dailyGoalProgress(data.goal, child.dailyMinutesGoal, data.attempts, data.results, day) }; });
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const m = Math.min(GOAL_LIMITS.minuten.max, Math.max(GOAL_LIMITS.minuten.min, Math.round(minutes) || 15));
    await saveDailyGoal(child.id, { kind, exercises });
    if (m !== child.dailyMinutesGoal) await repo.patchProfile(child.id, () => ({ dailyMinutesGoal: m }));
    setMinutes(m);
    setMsg('Dagdoel bewaard.');
    onSaved();
  }
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section className="card grid gap-3" aria-labelledby="pp-doel">
        <h2 id="pp-doel" className="display text-2xl">Dagdoel van {child.name}</h2>
        <p className="text-sm">Je kind ziet het doel op het startscherm, altijd positief en zonder timer. Stoppen mag altijd; er gaat nooit iets verloren als het doel niet gehaald wordt.</p>
        <form className="grid gap-3" onSubmit={save}>
          <fieldset className="grid gap-2"><legend className="font-bold">Soort doel</legend>
            <label className="flex items-center gap-2"><input type="radio" name="pp-kind" className="size-5" checked={kind === 'minuten'} onChange={() => setKind('minuten')} /> Minuten oefenen</label>
            <label className="flex items-center gap-2"><input type="radio" name="pp-kind" className="size-5" checked={kind === 'oefeningen'} onChange={() => setKind('oefeningen')} /> Aantal oefeningen</label>
          </fieldset>
          {kind === 'minuten'
            ? <label className="grid gap-1 font-bold">Minuten per dag ({GOAL_LIMITS.minuten.min}–{GOAL_LIMITS.minuten.max})<input className="option !min-h-12 w-32" type="number" min={GOAL_LIMITS.minuten.min} max={GOAL_LIMITS.minuten.max} step={5} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} /></label>
            : <label className="grid gap-1 font-bold">Oefeningen per dag ({GOAL_LIMITS.oefeningen.min}–{GOAL_LIMITS.oefeningen.max})<input className="option !min-h-12 w-32" type="number" min={GOAL_LIMITS.oefeningen.min} max={GOAL_LIMITS.oefeningen.max} value={exercises} onChange={(e) => setExercises(Number(e.target.value))} /></label>}
          <button type="submit" className="btn justify-self-start">Dagdoel bewaren</button>
          {msg && <p role="status">{msg}</p>}
        </form>
      </section>
      <section className="card grid content-start gap-3" aria-labelledby="pp-doelweek">
        <h2 id="pp-doelweek" className="text-xl font-bold">Vandaag en de laatste 7 dagen</h2>
        <p>Vandaag: {today.done} van {today.target} {today.kind}{today.reached ? ' ✓' : ''}</p>
        <Meter value={today.ratio} label="Dagdoel vandaag" />
        <p className="text-sm">Zo ziet {child.name} het: “{today.childText}”</p>
        <ul className="pp-week">{week.map(({ day, p }) => <li key={day} data-reached={p.reached}><span>{new Date(day + 'T12:00:00').toLocaleDateString('nl-BE', { weekday: 'short' })}</span><b>{p.done}</b>{p.reached ? <span aria-label="gehaald">✓</span> : <span aria-hidden>·</span>}</li>)}</ul>
      </section>
    </div>
  );
}
