import { ArabicReview } from './ArabicReview';
import { AiPrivacyAdmin, HomeworkAdmin } from './hw/ParentHw';
import { lazy, Suspense } from 'react';
const TestCenter = lazy(() => import('./hw/TestCenter').then((m) => ({ default: m.TestCenter })));
const ReportScanner = lazy(() => import('./hw/ReportScanner').then((m) => ({ default: m.ReportScanner })));
const ReligionReview = lazy(() => import('./religions/ReligionReview').then((m) => ({ default: m.ReligionReview })));
const VoiceStudio = lazy(() => import('./VoiceStudio'));
const InstallCenter = lazy(() => import('./InstallCenter'));
// Audit 8/12: gezin, koppelen, apparaten en synchronisatie in een eigen tabblad.
const FamilyDevices = lazy(() => import('./family/FamilyDevices'));
// Deel 4: persoonlijke leerondersteuning en leeranalyse (apart geladen).
const SupportSettings = lazy(() => import('./support/SupportSettings'));
const LearningAnalysis = lazy(() => import('./parent/LearningAnalysis'));
// Ouderportaal: voortgang, vaak fout, huiswerk, rapporten, advies, eigen oefeningen, dagdoel.
const ParentPortal = lazy(() => import('./parent/ParentPortal'));
import { useEffect, useMemo, useState } from 'react';
import { Download, FileText, Printer, Trash2, Upload } from 'lucide-react';
import { useApp } from '../app/AppContext';
import * as repo from '../db/repo';
import type { Attempt, ChildProfile, Grade, LedgerEntry, LessonResult, RewardItem, RewardRequest, ThemeId } from '../domain/types';
import { totals, levelForXp } from '../domain/gamification';
import { attemptCategory, difficultGoals, goalStats, dueReviews } from '../domain/adaptive';
import { beginEnd, breakdown, bySubject, CATEGORIES, CATEGORY_NAME, dailyActivity, monthlyReport, recommendedLessons, SUBJECT_NAME, SUBJECTS, yearOverview } from '../domain/report';
import { DAY_LABELS, weekPlan } from '../domain/planning';
import { localDay } from '../domain/dates';
import { BeginEnd, Columns, StackedBars, YearGrid } from '../components/Charts';
import { ARABIC_LESSONS_PER_LEVEL } from '../content/arabic';
import { goalLabel } from '../content/goals';
import { THEMES } from '../themes/themes';
import { ARABIC_LEVELS } from '../content/arabicData';
import { calendarWeekSince, childWeek, getProgram, WEEKS } from '../content/program';
import { SchoolDaysEditor } from './SchoolCalendarSettings';
import { applyTransition, transitionDue, transitionText } from '../domain/transition';
import { brusselsDay } from '../domain/schoolCalendar';
import { CHOICE_LABEL, SCHOOL_COURSES, type CourseChoice } from '../content/religions/courses';
import { Avatar, Page, TopBar } from '../components/ui';
import { GRADES, gradeLabel, MAX_AGE, MIN_AGE } from '../domain/grades';
import { SecurityNote } from './ParentGate';
import { hashPin, isValidPin } from '../domain/pin';
import { uid } from '../domain/rng';

type Tab = 'overzicht' | 'voortgang' | 'leeranalyse' | 'leerondersteuning' | 'huiswerk' | 'rapporten' | 'beloningen' | 'profielen' | 'gezin & apparaten' | 'arabisch' | 'levensbeschouwing' | 'ai & privacy' | 'stem' | 'app installeren' | 'testcentrum' | 'gegevens';
const NO_CHILD_TABS: Tab[] = ['gezin & apparaten', 'gegevens', 'arabisch', 'levensbeschouwing', 'ai & privacy', 'stem', 'app installeren', 'testcentrum'];
type Period = 'dag' | 'week' | 'maand' | 'jaar';
const PERIOD_DAYS: Record<Period, number> = { dag: 1, week: 7, maand: 31, jaar: 366 };

