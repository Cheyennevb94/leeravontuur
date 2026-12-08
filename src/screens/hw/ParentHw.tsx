// Ouderdelen voor 4.0: huiswerkoverzicht, woordenlijsten, toetsen, AI & privacy
// en koppelen met de gsm. Gedeeld tussen de tablet (ouderdashboard) en de gsm.
import { QrCode } from '../InstallCenter';
import { PREP_TOPICS } from '../../homework/testPrep';
import { DevicesPanel, inRecovery, ParentAuth, SetPassword, SyncPanel } from '../family/FamilyCenter';
import { useEffect, useState } from 'react';
import { Camera, Cloud, Link2, ShieldCheck, Trash2 } from 'lucide-react';
import type { ChildProfile } from '../../domain/types';
import { CATEGORIES, type SpellingCategory } from '../../spelling/spelling';
import { childSummary, type HwSummary } from '../../homework/hwStats';
import { localUsageRows, deleteAllPhotos, deleteHw, isoWeek, listHw, newWordList, putHw, cleanWords } from '../../homework/hwRepo';
import { useHwSettings } from '../../homework/useHwSettings';
import type { DictationResult, HwSubject, PlannedTest, WordList } from '../../homework/types';
import { DictationCheck } from './Dictation';
import { isOpen } from '../../dictation/judge';
import { cloudConfigured, cloudStatus, cloudUsageRows, ownerBudgetCap, createPairingCode, deleteCloudAccount, familySettings, pairDevice, parentSendCode, parentVerifyCode, saveFamilySettings, signOut, type CloudStatus, type FamilyCloud } from '../../ai/cloud';
import { syncTablet, remoteChildren } from '../../sync/sync';
import { AiControls, CostOverview, type AiValues } from './AiPanel';
import { WhisperSetup } from './WhisperSetup';
import type { UsageRow } from '../../ai/budget';
import { useApp } from '../../app/AppContext';
import { uid } from '../../domain/rng';

export const SUBJECT_NAMES: Record<HwSubject, string> = { rekenen: 'Wiskunde', nederlands: 'Nederlands', wo: 'Wereldoriëntatie', arabisch: 'Arabisch', onbekend: 'Ander vak' };
const eur = (n: number) => n.toLocaleString('nl-BE', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: n < 1 ? 3 : 2 });
const field = 'rounded-xl border-2 p-3 font-normal';

