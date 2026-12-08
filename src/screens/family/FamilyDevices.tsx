// Audit 8/12 (punt 1): oudertabblad "Gezin & apparaten".
// Eén overzichtelijke plek voor: aanmelden als ouder, toestel koppelen (QR of
// koppelcode van 8 cijfers), verbonden apparaten met laatste synchronisatie,
// "Nu synchroniseren" en duidelijke foutmeldingen. Gebruikt op de tablet
// (ouderdashboard, lazy geladen) en op de gsm (Ouder op gsm).
import { useEffect, useState } from 'react';
import { CheckCircle2, Cloud, CloudOff, Laptop, Pencil, Smartphone, Tablet, Trash2, Users } from 'lucide-react';
import {
  cloudConfigured, cloudStatus, deleteCloudAccount, listFamilyDevices, parentSendCode, parentVerifyCode, registerDevice, removeFamilyDevice,
  renameFamilyDevice, signOut, supabase, auditSchemaReady, type CloudStatus, type FamilyDevice
} from '../../ai/cloud';
import { getHwSettings, saveHwSettings } from '../../homework/hwRepo';
import { remoteChildren } from '../../sync/sync';
import { SYNC_ERROR_TEXT } from '../../sync/records';
import { PLATFORM_LABEL, setThisDeviceName, thisDevice } from '../../sync/device';
import { gradeOrdinal } from '../../domain/grades';
import { DevicesPanel, formatSyncTime, inRecovery, PairDeviceForm, PairingCodeMaker, ParentAuth, SetPassword, SyncPanel, useSyncState } from './FamilyCenter';

const field = 'rounded-xl border-2 p-3 font-normal';
const offline = () => typeof navigator !== 'undefined' && navigator.onLine === false;

