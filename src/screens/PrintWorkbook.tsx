import { useState } from 'react';
import { Printer } from 'lucide-react';
import { useApp } from '../app/AppContext';
import { WEEKS } from '../content/program';
import { WORKBOOKS, WorkbookDocument } from '../print/WorkbookDocument';
import { cleanPersonalWords, DYSLEXIA_PRESET, FONT_LABEL, NO_ADAPTATIONS, type Adaptations, type WorkbookFont } from '../print/adapt';
import { listHw, spellingItems } from '../homework/hwRepo';
import { TopBar } from '../components/ui';

const TOGGLES: { key: keyof Pick<Adaptations, 'large' | 'spacious' | 'shortInstructions' | 'syllables' | 'separateAnswers' | 'blackWhite'>; label: string }[] = [
  { key: 'large', label: 'Grotere letters' },
  { key: 'spacious', label: 'Meer regelafstand en schrijfruimte' },
  { key: 'shortInstructions', label: 'Korte instructies' },
  { key: 'syllables', label: 'Lettergrepen markeren (·)' },
  { key: 'separateAnswers', label: 'Aparte antwoordbladen' },
  { key: 'blackWhite', label: 'Zwart-wit' }
];

export function PrintWorkbook() {
  const { go, profiles } = useApp();
  const [bookId, setBookId] = useState(profiles[0] ? `rek${profiles[0].grade}` : 'rek2');
  const [from, setFrom] = useState(1);
  const [to, setTo] = useState(4);
  const [adapt, setAdapt] = useState<Adaptations>(NO_ADAPTATIONS);
  const [wordsText, setWordsText] = useState('');
  const [msg, setMsg] = useState('');
  const book = WORKBOOKS.find((b) => b.id === bookId)!;
  const set = (patch: Partial<Adaptations>) => setAdapt((a) => ({ ...a, ...patch }));
  const effective: Adaptations = adapt.on ? { ...adapt, personalWords: cleanPersonalWords(wordsText.split(/[,\n]/)) } : NO_ADAPTATIONS;

  /** Woorden uit de spellingtrainer en de laatste woordenlijst van een kind (lokaal, niets wordt verstuurd). */
  async function loadWords(childId: string) {
    const [items, lists] = await Promise.all([spellingItems(childId), listHw('wordLists', childId)]);
    const latest = lists.slice().sort((x, y) => y.updatedAt.localeCompare(x.updatedAt))[0];
    const words = cleanPersonalWords([...items.filter((s) => s.correctStreak < 3).map((s) => s.word), ...(latest?.words.map((w) => w.text) ?? [])]);
    setWordsText(words.join(', '));
    setMsg(words.length ? `${words.length} woorden geladen.` : 'Nog geen woorden gevonden voor dit kind.');
  }

  return (
    <>
      <div className="no-print">
        <TopBar title="Werkboeken afdrukken" onBack={() => go({ name: 'parent' })} />
        <div className="mx-auto grid max-w-5xl gap-3 px-4 py-4">
          <p>Kies een werkboek en welke weken. Kies één week voor een los weekblad. Druk af of bewaar als PDF via het afdrukvenster (A4).</p>
          <div className="flex flex-wrap items-end gap-3">
            <label className="grid gap-1"><span className="font-bold">Werkboek</span>
              <select className="option" value={bookId} onChange={(e) => setBookId(e.target.value)}>{WORKBOOKS.map((b) => <option key={b.id} value={b.id}>{b.title}</option>)}</select>
            </label>
            {book.subject !== 'arabisch' && (
              <>
                <label className="grid gap-1"><span className="font-bold">Van week</span><input className="option w-24" type="number" min={1} max={WEEKS} value={from} onChange={(e) => setFrom(Math.max(1, Math.min(WEEKS, Number(e.target.value))))} /></label>
                <label className="grid gap-1"><span className="font-bold">Tot week</span><input className="option w-24" type="number" min={from} max={WEEKS} value={to} onChange={(e) => setTo(Math.max(from, Math.min(WEEKS, Number(e.target.value))))} /></label>
                <button className="btn btn-soft" onClick={() => { setFrom(1); setTo(WEEKS); }}>Heel jaar</button>
              </>
            )}
            <button className="btn" onClick={() => window.print()}><Printer aria-hidden /> Afdrukken of PDF</button>
          </div>

          <fieldset className="card grid gap-3" data-testid="wb-adapt-panel">
            <legend className="px-1 text-lg font-bold">Aangepast werkboek</legend>
            <label className="flex items-center gap-2 font-bold">
              <input type="checkbox" checked={adapt.on} onChange={(e) => setAdapt(e.target.checked ? { ...DYSLEXIA_PRESET, personalWords: [] } : NO_ADAPTATIONS)} />
              Leesvriendelijke versie maken
            </label>
            <p className="text-sm">Bijvoorbeeld bij dyslexie of andere leesmoeilijkheden. U kiest zelf wat helpt; dit is een comfortkeuze, geen behandeling.</p>
            {adapt.on && (
              <>
                <div className="grid gap-2 sm:grid-cols-2">
                  {TOGGLES.map((t) => (
                    <label key={t.key} className="flex items-center gap-2"><input type="checkbox" checked={adapt[t.key]} onChange={(e) => set({ [t.key]: e.target.checked })} /> {t.label}</label>
                  ))}
                </div>
                <label className="grid max-w-xs gap-1"><span className="font-bold">Lettertype</span>
                  <select className="option" value={adapt.font} onChange={(e) => set({ font: e.target.value as WorkbookFont })}>
                    {(Object.keys(FONT_LABEL) as WorkbookFont[]).map((f) => <option key={f} value={f}>{FONT_LABEL[f]}</option>)}
                  </select>
                </label>
                <label className="grid gap-1"><span className="font-bold">Eigen lees- en spellingwoorden (komma's ertussen)</span>
                  <textarea className="option min-h-20" value={wordsText} onChange={(e) => setWordsText(e.target.value)} placeholder="bijvoorbeeld: trein, klein, koud, bakker" />
                </label>
                {profiles.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span>Woorden overnemen van:</span>
                    {profiles.map((p) => <button key={p.id} type="button" className="btn btn-soft" onClick={() => loadWords(p.id)}>{p.name}</button>)}
                    <span role="status" className="text-sm">{msg}</span>
                  </div>
                )}
                <p className="text-sm">De woorden blijven op dit toestel. Er staat geen naam van het kind op het werkboek, tenzij het kind die zelf invult.</p>
              </>
            )}
          </fieldset>
        </div>
      </div>
      <div className="wb-screen"><WorkbookDocument book={book} from={from} to={to} adapt={effective} /></div>
    </>
  );
}
