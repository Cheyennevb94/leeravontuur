// Huiswerkscanner: foto maken of kiezen, meerdere pagina's, PDF importeren,
// bewerken, tekst herkennen (lokaal), controleren en oefeningen kiezen.
import { useEffect, useRef, useState } from 'react';
import { coachGrade } from '../../domain/grades';
import { Camera, FileText, ImagePlus, Keyboard, Loader2, Trash2, Pencil, ScanText, Sparkles } from 'lucide-react';
import { useApp } from '../../app/AppContext';
import { Page, TopBar } from '../../components/ui';
import { LumiSays } from '../../components/art/Lumi';
import { ImageEditor } from './ImageEditor';
import { autoCrop, blobToCanvas, canvasToBlob, photoQuality } from '../../ocr/image';
import { recognize } from '../../ocr/ocr';
import { readPdf } from '../../ocr/pdf';
import { checkOcrQuality, splitExercises, type QualityCheck } from '../../homework/analyze';
import { expiryFor, newWordList, cleanWords, putHw } from '../../homework/hwRepo';
import { useHwSettings } from '../../homework/useHwSettings';
import { askCoach, cloudConfigured } from '../../ai/cloud';
import { looksLikeInjection } from '../../ai/privacy';
import type { Exercise, Homework, HwSubject, OcrResult, ScanPage } from '../../homework/types';
import { AREA_LABEL, AREAS, areaToSubject, classifyText, isMathArea, topicOf, type HwArea } from '../../homework/classify';
import { findMathTasks } from '../../homework/mathParse';
import { exercisesFromAi } from '../../homework/aiTasks';
import { looksUnclear } from '../../homework/assist';
import { uid } from '../../domain/rng';

export type ScanPurpose = 'help' | 'verbeter' | 'woordenlijst' | 'lezen';
const TITLES: Record<ScanPurpose, string> = { help: 'Help met mijn huiswerk', verbeter: 'Verbeter mijn huiswerk', woordenlijst: 'Woordenlijst inscannen', lezen: 'Leestekst inscannen' };

interface PageDraft { id: string; canvas: HTMLCanvasElement; thumb: string; ocr?: OcrResult; pdfText?: string }

