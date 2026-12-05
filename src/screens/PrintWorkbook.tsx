import { useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import { useApp } from '../app/AppContext';
import { getProgram, WEEKS } from '../content/program';
import { arabicLesson, ARABIC_LESSONS_PER_LEVEL } from '../content/arabic';
import { ARABIC_LEVELS } from '../content/arabicData';
import { READING_TEXTS } from '../content/dutchData';
import type { Grade, Question, Subject } from '../domain/types';
import { ClockFace } from '../components/Clock';
import { TopBar } from '../components/ui';

interface Book { id: string; title: string; grade?: Grade; subject: Subject; arabicLevels?: number[] }
export const WORKBOOKS: Book[] = [
  { id: 'rek2', title: 'Rekenen – 2de leerjaar', grade: 2, subject: 'rekenen' },
  { id: 'ned2', title: 'Nederlands – 2de leerjaar', grade: 2, subject: 'nederlands' },
  { id: 'wo2', title: 'Wereldoriëntatie – 2de leerjaar', grade: 2, subject: 'wo' },
  { id: 'ar1', title: 'Arabisch en Koranvoorbereiding – startniveau', subject: 'arabisch', arabicLevels: [0, 1, 2, 3, 4, 5, 6] },
  { id: 'rek3', title: 'Rekenen – 3de leerjaar', grade: 3, subject: 'rekenen' },
  { id: 'ned3', title: 'Nederlands – 3de leerjaar', grade: 3, subject: 'nederlands' },
  { id: 'wo3', title: 'Wereldoriëntatie – 3de leerjaar', grade: 3, subject: 'wo' },
  { id: 'ar2', title: 'Arabisch en Koranvoorbereiding – vervolgniveau', subject: 'arabisch', arabicLevels: [7, 8, 9, 10, 11, 12, 13, 14] }
];

interface Sheet { key: string; heading: string; sub: string; questions: Question[] }

export function sheetsFor(book: Book, from: number, to: number): Sheet[] {
  if (book.subject === 'arabisch') {
    return book.arabicLevels!.flatMap((lv) => {
      const qs = Array.from({ length: ARABIC_LESSONS_PER_LEVEL }, (_, i) => arabicLesson(lv, i + 1)).flatMap((l) => l.questions).slice(0, 10);
      return [{ key: `ar${lv}`, heading: `Niveau ${lv + 1}: ${ARABIC_LEVELS[lv].title}`, sub: `${ARABIC_LEVELS[lv].baghdadiStep}. Nog te controleren door een bevoegde leerkracht.`, questions: qs }];
    });
  }
  return getProgram(book.grade!)
    .filter((w) => w.week >= from && w.week <= to)
    .map((w) => ({ key: `w${w.week}`, heading: `Week ${w.week}: ${w.title}`, sub: w.weekGoal, questions: w.lessons.filter((l) => l.subject === book.subject || (w.kind !== 'les' && l.title.includes('mix'))).flatMap((l) => l.questions).filter((q) => q.subject === book.subject) }))
    .filter((s) => s.questions.length > 0);
}

function answerText(q: Question): string {
  switch (q.kind) {
    case 'choice': case 'listen': case 'input': return q.answer;
    case 'order': return q.answer.join(' ');
    case 'clock': return `${q.hours}:${String(q.minutes).padStart(2, '0')}`;
    case 'numberline': return String(q.answer);
  }
}

function PrintQuestion({ q, n }: { q: Question; n: number }) {
  const text = q.visual?.startsWith('text:') ? READING_TEXTS.find((t) => t.id === q.visual!.slice(5)) : null;
  return (
    <li className="mb-5 break-inside-avoid">
      <p className="font-bold">{n}. {q.kind === 'listen' || q.speak ? `${q.prompt} (Een volwassene leest het woord voor.)` : q.prompt}</p>
      {text && <p className="my-2 rounded border p-2">{text.text}</p>}
      {q.visual && !q.visual.includes(':') && <p className={q.rtl ? 'ar text-5xl' : 'text-3xl'} style={{ whiteSpace: 'pre' }}>{q.visual}</p>}
      {q.visual?.startsWith('clock:') && <ClockFace h={Number(q.visual.split(':')[1])} m={Number(q.visual.split(':')[2])} size={130} />}
      {(q.kind === 'choice' || q.kind === 'listen') && (
        <ul className="mt-1 flex flex-wrap gap-x-8 gap-y-1">{q.options.map((o) => <li key={o} className={/[؀-ۿ]/.test(o) ? 'ar text-3xl' : ''}>◯ {o}</li>)}</ul>
      )}
      {q.kind === 'input' && <div className="write-line w-2/3" />}
      {q.kind === 'order' && (<><p>{q.tokens.join('   ·   ')}</p><div className="write-line" /></>)}
      {q.kind === 'clock' && <><p className="text-sm">Teken de wijzers.</p><ClockFace h={12} m={0} size={130} /></>}
      {q.kind === 'numberline' && (
        <svg viewBox="0 0 440 50" className="h-14 w-full max-w-lg" aria-hidden>
          <line x1="10" y1="20" x2="430" y2="20" stroke="#000" strokeWidth="2" />
          {Array.from({ length: (q.max - q.min) / q.step + 1 }, (_, i) => i).map((i, _k, a) => <g key={i}><line x1={10 + (420 / (a.length - 1)) * i} y1="12" x2={10 + (420 / (a.length - 1)) * i} y2="28" stroke="#000" />{(i === 0 || i === a.length - 1) && <text x={10 + (420 / (a.length - 1)) * i} y="45" fontSize="12" textAnchor="middle">{q.min + i * q.step}</text>}</g>)}
        </svg>
      )}
    </li>
  );
}

export function PrintWorkbook() {
  const { go, profiles } = useApp();
  const [bookId, setBookId] = useState(profiles[0] ? `rek${profiles[0].grade}` : 'rek2');
  const [from, setFrom] = useState(1);
  const [to, setTo] = useState(4);
  const book = WORKBOOKS.find((b) => b.id === bookId)!;
  const sheets = useMemo(() => sheetsFor(book, from, to), [book, from, to]);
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
      <div className="mx-auto max-w-[210mm] bg-white px-4 text-black" data-testid="workbook">
        <section className="print-page py-8 text-center">
          <h1 className="text-4xl font-bold">{book.title}</h1>
          <p className="mt-2 text-xl">Mijn Leeravontuur</p>
          <p className="mt-8 text-xl">Naam: ______________________</p>
          {book.subject === 'arabisch' && <p className="mt-6 rounded border p-3 text-base">Dit werkboek bevat geen Koranttekst. Alle Arabische inhoud moet nog nagekeken worden door een bevoegde Arabisch- of Koranleerkracht.</p>}
        </section>
        {sheets.map((s) => (
          <section key={s.key} className="print-page py-6">
            <h2 className="text-2xl font-bold">{s.heading}</h2>
            <p className="mb-4">{s.sub}</p>
            <ol className="text-lg">{s.questions.map((q, i) => <PrintQuestion key={q.id} q={q} n={i + 1} />)}</ol>
          </section>
        ))}
        <section className="py-6">
          <h2 className="text-2xl font-bold">Oplossingen voor ouders</h2>
          {sheets.map((s) => (
            <div key={s.key} className="mt-3 break-inside-avoid">
              <h3 className="font-bold">{s.heading}</h3>
              <ol className="list-decimal pl-6">{s.questions.map((q) => <li key={q.id}><span className={q.rtl && /[؀-ۿ]/.test(answerText(q)) ? 'ar' : ''}>{answerText(q)}</span></li>)}</ol>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
