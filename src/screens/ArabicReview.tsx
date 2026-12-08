// Ouder/leerkracht: Arabische en religieuze inhoud toevoegen en controleren.
import { useEffect, useRef, useState } from 'react';
import { Mic, Square, Trash2, Upload } from 'lucide-react';
import type { ReviewedContent } from '../domain/types';
import { checkAudio, deleteContent, deleteMedia, listContent, saveDraft, saveMedia, setReviewStatus, type ContentDraft } from '../db/contentRepo';
import { LETTERS, SURAHS } from '../content/arabicData';
import { STORY_DRAFTS } from '../content/storyDrafts';
import { AudioPlayer } from '../components/AudioPlayer';

const TYPE_LABEL: Record<Exclude<ReviewedContent['type'], 'lbv-kaart'>, string> = {
  'soera-tekst': 'Soeratekst',
  'audio-recitatie': 'Recitatie (geluid)',
  'audio-letter': 'Letteropname',
  verhaal: 'Verhaal'
};
const STATUS_LABEL = { concept: 'Wacht op controle', goedgekeurd: 'Goedgekeurd', afgekeurd: 'Afgekeurd' } as const;

type Kind = Exclude<ReviewedContent['type'], 'lbv-kaart'>;

export function ArabicReview() {
  const [items, setItems] = useState<ReviewedContent[]>([]);
  const [kind, setKind] = useState<Kind>('soera-tekst');
  const [msg, setMsg] = useState('');
  // Levensbeschouwingskaartjes hebben een eigen nakijkscherm.
  const reload = () => listContent().then((all) => setItems(all.filter((x) => x.type !== 'lbv-kaart')));
  useEffect(() => { reload(); }, []);

  async function loadStories() {
    const have = new Set(items.map((i) => i.id));
    let n = 0;
    for (const s of STORY_DRAFTS) {
      if (have.has(s.id)) continue;
      await saveDraft({ id: s.id, type: 'verhaal', title: s.title, text: s.text, translation: s.value, source: 'Concepttekst uit de app (Mijn Leeravontuur), te controleren', license: 'Vrij te gebruiken en aan te passen' });
      n++;
    }
    setMsg(n ? `${n} conceptverhalen geladen. Ze blijven verborgen tot een leerkracht ze goedkeurt.` : 'De conceptverhalen staan er al.');
    reload();
  }

  return (
    <div className="grid gap-4">
      <section className="card grid gap-2">
        <h2 className="text-xl font-bold">Arabisch en Koran: inhoud en controle</h2>
        <p>De app bevat zelf geen Koranteksten en geen recitaties. Voeg ze hier toe uit een gecontroleerde bron (bijvoorbeeld de tekst van Tanzil.net of materiaal van de eigen leerkracht), altijd met bron en gebruiksrechten.</p>
        <ul className="ml-6 list-disc text-sm">
          <li>Alles start als <strong>wacht op controle</strong> en is dan onzichtbaar voor kinderen.</li>
          <li>Alleen een bevoegde Arabisch- of Koranleerkracht keurt goed. Zijn of haar naam wordt bewaard.</li>
          <li>Wie iets aanpast, zet het automatisch terug naar wacht op controle.</li>
          <li>Gebruik geen computerstem voor recitaties. Alleen echte, gecontroleerde opnames.</li>
          <li>Geluidsbestanden zitten niet in de gewone back-up. Bewaar de originelen zelf.</li>
        </ul>
      </section>

      <section className="card grid gap-3">
        <h3 className="text-lg font-bold">Nieuw toevoegen</h3>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Soort inhoud">
          {(Object.keys(TYPE_LABEL) as Kind[]).map((k) => (
            <button key={k} role="radio" aria-checked={kind === k} className={`btn ${kind === k ? '' : 'btn-soft'}`} onClick={() => setKind(k)}>{TYPE_LABEL[k]}</button>
          ))}
        </div>
        <AddForm key={kind} kind={kind} onSaved={(t) => { setMsg(t); reload(); }} />
        {kind === 'verhaal' && <button className="btn btn-soft justify-self-start" onClick={loadStories}>Conceptverhalen over profeten laden (te controleren)</button>}
        {msg && <p role="status" className="rounded-2xl bg-soft p-3">{msg}</p>}
      </section>

      <section className="card grid gap-3">
        <h3 className="text-lg font-bold">Alle inhoud ({items.length})</h3>
        {items.length === 0 && <p>Nog niets toegevoegd.</p>}
        <ul className="grid gap-3">
          {items.map((it) => <ReviewRow key={it.id + it.updatedAt + it.status} item={it} onChange={reload} />)}
        </ul>
      </section>
    </div>
  );
}

