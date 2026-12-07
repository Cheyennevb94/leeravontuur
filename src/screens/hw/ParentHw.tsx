// Ouderdelen voor 4.0: huiswerkoverzicht, woordenlijsten, toetsen, AI & privacy
// en koppelen met de gsm. Gedeeld tussen de tablet (ouderdashboard) en de gsm.
import { useEffect, useState } from 'react';
import { Camera, Cloud, Euro, Link2, ShieldCheck, Trash2 } from 'lucide-react';
import type { ChildProfile } from '../../domain/types';
import { CATEGORIES, type SpellingCategory } from '../../spelling/spelling';
import { childSummary, type HwSummary } from '../../homework/hwStats';
import { aiUsageThisMonth, deleteAllPhotos, deleteHw, isoWeek, listHw, newWordList, putHw, cleanWords } from '../../homework/hwRepo';
import { useHwSettings } from '../../homework/useHwSettings';
import type { DictationResult, HwSubject, PlannedTest, WordList } from '../../homework/types';
import { DictationCheck } from './Dictation';
import { cloudConfigured, cloudStatus, cloudUsageThisMonth, createPairingCode, deleteCloudAccount, familySettings, pairDevice, parentSendCode, parentVerifyCode, saveFamilySettings, signOut, type CloudStatus } from '../../ai/cloud';
import { syncTablet } from '../../sync/sync';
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
  const pending = dicts.filter((d) => d.needsParentCheck || d.words.some((w) => w.verdict === 'twijfel'));
  return (
    <div className="grid gap-4">
      {pending.length > 0 && (
        <section className="card grid gap-2" aria-labelledby="nakijken">
          <h2 id="nakijken" className="display text-2xl">Na te kijken</h2>
          <p>De tablet rekent een woord nooit fout als het handschrift onduidelijk is. Kijk hier zelf naar de foto en beslis.</p>
          {pending.map((d) => open === d.id
            ? <DictationCheck key={d.id} resultId={d.id} embedded onClose={() => { setOpen(null); load(); }} />
            : <button key={d.id} className="btn btn-soft justify-self-start" onClick={() => setOpen(d.id)}>Dictee van {new Date(d.at).toLocaleDateString('nl-BE')}: {d.words.filter((w) => w.verdict === 'twijfel').length} twijfelgevallen</button>)}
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
  const [local, setLocal] = useState<{ calls: number; costEur: number; today: number } | null>(null);
  const [msg, setMsg] = useState('');
  useEffect(() => { aiUsageThisMonth().then(setLocal); }, []);
  const pct = local ? Math.min(100, Math.round((local.costEur / Math.max(0.01, settings.monthlyBudgetEur)) * 100)) : 0;
  return (
    <div className="grid gap-4">
      <section className="card grid gap-3" aria-labelledby="aititel">
        <h2 id="aititel" className="display flex items-center gap-2 text-2xl"><ShieldCheck aria-hidden /> Toestemming</h2>
        <p>Zonder jouw toestemming werkt alles op de tablet zelf: tekstherkenning, voorlezen, de rekencoach, dictee en spelling. De online AI-coach helpt bij vragen die de tablet niet kan beantwoorden. Je kind krijgt altijd te zien dat het met een computerprogramma praat.</p>
        <label className="flex items-start gap-3"><input type="checkbox" className="mt-1 size-6" checked={settings.aiConsent} onChange={(e) => save({ aiConsent: e.target.checked, aiConsentAt: e.target.checked ? new Date().toISOString() : undefined, photosToAi: e.target.checked ? settings.photosToAi : false })} />
          <span><b>Online AI-coach toestaan.</b> Enkel tekst gaat naar de server, na het weghalen van namen, school, adres, e-mail en telefoonnummers. Aanbieder: Anthropic (Claude), via onze eigen server. Gesprekken worden daar niet bewaard; enkel het aantal woorden en de kosten.</span></label>
        <label className="flex items-start gap-3"><input type="checkbox" className="mt-1 size-6" disabled={!settings.aiConsent} checked={settings.photosToAi} onChange={(e) => save({ photosToAi: e.target.checked })} />
          <span><b>Foto's mogen naar de AI</b> als de tablet de tekst zelf niet goed kan lezen (bijvoorbeeld handschrift). Je kind kan namen eerst zwart maken. Standaard uit.</span></label>
        <label className="flex items-start gap-3"><input type="checkbox" className="mt-1 size-6" checked={settings.onlineSpeech} onChange={(e) => save({ onlineSpeech: e.target.checked })} />
          <span><b>Online spraakherkenning toestaan.</b> Als de tablet geen spraakherkenning op het toestel zelf heeft, stuurt Chrome de opname naar Google om ze om te zetten in tekst. Standaard uit; typen werkt altijd.</span></label>
        {settings.aiConsentAt && <p className="text-sm">Toestemming gegeven op {new Date(settings.aiConsentAt).toLocaleString('nl-BE')}.</p>}
      </section>
      <section className="card grid gap-3">
        <h2 className="display flex items-center gap-2 text-2xl"><Euro aria-hidden /> Budget en kosten</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="grid gap-1 font-bold">Maandbudget (euro)<input type="number" min={0} max={50} step={0.5} className={field} value={settings.monthlyBudgetEur} onChange={(e) => save({ monthlyBudgetEur: Number(e.target.value) })} /></label>
          <label className="grid gap-1 font-bold">Maximum AI-vragen per dag<input type="number" min={0} max={200} className={field} value={settings.dailyAiLimit} onChange={(e) => save({ dailyAiLimit: Number(e.target.value) })} /></label>
        </div>
        {local && <p>Deze maand op deze tablet: <b>{local.calls} vragen, {eur(local.costEur)}</b> ({pct}% van het budget). Vandaag: {local.today} vragen.</p>}
        <p className="text-sm">De server controleert het budget opnieuw vóór elke vraag en weigert als het op is. Een ouder zet het budget in de cloud vast via de gsm of hieronder; de tablet kan het daar niet verhogen.</p>
      </section>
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
  const [pairCode, setPairCode] = useState('');
  const [msg, setMsg] = useState('');
  const [fam, setFam] = useState<Awaited<ReturnType<typeof familySettings>>>(null);
  const [usage, setUsage] = useState<{ calls: number; costEur: number } | null>(null);
  const refresh = async () => {
    const s = await cloudStatus();
    setSt(s);
    if (s.role === 'ouder') { setFam(await familySettings()); setUsage(await cloudUsageThisMonth()); }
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
          <p>Maak op je gsm een gezin aan (Leeravontuur openen → “Ouder op gsm”). Daar krijg je een koppelcode van 8 tekens. Typ die hier.</p>
          <div className="flex flex-wrap gap-2"><input className={field} value={pairCode} onChange={(e) => setPairCode(e.target.value)} maxLength={8} placeholder="ABCD2345" aria-label="Koppelcode" /><button className="btn" onClick={run(() => pairDevice(pairCode, 'Tablet'))}><Link2 aria-hidden /> Koppel deze tablet</button></div>
        </>
      )}
      {!st.signedIn && phone && (
        <>
          <p>Meld je aan met je e-mailadres. Je krijgt een code van 6 cijfers. Er is geen wachtwoord nodig.</p>
          <input type="email" className={field} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="jij@voorbeeld.be" aria-label="E-mailadres" autoComplete="email" />
          {!sent ? <button className="btn" onClick={run(async () => { await parentSendCode(email); setSent(true); })}>Stuur mij een code</button> : (
            <div className="flex flex-wrap gap-2"><input className={field} inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" aria-label="Code uit de e-mail" /><button className="btn" onClick={run(() => parentVerifyCode(email, code))}>Aanmelden</button></div>
          )}
          <p className="text-sm">Door je aan te melden geef je als ouder toestemming om de gegevens van je kind te verwerken zoals beschreven in de privacyuitleg. Je kan alles op elk moment wissen.</p>
        </>
      )}
      {st.signedIn && st.role === 'toestel' && (
        <>
          <p>Deze tablet is gekoppeld aan je gezin. Woordenlijsten, toetsen en een samenvatting worden gedeeld. Foto's, gesprekken en stem nooit.</p>
          <div className="flex flex-wrap gap-2">
            <button className="btn" onClick={run(async () => { const r = await syncTablet(); setMsg(r ? `Gesynchroniseerd: ${r.pushed} verstuurd, ${r.pulled} ontvangen.` : 'Niet gekoppeld.'); })}>Nu synchroniseren</button>
            <button className="btn btn-ghost" onClick={run(signOut)}>Ontkoppelen</button>
          </div>
        </>
      )}
      {st.signedIn && st.role === 'ouder' && (
        <>
          <p>Aangemeld als ouder.</p>
          <button className="btn btn-soft justify-self-start" onClick={run(async () => setPairCode(await createPairingCode()))}>Koppelcode voor de tablet maken</button>
          {pairCode && <p className="text-3xl font-bold tracking-widest" aria-live="polite">{pairCode}</p>}
          {pairCode && <p className="text-sm">Geldig voor 10 minuten, één keer bruikbaar.</p>}
          {fam && <FamilyCloudSettings fam={fam} onSaved={refresh} />}
          {usage && <p>AI in de cloud deze maand: <b>{usage.calls} vragen, {eur(usage.costEur)}</b>.</p>}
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

function FamilyCloudSettings({ fam, onSaved }: { fam: NonNullable<Awaited<ReturnType<typeof familySettings>>>; onSaved: () => void }) {
  const [f, setF] = useState(fam);
  const [msg, setMsg] = useState('');
  return (
    <div className="grid gap-2 rounded-xl border-2 p-3">
      <h3 className="font-bold">Instellingen in de cloud (gelden voor alle toestellen)</h3>
      <label className="flex items-center gap-2"><input type="checkbox" className="size-6" checked={f.ai_enabled} onChange={(e) => setF({ ...f, ai_enabled: e.target.checked, photos_to_ai: e.target.checked && f.photos_to_ai })} /> Online AI-coach toestaan</label>
      <label className="flex items-center gap-2"><input type="checkbox" className="size-6" disabled={!f.ai_enabled} checked={f.photos_to_ai} onChange={(e) => setF({ ...f, photos_to_ai: e.target.checked })} /> Foto's mogen naar de AI</label>
      <div className="grid grid-cols-2 gap-2">
        <label className="grid gap-1">Maandbudget (€)<input type="number" min={0} max={50} step={0.5} className={field} value={f.monthly_budget_eur} onChange={(e) => setF({ ...f, monthly_budget_eur: Number(e.target.value) })} /></label>
        <label className="grid gap-1">Vragen per dag<input type="number" min={0} max={200} className={field} value={f.daily_ai_limit} onChange={(e) => setF({ ...f, daily_ai_limit: Number(e.target.value) })} /></label>
      </div>
      <button className="btn justify-self-start" onClick={async () => { try { await saveFamilySettings(f.id, f); setMsg('Bewaard.'); onSaved(); } catch (e) { setMsg((e as Error).message); } }}>Bewaren</button>
      {msg && <p role="status">{msg}</p>}
    </div>
  );
}
