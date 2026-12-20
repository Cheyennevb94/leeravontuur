// Demo zonder account: huiswerkhulp met vier zelfgemaakte voorbeeldbladen.
// Veiligheid: geen camera, geen OCR, geen AI, geen netwerk (enkel de afbeelding van de
// eigen oorsprong, ook offline via de service worker), niets in IndexedDB of web storage.
// Het resultaat is vooraf klaargezet en duidelijk als demo gemarkeerd.
import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Circle, FileText, Lightbulb, ListOrdered, RotateCcw } from 'lucide-react';
import { LumiSays } from '../components/art/Lumi';
import { DEMO_SHEETS, sheetSummary, verdict, type DemoItem, type DemoSheet } from './worksheets';
import './homeworkDemo.css';

const SUBJECT: Record<string, string> = { rekenen: 'Wiskunde', nederlands: 'Nederlands', wo: 'Wereldoriëntatie', arabisch: 'Arabisch', onbekend: 'Gemengd' };
const src = (img: string) => `${import.meta.env.BASE_URL ?? '/'}${img}`;

export function HomeworkDemo() {
  const [sheet, setSheet] = useState<DemoSheet | null>(null);
  const [checked, setChecked] = useState(false);
  const pick = (s: DemoSheet | null) => { setSheet(s); setChecked(false); window.scrollTo?.(0, 0); };

  return (
    <div className="grid gap-4" data-testid="demo-huiswerk">
      <p className="demo-badge" role="note">Demo: vooraf klaargezet resultaat voor een voorbeeldblad. Geen camera, geen AI, er wordt niets verstuurd of bewaard.</p>
      {!sheet ? (
        <section className="card grid gap-3" aria-labelledby="hw-kies">
          <h2 id="hw-kies" className="text-xl font-bold">Kies een voorbeeldblad</h2>
          <p>In de app neemt je kind een foto van het huiswerk. Hier kies je een van onze eigen voorbeeldbladen.</p>
          <ul className="hwdemo-sheets">
            {DEMO_SHEETS.map((s) => (
              <li key={s.id}>
                <button type="button" className="hwdemo-sheet" onClick={() => pick(s)}>
                  <img src={src(s.image)} alt="" width={160} height={220} loading="lazy" />
                  <span><b>{s.title}</b><small>{s.sub}</small></span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <>
          <button type="button" className="btn btn-ghost justify-self-start" onClick={() => pick(null)}><ArrowLeft aria-hidden size={20} /> Ander blad kiezen</button>
          <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <figure className="card grid gap-2">
              <img src={src(sheet.image)} alt={sheet.alt} className="hwdemo-photo" />
              <figcaption className="text-sm">Voorbeeldblad “{sheet.title}” (zelf gemaakt, fictieve naam).</figcaption>
            </figure>
            {!checked ? (
              <section className="card grid content-start gap-3" aria-labelledby="hw-tekst">
                <h2 id="hw-tekst" className="flex items-center gap-2 text-xl font-bold"><FileText aria-hidden /> Zo leest de app dit blad</h2>
                <p className="text-sm">In de app gebeurt het lezen op het toestel zelf, en je kind kijkt de tekst eerst na. Voor de demo staat de tekst al klaar.</p>
                <pre className="hwdemo-text">{sheet.text}</pre>
                <p><b>Vak herkend:</b> {SUBJECT[sheetSummary(sheet).subject] ?? 'Gemengd'} · <b>{sheet.items.length}</b> oefeningen</p>
                <button type="button" className="btn justify-self-start" onClick={() => setChecked(true)}><CheckCircle2 aria-hidden size={20} /> Kijk dit blad na</button>
              </section>
            ) : (
              <Result sheet={sheet} />
            )}
          </div>
        </>
      )}
      <p className="text-sm">In de echte app helpt de coach eerst lokaal op het toestel, met hints in kleine stappen. Een foto blijft op het toestel en wordt na de gekozen bewaartermijn gewist. De AI-coach staat standaard uit; een ouder kiest of hij aan gaat.</p>
    </div>
  );
}

function Result({ sheet }: { sheet: DemoSheet }) {
  const sum = sheetSummary(sheet);
  return (
    <section className="card grid content-start gap-3" aria-labelledby="hw-res" data-testid="demo-resultaat">
      <h2 id="hw-res" className="text-xl font-bold">Demo-resultaat</h2>
      <p className="demo-badge justify-self-start" role="note">Voorbeeld · vooraf berekend · geen echte gegevens</p>
      <LumiSays mood="blij" size={56}>{sum.juist} van de {sum.total} al juist. {sum.nogNiet ? `${sum.nogNiet} keer kijken we samen nog eens. ` : ''}{sum.open ? `${sum.open} nog open.` : ''}</LumiSays>
      <ol className="grid gap-2">
        {sheet.items.map((it) => <ItemRow key={it.id} item={it} />)}
      </ol>
    </section>
  );
}

function ItemRow({ item }: { item: DemoItem }) {
  const v = verdict(item);
  const [hint, setHint] = useState(false);
  const [steps, setSteps] = useState(false);
  const [val, setVal] = useState('');
  const [again, setAgain] = useState<ReturnType<typeof verdict> | null>(null);
  return (
    <li className="hwdemo-item" data-verdict={v}>
      <div className="flex flex-wrap items-center gap-2">
        <b className="flex-1 whitespace-nowrap">{item.label}</b>
        <span className="text-sm">{item.given ? <>Ingevuld: <b>{item.given}</b></> : 'Nog niet ingevuld'}</span>
        <span className="hwdemo-chip">
          {v === 'juist' ? <><CheckCircle2 aria-hidden size={18} /> Juist</> : v === 'open' ? <><Circle aria-hidden size={18} /> Nog open</> : <><RotateCcw aria-hidden size={18} /> Nog eens bekijken</>}
        </span>
      </div>
      {v !== 'juist' && (
        <div className="mt-2 grid gap-2">
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-soft !min-h-11" aria-expanded={hint} onClick={() => setHint((h) => !h)}><Lightbulb aria-hidden size={18} /> Hint</button>
            <button type="button" className="btn btn-soft !min-h-11" aria-expanded={steps} onClick={() => setSteps((s) => !s)}><ListOrdered aria-hidden size={18} /> Stap voor stap</button>
          </div>
          {hint && <p>{item.hint}</p>}
          {steps && <ol className="hwdemo-steps">{item.steps.map((s) => <li key={s}>{s}</li>)}</ol>}
          <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); setAgain(verdict(item, val)); }}>
            <label className="grid gap-1 text-sm font-bold">Probeer opnieuw: {item.label}
              <input className="option !min-h-12 w-44 text-lg" value={val} autoComplete="off" onChange={(e) => { setVal(e.target.value); setAgain(null); }} />
            </label>
            <button type="submit" className="btn !min-h-12">Controleer</button>
          </form>
          {again && <p role="status" className="font-bold">{again === 'juist' ? `Juist! ${item.expected} klopt. Goed gedaan.` : again === 'open' ? 'Typ eerst je antwoord.' : 'Nog niet. Kijk naar de hint of de stappen.'}</p>}
        </div>
      )}
    </li>
  );
}
