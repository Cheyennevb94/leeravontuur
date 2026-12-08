import { useEffect, useState } from 'react';
import { useApp } from '../app/AppContext';
import * as repo from '../db/repo';
import { hashPin, isValidPin, LOCK_MINUTES, MAX_ATTEMPTS, verifyPin } from '../domain/pin';
import { Page, TopBar } from '../components/ui';

export function SecurityNote() {
  return (
    <details className="card mt-4 text-base">
      <summary className="cursor-pointer font-bold">Wat beschermt deze pincode wel en niet?</summary>
      <p className="mt-2">De pincode houdt kinderen weg uit de ouderomgeving. Alle gegevens staan enkel op dit toestel, in de browser. Iemand die het toestel gebruikt en de browserinstellingen of ontwikkelaarstools kent, kan die gegevens toch bekijken of wissen. Gebruik daarom geen gevoelige gegevens, en maak regelmatig een back-up.</p>
      <p className="mt-2">De pincode zelf wordt niet bewaard, enkel een versleutelde afgeleide (PBKDF2). Na {MAX_ATTEMPTS} foute pogingen wacht de app {LOCK_MINUTES} minuten.</p>
    </details>
  );
}

/** Pincode instellen (eerste keer) of controleren. */
export function ParentGate({ onOk, onBack, title = 'Voor ouders' }: { onOk: () => void; onBack: () => void; title?: string }) {
  const [hasPin, setHasPin] = useState<boolean | null>(null);
  const [pin, setPin] = useState('');
  const [pin2, setPin2] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    repo.getParent().then((p) => setHasPin(!!p.pinHash));
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setMsg('');
    const p = await repo.getParent();
    if (!p.pinHash) {
      if (!isValidPin(pin)) {
        setMsg('Kies 4 tot 6 cijfers, niet allemaal hetzelfde en niet 1234.');
      } else if (pin !== pin2) {
        setMsg('De twee pincodes zijn niet gelijk.');
      } else {
        const h = await hashPin(pin);
        await repo.saveParent({ ...p, pinHash: h.hash, pinSalt: h.salt, pinIterations: h.iterations, failedAttempts: 0 });
        onOk();
      }
    } else {
      if (p.lockedUntil && new Date(p.lockedUntil) > new Date()) {
        setMsg(`Te veel foute pogingen. Probeer opnieuw na ${new Date(p.lockedUntil).toLocaleTimeString('nl-BE', { hour: '2-digit', minute: '2-digit' })}.`);
      } else if (await verifyPin(pin, p.pinHash, p.pinSalt!, p.pinIterations!)) {
        await repo.saveParent({ ...p, failedAttempts: 0, lockedUntil: undefined });
        onOk();
      } else {
        const failed = p.failedAttempts + 1;
        const lock = failed >= MAX_ATTEMPTS ? new Date(Date.now() + LOCK_MINUTES * 60000).toISOString() : undefined;
        await repo.saveParent({ ...p, failedAttempts: lock ? 0 : failed, lockedUntil: lock });
        setMsg(lock ? `Te veel foute pogingen. Wacht ${LOCK_MINUTES} minuten.` : 'Die pincode klopt niet.');
      }
    }
    setPin('');
    setPin2('');
    setBusy(false);
  }

  if (hasPin === null) return null;
  return (
    <>
      <TopBar title={title} onBack={onBack} />
      <Page>
        <form onSubmit={submit} className="card mx-auto grid max-w-md gap-4">
          <p className="text-lg">{hasPin ? 'Geef de ouderpincode in.' : 'Kies een ouderpincode van 4 tot 6 cijfers. Je hebt ze nodig voor profielen, beloningen en het ouderdashboard.'}</p>
          {!hasPin && <p className="rounded-xl bg-amber-100 p-3 text-base text-amber-950" role="note"><strong>Let op:</strong> dit is <strong>niet</strong> de koppelcode van je gsm. Verzin hier zelf een nieuwe pincode (bijvoorbeeld 4 cijfers die je onthoudt). De koppelcode van je gsm typ je daarna in bij <strong>Gezin &amp; apparaten › Dit toestel koppelen</strong>.</p>}
          <label className="grid gap-1">
            <span className="font-bold">Pincode</span>
            <input className="option text-center tracking-[.5em]" type="password" inputMode="numeric" autoComplete={hasPin ? 'current-password' : 'new-password'} maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} required />
          </label>
          {!hasPin && (
            <label className="grid gap-1">
              <span className="font-bold">Herhaal pincode</span>
              <input className="option text-center tracking-[.5em]" type="password" inputMode="numeric" autoComplete="new-password" maxLength={6} value={pin2} onChange={(e) => setPin2(e.target.value.replace(/\D/g, ''))} required />
            </label>
          )}
          {msg && <p role="alert" className="font-bold text-[#9a3412]">{msg}</p>}
          <button className="btn" disabled={busy}>{hasPin ? 'Openen' : 'Pincode bewaren'}</button>
        </form>
        <div className="mx-auto max-w-md"><SecurityNote /></div>
      </Page>
    </>
  );
}

export function ParentGateRoute() {
  const { go, setParentUnlocked, child } = useApp();
  return <ParentGate onBack={() => go(child ? { name: 'home' } : { name: 'pick' })} onOk={() => { setParentUnlocked(true); go({ name: 'parent' }); }} />;
}
