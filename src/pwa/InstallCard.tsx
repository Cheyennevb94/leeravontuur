import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { canPromptInstall, deviceHint, isInstalled, onInstallChange, promptInstall } from './install';

const STEPS: Record<ReturnType<typeof deviceHint>, string[]> = {
  android: ['Open de app in Chrome.', 'Tik rechtsboven op de drie puntjes (⋮).', 'Tik op "App installeren" of "Toevoegen aan startscherm".', 'Tik op "Installeren". Het icoon staat nu op je startscherm.'],
  samsung: ['Open de app in Samsung Internet.', 'Tik onderaan op het menu (☰).', 'Tik op "Pagina toevoegen aan" › "Startscherm".', 'Tik op "Toevoegen".'],
  ios: ['Open de app in Safari.', 'Tik op de deelknop (vierkant met pijl).', 'Tik op "Zet op beginscherm".', 'Tik op "Voeg toe".'],
  pc: ['Open de app in Chrome of Edge.', 'Klik rechts in de adresbalk op het installatie-icoon (scherm met pijl).', 'Klik op "Installeren".']
};

export function InstallCard() {
  const [, force] = useState(0);
  const [msg, setMsg] = useState('');
  useEffect(() => onInstallChange(() => force((n) => n + 1)), []);
  const device = deviceHint();
  if (isInstalled()) return <p className="card" role="status">De app is geïnstalleerd op dit toestel.</p>;
  return (
    <section className="card space-y-2" aria-labelledby="install-title">
      <h3 id="install-title" className="font-bold">App op het startscherm zetten</h3>
      <p>Dan opent Mijn Leeravontuur als een gewone app, ook zonder internet. Gratis, zonder Play Store.</p>
      {canPromptInstall() && (
        <button className="btn" onClick={async () => { const r = await promptInstall(); setMsg(r === 'accepted' ? 'Gelukt! Zoek het icoon op je startscherm.' : 'Niet geïnstalleerd. Je kan het later opnieuw proberen.'); }}>
          <Download aria-hidden /> Installeer de app
        </button>
      )}
      <details open={!canPromptInstall()}>
        <summary>Zo doe je het zelf</summary>
        <ol className="list-decimal pl-6">{STEPS[device].map((s) => <li key={s}>{s}</li>)}</ol>
      </details>
      {msg && <p role="status">{msg}</p>}
    </section>
  );
}
