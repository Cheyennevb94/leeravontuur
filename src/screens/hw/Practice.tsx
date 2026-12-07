// Spellingtrainer, leescoach en oefenen voor een toets.
import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, Ear, Plus, Volume2 } from 'lucide-react';
import { useApp } from '../../app/AppContext';
import { Page, TopBar, Meter } from '../../components/ui';
import { LumiSays } from '../../components/art/Lumi';
import { Celebration } from '../../components/Celebration';
import { CATEGORIES, categoriesForGrade, dueSpelling, exerciseFor, isCorrect, isMastered, updateSpelling, classifyError } from '../../spelling/spelling';
import { BUILTIN_LISTS } from '../../spelling/builtinLists';
import { getHw, listHw, putHw, rewardEffort, deleteHw } from '../../homework/hwRepo';
import { useHwSettings } from '../../homework/useHwSettings';
import { speaker, splitSentences } from '../../speech/tts';
import { SpeechControls } from '../../speech/SpeechBar';
import { TalkButton } from '../../speech/TalkButton';
import { compareReading, GENERIC_QUESTIONS, syllables, words as wordsOf } from '../../reading/reading';
import { askCoach, cloudConfigured } from '../../ai/cloud';
import { maskPII } from '../../ai/privacy';
import { localDay, addDays } from '../../domain/dates';
import { uid } from '../../domain/rng';
import type { Homework, HwSubject, PlannedTest, SpellingItem, WordList } from '../../homework/types';