function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const csvCell = (v: unknown) => {
  const s = String(v ?? '');
  // voorkom formule-injectie in spreadsheets
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

/** 7.0 fase 4b: einde schooljaar. De ouder kiest; er gebeurt nooit iets vanzelf en er wordt niets gewist. */
function TransitionBanner({ child }: { child: ChildProfile }) {
  const { reloadProfiles } = useApp();
  const [later, setLater] = useState(false);
  const year = transitionDue(child, brusselsDay());
  if (year === null || later) return null;
  const t = transitionText(child, year);
  const choose = async (choice: 'over' | 'blijft') => {
    // Op het nieuwste profiel (een sync kan het ondertussen bijgewerkt hebben).
    const fresh = (await repo.getProfile(child.id)) ?? child;
    await repo.saveProfile(applyTransition(fresh, year, choice));
    await reloadProfiles();
  };
  return (
    <section className="card mb-4 grid gap-2" aria-label={`Nieuw schooljaar voor ${child.name}`}>
      <h2 className="text-xl font-bold">{t.title}</h2>
      <p>{t.question}</p>
      <p className="text-sm">Alles blijft bewaard: resultaten, XP, munten, badges, kleding, rapporten en beloningen. Eerdere lessen blijven te herhalen. Arabisch volgt zijn eigen niveau. Je kan het leerjaar later altijd aanpassen bij Profielen.</p>
      <div className="flex flex-wrap gap-2">
        {t.next ? <button className="btn" onClick={() => choose('over')}>Ja, naar het {t.next}</button> : <button className="btn" onClick={() => choose('over')}>Afsluiten en alles bewaren</button>}
        {t.next && <button className="btn btn-soft" onClick={() => choose('blijft')}>Blijft in het {gradeLabel(child.grade)}</button>}
        <button className="btn btn-ghost" onClick={() => setLater(true)}>Later</button>
      </div>
    </section>
  );
}

export function ParentDashboard() {
  const { go, profiles, child, parentUnlocked } = useApp();
  // Gescande koppel-QR: meteen naar het koppelscherm.
  const [tab, setTab] = useState<Tab>(() => { try { return sessionStorage.getItem('lv-koppelcode') ? 'gezin & apparaten' : 'overzicht'; } catch { return 'overzicht'; } });
  const [sel, setSel] = useState<string | null>(child?.id ?? profiles[0]?.id ?? null);
  useEffect(() => { if (!parentUnlocked) go({ name: 'parentGate', next: 'parent' }); }, [parentUnlocked]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!parentUnlocked) return null;
  const selected = profiles.find((p) => p.id === sel) ?? null;

  return (
    <>
      <TopBar wide title="Ouderdashboard" onBack={() => go(child ? { name: 'home' } : { name: 'pick' })} />
      <Page wide>
        <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Onderdelen">
          {(['overzicht', 'voortgang', 'leeranalyse', 'leerondersteuning', 'huiswerk', 'rapporten', 'beloningen', 'profielen', 'gezin & apparaten', 'arabisch', 'levensbeschouwing', 'ai & privacy', 'stem', 'app installeren', 'testcentrum', 'gegevens'] as Tab[]).map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} className={`btn tab-pill ${tab === t ? '' : 'btn-soft'}`} onClick={() => setTab(t)}>{t === 'rapporten' ? 'Schoolrapporten' : t === 'leerondersteuning' ? 'Persoonlijke leerondersteuning' : t === 'ai & privacy' ? 'AI & privacy' : t[0].toUpperCase() + t.slice(1)}</button>
          ))}
        </div>
        <div className="-mt-2 mb-4 flex flex-wrap gap-2">
          <button className="btn btn-soft" onClick={() => go({ name: 'print' })}><Printer aria-hidden /> Werkboeken</button>
          <button className="btn btn-soft" onClick={() => setTab('rapporten')}><FileText aria-hidden /> Schoolrapport toevoegen</button>
        </div>
        {profiles.map((p) => <TransitionBanner key={p.id} child={p} />)}
        {profiles.length > 0 && !NO_CHILD_TABS.includes(tab) && (
          <div className="mb-4 flex flex-wrap gap-2" aria-label="Kind kiezen">
            {profiles.map((p) => (
              <button key={p.id} className="option flex items-center gap-2 !min-h-12" aria-pressed={sel === p.id} onClick={() => setSel(p.id)}><Avatar child={p} size={36} /> {p.name}</button>
            ))}
          </div>
        )}
        {profiles.length === 0 && !NO_CHILD_TABS.includes(tab) && <p className="card">Nog geen profielen. <button className="btn btn-soft ml-2" onClick={() => go({ name: 'onboarding' })}>Profiel maken</button></p>}
        {tab === 'overzicht' && selected && <Overview child={selected} />}
        {tab === 'voortgang' && selected && <Suspense fallback={<p>Even laden…</p>}><ParentPortal child={selected} onSelectChild={setSel} onOpenTab={setTab} /></Suspense>}
        {tab === 'leeranalyse' && selected && <Suspense fallback={<p>Even laden…</p>}><LearningAnalysis child={selected} /></Suspense>}
        {tab === 'leerondersteuning' && selected && <Suspense fallback={<p>Even laden…</p>}><SupportSettings key={selected.id} child={selected} /></Suspense>}
        {tab === 'huiswerk' && selected && <HomeworkAdmin child={selected} />}
        {tab === 'ai & privacy' && <AiPrivacyAdmin onOpenFamily={() => setTab('gezin & apparaten')} />}
        {tab === 'gezin & apparaten' && <Suspense fallback={<p>Even laden…</p>}><FamilyDevices /></Suspense>}
        {tab === 'testcentrum' && <Suspense fallback={<p>Even laden…</p>}><TestCenter /></Suspense>}
        {tab === 'beloningen' && <RewardsAdmin child={selected} />}
        {tab === 'profielen' && selected && <ProfileAdmin child={selected} />}
        {tab === 'rapporten' && selected && <Suspense fallback={<p>Even laden…</p>}><ReportScanner child={selected} /></Suspense>}
        {tab === 'arabisch' && <ArabicReview />}
        {tab === 'levensbeschouwing' && <Suspense fallback={<p>Even laden…</p>}><ReligionReview onBack={() => setTab('overzicht')} /></Suspense>}
        {tab === 'stem' && <Suspense fallback={<p>Even laden…</p>}><VoiceStudio /></Suspense>}
        {tab === 'app installeren' && <Suspense fallback={<p>Even laden…</p>}><InstallCenter /></Suspense>}
        {tab === 'gegevens' && <DataAdmin />}
      </Page>
    </>
  );
}

