// Woordendictee: lijsten per schoolweek, ingebouwde lijsten (offline),
// verschillende modi, antwoorden typen, op de tablet of op papier.
import { useEffect, useMemo, useRef, useState } from 'react';
import { coachGrade } from '../../domain/grades';
import { BookOpen, Camera, Check, ChevronRight, Ear, Keyboard, PenLine, Plus, Snail, Trash2, Turtle, Volume2 } from 'lucide-react';
import { useApp } from '../../app/AppContext';
import { Page, TopBar } from '../../components/ui';
import { LumiSays } from '../../components/art/Lumi';
import { Celebration } from '../../components/Celebration';
import { WritingPad, type WritingPadHandle } from '../../dictation/WritingPad';
import { alignWords, isOpen, judgeHandwriting, judgeTyped, mergeAiCheck } from '../../dictation/judge';
import { blobToBase64 } from './ScanFlow';
import { builtinFor } from '../../spelling/builtinLists';
import { CATEGORIES, classifyError, dueSpelling, updateSpelling, type SpellingCategory } from '../../spelling/spelling';
import { cleanWords, deleteHw, expiryFor, getHw, isoWeek, listHw, newWordList, putHw, rewardEffort } from '../../homework/hwRepo';
import { useHwSettings } from '../../homework/useHwSettings';
import { dictationSpeech, rateLabel, speaker } from '../../speech/tts';
import { recognize } from '../../ocr/ocr';
import { blobToCanvas, canvasToBlob, crop } from '../../ocr/image';
import { askCoach, cloudConfigured } from '../../ai/cloud';
import { localDay } from '../../domain/dates';
import { personalWords, reminderText, upcomingDictations } from '../../dictation/personal';
import { shuffle, rng, uid } from '../../domain/rng';
import type { AnswerMethod, DictationMode, DictationResult, DictationWordResult, SpellingItem, WordItem, WordList } from '../../homework/types';

const MODES: { id: DictationMode; label: string; uitleg: string }[] = [
  { id: 'woorden', label: 'Losse woorden', uitleg: 'Je hoort elk woord twee keer.' },
  { id: 'zinnen-met-woord', label: 'Woord in een zin', uitleg: 'Je hoort het woord, een zin met het woord, en nog eens het woord.' },
  { id: 'volledige-zinnen', label: 'Hele zinnen', uitleg: 'Je schrijft de hele zin.' },
  { id: 'moeilijke-woorden', label: 'Moeilijke woorden', uitleg: 'Woorden die eerder lastig waren.' },
  { id: 'persoonlijke-herhaling', label: 'Persoonlijke herhaling', uitleg: 'Enkel de woorden van deze lijst die vorige keer nog moeilijk waren. Twijfelwoorden tellen niet mee.' }
];
const METHODS: { id: AnswerMethod; label: string; icon: typeof Keyboard }[] = [
  { id: 'papier', label: 'In mijn schrift', icon: BookOpen },
  { id: 'tablet', label: 'Op de tablet schrijven', icon: PenLine },
  { id: 'typen', label: 'Typen', icon: Keyboard }
];

