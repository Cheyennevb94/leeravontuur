// Fase 7: "Mijn schoolrapporten" voor de ouder. Foto/PDF → tekst lokaal
// herkennen → nakijken en corrigeren (naast de foto) → analyse met grafiek →
// oefenvoorstel dat de ouder goedkeurt, aanpast of weigert.
// Standaard blijft alles op dit toestel. Enkel als de ouder "rapporten synchroniseren" aanzet, gaan enkel de nagekeken punten per vak mee naar de eigen gezinscloud (nooit foto's, opmerkingen of herkende tekst).
// bewaard, enkel de door de ouder nagekeken resultaten.
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Camera, Check, FileText, ImagePlus, Keyboard, Loader2, Plus, ScanText, Trash2 } from 'lucide-react';
import type { ChildProfile } from '../../domain/types';
import { autoCrop, blobToCanvas, photoQuality } from '../../ocr/image';
import { recognize } from '../../ocr/ocr';
import { readPdf } from '../../ocr/pdf';
import { checkOcrQuality } from '../../homework/analyze';
import type { OcrResult } from '../../homework/types';
import {
  analyzeReport,
  COMP_MARKS,
  emptyLine,
  lineLabel,
  lineProblem,
  parseReportText,
  previousReport,
  REPORT_SUBJECT_NAMES,
  scoreText,
  suggestedMinutesPerWeek,
  toPercent,
  toRank,
  type ReportLine,
  type ReportScale,
  type ReportSubject,
  type SchoolReport
} from '../../homework/report';
import { deleteReport, listReports, saveReport } from '../../homework/reportRepo';
import { buildLearningPlan } from '../../homework/learningPlan';
import { LearningPlanView, PrintPersonalReport, ProgressChart } from './ReportPlan';
import { uid } from '../../domain/rng';
import { localDay } from '../../domain/dates';

type Step = 'overzicht' | 'bron' | 'lezen' | 'nakijken' | 'analyse';
interface PageDraft { id: string; canvas: HTMLCanvasElement; thumb: string; pdfText?: string }

const field = 'rounded-xl border-2 p-2 font-normal';
const SCALES: { id: ReportScale; label: string }[] = [
  { id: 'punten', label: 'Punten (18/20)' },
  { id: 'procent', label: 'Procent' },
  { id: 'zg', label: 'ZG / G / V / O' },
  { id: 'letters', label: 'A / B / C / D' },
  { id: 'plusmin', label: '++ / + / +/- / -' },
  { id: 'competentie', label: 'Beheerst / werkpunt' },
  { id: 'geen', label: 'Geen score' }
];
const MARKS: Record<'zg' | 'letters' | 'plusmin' | 'competentie', string[]> = { zg: ['ZG', 'G', 'V', 'O'], letters: ['A', 'B', 'C', 'D'], plusmin: ['++', '+', '+/-', '-', '--'], competentie: COMP_MARKS };
const MARK_LABEL: Record<string, string> = { ZG: 'ZG (zeer goed)', G: 'G (goed)', V: 'V (voldoende)', O: 'O (onvoldoende)', sterk: 'sterk beheerst', beheerst: 'beheerst', groeit: 'in ontwikkeling / gedeeltelijk', werkpunt: 'werkpunt', 'nog niet': 'nog niet beheerst' };

