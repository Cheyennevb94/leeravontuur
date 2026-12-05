import { ArabicReview } from './ArabicReview';
import { useEffect, useMemo, useState } from 'react';
import { Download, FileText, Printer, Trash2, Upload } from 'lucide-react';
import { useApp } from '../app/AppContext';
import * as repo from '../db/repo';
import type { Attempt, ChildProfile, Grade, LedgerEntry, LessonResult, RewardItem, RewardRequest, ThemeId } from '../domain/types';
import { totals, levelForXp } from '../domain/gamification';
import { difficultGoals, goalStats, dueReviews } from '../domain/adaptive';
import { goalLabel } from '../content/goals';
import { THEMES } from '../themes/themes';
import { ARABIC_LEVELS } from '../content/arabicData';
import { calendarWeekSince, currentWeek, WEEKS } from '../content/program';
import { Avatar, Page, TopBar } from '../components/ui';
import { SecurityNote } from './ParentGate';
import { hashPin, isValidPin } from '../domain/pin';
import { uid } from '../domain/rng';

type Tab = 'overzicht' | 'beloningen' | 'profielen' | 'arabisch' | 'gegevens';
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

export function ParentDashboard() {
  const { go, profiles, child, parentUnlocked } = useApp();
  const [tab, setTab] = useState<Tab>('overzicht');
  const [sel, setSel] = useState<string | null>(child?.id ?? profiles[0]?.id ?? null);
  useEffect(() => { if (!parentUnlocked) go({ name: 'parentGate', next: 'parent' }); }, [parentUnlocked]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!parentUnlocked) return null;
  const selected = profiles.find((p) => p.id === sel) ?? null;

  return (
    <>
      <TopBar title="Ouderdashboard" onBack={() => go(child ? { name: 'home' } : { name: 'pick' })} />
      <Page wide>
        <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Onderdelen">
          {(['overzicht', 'beloningen', 'profielen', 'arabisch', 'gegevens'] as Tab[]).map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} className={`btn ${tab === t ? '' : 'btn-soft'}`} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>
          ))}
          <button className="btn btn-soft" onClick={() => go({ name: 'print' })}><Printer aria-hidden /> Werkboeken</button>
        </div>
        {profiles.length > 0 && tab !== 'gegevens' && tab !== 'arabisch' && (
          <div className="mb-4 flex flex-wrap gap-2" aria-label="Kind kiezen">
            {profiles.map((p) => (
              <button key={p.id} className="option flex items-center gap-2 !min-h-12" aria-pressed={sel === p.id} onClick={() => setSel(p.id)}><Avatar child={p} size={36} /> {p.name}</button>
            ))}
          </div>
        )}
        {profiles.length === 0 && tab !== 'gegevens' && tab !== 'arabisch' && <p className="card">Nog geen profielen. <button className="btn btn-soft ml-2" onClick={() => go({ name: 'onboarding' })}>Profiel maken</button></p>}
        {tab === 'overzicht' && selected && <Overview child={selected} />}
        {tab === 'beloningen' && <RewardsAdmin child={selected} />}
        {tab === 'profielen' && selected && <ProfileAdmin child={selected} />}
        {tab === 'arabisch' && <ArabicReview />}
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
      setData({ attempts, results, ledger, review: dueReviews(review, new Date().toISOString().slice(0, 10), 999).length });
    })();
  }, [child.id]);
  const since = useMemo(() => new Date(Date.now() - PERIOD_DAYS[period] * 86400000).toISOString(), [period]);
  if (!data) return <p>Laden…</p>;
  const att = data.attempts.filter((a) => a.at >= since);
  const res = data.results.filter((r) => r.at >= since);
  const t = totals(data.ledger);
  const subjects = ['rekenen', 'nederlands', 'wo', 'arabisch'] as const;
  const stats = goalStats(att);
  const hard = difficultGoals(goalStats(data.attempts));
  const minutes = Math.round(res.reduce((s, r) => s + r.seconds, 0) / 60);
  const firstTry = att.filter((a) => a.correct && a.firstTry).length;
  const afterHint = att.filter((a) => a.correct && !a.firstTry).length;
  const wrong = att.filter((a) => !a.correct).length;

  function exportCsv() {
    const rows = [['datum', 'les', 'vak', 'leerdoel', 'vraag', 'juist', 'eerste poging', 'hints', 'pogingen', 'seconden']];
    for (const a of data!.attempts.sort((x, y) => x.at.localeCompare(y.at))) rows.push([a.at, a.lessonId, a.subject, goalLabel(a.goal), a.questionId, a.correct ? 'ja' : 'nee', a.firstTry ? 'ja' : 'nee', String(a.hintsUsed), String(a.tries), String(Math.round(a.ms / 1000))]);
    download(`leeravontuur-${child.name}-resultaten.csv`, '﻿' + rows.map((r) => r.map(csvCell).join(';')).join('\r\n'), 'text/csv;charset=utf-8');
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
        <p className="text-sm">Programmaweek {currentWeek(child.programStart, child.pausedWeeks)} van {WEEKS} · {child.grade}de leerjaar · level {levelForXp(t.xp).level}</p>
        {att.length === 0 && res.length === 0 ? (
          <p className="mt-3">Nog geen oefeningen in deze periode. Er worden geen voorbeeldcijfers getoond: alles hier komt uit echte oefeningen.</p>
        ) : (
          <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div><dt className="text-sm">Lessen</dt><dd className="text-2xl font-bold">{res.length}</dd></div>
            <div><dt className="text-sm">Oefentijd</dt><dd className="text-2xl font-bold">{minutes} min</dd></div>
            <div><dt className="text-sm">In één keer juist</dt><dd className="text-2xl font-bold">{firstTry}</dd></div>
            <div><dt className="text-sm">Juist na hint</dt><dd className="text-2xl font-bold">{afterHint}</dd></div>
            <div><dt className="text-sm">Nog niet juist</dt><dd className="text-2xl font-bold">{wrong}</dd></div>
            <div><dt className="text-sm">XP totaal</dt><dd className="text-2xl font-bold">{t.xp}</dd></div>
            <div><dt className="text-sm">Munten</dt><dd className="text-2xl font-bold">{t.coins}</dd></div>
            <div><dt className="text-sm">Klaar voor herhaling</dt><dd className="text-2xl font-bold">{data.review}</dd></div>
          </dl>
        )}
      </section>
      <section className="card">
        <h3 className="text-xl font-bold">Per vak</h3>
        <table className="mt-2 w-full text-left">
          <thead><tr><th>Vak</th><th>Pogingen</th><th>1e poging juist</th><th>Na hint</th><th>Niet juist</th></tr></thead>
          <tbody>
            {subjects.map((s) => {
              const a = att.filter((x) => x.subject === s);
              return <tr key={s}><td>{s === 'wo' ? 'Wereldoriëntatie' : s[0].toUpperCase() + s.slice(1)}</td><td>{a.length}</td><td>{a.length ? `${Math.round((a.filter((x) => x.correct && x.firstTry).length / a.length) * 100)}%` : '–'}</td><td>{a.filter((x) => x.correct && !x.firstTry).length}</td><td>{a.filter((x) => !x.correct).length}</td></tr>;
            })}
          </tbody>
        </table>
      </section>
      <section className="card">
        <h3 className="text-xl font-bold">Per leerdoel</h3>
        {stats.length === 0 ? <p>Nog geen gegevens.</p> : (
          <ul className="mt-2 grid gap-1">
            {stats.sort((a, b) => a.goal.localeCompare(b.goal)).map((s) => <li key={s.goal}>{goalLabel(s.goal)}: {s.firstTry}/{s.attempts} in één keer juist, {s.afterHint} na hint</li>)}
          </ul>
        )}
      </section>
      <section className="card">
        <h3 className="text-xl font-bold">Moeilijke onderwerpen en aanbevolen herhaling</h3>
        <p className="text-sm">Gebaseerd op minstens 4 pogingen per leerdoel. Dit is geen diagnose, enkel een signaal over oefeningen in de app.</p>
        {hard.length === 0 ? <p className="mt-2">Geen onderwerpen die opvallen.</p> : (
          <ul className="mt-2 grid gap-1">{hard.map((h) => <li key={h.goal}>{goalLabel(h.goal)}: {Math.round((h.firstTry / h.attempts) * 100)}% in één keer juist. Herhaal dit rustig, in kleine stappen.</li>)}</ul>
        )}
      </section>
      <section className="card">
        <h3 className="text-xl font-bold">XP- en muntenhistoriek</h3>
        <ul className="mt-2 grid max-h-72 gap-1 overflow-auto">
          {data.ledger.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 100).map((e) => <li key={e.id}>{new Date(e.at).toLocaleDateString('nl-BE')}: {e.amount > 0 ? '+' : ''}{e.amount} {e.kind === 'xp' ? 'XP' : 'munten'} · {e.reason}</li>)}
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
    if (!Number.isInteger(p.age) || p.age < 5 || p.age > 12) return setMsg('Kies een leeftijd tussen 5 en 12.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(p.programStart) || isNaN(new Date(p.programStart).getTime())) return setMsg('Kies een geldige startdatum.');
    await repo.saveProfile({ ...p, name: p.name.trim() });
    await reloadProfiles();
    setMsg('Bewaard.');
  };
  const weekNow = currentWeek(p.programStart, p.pausedWeeks);
  return (
    <div className="grid gap-4">
      <section className="card grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1"><span className="font-bold">Naam of bijnaam</span><input className="option" value={p.name} maxLength={20} onChange={(e) => setP({ ...p, name: e.target.value })} /></label>
        <label className="grid gap-1"><span className="font-bold">Leeftijd</span><input className="option" type="number" min={5} max={12} value={p.age} onChange={(e) => setP({ ...p, age: Number(e.target.value) })} /></label>
        <label className="grid gap-1"><span className="font-bold">Leerjaar</span>
          <select className="option" value={p.grade} onChange={(e) => setP({ ...p, grade: Number(e.target.value) as Grade })}><option value={2}>2de leerjaar</option><option value={3}>3de leerjaar</option></select>
          <span className="text-sm">Bij een wissel blijven alle vorige resultaten bewaard.</span>
        </label>
        <label className="grid gap-1"><span className="font-bold">Wereld</span>
          <select className="option" value={p.theme} onChange={(e) => setP({ ...p, theme: e.target.value as ThemeId })}>{THEMES.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
        </label>
        <label className="grid gap-1"><span className="font-bold">Oefentijd per dag (minuten)</span><input className="option" type="number" min={5} max={60} step={5} value={p.dailyMinutesGoal} onChange={(e) => setP({ ...p, dailyMinutesGoal: Number(e.target.value) })} /></label>
        <label className="grid gap-1"><span className="font-bold">Startdatum programma</span><input className="option" type="date" value={p.programStart} onChange={(e) => setP({ ...p, programStart: e.target.value })} /><span className="text-sm">Het programma kan op elke datum starten. Nu: week {weekNow}.</span></label>
        <label className="flex items-center gap-3"><input type="checkbox" className="h-6 w-6" checked={p.arabicEnabled} onChange={(e) => setP({ ...p, arabicEnabled: e.target.checked })} /> Arabisch tonen</label>
        <label className="grid gap-1"><span className="font-bold">Arabisch niveau</span>
          <select className="option" value={p.arabicLevel} onChange={(e) => setP({ ...p, arabicLevel: Number(e.target.value) })}>{ARABIC_LEVELS.map((l) => <option key={l.level} value={l.level}>Niveau {l.level + 1}: {l.title}</option>)}</select>
        </label>
      </section>
      <section className="card">
        <h3 className="text-xl font-bold">Vakantie en rust</h3>
        <p className="text-sm">Pauzeer kalenderweken (bv. vakanties). Het programma schuift dan op, zonder achterstand.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button className="btn btn-soft" onClick={() => {
            const cal = calendarWeekSince(p.programStart);
            if (!p.pausedWeeks.includes(cal)) setP({ ...p, pausedWeeks: [...p.pausedWeeks, cal] });
          }}>Deze kalenderweek pauzeren</button>
          {p.pausedWeeks.map((w) => <button key={w} className="option !min-h-10" onClick={() => setP({ ...p, pausedWeeks: p.pausedWeeks.filter((x) => x !== w) })} aria-label={`Pauze kalenderweek ${w} opheffen`}>Week {w} ✕</button>)}
        </div>
      </section>
      <section className="card">
        <h3 className="text-xl font-bold">Toegankelijkheid</h3>
        {([['largeText', 'Grote tekst'], ['highContrast', 'Hoog contrast'], ['reducedMotion', 'Minder animaties'], ['simpleScreens', 'Eenvoudige schermen'], ['readAloud', 'Voorlezen']] as const).map(([k, l]) => (
          <label key={k} className="flex items-center gap-3"><input type="checkbox" className="h-6 w-6" checked={p.a11y[k]} onChange={(e) => setP({ ...p, a11y: { ...p.a11y, [k]: e.target.checked } })} /> {l}</label>
        ))}
      </section>
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn" onClick={save}>Bewaren</button>
        <span role="status">{msg}</span>
        <span className="flex-1" />
        <button className="btn btn-ghost" onClick={async () => {
          if (!confirm(`Alle gegevens van ${child.name} definitief verwijderen? Maak eerst een back-up als je twijfelt.`)) return;
          await repo.deleteChild(child.id);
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
          <li>Alles blijft op dit toestel. De app stuurt geen kindgegevens naar het internet.</li>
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
