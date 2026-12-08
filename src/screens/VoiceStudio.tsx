// Stemstudio voor ouders: kies de voorleesstem van dit toestel, probeer ze uit,
// stel tempo, toonhoogte en volume in. Alles gratis en lokaal: de app gebruikt
// enkel de stemmen die op het toestel staan (geen betaalde stem, geen sleutel).
import { useEffect, useMemo, useState } from 'react';
import { Check, Globe2, Play, RotateCcw, ShieldCheck, Square, Volume2 } from 'lucide-react';
import { Page, TopBar } from '../components/ui';
import { DEFAULT_VOICE_PREFS, onVoicesChanged, rankVoices, speaker, type RankedVoice, type VoicePrefs } from '../speech/tts';
import { normalizeForSpeech } from '../speech/normalize';
import { useSpeaker } from '../speech/SpeechBar';
import { useHwSettings } from '../homework/useHwSettings';

const SAMPLES: { id: string; label: string; text: string }[] = [
  { id: 'som', label: 'Een som', text: 'Hoeveel is 8 + 5 = ? En 3 × 4 = 12. Wat is 12 : 3?' },
  { id: 'dictee', label: 'Een dicteezin', text: 'Schrijf het woord boterham. Ik eet een boterham met kaas. Boterham.' },
  { id: 'geld', label: 'Geld en breuken', text: 'Een ijsje kost € 2,50. Je eet 1/2 van de taart en ik 1/4.' },
  { id: 'coach', label: 'Lumi moedigt aan', text: 'Goed geprobeerd! We doen het samen, stap voor stap. Je zit in het 2de leerjaar, toch?' }
];

function useVoices() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => (speaker.supported ? window.speechSynthesis.getVoices() : []));
  useEffect(() => {
    if (!speaker.supported) return;
    const load = () => setVoices(window.speechSynthesis.getVoices());
    const off = onVoicesChanged(load);
    const t = setTimeout(load, 600); // sommige browsers laden de stemmen pas later
    return () => { off(); clearTimeout(t); };
  }, []);
  return voices;
}

function Badges({ r }: { r: RankedVoice }) {
  const b = 'rounded-full px-2 py-0.5 text-xs font-bold';
  return (
    <span className="flex flex-wrap gap-1">
      <span className={`${b} bg-soft`}>{r.region === 'Vlaams' ? 'Vlaams (nl-BE)' : r.region === 'Nederlands' ? 'Nederlands (nl-NL)' : r.voice.lang}</span>
      {r.quality === 'natuurlijk' && <span className={`${b} bg-soft`}>klinkt natuurlijk</span>}
      {r.quality === 'robot' && <span className={`${b} bg-soft`}>robotstem</span>}
      <span className={`${b} bg-soft`}>{r.online ? 'online' : 'op dit toestel'}</span>
    </span>
  );
}