function AddForm({ kind, onSaved }: { kind: Kind; onSaved: (msg: string) => void }) {
  const [surah, setSurah] = useState(SURAHS[0].nr);
  const [letter, setLetter] = useState(0);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [translation, setTranslation] = useState('');
  const [source, setSource] = useState('');
  const [license, setLicense] = useState('');
  const [blob, setBlob] = useState<Blob | null>(null);
  const [err, setErr] = useState('');
  const [recording, setRecording] = useState(false);
  const rec = useRef<MediaRecorder | null>(null);
  const isAudio = kind === 'audio-letter' || kind === 'audio-recitatie';
  // Microfoon altijd vrijgeven als dit formulier verdwijnt.
  useEffect(() => () => { if (rec.current && rec.current.state === 'recording') rec.current.stop(); }, []);
  const s = SURAHS.find((x) => x.nr === surah)!;

  async function startRec() {
    setErr('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      mr.ondataavailable = (e) => chunks.push(e.data);
      mr.onstop = () => { stream.getTracks().forEach((t) => t.stop()); if (rec.current !== mr) return; setBlob(new Blob(chunks, { type: mr.mimeType.split(';')[0] || 'audio/webm' })); setRecording(false); };
      rec.current = mr;
      mr.start();
      setRecording(true);
    } catch {
      setErr('Opnemen lukt niet. Geef de app toegang tot de microfoon of kies een bestand.');
    }
  }

  async function save() {
    setErr('');
    try {
      let mediaId: string | undefined;
      if (isAudio) {
        if (!blob) throw new Error('Kies een geluidsbestand of neem op.');
        const bad = checkAudio(blob);
        if (bad) throw new Error(bad);
      }
      const d: ContentDraft =
        kind === 'soera-tekst' ? { id: `soera-${surah}`, type: kind, title: `Soera ${s.nr}: ${s.name}`, text, translation, source, license }
        : kind === 'audio-recitatie' ? { id: `recitatie-${surah}-${Date.now().toString(36)}`, type: kind, title: title.trim() || `Recitatie soera ${s.name}`, source, license, mediaId: 'x' }
        : kind === 'audio-letter' ? { id: `audio-letter-${LETTERS[letter].ch}`, type: kind, title: `Letter ${LETTERS[letter].name}`, source, license, mediaId: 'x' }
        : { id: `verhaal-${Date.now().toString(36)}`, type: kind, title, text, translation, source, license };
      // Eerst valideren zonder audio op te slaan, daarna pas de audio bewaren.
      const { validateDraft } = await import('../db/contentRepo');
      const v = validateDraft(d);
      if (v) throw new Error(v);
      if (isAudio) mediaId = await saveMedia(blob!);
      try {
        await saveDraft({ ...d, mediaId: isAudio ? mediaId : undefined });
      } catch (e) {
        if (mediaId) await deleteMedia(mediaId);
        throw e;
      }
      onSaved(`${d.title} is bewaard en wacht op controle.`);
      setText(''); setTranslation(''); setTitle(''); setBlob(null);
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  return (
    <div className="grid gap-3">
      {(kind === 'soera-tekst' || kind === 'audio-recitatie') && (
        <label className="grid gap-1 font-bold">Soera
          <select className="option" value={surah} onChange={(e) => setSurah(Number(e.target.value))}>
            {SURAHS.map((x) => <option key={x.nr} value={x.nr}>{x.nr}. {x.name} ({x.nl})</option>)}
          </select>
        </label>
      )}
      {kind === 'audio-letter' && (
        <label className="grid gap-1 font-bold">Letter
          <select className="option" value={letter} onChange={(e) => setLetter(Number(e.target.value))}>
            {LETTERS.map((l, i) => <option key={l.ch} value={i}>{l.ch} {l.name}</option>)}
          </select>
        </label>
      )}
      {(kind === 'verhaal' || kind === 'audio-recitatie') && (
        <label className="grid gap-1 font-bold">Titel
          <input className="option" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={kind === 'verhaal' ? 'Bijvoorbeeld: Profeet Nuh en de boot' : 'Bijvoorbeeld: Recitatie door de eigen leerkracht'} />
        </label>
      )}
      {(kind === 'soera-tekst' || kind === 'verhaal') && (
        <label className="grid gap-1 font-bold">{kind === 'soera-tekst' ? 'Arabische tekst (kopieer uit de bron, niet overtypen)' : 'Verhaal'}
          <textarea className="option min-h-32" dir={kind === 'soera-tekst' ? 'rtl' : 'ltr'} lang={kind === 'soera-tekst' ? 'ar' : 'nl'} value={text} onChange={(e) => setText(e.target.value)} />
        </label>
      )}
      {(kind === 'soera-tekst' || kind === 'verhaal') && (
        <label className="grid gap-1 font-bold">{kind === 'soera-tekst' ? 'Nederlandse betekenis (uit een betrouwbare vertaling)' : 'Wat leren we? (waarde)'}
          <textarea className="option min-h-20" value={translation} onChange={(e) => setTranslation(e.target.value)} />
        </label>
      )}
      {isAudio && (
        <div className="flex flex-wrap items-center gap-2">
          <label className="btn btn-soft cursor-pointer"><Upload aria-hidden /> Bestand kiezen
            <input type="file" accept="audio/*" className="sr-only" onChange={(e) => setBlob(e.target.files?.[0] ?? null)} />
          </label>
          {typeof MediaRecorder !== 'undefined' && (recording
            ? <button className="btn" onClick={() => rec.current?.stop()}><Square aria-hidden /> Stop opname</button>
            : <button className="btn btn-soft" onClick={startRec}><Mic aria-hidden /> Opnemen</button>)}
          {blob && <span className="text-sm">Geluid klaar ({Math.round(blob.size / 1024)} kB)</span>}
        </div>
      )}
      <label className="grid gap-1 font-bold">Bron
        <input className="option" value={source} onChange={(e) => setSource(e.target.value)} placeholder="Bijvoorbeeld: tanzil.net (Uthmani), of: opname juf Amal" />
      </label>
      <label className="grid gap-1 font-bold">Gebruiksrechten
        <input className="option" value={license} onChange={(e) => setLicense(e.target.value)} placeholder="Bijvoorbeeld: Tanzil-licentie (tekst ongewijzigd, met bron), of: toestemming leerkracht" />
      </label>
      {err && <p role="alert" className="font-bold text-red-700">{err}</p>}
      <button className="btn justify-self-start" onClick={save}>Bewaren (wacht op controle)</button>
    </div>
  );
}

function ReviewRow({ item, onChange }: { item: ReviewedContent; onChange: () => void }) {
  const [reviewer, setReviewer] = useState('');
  const [note, setNote] = useState('');
  const [sure, setSure] = useState(false);
  const [err, setErr] = useState('');
  async function decide(status: 'goedgekeurd' | 'afgekeurd') {
    setErr('');
    if (status === 'goedgekeurd' && !sure) { setErr('Vink eerst aan dat een bevoegde leerkracht dit heeft nagekeken.'); return; }
    try { await setReviewStatus(item.id, status, reviewer, note); onChange(); } catch (e) { setErr((e as Error).message); }
  }
  return (
    <li className="rounded-2xl border-2 p-3">
      <div className="flex flex-wrap items-baseline gap-2">
        <strong className="flex-1">{item.title}</strong>
        <span className="text-sm">{TYPE_LABEL[item.type as Kind]}</span>
        <span className={`rounded-full px-2 py-0.5 text-sm font-bold ${item.status === 'goedgekeurd' ? 'bg-green-100 text-green-900' : item.status === 'afgekeurd' ? 'bg-red-100 text-red-900' : 'bg-amber-100 text-amber-900'}`}>{STATUS_LABEL[item.status]}</span>
      </div>
      {item.text && <p className={`mt-2 whitespace-pre-line ${item.type === 'soera-tekst' ? 'ar text-2xl leading-loose' : ''}`} dir={item.type === 'soera-tekst' ? 'rtl' : 'ltr'} lang={item.type === 'soera-tekst' ? 'ar' : 'nl'}>{item.text}</p>}
      {item.translation && <p className="mt-1 text-sm">{item.translation}</p>}
      {item.mediaId && <div className="mt-2"><AudioPlayer mediaId={item.mediaId} label={item.title} /></div>}
      <p className="mt-1 text-sm">Bron: {item.source}. Rechten: {item.license}.{item.reviewer ? ` ${STATUS_LABEL[item.status]} door ${item.reviewer}${item.reviewNote ? `: ${item.reviewNote}` : ''}.` : ''}</p>
      <details className="mt-2">
        <summary className="cursor-pointer font-bold">Controleren</summary>
        <div className="mt-2 grid gap-2">
          <label className="grid gap-1">Naam van de leerkracht die controleert
            <input className="option" value={reviewer} onChange={(e) => setReviewer(e.target.value)} />
          </label>
          <label className="grid gap-1">Opmerking (optioneel)
            <input className="option" value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <label className="flex items-center gap-2"><input type="checkbox" className="h-6 w-6" checked={sure} onChange={(e) => setSure(e.target.checked)} /> Een bevoegde Arabisch- of Koranleerkracht heeft dit nagekeken.</label>
          {err && <p role="alert" className="font-bold text-red-700">{err}</p>}
          <div className="flex flex-wrap gap-2">
            <button className="btn" onClick={() => decide('goedgekeurd')}>Goedkeuren</button>
            <button className="btn btn-soft" onClick={() => decide('afgekeurd')}>Afkeuren</button>
            <button className="btn btn-ghost" onClick={async () => { await deleteContent(item.id); onChange(); }}><Trash2 aria-hidden /> Verwijderen</button>
          </div>
        </div>
      </details>
    </li>
  );
}
