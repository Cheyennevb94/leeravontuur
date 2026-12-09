// Spellingtrainer, leescoach en oefenen voor een toets.
import { useEffect, useMemo, useRef, useState } from 'react';
import { coachGrade } from '../../domain/grades';
import { CalendarDays, ClipboardCheck, Ear, Play, Plus, Volume2 } from 'lucide-react';
import * as repo from '../../db/repo';
import type { LessonResult } from '../../domain/types';
import { buildPrepLesson, prepPlan, PREP_TOPICS, startTarget, tablesFromTitle, type PrepDay } from '../../homework/testPrep';
import { TopicPicker } from './ParentHw';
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
import { SupportWord } from '../../support/ReadableText';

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
      const res = await askCoach({ mode: 'woord-uitleg', grade: coachGrade(child!.grade), subject: 'nederlands', exerciseText: maskPII(hw?.text ?? '', profiles.map((p) => p.name)).text.slice(0, 2000), childMessage: `Wat betekent "${w}"?` }, child!.id);
      setBusy(false);
      if (res.ok) setWord({ w, text: `In stukjes: ${syl}. ${res.reply.say}` });
    }
  }
  async function loadQuestions() {
    if (!aiOn) { setQuestions(GENERIC_QUESTIONS); return; }
    setBusy(true);
    const res = await askCoach({ mode: 'leesvragen', grade: coachGrade(child!.grade), subject: 'nederlands', exerciseText: maskPII(hw!.text, profiles.map((p) => p.name)).text }, child!.id);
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
                    <button key={j} className={`rounded px-0.5 ${flagged.includes(wordsOf(tok)[0]) ? 'bg-amber-200 text-amber-950 underline decoration-dotted' : ''}`} onClick={() => explain(wordsOf(tok)[0] ?? tok)}><SupportWord tok={tok} /></button>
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
const DAY_ICON: Record<PrepDay['kind'], string> = { oefen: '✏️', proef: '📝', toets: '🎯', rust: '😴' };
const field = 'rounded-xl border-2 p-3 font-normal';

export function TestPrep() {
  const { child, go } = useApp();
  const [tests, setTests] = useState<PlannedTest[]>([]);
  const [lists, setLists] = useState<WordList[]>([]);
  const [hws, setHws] = useState<Homework[]>([]);
  const [results, setResults] = useState<LessonResult[]>([]);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState<PlannedTest | null>(null);
  const today = localDay();
  const load = async () => {
    if (!child) return;
    setTests((await listHw('tests', child.id)).sort((a, b) => a.date.localeCompare(b.date)));
    setLists(await listHw('wordLists', child.id));
    setHws(await listHw('homework', child.id));
    setResults(await repo.byChild('results', child.id));
  };
  useEffect(() => { load(); }, [child?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!child) return null;
  const upcoming = tests.filter((t) => t.date >= today);
  const dictees = lists.filter((l) => l.testDate && l.testDate >= today && !tests.some((t) => t.wordListId === l.id));
  const daysUntil = (d: string) => Math.round((Date.parse(d) - Date.parse(today)) / 86400000);
  const all = [...upcoming.map((t) => ({ t, l: lists.find((l) => l.id === t.wordListId) })), ...dictees.map((l) => ({ t: { id: `d-${l.id}`, childId: child.id, title: `Dictee: ${l.title}`, subject: 'nederlands' as HwSubject, date: l.testDate!, wordListId: l.id, updatedAt: l.updatedAt } as PlannedTest, l }))];
  const others = all.map(({ t }) => ({ date: t.date, title: t.title }));

  async function setTopic(t: PlannedTest, topic: string | undefined) {
    await putHw('tests', { ...t, topic, updatedAt: new Date().toISOString() });
    load();
  }

  return (
    <Page>
      <TopBar title="Oefen voor mijn toets" onBack={() => go({ name: 'home' })} />
      <div className="grid gap-4">
        <LumiSays mood="blij">Elke dag een beetje oefenen werkt beter dan alles op één dag. Kies je toets en druk op Start oefenen.</LumiSays>
        {all.map(({ t, l }) => {
          const oefen = buildPrepLesson(t, child.grade, 'oefen', today);
          const proef = buildPrepLesson(t, child.grade, 'proef', today);
          const mine = results.filter((r) => r.lessonId.startsWith(`toets-${t.id}-`));
          const sessions = new Set(mine.map((r) => r.sessionId)).size;
          const lastProef = mine.filter((r) => r.lessonId.includes('-proef-')).sort((a, b) => b.at.localeCompare(a.at))[0];
          const practicedToday = mine.some((r) => localDay(new Date(r.at)) === today);
          const hw = hws.filter((h) => h.subject === t.subject).slice(0, 2);
          const topicLabel = t.topic ? PREP_TOPICS.find((x) => x.key === t.topic)?.label : undefined;
          const tables = t.tables?.length ? t.tables : tablesFromTitle(t.title);
          const dLeft = daysUntil(t.date);
          const plan = prepPlan(today, t.date, others.filter((o) => o.title !== t.title), child.schoolDays ?? []).slice(0, 8);
          // Elke toets heeft een "Start oefenen"-knop (zie startTarget in testPrep.ts).
          const target = startTarget({ subject: t.subject, hasLesson: !!oefen, hasWordList: !!l, hasHomework: !!hw[0] });
          const start = target === 'les' && oefen
            ? () => go({ name: 'lesson', lesson: oefen })
            : target === 'dictee' && l
              ? () => go({ name: 'dicteeRun', listId: l.id, mode: 'zinnen-met-woord', support: dLeft <= 1 ? 'proef' : 'oefen', method: 'papier', order: 'willekeurig' })
              : target === 'huiswerk' && hw[0]
                ? () => go({ name: 'coach', homeworkId: hw[0].id })
                : target === 'coach'
                  ? () => go({ name: 'coach' })
                  : null;
          return (
            <section key={t.id} className="card grid gap-3" aria-labelledby={`t-${t.id}`}>
              <div className="flex flex-wrap items-start gap-2">
                <h2 id={`t-${t.id}`} className="flex flex-1 items-center gap-2 text-xl font-bold"><CalendarDays aria-hidden /> {t.title}</h2>
                <span className="rounded-full bg-soft px-3 py-1 font-bold">{dLeft === 0 ? 'vandaag' : dLeft === 1 ? 'morgen' : `nog ${dLeft} dagen`}</span>
              </div>
              <dl className="grid gap-x-4 gap-y-1 text-base sm:grid-cols-2">
                <div><dt className="inline font-bold">Vak: </dt><dd className="inline">{SUBJ[t.subject]}</dd></div>
                <div><dt className="inline font-bold">Datum: </dt><dd className="inline">{new Date(t.date + 'T12:00:00').toLocaleDateString('nl-BE', { weekday: 'long', day: 'numeric', month: 'long' })}</dd></div>
                <div className="sm:col-span-2"><dt className="inline font-bold">Leerstof: </dt><dd className="inline">{tables.length ? `tafel${tables.length > 1 ? 's' : ''} van ${tables.join(', ').replace(/, (\d+)$/, ' en $1')}` : topicLabel ?? (l ? `woorden van ${l.title}` : 'nog niet gekozen')}</dd></div>
                <div className="sm:col-span-2"><dt className="inline font-bold">Voortgang: </dt><dd className="inline">{sessions === 0 ? 'nog niet geoefend' : `${sessions} keer geoefend${practicedToday ? ', ook vandaag' : ''}`}{lastProef ? ` · laatste proeftoets: ${lastProef.correctFirstTry + lastProef.correctAfterHint + (lastProef.correctAfterRetry ?? 0)} van ${lastProef.total} juist` : ''}</dd></div>
              </dl>
              {t.note && <p className="text-sm">{t.note}</p>}

              {target === 'kies-leerstof' && (
                <div className="grid gap-2 rounded-2xl bg-soft p-3">
                  <p className="font-bold">Wat moet je kennen voor deze toets? Kies het hier, dan kan je meteen starten.</p>
                  <TopicPicker subject={t.subject} value={t.topic} onChange={(v) => setTopic(t, v)} className={field} />
                </div>
              )}
              <button className="btn btn-start text-2xl" onClick={start ?? undefined} disabled={!start} aria-describedby={!start ? `start-help-${t.id}` : undefined}><Play aria-hidden /> Start oefenen</button>
              {!start && <p id={`start-help-${t.id}`} className="text-sm">Kies eerst de leerstof hierboven.</p>}
              {target === 'coach' && <p className="text-sm">Voor dit vak maak ik nog geen eigen oefeningen. Je coach helpt je: typ wat je moet kennen, of scan je les.</p>}

              <div className="flex flex-wrap gap-2">
                {proef && <button className="btn btn-soft" onClick={() => go({ name: 'lesson', lesson: proef })}><ClipboardCheck aria-hidden /> Proeftoets</button>}
                {l && oefen && <button className="btn btn-soft" onClick={() => go({ name: 'dicteeRun', listId: l.id, mode: 'zinnen-met-woord', support: dLeft <= 1 ? 'proef' : 'oefen', method: 'papier', order: 'willekeurig' })}>{dLeft <= 1 ? 'Proefdictee' : 'Oefendictee'}</button>}
                {hw.map((h) => <button key={h.id} className="btn btn-soft" onClick={() => go({ name: 'coach', homeworkId: h.id })}>Oefen: {h.title}</button>)}
                {t.subject === 'nederlands' && <button className="btn btn-soft" onClick={() => go({ name: 'spelling' })}>Spellingtrainer</button>}
              </div>

              {plan.length > 1 && (
                <details open={dLeft <= 7}>
                  <summary className="cursor-pointer font-bold">Mijn oefenplan</summary>
                  <ol className="mt-2 grid gap-1">
                    {plan.map((d) => (
                      <li key={d.date} className={`grid grid-cols-[1.75rem_6.5rem_1fr] items-center gap-x-2 rounded-xl px-2 py-1 ${d.date === today ? 'bg-soft font-bold' : ''}`}>
                        <span aria-hidden>{DAY_ICON[d.kind]}</span>
                        <span>{new Date(d.date + 'T12:00:00').toLocaleDateString('nl-BE', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                        <span>{d.kind === 'oefen' ? 'Korte oefening (5 minuten)' : d.kind === 'proef' ? 'Proeftoets' : d.kind === 'toets' ? 'Toets! Je bent klaar.' : 'Rustdag'}</span>
                        {d.note && <span className="col-start-3 text-sm">{d.note}</span>}
                      </li>
                    ))}
                  </ol>
                </details>
              )}
              {!l && !t.id.startsWith('d-') && <button className="btn btn-ghost justify-self-start !min-h-10" onClick={async () => { await deleteHw('tests', t.id); load(); }}>Verwijder deze toets</button>}
            </section>
          );
        })}
        {all.length === 0 && <p className="card">Er staat nog geen toets gepland. Vraag mama of papa om hem toe te voegen, of doe het samen.</p>}
        {!adding ? <button className="btn btn-soft justify-self-start" onClick={() => { setAdding(true); setDraft({ id: uid(), childId: child.id, title: '', subject: 'rekenen', date: addDays(today, 3), updatedAt: new Date().toISOString() }); }}><Plus aria-hidden /> Toets toevoegen</button> : draft && (
          <form className="card grid gap-3" onSubmit={async (e) => { e.preventDefault(); if (!draft.title.trim()) return; await putHw('tests', { ...draft, title: draft.title.trim().slice(0, 80), updatedAt: new Date().toISOString() }); setAdding(false); load(); }}>
            <label className="grid gap-1 font-bold">Wat voor toets?<input className={field} maxLength={80} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="bv. Toets tafels van 2 en 5" /></label>
            <label className="grid gap-1 font-bold">Vak<select className={field} value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value as HwSubject, topic: undefined })}>{Object.entries(SUBJ).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <TopicPicker subject={draft.subject} value={draft.topic} onChange={(topic) => setDraft({ ...draft, topic })} className={field} />
            <label className="grid gap-1 font-bold">Datum<input type="date" className={field} min={today} value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} /></label>
            {draft.subject === 'nederlands' && lists.length > 0 && <label className="grid gap-1 font-bold">Woordenlijst (optioneel)<select className={field} value={draft.wordListId ?? ''} onChange={(e) => setDraft({ ...draft, wordListId: e.target.value || undefined })}><option value="">Geen</option>{lists.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}</select></label>}
            <div className="flex gap-2"><button className="btn" type="submit">Bewaar</button><button type="button" className="btn btn-ghost" onClick={() => setAdding(false)}>Annuleer</button></div>
          </form>
        )}
      </div>
    </Page>
  );
}
