// "Ouder op gsm": de ouder meldt zich aan met e-mail, ziet de samenvatting per
// kind en voegt woordenlijsten, toetsen en huiswerk toe. Alles via Supabase
// met RLS per gezin; niets van de tablet wordt hier lokaal bewaard (behalve
// als de ouder op de gsm zelf "voortgang synchroniseren" aanzet).
// Audit 8/12: gezin, koppelen en apparaten via FamilyDevices (zelfde als op de tablet).
import { deleteChildCloud } from '../../ai/cloud';
import { useEffect, useState } from 'react';
import { useApp } from '../../app/AppContext';
import { Page, TopBar } from '../../components/ui';
import { cloudConfigured, cloudStatus, type CloudStatus } from '../../ai/cloud';
import type { LearningSummary } from '../../sync/sync';
import { remoteAddHomework, remoteArabic, remoteSetArabic, remoteChildren, remoteDeleteList, remoteLists, remoteSaveList, remoteSaveTest, remoteSummary, remoteTests } from '../../sync/sync';
import type { HwSummary } from '../../homework/hwStats';
import type { HwSubject, PlannedTest, WordList } from '../../homework/types';
import { FamilyAiCloud, HwSummaryView, SUBJECT_NAMES, TestForm, WordListForm } from './ParentHw';
import FamilyDevices from '../family/FamilyDevices';
import { gradeOrdinal } from '../../domain/grades';

