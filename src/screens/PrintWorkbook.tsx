import { useState } from 'react';
import { Printer } from 'lucide-react';
import { useApp } from '../app/AppContext';
import { WEEKS } from '../content/program';
import { WORKBOOKS, WorkbookDocument } from '../print/WorkbookDocument';
import { TopBar } from '../components/ui';

export function PrintWorkbook() {
  const { go, profiles } = useApp();
  const [bookId, setBookId] = useState(profiles[0] ? `rek${profiles[0].grade}` : 'rek2');
  const [from, setFrom] = useState(1);
  const [to, setTo] = useState(4);
  const book = WORKBOOKS.find((b) => b.id === bookId)!;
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
        </div>
      </div>
      <div className="wb-screen"><WorkbookDocument book={book} from={from} to={to} /></div>
    </>
  );
}