// ---------------- Spellingtrainer ----------------
export function SpellingTrainer() {
  const { child, go } = useApp();
  const [items, setItems] = useState<SpellingItem[]>([]);
  const [queue, setQueue] = useState<{ word: string; cats: string[] }[]>([]);
  const [k, setK] = useState(0);
  const [typed, setTyped] = useState('');
  const [fb, setFb] = useState<{ ok: boolean; text: string } | null>(null);
  const [done, setDone] = useState(false);
  const sid = useRef(uid());
  const today = localDay();
  useEffect(() => { if (child) listHw('spelling', child.id).then(setItems); }, [child?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!child) return null;
  const due = dueSpelling(items, today);
  const open = items.filter((i) => !isMastered(i));
  const cur = queue[k];
  const ex = cur ? exerciseFor(cur.word, cur.cats) : null;

  const startWith = (q: { word: string; cats: string[] }[]) => { setQueue(q); setK(0); setFb(null); setTyped(''); setDone(false); setTimeout(() => q[0] && speaker.say(q[0].word), 200); };
  async function answer(given: string) {
    if (!ex || !cur) return;
    const ok = ex.kind === 'kies' ? given === ex.answer : isCorrect(ex.answer, given);
    const prev = items.find((i) => i.word === cur.word);
    if (prev || !ok) {
      const upd = updateSpelling(prev, { childId: child!.id, word: cur.word, ok, categories: ok ? [] : ex.kind === 'luister' ? classifyError(cur.word, given) : [ex.category] }, today);
      await putHw('spelling', upd);
      setItems((all) => [...all.filter((i) => i.id !== upd.id), upd]);
    }
    const rule = CATEGORIES[ex.category]?.rule ?? '';
    setFb({ ok, text: ok ? 'Juist! Goed geluisterd.' : `Het is: ${cur.word}. ${rule}` });
  }
  async function nextOne() {
    setFb(null); setTyped('');
    if (k + 1 < queue.length) { setK(k + 1); speaker.say(queue[k + 1].word); }
    else { setDone(true); await rewardEffort(child!.id, 'spelling', sid.current); }
  }

  return (
    <Page>
      <TopBar title="Mijn spellingtrainer" onBack={() => { speaker.stop(); go({ name: 'home' }); }} />
      {done && <Celebration title="Knap geoefend!">Elke keer oefenen helpt. Je kreeg XP en munten.</Celebration>}
      {!cur || done ? (
        <div className="grid gap-4">
          <LumiSays mood="blij">{open.length ? `Je oefent ${open.length} ${open.length === 1 ? 'woord' : 'woorden'}. ${items.filter(isMastered).length} woorden ken je al echt: 3 keer na elkaar juist op verschillende dagen.` : 'Je hebt nog geen moeilijke woorden. Kies een spellingregel om te oefenen.'}</LumiSays>
          {due.length > 0 && <button className="btn text-xl" onClick={() => startWith(due.map((d) => ({ word: d.word, cats: d.categories })))}>Herhaal {due.length} {due.length === 1 ? 'woord' : 'woorden'} van vandaag</button>}
          {open.length > 0 && due.length === 0 && <p className="card">Vandaag staan er geen woorden klaar. Gespreide herhaling: je ziet ze terug over een paar dagen.</p>}
          <section className="card" aria-labelledby="regels">
            <h2 id="regels" className="text-xl font-bold">Oefen een spellingregel</h2>
            <ul className="mt-2 flex flex-wrap gap-2">
              {categoriesForGrade(child.grade).filter((c) => c !== 'andere').map((c) => {
                const pool = [...open.filter((i) => i.categories.includes(c)).map((i) => i.word), ...BUILTIN_LISTS.filter((l) => l.category === c).flatMap((l) => l.words.map((w) => w.text))];
                return <li key={c}><button className="btn btn-soft !min-h-11" disabled={!pool.length} onClick={() => startWith([...new Set(pool)].slice(0, 8).map((w) => ({ word: w, cats: [c] })))}>{CATEGORIES[c].label}</button></li>;
              })}
            </ul>
          </section>
          {open.length > 0 && (
            <section className="card" aria-labelledby="mw">
              <h2 id="mw" className="text-xl font-bold">Mijn woorden</h2>
              <ul className="mt-2 flex flex-wrap gap-2">{open.sort((a, b) => b.lapses - a.lapses).map((i) => <li key={i.id} className="rounded-full bg-soft px-3 py-1">{i.word} <span className="text-sm">({i.correctStreak}/3)</span></li>)}</ul>
            </section>
          )}
        </div>
      ) : (
        <div className="card grid gap-4">
          <Meter value={k / queue.length} label="Voortgang" />
          <button className="btn text-xl" onClick={() => speaker.say(cur.word)}><Ear aria-hidden /> Luister naar het woord</button>
          {ex!.kind === 'kies' ? (
            <div className="grid gap-3">
              <p className="text-4xl font-bold tracking-wider">{ex!.prompt}</p>
              <div className="flex gap-3">{ex!.options!.map((o) => <button key={o} disabled={!!fb} className="option !text-3xl" onClick={() => answer(o)}>{o}</button>)}</div>
            </div>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); if (!fb) answer(typed); }} className="grid gap-2">
              <label htmlFor="sp" className="font-bold">Typ het woord</label>
              <input id="sp" autoComplete="off" autoCapitalize="off" spellCheck={false} className="rounded-xl border-2 p-4 text-3xl" value={typed} onChange={(e) => setTyped(e.target.value)} disabled={!!fb} />
              {!fb && <button className="btn" type="submit">Controleer</button>}
            </form>
          )}
          {fb && <p className={`rounded-xl p-3 text-lg ${fb.ok ? 'bg-green-100 text-green-900' : 'bg-soft'}`} role="status">{fb.text}</p>}
          {fb && <button className="btn text-xl" onClick={nextOne}>Volgende</button>}
        </div>
      )}
    </Page>
  );
}

