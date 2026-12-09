// Samsung-testcentrum: controleert op het echte toestel of alles werkt.
// Een hardwaretest staat pas op "Werkt" als hij op dit toestel echt gelukt is
// (of als de ouder bevestigt dat hij iets hoorde of zag).
import { InstallCard } from '../../pwa/InstallCard';
import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, CircleDashed, XCircle } from 'lucide-react';
import { WritingPad, type WritingPadHandle } from '../../dictation/WritingPad';
import { aiServerCheck, askCoach, cloudConfigured, cloudStatus } from '../../ai/cloud';
import { listenWhisper, whisperEnabled } from '../../speech/whisper';
import { loadVoices, rankVoices } from '../../speech/tts';
import { VersionLine } from '../../components/VersionLine';

type Status = 'werkt' | 'werkt-niet' | 'te-testen';
interface Result { status: Status; note?: string; at?: string }
const KEY = 'leeravontuur-testcentrum';
const load = (): Record<string, Result> => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { return {}; } };

const TESTS: { id: string; title: string; help: string }[] = [
  { id: 'camera', title: 'Camera', help: 'Tik op "Test" en neem een foto. Lukt het niet? Geef de app toegang tot de camera: Instellingen › Apps › Chrome › Machtigingen › Camera › Toestaan.' },
  { id: 'upload', title: 'Foto uit de galerij', help: 'Kies een bestaande foto. Lukt het niet? Geef Chrome toegang tot foto\'s en video\'s.' },
  { id: 'microfoon', title: 'Microfoon', help: 'Tik op "Test" en praat 3 seconden. Lukt het niet? Instellingen › Apps › Chrome › Machtigingen › Microfoon › Toestaan.' },
  { id: 'luidspreker', title: 'Luidsprekers', help: 'Je hoort een korte toon. Niets gehoord? Zet het volume hoger en controleer of de tablet niet op stil staat.' },
  { id: 'stem-nl', title: 'Nederlandse stem', help: 'Niets gehoord of een Engelse stem? Instellingen › Algemeen beheer › Tekst-naar-spraak › Voorkeursengine (Google) › taal Nederlands (België) en download de stem.' },
  { id: 'stem-be', title: 'Vlaamse stem (nl-BE)', help: 'Geen Vlaamse stem? Installeer in Google Spraakservices de taal "Nederlands (België)". Een Nederlandse stem werkt ook.' },
  { id: 'stem-ar', title: 'Arabische stem (enkel letters)', help: 'Installeer in Google Spraakservices de taal Arabisch. Wordt nooit gebruikt voor Koranrecitatie.' },
  { id: 'whisper', title: 'Spraakherkenning op de tablet (Whisper)', help: 'Zet eerst Whisper aan bij AI & privacy. Tik op "Test", zeg 5 seconden lang "Hoeveel is acht plus vijf" en kijk of de tekst klopt.' },
  { id: 'spen', title: 'S Pen', help: 'Schrijf met de S Pen op het bord. Wordt de pen niet herkend? Controleer of de S Pen aan staat (Instellingen › Geavanceerde functies › S Pen).' },
  { id: 'touch', title: 'Touchscreen', help: 'Schrijf met je vinger op het bord.' },
  { id: 'handschrift', title: 'Handschriftherkenning', help: 'Schrijf "kat" op het bord en tik op "Lees". De tablet leest handschrift niet altijd goed; daarom keurt een ouder twijfelgevallen.' },
  { id: 'ocr', title: 'Tekstherkenning (OCR)', help: 'De app leest een voorbeeldzin. Lukt het niet? Open de app één keer met internet zodat de leesbestanden geladen worden.' },
  { id: 'ai', title: 'AI-verbinding (gratis controle)', help: 'Controleert de server zonder betaalde vraag. Lukt het niet? Koppel eerst de tablet (Gezin & apparaten › Dit toestel koppelen).' },
  { id: 'ai-mini', title: 'AI-coach: één kleine betaalde test', help: 'Stuurt één verzonnen rekenvraag (8 + 5) naar de online coach met het goedkoopste model. Kost minder dan € 0,01 en telt mee in het budget. Zet eerst de AI-coach aan.' },
  { id: 'supabase', title: 'Verbinding met de cloud', help: 'Lukt het niet? Controleer het internet of koppel de tablet opnieuw.' },
  { id: 'offline', title: 'Werkt zonder internet', help: 'Open de app één keer met internet. Daarna werkt ze ook offline.' },
  { id: 'sync', title: 'Synchronisatie', help: 'Koppel de tablet en tik op "Nu synchroniseren" in AI & privacy.' },
  { id: 'installatie', title: 'App geïnstalleerd', help: 'Open de app in Chrome › menu (⋮) › "App installeren" of "Toevoegen aan startscherm".' },
  { id: 'updates', title: 'Veilige updates', help: 'De app zoekt zelf naar updates en vraagt pas bij te werken als er geen les bezig is. Er moet een service worker actief zijn.' },
  { id: 'kaart3d', title: '3D-avonturenkaart', help: 'Test of dit toestel het 3D-eiland kan tonen. Lukt het niet of wordt de tablet traag? Kies op de kaart "Gewone kaart": die werkt altijd.' },
  { id: 'opslag', title: 'Gegevens blijvend bewaard', help: 'Vraagt de browser om de voortgang niet automatisch op te ruimen. Wis nooit de sitegegevens van de app.' }
];