function Overview({ child }: { child: ChildProfile }) {
  const [period, setPeriod] = useState<Period>('week');
  const [data, setData] = useState<{ attempts: Attempt[]; results: LessonResult[]; ledger: LedgerEntry[]; review: number } | null>(null);
  useEffect(() => {
    (async () => {
      const [attempts, results, ledger, review] = await Promise.all([repo.byChild('attempts', child.id), repo.byChild('results', child.id), repo.byChild('ledger', child.id), repo.byChild('review', child.id)]);
      setData({ attempts, results, ledger, review: dueReviews(review, localDay(), 999).length });
    })();
  }, [child.id]);
  const since = useMemo(() => new Date(Date.now() - PERIOD_DAYS[period] * 86400000).toISOString(), [period]);
  const program = useMemo(() => getProgram(child.grade), [child.grade]);
  if (!data) return <p>Laden…</p>;
  const att = data.attempts.filter((a) => a.at >= since);
  const res = data.results.filter((r) => r.at >= since);
  const t = totals(data.ledger);
  const school = (a: Attempt) => a.subject !== 'arabisch';
  const stats = goalStats(att);
  const hard = difficultGoals(goalStats(data.attempts.filter(school)));
  const minutes = Math.round(res.reduce((s, r) => s + r.seconds, 0) / 60);
  const b = breakdown(att);
  const subj = bySubject(att);
  const nowWeek = childWeek(child);
  const be = beginEnd(data.attempts, child.grade);
  const months = monthlyReport(data.attempts.filter(school), data.results.filter((r) => r.subject !== 'arabisch'));
  const year = yearOverview(program, data.results);
  const recs = recommendedLessons(program, hard.map((h) => h.goal), data.results, nowWeek);
  const days = dailyActivity(data.results, period === 'jaar' ? 60 : period === 'maand' ? 31 : 14);
  const arAtt = data.attempts.filter((a) => a.subject === 'arabisch');
  const arByLevel = ARABIC_LEVELS.map((l) => ({ l, done: new Set(data.results.filter((r) => r.lessonId.startsWith(`ar-l${String(l.level).padStart(2, '0')}-`)).map((r) => r.lessonId)).size }));
  const plan = weekPlan(program[nowWeek - 1], { arabicEnabled: child.arabicEnabled, lessonDays: child.plan?.lessonDays, arabicDays: child.plan?.arabicDays });
  const doneIds = new Set(data.results.map((r) => r.lessonId));
  const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 100)}%` : '–');

  function exportCsv() {
    const rows = [['datum', 'les', 'vak', 'leerdoel', 'vraag', 'resultaat', 'hulp gebruikt', 'pogingen', 'seconden']];
    for (const a of data!.attempts.slice().sort((x, y) => x.at.localeCompare(y.at))) rows.push([a.at, a.lessonId, a.subject, goalLabel(a.goal), a.questionId, CATEGORY_NAME[attemptCategory(a)], String(a.hintsUsed), String(a.tries), String(Math.round(a.ms / 1000))]);
    download(`leeravontuur-${child.name}-resultaten.csv`, '\ufeff' + rows.map((r) => r.map(csvCell).join(';')).join('\r\n'), 'text/csv;charset=utf-8');
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2 no-print">
        {(['dag', 'week', 'maand', 'jaar'] as Period[]).map((p) => <button key={p} className={`btn !min-h-10 ${period === p ? '' : 'btn-soft'}`} aria-pressed={period === p} onClick={() => setPeriod(p)}>{p[0].toUpperCase() + p.slice(1)}</button>)}
        <span className="flex-1" />
        <button className="btn btn-soft" onClick={exportCsv}><Download aria-hidden /> CSV</button>
        <button className="btn btn-soft" onClick={() => window.print()}><FileText aria-hidden /> PDF (afdrukken)</button>
      </div>
      <section className="card" aria-labelledby="ov-title">
        <h2 id="ov-title" className="text-2xl font-bold">{child.name}: afgelopen {period}</h2>
        <p className="text-sm">Programmaweek {nowWeek} van {WEEKS}, {gradeLabel(child.grade)}, level {levelForXp(t.xp).level}. Alle cijfers komen uit echte oefeningen in deze app; er zijn geen voorbeeldcijfers.</p>
        {att.length === 0 && res.length === 0 ? (
          <p className="mt-3">Nog geen oefeningen in deze periode.</p>
        ) : (
          <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div><dt className="text-sm">Lessen</dt><dd className="text-2xl font-bold">{res.length}</dd></div>
            <div><dt className="text-sm">Oefentijd</dt><dd className="text-2xl font-bold">{minutes} min</dd></div>
            <div><dt className="text-sm">Vragen beantwoord</dt><dd className="text-2xl font-bold">{b.total}</dd></div>
            <div><dt className="text-sm">Klaar voor herhaling</dt><dd className="text-2xl font-bold">{data.review}</dd></div>
            <div><dt className="text-sm">{CATEGORY_NAME.eerste}</dt><dd className="text-2xl font-bold">{b.eerste} <span className="text-base font-normal">({pct(b.eerste, b.total)})</span></dd></div>
            <div><dt className="text-sm">{CATEGORY_NAME.poging}</dt><dd className="text-2xl font-bold">{b.poging}</dd></div>
            <div><dt className="text-sm">{CATEGORY_NAME.hulp}</dt><dd className="text-2xl font-bold">{b.hulp}</dd></div>
            <div><dt className="text-sm">{CATEGORY_NAME.fout}</dt><dd className="text-2xl font-bold">{b.fout}</dd></div>
          </dl>
        )}
        <p className="mt-2 text-xs">"Met hulp" = het kind koos zelf een tip, kleine stappen, minder keuzes of een voorbeeld. In de rustige stand staat de tip standaard open; dat telt niet als hulp. Oefeningen uit versie 3.0 met een fout en daarna juist tellen als "met hulp", omdat de tip toen automatisch verscheen.</p>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Columns title={`Oefenminuten per dag (laatste ${days.length} dagen)`} unit="minuten" data={days.map((d) => ({ label: new Date(d.day).toLocaleDateString('nl-BE', { weekday: 'short', day: 'numeric', month: 'short' }), short: d.day.slice(8), value: d.minutes }))} />
        <StackedBars title="Antwoorden per vak (gekozen periode)" categories={CATEGORIES.map((c) => CATEGORY_NAME[c])} rows={SUBJECTS.map((s) => ({ label: SUBJECT_NAME[s], values: CATEGORIES.map((c) => subj[s][c]) }))} />
        <BeginEnd rows={(['rekenen', 'nederlands', 'wo'] as const).map((s) => ({ label: SUBJECT_NAME[s], ...be[s] }))} />
        <YearGrid weeks={year} now={nowWeek} />
      </div>

      <section className="card">
        <h3 className="text-xl font-bold">Per leerdoel (gekozen periode)</h3>
        {stats.length === 0 ? <p>Nog geen gegevens.</p> : (
          <div className="overflow-x-auto">
            <table className="mt-2 w-full text-left text-sm">
              <thead><tr><th>Leerdoel</th><th>Vragen</th><th>In één keer</th><th>Na nieuwe poging</th><th>Met hulp</th><th>Nog niet</th></tr></thead>
              <tbody>
                {stats.sort((x, y) => x.goal.localeCompare(y.goal)).map((s) => (
                  <tr key={s.goal}><td>{goalLabel(s.goal)}</td><td>{s.attempts}</td><td>{s.firstTry} ({pct(s.firstTry, s.attempts)})</td><td>{s.afterRetry}</td><td>{s.afterHint}</td><td>{s.wrong}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card">
        <h3 className="text-xl font-bold">Moeilijke onderwerpen en aanbevolen oefeningen</h3>
        <p className="text-sm">Gebaseerd op minstens 4 vragen per leerdoel, over de hele periode. Dit is geen diagnose, enkel een signaal over oefeningen in de app.</p>
        {hard.length === 0 ? <p className="mt-2">Geen onderwerpen die opvallen.</p> : (
          <ul className="mt-2 grid gap-1">{hard.map((h) => <li key={h.goal}>{goalLabel(h.goal)}: {pct(h.firstTry, h.attempts)} in één keer juist ({h.afterHint} met hulp). Herhaal dit rustig, in kleine stappen.</li>)}</ul>
        )}
        {recs.length > 0 && (
          <>
            <p className="mt-3 font-bold">Aanbevolen lessen om (opnieuw) te doen:</p>
            <ul className="mt-1 grid gap-1">{recs.map((l) => <li key={l.id}>Week {l.week}: {l.title}{doneIds.has(l.id) ? ' (herhalen)' : ''}</li>)}</ul>
          </>
        )}
      </section>

      <section className="card">
        <h3 className="text-xl font-bold">Weekplan deze week (week {nowWeek})</h3>
        <ul className="mt-2 grid gap-1 sm:grid-cols-2">
          {plan.map((d) => (
            <li key={d.day}><strong>{DAY_LABELS[d.day]}:</strong> {d.items.map((it) => it.kind === 'les' ? `${it.lesson.title}${doneIds.has(it.lesson.id) ? ' ✓' : ''}` : it.kind === 'arabisch' ? 'Arabisch' : it.kind === 'herhaling' ? 'herhalen' : it.kind === 'spel' ? 'spelletje' : 'vrij').join(', ')}</li>
          ))}
        </ul>
        <p className="mt-2 text-sm">De lesdagen en Arabisch-dagen stel je in bij Profielen.</p>
      </section>

      <section className="card">
        <h3 className="text-xl font-bold">Maandrapport (schoolvakken)</h3>
        {months.length === 0 ? <p>Nog geen gegevens.</p> : (
          <div className="overflow-x-auto">
            <table className="mt-2 w-full text-left text-sm">
              <thead><tr><th>Maand</th><th>Lessen</th><th>Minuten</th><th>Vragen</th><th>In één keer juist</th><th>Met hulp</th></tr></thead>
              <tbody>{months.map((m) => <tr key={m.month}><td>{new Date(`${m.month}-01T12:00:00`).toLocaleDateString('nl-BE', { month: 'long', year: 'numeric' })}</td><td>{m.lessons}</td><td>{m.minutes}</td><td>{m.attempts}</td><td>{m.firstPct === null ? '–' : `${m.firstPct}%`}</td><td>{m.helpPct === null ? '–' : `${m.helpPct}%`}</td></tr>)}</tbody>
            </table>
          </div>
        )}
      </section>

      {child.arabicEnabled && (
        <section className="card">
          <h3 className="text-xl font-bold">Arabisch (apart opgevolgd)</h3>
          <p className="text-sm">Niveau {child.arabicLevel + 1} van {ARABIC_LEVELS.length}: {ARABIC_LEVELS[child.arabicLevel].title}. De oefeningen zijn nog niet gecontroleerd door een bevoegde leerkracht; gebruik dit als oefenoverzicht, niet als beoordeling van uitspraak.</p>
          {arAtt.length === 0 ? <p className="mt-2">Nog geen Arabische oefeningen.</p> : (() => {
            const ab = breakdown(arAtt);
            return <p className="mt-2">{ab.total} vragen: {ab.eerste} in één keer juist ({pct(ab.eerste, ab.total)}), {ab.poging} na nieuwe poging, {ab.hulp} met hulp, {ab.fout} nog niet.</p>;
          })()}
          <ul className="mt-2 grid grid-cols-2 gap-1 text-sm sm:grid-cols-3">
            {arByLevel.map(({ l, done }) => <li key={l.level} className={l.level === child.arabicLevel ? 'font-bold' : ''}>Niveau {l.level + 1}: {done} van {ARABIC_LESSONS_PER_LEVEL} lessen</li>)}
          </ul>
        </section>
      )}

      <section className="card">
        <h3 className="text-xl font-bold">XP- en muntenhistoriek</h3>
        <p className="text-sm">XP totaal: {t.xp}. Munten nu: {t.coins}.</p>
        <ul className="mt-2 grid max-h-72 gap-1 overflow-auto">
          {data.ledger.slice().sort((x, y) => y.at.localeCompare(x.at)).slice(0, 100).map((e) => <li key={e.id}>{new Date(e.at).toLocaleDateString('nl-BE')}: {e.amount > 0 ? '+' : ''}{e.amount} {e.kind === 'xp' ? 'XP' : 'munten'}, {e.reason}</li>)}
        </ul>
      </section>
    </div>
  );
}

function RewardsAdmin({ child }: { child: ChildProfile | null }) {
  const { profiles } = useApp();
  const [rewards, setRewards] = useState<RewardItem[]>([]);
  const [requests, setRequests] = useState<RewardRequest[]>([]);
  const load = async () => {
    setRewards((await repo.getParent()).rewards);
    const all = (await Promise.all(profiles.map((p) => repo.byChild('requests', p.id)))).flat();
    setRequests(all.sort((a, b) => b.at.localeCompare(a.at)));
  };
  useEffect(() => { load(); }, [profiles]); // eslint-disable-line react-hooks/exhaustive-deps
  const saveRewards = async (next: RewardItem[]) => { const p = await repo.getParent(); await repo.saveParent({ ...p, rewards: next }); setRewards(next); };
  const name = (id: string) => profiles.find((p) => p.id === id)?.name ?? '?';
  return (
    <div className="grid gap-4">
      <section className="card">
        <h2 className="text-xl font-bold">Aanvragen</h2>
        {requests.filter((r) => r.status === 'aangevraagd').length === 0 && <p>Geen open aanvragen.</p>}
        <ul className="mt-2 grid gap-2">
          {requests.filter((r) => r.status === 'aangevraagd').map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-2">
              <span className="flex-1">{name(r.childId)} vraagt: <strong>{r.title}</strong> ({r.price} munten)</span>
              <button className="btn" onClick={async () => { try { await repo.decideRequest(r.id, true); } catch { alert('Niet genoeg munten meer.'); } load(); }}>Goedkeuren</button>
              <button className="btn btn-soft" onClick={async () => { await repo.decideRequest(r.id, false); load(); }}>Weigeren</button>
            </li>
          ))}
        </ul>
        <details className="mt-3"><summary className="cursor-pointer font-bold">Transactiegeschiedenis</summary>
          <ul className="mt-2 grid gap-1">{requests.filter((r) => r.status !== 'aangevraagd').map((r) => <li key={r.id}>{new Date(r.decidedAt ?? r.at).toLocaleDateString('nl-BE')}: {name(r.childId)} · {r.title} · {r.price} munten · {r.status}</li>)}</ul>
        </details>
      </section>
      <section className="card">
        <h2 className="text-xl font-bold">Beloningen beheren</h2>
        <p className="text-sm">Echte beloningen geef je zelf. De app boekt enkel de munten af bij goedkeuring; XP blijft onaangeroerd.</p>
        <ul className="mt-2 grid gap-2">
          {rewards.map((r, i) => (
            <li key={r.id} className="flex flex-wrap items-center gap-2">
              <input aria-label="Emoji" className="option w-16 text-center" value={r.emoji} maxLength={4} onChange={(e) => { const n = [...rewards]; n[i] = { ...r, emoji: e.target.value }; setRewards(n); }} onBlur={() => saveRewards(rewards)} />
              <input aria-label="Titel" className="option min-w-48 flex-1" value={r.title} maxLength={60} onChange={(e) => { const n = [...rewards]; n[i] = { ...r, title: e.target.value }; setRewards(n); }} onBlur={() => saveRewards(rewards)} />
              <label className="flex items-center gap-1">Prijs <input aria-label="Prijs in munten" className="option w-24" type="number" min={1} max={9999} value={r.price} onChange={(e) => { const n = [...rewards]; n[i] = { ...r, price: Math.max(1, Math.min(9999, Number(e.target.value) || 1)) }; setRewards(n); }} onBlur={() => saveRewards(rewards)} /></label>
              <select aria-label="Soort" className="option" value={r.type} onChange={(e) => { const n = [...rewards]; n[i] = { ...r, type: e.target.value as RewardItem['type'] }; saveRewards(n); }}><option value="digitaal">digitaal</option><option value="echt">echt</option></select>
              <select aria-label="Voor wie" className="option" value={r.childIds === 'all' ? 'all' : r.childIds[0]} onChange={(e) => { const n = [...rewards]; n[i] = { ...r, childIds: e.target.value === 'all' ? 'all' : [e.target.value] }; saveRewards(n); }}>
                <option value="all">alle kinderen</option>{profiles.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <label className="flex items-center gap-1"><input type="checkbox" className="h-6 w-6" checked={r.active} onChange={(e) => { const n = [...rewards]; n[i] = { ...r, active: e.target.checked }; saveRewards(n); }} /> actief</label>
              <button className="btn btn-ghost" aria-label={`Verwijder ${r.title}`} onClick={() => saveRewards(rewards.filter((x) => x.id !== r.id))}><Trash2 aria-hidden /></button>
            </li>
          ))}
        </ul>
        <button className="btn btn-soft mt-3" onClick={() => saveRewards([...rewards, { id: uid(), title: 'Nieuwe beloning', emoji: '🎁', price: 50, type: 'echt', active: true, childIds: child ? [child.id] : 'all' }])}>Beloning toevoegen</button>
      </section>
    </div>
  );
}

function ProfileAdmin({ child }: { child: ChildProfile }) {
  const { reloadProfiles, selectChild, go, child: active } = useApp();
  const [p, setP] = useState(child);
  const [msg, setMsg] = useState('');
  useEffect(() => setP(child), [child]);
  const save = async () => {
    if (!p.name.trim()) return setMsg('Vul een naam of bijnaam in.');
    if (!Number.isInteger(p.age) || p.age < MIN_AGE || p.age > MAX_AGE) return setMsg(`Kies een leeftijd tussen ${MIN_AGE} en ${MAX_AGE}.`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(p.programStart) || isNaN(new Date(p.programStart).getTime())) return setMsg('Kies een geldige startdatum.');
    await repo.saveProfile({ ...p, name: p.name.trim() });
    await reloadProfiles();
    setMsg('Bewaard.');
  };
  const weekNow = childWeek(p);
  return (
    <div className="grid gap-4">
      <section className="card grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1"><span className="font-bold">Naam of bijnaam</span><input className="option" value={p.name} maxLength={20} onChange={(e) => setP({ ...p, name: e.target.value })} /></label>
        <label className="grid gap-1"><span className="font-bold">Leeftijd</span><input className="option" type="number" min={MIN_AGE} max={MAX_AGE} value={p.age} onChange={(e) => setP({ ...p, age: Number(e.target.value) })} /></label>
        <label className="grid gap-1"><span className="font-bold">Leerjaar</span>
          <select className="option" value={p.grade} onChange={(e) => setP({ ...p, grade: Number(e.target.value) as Grade })}>{GRADES.map((g) => <option key={g} value={g}>{gradeLabel(g)}</option>)}</select>
          <span className="text-sm">Bij een wissel blijven alle vorige resultaten bewaard.</span>
        </label>
        <label className="grid gap-1"><span className="font-bold">Wereld</span>
          <select className="option" value={p.theme} onChange={(e) => setP({ ...p, theme: e.target.value as ThemeId })}>{THEMES.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
        </label>
        <label className="grid gap-1"><span className="font-bold">Oefentijd per dag (minuten)</span><input className="option" type="number" min={5} max={60} step={5} value={p.dailyMinutesGoal} onChange={(e) => setP({ ...p, dailyMinutesGoal: Number(e.target.value) })} /></label>
        <label className="grid gap-1"><span className="font-bold">Leerweken volgen</span>
          <select className="option" value={p.weekMode ?? 'schooljaar'} onChange={(e) => setP({ ...p, weekMode: e.target.value as 'schooljaar' | 'eigen' })}>
            <option value="schooljaar">Het echte schooljaar (vanaf 1 september)</option>
            <option value="eigen">Eigen tempo vanaf een startdatum</option>
          </select>
          <span className="text-sm">Nu: leerweek {weekNow}. Afgewerkte lessen blijven altijd bewaard; eerdere weken kan je kind herhalen.</span>
        </label>
        {p.weekMode === 'eigen' && <label className="grid gap-1"><span className="font-bold">Startdatum programma</span><input className="option" type="date" value={p.programStart} onChange={(e) => setP({ ...p, programStart: e.target.value })} /><span className="text-sm">Het programma kan op elke datum starten.</span></label>}
        <label className="grid gap-1"><span className="font-bold">Standaard oefenstand</span>
          <select className="option" value={p.practiceMode} onChange={(e) => setP({ ...p, practiceMode: e.target.value as ChildProfile['practiceMode'] })}>
            <option value="rustig">Rustig (4 vragen, tip zichtbaar)</option><option value="normaal">Normaal</option><option value="uitdaging">Extra uitdaging</option>
          </select>
          <span className="text-sm">Het kind kan dit bij elke les zelf aanpassen.</span>
        </label>
        <label className="flex items-center gap-3"><input type="checkbox" className="h-6 w-6" checked={p.arabicEnabled} onChange={(e) => setP({ ...p, arabicEnabled: e.target.checked })} /> Arabisch en islamitische inhoud tonen</label>
        <p className="-mt-1 text-sm">Arabische letters, Koranvoorbereiding, soera’s, verhalen en waarden. Staat dit uit, dan ziet je kind er niets van (geen tegel, lessen, spelletjes of opdrachten). De voortgang blijft bewaard voor als je het later weer aanzet. Enkel ouders kunnen dit wijzigen.</p>
        <label className="grid gap-1"><span className="font-bold">Levensbeschouwelijk vak op school</span>
          <select className="option" value={p.schoolCourse ?? 'onbekend'} onChange={(e) => setP({ ...p, schoolCourse: e.target.value as CourseChoice })}>
            {(['onbekend', ...SCHOOL_COURSES.map((c) => c.id), 'vrijstelling'] as CourseChoice[]).map((c) => <option key={c} value={c}>{CHOICE_LABEL[c]}</option>)}
          </select>
          <span className="text-sm">Bepaalt welke kaartjes je kind ziet bij "Samen leven en geloven". Dit blijft enkel op dit toestel en wordt nooit gesynchroniseerd of naar AI gestuurd. Islamitische kaartjes volgen de schakelaar Arabisch hierboven.</span>
        </label>
        <label className="grid gap-1"><span className="font-bold">Arabisch niveau</span>
          <select className="option" value={p.arabicLevel} onChange={(e) => setP({ ...p, arabicLevel: Number(e.target.value) })}>{ARABIC_LEVELS.map((l) => <option key={l.level} value={l.level}>Niveau {l.level + 1}: {l.title}</option>)}</select>
        </label>
      </section>
      <section className="card">
        <h3 className="text-xl font-bold">Weekplanning</h3>
        <p className="text-sm">Kies op welke dagen het kind lessen krijgt en wanneer Arabisch gepland staat. Het blijft een voorstel: het kind mag altijd een andere les kiezen.</p>
        {([['lessonDays', 'Lesdagen', [0, 1, 3, 4]], ['arabicDays', 'Arabisch', [2, 5]]] as const).map(([key, label, def]) => {
          const cur: number[] = p.plan?.[key] ?? [...def];
          return (
            <fieldset key={key} className="mt-2">
              <legend className="font-bold">{label}</legend>
              <div className="flex flex-wrap gap-2">
                {DAY_LABELS.map((d, i) => (
                  <button key={d} type="button" className="option !min-h-10" aria-pressed={cur.includes(i)} onClick={() => {
                    const next = cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i].sort();
                    const base = p.plan ?? { lessonDays: [0, 1, 3, 4], arabicDays: [2, 5] };
                    setP({ ...p, plan: { ...base, [key]: next } });
                  }}>{d.slice(0, 2)}</button>
                ))}
              </div>
            </fieldset>
          );
        })}
      </section>
      <SchoolDaysEditor value={p.schoolDays ?? []} onChange={(schoolDays) => setP({ ...p, schoolDays })} />
      {p.weekMode === 'eigen' && <section className="card">
        <h3 className="text-xl font-bold">Vakantie en rust</h3>
        <p className="text-sm">Pauzeer kalenderweken (bv. vakanties). Het programma schuift dan op, zonder achterstand.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button className="btn btn-soft" onClick={() => {
            const cal = calendarWeekSince(p.programStart);
            if (!p.pausedWeeks.includes(cal)) setP({ ...p, pausedWeeks: [...p.pausedWeeks, cal] });
          }}>Deze kalenderweek pauzeren</button>
          {p.pausedWeeks.map((w) => <button key={w} className="option !min-h-10" onClick={() => setP({ ...p, pausedWeeks: p.pausedWeeks.filter((x) => x !== w) })} aria-label={`Pauze kalenderweek ${w} opheffen`}>Week {w} ✕</button>)}
        </div>
      </section>}
      <section className="card">
        <h3 className="text-xl font-bold">Toegankelijkheid</h3>
        {([['largeText', 'Grote tekst'], ['highContrast', 'Hoog contrast'], ['darkMode', 'Donkere modus'], ['reducedMotion', 'Minder animaties'], ['simpleScreens', 'Eenvoudige schermen'], ['readAloud', 'Voorlezen']] as const).map(([k, l]) => (
          <label key={k} className="flex min-h-12 cursor-pointer items-center gap-3"><input type="checkbox" className="h-6 w-6" checked={!!p.a11y[k]} onChange={(e) => setP({ ...p, a11y: { ...p.a11y, [k]: e.target.checked } })} /> {l}</label>
        ))}
      </section>
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn" onClick={save}>Bewaren</button>
        <span role="status">{msg}</span>
        <span className="flex-1" />
        <button className="btn btn-ghost" onClick={async () => {
          if (!confirm(`Alle gegevens van ${child.name} definitief verwijderen? Maak eerst een back-up als je twijfelt.`)) return;
          await repo.deleteChild(child.id);
          const { deleteChildCloud } = await import('../ai/cloud');
          const cloud = await deleteChildCloud(child.id);
          if (cloud === 'geen-ouder') alert('Op dit toestel is het profiel gewist. Wis het ook in de cloud: open de app op de ouder-gsm › Ouder op gsm › Dit kind uit de cloud wissen.');
          if (cloud === 'fout') alert('Op dit toestel is het profiel gewist. Wissen in de cloud lukte nu niet: probeer later opnieuw via de ouder-gsm.');
          if (active?.id === child.id) selectChild(null);
          await reloadProfiles();
          go({ name: 'parent' });
        }}><Trash2 aria-hidden /> Profiel en gegevens verwijderen</button>
      </div>
    </div>
  );
}

function DataAdmin() {
  const { reloadProfiles, selectChild, go } = useApp();
  const [msg, setMsg] = useState('');
  const [pin, setPin] = useState('');
  return (
    <div className="grid gap-4">
      <section className="card grid gap-3">
        <h2 className="text-xl font-bold">Back-up en herstel</h2>
        <p>Een back-up is een bestand met alle profielen en resultaten. Bewaar het op een veilige plek; het bevat de voornamen en leerresultaten van je kinderen.</p>
        <div className="flex flex-wrap gap-2">
          <button className="btn" onClick={async () => { download(`leeravontuur-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(await repo.exportBackup(), null, 1), 'application/json'); setMsg('Back-up gedownload.'); }}><Download aria-hidden /> Back-up maken</button>
          <label className="btn btn-soft cursor-pointer"><Upload aria-hidden /> Back-up herstellen
            <input type="file" accept="application/json,.json" className="sr-only" onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                if (f.size > 20_000_000) throw new Error('Bestand is te groot.');
                const data = JSON.parse(await f.text());
                if (!repo.validateBackup(data)) throw new Error('Dit is geen geldige back-up.');
                const replace = confirm('Bestaande gegevens VERVANGEN door de back-up? Kies Annuleren om samen te voegen.');
                await repo.restoreBackup(data, replace ? 'vervangen' : 'samenvoegen');
                await reloadProfiles();
                setMsg('Back-up hersteld.');
              } catch (err) {
                setMsg(`Herstellen lukte niet: ${(err as Error).message}`);
              }
              e.target.value = '';
            }} />
          </label>
        </div>
        <p role="status" className="font-bold">{msg}</p>
      </section>
      <section className="card grid gap-2">
        <h2 className="text-xl font-bold">Pincode wijzigen</h2>
        <div className="flex flex-wrap gap-2">
          <input className="option w-40 text-center" type="password" inputMode="numeric" maxLength={6} aria-label="Nieuwe pincode" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
          <button className="btn btn-soft" onClick={async () => {
            if (!isValidPin(pin)) { setMsg('Kies 4 tot 6 cijfers, niet allemaal hetzelfde en niet 1234.'); return; }
            const h = await hashPin(pin); const p = await repo.getParent();
            await repo.saveParent({ ...p, pinHash: h.hash, pinSalt: h.salt, pinIterations: h.iterations, failedAttempts: 0 });
            setPin(''); setMsg('Pincode gewijzigd.');
          }}>Opslaan</button>
        </div>
        <SecurityNote />
      </section>
      <section className="card grid gap-2">
        <h2 className="text-xl font-bold">Privacy</h2>
        <ul className="list-disc pl-6">
          <li>Zonder koppeling blijft alles op dit toestel en stuurt de app geen kindgegevens naar het internet.</li>
          <li>Koppel je toestellen (tab “Gezin & apparaten”), dan gaan enkel de gegevens die daar staan naar jullie afgeschermde gezinsruimte (Supabase, Frankfurt). Volledige voortgang en schoolrapporten elk enkel als je dat zelf aanzet. Foto's, stemopnames, gesprekken, de pincode en het levensbeschouwelijk vak nooit.</li>
          <li>De online AI-coach staat uit en het budget op € 0 tot jij iets anders kiest (maximum € 2 per maand).</li>
          <li>Geen advertenties, tracking, ranglijsten of sociale functies.</li>
          <li>We vragen enkel een voornaam of bijnaam, leeftijd en leerjaar.</li>
          <li>Voorlezen gebruikt de spraakfunctie van je toestel. Afhankelijk van het toestel kan die spraak via de dienst van de fabrikant lopen; zet "Voorlezen" uit als je dat niet wil.</li>
        </ul>
        <button className="btn btn-ghost w-fit" onClick={async () => {
          if (!confirm('ALLE profielen, resultaten, beloningen en de pincode definitief wissen?')) return;
          await repo.deleteEverything(); selectChild(null); await reloadProfiles(); go({ name: 'pick' });
        }}><Trash2 aria-hidden /> Alle gegevens wissen</button>
      </section>
    </div>
  );
}
