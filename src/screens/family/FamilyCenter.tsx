// 7.0: ouderaccount (wachtwoord, e-mailbevestiging, wachtwoord vergeten),
// toestellen beheren en synchronisatie van voortgang tussen toestellen.
import { useEffect, useState } from 'react';
import { Cloud, CloudOff, KeyRound, Laptop, RefreshCw, Smartphone, Tablet, Trash2 } from 'lucide-react';
import { listDevices, parentForgotPassword, parentSetPassword, parentSignIn, parentSignUp, PASSWORD_MIN, renameDevice, unlinkDevice, type DeviceRow } from '../../ai/cloud';
import { getHwSettings, saveHwSettings } from '../../homework/hwRepo';
import { readSyncState, syncNow, type SyncState } from '../../sync/sync';

const field = 'rounded-xl border-2 p-3 text-lg';

// Herstellink uit de e-mail: onthoud dit vóór de adresbalk opgekuist wordt.
if (typeof location !== 'undefined' && (/[?&]herstel=1/.test(location.search) || /type=recovery/.test(location.hash))) sessionStorage.setItem('lv-recovery', '1');
export const inRecovery = () => typeof sessionStorage !== 'undefined' && sessionStorage.getItem('lv-recovery') === '1';

/** Aanmelden, account maken of wachtwoord vergeten (ouder, op gsm of pc). */
export function ParentAuth({ onDone, fallback }: { onDone: () => void; fallback?: React.ReactNode }) {
  const [mode, setMode] = useState<'in' | 'nieuw' | 'vergeten'>('in');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setMsg('Vul een geldig e-mailadres in.');
    setBusy(true);
    try {
      if (mode === 'in') { await parentSignIn(email, pw); onDone(); }
      else if (mode === 'nieuw') {
        if (pw !== pw2) throw new Error('De twee wachtwoorden zijn niet gelijk.');
        const r = await parentSignUp(email, pw);
        if (r === 'aangemeld') onDone();
        else setMsg('Bijna klaar! Open de bevestigingsmail (kijk ook bij spam) en tik op de link. Daarna meld je je hier aan.');
      } else { await parentForgotPassword(email); setMsg('Als dit e-mailadres een account heeft, krijg je zo een e-mail met een link om een nieuw wachtwoord te kiezen.'); }
    } catch (err) { setMsg((err as Error).message); } finally { setBusy(false); }
  }
  return (
    <form className="grid gap-3" onSubmit={submit} aria-labelledby="auth-title">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Kies">
        {([['in', 'Aanmelden'], ['nieuw', 'Account maken'], ['vergeten', 'Wachtwoord vergeten']] as const).map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={mode === k} className="option !min-h-11" onClick={() => { setMode(k); setMsg(''); }}>{l}</button>
        ))}
      </div>
      <h3 id="auth-title" className="text-xl font-bold">{mode === 'in' ? 'Aanmelden als ouder' : mode === 'nieuw' ? 'Nieuw ouderaccount' : 'Nieuw wachtwoord aanvragen'}</h3>
      <label className="grid gap-1 font-bold">E-mailadres<input className={field} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="jij@voorbeeld.be" /></label>
      {mode !== 'vergeten' && <label className="grid gap-1 font-bold">Wachtwoord<input className={field} type="password" autoComplete={mode === 'nieuw' ? 'new-password' : 'current-password'} value={pw} onChange={(e) => setPw(e.target.value)} /></label>}
      {mode === 'nieuw' && <label className="grid gap-1 font-bold">Herhaal wachtwoord<input className={field} type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></label>}
      {mode === 'nieuw' && <p className="text-sm">Minstens {PASSWORD_MIN} tekens, met letters en cijfers. Je kinderen hebben geen e-mailadres nodig.</p>}
      <button className="btn" type="submit" disabled={busy}>{busy ? 'Even geduld…' : mode === 'in' ? 'Aanmelden' : mode === 'nieuw' ? 'Account maken' : 'Stuur de herstelmail'}</button>
      {msg && <p className="rounded-xl bg-soft p-3" role="status">{msg}</p>}
      {mode === 'nieuw' && <p className="text-sm">Door een account te maken geef je als ouder toestemming om de gegevens van je kinderen te verwerken zoals beschreven in de privacyuitleg. Je kan alles op elk moment wissen.</p>}
      {fallback && <details><summary className="cursor-pointer text-sm">Liever zonder wachtwoord, met een aanmeldlink?</summary><div className="mt-2 grid gap-2">{fallback}</div></details>}
    </form>
  );
}