export function TestCenter() {
  const [res, setRes] = useState<Record<string, Result>>(load);
  const [busy, setBusy] = useState<string | null>(null);
  const [handOcr, setHandOcr] = useState('');
  const pad = useRef<WritingPadHandle>(null);
  const cam = useRef<HTMLInputElement>(null);
  const gal = useRef<HTMLInputElement>(null);
  const set = (id: string, status: Status, note?: string) => setRes((r) => { const n = { ...r, [id]: { status, note, at: new Date().toISOString() } }; localStorage.setItem(KEY, JSON.stringify(n)); return n; });
  useEffect(() => {
    // Automatische controles die geen handeling vragen
    if (matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone) set('installatie', 'werkt');
    navigator.serviceWorker?.getRegistration().then((r) => { if (r?.active) { set('updates', 'werkt', 'Service worker actief'); set('offline', 'werkt', 'Bestanden staan op het toestel'); } });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function run(id: string) {
    setBusy(id);
    try {
      switch (id) {
        case 'camera': cam.current?.click(); break;
        case 'upload': gal.current?.click(); break;
        case 'whisper': {
          if (!whisperEnabled()) { set(id, 'te-testen', 'Whisper staat nog uit (AI & privacy).'); break; }
          const l = listenWhisper({ maxMs: 5000 });
          if (!l) { set(id, 'werkt-niet', 'Deze browser kan het niet.'); break; }
          const r = await l.result;
          set(id, 'te-testen', r ? `Herkend: "${r.text}". Klopt dit? Tik Ja of Nee.` : 'Niets herkend. Probeer opnieuw, wat luider.');
          break;
        }
        case 'microfoon': {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const ctx = new AudioContext();
          const an = ctx.createAnalyser();
          ctx.createMediaStreamSource(stream).connect(an);
          const buf = new Uint8Array(an.fftSize);
          let peak = 0;
          const t0 = Date.now();
          while (Date.now() - t0 < 3000) {
            an.getByteTimeDomainData(buf);
            for (const v of buf) peak = Math.max(peak, Math.abs(v - 128));
            await new Promise((r) => setTimeout(r, 50));
          }
          stream.getTracks().forEach((t) => t.stop()); // microfoon meteen weer uit
          await ctx.close();
          set(id, peak > 8 ? 'werkt' : 'werkt-niet', peak > 8 ? 'Geluid opgevangen' : 'Geen geluid opgevangen');
          break;
        }
        case 'luidspreker': {
          const ctx = new AudioContext();
          const o = ctx.createOscillator(); o.frequency.value = 660; o.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.6);
          break; // ouder bevestigt
        }
        case 'stem-nl': case 'stem-be': case 'stem-ar': {
          // Dezelfde stemmenlijst en regels als de Stemstudio (wachten tot de stemmen geladen zijn, nl_BE = nl-BE).
          const all = await loadVoices(5000);
          const ranked = id === 'stem-ar' ? rankVoices(all, 'ar') : rankVoices(all, 'nl-BE').filter((r) => id === 'stem-nl' || r.region === 'Vlaams');
          if (!ranked.length) { set(id, 'werkt-niet', id === 'stem-be' && rankVoices(all, 'nl-BE').length ? 'Wel een Nederlandse stem, maar geen Vlaamse (nl-BE). Dat mag: Lumi gebruikt dan de Nederlandse.' : 'Geen stem gevonden voor deze taal'); break; }
          const u = new SpeechSynthesisUtterance(id === 'stem-ar' ? 'ب' : 'Hallo, ik ben Lumi. Zullen we samen oefenen?');
          u.voice = (ranked.find((r) => !r.online) ?? ranked[0]).voice; u.lang = u.voice.lang; u.rate = 0.9;
          speechSynthesis.cancel(); speechSynthesis.speak(u);
          set(id, 'te-testen', `Stem: ${u.voice.name}. Hoorde je ze? Bevestig hieronder.`);
          break;
        }
        case 'handschrift': {
          const c = pad.current?.exportForOcr();
          if (!c) { set(id, 'te-testen', 'Schrijf eerst iets op het bord.'); break; }
          const { recognize } = await import('../../ocr/ocr');
          const r = await recognize(c, { mode: 'woord' });
          setHandOcr(r.text.trim());
          set(id, 'te-testen', `De tablet las: "${r.text.trim() || '(niets)'}" (zekerheid ${Math.round(r.confidence)}%). Klopt dat? Bevestig hieronder.`);
          break;
        }
        case 'ocr': {
          const c = document.createElement('canvas'); c.width = 900; c.height = 160;
          const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, 900, 160); g.fillStyle = '#000'; g.font = '56px sans-serif'; g.fillText('De kat slaapt op de bank.', 30, 100);
          const { recognize } = await import('../../ocr/ocr');
          const r = await recognize(c, { mode: 'regel' });
          set(id, /kat\s+slaapt/i.test(r.text) ? 'werkt' : 'werkt-niet', `Gelezen: "${r.text.trim()}"`);
          break;
        }
        case 'ai-mini': {
          const r = await askCoach({ mode: 'uitleg', grade: 2, subject: 'rekenen', exerciseText: 'Reken uit.\n8 + 5 =', childMessage: 'Ik snap het niet.', attempts: 0 });
          if (r.ok) set(id, 'werkt', `Coach antwoordde (${r.usage.model}, ± € ${r.usage.costEur.toFixed(4).replace('.', ',')}): "${r.reply.say.slice(0, 120)}"`);
          else set(id, 'werkt-niet', r.message);
          break;
        }
        case 'ai': { const r = await aiServerCheck(); set(id, r.ok ? 'werkt' : 'werkt-niet', r.message); break; }
        case 'supabase': {
          if (!cloudConfigured()) { set(id, 'werkt-niet', 'Deze versie draait zonder cloud.'); break; }
          const s = await cloudStatus();
          set(id, s.signedIn && s.familyId ? 'werkt' : 'werkt-niet', s.signedIn ? (s.familyId ? `Gekoppeld als ${s.role}` : 'Aangemeld, nog geen gezin') : 'Niet gekoppeld');
          break;
        }
        case 'sync': {
          const { syncTablet } = await import('../../sync/sync');
          const r = await syncTablet();
          set(id, r ? 'werkt' : 'werkt-niet', r ? `${r.pushed} verstuurd, ${r.pulled} ontvangen` : 'Niet gekoppeld');
          break;
        }
        case 'offline': {
          const keys = await caches.keys();
          set(id, keys.length ? 'werkt' : 'werkt-niet', keys.length ? 'Bestanden staan op het toestel' : 'Nog niet klaar voor offline gebruik');
          break;
        }
        case 'installatie': set(id, matchMedia('(display-mode: standalone)').matches ? 'werkt' : 'te-testen', 'Open de app via het icoon op je startscherm en test opnieuw.'); break;
        case 'kaart3d': {
          const { supports3D } = await import('../../components/map3d/layout');
          const mem = (navigator as { deviceMemory?: number }).deviceMemory;
          set(id, supports3D() ? 'werkt' : 'werkt-niet', supports3D() ? `WebGL aanwezig${mem ? `, ${mem} GB geheugen` : ''}. Kijk zelf of het eiland vlot draait.` : 'Geen 3D op dit toestel: de gewone kaart wordt gebruikt.');
          break;
        }
        case 'opslag': {
          const ok = (await navigator.storage?.persist?.()) ?? false;
          set(id, ok ? 'werkt' : 'te-testen', ok ? 'De browser bewaart de gegevens blijvend.' : 'De browser gaf (nog) geen blijvende opslag. Installeer de app op het startscherm en test opnieuw.');
          break;
        }
        case 'updates': { const r = await navigator.serviceWorker?.getRegistration(); await r?.update(); set(id, r ? 'werkt' : 'werkt-niet', r ? 'Gecontroleerd op updates' : 'Geen service worker'); break; }
      }
    } catch (e) {
      set(id, 'werkt-niet', (e as Error).name === 'NotAllowedError' ? 'Geen toestemming gegeven.' : 'Dit lukte niet op dit toestel.');
    } finally {
      setBusy(null);
    }
  }

  const needsConfirm = new Set(['luidspreker', 'stem-nl', 'stem-be', 'stem-ar', 'handschrift', 'whisper']);
  const icon = (s?: Status) => (s === 'werkt' ? <CheckCircle2 aria-hidden className="text-green-700" /> : s === 'werkt-niet' ? <XCircle aria-hidden className="text-red-700" /> : <CircleDashed aria-hidden />);
  const label = (s?: Status) => (s === 'werkt' ? 'Werkt' : s === 'werkt-niet' ? 'Werkt niet' : 'Nog te testen');
  const done = TESTS.filter((t) => res[t.id]?.status === 'werkt').length;

  return (
    <div className="grid gap-4">
      <InstallCard />
      <section className="card grid gap-2">
        <h2 className="display text-2xl">Testcentrum voor dit toestel</h2>
        <p>{done} van {TESTS.length} onderdelen werken op dit toestel. Een test staat pas op "Werkt" als hij hier echt gelukt is.</p>
        <VersionLine notes />
        <input ref={cam} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { if (e.target.files?.[0]) set('camera', 'werkt', 'Foto genomen'); e.target.value = ''; }} />
        <input ref={gal} type="file" accept="image/*" className="hidden" onChange={(e) => { if (e.target.files?.[0]) set('upload', 'werkt', 'Foto gekozen'); e.target.value = ''; }} />
      </section>
      <section className="card grid gap-2">
        <h3 className="font-bold">Schrijfbord voor de S Pen-, touch- en handschrifttest</h3>
        <WritingPad ref={pad} height={180} label="Testbord" onInput={(t) => { if (t === 'pen') set('spen', 'werkt', 'Pen herkend'); if (t === 'touch') set('touch', 'werkt', 'Vinger herkend'); }} />
        {handOcr && <p className="text-sm">Laatst gelezen: “{handOcr}”</p>}
      </section>
      <ul className="grid gap-2">
        {TESTS.map((t) => {
          const r = res[t.id];
          return (
            <li key={t.id} className="card grid gap-2">
              <div className="flex flex-wrap items-center gap-3">
                {icon(r?.status)}
                <span className="flex-1 font-bold">{t.title}</span>
                <span className="text-sm">{label(r?.status)}</span>
                <button className="btn btn-soft !min-h-10" disabled={busy !== null} onClick={() => run(t.id)}>{busy === t.id ? 'Bezig…' : 'Test'}</button>
              </div>
              {r?.note && <p className="text-sm">{r.note}</p>}
              {needsConfirm.has(t.id) && (
                <div className="flex flex-wrap gap-2">
                  <button className="btn btn-ghost !min-h-10" onClick={() => set(t.id, 'werkt', 'Bevestigd door een ouder')}>Ja, dat werkt</button>
                  <button className="btn btn-ghost !min-h-10" onClick={() => set(t.id, 'werkt-niet', 'Niet gelukt volgens een ouder')}>Nee</button>
                </div>
              )}
              {r?.status === 'werkt-niet' && <p className="rounded-xl bg-soft p-2 text-sm">{t.help}</p>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