export function RemoteParent() {
  const { go } = useApp();
  const [st, setSt] = useState<CloudStatus | null>(null);
  const [kids, setKids] = useState<{ id: string; display_name: string; grade: number }[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const refresh = async () => {
    const s = await cloudStatus();
    setSt(s);
    if (s.signedIn && (location.search || location.hash)) history.replaceState(null, '', '/'); // aanmeldgegevens uit de adresbalk
    if (s.role === 'ouder') { const k = await remoteChildren(); setKids(k); setSel((x) => x ?? k[0]?.id ?? null); }
  };
  useEffect(() => { refresh(); const t = setInterval(refresh, 30000); return () => clearInterval(t); }, []);

  return (
    <Page>
      <TopBar title="Ouder op gsm" onBack={() => go({ name: 'pick' })} />
      <div className="grid gap-4">
        {!cloudConfigured() && <p className="card">Deze versie draait zonder cloud. Koppelen met de gsm kan pas als de app met een eigen Supabase-project gebouwd is.</p>}
        {cloudConfigured() && <FamilyDevices phone onStatus={(s) => { if (s.role !== st?.role || s.signedIn !== st?.signedIn) refresh(); }} />}
        {st?.role === 'ouder' && kids.length > 0 && (
          <>
            <section className="card grid gap-2" aria-labelledby="per-kind">
              <h2 id="per-kind" className="display text-2xl">Per kind beheren</h2>
              <p className="text-sm">Je hebt {kids.length === 1 ? 'één kind' : `${kids.length} kinderen`} in je gezin. Kies een kind: daaronder zie je de samenvatting en voeg je woordenlijsten, toetsen en huiswerk toe voor dat kind.</p>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Kind kiezen">
                {kids.map((k) => <button key={k.id} className="option !min-h-12" aria-pressed={sel === k.id} onClick={() => setSel(k.id)}>{k.display_name} ({gradeOrdinal(k.grade)} lj.)</button>)}
              </div>
            </section>
            {sel && <h2 className="display text-2xl">Voor {kids.find((k) => k.id === sel)?.display_name}</h2>}
            {sel && <RemoteChild key={sel} childId={sel} />}
            <p className="card text-sm"><b>Schoolrapport toevoegen?</b> Dat doe je op het toestel van je kind (bv. de tablet): tik op “Voor ouders”, geef de pincode in en kies “Schoolrapport toevoegen”. Rapporten blijven op dat toestel, tenzij je daar uitdrukkelijk “Ook schoolrapporten synchroniseren” aanzet (zonder godsdienst/zedenleer en zonder de opmerking van de leerkracht).</p>
            {sel && (
              <details className="card">
                <summary className="cursor-pointer font-bold">Dit kind uit de cloud wissen</summary>
                <p className="text-sm">Wist alle cloudgegevens van {kids.find((k) => k.id === sel)?.display_name}: voortgang, XP, munten en woordenlijsten. Wat lokaal op de tablet staat, blijft daar staan tot je het ook daar wist. Dit kan niet ongedaan gemaakt worden.</p>
                <button className="btn btn-ghost mt-2" onClick={async () => {
                  const name = kids.find((k) => k.id === sel)?.display_name ?? 'dit kind';
                  if (!confirm(`Alle cloudgegevens van ${name} definitief wissen?`)) return;
                  const r = await deleteChildCloud(sel);
                  if (r !== 'gewist') { alert('Wissen lukte niet. Probeer later opnieuw.'); return; }
                  const k = await remoteChildren(); setKids(k); setSel(k[0]?.id ?? null);
                }}>Wis in de cloud</button>
              </details>
            )}
          </>
        )}
        {st?.role === 'ouder' && <FamilyAiCloud />}
      </div>
    </Page>
  );
}

function RemoteChild({ childId }: { childId: string }) {
  const [sum, setSum] = useState<{ payload: HwSummary & { learning?: LearningSummary }; updated_at: string } | null>(null);
  const [lists, setLists] = useState<WordList[]>([]);
  const [tests, setTests] = useState<PlannedTest[]>([]);
  const [hw, setHw] = useState({ title: '', subject: 'nederlands' as HwSubject, body: '' });
  const [msg, setMsg] = useState('');
  const load = async () => {
    setSum(await remoteSummary(childId));
    setLists(await remoteLists(childId));
    setTests(await remoteTests(childId));
  };
  useEffect(() => { load(); }, [childId]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="grid gap-4">
      <ArabicSwitch childId={childId} />
      {sum ? <><p className="text-sm">Laatste update van de tablet: {new Date(sum.updated_at).toLocaleString('nl-BE')}</p>{sum.payload.learning && <LearningView l={sum.payload.learning} />}<HwSummaryView s={sum.payload} /></> : <p className="card">Nog geen samenvatting. Ze komt na de eerste synchronisatie van de tablet.</p>}
      <section className="card grid gap-3">
        <h2 className="display text-2xl">Woordenlijst toevoegen</h2>
        <WordListForm childId={childId} onSave={async (l) => { await remoteSaveList({ ...l, source: 'gsm' }); load(); }} />
        {lists.length > 0 && <ul className="grid gap-2">{lists.map((l) => (
          <li key={l.id} className="flex items-center gap-2 rounded-xl border-2 p-2"><span className="flex-1">{l.title} · {l.week} · {l.words.length} woorden</span><button className="btn btn-ghost !min-h-10" onClick={async () => { await remoteDeleteList(l.id); load(); }}>Verwijder</button></li>
        ))}</ul>}
      </section>
      <section className="card grid gap-3">
        <h2 className="display text-2xl">Toets plannen</h2>
        <TestForm childId={childId} lists={lists} onSave={async (t) => { await remoteSaveTest(t); load(); }} />
        {tests.length > 0 && <ul className="list-disc pl-5">{tests.map((t) => <li key={t.id}>{t.title} · {SUBJECT_NAMES[t.subject]} · {new Date(t.date).toLocaleDateString('nl-BE')}</li>)}</ul>}
      </section>
      <section className="card grid gap-3">
        <h2 className="display text-2xl">Huiswerk doorsturen</h2>
        <p className="text-sm">Typ of plak de opdracht. Gebruik geen namen of schoolgegevens. Op de tablet verschijnt het onder “Praat met mijn coach”.</p>
        <input className="rounded-xl border-2 p-3" placeholder="Titel, bv. Rekenen blz. 34" value={hw.title} onChange={(e) => setHw({ ...hw, title: e.target.value })} />
        <select className="rounded-xl border-2 p-3" value={hw.subject} onChange={(e) => setHw({ ...hw, subject: e.target.value as HwSubject })}>{Object.entries(SUBJECT_NAMES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <textarea className="rounded-xl border-2 p-3" rows={5} value={hw.body} onChange={(e) => setHw({ ...hw, body: e.target.value })} placeholder={'12 + 9 =\n35 - 8 ='} />
        <button className="btn" onClick={async () => { try { if (!hw.title.trim() || !hw.body.trim()) throw new Error('Vul een titel en de opdracht in.'); await remoteAddHomework(childId, hw.title, hw.subject, hw.body); setHw({ ...hw, title: '', body: '' }); setMsg('Doorgestuurd. De tablet haalt het op bij de volgende synchronisatie.'); } catch (e) { setMsg((e as Error).message); } }}>Doorsturen naar de tablet</button>
        {msg && <p role="status">{msg}</p>}
      </section>
    </div>
  );
}

const SUBJ_NL: Record<string, string> = { rekenen: 'Rekenen', nederlands: 'Nederlands', wo: 'Wereldoriëntatie', arabisch: 'Arabisch' };
function LearningView({ l }: { l: LearningSummary }) {
  return (
    <section className="card grid gap-1">
      <h3 className="text-xl font-bold">Lessen en beloningen</h3>
      <p>{l.xp} XP · {l.coins} munten · {l.lessonsTotal} lessen in totaal.</p>
      <p>Laatste 7 dagen: {l.lessons7} lessen, {l.minutes7} minuten. Laatste 30 dagen: {l.lessons30} lessen, {l.minutes30} minuten{l.firstTryPct30 !== null ? `, ${l.firstTryPct30}% in één keer juist` : ''}.</p>
      <p>Per vak (30 dagen): {Object.entries(l.perSubject30).map(([k, v]) => `${SUBJ_NL[k] ?? k} ${v}`).join(' · ')}</p>
      <p className="text-sm">Twijfelgevallen van dictees kijk je na op de tablet (Voor ouders › Huiswerk), omdat de foto's van het handschrift op de tablet blijven.</p>
    </section>
  );
}

/** Ouder op gsm: Arabisch en islamitische inhoud aan/uit voor dit kind (zelfde schakelaar als op de tablet). */
function ArabicSwitch({ childId }: { childId: string }) {
  const [on, setOn] = useState<boolean | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => { remoteArabic(childId).then(setOn).catch(() => setOn(null)); }, [childId]);
  if (on === undefined) return null;
  return (
    <section className="card grid gap-2" aria-labelledby={`ar-${childId}`}>
      <h2 id={`ar-${childId}`} className="display text-2xl">Arabisch en islamitische inhoud</h2>
      {on === null ? (
        <p className="text-sm">Nog niet beschikbaar. Zet op de tablet eerst <b>Voortgang synchroniseren op dit toestel</b> aan (Voor ouders › Gezin & apparaten) en open daarna deze pagina opnieuw.</p>
      ) : (
        <>
          <label className="flex items-center gap-3 text-lg">
            <input type="checkbox" className="h-7 w-7" checked={on} disabled={busy} onChange={async (e) => {
              const v = e.target.checked; setBusy(true); setMsg('');
              try { await remoteSetArabic(childId, v); setOn(v); setMsg(v ? 'Aangezet. De tablet neemt dit over zodra de app daar opnieuw geopend wordt.' : 'Uitgezet. De tablet neemt dit over zodra de app daar opnieuw geopend wordt. De voortgang blijft bewaard.'); }
              catch (err) { setMsg(err instanceof Error ? err.message : 'Opslaan lukte niet.'); }
              finally { setBusy(false); }
            }} />
            Arabisch en islamitische inhoud tonen
          </label>
          <p className="text-sm">Arabische letters, Koranvoorbereiding, soera’s, verhalen en waarden. Staat dit uit, dan ziet je kind er niets van. Niet elk gezin wil dit; jij kiest.</p>
        </>
      )}
      {msg && <p role="status">{msg}</p>}
    </section>
  );
}