export function ReportScanner({ child }: { child: ChildProfile }) {
  const [step, setStep] = useState<Step>('overzicht');
  const [reports, setReports] = useState<SchoolReport[]>([]);
  const [draft, setDraft] = useState<SchoolReport | null>(null);
  const [unparsed, setUnparsed] = useState<string[]>([]);
  const [pages, setPages] = useState<PageDraft[]>([]);
  const [progress, setProgress] = useState('');
  const [warn, setWarn] = useState<string[]>([]);
  const [err, setErr] = useState('');
  const camRef = useRef<HTMLInputElement>(null);
  const galRef = useRef<HTMLInputElement>(null);
  const pdfRef = useRef<HTMLInputElement>(null);

  async function reload() { setReports(await listReports(child.id)); }
  useEffect(() => { reload(); setStep('overzicht'); setDraft(null); setPages([]); }, [child.id]); // eslint-disable-line react-hooks/exhaustive-deps

  function newDraft(source: SchoolReport['source']): SchoolReport {
    const now = new Date().toISOString();
    return { id: uid(), childId: child.id, title: 'Schoolrapport', period: '', date: localDay(), lines: [], teacherComment: '', source, createdAt: now, updatedAt: now };
  }

  async function addFiles(files: FileList | null) {
    setErr('');
    if (!files?.length) return;
    const problems: string[] = [];
    for (const f of Array.from(files).slice(0, 10)) {
      if (f.size > 25 * 1024 * 1024) { setErr('Dit bestand is te groot (max. 25 MB).'); continue; }
      try {
        if (f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')) {
          setProgress('PDF openen…');
          const ps = await readPdf(f, 10);
          setPages((cur) => [...cur, ...ps.map((p) => ({ id: uid(), canvas: p.canvas, thumb: p.canvas.toDataURL('image/jpeg', 0.6), pdfText: p.text }))]);
        } else if (f.type.startsWith('image/')) {
          const c = autoCrop(await blobToCanvas(f));
          const q = photoQuality(c);
          if (!q.ok) problems.push(...q.problems);
          setPages((cur) => [...cur, { id: uid(), canvas: c, thumb: c.toDataURL('image/jpeg', 0.6) }]);
        } else setErr('Kies een foto of een PDF.');
      } catch {
        setErr('Dit bestand kon niet geopend worden.');
      }
    }
    if (problems.length) setErr(`Pagina toegevoegd, maar: ${[...new Set(problems)].join(' ')} Neem eventueel een nieuwe foto.`);
    setProgress('');
  }

  async function readAll() {
    setStep('lezen');
    setErr('');
    const results: OcrResult[] = [];
    for (let i = 0; i < pages.length; i++) {
      const p = pages[i];
      if (p.pdfText && p.pdfText.length > 20) { results.push({ text: p.pdfText, confidence: 100, words: [], lang: 'nld', engine: 'pdf-tekst' }); continue; }
      setProgress(`Pagina ${i + 1} van ${pages.length} lezen…`);
      try {
        results.push(await recognize(p.canvas, { lang: 'nld', onProgress: (x) => setProgress(`Pagina ${i + 1} van ${pages.length}: ${Math.round(x * 100)}%`) }));
      } catch {
        setErr('Het lezen lukte niet op dit toestel. Je kan de resultaten ook zelf invullen.');
      }
    }
    const merged: OcrResult = {
      text: results.map((r) => r.text).join('\n\n'),
      confidence: results.length ? Math.round(results.reduce((s, r) => s + r.confidence, 0) / results.length) : 0,
      words: results.flatMap((r) => r.words),
      lang: 'nld',
      engine: results.length && results.every((r) => r.engine === 'pdf-tekst') ? 'pdf-tekst' : 'tesseract'
    };
    const parsed = parseReportText(merged.text, merged.words);
    const q = checkOcrQuality(merged);
    const notes = q.ok ? [] : [...q.reasons];
    if (!parsed.lines.length) notes.push('Ik vond geen punten of beoordelingen. Vul ze zelf in, of neem een scherpere foto.');
    setWarn(notes);
    const d = newDraft(pages.some((p) => p.pdfText) ? 'pdf' : 'scan');
    setDraft({ ...d, period: parsed.period ?? '', title: parsed.period || 'Schoolrapport', lines: parsed.lines, teacherComment: parsed.teacherComment, ocrConfidence: merged.confidence });
    setUnparsed(parsed.unparsed);
    setProgress('');
    setStep('nakijken');
  }

  function manual() {
    setPages([]); setWarn([]); setUnparsed([]);
    setDraft({ ...newDraft('manueel'), lines: [emptyLine('wiskunde', uid)] });
    setStep('nakijken');
  }

  async function confirmAndSave() {
    if (!draft) return;
    const lines = draft.lines.filter((l) => l.part.trim() || l.scale !== 'geen' || l.comment);
    if (lines.some((l) => lineProblem(l))) { setErr('Niet alle regels zijn volledig. Kijk de rood gemarkeerde regels na.'); return; }
    if (lines.some((l) => !l.confirmed)) { setErr('Bevestig elke regel (vinkje) nadat je hem met het rapport vergeleken hebt.'); return; }
    const r: SchoolReport = { ...draft, lines: lines.map((l) => ({ ...l, unsure: false })), title: draft.title.trim().slice(0, 60) || 'Schoolrapport', period: draft.period.trim().slice(0, 60), teacherComment: draft.teacherComment.trim().slice(0, 2000) };
    await saveReport(r);
    setPages([]); // foto's worden niet bewaard
    setDraft(r);
    await reload();
    setStep('analyse');
  }

  return (
    <section className="grid gap-4" aria-labelledby="rap-title">
      <h2 id="rap-title" className="text-2xl font-bold">Schoolrapporten van {child.name}</h2>
      {step === 'overzicht' && (
        <>
          <p>Scan of fotografeer een rapport, of vul de resultaten zelf in. Je kijkt alles na vóór het bewaard wordt. Alles blijft op dit toestel, tenzij je bij Gezin &amp; apparaten zelf "Ook schoolrapporten synchroniseren" aanzet.</p>
          <div><button className="btn" onClick={() => { setPages([]); setErr(''); setStep('bron'); }}><Plus aria-hidden /> Nieuw rapport</button></div>
          {reports.length === 0 ? <p className="card">Nog geen rapporten bewaard.</p> : (
            <ul className="grid gap-2">
              {[...reports].reverse().map((r) => (
                <li key={r.id} className="card flex flex-wrap items-center gap-2">
                  <span className="flex-1"><strong>{r.title}</strong> · {new Date(r.date + 'T12:00:00').toLocaleDateString('nl-BE')} · {r.lines.length} resultaten{r.plan ? ` · oefenplan ${r.plan.status}` : ''}</span>
                  <button className="btn btn-soft !min-h-11" onClick={() => { setDraft(r); setStep('analyse'); }}>Bekijk analyse</button>
                  <button className="btn btn-soft !min-h-11" onClick={() => { setDraft(r); setPages([]); setUnparsed([]); setWarn([]); setStep('nakijken'); }}>Aanpassen</button>
                  <button className="btn btn-ghost !min-h-11" aria-label={`Verwijder ${r.title}`} onClick={async () => { if (confirm('Dit rapport verwijderen? Staat "Ook schoolrapporten synchroniseren" aan, dan verdwijnt het bij de volgende synchronisatie ook uit de cloud.')) { await deleteReport(child.id, r.id); reload(); } }}><Trash2 aria-hidden size={18} /></button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {step === 'bron' && (
        <div className="grid gap-4">
          <p>Leg het rapport plat in goed licht en fotografeer recht van boven. Meerdere pagina's? Voeg ze één voor één toe. Tip: bedek naam en adres; die zijn niet nodig.</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <button className="tile" onClick={() => camRef.current?.click()}><Camera aria-hidden className="tile-icon" /> Maak een foto</button>
            <button className="tile" onClick={() => galRef.current?.click()}><ImagePlus aria-hidden className="tile-icon" /> Kies een foto</button>
            <button className="tile" onClick={() => pdfRef.current?.click()}><FileText aria-hidden className="tile-icon" /> PDF openen</button>
            <button className="tile" onClick={manual}><Keyboard aria-hidden className="tile-icon" /> Zelf invullen</button>
          </div>
          <input ref={camRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} data-testid="rapport-camera" />
          <input ref={galRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} data-testid="rapport-foto" />
          <input ref={pdfRef} type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} data-testid="rapport-pdf" />
          {progress && <p className="flex items-center gap-2" role="status"><Loader2 className="animate-spin" aria-hidden /> {progress}</p>}
          {err && <p role="alert" className="card">{err}</p>}
          {pages.length > 0 && (
            <div className="card grid gap-3">
              <h3 className="text-xl font-bold">Pagina's ({pages.length})</h3>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {pages.map((p, i) => (
                  <li key={p.id} className="grid gap-2">
                    <img src={p.thumb} alt={`Rapportpagina ${i + 1}`} className="aspect-[3/4] w-full rounded-xl border-2 object-cover" />
                    <button className="btn btn-ghost !min-h-11" onClick={() => setPages((ps) => ps.filter((x) => x.id !== p.id))} aria-label={`Verwijder pagina ${i + 1}`}><Trash2 aria-hidden size={18} /></button>
                  </li>
                ))}
              </ul>
              <div><button className="btn text-xl" onClick={readAll}><ScanText aria-hidden /> Herken de tekst</button></div>
              <p className="text-sm">De tekst wordt op dit toestel gelezen. De foto gaat niet naar het internet en wordt niet bewaard.</p>
            </div>
          )}
          <div><button className="btn btn-ghost" onClick={() => setStep('overzicht')}>Terug</button></div>
        </div>
      )}

      {step === 'lezen' && <p className="card flex items-center gap-2 text-xl" role="status"><Loader2 className="animate-spin" aria-hidden /> {progress || 'Even lezen…'}</p>}

      {step === 'nakijken' && draft && (
        <ReviewStep
          draft={draft}
          setDraft={(d) => { setErr(''); setDraft(d); }}
          pages={pages}
          unparsed={unparsed}
          setUnparsed={setUnparsed}
          warn={warn}
          err={err}
          onSave={confirmAndSave}
          onCancel={() => { setDraft(null); setPages([]); setStep('overzicht'); }}
        />
      )}

      {step === 'analyse' && draft && (
        <AnalysisStep child={child} report={draft} all={reports} onChange={async (r) => { await saveReport(r); setDraft(r); reload(); }} onBack={() => setStep('overzicht')} />
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Nakijken
// ---------------------------------------------------------------------------

function ReviewStep(props: {
  draft: SchoolReport;
  setDraft: (d: SchoolReport) => void;
  pages: PageDraft[];
  unparsed: string[];
  setUnparsed: (u: string[]) => void;
  warn: string[];
  err: string;
  onSave: () => void;
  onCancel: () => void;
}) {
  const { draft, setDraft, pages, unparsed, setUnparsed, warn, err } = props;
  const setLine = (id: string, patch: Partial<ReportLine>) => setDraft({ ...draft, lines: draft.lines.map((l) => (l.id === id ? { ...l, ...patch } : l)) });
  const unsureCount = draft.lines.filter((l) => l.unsure && !l.confirmed).length;

  return (
    <div className="grid gap-4">
      {warn.length > 0 && (
        <div className="card" role="alert">
          <p className="font-bold">Niet alles was goed leesbaar. Er wordt niets verzonnen: vul aan of verbeter waar nodig.</p>
          <ul className="list-disc pl-6">{warn.map((w) => <li key={w}>{w}</li>)}</ul>
        </div>
      )}
      <div className={pages.length ? 'grid gap-4 lg:grid-cols-2' : 'grid gap-4'}>
        {pages.length > 0 && (
          <section className="card grid content-start gap-2" aria-label="Oorspronkelijke rapportpagina's">
            <h3 className="text-xl font-bold">Het rapport</h3>
            {pages.map((p, i) => <img key={p.id} src={p.thumb} alt={`Rapportpagina ${i + 1}`} className="w-full rounded-xl border-2" />)}
          </section>
        )}
        <section className="card grid content-start gap-3" aria-labelledby="nk">
          <h3 id="nk" className="text-xl font-bold">Kijk de resultaten na</h3>
          <p className="text-sm">Vergelijk elke regel met het rapport, verbeter waar nodig en zet een vinkje. {unsureCount > 0 && <strong>{unsureCount} regel(s) met een stippellijn waren onzeker.</strong>}</p>
          <div className="grid gap-2 sm:grid-cols-3">
            <label className="grid gap-1 font-bold">Titel<input className={field} value={draft.title} maxLength={60} onChange={(e) => setDraft({ ...draft, title: e.target.value })} /></label>
            <label className="grid gap-1 font-bold">Periode<input className={field} value={draft.period} maxLength={60} placeholder="bv. Kerstrapport" onChange={(e) => setDraft({ ...draft, period: e.target.value })} /></label>
            <label className="grid gap-1 font-bold">Datum<input type="date" className={field} value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value || draft.date })} /></label>
          </div>
          <ul className="grid gap-3">
            {draft.lines.map((l, i) => {
              const problem = lineProblem(l);
              return (
                <li key={l.id} className={`grid gap-2 rounded-xl border-2 p-3 ${l.unsure && !l.confirmed ? 'border-dashed' : ''} ${problem ? 'border-red-600' : ''}`}>
                  {l.raw && <p className="text-xs">Herkend: <q>{l.raw}</q></p>}
                  {l.unsure && !l.confirmed && <p className="text-sm font-bold" data-testid="onzeker">Onzeker{l.why ? `: ${l.why}` : ''} Vergelijk met het rapport.</p>}
                  <div className="grid gap-2 sm:grid-cols-4">
                    <label className="grid gap-1 text-sm font-bold">Vak
                      <select className={field} value={l.subject} onChange={(e) => setLine(l.id, { subject: e.target.value as ReportSubject, confirmed: false })}>
                        {Object.entries(REPORT_SUBJECT_NAMES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>
                    </label>
                    <label className="grid gap-1 text-sm font-bold">Onderdeel
                      <input className={field} value={l.part} maxLength={60} placeholder="(hele vak)" onChange={(e) => setLine(l.id, { part: e.target.value, confirmed: false })} />
                    </label>
                    <label className="grid gap-1 text-sm font-bold">Schaal
                      <select className={field} value={l.scale} onChange={(e) => setLine(l.id, { scale: e.target.value as ReportScale, mark: undefined, confirmed: false })}>
                        {SCALES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                      </select>
                    </label>
                    <ScoreInput line={l} onChange={(p) => setLine(l.id, { ...p, confirmed: false })} index={i} />
                  </div>
                  <label className="grid gap-1 text-sm font-bold">Opmerking bij dit vak (optioneel)
                    <input className={field} value={l.comment ?? ''} maxLength={200} onChange={(e) => setLine(l.id, { comment: e.target.value || undefined })} />
                  </label>
                  {l.subject === 'levensbeschouwing' && <p className="text-xs">Gevoelig gegeven: blijft enkel op dit toestel en komt niet in het oefenvoorstel.</p>}
                  {problem && <p className="text-sm font-bold" role="alert">{problem}</p>}
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="flex items-center gap-2 font-bold">
                      <input type="checkbox" className="h-6 w-6" checked={l.confirmed} disabled={!!problem} onChange={(e) => setLine(l.id, { confirmed: e.target.checked })} />
                      Klopt met het rapport
                    </label>
                    <button className="btn btn-ghost !min-h-11 ml-auto" aria-label={`Verwijder regel ${lineLabel(l)}`} onClick={() => setDraft({ ...draft, lines: draft.lines.filter((x) => x.id !== l.id) })}><Trash2 aria-hidden size={18} /></button>
                  </div>
                </li>
              );
            })}
          </ul>
          <div><button className="btn btn-soft" onClick={() => setDraft({ ...draft, lines: [...draft.lines, emptyLine('wiskunde', uid)] })}><Plus aria-hidden /> Regel toevoegen</button></div>
          {unparsed.length > 0 && (
            <details>
              <summary className="cursor-pointer font-bold">Niet herkende regels ({unparsed.length})</summary>
              <p className="text-sm">Deze tekst werd niet als resultaat gebruikt (ook geen klasgemiddelden of totalen). Staat er toch een resultaat in? Voeg het toe als regel.</p>
              <ul className="mt-2 grid gap-1">
                {unparsed.map((u, i) => (
                  <li key={`${i}-${u}`} className="flex flex-wrap items-center gap-2">
                    <span className="flex-1 text-sm">{u}</span>
                    <button className="btn btn-soft !min-h-11" onClick={() => { setDraft({ ...draft, lines: [...draft.lines, { ...emptyLine('ander', uid), part: u.slice(0, 60), raw: u, confirmed: false, unsure: true }] }); setUnparsed(unparsed.filter((_, j) => j !== i)); }}>Als regel</button>
                  </li>
                ))}
              </ul>
            </details>
          )}
          <label className="grid gap-1 font-bold">Opmerking van de leerkracht (letterlijk)
            <textarea className={`${field} min-h-24`} value={draft.teacherComment} maxLength={2000} onChange={(e) => setDraft({ ...draft, teacherComment: e.target.value })} />
          </label>
        </section>
      </div>
      {err && <p role="alert" className="card">{err}</p>}
      <div className="flex flex-wrap gap-2">
        <button className="btn text-xl" onClick={props.onSave}><Check aria-hidden /> Bewaar en analyseer</button>
        <button className="btn btn-soft" onClick={() => setDraft({ ...draft, lines: draft.lines.map((l) => (lineProblem(l) || l.unsure ? l : { ...l, confirmed: true })) })}>{draft.lines.some((l) => l.unsure && !l.confirmed) ? 'Alle zekere regels kloppen' : 'Alles klopt'}</button>
        <button className="btn btn-ghost" onClick={props.onCancel}>Annuleren</button>
      </div>
    </div>
  );
}

function ScoreInput({ line: l, onChange, index }: { line: ReportLine; onChange: (p: Partial<ReportLine>) => void; index: number }) {
  const num = (v: string) => (v.trim() === '' ? undefined : Number(v.replace(',', '.')));
  if (l.scale === 'punten')
    return (
      <div className="grid grid-cols-2 gap-1">
        <label className="grid gap-1 text-sm font-bold">Score<input inputMode="decimal" className={field} value={l.score ?? ''} onChange={(e) => onChange({ score: num(e.target.value) })} aria-label={`Score regel ${index + 1}`} /></label>
        <label className="grid gap-1 text-sm font-bold">Op<input inputMode="decimal" className={field} value={l.max ?? ''} onChange={(e) => onChange({ max: num(e.target.value) })} aria-label={`Maximum regel ${index + 1}`} /></label>
      </div>
    );
  if (l.scale === 'procent')
    return <label className="grid gap-1 text-sm font-bold">Procent<input inputMode="decimal" className={field} value={l.score ?? ''} onChange={(e) => onChange({ score: num(e.target.value) })} /></label>;
  if (l.scale === 'geen') return <p className="self-end text-sm">Enkel een opmerking, geen score.</p>;
  return (
    <label className="grid gap-1 text-sm font-bold">Beoordeling
      <select className={field} value={l.mark ?? ''} onChange={(e) => onChange({ mark: e.target.value || undefined })}>
        <option value="">Kies…</option>
        {MARKS[l.scale].map((m) => <option key={m} value={m}>{MARK_LABEL[m] ?? m}</option>)}
      </select>
    </label>
  );
}

// ---------------------------------------------------------------------------
// Analyse en oefenvoorstel
// ---------------------------------------------------------------------------

function AnalysisStep({ child, report, all, onChange, onBack }: { child: ChildProfile; report: SchoolReport; all: SchoolReport[]; onChange: (r: SchoolReport) => void; onBack: () => void }) {
  const prev = useMemo(() => previousReport(all, report), [all, report]);
  const a = useMemo(() => analyzeReport(report, prev), [report, prev]);
  const [chosen, setChosen] = useState<Set<string>>(() => new Set(report.plan?.status === 'geweigerd' ? [] : report.plan?.topics ?? a.recommendations.map((r) => r.topic)));
  const minutes = suggestedMinutesPerWeek(a.recommendations.filter((r) => chosen.has(r.topic)));
  // Persoonlijk leerplan: enkel uit nagekeken regels, enkel leerstof van het eigen leerjaar.
  const plan = useMemo(() => buildLearningPlan(report, all, child.grade, report.plan?.status === 'geweigerd' ? [] : [...chosen]), [report, all, child.grade, chosen]);

  function decide(status: 'goedgekeurd' | 'geweigerd') {
    const topics = status === 'geweigerd' ? [] : a.recommendations.map((r) => r.topic).filter((t) => chosen.has(t));
    const original = a.recommendations.map((r) => r.topic);
    const st = status === 'goedgekeurd' && (topics.length !== original.length) ? 'aangepast' : status;
    onChange({ ...report, plan: { status: st, topics, minutesPerWeek: status === 'geweigerd' ? 0 : minutes, decidedAt: new Date().toISOString() } });
  }

  return (
    <div className="grid gap-4">
      <p className="text-sm">Dit is een hulpmiddel voor jou als ouder, geen officieel rapport en geen beoordeling van je kind. Er wordt geen totaal of gemiddelde berekend.</p>
      <section className="card grid gap-2" aria-labelledby="res">
        <h3 id="res" className="text-xl font-bold">Resultaten: {report.title}{report.period && report.period !== report.title ? ` (${report.period})` : ''}</h3>
        <ReportBars lines={report.lines} />
      </section>
      <div className="grid gap-4 md:grid-cols-2">
        <section className="card grid content-start gap-2" aria-labelledby="sterk">
          <h3 id="sterk" className="text-xl font-bold">Wat goed gaat</h3>
          {a.strengths.length ? <ul className="grid gap-1">{a.strengths.map((s) => <li key={s.lineId}><strong>{s.label}</strong> ({s.score}): {s.text}</li>)}</ul> : <p>Nog geen resultaten met een duidelijke score.</p>}
        </section>
        <section className="card grid content-start gap-2" aria-labelledby="aandacht">
          <h3 id="aandacht" className="text-xl font-bold">Waar oefenen kan helpen</h3>
          {a.attention.length ? <ul className="grid gap-1">{a.attention.map((s) => <li key={s.lineId}><strong>{s.label}</strong> ({s.score}): {s.text}</li>)}</ul> : <p>Geen bijzondere aandachtspunten op dit rapport.</p>}
        </section>
      </div>
      {prev && (
        <section className="card grid gap-2" aria-labelledby="evo">
          <h3 id="evo" className="text-xl font-bold">Evolutie sinds {prev.title} ({new Date(prev.date + 'T12:00:00').toLocaleDateString('nl-BE')})</h3>
          {a.trends.length ? <ul className="grid gap-1">{a.trends.map((t) => <li key={t.label}>{t.direction === 'beter' ? '↑' : t.direction === 'lager' ? '↓' : '→'} {t.text}</li>)}</ul> : <p>Geen onderdelen die met het vorige rapport te vergelijken zijn.</p>}
        </section>
      )}
      {report.teacherComment && (
        <section className="card grid gap-1" aria-labelledby="lk">
          <h3 id="lk" className="text-xl font-bold">Opmerking van de leerkracht (letterlijk)</h3>
          <blockquote className="whitespace-pre-wrap border-l-4 pl-3">{report.teacherComment}</blockquote>
        </section>
      )}
      <section className="card grid gap-2" aria-labelledby="plan">
        <h3 id="plan" className="text-xl font-bold">Oefenvoorstel</h3>
        {a.recommendations.length === 0 ? <p>Geen extra oefeningen nodig volgens dit rapport. Het gewone weekprogramma volstaat.</p> : (
          <>
            <p className="text-sm">Voorstel van de app (geen advies van de school). Kies wat je wil, pas aan of weiger.</p>
            <ul className="grid gap-2">
              {a.recommendations.map((r) => (
                <li key={r.topic}>
                  <label className="flex items-start gap-3 rounded-xl border-2 p-3">
                    <input type="checkbox" className="mt-1 h-6 w-6" checked={chosen.has(r.topic)} onChange={(e) => setChosen((s) => { const n = new Set(s); if (e.target.checked) n.add(r.topic); else n.delete(r.topic); return n; })} />
                    <span>
                      <strong>{r.label}{r.tables?.length ? ` (tafels van ${r.tables.join(', ')})` : ''}</strong>
                      <span className="ml-2 text-sm">{r.kind === 'verkennen' ? 'korte verkenning' : 'gericht oefenen'}</span>
                      <br /><span className="text-sm">{r.reason}</span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
            <p>Voorstel: ongeveer {minutes} minuten per week, in korte beurten van 5 tot 15 minuten.</p>
            <div className="flex flex-wrap gap-2">
              <button className="btn" onClick={() => decide('goedgekeurd')} disabled={chosen.size === 0}><Check aria-hidden /> Goedkeuren</button>
              <button className="btn btn-soft" onClick={() => decide('geweigerd')}>Niet nu</button>
            </div>
            {report.plan && <p role="status" className="text-sm">Oefenplan {report.plan.status} op {new Date(report.plan.decidedAt).toLocaleDateString('nl-BE')}{report.plan.topics.length ? `: ${report.plan.topics.length} onderwerp(en), ±${report.plan.minutesPerWeek} min/week` : ''}.</p>}
          </>
        )}
        {a.notes.length > 0 && <ul className="list-disc pl-6 text-sm">{a.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
        {a.notAnalysed.length > 0 && <p className="text-sm">Zonder score (niet geanalyseerd): {a.notAnalysed.join(', ')}.</p>}
      </section>
      <section className="card grid gap-2" aria-labelledby="leerplan">
        <h3 id="leerplan" className="text-xl font-bold">Persoonlijk leerplan</h3>
        <p className="text-sm">{report.plan?.status === 'goedgekeurd' || report.plan?.status === 'aangepast' ? 'Dit plan heb je goedgekeurd.' : 'Voorstel op basis van de onderwerpen die hierboven aangevinkt zijn.'} Enkel nagekeken resultaten tellen mee.</p>
        <LearningPlanView child={child} plan={plan} />
      </section>
      <section className="card grid gap-2" aria-labelledby="evolutie">
        <h3 id="evolutie" className="text-xl font-bold">Voortgang over je rapporten</h3>
        <ProgressChart reports={all} />
      </section>
      <section className="card grid gap-2" aria-labelledby="afdruk">
        <h3 id="afdruk" className="text-xl font-bold">Afdrukken</h3>
        <p className="text-sm">Een persoonlijk overzicht met het oefenplan, en een oefenblad met oefeningen uit de app voor de gekozen onderwerpen.</p>
        <PrintPersonalReport child={child} report={report} all={all} plan={plan} />
      </section>
      <div><button className="btn btn-ghost" onClick={onBack}>Terug naar de rapporten</button></div>
    </div>
  );
}

/** Eenvoudige horizontale staafjes; elke staaf heeft ook de score als tekst. */
export function ReportBars({ lines }: { lines: ReportLine[] }) {
  const descId = useId();
  const rows = lines
    .filter((l) => !lineProblem(l) && l.scale !== 'geen')
    .map((l) => {
      const pct = toPercent(l);
      const rank = toRank(l);
      const frac = pct !== null ? pct / 100 : rank ? rank.rank / rank.of : null;
      return { id: l.id, label: lineLabel(l), value: scoreText(l), frac };
    })
    .filter((r): r is { id: string; label: string; value: string; frac: number } => r.frac !== null);
  if (!rows.length) return <p>Geen resultaten om te tonen.</p>;
  const rowH = 34, labelW = 46; // procent van de breedte voor het label
  const h = rows.length * rowH;
  return (
    <figure className="grid gap-1">
      <svg width="100%" height={h} role="img" aria-labelledby={descId} className="overflow-visible">
        <desc id={descId}>{rows.map((r) => `${r.label}: ${r.value}`).join('; ')}</desc>
        {rows.map((r, i) => (
          <g key={r.id} transform={`translate(0 ${i * rowH})`}>
            <title>{`${r.label}: ${r.value}`}</title>
            <text x="0" y={rowH / 2 + 5} fontSize="14" fill="var(--c-ink)">{r.label.length > 34 ? r.label.slice(0, 33) + '…' : r.label}</text>
            <rect x={`${labelW}%`} y="8" width={`${100 - labelW - 14}%`} height={rowH - 16} rx="4" fill="var(--c-soft)" />
            <rect x={`${labelW}%`} y="8" width={`${Math.max(1, (100 - labelW - 14) * r.frac)}%`} height={rowH - 16} rx="4" fill="var(--c-primary)" />
            <text x="100%" y={rowH / 2 + 5} fontSize="14" textAnchor="end" fill="var(--c-ink)" fontWeight="bold">{r.value}</text>
          </g>
        ))}
      </svg>
      <figcaption className="text-xs">Staaf = deel van het maximum (bij ZG/G/V/O, A–D en +/- de plaats op die schaal). Schalen zijn niet onderling te vergelijken.</figcaption>
    </figure>
  );
}

