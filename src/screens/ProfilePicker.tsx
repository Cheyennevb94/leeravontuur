import { Info, Lock, Smartphone, Plus } from 'lucide-react';
import { useApp } from '../app/AppContext';
import { Avatar, Page } from '../components/ui';
import { getTheme } from '../themes/themes';
import { gradeLabel } from '../domain/grades';
import { Lumi } from '../components/art/Lumi';
import { VersionLine } from '../components/VersionLine';

export function ProfilePicker() {
  const { profiles, selectChild, go } = useApp();
  return (
    <Page>
      <div className="pt-6 text-center">
        <Lumi mood="zwaait" size={92} className="mx-auto" />
        <h1 className="mt-2 text-4xl font-bold">Mijn Leeravontuur</h1>
        <p className="mt-2 text-xl">{profiles.length ? 'Wie gaat er op avontuur?' : 'Welkom! Een ouder maakt eerst een profiel aan.'}</p>
      </div>
      {(() => { try { return !!sessionStorage.getItem('lv-koppelcode'); } catch { return false; } })() && (
        <p className="card mt-6 font-bold" role="status">Koppelcode ontvangen van de ouder-gsm. Tik op “Voor ouders” en geef de pincode in om deze tablet te koppelen.</p>
      )}
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {profiles.map((p) => (
          <li key={p.id}>
            <button
              className="card profile-card flex w-full items-center gap-4 text-left hover:border-primary"
              onClick={() => {
                selectChild(p.id);
                go({ name: 'home' });
              }}
            >
              <Avatar child={p} size={72} />
              <span>
                <span className="block text-2xl font-bold">{p.name}</span>
                <span className="block">{gradeLabel(p.grade)} · {getTheme(p.theme).emoji} {getTheme(p.theme).name}</span>
              </span>
            </button>
          </li>
        ))}
        <li>
          <button className="card flex h-full min-h-28 w-full items-center justify-center gap-3 border-dashed text-xl font-bold" onClick={() => go({ name: 'onboarding' })}>
            <Plus aria-hidden /> Nieuw profiel
          </button>
        </li>
      </ul>
      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <button className="btn btn-ghost" onClick={() => go({ name: 'parentGate', next: 'parent' })}>
          <Lock aria-hidden size={20} /> Voor ouders
        </button>
        <button className="btn btn-ghost" onClick={() => go({ name: 'gsmOuder' })}>
          <Smartphone aria-hidden size={20} /> Ouder op gsm
        </button>
      </div>
      <div className="mt-6 flex flex-col items-center gap-2 text-center">
        <button className="btn btn-ghost" onClick={() => go({ name: 'welcome' })}>
          <Info aria-hidden size={20} /> Over Mijn Leeravontuur
        </button>
        <VersionLine notes />
      </div>
    </Page>
  );
}