export function VoiceStudio({ onBack }: { onBack?: () => void }) {
  const voices = useVoices();
  const snap = useSpeaker();
  const { save } = useHwSettings();
  const [prefs, setPrefsState] = useState<VoicePrefs>(speaker.prefs);
  const [sample, setSample] = useState(SAMPLES[0].id);
  const [own, setOwn] = useState('');
  const text = own.trim() || SAMPLES.find((s) => s.id === sample)!.text;

  const ranked = useMemo(() => rankVoices(voices, 'nl-BE', { allowOnline: prefs.allowOnline }), [voices, prefs.allowOnline]);
  const french = useMemo(() => rankVoices(voices, 'fr-BE', { allowOnline: prefs.allowOnline }), [voices, prefs.allowOnline]);
  const arabicCount = useMemo(() => voices.filter((v) => v.lang.toLowerCase().startsWith('ar')).length, [voices]);
  const current = speaker.supported ? speaker.currentVoice('nl-BE') : undefined;
  const auto = !prefs.voiceURI || !voices.some((v) => v.voiceURI === prefs.voiceURI);
  const speaking = snap.state !== 'stil';

  function update(p: Partial<VoicePrefs>) {
    speaker.setPrefs(p);
    setPrefsState(speaker.prefs);
    // De huiswerkinstellingen (snelheid, stem) gelijk houden, zodat andere schermen hetzelfde gebruiken.
    if ('rate' in p || 'voiceURI' in p) void save({ ...('rate' in p ? { speechRate: speaker.prefs.rate } : {}), ...('voiceURI' in p ? { voiceURI: speaker.prefs.voiceURI } : {}) });
  }
  const tryVoice = (uri?: string, t = text, lang?: string) => speaker.speak(t, { voiceURI: uri, lang });

  if (!speaker.supported) {
    return (
      <Page>
        <TopBar title="Stemstudio" onBack={onBack} />
        <p className="card text-lg">Deze browser kan niet voorlezen. Probeer Chrome op Android, Safari op iPad of Edge op Windows.</p>
      </Page>
    );
  }

  return (
    <Page>
      <TopBar title="Stemstudio" onBack={() => { speaker.stop(); onBack?.(); }} />
      <div className="grid gap-4">
        <section className="card grid gap-3" aria-labelledby="vs-nu">
          <h2 id="vs-nu" className="display flex items-center gap-2 text-2xl"><Volume2 aria-hidden /> Zo klinkt Lumi nu</h2>
          <p className="text-lg">{current ? <>Stem: <b>{current.name}</b> {auto && '(automatisch gekozen)'}</> : 'Geen Nederlandse stem gevonden. Bekijk de tips hieronder.'}</p>
          <fieldset className="flex flex-wrap gap-2">
            <legend className="mb-1 font-bold">Voorbeeld</legend>
            {SAMPLES.map((s) => (
              <button key={s.id} type="button" className={`btn !min-h-11 ${sample === s.id && !own.trim() ? '' : 'btn-soft'}`} aria-pressed={sample === s.id && !own.trim()} onClick={() => { setOwn(''); setSample(s.id); tryVoice(prefs.voiceURI, s.text); }}>{s.label}</button>
            ))}
          </fieldset>
          <label className="grid gap-1 font-bold">Of typ zelf een zin
            <input className="rounded-xl border-2 p-3 text-lg font-normal" value={own} maxLength={300} onChange={(e) => setOwn(e.target.value)} placeholder="bv. 7 × 6 = ? of Het is 14:30." />
          </label>
          <p className="rounded-xl bg-soft p-2 text-sm"><b>Zo leest de stem het:</b> {normalizeForSpeech(text)}</p>
          <div className="flex flex-wrap gap-2">
            <button className="btn" onClick={() => tryVoice(prefs.voiceURI)}><Play aria-hidden /> Luister</button>
            {speaking && <button className="btn btn-soft" onClick={() => speaker.stop()}><Square aria-hidden /> Stop</button>}
          </div>
        </section>

        <section className="card grid gap-3" aria-labelledby="vs-inst">
          <h2 id="vs-inst" className="display text-2xl">Tempo, toonhoogte en volume</h2>
          <label className="grid gap-1 font-bold">Tempo ({Math.round(prefs.rate * 100)}%{prefs.rate < 0.8 ? ', rustig' : prefs.rate > 1 ? ', vlot' : ''})
            <input type="range" min={0.5} max={1.3} step={0.05} value={prefs.rate} onChange={(e) => update({ rate: Number(e.target.value) })} onPointerUp={() => tryVoice(prefs.voiceURI)} />
          </label>
          <label className="grid gap-1 font-bold">Toonhoogte ({Math.round(prefs.pitch * 100)}%)
            <input type="range" min={0.5} max={1.5} step={0.05} value={prefs.pitch} onChange={(e) => update({ pitch: Number(e.target.value) })} onPointerUp={() => tryVoice(prefs.voiceURI)} />
          </label>
          <label className="grid gap-1 font-bold">Volume ({Math.round(prefs.volume * 100)}%)
            <input type="range" min={0.1} max={1} step={0.05} value={prefs.volume} onChange={(e) => update({ volume: Number(e.target.value) })} />
          </label>
          <button className="btn btn-soft justify-self-start" onClick={() => update({ rate: DEFAULT_VOICE_PREFS.rate, pitch: DEFAULT_VOICE_PREFS.pitch, volume: DEFAULT_VOICE_PREFS.volume })}><RotateCcw aria-hidden /> Standaard (iets trager voor kinderen)</button>
          <p className="text-sm">Tip: een tempo van 80 à 90% is voor kinderen van 7 tot 9 jaar meestal het prettigst. Een toonhoogte van 100% klinkt het minst als een robot.</p>
        </section>

        <section className="card grid gap-3" aria-labelledby="vs-lijst">
          <h2 id="vs-lijst" className="display text-2xl">Nederlandse stemmen op dit toestel</h2>
          {ranked.length === 0 && <p>Er staat nog geen Nederlandse stem op dit toestel. Volg de tips hieronder om er gratis een te installeren.</p>}
          <ul className="grid gap-2" role="radiogroup" aria-label="Kies een stem">
            <li className="flex flex-wrap items-center gap-2 rounded-xl border-2 p-3">
              <button role="radio" aria-checked={auto} className={`btn !min-h-11 ${auto ? '' : 'btn-soft'}`} onClick={() => update({ voiceURI: undefined })}>{auto && <Check aria-hidden />} Automatisch</button>
              <span className="flex-1">De app kiest zelf de beste stem{ranked[0] ? `: nu ${ranked[0].voice.name}` : ''}.</span>
            </li>
            {ranked.map((r, i) => {
              const chosen = !auto && prefs.voiceURI === r.voice.voiceURI;
              return (
                <li key={r.voice.voiceURI + i} className="flex flex-wrap items-center gap-2 rounded-xl border-2 p-3">
                  <span className="grid flex-1 gap-1">
                    <b>{r.voice.name}{i === 0 ? ' (beste keuze)' : ''}</b>
                    <Badges r={r} />
                  </span>
                  <button className="btn btn-soft !min-h-11" onClick={() => tryVoice(r.voice.voiceURI)} aria-label={`Probeer ${r.voice.name}`}><Play aria-hidden /> Probeer</button>
                  <button role="radio" aria-checked={chosen} className={`btn !min-h-11 ${chosen ? '' : 'btn-soft'}`} onClick={() => update({ voiceURI: r.voice.voiceURI })}>{chosen && <Check aria-hidden />} Kies</button>
                </li>
              );
            })}
          </ul>
          <label className="flex items-start gap-3">
            <input type="checkbox" className="mt-1 size-6" checked={prefs.allowOnline} onChange={(e) => update({ allowOnline: e.target.checked })} />
            <span><b>Online stemmen automatisch mogen kiezen.</b> Sommige mooie stemmen (bv. "Microsoft … Online (Natural)" in Edge of "Google Nederlands" in Chrome op een computer) werken via internet: de tekst die voorgelezen wordt, gaat dan naar Microsoft of Google. Dat kan ook huiswerktekst zijn. Standaard uit: de app kiest dan eerst een stem die op het toestel zelf werkt. Kies je hierboven zelf een online stem, dan gebruikt de app die.</span>
          </label>
        </section>

        <section className="card grid gap-2" aria-labelledby="vs-talen">
          <h2 id="vs-talen" className="display flex items-center gap-2 text-2xl"><Globe2 aria-hidden /> Frans en Arabisch</h2>
          <p>Frans: {french.length ? `${french.length} stem(men) gevonden. De app kiest automatisch de beste.` : 'geen Franse stem gevonden.'}</p>
          {french[0] && <button className="btn btn-soft justify-self-start" onClick={() => tryVoice(french[0].voice.voiceURI, 'Bonjour ! Je m’appelle Lumi. Un, deux, trois.', french[0].voice.lang)}><Play aria-hidden /> Probeer Frans ({french[0].voice.name})</button>}
          <p>Arabisch: {arabicCount ? `${arabicCount} stem(men) gevonden` : 'geen Arabische stem gevonden'}. Een computerstem wordt enkel gebruikt voor losse letters en woorden, <b>nooit als Koranrecitatie</b>. Recitaties komen enkel uit goedgekeurde opnames van een leerkracht.</p>
        </section>

        <section className="card grid gap-2" aria-labelledby="vs-tips">
          <h2 id="vs-tips" className="display flex items-center gap-2 text-2xl"><ShieldCheck aria-hidden /> Een betere, gratis stem krijgen</h2>
          <p>De app gebruikt de stemmen van je toestel. Die zijn gratis. Hoe mooi Lumi klinkt, hangt dus af van welke stemmen er geïnstalleerd zijn.</p>
          <ul className="grid list-disc gap-2 pl-6">
            <li><b>Android (Samsung, Chrome):</b> Instellingen › Algemeen beheer › (Taal en invoer ›) Tekst-naar-spraak › kies als voorkeursengine <i>Spraakservices van Google</i> › tandwiel › Spraakgegevens installeren › Nederlands (België). Kies daarna hier de stem "Nederlands (België)". Werkt ook zonder internet.</li>
            <li><b>iPad en iPhone (Safari):</b> Instellingen › Toegankelijkheid › Gesproken materiaal › Stemmen › Nederlands › download een stem met <i>(Verbeterd)</i> of <i>(Premium)</i>, bv. Ellen (Vlaams). Herstart daarna Safari.</li>
            <li><b>Windows:</b> Instellingen › Tijd en taal › Spraak › Stemmen toevoegen › Nederlands (België). In <b>Microsoft Edge</b> zie je extra "Online (Natural)" stemmen zoals Dena of Arnaud: die klinken het natuurlijkst, maar werken via internet.</li>
            <li><b>Chromebook en Chrome op een computer:</b> "Google Nederlands" klinkt goed maar werkt online.</li>
            <li>Vermijd stemmen met <b>eSpeak</b> in de naam: die klinken als een robot.</li>
          </ul>
          <p className="text-sm">Geen betaalde stem: de app gebruikt geen betaalde stemdienst (zoals ElevenLabs, Azure, Google Cloud of OpenAI) en heeft er geen sleutel voor. Zo'n dienst kan later enkel met jouw uitdrukkelijke toestemming. Meer uitleg: VOICE_SETUP.md.</p>
        </section>
      </div>
    </Page>
  );
}

export default VoiceStudio;