export default function FamilyDevices({ phone, onStatus }: { phone?: boolean; onStatus?: (s: CloudStatus) => void }) {
  const [st, setSt] = useState<CloudStatus | null>(null);
  const [msg, setMsg] = useState('');
  const refresh = async () => { const s = await cloudStatus(); setSt(s); onStatus?.(s); };
  useEffect(() => { refresh(); }, []);
  const run = (f: () => Promise<unknown>) => async () => { setMsg(''); try { await f(); await refresh(); } catch (e) { setMsg((e as Error).message); } };

  if (!cloudConfigured()) return (
    <section className="card grid gap-2" aria-labelledby="gezin-titel">
      <h2 id="gezin-titel" className="display flex items-center gap-2 text-2xl"><CloudOff aria-hidden /> Gezin & apparaten</h2>
      <p>Deze versie draait zonder cloud: alles blijft op dit toestel. Koppelen met de gsm, synchroniseren tussen toestellen en de online AI-coach worden actief zodra de app gebouwd is met een eigen Supabase-project (zie de handleiding).</p>
      <p className="text-sm">Back-ups maken en terugzetten kan altijd, ook zonder cloud: tab “Gegevens”.</p>
    </section>
  );
  if (!st) return <p role="status">Even laden…</p>;

  return (
    <div className="grid gap-4">
      <AccountCard st={st} phone={phone} />
      {msg && <p role="alert" className="card">{msg}</p>}

      {!st.signedIn && (
        <section className="card grid gap-3" aria-labelledby="koppel-titel">
          <h2 id="koppel-titel" className="display text-2xl">{phone ? 'Aanmelden als ouder' : 'Dit toestel koppelen'}</h2>
          {offline() && <p className="rounded-xl bg-soft p-2 font-bold" role="status">{SYNC_ERROR_TEXT.offline}</p>}
          {!phone && <PairDeviceForm onDone={refresh} />}
          {phone ? <ParentAuth onDone={refresh} fallback={<MagicLink onDone={refresh} />} /> : (
            <details>
              <summary className="cursor-pointer font-bold">Ben je de ouder en wil je je op dit toestel aanmelden?</summary>
              <div className="mt-2"><ParentAuth onDone={refresh} fallback={<MagicLink onDone={refresh} />} /></div>
            </details>
          )}
        </section>
      )}

      {st.signedIn && st.role === 'toestel' && (
        <section className="card grid gap-3">
          <h2 className="display text-2xl">Gekoppeld kindtoestel</h2>
          <p>Dit toestel hoort bij je gezin. Instellingen voor AI en beloningen beheer je als ouder op je gsm. Woordenlijsten, toetsen en een samenvatting worden altijd gedeeld; de volledige voortgang enkel als je dat hieronder aanzet.</p>
          <SyncPanel role="toestel" />
          <button className="btn btn-ghost justify-self-start" onClick={run(async () => { if (window.confirm?.('Dit toestel ontkoppelen? Alles blijft op dit toestel bewaard.') === false) return; await signOut(); await saveHwSettings({ ...(await getHwSettings()), cloudManaged: false }); })}>Ontkoppelen</button>
        </section>
      )}

      {st.signedIn && st.role === 'ouder' && (
        <>
          <section className="card grid gap-3" aria-labelledby="nieuw-toestel">
            <h2 id="nieuw-toestel" className="display text-2xl">Nieuw toestel koppelen</h2>
            <p>Voor de tablet of pc van je kind: maak een koppelcode. Het kind heeft geen e-mailadres of wachtwoord nodig. Een tweede gsm van een ouder? Meld je daar gewoon aan met hetzelfde e-mailadres en wachtwoord.</p>
            <PairingCodeMaker />
          </section>
          <section className="card grid gap-3"><SyncPanel role="ouder" /></section>
          <DeviceList parent />
          <ChildrenCard phone={phone} />
          <section className="card grid gap-3">
            <h2 className="display text-2xl">Account</h2>
            {inRecovery() ? <SetPassword title="Kies je nieuwe wachtwoord" onDone={refresh} /> : <details><summary className="cursor-pointer font-bold">Wachtwoord instellen of wijzigen</summary><div className="mt-2"><SetPassword /></div></details>}
            <div className="flex flex-wrap gap-2">
              <button className="btn btn-ghost" onClick={run(signOut)}>Afmelden</button>
              <button className="btn btn-ghost text-red-700" onClick={run(async () => { if (window.confirm?.('Alles van je gezin in de cloud wissen? Wat op de toestellen staat, blijft daar. Dit kan niet ongedaan gemaakt worden.') !== false) await deleteCloudAccount(); })}><Trash2 aria-hidden /> Gezin in de cloud wissen</button>
            </div>
          </section>
        </>
      )}

      {st.signedIn && !st.role && <p className="card">Aangemeld, maar nog niet aan een gezin gekoppeld. Meld je af en koppel opnieuw met een koppelcode van de ouder-gsm.</p>}
    </div>
  );
}