export function ScanFlow({ purpose }: { purpose: ScanPurpose }) {
  const { child, go } = useApp();
  const { settings } = useHwSettings();
  const [pages, setPages] = useState<PageDraft[]>([]);
  const [editing, setEditing] = useState<number | null>(null);
  const [step, setStep] = useState<'pagina' | 'lezen' | 'controle'>('pagina');
  const [lang, setLang] = useState<'nld' | 'ara' | 'nld+ara'>(purpose === 'woordenlijst' || purpose === 'lezen' ? 'nld' : 'nld');
  const [progress, setProgress] = useState<string>('');
  const [text, setText] = useState('');
  const [quality, setQuality] = useState<QualityCheck | null>(null);
  const [unsure, setUnsure] = useState<string[]>([]);
  /** Vak van het blad: geraden of door het kind gekozen. 'onbekend' = nog kiezen (nooit stil Nederlands). */
  const [area, setArea] = useState<HwArea>('onbekend');
  const [areaChosen, setAreaChosen] = useState(false);
  const [guess, setGuess] = useState<HwArea>('onbekend');
  const [also, setAlso] = useState<HwArea[]>([]);
  /** Vak per opdracht dat het kind zelf aanpaste (sleutel = id van de opdracht). */
  const [exAreas, setExAreas] = useState<Record<string, HwArea>>({});
  /** Opdrachten zoals de online coach ze las (blijven gelden tot de tekst verandert). */
  const [aiEx, setAiEx] = useState<{ text: string; exercises: Exercise[] } | null>(null);
  const [title, setTitle] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [err, setErr] = useState('');
  const [aiNote, setAiNote] = useState('');
  const camRef = useRef<HTMLInputElement>(null);
  const galRef = useRef<HTMLInputElement>(null);
  const pdfRef = useRef<HTMLInputElement>(null);
  const baseExercises: Exercise[] = aiEx && aiEx.text === text ? aiEx.exercises : splitExercises(text);
  const exercises: Exercise[] = baseExercises.map((e) => {
    const own = exAreas[e.id];
    if (own) return { ...e, area: own, areaConfirmed: true, topic: topicOf(own, e.text, isMathArea(own) ? findMathTasks(e.text)[0] : undefined) };
    // Opdracht zonder eigen signaal neemt het gekozen vak van het blad over.
    if ((e.area ?? 'onbekend') === 'onbekend' && area !== 'onbekend') return { ...e, area, topic: topicOf(area, e.text) };
    return e;
  });
  const subject: HwSubject = purpose === 'woordenlijst' || purpose === 'lezen' ? 'nederlands' : areaToSubject(area);
  const needsChoice = (purpose === 'help' || purpose === 'verbeter') && area === 'onbekend' && exercises.some((e) => (e.area ?? 'onbekend') === 'onbekend');

  useEffect(() => { if (purpose === 'help' || purpose === 'verbeter') setSelected(new Set(exercises.map((e) => e.id))); }, [text]); // eslint-disable-line react-hooks/exhaustive-deps

  // Getypte of verbeterde tekst: vak opnieuw raden zolang het kind zelf nog niets koos.
  useEffect(() => {
    if (areaChosen || step !== 'controle' || purpose === 'woordenlijst' || purpose === 'lezen') return;
    const g = classifyText(text);
    setGuess(g.area); setAlso(g.also); setArea(g.area);
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!child) return null;

  async function addFiles(files: FileList | null) {
    setErr('');
    if (!files?.length) return;
    for (const f of Array.from(files).slice(0, 10)) {
      if (f.size > 25 * 1024 * 1024) { setErr('Dit bestand is te groot (max. 25 MB).'); continue; }
      try {
        if (f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')) {
          setProgress('PDF openen…');
          const ps = await readPdf(f, 10);
          setPages((cur) => [...cur, ...ps.map((p) => ({ id: uid(), canvas: p.canvas, thumb: p.canvas.toDataURL('image/jpeg', 0.5), pdfText: p.text }))]);
        } else if (f.type.startsWith('image/')) {
          const c = autoCrop(await blobToCanvas(f)); // blad automatisch uitsnijden (aanpasbaar via Bewerk)
          const q = photoQuality(c);
          if (!q.ok) setErr(`Blad toegevoegd, maar: ${q.problems.join(' ')} Je kan een nieuwe foto nemen of toch verdergaan.`);
          setPages((cur) => [...cur, { id: uid(), canvas: c, thumb: c.toDataURL('image/jpeg', 0.5) }]);
        } else setErr('Kies een foto of een PDF.');
      } catch {
        setErr('Dit bestand kon niet geopend worden.');
      }
    }
    setProgress('');
  }

  async function readAll() {
    setStep('lezen');
    setErr('');
    const out: PageDraft[] = [];
    const all: OcrResult[] = [];
    for (let i = 0; i < pages.length; i++) {
      const p = pages[i];
      if (p.pdfText && p.pdfText.length > 20) {
        // Digitale PDF: de tekst zit er exact in, OCR is niet nodig.
        const r: OcrResult = { text: p.pdfText, confidence: 100, words: [], lang, engine: 'pdf-tekst' };
        out.push({ ...p, ocr: r }); all.push(r); continue;
      }
      setProgress(`Pagina ${i + 1} van ${pages.length} lezen…`);
      try {
        const r = await recognize(p.canvas, { lang, onProgress: (x) => setProgress(`Pagina ${i + 1} van ${pages.length}: ${Math.round(x * 100)}%`) });
        out.push({ ...p, ocr: r }); all.push(r);
      } catch {
        setErr('Het lezen lukte niet op dit toestel. Je kunt de tekst ook zelf typen.');
        out.push(p);
      }
    }
    setPages(out);
    const joined = all.map((r) => r.text).join('\n\n');
    const merged: OcrResult = { text: joined, confidence: all.length ? Math.round(all.reduce((s, r) => s + r.confidence, 0) / all.length) : 0, words: all.flatMap((r) => r.words), lang, engine: all.every((r) => r.engine === 'pdf-tekst') && all.length ? 'pdf-tekst' : 'tesseract' };
    finishReading(merged);
  }

  function finishReading(r: OcrResult) {
    setText(r.text);
    const q = checkOcrQuality(r);
    setQuality(q);
    setUnsure([...new Set(r.words.filter((w) => w.conf < 60).map((w) => w.text))].slice(0, 30));
    const g = classifyText(r.text);
    setGuess(g.area);
    setAlso(g.also);
    setExAreas({});
    setAreaChosen(false);
    setArea(purpose === 'woordenlijst' ? 'dictee' : purpose === 'lezen' ? 'begrijpend-lezen' : g.area);
    setTitle(purpose === 'woordenlijst' ? 'Woordenlijst' : purpose === 'lezen' ? 'Leestekst' : `Huiswerk ${new Date().toLocaleDateString('nl-BE')}`);
    setProgress('');
    setStep('controle');
  }

  /** Online lezen (beter voor handschrift), enkel met toestemming voor foto's. */
  async function readWithAi() {
    if (!pages[0]) return;
    setAiNote('');
    setProgress('De online coach leest het blad…');
    const blob = await canvasToBlob(shrink(pages[0].canvas, 1600), 'image/jpeg', 0.8);
    const data = await blobToBase64(blob);
    const base = { grade: coachGrade(child!.grade), exerciseText: '', image: { mime: 'image/jpeg' as const, data } };
    // Huiswerk: elke opdracht apart met vak en hulp (gestructureerde uitvoer). Arabisch: eigen leesmodus.
    const wantTasks = lang === 'nld' && (purpose === 'help' || purpose === 'verbeter');
    let res = await askCoach({ ...base, mode: wantTasks ? 'huiswerk-analyse' : lang === 'nld' ? 'foto-lezen' : 'arabisch-lezen', subject: lang === 'nld' ? 'onbekend' : 'arabisch' }, child!.id);
    // Oudere server zonder 'huiswerk-analyse': gewoon lezen, de app splitst en herkent zelf.
    if (!res.ok && res.code === 'ongeldig' && wantTasks) res = await askCoach({ ...base, mode: 'foto-lezen', subject: 'onbekend' }, child!.id);
    setProgress('');
    if (!res.ok) { setAiNote(res.message); return; }
    const reply = res.reply;
    if (reply.needsBetterPhoto || reply.unreadableParts.length) setAiNote(`Niet alles was leesbaar: ${reply.unreadableParts.join(', ') || 'neem een betere foto'}. Ik heb niets verzonnen.`);
    const tasks = reply.tasks ?? [];
    if (tasks.length) {
      const exs = exercisesFromAi(tasks);
      const joined = exs.map((e) => e.text).join('\n');
      finishReading({ text: joined, confidence: 80, words: [], lang, engine: 'ai' });
      setAiEx({ text: joined, exercises: exs });
      return;
    }
    finishReading({ text: reply.recognizedText, confidence: 80, words: [], lang, engine: 'ai' });
  }

  async function save() {
    const childId = child!.id;
    const cleanText = text.trim();
    if (!cleanText) { setErr('Er is nog geen tekst. Typ de oefening of neem een nieuwe foto.'); return; }
    // Foto's tijdelijk bewaren volgens de instelling van de ouder.
    const scanId = uid();
    if (settings.photoRetentionDays > 0) {
      for (const [i, p] of pages.entries()) {
        const sp: ScanPage = { id: `${scanId}-${i}`, childId, scanId, index: i, image: await canvasToBlob(shrink(p.canvas, 1600)), ocr: p.ocr, createdAt: new Date().toISOString(), expiresAt: expiryFor(settings.photoRetentionDays) };
        await putHw('scans', sp);
      }
    }
    if (purpose === 'woordenlijst') {
      const words = cleanWords(cleanText.split(/[\n,;]+/));
      const list = newWordList(childId, title, words, pages.some((p) => p.pdfText) ? 'pdf' : pages.length ? 'foto' : 'manueel');
      await putHw('wordLists', list);
      go({ name: 'dictee', editList: list.id });
      return;
    }
    const chosen = exercises.filter((e) => selected.has(e.id));
    const hw: Homework = {
      id: uid(), childId, title: title.trim().slice(0, 80) || 'Huiswerk', subject, subjectGuess: areaToSubject(guess),
      areas: [...new Set((chosen.length ? chosen : exercises).map((e) => e.area).filter((a): a is HwArea => !!a && a !== 'onbekend'))],
      text: cleanText, // lokaal bewaard; maskeren gebeurt telkens vóór verzenden naar de AI
      exercises: purpose === 'lezen' ? [{ id: 'tekst', text: cleanText, kind: 'tekst', area: 'begrijpend-lezen', topic: 'begrijpend lezen' }] : chosen.length ? chosen : exercises,
      createdAt: new Date().toISOString(), source: pages.some((p) => p.pdfText) ? 'pdf' : pages.length ? 'scan' : 'manueel', progress: {}, updatedAt: new Date().toISOString()
    };
    await putHw('homework', hw);
    if (purpose === 'lezen') go({ name: 'lezen', homeworkId: hw.id });
    else go({ name: 'coach', homeworkId: hw.id, check: purpose === 'verbeter' });
  }

  const canAiRead = cloudConfigured() && settings.aiConsent && settings.photosToAi && pages.length > 0;

  return (
    <Page>
      <TopBar title={TITLES[purpose]} onBack={() => (editing !== null ? setEditing(null) : go({ name: purpose === 'woordenlijst' ? 'dictee' : 'home' }))} />
      {editing !== null && pages[editing] ? (
        <ImageEditor source={pages[editing].canvas} onCancel={() => setEditing(null)} onDone={(c) => { setPages((ps) => ps.map((p, i) => (i === editing ? { ...p, canvas: c, thumb: c.toDataURL('image/jpeg', 0.5), ocr: undefined, pdfText: undefined } : p))); setEditing(null); }} />
      ) : step === 'pagina' ? (
        <div className="grid gap-4">
          <LumiSays mood="blij">
            {purpose === 'woordenlijst' ? 'Maak een foto van de woordenlijst, of kies een PDF.' : purpose === 'lezen' ? 'Maak een foto van de leestekst.' : 'Leg je blad plat in het licht en maak een foto van boven. Meer bladen? Voeg ze één voor één toe.'}
          </LumiSays>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <button className="tile" onClick={() => camRef.current?.click()}><Camera aria-hidden className="tile-icon" /> Maak een foto</button>
            <button className="tile" onClick={() => galRef.current?.click()}><ImagePlus aria-hidden className="tile-icon" /> Kies een foto</button>
            <button className="tile" onClick={() => pdfRef.current?.click()}><FileText aria-hidden className="tile-icon" /> PDF openen</button>
            <button className="tile" onClick={() => { finishReading({ text: '', confidence: 100, words: [], lang, engine: 'manueel' }); }}><Keyboard aria-hidden className="tile-icon" /> Zelf typen</button>
          </div>
          <input ref={camRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} data-testid="camera-input" />
          <input ref={galRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} data-testid="foto-input" />
          <input ref={pdfRef} type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} data-testid="pdf-input" />
          {progress && <p className="flex items-center gap-2"><Loader2 className="animate-spin" aria-hidden /> {progress}</p>}
          {err && <p role="alert" className="card">{err}</p>}
          {pages.length > 0 && (
            <section className="card" aria-labelledby="pg">
              <h2 id="pg" className="text-xl font-bold">Jouw bladen ({pages.length})</h2>
              <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {pages.map((p, i) => (
                  <li key={p.id} className="grid gap-2">
                    <img src={p.thumb} alt={`Blad ${i + 1}`} className="aspect-[3/4] w-full rounded-xl border-2 object-cover" />
                    <div className="flex gap-2">
                      <button className="btn btn-soft !min-h-11 flex-1" onClick={() => setEditing(i)}><Pencil aria-hidden size={18} /> Bewerk</button>
                      <button className="btn btn-ghost !min-h-11" onClick={() => setPages((ps) => ps.filter((_, j) => j !== i))} aria-label={`Verwijder blad ${i + 1}`}><Trash2 aria-hidden size={18} /></button>
                    </div>
                  </li>
                ))}
              </ul>
              <fieldset className="mt-4 flex flex-wrap items-center gap-2">
                <legend className="mb-1 font-bold">Welke taal staat op het blad?</legend>
                {([['nld', 'Nederlands'], ['ara', 'Arabisch'], ['nld+ara', 'Allebei']] as const).map(([v, l]) => (
                  <button key={v} className={`btn ${lang === v ? '' : 'btn-soft'}`} aria-pressed={lang === v} onClick={() => setLang(v)}>{l}</button>
                ))}
              </fieldset>
              <div className="mt-4 flex flex-wrap gap-2">
                <button className="btn text-xl" onClick={readAll}><ScanText aria-hidden /> Lees de tekst</button>
                {canAiRead && <button className="btn btn-soft" onClick={readWithAi}><Sparkles aria-hidden /> Laat de online coach lezen</button>}
              </div>
              {canAiRead && <p className="mt-2 text-sm">De online coach leest handschrift beter, maar de foto gaat dan naar de AI-dienst. Verberg eerst je naam met “Bewerk”.</p>}
              {aiNote && <p role="status" className="mt-2">{aiNote}</p>}
            </section>
          )}
        </div>
      ) : step === 'lezen' ? (
        <p className="card flex items-center gap-2 text-xl" role="status"><Loader2 className="animate-spin" aria-hidden /> {progress || 'Even lezen…'}</p>
      ) : (
        <div className="grid gap-4">
          {quality && !quality.ok && (
            <div className="card" role="alert">
              <LumiSays mood="denkt">Ik kan niet alles goed lezen. Ik ga niets verzinnen.</LumiSays>
              <ul className="mt-2 list-disc pl-6">{quality.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
              <div className="mt-3 flex flex-wrap gap-2">
                <button className="btn" onClick={() => { setStep('pagina'); setPages([]); }}><Camera aria-hidden /> Neem een betere foto</button>
                {canAiRead && <button className="btn btn-soft" onClick={readWithAi}><Sparkles aria-hidden /> Laat de online coach lezen</button>}
              </div>
            </div>
          )}
          {aiNote && <p role="status" className="card">{aiNote}</p>}
          {(() => {
            const bad = exercises.filter((e) => looksUnclear(e.text));
            return bad.length > 0 && (quality?.ok ?? true) ? (
              <div className="card" role="alert" data-testid="onduidelijke-regels">
                <LumiSays mood="denkt">Sommige regels kon ik niet goed lezen. Misschien mis ik ook een som. Vergelijk met de foto en verbeter de tekst.</LumiSays>
                <ul className="mt-2 flex flex-wrap gap-2">{bad.map((e) => <li key={e.id} className="rounded-full border-2 border-dashed px-3 py-1">{e.text.slice(0, 40)}</li>)}</ul>
                {canAiRead && <button className="btn btn-soft mt-2" onClick={readWithAi}><Sparkles aria-hidden /> Laat de online coach lezen</button>}
              </div>
            ) : null;
          })()}
          <section className="card grid gap-3" aria-labelledby="ctl">
            <h2 id="ctl" className="text-xl font-bold">Klopt de tekst?</h2>
            <p className="text-sm">Kijk goed na en verbeter wat fout gelezen is. {unsure.length > 0 && 'Deze woorden waren onduidelijk:'}</p>
            {unsure.length > 0 && <ul className="flex flex-wrap gap-2" aria-label="Onduidelijke woorden">{unsure.map((w) => <li key={w} className="rounded-full border-2 border-dashed px-3 py-1">{w}</li>)}</ul>}
            {looksLikeInjection(text) && <p role="alert" className="rounded-xl bg-soft p-2 text-sm">Let op: in deze tekst staat iets dat lijkt op een opdracht aan de computer. De coach volgt dat niet.</p>}
            <label className="grid gap-1 font-bold">
              Titel
              <input className="rounded-xl border-2 p-3 font-normal" value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} />
            </label>
            {pages[0] && (
              <details open={lang !== 'nld'}>
                <summary className="cursor-pointer font-bold">Toon de foto naast de tekst</summary>
                <img src={pages[0].thumb} alt="Je foto van het blad" className="mt-2 max-h-80 w-auto rounded-xl border-2" />
              </details>
            )}
            {lang !== 'nld' && <p className="rounded-xl bg-soft p-2 text-sm">Arabisch: de tablet leest letters zonder klinkertekens redelijk, maar klinkertekens (fatha, kasra, damma, sukūn, shadda, tanwīn) vaak niet. [?] betekent: niet zeker. Vergelijk altijd met de foto.{canAiRead ? ' De online coach leest klinkertekens beter.' : ''}</p>}
            <label className="grid gap-1 font-bold">
              {purpose === 'woordenlijst' ? 'Woorden (één per regel)' : 'Tekst'}
              <textarea className={`min-h-48 rounded-xl border-2 p-3 font-normal ${lang !== 'nld' ? 'ar' : ''}`} dir="auto" value={text} onChange={(e) => setText(e.target.value)} />
            </label>
            {purpose !== 'woordenlijst' && purpose !== 'lezen' && (
              <fieldset className="flex flex-wrap items-center gap-2" data-testid="vak-blad">
                <legend className="mb-1 font-bold">Schoolvak {guess !== 'onbekend' && !areaChosen ? <span className="font-normal">(ik denk: {AREA_LABEL[guess]}{also.length ? `, en ook ${also.map((a) => AREA_LABEL[a].toLowerCase()).join(', ')}` : ''})</span> : null}</legend>
                {AREAS.map((a) => <button key={a} className={`btn !min-h-11 ${area === a ? '' : 'btn-soft'}`} aria-pressed={area === a} onClick={() => { setArea(a); setAreaChosen(true); }}>{AREA_LABEL[a]}</button>)}
              </fieldset>
            )}
            {needsChoice && <p role="alert" className="rounded-xl bg-soft p-2" data-testid="kies-vak">Ik weet niet zeker welk vak dit is. Kies het vak, dan krijg je de juiste uitleg.</p>}
          </section>
          {(purpose === 'help' || purpose === 'verbeter') && exercises.length > 0 && (
            <section className="card" aria-labelledby="oef">
              <h2 id="oef" className="text-xl font-bold">Welke oefeningen wil je doen?</h2>
              <ul className="mt-2 grid gap-2">
                {exercises.map((e) => (
                  <li key={e.id}>
                    <label className="flex items-start gap-3 rounded-xl border-2 p-3">
                      <input type="checkbox" className="mt-1 h-6 w-6" checked={selected.has(e.id)} onChange={(ev) => setSelected((s) => { const n = new Set(s); if (ev.target.checked) n.add(e.id); else n.delete(e.id); return n; })} />
                      <span className="grid flex-1 gap-1">
                        <span className="whitespace-pre-wrap" dir="auto">{e.instruction ? <span className="block text-sm">{e.instruction}</span> : null}{e.text}</span>
                        <span className="text-sm opacity-80" data-testid="oef-vak">{AREA_LABEL[e.area ?? 'onbekend']}{e.topic ? ` · ${e.topic}` : ''}</span>
                      </span>
                    </label>
                    <label className="ml-12 mt-1 flex items-center gap-2 text-sm">
                      Ander vak?
                      <select className="rounded-lg border-2 p-1" value={e.area ?? 'onbekend'} onChange={(ev) => setExAreas((m) => ({ ...m, [e.id]: ev.target.value as HwArea }))} aria-label={`Vak van oefening ${e.id.replace('oef-', '')}`}>
                        {(e.area ?? 'onbekend') === 'onbekend' && <option value="onbekend">Kies…</option>}
                        {AREAS.map((a) => <option key={a} value={a}>{AREA_LABEL[a]}</option>)}
                      </select>
                    </label>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {err && <p role="alert" className="card">{err}</p>}
          <div className="flex flex-wrap gap-2">
            <button className="btn text-xl" onClick={save} disabled={!text.trim() || needsChoice}>{purpose === 'woordenlijst' ? 'Bewaar de woordenlijst' : purpose === 'lezen' ? 'Start de leescoach' : purpose === 'verbeter' ? 'Kijk mijn antwoorden na' : 'Start met de coach'}</button>
            <button className="btn btn-ghost" onClick={() => setStep('pagina')}>Terug naar de bladen</button>
          </div>
          <p className="text-xs">Foto's blijven {settings.photoRetentionDays === 0 ? 'niet bewaard' : `${settings.photoRetentionDays} ${settings.photoRetentionDays === 1 ? 'dag' : 'dagen'} op deze tablet en worden dan vanzelf gewist`}. Ze gaan niet naar het internet{canAiRead ? ', behalve als je de online coach laat lezen' : ''}.</p>
        </div>
      )}
    </Page>
  );
}

function shrink(c: HTMLCanvasElement, max: number): HTMLCanvasElement {
  const s = Math.min(1, max / Math.max(c.width, c.height));
  if (s === 1) return c;
  const o = document.createElement('canvas');
  o.width = Math.round(c.width * s); o.height = Math.round(c.height * s);
  o.getContext('2d')!.drawImage(c, 0, 0, o.width, o.height);
  return o;
}
export function blobToBase64(b: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1] ?? '');
    r.onerror = () => rej(r.error);
    r.readAsDataURL(b);
  });
}
