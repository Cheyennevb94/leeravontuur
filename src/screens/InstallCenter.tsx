// 7.0 Installatiecentrum (ouderdashboard › App installeren).
// Stappen per toestel, installatieknop waar de browser dat toelaat, een QR-code
// om de app op een ander toestel te openen, opslagbescherming en updates.
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { CheckCircle2, Download, RefreshCw, ShieldCheck } from 'lucide-react';
import { canPromptInstall, detectPlatform, isInstalled, onInstallChange, promptInstall, type Platform } from '../pwa/install';
import { applyUpdate, getUpdateState, subscribeUpdate } from '../pwa/update';
import { makeQr, qrPath } from '../pwa/qr';
import { VersionLine } from '../components/VersionLine';

type Target = 'android' | 'iphone' | 'ipad' | 'windows';

const TARGETS: { id: Target; title: string; browser: string; steps: string[]; note?: string }[] = [
  {
    id: 'android',
    title: 'Android-tablet of -gsm',
    browser: 'Chrome',
    steps: [
      'Open de link van de app in Chrome.',
      'Tik rechtsboven op de drie puntjes (⋮).',
      'Tik op "App installeren" of "Toevoegen aan startscherm".',
      'Tik op "Installeren". Het icoon staat nu op je startscherm.'
    ],
    note: 'Samsung Internet: tik onderaan op het menu (☰) › "Pagina toevoegen aan" › "Startscherm" › "Toevoegen".'
  },
  {
    id: 'iphone',
    title: 'iPhone',
    browser: 'Safari',
    steps: [
      'Open de link van de app in Safari.',
      'Tik op de deelknop (vierkant met een pijl omhoog). Zie je die niet? Tik eerst op ••• onderaan.',
      'Scrol naar beneden en tik op "Zet op beginscherm".',
      'Laat "Open als webapp" aan staan als je die keuze ziet.',
      'Tik op "Voeg toe". Open de app voortaan via het icoon op je beginscherm.'
    ],
    note: 'Op een iPhone kan de app zichzelf niet installeren: je doet het altijd zelf via de deelknop.'
  },
  {
    id: 'ipad',
    title: 'iPad',
    browser: 'Safari',
    steps: [
      'Open de link van de app in Safari.',
      'Tik bovenaan rechts op de deelknop (vierkant met een pijl omhoog).',
      'Tik op "Zet op beginscherm".',
      'Laat "Open als webapp" aan staan als je die keuze ziet.',
      'Tik op "Voeg toe".'
    ]
  },
  {
    id: 'windows',
    title: 'Windows-computer',
    browser: 'Edge of Chrome',
    steps: [
      'Open de link van de app in Microsoft Edge of Google Chrome.',
      'Klik rechts in de adresbalk op het installatie-icoon (scherm met een pijl of een plusteken).',
      'Zie je dat icoon niet? Edge: menu (…) › "Apps" › "Deze site als app installeren". Chrome: menu (⋮) › "Opslaan en delen" › "Pagina als app installeren".',
      'Klik op "Installeren". De app opent in een eigen venster en staat in het startmenu.',
      'Wil je een snelkoppeling op de taakbalk? Klik met de rechtermuisknop op het icoon › "Aan taakbalk vastmaken".'
    ]
  }
];

const PLATFORM_TARGET: Record<Platform, Target | null> = { android: 'android', iphone: 'iphone', ipad: 'ipad', windows: 'windows', mac: null, andere: null };

/** Adres voor de QR-code: enkel de startpagina, nooit zoekparameters of tokens. */
export function shareUrl(loc: Pick<Location, 'origin'> = location) {
  return `${loc.origin}/`;
}