// ---------------- Leescoach ----------------
export function ReadingCoach({ homeworkId }: { homeworkId?: string }) {
  const { child, go, profiles } = useApp();
  const { settings, save } = useHwSettings();
  const [hw, setHw] = useState<Homework | null>(null);
  const [texts, setTexts] = useState<Homework[]>([]);
  const [flagged, setFlagged] = useState<string[]>([]);
  const [readAloud, setReadAloud] = useState<Set<number>>(new Set());
  const [result, setResult] = useState<Record<number, string>>({});
  const [word, setWord] = useState<{ w: string; text: string } | null>(null);
  const [questions, setQuestions] = useState<string[]>([]);
  const [answered, setAnswered] = useState(0);
  const [busy, setBusy] = useState(false);
  const start = useRef(Date.now());
  const sid = useRef(uid());
  const aiOn = cloudConfigured() && settings.aiConsent;
  useEffect(() => {
    if (homeworkId) getHw('homework', homeworkId).then((h) => setHw(h ?? null));
    else if (child) listHw('homework', child.id).then((all) => setTexts(all.filter((h) => h.exercises.length === 1 && h.exercises[0].id === 'tekst').sort((a, b) => b.createdAt.localeCompare(a.createdAt))));
  }, [homeworkId, child?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const sentences = useMemo(() => (hw ? splitSentences(hw.text) : []), [hw]);
  if (!child) return null;

  async function leave() {
    speaker.stop();
    if (hw) {
      const secs = Math.round((Date.now() - start.current) / 1000);
      await putHw('reading', { id: sid.current, childId: child!.id, title: hw.title, at: new Date().toISOString(), sentences: sentences.length, readAloud: readAloud.size, flaggedWords: flagged, practicedWords: [], questionsAnswered: answered, seconds: secs });
      if (secs > 30) await rewardEffort(child!.id, 'lezen', sid.current);
    }
    go({ name: 'home' });
  }
  async function explain(w: string) {
    const syl = syllables(w).join(' - ');
    setWord({ w, text: `In stukjes: ${syl}.` });
    speaker.say(w);
    if (aiOn) {
      setBusy(true);
      const res = await askCoach({ mode: 'woord-uitleg', grade: child!.grade, subject: 'nederlands', exerciseText: maskPII(hw?.text ?? '', profiles.map((p) => p.name)).text.slice(0, 2000), childMessage: `Wat betekent "${w}"?` }, child!.id);
      setBusy(false);
      if (res.ok) setWord({ w, text: `In stukjes: ${syl}. ${res.reply.say}` });
    }
  }
  async function loadQuestions() {
    if (!aiOn) { setQuestions(GENERIC_QUESTIONS); return; }
    setBusy(true);
    const res = await askCoach({ mode: 'leesvragen', grade: child!.grade, subject: 'nederlands', exerciseText: maskPII(hw!.text, profiles.map((p) => p.name)).text }, child!.id);
    setBusy(false);
    setQuestions(res.ok && res.reply.questions.length ? res.reply.questions : GENERIC_QUESTIONS);
  }

  if (!hw) {
    return (
      <Page>
        <TopBar title="Mijn leescoach" onBack={() => go({ name: 'home' })} />
        <div className="grid gap-4">
          <LumiSays mood="blij">Maak een foto van je leestekst. Ik lees voor, help met moeilijke woorden en luister als jij leest.</LumiSays>
          <button className="btn text-xl" onClick={() => go({ name: 'scan', purpose: 'lezen' })}>Scan een leestekst</button>
          {texts.length > 0 && (
            <section className="card"><h2 className="text-xl font-bold">Eerdere teksten</h2>
              <ul className="mt-2 grid gap-2">{texts.slice(0, 10).map((t) => <li key={t.id}><button className="lesson-card" onClick={() => go({ name: 'lezen', homeworkId: t.id })}>📖 {t.title}</button></li>)}</ul>
            </section>
          )}
        </div>
      </Page>
    );
  }

  return (
    <Page>
      <TopBar title={`Leescoach: ${hw.title}`} onBack={leave} />
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <section className="card grid content-start gap-3" aria-labelledby="tekst">
          <h2 id="tekst" className="text-xl font-bold">De tekst</h2>
          <SpeechControls text={hw.text} rate={settings.speechRate} onRate={(r) => save({ speechRate: r })} label="Lees alles voor" />
          <ol className="grid gap-3">
            {sentences.map((s, i) => (
              <li key={i} className="rounded-xl border-2 p-3">
                <p className="text-xl leading-relaxed">
                  {s.split(/(\s+)/).map((tok, j) => /\p{L}/u.test(tok) ? (
                    <button key={j} className={`rounded px-0.5 ${flagged.includes(wordsOf(tok)[0]) ? 'bg-amber-200 text-amber-950 underline decoration-dotted' : ''}`} onClick={() => explain(wordsOf(tok)[0] ?? tok)}>{tok}</button>
                  ) : <span key={j}>{tok}</span>)}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button className="btn btn-soft !min-h-10" onClick={() => speaker.say(s)}><Volume2 aria-hidden size={18} /> Lees deze zin</button>
                  <TalkButton label="Ik lees zelf (houd ingedrukt)" allowOnline={settings.onlineSpeech} onResult={(r) => {
                    const c = compareReading(s, [r.text, ...r.alternatives]);
                    setReadAloud((x) => new Set(x).add(i));
                    setFlagged((f) => [...new Set([...f, ...c.maybe])]);
                    setResult((x) => ({ ...x, [i]: c.maybe.length ? `Goed gelezen! Bij ${c.maybe.join(', ')} was ik niet zeker wat ik hoorde. Lees die nog eens.` : 'Mooi gelezen!' }));
                  }} />
                </div>
                {result[i] && <p className="mt-1" role="status">{result[i]}</p>}
              </li>
            ))}
          </ol>
          <p className="text-xs">De tablet hoort kinderstemmen en Vlaamse uitspraak niet altijd goed. Gele woorden zijn “misschien anders gelezen”, nooit fout.</p>
        </section>
        <aside className="grid content-start gap-3">
          {word && (
            <section className="card" aria-live="polite">
              <h2 className="text-xl font-bold">{word.w}</h2>
              <p className="text-lg">{word.text}</p>
              <button className="btn btn-soft mt-2" onClick={() => speaker.say(word.w)}><Volume2 aria-hidden /> Nog eens</button>
            </section>
          )}
          {busy && <p className="italic">Lumi denkt na…</p>}
          {flagged.length > 0 && (
            <section className="card"><h2 className="text-xl font-bold">Oefen deze woorden</h2>
              <ul className="mt-2 flex flex-wrap gap-2">{flagged.map((w) => <li key={w}><button className="btn btn-soft !min-h-10" onClick={() => explain(w)}>{w}</button></li>)}</ul>
            </section>
          )}
          <section className="card grid gap-2"><h2 className="text-xl font-bold">Begrijp je de tekst?</h2>
            {questions.length === 0 ? <button className="btn" onClick={loadQuestions}>Stel me vragen</button> : (
              <ol className="grid gap-2">{questions.map((q, i) => (
                <li key={i} className="grid gap-1"><p className="font-bold">{q} <button onClick={() => speaker.say(q)} aria-label="Lees de vraag voor"><Volume2 aria-hidden size={18} className="inline" /></button></p>
                  <button className="btn btn-soft !min-h-10 justify-self-start" onClick={() => setAnswered((a) => a + 1)}>Ik heb geantwoord</button></li>
              ))}</ol>
            )}
            <p className="text-xs">Zeg je antwoord hardop tegen een volwassene of denk het rustig in je hoofd.</p>
          </section>
        </aside>
      </div>
    </Page>
  );
}

// ---------------- Oefenen voor de toets ----------------
const SUBJ: Record<HwSubject, string> = { rekenen: 'Wiskunde', nederlands: 'Nederlands', wo: 'Wereldoriëntatie', arabisch: 'Arabisch', onbekend: 'Ander vak' };
export function TestPrep() {
  const { child, go } = useApp();
  const [tests, setTests] = useState<PlannedTest[]>([]);
  const [lists, setLists] = useState<WordList[]>([]);
  const [hws, setHws] = useState<Homework[]>([]);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState<PlannedTest | null>(null);
  const today = localDay();
  const load = async () => {
    if (!child) return;
    setTests((await listHw('tests', child.id)).sort((a, b) => a.date.localeCompare(b.date)));
    setLists(await listHw('wordLists', child.id));
    setHws(await listHw('homework', child.id));
  };
  useEffect(() => { load(); }, [child?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!child) return null;
  const upcoming = tests.filter((t) => t.date >= today);
  const dictees = lists.filter((l) => l.testDate && l.testDate >= today && !tests.some((t) => t.wordListId === l.id));
  const daysUntil = (d: string) => Math.round((Date.parse(d) - Date.parse(today)) / 86400000);

  return (
    <Page>
      <TopBar title="Oefen voor mijn toets" onBack={() => go({ name: 'home' })} />
      <div className="grid gap-4">
        <LumiSays mood="blij">Elke dag een beetje oefenen werkt beter dan alles op één dag. Kies je toets.</LumiSays>
        {[...upcoming.map((t) => ({ t, l: lists.find((l) => l.id === t.wordListId) })), ...dictees.map((l) => ({ t: { id: `d-${l.id}`, childId: child.id, title: `Dictee: ${l.title}`, subject: 'nederlands' as HwSubject, date: l.testDate!, wordListId: l.id, updatedAt: l.updatedAt } as PlannedTest, l }))].map(({ t, l }) => (
          <section key={t.id} className="card grid gap-2">
            <h2 className="flex items-center gap-2 text-xl font-bold"><CalendarDays aria-hidden /> {t.title}</h2>
            <p>{SUBJ[t.subject]} · {new Date(t.date).toLocaleDateString('nl-BE', { weekday: 'long', day: 'numeric', month: 'long' })} · {daysUntil(t.date) === 0 ? 'vandaag' : daysUntil(t.date) === 1 ? 'morgen' : `nog ${daysUntil(t.date)} dagen`}</p>
            {t.note && <p className="text-sm">{t.note}</p>}
            <div className="flex flex-wrap gap-2">
              {l && <button className="btn" onClick={() => go({ name: 'dicteeRun', listId: l.id, mode: 'zinnen-met-woord', support: daysUntil(t.date) <= 1 ? 'proef' : 'oefen', method: 'papier', order: 'willekeurig' })}>{daysUntil(t.date) <= 1 ? 'Proefdictee' : 'Oefendictee'}</button>}
              {hws.filter((h) => h.subject === t.subject).slice(0, 2).map((h) => <button key={h.id} className="btn btn-soft" onClick={() => go({ name: 'coach', homeworkId: h.id })}>Oefen: {h.title}</button>)}
              {t.subject === 'nederlands' && <button className="btn btn-soft" onClick={() => go({ name: 'spelling' })}>Spellingtrainer</button>}
              {!l && !t.id.startsWith('d-') && <button className="btn btn-ghost" onClick={async () => { await deleteHw('tests', t.id); load(); }}>Verwijder</button>}
            </div>
          </section>
        ))}
        {upcoming.length === 0 && dictees.length === 0 && <p className="card">Er staat nog geen toets gepland. Vraag mama of papa om hem toe te voegen, of doe het samen.</p>}
        {!adding ? <button className="btn btn-soft justify-self-start" onClick={() => { setAdding(true); setDraft({ id: uid(), childId: child.id, title: '', subject: 'rekenen', date: addDays(today, 3), updatedAt: new Date().toISOString() }); }}><Plus aria-hidden /> Toets toevoegen</button> : draft && (
          <form className="card grid gap-3" onSubmit={async (e) => { e.preventDefault(); if (!draft.title.trim()) return; await putHw('tests', { ...draft, title: draft.title.trim(), updatedAt: new Date().toISOString() }); setAdding(false); load(); }}>
            <label className="grid gap-1 font-bold">Wat voor toets?<input className="rounded-xl border-2 p-3 font-normal" maxLength={80} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="bv. Toets tafels van 3 en 4" /></label>
            <label className="grid gap-1 font-bold">Vak<select className="rounded-xl border-2 p-3 font-normal" value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value as HwSubject })}>{Object.entries(SUBJ).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label className="grid gap-1 font-bold">Datum<input type="date" className="rounded-xl border-2 p-3 font-normal" min={today} value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} /></label>
            {draft.subject === 'nederlands' && lists.length > 0 && <label className="grid gap-1 font-bold">Woordenlijst (optioneel)<select className="rounded-xl border-2 p-3 font-normal" value={draft.wordListId ?? ''} onChange={(e) => setDraft({ ...draft, wordListId: e.target.value || undefined })}><option value="">Geen</option>{lists.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}</select></label>}
            <div className="flex gap-2"><button className="btn" type="submit">Bewaar</button><button type="button" className="btn btn-ghost" onClick={() => setAdding(false)}>Annuleer</button></div>
          </form>
        )}
      </div>
    </Page>
  );
}