/** Nieuw wachtwoord kiezen (na de herstellink of om er één toe te voegen). */
export function SetPassword({ title = 'Wachtwoord instellen', onDone }: { title?: string; onDone?: () => void }) {
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [msg, setMsg] = useState('');
  return (
    <form className="grid gap-2" onSubmit={async (e) => {
      e.preventDefault();
      try {
        if (pw !== pw2) throw new Error('De twee wachtwoorden zijn niet gelijk.');
        await parentSetPassword(pw);
        sessionStorage.removeItem('lv-recovery');
        setMsg('Je wachtwoord is bewaard. Vanaf nu meld je je aan met je e-mailadres en dit wachtwoord.');
        setPw(''); setPw2('');
        onDone?.();
      } catch (err) { setMsg((err as Error).message); }
    }}>
      <h3 className="flex items-center gap-2 text-xl font-bold"><KeyRound aria-hidden /> {title}</h3>
      <label className="grid gap-1 font-bold">Nieuw wachtwoord<input className={field} type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>
      <label className="grid gap-1 font-bold">Herhaal<input className={field} type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></label>
      <p className="text-sm">Minstens {PASSWORD_MIN} tekens, met letters en cijfers.</p>
      <button className="btn justify-self-start" type="submit">Wachtwoord bewaren</button>
      {msg && <p role="status" className="rounded-xl bg-soft p-2">{msg}</p>}
    </form>
  );
}