export function QrCode({ text, label }: { text: string; label: string }) {
  const qr = useMemo(() => { try { return qrPath(makeQr(text).matrix); } catch { return null; } }, [text]);
  if (!qr) return <p>Dit adres is te lang voor een QR-code.</p>;
  return (
    <svg className="inst-qr" viewBox={`0 0 ${qr.size} ${qr.size}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <rect width={qr.size} height={qr.size} fill="#fff" />
      <path d={qr.d} fill="#000" />
    </svg>
  );
}

function useStorageProtected() {
  const [persisted, setPersisted] = useState<boolean | null>(null);
  useEffect(() => { navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(null)); }, []);
  const ask = async () => { const ok = await navigator.storage?.persist?.().catch(() => false); setPersisted(!!ok); };
  return { persisted, ask };
}

export function InstallCenter() {
  const [, force] = useState(0);
  const [msg, setMsg] = useState('');
  useEffect(() => onInstallChange(() => force((n) => n + 1)), []);
  const { platform, browser } = useMemo(() => detectPlatform(), []);
  const here = PLATFORM_TARGET[platform];
  const installed = isInstalled();
  const upd = useSyncExternalStore(subscribeUpdate, getUpdateState, getUpdateState);
  const { persisted, ask } = useStorageProtected();
  const url = shareUrl();
  const ordered = here ? [...TARGETS.filter((t) => t.id === here), ...TARGETS.filter((t) => t.id !== here)] : TARGETS;
  const wrongBrowser = (platform === 'iphone' || platform === 'ipad') && browser !== 'safari';

  return (
    <section className="inst-center grid gap-4" aria-labelledby="inst-title">
      <h2 id="inst-title" className="text-xl font-bold">App installeren</h2>

      <div className="card space-y-2" data-testid="inst-status">
        {installed ? (
          <p role="status" className="inst-ok"><CheckCircle2 aria-hidden /> De app is al geïnstalleerd op dit toestel.</p>
        ) : (
          <p>Installeer Mijn Leeravontuur gratis vanuit de browser, zonder app-winkel. Daarna opent ze als een gewone app, ook zonder internet.</p>
        )}
        {!installed && canPromptInstall() && (
          <button className="btn" onClick={async () => {
            const r = await promptInstall();
            setMsg(r === 'accepted' ? 'Gelukt! Zoek het icoon op je startscherm of in het startmenu.' : 'Niet geïnstalleerd. Je kan het later opnieuw proberen.');
          }}>
            <Download aria-hidden /> Installeer de app
          </button>
        )}
        {!installed && wrongBrowser && <p className="inst-tip">Tip: open deze pagina in Safari. Daar lukt het installeren het best.</p>}
        {msg && <p role="status">{msg}</p>}
      </div>

      <div className="inst-grid">
        {ordered.map((t) => (
          <details key={t.id} className="card inst-platform" open={t.id === here && !installed} data-platform={t.id}>
            <summary>
              <span className="font-bold">{t.title}</span> <span className="inst-browser">met {t.browser}</span>
              {t.id === here && <span className="inst-here">dit toestel</span>}
            </summary>
            <ol className="list-decimal pl-6 space-y-1">{t.steps.map((s) => <li key={s}>{s}</li>)}</ol>
            {t.note && <p className="inst-tip">{t.note}</p>}
          </details>
        ))}
      </div>

      <div className="card inst-share">
        <QrCode text={url} label={`QR-code met het adres ${url}`} />
        <div className="space-y-1">
          <h3 className="font-bold">Op een ander toestel openen</h3>
          <p>Scan deze code met de camera van de tablet, gsm of iPad. Of typ het adres:</p>
          <p className="inst-url">{url}</p>
          <p className="inst-tip">Elk toestel bewaart zijn eigen gegevens. Wil je verder op een ander toestel? Maak een back-up (Ouder › Gegevens) of gebruik de synchronisatie.</p>
        </div>
      </div>

      <div className="card space-y-2">
        <h3 className="font-bold">Je gegevens veilig houden</h3>
        <ul className="list-disc pl-6 space-y-1">
          <li>Profielen, punten, huiswerk en woordenlijsten staan enkel op dit toestel (en in de sync als je die aanzette).</li>
          <li>Wis nooit de "sitegegevens" of "websitegegevens" van de app in je browser: dan ben je alles kwijt.</li>
          <li>Maak eerst een back-up voor je een toestel reset, de browser wisselt of de app verwijdert.</li>
        </ul>
        <p className="inst-ok">
          <ShieldCheck aria-hidden />{' '}
          {persisted === true ? 'De browser bewaart de gegevens van de app blijvend.' : persisted === false ? 'De browser mag de gegevens nog opruimen als het toestel vol zit.' : 'Opslagbescherming onbekend in deze browser.'}
        </p>
        {persisted === false && <button className="btn btn-soft" onClick={ask}>Gegevens beschermen</button>}
      </div>

      <div className="card space-y-2" aria-live="polite">
        <h3 className="font-bold">Updates</h3>
        <VersionLine notes />
        {upd.needRefresh ? (
          <>
            <p>Er is een nieuwe versie. Bijwerken wist geen gegevens.</p>
            {upd.lessonActive
              ? <p className="inst-tip">Er is een les bezig. Werk bij als de les gedaan is.</p>
              : <button className="btn" onClick={() => { void applyUpdate(); }}><RefreshCw aria-hidden /> Bijwerken</button>}
          </>
        ) : (
          <p>Je hebt de nieuwste versie. Nieuwe versies komen vanzelf binnen; de app vraagt eerst of ze mag bijwerken, nooit tijdens een les.</p>
        )}
      </div>
    </section>
  );
}

export default InstallCenter;