// ---------------- Overzicht ----------------
export function DictationHub({ editList }: { editList?: string }) {
  const { child, go } = useApp();
  const [lists, setLists] = useState<WordList[]>([]);
  const [results, setResults] = useState<DictationResult[]>([]);
  const [editing, setEditing] = useState<WordList | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [mode, setMode] = useState<DictationMode>('zinnen-met-woord');
  const [support, setSupport] = useState<'oefen' | 'proef'>('oefen');
  const [method, setMethod] = useState<AnswerMethod>('papier');
  const [order, setOrder] = useState<'origineel' | 'willekeurig'>('willekeurig');
  const [hardCount, setHardCount] = useState(0);
  const [spelling, setSpelling] = useState<SpellingItem[]>([]);
  const load = async () => {
    if (!child) return;
    const own = (await listHw('wordLists', child.id)).filter((l) => !l.id.startsWith('herhaling-')).sort((a, b) => b.week.localeCompare(a.week) || b.updatedAt.localeCompare(a.updatedAt));
    setLists(own);
    setChosen((c) => c ?? own[0]?.id ?? null); // nieuwste lijst staat klaar
    setResults((await listHw('dictations', child.id)).sort((a, b) => b.at.localeCompare(a.at)));
    const sp = await listHw('spelling', child.id);
    setSpelling(sp);
    setHardCount(dueSpelling(sp, localDay(), 999).length + sp.filter((s) => s.lapses > 0 && s.correctStreak < 3).length);
    if (editList) { const l = own.find((x) => x.id === editList); if (l) setEditing(l); }
  };
  useEffect(() => { load(); }, [child?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!child) return null;
  if (editing) return <ListEditor list={editing} onDone={async (l) => { if (l) await putHw('wordLists', { ...l, updatedAt: new Date().toISOString() }); setEditing(null); go({ name: 'dictee' }); load(); }} />;

  const builtins = builtinFor(child.grade);
  async function useBuiltin(id: string) {
    const b = builtins.find((x) => x.id === id)!;
    const l = newWordList(child!.id, b.title, b.words.map((w) => w.text), 'ingebouwd');
    l.words = l.words.map((w, i) => ({ ...w, sentence: b.words[i].sentence }));
    await putHw('wordLists', l);
    setChosen(l.id);
    load();
  }
  const pending = results.filter((r) => r.needsParentCheck);
  const selectedForPersonal = lists.find((l) => l.id === chosen);
  const personal = selectedForPersonal ? personalWords(selectedForPersonal, results, spelling) : [];
  const reminders = upcomingDictations(lists, localDay());
  const selectedList = lists.find((l) => l.id === chosen);

  return (
    <Page>
      <TopBar title="Mijn woordendictee" onBack={() => go({ name: 'home' })} />
      <div className="grid gap-4">
        <LumiSays mood="blij">Kies een woordenlijst. Ik lees de woorden voor en jij schrijft. Jij beslist wanneer je klaar bent voor het volgende woord.</LumiSays>
        {reminders.map((r) => <p key={r.list.id} className="card" role="status">📅 {reminderText(r.inDays, r.list.title)}</p>)}
        {pending.length > 0 && <p className="card">⏳ {pending.length} {pending.length === 1 ? 'dictee wacht' : 'dictees wachten'} op een ouder om twijfelgevallen na te kijken.</p>}
        <section className="card" aria-labelledby="lijsten">
          <h2 id="lijsten" className="text-xl font-bold">Mijn woordenlijsten</h2>
          {lists.length === 0 && <p className="mt-2">Nog geen eigen lijst. Scan de lijst van school, typ hem, of kies een oefenlijst hieronder.</p>}
          <ul className="mt-3 grid gap-2 md:grid-cols-2">
            {lists.map((l) => (
              <li key={l.id}>
                <div className={`lesson-card ${chosen === l.id ? 'ring-4 ring-primary' : ''}`}>
                  <button className="flex flex-1 items-center gap-3 text-left" onClick={() => setChosen(l.id)} aria-pressed={chosen === l.id}>
                    <span className="lesson-badge text-xl" aria-hidden>📝</span>
                    <span><span className="block">{l.title}</span><span className="block text-sm font-normal">{l.words.length} woorden · week {l.week.slice(6)}{l.testDate ? ` · dictee op ${new Date(l.testDate).toLocaleDateString('nl-BE')}` : ''}</span></span>
                  </button>
                  <button className="btn btn-ghost !min-h-10" onClick={() => setEditing(l)}>Bewerk</button>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn btn-soft" onClick={() => go({ name: 'scan', purpose: 'woordenlijst' })}><Camera aria-hidden /> Scan een lijst of PDF</button>
            <button className="btn btn-soft" onClick={() => setEditing(newWordList(child.id, `Woorden week ${isoWeek().slice(6)}`, [], 'manueel'))}><Plus aria-hidden /> Zelf woorden typen</button>
          </div>
          <details className="mt-3">
            <summary className="cursor-pointer font-bold">Oefenlijsten (werken ook zonder internet)</summary>
            <ul className="mt-2 flex flex-wrap gap-2">
              {builtins.map((b) => <li key={b.id}><button className="btn btn-soft !min-h-11" onClick={() => useBuiltin(b.id)}>{b.title} ({b.grade}de lj.)</button></li>)}
            </ul>
          </details>
        </section>

        <section className="card grid gap-4" aria-labelledby="hoe">
          <h2 id="hoe" className="text-xl font-bold">Hoe wil je oefenen?</h2>
          <fieldset className="grid gap-2"><legend className="font-bold">Wat hoor je?</legend>
            <div className="flex flex-wrap gap-2">{MODES.map((m) => <button key={m.id} className={`btn !min-h-11 ${mode === m.id ? '' : 'btn-soft'}`} aria-pressed={mode === m.id} onClick={() => setMode(m.id)}>{m.label}</button>)}</div>
            <p className="text-sm">{MODES.find((m) => m.id === mode)?.uitleg}{mode === 'moeilijke-woorden' ? ` (${hardCount} woorden)` : ''}{mode === 'persoonlijke-herhaling' ? (personal.length ? ` (${personal.length} woorden: ${personal.join(', ')})` : ' Nog niets te herhalen bij deze lijst.') : ''}</p>
          </fieldset>
          <fieldset className="grid gap-2"><legend className="font-bold">Met of zonder hulp?</legend>
            <div className="flex flex-wrap gap-2">
              <button className={`btn !min-h-11 ${support === 'oefen' ? '' : 'btn-soft'}`} aria-pressed={support === 'oefen'} onClick={() => setSupport('oefen')}>Oefendictee met hulp</button>
              <button className={`btn !min-h-11 ${support === 'proef' ? '' : 'btn-soft'}`} aria-pressed={support === 'proef'} onClick={() => setSupport('proef')}>Proefdictee zonder hulp</button>
            </div>
            <p className="text-sm">{support === 'proef' ? 'Zoals op school: geen tips en je ziet de woorden pas op het einde.' : 'Je krijgt tips en ziet meteen hoe je het woord schrijft.'}</p>
          </fieldset>
          <fieldset className="grid gap-2"><legend className="font-bold">Waar schrijf je?</legend>
            <div className="grid grid-cols-3 gap-2">{METHODS.map((m) => <button key={m.id} className={`tile !min-h-24 ${method === m.id ? 'ring-4 ring-primary' : ''}`} aria-pressed={method === m.id} onClick={() => setMethod(m.id)}><m.icon aria-hidden className="tile-icon" />{m.label}</button>)}</div>
          </fieldset>
          <fieldset className="flex flex-wrap gap-2"><legend className="mb-1 font-bold">Volgorde</legend>
            <button className={`btn !min-h-11 ${order === 'willekeurig' ? '' : 'btn-soft'}`} aria-pressed={order === 'willekeurig'} onClick={() => setOrder('willekeurig')}>Door elkaar</button>
            <button className={`btn !min-h-11 ${order === 'origineel' ? '' : 'btn-soft'}`} aria-pressed={order === 'origineel'} onClick={() => setOrder('origineel')}>Zoals op de lijst</button>
          </fieldset>
          <button className="btn text-xl" disabled={mode === 'moeilijke-woorden' ? hardCount === 0 : mode === 'persoonlijke-herhaling' ? personal.length === 0 : !selectedList || selectedList.words.length === 0}
            onClick={async () => {
              let listId = chosen!;
              if (mode === 'moeilijke-woorden') {
                const items = (await listHw('spelling', child.id)).filter((s) => s.correctStreak < 3 && s.lapses > 0).slice(0, 15);
                const l = newWordList(child.id, 'Moeilijke woorden', items.map((i) => i.word), 'manueel');
                l.id = `moeilijk-${child.id}`;
                await putHw('wordLists', l);
                listId = l.id;
              }
              let runMode = mode;
              if (mode === 'persoonlijke-herhaling' && selectedForPersonal) {
                const keep = new Set(personal);
                const l = newWordList(child.id, `Herhaling: ${selectedForPersonal.title}`, personal, 'manueel');
                l.id = `herhaling-${selectedForPersonal.id}`.slice(0, 80);
                l.words = selectedForPersonal.words.filter((w) => keep.has(w.text)).map((w) => ({ ...w }));
                await putHw('wordLists', l);
                listId = l.id;
                runMode = 'zinnen-met-woord'; // de coach zegt woord, voorbeeldzin, woord
              }
              go({ name: 'dicteeRun', listId, mode: runMode, support, method, order });
            }}>
            Start het dictee <ChevronRight aria-hidden />
          </button>
        </section>

        {results.length > 0 && (
          <section className="card" aria-labelledby="eerder">
            <h2 id="eerder" className="text-xl font-bold">Eerdere dictees</h2>
            <ul className="mt-2 grid gap-2">
              {results.slice(0, 8).map((r) => {
                const ok = r.words.filter((w) => w.verdict === 'juist').length;
                return (
                  <li key={r.id} className="flex flex-wrap items-center gap-2">
                    <span>{new Date(r.at).toLocaleDateString('nl-BE')}: {ok} van {r.words.length} juist{r.needsParentCheck ? ', nog na te kijken door een ouder' : ''}</span>
                    <button className="btn btn-ghost !min-h-10" onClick={() => go({ name: 'dicteeCheck', resultId: r.id })}>Bekijk</button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </Page>
  );
}

// ---------------- Lijst bewerken ----------------
function ListEditor({ list, onDone }: { list: WordList; onDone: (l: WordList | null) => void }) {
  const { child } = useApp();
  const { settings } = useHwSettings();
  const [l, setL] = useState<WordList>(list);
  const [bulk, setBulk] = useState('');
  const [busy, setBusy] = useState('');
  const aiOn = cloudConfigured() && settings.aiConsent;
  const setWord = (i: number, patch: Partial<WordItem>) => setL({ ...l, words: l.words.map((w, j) => (j === i ? { ...w, ...patch } : w)) });
  async function makeSentences() {
    setBusy('Lumi maakt voorbeeldzinnen…');
    const res = await askCoach({ mode: 'voorbeeldzinnen', grade: coachGrade(child!.grade), subject: 'nederlands', exerciseText: '', words: l.words.filter((w) => !w.sentence).map((w) => w.text) }, child!.id);
    setBusy('');
    if (!res.ok) { setBusy(res.message); return; }
    setL({ ...l, words: l.words.map((w) => ({ ...w, sentence: w.sentence ?? res.reply.sentences.find((s) => s.word === w.text)?.sentence })) });
  }
  return (
    <Page>
      <TopBar title="Woordenlijst" onBack={() => onDone(null)} />
      <div className="card grid gap-3">
        <label className="grid gap-1 font-bold">Naam van de lijst<input className="rounded-xl border-2 p-3 font-normal" value={l.title} maxLength={60} onChange={(e) => setL({ ...l, title: e.target.value })} /></label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 font-bold">Schoolweek<input type="week" className="rounded-xl border-2 p-3 font-normal" value={l.week} onChange={(e) => e.target.value && setL({ ...l, week: e.target.value })} /></label>
          <label className="grid gap-1 font-bold">Datum van het dictee op school<input type="date" className="rounded-xl border-2 p-3 font-normal" value={l.testDate ?? ''} onChange={(e) => setL({ ...l, testDate: e.target.value || undefined })} /></label>
        </div>
        <p className="text-sm">Controleer elk woord goed. Een fout in de lijst wordt anders mee geoefend. Een voorbeeldzin is optioneel.</p>
        <ol className="grid gap-2">
          {l.words.map((w, i) => (
            <li key={w.id} className="grid gap-2 rounded-xl border-2 p-2 sm:grid-cols-[12rem_1fr_auto]">
              <input aria-label={`Woord ${i + 1}`} className="rounded-lg border-2 p-2 text-lg font-bold" value={w.text} maxLength={60} onChange={(e) => setWord(i, { text: e.target.value })} />
              <input aria-label={`Voorbeeldzin bij ${w.text}`} className="rounded-lg border-2 p-2" placeholder="Voorbeeldzin (optioneel)" value={w.sentence ?? ''} maxLength={200} onChange={(e) => setWord(i, { sentence: e.target.value || undefined })} />
              <div className="flex gap-1">
                <button className="btn btn-soft !min-h-10" onClick={() => speaker.say(w.text)} aria-label={`Luister naar ${w.text}`}><Volume2 aria-hidden size={18} /></button>
                <button className="btn btn-ghost !min-h-10" onClick={() => setL({ ...l, words: l.words.filter((_, j) => j !== i) })} aria-label={`Verwijder ${w.text}`}><Trash2 aria-hidden size={18} /></button>
              </div>
            </li>
          ))}
        </ol>
        <label className="grid gap-1 font-bold">Woorden toevoegen (één per regel of met komma's)
          <textarea className="min-h-24 rounded-xl border-2 p-3 font-normal" value={bulk} onChange={(e) => setBulk(e.target.value)} />
        </label>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-soft" disabled={!bulk.trim()} onClick={() => { const add = cleanWords(bulk.split(/[\n,;]+/)).filter((t) => !l.words.some((w) => w.text === t)); setL({ ...l, words: [...l.words, ...add.map((t) => ({ id: uid(), text: t }))].slice(0, 60) }); setBulk(''); }}><Plus aria-hidden /> Voeg toe</button>
          {aiOn && l.words.some((w) => !w.sentence) && <button className="btn btn-soft" onClick={makeSentences}>Maak voorbeeldzinnen (online)</button>}
        </div>
        {busy && <p role="status">{busy}</p>}
        <div className="flex flex-wrap gap-2">
          <button className="btn text-xl" disabled={!l.words.length} onClick={() => onDone({ ...l, words: l.words.filter((w) => w.text.trim()).map((w) => ({ ...w, text: w.text.trim() })) })}><Check aria-hidden /> Bewaar</button>
          <button className="btn btn-ghost" onClick={async () => { await deleteHw('wordLists', l.id); onDone(null); }}><Trash2 aria-hidden /> Verwijder lijst</button>
        </div>
      </div>
    </Page>
  );
}

// ---------------- Dictee afnemen ----------------
export function DictationRun({ listId, mode, support, method, order }: { listId: string; mode: DictationMode; support: 'proef' | 'oefen'; method: AnswerMethod; order: 'origineel' | 'willekeurig' }) {
  const { child, go } = useApp();
  const { settings, save } = useHwSettings();
  const [list, setList] = useState<WordList | null>(null);
  const [i, setI] = useState(0);
  const [typed, setTyped] = useState('');
  const [results, setResults] = useState<DictationWordResult[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [hints, setHints] = useState(0);
  const [phase, setPhase] = useState<'bezig' | 'foto' | 'verwerken' | 'klaar'>('bezig');
  const [progress, setProgress] = useState('');
  const [doneResult, setDoneResult] = useState<DictationResult | null>(null);
  const pad = useRef<WritingPadHandle>(null);
  const pads = useRef<(HTMLCanvasElement | null)[]>([]);
  const start = useRef(Date.now());
  const id = useRef(uid());
  const photoRef = useRef<HTMLInputElement>(null);

  useEffect(() => { getHw('wordLists', listId).then((l) => setList(l ?? null)); }, [listId]);
  const words = useMemo(() => {
    if (!list) return [];
    const w = list.words.filter((x) => x.text.trim());
    return order === 'willekeurig' ? shuffle(rng(Date.now() % 100000), w) : w;
  }, [list, order]);
  const w = words[i];
  const target = (x: WordItem) => (mode === 'volledige-zinnen' && x.sentence ? x.sentence : x.text);

  const sayCurrent = (slow = false, only?: 'woord' | 'zin') => {
    if (!w) return;
    // Met een korte stilte tussen woord en zin, zodat elk woord duidelijk klinkt. De snelheid volgt de schuifknop.
    const { parts, rate, gapMs } = dictationSpeech(w, mode, settings.speechRate, { slow, only });
    speaker.speak(parts, { rate, gapMs });
  };
  useEffect(() => { if (phase === 'bezig' && w) setTimeout(() => sayCurrent(), 300); }, [i, w?.id, phase]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!child) return null;
  if (!list) return <Page><p>Even laden…</p></Page>;
  if (!words.length) return <Page><TopBar title="Dictee" onBack={() => go({ name: 'dictee' })} /><p className="card">Deze lijst is leeg.</p></Page>;

  function next(r: DictationWordResult) {
    const all = [...results, r];
    setResults(all);
    setTyped(''); setFeedback(null); setHints(0);
    pad.current?.clear();
    if (i + 1 < words.length) setI(i + 1);
    else if (method === 'papier') setPhase('foto');
    else if (method === 'tablet') recognizePads(all);
    else finish(all);
  }

  function submitTyped() {
    const exp = target(w);
    const j = judgeTyped(exp, typed);
    if (support === 'oefen' && j.verdict === 'fout' && !feedback) {
      const cat = j.categories[0] as SpellingCategory;
      setFeedback(`Bijna! Zo schrijf je het: ${exp}. ${CATEGORIES[cat]?.rule ?? ''}`);
      return;
    }
    next({ wordId: w.id, expected: exp, written: typed.trim(), hints, ...j });
  }
  function submitPad() {
    pads.current[i] = pad.current?.exportForOcr() ?? null;
    next({ wordId: w.id, expected: target(w), verdict: 'twijfel', hints, categories: [] });
  }
  function submitPaper() {
    next({ wordId: w.id, expected: target(w), verdict: 'twijfel', hints, categories: [] });
  }

  const aiAllowed = cloudConfigured() && settings.aiConsent && settings.photosToAi && navigator.onLine !== false;
  /** Laat de AI (multimodaal) het handschrift nakijken. Geeft per woord een status of niets. */
  async function aiCheck(img: HTMLCanvasElement, expected: string[]) {
    if (!aiAllowed) return null;
    setProgress('De online coach kijkt je handschrift na…');
    const data = await blobToBase64(await canvasToBlob(img, 'image/jpeg', 0.85));
    const res = await askCoach({ mode: 'handschrift', grade: coachGrade(child!.grade), subject: 'nederlands', exerciseText: '', words: expected, image: { mime: 'image/jpeg', data } }, child!.id);
    return res.ok ? res.reply.wordChecks : null;
  }
  /** Zet de schrijfbordjes onder elkaar, met nummers, in één beeld voor de AI. */
  function stackPads(cs: (HTMLCanvasElement | null)[]): HTMLCanvasElement | null {
    const list = cs.map((c, k) => ({ c, k })).filter((x): x is { c: HTMLCanvasElement; k: number } => !!x.c);
    if (!list.length) return null;
    const w = Math.min(1200, Math.max(...list.map((x) => x.c.width)));
    const rowH = (c: HTMLCanvasElement) => Math.round(c.height * (w / c.width));
    const out = document.createElement('canvas');
    out.width = w + 80; out.height = list.reduce((s, x) => s + rowH(x.c) + 10, 0);
    const g = out.getContext('2d')!;
    g.fillStyle = '#fff'; g.fillRect(0, 0, out.width, out.height); g.fillStyle = '#000'; g.font = 'bold 36px sans-serif';
    let y = 0;
    for (const { c, k } of list) { const h = rowH(c); g.fillText(`${k + 1}.`, 8, y + h / 2 + 12); g.drawImage(c, 80, y, w, h); y += h + 10; }
    return out;
  }

  async function recognizePads(all: DictationWordResult[]) {
    setPhase('verwerken');
    const out: DictationWordResult[] = [];
    for (let k = 0; k < all.length; k++) {
      const c = pads.current[k];
      setProgress(`Woord ${k + 1} van ${all.length} lezen…`);
      if (!c) { out.push({ ...all[k], verdict: 'niet-gemaakt' }); continue; }
      const r = await recognize(c, { mode: all[k].expected.includes(' ') ? 'regel' : 'woord' }).catch(() => null);
      const cropId = `${id.current}-w${k}`;
      await putHw('scans', { id: cropId, childId: child!.id, scanId: id.current, index: k, image: await canvasToBlob(c, 'image/png'), createdAt: new Date().toISOString(), expiresAt: expiryFor(Math.max(1, settings.photoRetentionDays, 7)) });
      out.push({ ...all[k], ...judgeHandwriting(all[k].expected, r?.text ?? '', r?.confidence ?? 0), cropId });
    }
    const stacked = stackPads(pads.current.slice(0, all.length));
    const checks = stacked ? await aiCheck(stacked, all.map((x) => x.expected)).catch(() => null) : null;
    finish(checks ? out.map((o, k) => (o.verdict === 'niet-gemaakt' ? o : { ...o, ...mergeAiCheck(o, checks[k]) })) : out);
  }

  async function onPhoto(f: File | undefined) {
    if (!f) return;
    setPhase('verwerken');
    setProgress('Je blad lezen…');
    const canvas = await blobToCanvas(f);
    const r = await recognize(canvas, { onProgress: (x) => setProgress(`Je blad lezen: ${Math.round(x * 100)}%`) }).catch(() => null);
    const aligned = alignWords(results.map((x) => x.expected), r?.words ?? []);
    const out: DictationWordResult[] = [];
    for (const [k, res] of results.entries()) {
      const m = aligned[k];
      let cropId: string | undefined;
      if (m?.bbox) {
        const pad = 12;
        const c = crop(canvas, { x: Math.max(0, (m.bbox.x0 - pad) / canvas.width), y: Math.max(0, (m.bbox.y0 - pad) / canvas.height), w: Math.min(1, (m.bbox.x1 - m.bbox.x0 + 2 * pad) / canvas.width), h: Math.min(1, (m.bbox.y1 - m.bbox.y0 + 2 * pad) / canvas.height) });
        cropId = `${id.current}-w${k}`;
        await putHw('scans', { id: cropId, childId: child!.id, scanId: id.current, index: k, image: await canvasToBlob(c), createdAt: new Date().toISOString(), expiresAt: expiryFor(Math.max(1, settings.photoRetentionDays, 7)) });
      }
      out.push({ ...res, ...(m ? judgeHandwriting(res.expected, m.text, m.conf) : { verdict: 'twijfel' as const, suggestion: 'Ik vond dit woord niet op de foto.' }), cropId });
    }
    const checks = await aiCheck(canvas, results.map((x) => x.expected)).catch(() => null);
    finish(checks ? out.map((o, k) => ({ ...o, ...mergeAiCheck(o, checks[k]) })) : out);
  }

  async function finish(all: DictationWordResult[]) {
    const r: DictationResult = {
      id: id.current, childId: child!.id, listId, mode, support, method, at: new Date().toISOString(),
      seconds: Math.round((Date.now() - start.current) / 1000), words: all,
      needsParentCheck: support === 'proef' && all.some((x) => isOpen(x.verdict))
    };
    await putHw('dictations', r);
    await applySpelling(child!.id, all);
    await rewardEffort(child!.id, 'dictee', r.id);
    setDoneResult(r);
    setPhase('klaar');
  }

  if (phase === 'klaar' && doneResult) {
    const twijfel = doneResult.words.filter((x) => isOpen(x.verdict)).length;
    return (
      <Page>
        <TopBar title="Dictee klaar" onBack={() => go({ name: 'dictee' })} />
        <Celebration title="Je dictee is klaar!">Goed geoefend. Je krijgt XP en munten voor je inzet.</Celebration>
        <div className="card mt-4 grid gap-3">
          {twijfel > 0 && <p>{doneResult.support === 'proef' ? `${twijfel} ${twijfel === 1 ? 'woord' : 'woorden'} kon ik niet zeker lezen. Een ouder kijkt die na. Ze tellen niet als fout.` : `Bij ${twijfel} ${twijfel === 1 ? 'woord' : 'woorden'} twijfel ik. Kijk zelf mee.`}</p>}
          <button className="btn text-xl" onClick={() => go({ name: 'dicteeCheck', resultId: doneResult.id })}>Bekijk mijn woorden</button>
        </div>
      </Page>
    );
  }

  return (
    <Page>
      <TopBar title={`Dictee: woord ${Math.min(i + 1, words.length)} van ${words.length}`} onBack={() => { speaker.stop(); go({ name: 'dictee' }); }} />
      {phase === 'foto' ? (
        <div className="card grid gap-3">
          <LumiSays mood="juicht">Alle woorden zijn gezegd! Maak nu een foto van je schrift. Leg het plat in het licht.</LumiSays>
          <button className="btn text-xl" onClick={() => photoRef.current?.click()}><Camera aria-hidden /> Maak een foto van mijn schrift</button>
          <input ref={photoRef} type="file" accept="image/*" capture="environment" className="hidden" data-testid="dictee-foto" onChange={(e) => onPhoto(e.target.files?.[0])} />
          <button className="btn btn-ghost" onClick={() => finish(results.map((r) => ({ ...r, verdict: 'twijfel', suggestion: 'Niet nagekeken met een foto.' })))}>Geen foto: laat een ouder nakijken</button>
          <p className="text-sm">De foto blijft op deze tablet. De tablet leest handschrift niet altijd goed: twijfelgevallen tellen nooit als fout.</p>
        </div>
      ) : phase === 'verwerken' ? (
        <p className="card text-xl" role="status">{progress || 'Even nakijken…'}</p>
      ) : (
        <div className="grid gap-4">
          <section className="card grid gap-3" aria-label="Luister">
            <div className="flex flex-wrap gap-2">
              <button className="btn text-xl" onClick={() => sayCurrent()}><Ear aria-hidden /> Nog eens horen</button>
              <button className="btn btn-soft" onClick={() => sayCurrent(true)}><Turtle aria-hidden /> Trager</button>
              {mode !== 'woorden' && w?.sentence && <button className="btn btn-soft" onClick={() => sayCurrent(false, 'woord')}>Enkel het woord</button>}
              {w?.sentence && mode !== 'volledige-zinnen' && <button className="btn btn-soft" onClick={() => sayCurrent(false, 'zin')}><BookOpen aria-hidden /> Voorbeeldzin</button>}
              <label className="flex items-center gap-2 text-sm font-bold"><Snail aria-hidden size={18} /> Snelheid
                <input type="range" min={0.5} max={1.3} step={0.05} value={settings.speechRate} aria-valuetext={rateLabel(settings.speechRate)} onChange={(e) => save({ speechRate: Number(e.target.value) })} />
                <span aria-hidden>{rateLabel(settings.speechRate)}</span>
              </label>
            </div>
            {support === 'oefen' && (
              <div className="flex flex-wrap items-center gap-2">
                <button className="btn btn-soft" onClick={() => setHints((h) => h + 1)}>Tip</button>
                {hints >= 1 && <span>Het woord heeft {w.text.length} letters.</span>}
                {hints >= 2 && <span>Het begint met “{w.text[0]}”.</span>}
                {hints >= 3 && wordHint(w.text)}
              </div>
            )}
          </section>
          <section className="card grid gap-3" aria-label="Schrijf">
            {method === 'typen' && (
              <form className="grid gap-2" onSubmit={(e) => { e.preventDefault(); submitTyped(); }}>
                <label htmlFor="dw" className="font-bold">Typ wat je hoort</label>
                <input id="dw" autoFocus autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} className="rounded-xl border-2 p-4 text-3xl" value={typed} onChange={(e) => setTyped(e.target.value)} />
                {feedback && <p className="rounded-xl bg-soft p-3 text-lg" role="status">{feedback}</p>}
                <button className="btn text-xl" type="submit">{feedback ? 'Volgend woord' : 'Klaar, volgend woord'} <ChevronRight aria-hidden /></button>
              </form>
            )}
            {method === 'tablet' && (
              <>
                <p className="font-bold">Schrijf het woord op de lijnen. Met je vinger of met de pen.</p>
                <WritingPad ref={pad} height={mode === 'volledige-zinnen' ? 180 : 220} label="Schrijfbord voor het dicteewoord" />
                <button className="btn text-xl" onClick={submitPad}>Klaar, volgend woord <ChevronRight aria-hidden /></button>
              </>
            )}
            {method === 'papier' && (
              <>
                <p className="text-xl">Schrijf het woord in je schrift. Schrijf er het nummer <b>{i + 1}</b> voor.</p>
                <button className="btn text-xl" onClick={submitPaper}>Klaar, volgend woord <ChevronRight aria-hidden /></button>
              </>
            )}
          </section>
          {support === 'proef' && <p className="text-sm">Proefdictee: je ziet de woorden pas op het einde.</p>}
        </div>
      )}
    </Page>
  );
}

function wordHint(word: string) {
  const cats = classifyError(word, word.replace(/ij/, 'ei'));
  if (/ei|ij/.test(word)) return <span>Let op: ei of ij?</span>;
  if (/au|ou/.test(word)) return <span>Let op: au of ou?</span>;
  if (/[dt]$/.test(word)) return <span>Maak het woord langer: hoor je d of t?</span>;
  return cats.length ? null : <span>Zeg het woord zacht in stukjes.</span>;
}

/** Werkt de spellingtrainer bij met bevestigde resultaten. */
export async function applySpelling(childId: string, words: DictationWordResult[]) {
  const today = localDay();
  for (const r of words) {
    if (r.verdict !== 'juist' && r.verdict !== 'fout') continue;
    const key = r.expected.toLowerCase();
    const prev = await getHw('spelling', `${childId}:${key}`);
    if (!prev && r.verdict === 'juist') continue; // enkel woorden bijhouden die ooit moeilijk waren
    await putHw('spelling', updateSpelling(prev, { childId, word: key, ok: r.verdict === 'juist', categories: r.categories }, today));
  }
}

// ---------------- Nakijken (kind of ouder) ----------------
export function DictationCheck({ resultId, embedded, onClose }: { resultId: string; embedded?: boolean; onClose?: () => void }) {
  const { go, parentUnlocked } = useApp();
  const [r, setR] = useState<DictationResult | null>(null);
  const [crops, setCrops] = useState<Record<string, string>>({});
  useEffect(() => {
    getHw('dictations', resultId).then(async (x) => {
      setR(x ?? null);
      const urls: Record<string, string> = {};
      for (const w of x?.words ?? []) if (w.cropId) { const s = await getHw('scans', w.cropId); if (s?.image) urls[w.cropId] = URL.createObjectURL(s.image); }
      setCrops(urls);
    });
  }, [resultId]);
  useEffect(() => () => Object.values(crops).forEach((u) => URL.revokeObjectURL(u)), [crops]);
  if (!r) return embedded ? <p>Even laden…</p> : <Page><p>Even laden…</p></Page>;
  const asParent = parentUnlocked || !!embedded;
  const canDecide = (w: DictationWordResult) => isOpen(w.verdict) && (asParent || r.support === 'oefen');

  async function decide(k: number, ok: boolean, corrected?: string) {
    const words = r!.words.map((w, j) => {
      if (j !== k) return w;
      const written = corrected !== undefined ? corrected.trim() : w.written;
      return { ...w, written, verdict: ok ? ('juist' as const) : ('fout' as const), categories: ok ? [] : written ? classifyError(w.expected, written) : ['andere'], checkedBy: asParent ? ('ouder' as const) : ('kind' as const) };
    });
    const next = { ...r!, words, needsParentCheck: r!.support === 'proef' && words.some((w) => isOpen(w.verdict)) };
    await putHw('dictations', next);
    await applySpelling(r!.childId, [words[k]]);
    setR(next);
  }
  const ok = r.words.filter((w) => w.verdict === 'juist').length;
  const body = (
      <div className="card grid gap-3">
        {embedded && <div className="flex items-center gap-2"><h3 className="flex-1 text-xl font-bold">Dictee van {new Date(r.at).toLocaleDateString('nl-BE')}</h3>{onClose && <button className="btn btn-ghost" onClick={onClose}>Sluiten</button>}</div>}
        <p className="text-xl font-bold">{ok} van {r.words.length} woorden juist{r.words.some((w) => isOpen(w.verdict)) ? `, ${r.words.filter((w) => isOpen(w.verdict)).length} nog na te kijken` : ''}.</p>
        <ul className="grid gap-2">
          {r.words.map((w, k) => (
            <li key={k} className="grid gap-2 rounded-xl border-2 p-3 sm:grid-cols-[1fr_auto]">
              <div className="grid gap-1">
                <p className="text-2xl font-bold">{w.expected} <button className="align-middle" onClick={() => speaker.say(w.expected)} aria-label={`Luister naar ${w.expected}`}><Volume2 aria-hidden size={20} /></button></p>
                {w.cropId && crops[w.cropId] && <img src={crops[w.cropId]} alt={`Zo schreef je: ${w.expected}`} className="max-h-24 w-fit rounded border bg-white" />}
                {w.written !== undefined && w.written !== '' && <p className="text-sm">{r.method === 'typen' ? 'Je typte' : w.checkedBy === 'ai' ? 'De online coach las' : w.checkedBy === 'ouder' ? 'Een ouder las' : 'De tablet las'}: “{w.written}”{w.ocrConf !== undefined ? ` (zekerheid ${w.ocrConf}%)` : ''}</p>}
                {w.verdict === 'juist' && <p className="font-bold text-green-700">✔ Juist</p>}
                {w.verdict === 'fout' && <p><b>Nog oefenen.</b> {w.categories.map((c) => CATEGORIES[c as SpellingCategory]?.rule).filter(Boolean)[0]}</p>}
                {w.verdict === 'mogelijk-fout' && <p>✏️ <b>Mogelijk fout.</b> {(!asParent && r.support === 'proef') ? 'Een ouder kijkt dit na.' : <>Zo schrijf je het: <b>{w.expected}</b>. {w.categories.map((c) => CATEGORIES[c as SpellingCategory]?.rule).filter(Boolean)[0]} Telt pas als fout als het echt zo geschreven is.</>}</p>}
                {w.verdict === 'twijfel' && <p>🔍 <b>Onzeker.</b> {w.suggestion && w.suggestion !== 'Onzeker: een ouder kijkt dit na.' ? w.suggestion : ''} {r.support === 'proef' && !asParent ? 'Een ouder kijkt dit na.' : 'Kijk goed: heb je het zo geschreven?'}</p>}
                {w.verdict === 'niet-gemaakt' && <p>Niet ingevuld.</p>}
              </div>
              {canDecide(w) && (
                <div className="grid gap-2 self-center">
                  <div className="flex flex-wrap gap-2">
                    <button className="btn !min-h-11" onClick={() => decide(k, true)}>Juist geschreven</button>
                    <button className="btn btn-soft !min-h-11" onClick={() => decide(k, false)}>Anders geschreven</button>
                  </div>
                  {asParent && <ParentFix expected={w.expected} initial={w.written ?? ''} onSave={(t) => decide(k, judgeTyped(w.expected, t).verdict === 'juist', t)} />}
                </div>
              )}
            </li>
          ))}
        </ul>
        {!embedded && r.words.some((w) => w.verdict === 'fout') && <button className="btn" onClick={() => go({ name: 'spelling' })}>Oefen mijn moeilijke woorden</button>}
      </div>
  );
  if (embedded) return body;
  return (
    <Page>
      <TopBar title="Mijn dictee" onBack={() => go({ name: 'dictee' })} />
      {body}
    </Page>
  );
}

/** Ouder typt wat er echt staat; de app vergelijkt het met het woord. */
function ParentFix({ expected, initial, onSave }: { expected: string; initial: string; onSave: (t: string) => void }) {
  const [t, setT] = useState(initial);
  return (
    <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); if (t.trim()) onSave(t); }}>
      <label className="text-sm font-bold" htmlFor={`fix-${expected}`}>Wat staat er?</label>
      <input id={`fix-${expected}`} className="w-40 rounded-lg border-2 p-2" value={t} onChange={(e) => setT(e.target.value)} autoComplete="off" spellCheck={false} />
      <button className="btn btn-soft !min-h-10" type="submit">Bewaar</button>
    </form>
  );
}