/** Wie ben ik, bij welk gezin, en hoe staat de synchronisatie? */
function AccountCard({ st, phone }: { st: CloudStatus; phone?: boolean }) {
  const sync = useSyncState();
  const me = thisDevice();
  const [name, setName] = useState(me.name);
  const [editing, setEditing] = useState(false);
  const [msg, setMsg] = useState('');
  async function saveName() {
    setThisDeviceName(name);
    setEditing(false);
    if (!st.familyId) return;
    try {
      const sb = await supabase();
      if (await auditSchemaReady(sb)) await registerDevice(sb, st.familyId, false);
      setMsg('Naam bewaard.');
    } catch { setMsg('Naam bewaard op dit toestel. In de cloud volgt ze bij de volgende synchronisatie.'); }
  }
  const role = !st.signedIn ? (phone ? 'Niet aangemeld.' : 'Niet gekoppeld: alles blijft op dit toestel.') : st.role === 'ouder' ? 'Aangemeld als ouder.' : st.role === 'toestel' ? 'Gekoppeld als toestel van je gezin.' : 'Aangemeld, zonder gezin.';
  const problem = sync.kind === 'fout' ? sync.message : sync.kind === 'offline' ? SYNC_ERROR_TEXT.offline : null;
  return (
    <section className="card grid gap-2" aria-labelledby="gezin-titel">
      <h2 id="gezin-titel" className="display flex items-center gap-2 text-2xl">{st.signedIn ? <Cloud aria-hidden /> : <CloudOff aria-hidden />} Gezin & apparaten</h2>
      <p className="flex items-center gap-2 text-lg font-bold">{st.signedIn && st.role ? <CheckCircle2 aria-hidden className="text-green-700" /> : null}{role}</p>
      {!st.signedIn && localStorage.getItem('leeravontuur-last-sync') && <p className="rounded-xl bg-soft p-2">{SYNC_ERROR_TEXT['sessie-verlopen']}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <span>Dit toestel: <b>{me.name}</b> ({PLATFORM_LABEL[me.platform]})</span>
        {!editing && <button type="button" className="btn btn-ghost !min-h-11" onClick={() => setEditing(true)}><Pencil aria-hidden size={18} /> Naam wijzigen</button>}
      </div>
      {editing && (
        <div className="flex flex-wrap gap-2">
          <input className={field} value={name} maxLength={40} onChange={(e) => setName(e.target.value)} aria-label="Naam van dit toestel" placeholder="Tablet woonkamer" />
          <button className="btn" onClick={saveName}>Bewaren</button>
        </div>
      )}
      {st.signedIn && <p>Laatste synchronisatie op dit toestel: <b>{formatSyncTime(sync.kind === 'ok' ? sync.at : localStorage.getItem('leeravontuur-last-sync'))}</b></p>}
      {problem && <p role="alert" className="rounded-xl bg-soft p-2 font-bold">{problem}</p>}
      {msg && <p role="status">{msg}</p>}
      <p className="text-sm">Gebruik voor kinderen een bijnaam of voornaam. Wat er gedeeld wordt, lees je bij “Voortgang op al je toestellen” en in de privacyuitleg.</p>
    </section>
  );
}

const iconFor = (d: FamilyDevice) => (d.platform === 'android' || d.platform === 'ios' ? (/(gsm|telefoon|iphone)/i.test(d.name) ? Smartphone : Tablet) : d.platform === 'onbekend' ? Tablet : Laptop);

/** Verbonden apparaten (tabel devices). Zonder bijgewerkte databank: de oude lijst per aanmelding. */
export function DeviceList({ parent }: { parent?: boolean }) {
  const [rows, setRows] = useState<FamilyDevice[] | null | undefined>(undefined);
  const [msg, setMsg] = useState('');
  const load = () => listFamilyDevices().then(setRows).catch((e) => { setRows([]); setMsg(offline() ? SYNC_ERROR_TEXT.offline : (e as Error).message); });
  useEffect(() => { load(); const on = () => load(); window.addEventListener('lv-sync-state', on); return () => window.removeEventListener('lv-sync-state', on); }, []);
  if (rows === undefined) return <section className="card"><p role="status">Toestellen laden…</p></section>;
  if (rows === null) return (
    <section className="card grid gap-2">
      <p className="rounded-xl bg-soft p-2" role="status">De volledige apparatenlijst is beschikbaar na de update van de database. Hieronder zie je de gekoppelde aanmeldingen.</p>
      {parent && <DevicesPanel />}
    </section>
  );
  return (
    <section className="card grid gap-2" aria-labelledby="toestellen-titel">
      <h2 id="toestellen-titel" className="display text-2xl">Verbonden apparaten</h2>
      {rows.length === 0 && <p>Nog geen toestellen. Een toestel verschijnt hier na zijn eerste synchronisatie.</p>}
      <ul className="grid gap-2">
        {rows.map((d) => {
          const Icon = iconFor(d);
          return (
            <li key={d.device_id} className="flex flex-wrap items-center gap-3 rounded-2xl border-2 p-3">
              <Icon aria-hidden />
              <div className="min-w-40 flex-1">
                <p className="font-bold">{d.name}{d.isMe ? ' (dit toestel)' : ''}</p>
                <p className="text-sm">{PLATFORM_LABEL[d.platform] ?? 'Toestel'} · Laatste synchronisatie: {formatSyncTime(d.last_sync_at)}</p>
              </div>
              {parent && (
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn btn-soft !min-h-11" onClick={async () => { const n = window.prompt?.('Nieuwe naam voor dit toestel', d.name); if (n) { try { await renameFamilyDevice(d.device_id, n); if (d.isMe) setThisDeviceName(n); } catch (e) { setMsg((e as Error).message); } load(); } }}>Naam</button>
                  {!d.isMe && <button type="button" className="btn btn-ghost !min-h-11" onClick={async () => { if (window.confirm?.(`"${d.name}" verwijderen en ontkoppelen? De voortgang blijft bewaard op het toestel en in de cloud.`) === false) return; try { await removeFamilyDevice(d); } catch (e) { setMsg((e as Error).message); } load(); }}><Trash2 aria-hidden /> Verwijderen</button>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {msg && <p role="alert">{msg}</p>}
    </section>
  );
}

/** Kinderprofielen in de cloud (ouder). */
function ChildrenCard({ phone }: { phone?: boolean }) {
  const [kids, setKids] = useState<{ id: string; display_name: string; grade: number }[] | null>(null);
  useEffect(() => { remoteChildren().then(setKids).catch(() => setKids([])); }, []);
  return (
    <section className="card grid gap-2" aria-labelledby="kinderen-titel">
      <h2 id="kinderen-titel" className="display flex items-center gap-2 text-2xl"><Users aria-hidden /> Kinderen in je gezin</h2>
      {kids === null ? <p>Laden…</p> : kids.length === 0 ? <p>Nog geen kinderen in de cloud. Koppel de tablet en druk daar op “Nu synchroniseren”.</p> : (
        <ul className="list-disc pl-5">{kids.map((k) => <li key={k.id}>{k.display_name} ({gradeOrdinal(k.grade)} leerjaar)</li>)}</ul>
      )}
      <p className="text-sm">{phone
        ? 'Per kind beheer je hieronder woordenlijsten, toetsen, huiswerk en de samenvatting. Profielen (naam, leerjaar, avatar) pas je aan op het toestel van je kind of op een toestel waar “voortgang synchroniseren” aanstaat: dan gaan ze vanzelf mee.'
        : 'Profielen pas je aan in de tab “Profielen”. Met “voortgang synchroniseren” aan gaan wijzigingen vanzelf naar je andere toestellen, ook naar je gsm.'}</p>
    </section>
  );
}

/** Aanmelden zonder wachtwoord (link per e-mail). */
function MagicLink({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [msg, setMsg] = useState('');
  const run = (f: () => Promise<unknown>) => async () => { setMsg(''); try { await f(); } catch (e) { setMsg((e as Error).message); } };
  return (
    <>
      <p className="text-sm">Je krijgt een e-mail met een aanmeldlink. Open die op dit toestel.</p>
      <input type="email" className={field} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="jij@voorbeeld.be" aria-label="E-mailadres" autoComplete="email" />
      {!sent ? <button className="btn" onClick={run(async () => { await parentSendCode(email); setSent(true); })}>Stuur mij een aanmeldlink</button> : (
        <div className="grid gap-2">
          <p className="rounded-xl bg-soft p-2" role="status">Kijk in je mailbox (ook bij spam). Open de link <b>op dit toestel</b>. Je komt dan vanzelf hier terug, aangemeld.</p>
          <details><summary className="text-sm">Staat er een code van 6 cijfers in de e-mail?</summary>
            <div className="mt-2 flex flex-wrap gap-2"><input className={field} inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" aria-label="Code uit de e-mail" /><button className="btn" onClick={run(async () => { await parentVerifyCode(email, code); onDone(); })}>Aanmelden</button></div>
          </details>
        </div>
      )}
      {msg && <p role="alert">{msg}</p>}
    </>
  );
}