/** Cijfers over huiswerk, dictees, spelling en lezen. */
export function HwSummaryView({ s }: { s: HwSummary }) {
  const tot = s.solo + s.withHelp;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section className="card grid gap-1">
        <h3 className="text-xl font-bold">Huiswerk</h3>
        <p>{s.homework} keer huiswerk gescand of toegevoegd.</p>
        {Object.keys(s.subjects).length > 0 && <p>Vakken: {Object.entries(s.subjects).map(([k, v]) => `${SUBJECT_NAMES[k as HwSubject] ?? k} (${v})`).join(', ')}</p>}
        <p>Hints gevraagd: {s.hints}. Oefeningen zelfstandig: {s.solo}{tot ? ` van ${tot}` : ''}.</p>
        <p>Tijd: coach {s.minutes.coach} min, dictee {s.minutes.dictee} min, lezen {s.minutes.lezen} min.</p>
      </section>
      <section className="card grid gap-1">
        <h3 className="text-xl font-bold">Dictee en spelling</h3>
        <p>{s.dictations} dictees gemaakt{s.dictationScore !== null ? `, ${s.dictationScore}% van de nagekeken woorden juist` : ''}.</p>
        {s.pendingParentChecks > 0 && <p className="font-bold">🔍 {s.pendingParentChecks} woord(en) wachten op jouw controle.</p>}
        <p>{s.masteredWords} woorden goed gekend (3 keer juist op verschillende dagen), {s.dueWords} om vandaag te herhalen.</p>
        {s.difficultWords.length > 0 && <p>Moeilijke woorden: {s.difficultWords.slice(0, 10).map((w) => w.word).join(', ')}</p>}
        {Object.keys(s.categories).length > 0 && <p>Vaakste fouten: {Object.entries(s.categories).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${CATEGORIES[k as SpellingCategory]?.label ?? k} (${v})`).join(', ')}</p>}
      </section>
      <section className="card grid gap-1">
        <h3 className="text-xl font-bold">Lezen</h3>
        <p>{s.reading.sessions} leesbeurten, {s.reading.sentencesReadAloud} zinnen zelf voorgelezen.</p>
        {s.reading.flaggedWords.length > 0 && <p>Misschien moeilijk (niet zeker, spraakherkenning kan zich vergissen): {s.reading.flaggedWords.slice(0, 10).join(', ')}</p>}
      </section>
      <section className="card grid gap-1">
        <h3 className="text-xl font-bold">Planning en advies</h3>
        {s.upcomingTests.length ? <ul className="list-disc pl-5">{s.upcomingTests.map((t, i) => <li key={i}>{t.title}: {new Date(t.date).toLocaleDateString('nl-BE')}</li>)}</ul> : <p>Geen toetsen gepland.</p>}
        {s.recommendations.length > 0 && <ul className="list-disc pl-5">{s.recommendations.map((r, i) => <li key={i}>{r}</li>)}</ul>}
        <p className="text-sm">AI deze maand: {s.ai.calls} vragen, {eur(s.ai.costEur)}.</p>
      </section>
    </div>
  );
}

/** Woordenlijst invoeren (ouder, tablet of gsm). */
export function WordListForm({ childId, onSave, initial }: { childId: string; onSave: (l: WordList) => Promise<void>; initial?: WordList }) {
  const [title, setTitle] = useState(initial?.title ?? `Woorden ${isoWeek()}`);
  const [week, setWeek] = useState(initial?.week ?? isoWeek());
  const [testDate, setTestDate] = useState(initial?.testDate ?? '');
  const [text, setText] = useState(initial ? initial.words.map((w) => (w.sentence ? `${w.text} | ${w.sentence}` : w.text)).join('\n') : '');
  const [msg, setMsg] = useState('');
  async function save() {
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
    const words = cleanWords(lines.map((l) => l.split('|')[0]));
    if (!words.length) { setMsg('Typ minstens één woord.'); return; }
    const base = initial ?? newWordList(childId, title, [], 'manueel');
    const sentences = new Map(lines.map((l) => { const [w, ...rest] = l.split('|'); return [cleanWords([w])[0], rest.join('|').trim()] as const; }));
    const l: WordList = { ...base, title: title.trim().slice(0, 60) || 'Woordenlijst', week, testDate: testDate || undefined, words: words.map((w) => ({ id: base.words.find((x) => x.text === w)?.id ?? uid(), text: w, sentence: sentences.get(w) || undefined })), updatedAt: new Date().toISOString() };
    try { await onSave(l); setMsg('Bewaard.'); if (!initial) setText(''); } catch (e) { setMsg((e as Error).message); }
  }
  return (
    <div className="grid gap-2">
      <label className="grid gap-1 font-bold">Naam<input className={field} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} /></label>
      <div className="grid grid-cols-2 gap-2">
        <label className="grid gap-1 font-bold">Schoolweek<input className={field} value={week} onChange={(e) => setWeek(e.target.value)} pattern="\d{4}-W\d{2}" /></label>
        <label className="grid gap-1 font-bold">Datum dictee<input type="date" className={field} value={testDate} onChange={(e) => setTestDate(e.target.value)} /></label>
      </div>
      <label className="grid gap-1 font-bold">Woorden (één per lijn, eventueel “woord | voorbeeldzin”)
        <textarea className={field} rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder={'fiets\nijs | Ik eet een ijsje.'} />
      </label>
      <button className="btn" onClick={save}>Woordenlijst bewaren</button>
      {msg && <p role="status">{msg}</p>}
    </div>
  );
}

/** Toets plannen. */
/** Leerstof voor een toets kiezen (lokale oefeningen, geen AI nodig). */
export function TopicPicker({ subject, value, onChange, className }: { subject: HwSubject; value?: string; onChange: (v: string | undefined) => void; className: string }) {
  const opts = PREP_TOPICS.filter((x) => x.subject === subject);
  if (!opts.length) return null;
  return (
    <label className="grid gap-1 font-bold">Leerstof (voor de oefeningen)
      <select className={className} value={value ?? ''} onChange={(e) => onChange(e.target.value || undefined)}>
        <option value="">Kies… (tafels haal ik uit de titel)</option>
        {opts.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
      </select>
    </label>
  );
}

export function TestForm({ childId, lists, onSave }: { childId: string; lists: WordList[]; onSave: (t: PlannedTest) => Promise<void> }) {
  const [t, setT] = useState<PlannedTest>({ id: uid(), childId, title: '', subject: 'nederlands', date: '', updatedAt: '' });
  const [msg, setMsg] = useState('');
  async function save() {
    if (!t.title.trim() || !t.date) { setMsg('Vul een naam en een datum in.'); return; }
    try { await onSave({ ...t, title: t.title.trim().slice(0, 80), updatedAt: new Date().toISOString() }); setMsg('Toets bewaard.'); setT({ id: uid(), childId, title: '', subject: 'nederlands', date: '', updatedAt: '' }); } catch (e) { setMsg((e as Error).message); }
  }
  return (
    <div className="grid gap-2">
      <label className="grid gap-1 font-bold">Wat voor toets?<input className={field} value={t.title} onChange={(e) => setT({ ...t, title: e.target.value })} placeholder="Toets tafels van 2 en 5" /></label>
      <div className="grid grid-cols-2 gap-2">
        <label className="grid gap-1 font-bold">Vak<select className={field} value={t.subject} onChange={(e) => setT({ ...t, subject: e.target.value as HwSubject })}>{Object.entries(SUBJECT_NAMES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="grid gap-1 font-bold">Datum<input type="date" className={field} value={t.date} onChange={(e) => setT({ ...t, date: e.target.value })} /></label>
      </div>
      <TopicPicker subject={t.subject} value={t.topic} onChange={(topic) => setT({ ...t, topic })} className={field} />
      {lists.length > 0 && <label className="grid gap-1 font-bold">Woordenlijst (voor een dictee)<select className={field} value={t.wordListId ?? ''} onChange={(e) => setT({ ...t, wordListId: e.target.value || undefined })}><option value="">Geen</option>{lists.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}</select></label>}
      <label className="grid gap-1 font-bold">Notitie<input className={field} value={t.note ?? ''} onChange={(e) => setT({ ...t, note: e.target.value.slice(0, 200) || undefined })} /></label>
      <button className="btn" onClick={save}>Toets bewaren</button>
      {msg && <p role="status">{msg}</p>}
    </div>
  );
}

/** Ouderdashboard op de tablet: tab "Huiswerk". */
export function HomeworkAdmin({ child }: { child: ChildProfile }) {
  const [sum, setSum] = useState<HwSummary | null>(null);
  const [dicts, setDicts] = useState<DictationResult[]>([]);
  const [lists, setLists] = useState<WordList[]>([]);
  const [tests, setTests] = useState<PlannedTest[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  async function load() {
    setSum(await childSummary(child.id));
    setDicts((await listHw('dictations', child.id)).sort((a, b) => b.at.localeCompare(a.at)));
    setLists((await listHw('wordLists', child.id)).sort((a, b) => b.week.localeCompare(a.week)));
    setTests((await listHw('tests', child.id)).sort((a, b) => a.date.localeCompare(b.date)));
  }
  useEffect(() => { load(); }, [child.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const pending = dicts.filter((d) => d.needsParentCheck || d.words.some((w) => isOpen(w.verdict)));
  return (
    <div className="grid gap-4">
      {pending.length > 0 && (
        <section className="card grid gap-2" aria-labelledby="nakijken">
          <h2 id="nakijken" className="display text-2xl">Na te kijken</h2>
          <p>De tablet rekent een woord nooit fout als het handschrift onduidelijk is. Kijk hier zelf naar de foto en beslis.</p>
          {pending.map((d) => open === d.id
            ? <DictationCheck key={d.id} resultId={d.id} embedded onClose={() => { setOpen(null); load(); }} />
            : <button key={d.id} className="btn btn-soft justify-self-start" onClick={() => setOpen(d.id)}>Dictee van {new Date(d.at).toLocaleDateString('nl-BE')}: {d.words.filter((w) => isOpen(w.verdict)).length} twijfelgevallen</button>)}
        </section>
      )}
      {sum && <HwSummaryView s={sum} />}
      <section className="card grid gap-3">
        <h2 className="display text-2xl">Woordenlijsten</h2>
        {lists.length === 0 && <p>Nog geen eigen lijsten. Je kind kan ook een foto maken van de lijst.</p>}
        <ul className="grid gap-2">{lists.map((l) => (
          <li key={l.id} className="flex flex-wrap items-center gap-2 rounded-xl border-2 p-2">
            <span className="flex-1"><b>{l.title}</b> · {l.week}{l.testDate ? ` · dictee ${new Date(l.testDate).toLocaleDateString('nl-BE')}` : ''} · {l.words.length} woorden</span>
            <button className="btn btn-ghost !min-h-10" aria-label={`Verwijder ${l.title}`} onClick={async () => { await deleteHw('wordLists', l.id); load(); }}><Trash2 aria-hidden /></button>
          </li>))}
        </ul>
        <details><summary className="cursor-pointer font-bold">Nieuwe woordenlijst typen</summary><div className="mt-2"><WordListForm childId={child.id} onSave={async (l) => { await putHw('wordLists', l); load(); }} /></div></details>
      </section>
      <section className="card grid gap-3">
        <h2 className="display text-2xl">Geplande toetsen</h2>
        <ul className="grid gap-2">{tests.map((t) => (
          <li key={t.id} className="flex flex-wrap items-center gap-2 rounded-xl border-2 p-2">
            <span className="flex-1"><b>{t.title}</b> · {SUBJECT_NAMES[t.subject]} · {new Date(t.date).toLocaleDateString('nl-BE')}</span>
            <button className="btn btn-ghost !min-h-10" aria-label={`Verwijder ${t.title}`} onClick={async () => { await deleteHw('tests', t.id); load(); }}><Trash2 aria-hidden /></button>
          </li>))}
        </ul>
        <details><summary className="cursor-pointer font-bold">Toets toevoegen</summary><div className="mt-2"><TestForm childId={child.id} lists={lists} onSave={async (t) => { await putHw('tests', t); load(); }} /></div></details>
      </section>
    </div>
  );
}

/** Ouderdashboard op de tablet: tab "AI & privacy". */
export function AiPrivacyAdmin() {
  const { settings, save } = useHwSettings();
  const { profiles } = useApp();
  const [rows, setRows] = useState<UsageRow[]>([]);
  const [msg, setMsg] = useState('');
  useEffect(() => { localUsageRows().then(setRows); }, []);
  const v: AiValues = { aiEnabled: settings.aiConsent, photosToAi: settings.photosToAi, onlineSpeech: settings.onlineSpeech, aiMode: settings.aiMode, monthlyBudgetEur: settings.monthlyBudgetEur, dailyAiLimit: settings.dailyAiLimit };
  const change = (p: Partial<AiValues>) => save({
    ...(p.aiEnabled !== undefined ? { aiConsent: p.aiEnabled, aiConsentAt: p.aiEnabled ? new Date().toISOString() : undefined } : {}),
    ...(p.photosToAi !== undefined ? { photosToAi: p.photosToAi } : {}),
    ...(p.onlineSpeech !== undefined ? { onlineSpeech: p.onlineSpeech } : {}),
    ...(p.aiMode ? { aiMode: p.aiMode } : {}),
    ...(p.monthlyBudgetEur !== undefined ? { monthlyBudgetEur: p.monthlyBudgetEur } : {}),
    ...(p.dailyAiLimit !== undefined ? { dailyAiLimit: p.dailyAiLimit } : {})
  });
  return (
    <div className="grid gap-4">
      <section className="card grid gap-3" aria-labelledby="aititel">
        <h2 id="aititel" className="display flex items-center gap-2 text-2xl"><ShieldCheck aria-hidden /> AI-beheer</h2>
        <p>Zonder jouw toestemming werkt alles op de tablet zelf: tekstherkenning, voorlezen, de rekencoach, dictee en spelling. Je kind ziet altijd dat het met een computerprogramma praat.</p>
        {settings.cloudManaged && <p className="rounded-xl bg-soft p-2">Deze tablet is gekoppeld aan je gezin. Deze instellingen beheer je op je gsm (Ouder op gsm). Hieronder zie je wat nu geldt.</p>}
        <AiControls v={v} onChange={change} readOnly={settings.cloudManaged} />
        {settings.aiConsentAt && <p className="text-sm">Toestemming gegeven op {new Date(settings.aiConsentAt).toLocaleString('nl-BE')}.</p>}
      </section>
      <CostOverview rows={rows} budget={settings.monthlyBudgetEur} childName={(id) => profiles.find((p) => p.id === id)?.name ?? 'Onbekend profiel'} />
      <section className="card grid gap-3">
        <h2 className="display flex items-center gap-2 text-2xl"><Camera aria-hidden /> Foto's en spraak</h2>
        <label className="grid gap-1 font-bold">Huiswerkfoto's bewaren
          <select className={field} value={settings.photoRetentionDays} onChange={(e) => save({ photoRetentionDays: Number(e.target.value) })}>
            <option value={0}>Meteen wissen na het herkennen</option><option value={1}>1 dag</option><option value={3}>3 dagen</option><option value={7}>7 dagen</option><option value={14}>14 dagen</option>
          </select>
        </label>
        <p className="text-sm">De herkende tekst blijft bewaard, de foto zelf niet. Stemopnames worden nooit bewaard.</p>
        <button className="btn btn-soft justify-self-start" onClick={async () => { const n = await deleteAllPhotos(); setMsg(`${n} foto('s) gewist.`); }}><Trash2 aria-hidden /> Alle huiswerkfoto's nu wissen</button>
        <label className="grid gap-1 font-bold">Voorleessnelheid ({Math.round(settings.speechRate * 100)}%)<input type="range" min={0.5} max={1.3} step={0.05} value={settings.speechRate} onChange={(e) => save({ speechRate: Number(e.target.value) })} /></label>
        <label className="flex items-start gap-3"><input type="checkbox" className="mt-1 size-6" checked={settings.conversationMode} onChange={(e) => save({ conversationMode: e.target.checked })} />
          <span><b>Gespreksmodus.</b> Na het voorlezen gaat de microfoon één keer kort open (max. 15 seconden) zodat je kind kan antwoorden. Nooit continu. Standaard uit: je kind duwt zelf op de microfoonknop.</span></label>
        <WhisperSetup />
        {msg && <p role="status">{msg}</p>}
      </section>
      <CloudLink />
    </div>
  );
}

/** Koppelen met de gsm van de ouder (Supabase). */
export function CloudLink({ phone }: { phone?: boolean }) {
  const [st, setSt] = useState<CloudStatus | null>(null);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  // 7.0: koppelcode uit een gescande QR-code (?koppel=12345678) staat al klaar.
  const [pairCode, setPairCode] = useState(() => { try { return sessionStorage.getItem('lv-koppelcode') ?? ''; } catch { return ''; } });
  const fromQr = (() => { try { return !!sessionStorage.getItem('lv-koppelcode'); } catch { return false; } })();
  const [msg, setMsg] = useState('');
  const [fam, setFam] = useState<Awaited<ReturnType<typeof familySettings>>>(null);
  const refresh = async () => {
    const s = await cloudStatus();
    setSt(s);
    if (s.role === 'ouder') setFam(await familySettings());
  };
  useEffect(() => { refresh(); }, []);
  const run = (f: () => Promise<unknown>) => async () => { setMsg(''); try { await f(); await refresh(); } catch (e) { setMsg((e as Error).message); } };

  if (!cloudConfigured()) return (
    <section className="card grid gap-2">
      <h2 className="display flex items-center gap-2 text-2xl"><Cloud aria-hidden /> Koppelen met de gsm</h2>
      <p>Deze versie draait zonder cloud: alles blijft op dit toestel. Koppelen met de gsm en de online AI-coach worden actief zodra de app gebouwd is met een eigen Supabase-project (zie de handleiding).</p>
    </section>
  );
  if (!st) return <p>Even laden…</p>;
  return (
    <section className="card grid gap-3">
      <h2 className="display flex items-center gap-2 text-2xl"><Cloud aria-hidden /> {phone ? 'Gezin' : 'Koppelen met de gsm'}</h2>
      {!st.signedIn && !phone && (
        <>
          <p>Maak op je gsm een gezin aan (Leeravontuur openen → “Ouder op gsm”). Daar krijg je een koppelcode van 8 cijfers. Typ die cijfers hier.</p>
          {fromQr && pairCode && <p className="rounded-xl bg-soft p-2 font-bold" role="status">De code van de QR-code is al ingevuld. Druk op “Koppel deze tablet”.</p>}
          <div className="flex flex-wrap gap-2"><input className={`${field} text-2xl tracking-widest`} type="text" inputMode="numeric" pattern="[0-9]*" autoComplete="one-time-code" autoCorrect="off" spellCheck={false} value={pairCode} onChange={(e) => setPairCode(e.target.value.replace(/\D/g, '').slice(0, 8))} placeholder="12345678" aria-label="Koppelcode (8 cijfers)" /><button className="btn" onClick={run(() => pairDevice(pairCode, 'Tablet'))}><Link2 aria-hidden /> Koppel deze tablet</button></div>
        </>
      )}
      {!st.signedIn && phone && (
        <ParentAuth onDone={refresh} fallback={<>
          <p className="text-sm">Je krijgt een e-mail met een aanmeldlink. Open die op dit toestel.</p>
          <input type="email" className={field} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="jij@voorbeeld.be" aria-label="E-mailadres" autoComplete="email" />
          {!sent ? <button className="btn" onClick={run(async () => { await parentSendCode(email); setSent(true); })}>Stuur mij een aanmeldlink</button> : (
            <div className="grid gap-2">
              <p className="rounded-xl bg-soft p-2" role="status">Kijk in je mailbox (ook bij spam). Open de link <b>op deze gsm</b>. Je komt dan vanzelf hier terug, aangemeld.</p>
              <details><summary className="text-sm">Staat er een code van 6 cijfers in de e-mail?</summary>
                <div className="mt-2 flex flex-wrap gap-2"><input className={field} inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" aria-label="Code uit de e-mail" /><button className="btn" onClick={run(() => parentVerifyCode(email, code))}>Aanmelden</button></div>
              </details>
            </div>
          )}
        </>} />
      )}
      {st.signedIn && st.role === 'toestel' && (
        <>
          <p>Deze tablet is gekoppeld aan je gezin. Woordenlijsten, toetsen en een samenvatting worden gedeeld. Foto's, gesprekken en stem nooit.</p>
          <div className="flex flex-wrap gap-2">
            <button className="btn" onClick={run(async () => { const r = await syncTablet(); setMsg(r ? `Gesynchroniseerd: ${r.pushed} verstuurd, ${r.pulled} ontvangen.` : 'Niet gekoppeld.'); })}>Nu synchroniseren</button>
            <button className="btn btn-ghost" onClick={run(async () => { await signOut(); const { getHwSettings, saveHwSettings } = await import('../../homework/hwRepo'); await saveHwSettings({ ...(await getHwSettings()), cloudManaged: false }); })}>Ontkoppelen</button>
          </div>
          <SyncPanel role="toestel" />
        </>
      )}
      {st.signedIn && st.role === 'ouder' && (
        <>
          <p>Aangemeld als ouder.</p>
          {inRecovery() ? <SetPassword title="Kies je nieuwe wachtwoord" onDone={refresh} /> : <details><summary className="cursor-pointer font-bold">Wachtwoord instellen of wijzigen</summary><div className="mt-2"><SetPassword /></div></details>}
          <SyncPanel role="ouder" />
          <DevicesPanel />
          <button className="btn btn-soft justify-self-start" onClick={run(async () => setPairCode(await createPairingCode()))}>Koppelcode voor de tablet maken</button>
          {pairCode && <p className="text-4xl font-bold tracking-widest" aria-live="polite" data-testid="koppelcode">{pairCode.length === 8 ? `${pairCode.slice(0, 4)} ${pairCode.slice(4)}` : pairCode}</p>}
          {pairCode && <p className="text-sm">Geldig voor 10 minuten, één keer bruikbaar.</p>}
          {pairCode.length === 8 && (
            <div className="grid justify-items-start gap-1">
              <QrCode text={`${location.origin}/?koppel=${pairCode}`} label="QR-code om de tablet te koppelen" />
              <p className="text-sm">Of scan deze QR-code met de camera van de tablet. Daarna opent de ouder op de tablet Voor ouders (pincode): de code staat dan al ingevuld.</p>
            </div>
          )}
          {fam && <FamilyCloudSettings fam={fam} onSaved={refresh} />}
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-ghost" onClick={run(signOut)}>Afmelden</button>
            <button className="btn btn-ghost text-red-700" onClick={run(async () => { if (window.confirm?.('Alles van je gezin in de cloud wissen? Dit kan niet ongedaan gemaakt worden.') !== false) await deleteCloudAccount(); })}><Trash2 aria-hidden /> Gezin in de cloud wissen</button>
          </div>
        </>
      )}
      {st.signedIn && !st.role && <p>Aangemeld, maar nog niet aan een gezin gekoppeld.</p>}
      {msg && <p role="status">{msg}</p>}
    </section>
  );
}

function FamilyCloudSettings({ fam, onSaved }: { fam: FamilyCloud; onSaved: () => void }) {
  const [f, setF] = useState(fam);
  const [msg, setMsg] = useState('');
  const [rows, setRows] = useState<UsageRow[]>([]);
  const [kids, setKids] = useState<{ id: string; display_name: string }[]>([]);
  const [cap, setCap] = useState<number | null>(null);
  useEffect(() => { cloudUsageRows().then(setRows).catch(() => undefined); remoteChildren().then(setKids).catch(() => undefined); ownerBudgetCap().then(setCap).catch(() => undefined); }, []);
  const v: AiValues = { aiEnabled: f.ai_enabled, photosToAi: f.photos_to_ai, onlineSpeech: f.online_speech, aiMode: f.ai_mode, monthlyBudgetEur: Number(f.monthly_budget_eur), dailyAiLimit: f.daily_ai_limit };
  const change = (p: Partial<AiValues>) => setF((x) => ({ ...x,
    ...(p.aiEnabled !== undefined ? { ai_enabled: p.aiEnabled } : {}), ...(p.photosToAi !== undefined ? { photos_to_ai: p.photosToAi } : {}),
    ...(p.onlineSpeech !== undefined ? { online_speech: p.onlineSpeech } : {}), ...(p.aiMode ? { ai_mode: p.aiMode } : {}),
    ...(p.monthlyBudgetEur !== undefined ? { monthly_budget_eur: p.monthlyBudgetEur } : {}), ...(p.dailyAiLimit !== undefined ? { daily_ai_limit: p.dailyAiLimit } : {}) }));
  return (
    <div className="grid gap-3">
      <div className="grid gap-3 rounded-xl border-2 p-3">
        <h3 className="font-bold">AI-beheer voor het hele gezin (geldt op alle tablets)</h3>
        <AiControls v={v} onChange={change} maxBudget={cap} />
        <button className="btn justify-self-start" onClick={async () => { try { await saveFamilySettings(f.id, f); setMsg('Bewaard. De tablet neemt dit over bij de volgende synchronisatie.'); onSaved(); } catch (e) { setMsg((e as Error).message); } }}>Bewaren</button>
        {msg && <p role="status">{msg}</p>}
      </div>
      <CostOverview rows={rows} budget={Math.min(Number(f.monthly_budget_eur), cap ?? Infinity)} childName={(id) => kids.find((k) => k.id === id)?.display_name ?? 'Onbekend profiel'} />
    </div>
  );
}