const fmt = (iso?: string | null) => (iso ? new Date(iso).toLocaleString('nl-BE', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'nog nooit');

/** Gekoppelde toestellen bekijken, hernoemen en ontkoppelen (enkel ouder). */
export function DevicesPanel() {
  const [rows, setRows] = useState<DeviceRow[] | null>(null);
  const [msg, setMsg] = useState('');
  const load = () => listDevices().then(setRows).catch((e) => setMsg((e as Error).message));
  useEffect(() => { load(); }, []);
  return (
    <section className="grid gap-2" aria-labelledby="dev-title">
      <h3 id="dev-title" className="text-xl font-bold">Gekoppelde toestellen</h3>
      {!rows ? <p>Laden…</p> : (
        <ul className="grid gap-2">
          {rows.map((d) => (
            <li key={d.user_id} className="flex flex-wrap items-center gap-3 rounded-2xl border-2 p-3">
              {d.role === 'ouder' ? <Smartphone aria-hidden /> : /pc|computer|laptop|windows/i.test(d.device_label ?? '') ? <Laptop aria-hidden /> : <Tablet aria-hidden />}
              <div className="min-w-40 flex-1">
                <p className="font-bold">{d.role === 'ouder' ? 'Ouderaccount' : d.device_label || 'Toestel'}{d.isMe ? ' (dit toestel)' : ''}</p>
                <p className="text-sm">Gekoppeld: {fmt(d.created_at)} · Laatste synchronisatie: {fmt(d.last_sync_at)}</p>
              </div>
              {d.role === 'toestel' && (
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn btn-soft !min-h-11" onClick={async () => { const n = window.prompt?.('Nieuwe naam voor dit toestel', d.device_label ?? ''); if (n) { await renameDevice(d.user_id, n).catch((e) => setMsg((e as Error).message)); load(); } }}>Naam</button>
                  <button type="button" className="btn btn-ghost !min-h-11" onClick={async () => { if (window.confirm?.(`"${d.device_label || 'Toestel'}" ontkoppelen? De voortgang blijft bewaard op het toestel en in de cloud.`) === false) return; await unlinkDevice(d.user_id).catch((e) => setMsg((e as Error).message)); load(); }}><Trash2 aria-hidden /> Ontkoppelen</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {msg && <p role="status">{msg}</p>}
    </section>
  );
}

export function useSyncState(): SyncState {
  const [st, setSt] = useState<SyncState>(() => readSyncState());
  useEffect(() => {
    const on = (e: Event) => setSt((e as CustomEvent<SyncState>).detail);
    const off = () => setSt((s) => (s.kind === 'ok' ? { kind: 'offline', at: s.at } : s));
    window.addEventListener('lv-sync-state', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('lv-sync-state', on); window.removeEventListener('offline', off); };
  }, []);
  return st;
}

export function syncLabel(st: SyncState): string {
  switch (st.kind) {
    case 'ok': return `Bewaard in de cloud (${fmt(st.at)})`;
    case 'bezig': return 'Bezig met synchroniseren…';
    case 'offline': return 'Geen internet: alles blijft op dit toestel bewaard en gaat later mee.';
    case 'fout': return `Synchroniseren lukte nu niet. Je voortgang blijft veilig op dit toestel. (${st.message})`;
    default: return 'Enkel op dit toestel bewaard.';
  }
}

/** Kleine statusregel, bv. onderaan het kinderscherm. */
export function SyncBadge() {
  const st = useSyncState();
  if (st.kind === 'uit') return null;
  return <p className="flex items-center gap-2 text-sm" role="status">{st.kind === 'ok' || st.kind === 'bezig' ? <Cloud aria-hidden size={16} /> : <CloudOff aria-hidden size={16} />} {syncLabel(st)}</p>;
}

/** Volledige synchronisatie aan/uit op dit toestel, nu synchroniseren, verder leren. */
export function SyncPanel({ role }: { role: 'ouder' | 'toestel' }) {
  const st = useSyncState();
  const [on, setOn] = useState<boolean | null>(null);
  const [msg, setMsg] = useState('');
  useEffect(() => { getHwSettings().then((s) => setOn(!!s.fullSync)); }, []);
  async function toggle(v: boolean) {
    await saveHwSettings({ ...(await getHwSettings()), fullSync: v });
    setOn(v);
    if (v) { const r = await syncNow(true); setMsg(r ? `Klaar: ${r.pushed} verstuurd, ${r.pulled} ontvangen.` : ''); }
  }
  return (
    <section className="grid gap-2" aria-labelledby="sync-title">
      <h3 id="sync-title" className="text-xl font-bold">Voortgang op al je toestellen</h3>
      <label className="flex items-start gap-3">
        <input type="checkbox" className="mt-1 size-6" checked={!!on} disabled={on === null} onChange={(e) => toggle(e.target.checked)} />
        <span><b>Voortgang synchroniseren op dit toestel.</b> Lessen, resultaten, XP, munten, badges, kledingkast, herhaling, spelling, dictees en instellingen van je kinderen gaan via een beveiligde verbinding naar jullie eigen afgeschermde gezinsruimte (Supabase, Frankfurt) en komen terug op elk gekoppeld toestel. Ook Arabisch-voortgang en die instelling gaan mee als ze aanstaan. Foto's, stemopnames, gesprekken, schoolrapporten en het levensbeschouwelijk vak nooit. Er wordt nooit iets gewist: de nieuwste versie wint en dubbele beloningen zijn onmogelijk.</span>
      </label>
      {role === 'ouder' && <p className="text-sm">Op een nieuwe gsm, iPhone of pc: meld je aan, zet dit aan en de kinderprofielen verschijnen vanzelf. Een kind heeft geen eigen account nodig.</p>}
      <p className="text-sm" role="status">{syncLabel(st)}</p>
      <button type="button" className="btn btn-soft justify-self-start" disabled={!on || st.kind === 'bezig'} onClick={async () => { const r = await syncNow(true); setMsg(r ? `Klaar: ${r.pushed} verstuurd, ${r.pulled} ontvangen.` : ''); }}><RefreshCw aria-hidden /> Nu synchroniseren</button>
      {msg && <p role="status" className="rounded-xl bg-soft p-2">{msg}</p>}
    </section>
  );
}
