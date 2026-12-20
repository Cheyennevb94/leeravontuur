// Huiswerkcoach: stap voor stap, hints, tekeningen, voorbeelden, vergelijkbare
// oefeningen, vragen stellen (typen of praten) en nakijken zonder voorzeggen.
import { BREAK_TEXT, detectIntent } from '../../coach/intents';
import { numberWordMatches } from '../../support/numberWords';
import { ReadableText } from '../../support/ReadableText';
import { coachGrade } from '../../domain/grades';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, HelpCircle, Lightbulb, Plus, Send, Shuffle, Volume2 } from 'lucide-react';
import { useApp } from '../../app/AppContext';
import { Page, TopBar } from '../../components/ui';
import { Lumi } from '../../components/art/Lumi';
import { Celebration } from '../../components/Celebration';
import { CoachVisual } from '../../coach/Visuals';
import { localIntro, planSum, planFraction, findFraction, findShade, planShade, praise, similarPlan, stepHints, tryAgain, explainInstructions, type MathPlan } from '../../coach/localCoach';
import { findSums, solveSum, arabicInfo, type Sum } from '../../homework/analyze';
import { getHw, putHw, rewardEffort } from '../../homework/hwRepo';
import { useHwSettings } from '../../homework/useHwSettings';
import { askCoach, cloudConfigured } from '../../ai/cloud';
import { maskPII } from '../../ai/privacy';
import { speaker } from '../../speech/tts';
import { SpeechControls } from '../../speech/SpeechBar';
import { TalkButton } from '../../speech/TalkButton';
import type { Exercise, Homework } from '../../homework/types';
import { HelpCard } from './HelpCard';
import { buildHelp } from '../../homework/assist';
import { areaToSubject, isMathArea, topicOf, type HwArea } from '../../homework/classify';
import { findMathTasks } from '../../homework/mathParse';
import { bankLesson, levelRangeFor } from '../../content/bank';
import type { CoachTurn } from '../../../supabase/functions/_shared/contract.ts';
import { uid } from '../../domain/rng';

interface Msg { id: string; from: 'coach' | 'kind'; text: string; visual?: MathPlan['steps'][number]['visual']; steps?: string[] }

export function CoachScreen({ homeworkId, check }: { homeworkId?: string; check?: boolean }) {
  const { child, go, profiles } = useApp();
  const { settings, save } = useHwSettings();
  const [hw, setHw] = useState<Homework | null>(null);
  const [exIdx, setExIdx] = useState(0);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [heardCheck, setHeardCheck] = useState(false);
  const [plan, setPlan] = useState<MathPlan | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [answer, setAnswer] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [hintsHere, setHintsHere] = useState(0);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [practice, setPractice] = useState<Sum | null>(null);
  /** Hoeveelste tip bij de huidige stap (tips gaan van klein naar groot). */
  const [hintLevel, setHintLevel] = useState(0);
  /** Uitleg die Lumi stap per stap toont; het kind tikt op "Volgende stap". */
  const [walk, setWalk] = useState<{ lines: string[]; idx: number; after: 'echte-som' | 'klaar' | 'zelf' } | null>(null);
  const stats = useRef({ start: Date.now(), hints: 0, solo: 0, help: 0, ai: 0, spoken: false, id: uid() });
  const endRef = useRef<HTMLLIElement>(null);
  // Hooks altijd vóór een vroege return (anders crasht React als het kind later geladen wordt).
  const voiceTurn = useRef(false); // het kind sprak: de coach antwoordt ook mondeling
  const [listenAgain, setListenAgain] = useState(0);
  const aiOn = cloudConfigured() && settings.aiConsent;

  useEffect(() => {
    if (homeworkId) getHw('homework', homeworkId).then((h) => setHw(h ?? null));
  }, [homeworkId]);

  const exercises: Exercise[] = useMemo(() => hw?.exercises.length ? hw.exercises : hw ? [{ id: 'oef-1', text: hw.text, kind: 'tekst' }] : [], [hw]);
  const ex = exercises[exIdx];

  // Start een oefening
  useEffect(() => {
    if (!child) return;
    setAttempts(0); setHintsHere(0); setStepIdx(0); setAnswer(''); setPractice(null); setHintLevel(0); setWalk(null);
    if (!hw) {
      setPlan(null);
      setMsgs([{ id: uid(), from: 'coach', text: aiOn ? 'Hoi! Ik ben Lumi, een computerprogramma dat helpt met huiswerk. Waar wil je hulp bij? Typ je vraag of houd de knop ingedrukt en praat.' : 'Hoi! Ik ben Lumi. Ik kan je helpen met sommen. Typ een som, bijvoorbeeld 8 + 5 =, of scan je huiswerk.' }]);
      return;
    }
    if (!ex) return;
    if (check) { setMsgs([{ id: uid(), from: 'coach', text: 'Ik kijk je antwoorden na. Ik zeg niet wat het juiste antwoord is, maar wel waar je nog eens moet kijken.' }]); return; }
    const intro = localIntro(ex.text, child.grade);
    // Onder elkaar cijferen: dezelfde stap-voor-stap-begeleiding als een gewone som.
    const task = findMathTasks(ex.text)[0];
    if (!intro.plan && task?.type === 'cijferen') { const p = planSum({ raw: `${task.a} ${task.op} ${task.b} =`, a: task.a, op: task.op, b: task.b }); if (p) { intro.plan = p; intro.say = p.intro; } }
    if (!intro.plan) {
      // Geen som die Lumi stap voor stap kan begeleiden: uitleg volgens het VAK van de opdracht
      // (vroeger kreeg elke niet-som een taaluitleg, ook rekenhuiswerk).
      const h = buildHelp(ex);
      intro.say = h.unclear ? h.explanation : `${h.areaLabel}: ${h.topic}. ${h.explanation} Kijk naar de hulpkaart voor tips.`;
    }
    setPlan(intro.plan);
    const extra = ex.kind === 'arabisch' ? arabicNote(ex.text) : '';
    setMsgs([{ id: uid(), from: 'coach', text: intro.say + extra }]);
    if (intro.plan) setTimeout(() => pushCoach(intro.plan!.steps[0].say, intro.plan!.steps[0].visual), 50);
  }, [hw?.id, exIdx, child?.id, check]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { endRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' }); }, [msgs]);

  if (!child) return null;

  function pushCoach(text: string, visual?: Msg['visual'], steps?: string[]) {
    setMsgs((m) => [...m, { id: uid(), from: 'coach', text, visual, steps }]);
    if (child!.a11y.readAloud || voiceTurn.current) {
      speaker.speak(steps?.length ? [text, ...steps] : text);
      if (voiceTurn.current && settings.conversationMode) setListenAgain((n) => n + 1);
    }
  }
  const pushKid = (text: string) => setMsgs((m) => [...m, { id: uid(), from: 'kind', text }]);

  function checkStep() {
    if (!plan) return;
    const step = plan.steps[stepIdx];
    let n = Number(answer.replace(',', '.').trim());
    // Deel 4: getal in woorden met een spelfout ("drieentwintich") telt als het getal juist is.
    if (Number.isNaN(n) && step.ask && Number.isInteger(step.ask.answer) && numberWordMatches(answer, step.ask.answer)) n = step.ask.answer;
    if (!answer.trim() || Number.isNaN(n)) return;
    pushKid(answer);
    setAnswer('');
    if (!step.ask) return;
    if (n === step.ask.answer) {
      const next = stepIdx + 1;
      setHintLevel(0);
      if (next < plan.steps.length) {
        setStepIdx(next);
        pushCoach(`${praise(next)} ${plan.steps[next].say}`, plan.steps[next].visual);
      } else finishExercise(true);
    } else {
      const a = attempts + 1;
      setAttempts(a);
      if (a >= 3) {
        // Pas na 3 pogingen: de uitwerking, één stap tegelijk.
        stats.current.help++;
        startWalk(plan.explainSteps, 'klaar', 'Dat was moeilijk. Kijk mee, stap voor stap.');
        markDone(false);
      } else {
        const hs = stepHints(step);
        const h = hs[Math.min(hintLevel, hs.length - 1)];
        setHintLevel((l) => l + 1);
        pushCoach(`${tryAgain(a - 1)} Tip: ${h}`, a >= 2 ? step.hintVisual : undefined);
      }
    }
  }

  /** Stap zonder vraag (bv. "kijk naar de groepjes"): verder met de knop. */
  function nextStep() {
    if (!plan) return;
    const next = stepIdx + 1;
    if (next >= plan.steps.length) return;
    setStepIdx(next);
    setHintLevel(0);
    pushCoach(plan.steps[next].say, plan.steps[next].visual);
  }

  function startWalk(lines: string[], after: 'echte-som' | 'klaar' | 'zelf', lead: string, visual?: Msg['visual']) {
    if (!lines.length) return;
    setWalk({ lines, idx: 0, after });
    pushCoach(`${lead} ${lines[0]}`, visual);
  }
  function nextWalk() {
    if (!walk) return;
    const idx = walk.idx + 1;
    if (idx < walk.lines.length) {
      setWalk({ ...walk, idx });
      pushCoach(walk.lines[idx]);
      return;
    }
    setWalk(null);
    if (walk.after === 'echte-som' && plan) {
      const step = plan.steps[stepIdx];
      pushCoach(`Nu jij weer met de echte som. ${step?.say ?? ''}`, step?.visual);
    } else if (walk.after === 'zelf') pushCoach('Probeer het nu zelf. Typ je antwoord of je vraag hieronder. Lukt het niet? Vraag een tip.');
    else pushCoach('Probeer nu een gelijkaardige oefening. Die lukt vast!');
  }

  function finishExercise(solved: boolean) {
    const solo = solved && hintsHere === 0 && attempts === 0;
    if (solo) stats.current.solo++; else stats.current.help++;
    pushCoach(solo ? 'Helemaal zelf opgelost! Wat knap.' : 'Gelukt! Door te blijven proberen, leer je het.');
    markDone(solo);
  }
  async function markDone(solo: boolean) {
    if (!hw || !ex) return;
    const next = { ...hw, progress: { ...hw.progress, [ex.id]: { hints: hintsHere, solo, done: true, aiCalls: hw.progress[ex.id]?.aiCalls ?? 0 } }, updatedAt: new Date().toISOString() };
    setHw(next);
    await putHw('homework', next);
  }

  async function hint() {
    stats.current.hints++;
    setHintsHere((h) => h + 1);
    if (plan) {
      const step = plan.steps[stepIdx];
      if (!step?.ask) { pushCoach('Kijk goed naar de tekening. Druk dan op "Volgende stap".', step?.visual); return; }
      const hs = stepHints(step);
      const last = hintLevel >= hs.length - 1;
      const fallback: Msg['visual'] = plan.fraction || plan.shade ? undefined : { kind: 'mab', numbers: [plan.sum.a, plan.sum.b].filter((x) => x < 1000) };
      pushCoach(`Tip: ${hs[Math.min(hintLevel, hs.length - 1)]}`, last || hintsHere >= 1 ? step.hintVisual ?? step.visual ?? fallback : undefined);
      setHintLevel((l) => l + 1);
      return;
    }
    if (aiOn) return ai('hint');
    const h = ex ? buildHelp(ex) : null;
    const tip = h?.hints[Math.min(hintLevel, Math.max(0, (h?.hints.length ?? 1) - 1))];
    setHintLevel((l) => l + 1);
    if (tip) { pushCoach(`Tip: ${tip}`, hintLevel >= 1 ? h?.visual : undefined); return; }
    const instr = explainInstructions(ex?.text ?? '');
    pushCoach(instr.length ? instr.join(' ') : 'Lees de opdracht nog eens rustig. Wat moet je doen? Vraag anders hulp aan mama, papa of de juf.');
  }

  async function notUnderstood() {
    stats.current.hints++;
    setHintsHere((h) => h + 1);
    if (plan) {
      const p2 = similarPlan(plan, 7);
      if (p2) {
        startWalk(p2.explainSteps, 'echte-som', `Geen probleem. We doen eerst samen een andere: ${p2.sum.raw.replace(/\s*=\s*$/, '')}.`, p2.steps.find((x) => x.visual)?.visual);
        return;
      }
    }
    if (aiOn) return ai('gesprek', 'Ik snap het niet. Kun je het anders uitleggen?');
    const h = ex ? buildHelp(ex) : null;
    if (h && isMathArea(h.area)) { pushCoach(`Geen probleem. ${h.explanation} ${h.hints[0] ?? ''}`, h.visual); return; }
    pushCoach('Zullen we het in kleine stukjes doen? Lees eerst alleen de eerste zin. Ik lees hem voor.');
    speaker.speak(ex?.text.split(/\n/)[0] ?? '');
  }

  async function ai(mode: 'uitleg' | 'hint' | 'gesprek' | 'vergelijkbaar', childMessage?: string) {
    if (busy) return;
    setBusy(true);
    const names = profiles.map((p) => p.name);
    const history: CoachTurn[] = msgs.slice(-10).map((m) => ({ role: m.from, text: maskPII(m.text, names).text }));
    const res = await askCoach({
      mode, grade: coachGrade(child!.grade), subject: ex?.area ? areaToSubject(ex.area) : hw?.subject ?? 'onbekend', area: ex?.area,
      exerciseText: maskPII(ex?.context ? `${ex.context}\n\nVraag: ${ex.text}` : ex?.text ?? '', names).text,
      childMessage: childMessage ? maskPII(childMessage, names).text : undefined,
      history, attempts
    }, child!.id);
    setBusy(false);
    stats.current.ai++;
    if (!res.ok) { pushCoach(`${res.message}`); return; }
    const r = res.reply;
    if (r.safetyConcern) pushCoach('Dat is belangrijk. Vertel dit meteen aan een volwassene die je vertrouwt, zoals mama, papa of de juf.');
    // Eén stap tegelijk: het kind tikt op "Volgende stap" en denkt telkens zelf mee.
    if (r.steps.length > 1) startWalk(r.steps, 'zelf', r.say);
    else pushCoach(r.steps.length ? `${r.say} ${r.steps[0]}` : r.say);
    if (r.similar.length) pushCoach(`Probeer deze eens: ${r.similar.join('   ')}`);
  }

  async function sendTyped(text: string) {
    const t = text.trim();
    if (!t) return;
    setTyped('');
    pushKid(t);
    // Eenvoudige vragen lokaal afhandelen (gratis en snel).
    const intent = detectIntent(t);
    if (intent === 'stop') { speaker.stop(); return; }
    if (intent === 'moe') { pushCoach(BREAK_TEXT); return; }
    if (intent === 'trager' || intent === 'sneller') {
      const r = Math.max(0.5, Math.min(1.3, settings.speechRate + (intent === 'trager' ? -0.15 : 0.15)));
      await save({ speechRate: r });
      pushCoach(intent === 'trager' ? 'Oké, ik praat nu trager.' : 'Oké, ik praat nu iets sneller.');
      return;
    }
    if (intent === 'herhaal') { const last = [...msgs].reverse().find((m) => m.from === 'coach'); if (last) { speaker.speak(last.text); pushCoach(last.text, last.visual, last.steps); return; } }
    if (intent === 'tip') return hint();
    if ((intent === 'voorbeeld' || intent === 'snap-niet') && (plan || !aiOn)) return notUnderstood();
    if (intent === 'is-juist' && plan) { pushCoach('Typ of zeg je antwoord in het vakje "Jouw antwoord" en druk op Controleer. Dan kijk ik het na.'); return; }
    // Een getypte som kan altijd offline begeleid worden.
    const fr = !hw ? findFraction(t) : null;
    const sh = !hw && !fr ? findShade(t) : null;
    const frPlan = (fr && planFraction(fr.n, fr.d, fr.whole)) || (sh && planShade(sh.n, sh.d));
    const sums = findSums(t.includes('=') ? t : `${t} =`);
    if (!hw && (frPlan || (sums.length && planSum(sums[0])))) {
      const p = frPlan || planSum(sums[0])!;
      setPlan(p); setStepIdx(0); setAttempts(0); setHintLevel(0); setWalk(null);
      pushCoach(p.intro);
      pushCoach(p.steps[0].say, p.steps[0].visual);
      return;
    }
    if (plan) {
      const n = Number(t);
      if (!Number.isNaN(n)) { setAnswer(t); return; }
      const ask = plan.steps[stepIdx]?.ask;
      if (ask && numberWordMatches(t, ask.answer)) { setAnswer(t); return; }
    }
    if (aiOn) return ai(hw ? 'gesprek' : 'gesprek', t);
    pushCoach('Zonder internet kan ik vooral helpen met sommen. Typ een som, of vraag het aan mama, papa of de juf.');
  }

  function newPractice() {
    if (!plan) return;
    const p = similarPlan(plan, Date.now() % 1000);
    if (!p) return;
    setPractice(p.sum);
    setPlan(p); setStepIdx(0); setAttempts(0); setHintsHere(0); setHintLevel(0); setWalk(null);
    pushCoach(`Nieuwe oefening: ${p.sum.raw} ${p.steps[0].say}`, p.steps[0].visual);
  }

  /** Het kind of de ouder verbetert het vak van deze opdracht. */
  async function changeArea(area: HwArea) {
    if (!hw || !ex) return;
    const exs = hw.exercises.length ? hw.exercises : exercises;
    const nextEx = exs.map((e) => (e.id === ex.id ? { ...e, area, areaConfirmed: true, topic: topicOf(area, e.text, isMathArea(area) ? findMathTasks(e.text)[0] : undefined) } : e));
    const areas = [...new Set(nextEx.map((e) => e.area).filter((a): a is HwArea => !!a && a !== 'onbekend'))];
    const next: Homework = { ...hw, exercises: nextEx, areas, subject: areaToSubject(areas[0] ?? area), updatedAt: new Date().toISOString() };
    setHw(next);
    await putHw('homework', next);
  }
  function practiceTopic(topicId: string) {
    const [lo, hi] = levelRangeFor(child!.grade);
    go({ name: 'lesson', lesson: bankLesson(child!.grade, topicId, Math.round((lo + hi) / 2), Date.now() >>> 0) });
  }

  async function leave() {
    speaker.stop();
    const st = stats.current;
    const seconds = Math.round((Date.now() - st.start) / 1000);
    if (seconds > 20) {
      await putHw('coach', { id: st.id, childId: child!.id, homeworkId: hw?.id, subject: hw?.subject ?? 'rekenen', at: new Date().toISOString(), seconds, hints: st.hints, solvedSolo: st.solo, solvedWithHelp: st.help, aiCalls: st.ai, spoken: st.spoken });
      if (st.solo + st.help > 0) await rewardEffort(child!.id, 'huiswerk', st.id);
    }
    go({ name: 'home' });
  }

  const allDone = hw && exercises.length > 0 && exercises.every((e) => hw.progress[e.id]?.done);

  return (
    <Page>
      <TopBar title={check ? 'Verbeter mijn huiswerk' : hw ? 'Help met mijn huiswerk' : 'Praat met mijn coach'} onBack={leave} />
      {done && <Celebration title="Goed gewerkt!">Je hebt doorgezet. Dat verdient een beloning: XP en munten.</Celebration>}
      {hw && exercises.length > 1 && (
        <nav className="mb-3 flex flex-wrap gap-2" aria-label="Oefeningen">
          {exercises.map((e, i) => (
            <button key={e.id} className={`btn !min-h-11 ${i === exIdx ? '' : 'btn-soft'}`} aria-current={i === exIdx} onClick={() => setExIdx(i)}>
              {hw.progress[e.id]?.done ? <CheckCircle2 aria-hidden size={18} /> : null} Oefening {i + 1}
            </button>
          ))}
        </nav>
      )}
      {check && hw ? (
        <CheckAnswers hw={hw} onHelp={(i) => { setExIdx(i); go({ name: 'coach', homeworkId: hw.id }); }} aiOn={aiOn} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1fr_1.3fr]">
          {ex && (
            <section className="card grid content-start gap-3" aria-labelledby="opdracht">
              <h2 id="opdracht" className="text-xl font-bold">De opdracht</h2>
              {ex.instruction && !practice && <p className="text-lg">{ex.instruction}</p>}
              <p className={`whitespace-pre-wrap text-2xl ${ex.kind === 'arabisch' ? 'ar' : ''}`} dir="auto">{practice ? practice.raw : ex.text}</p>
              <SpeechControls text={practice ? practice.raw : ex.text} rate={settings.speechRate} onRate={(r) => save({ speechRate: r })} label="Lees de opdracht voor" />
              {ex.context && <details><summary className="cursor-pointer font-bold">Toon de leestekst</summary><ReadableText text={ex.context} /></details>}
            </section>
          )}
          {ex && hw && !practice && <div className="lg:col-start-1"><HelpCard key={`${hw.id}-${ex.id}-${ex.area ?? ''}`} ex={ex} onArea={changeArea} onPractice={practiceTopic} answerBox={!plan} outsideAttempts={attempts} seed={exIdx + 1} /></div>}
          <section className="card grid content-start gap-3 lg:col-start-2 lg:row-span-2 lg:row-start-1" aria-label="Gesprek met Lumi">
            <ol className="grid max-h-[55vh] gap-3 overflow-y-auto pr-1" aria-live="polite">
              {msgs.map((m) => (
                <li key={m.id} className={`flex items-end gap-2 ${m.from === 'kind' ? 'justify-end' : ''}`}>
                  {m.from === 'coach' && <Lumi mood="blij" size={44} />}
                  <div className={`max-w-[85%] rounded-3xl p-3 text-lg ${m.from === 'coach' ? 'bubble relative rounded-bl-md bg-surface' : 'rounded-br-md bg-primary text-primary-ink'}`}>
                    {m.from === 'coach' ? <ReadableText text={m.text} /> : <p>{m.text}</p>}
                    {m.steps && m.steps.length > 0 && <ol className="mt-2 list-decimal pl-6">{m.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>}
                    {m.visual && <div className="mt-2 overflow-x-auto"><CoachVisual v={m.visual} /></div>}
                    {m.from === 'coach' && <button className="mt-1 inline-flex items-center gap-1 text-sm underline" onClick={() => speaker.speak(m.text)}><Volume2 aria-hidden size={16} /> Lees voor</button>}
                  </div>
                </li>
              ))}
              {busy && <li className="italic">Lumi denkt na…</li>}
              <li ref={endRef} aria-hidden className="h-0" />
            </ol>
            {walk && (
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Uitleg stap voor stap">
                <span className="font-bold">Stap {walk.idx + 1} van {walk.lines.length}</span>
                <button className="btn" onClick={nextWalk}><ArrowRight aria-hidden /> {walk.idx + 1 < walk.lines.length ? 'Volgende stap' : walk.after === 'echte-som' ? 'Terug naar mijn som' : walk.after === 'zelf' ? 'Nu zelf proberen' : 'Klaar'}</button>
              </div>
            )}
            {!walk && plan && plan.steps[stepIdx] && !plan.steps[stepIdx].ask && stepIdx + 1 < plan.steps.length && (
              <button className="btn justify-self-start" onClick={nextStep}><ArrowRight aria-hidden /> Volgende stap</button>
            )}
            {!walk && plan && plan.steps[stepIdx]?.ask && !(hw && ex && hw.progress[ex.id]?.done && !practice) && (
              <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); checkStep(); }}>
                <label className="font-bold" htmlFor="antw">Jouw antwoord</label>
                <input id="antw" inputMode="numeric" className="w-28 rounded-xl border-2 p-3 text-2xl" value={answer} onChange={(e) => setAnswer(e.target.value.replace(/[^\d,.-]/g, ''))} autoComplete="off" />
                <button className="btn" type="submit">Controleer</button>
              </form>
            )}
            <div className="flex flex-wrap gap-2">
              <button className="btn btn-soft" onClick={hint}><Lightbulb aria-hidden /> Tip</button>
              <button className="btn btn-soft" onClick={notUnderstood}><HelpCircle aria-hidden /> Ik snap het niet</button>
              {plan && <button className="btn btn-soft" onClick={newPractice}><Shuffle aria-hidden /> Nog zo'n oefening</button>}
              {!plan && aiOn && hw && <button className="btn btn-soft" onClick={() => ai('vergelijkbaar')}><Plus aria-hidden /> Oefen meer</button>}
              {!plan && hw && ex && !hw.progress[ex.id]?.done && <button className="btn btn-soft" onClick={() => finishExercise(true)}><CheckCircle2 aria-hidden /> Ik ben klaar</button>}
            </div>
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); voiceTurn.current = heardCheck; setHeardCheck(false); sendTyped(typed); }}>
              <label className="sr-only" htmlFor="vraag">Typ je vraag</label>
              <input id="vraag" className="flex-1 rounded-xl border-2 p-3 text-lg" placeholder={aiOn ? 'Typ je vraag…' : 'Typ een som, bv. 8 + 5'} value={typed} maxLength={500} onChange={(e) => setTyped(e.target.value)} />
              <button className="btn" type="submit" aria-label="Verstuur"><Send aria-hidden /></button>
            </form>
            <TalkButton allowOnline={settings.onlineSpeech} autoListen={listenAgain} onResult={(r) => {
              stats.current.spoken = true;
              // Bij twijfel over wat er gehoord werd: tekst in het vak zetten zodat het kind kan verbeteren.
              if (r.confidence > 0 && r.confidence < 0.6) { setTyped(r.text); setHeardCheck(true); return; }
              voiceTurn.current = true; sendTyped(r.text);
            }} />
            {heardCheck && <p className="rounded-xl bg-soft p-2 text-sm" role="status">Ik weet niet zeker of ik je goed hoorde. Klopt de tekst in het vak? Verbeter hem gerust en druk dan op de pijl.</p>}
            <p className="text-xs">{aiOn ? 'Lumi is een computerprogramma (AI). Het kan fouten maken: vraag bij twijfel een volwassene.' : 'Lumi werkt nu zonder internet: hulp bij sommen en opdrachten.'}</p>
          </section>
        </div>
      )}
      {allDone && !done && (
        <button className="btn mt-4 text-xl" onClick={async () => { setDone(true); await rewardEffort(child.id, 'huiswerk', stats.current.id); }}>Al mijn oefeningen zijn klaar!</button>
      )}
    </Page>
  );
}

function arabicNote(text: string): string {
  const i = arabicInfo(text);
  const marks = Object.entries(i.harakat).map(([k, n]) => `${n}× ${k}`).join(', ');
  return marks ? ` Ik zie Arabische letters met klinkertekens: ${marks}. Laat de uitspraak horen door je juf of de opname van de leerkracht.` : ' Ik zie Arabische letters. Voor de uitspraak luister je naar je juf of de opname van de leerkracht.';
}

/** Nakijken: enkel 'juist' of 'kijk nog eens', nooit het antwoord. Onleesbaar = niet fout. */
function CheckAnswers({ hw, onHelp, aiOn }: { hw: Homework; onHelp: (i: number) => void; aiOn: boolean }) {
  const sums = hw.exercises.flatMap((e, i) => findSums(e.text).map((s) => ({ s, i })));
  if (!sums.length) {
    return (
      <div className="card grid gap-2">
        <p>Ik kan hier geen sommen met antwoorden vinden.</p>
        <p>{aiOn ? 'Vraag de coach om samen je antwoorden te bekijken.' : 'Laat dit huiswerk nakijken door mama, papa of de juf.'}</p>
      </div>
    );
  }
  return (
    <section className="card" aria-labelledby="nk">
      <h2 id="nk" className="text-xl font-bold">Zo ver ben je</h2>
      <ul className="mt-3 grid gap-2">
        {sums.map(({ s, i }, k) => {
          const right = solveSum(s);
          const status = s.given === undefined ? 'leeg' : s.given === right ? 'juist' : 'kijk';
          return (
            <li key={k} className="flex flex-wrap items-center gap-3 rounded-xl border-2 p-3 text-xl">
              <span className="font-bold">{s.a} {s.op === 'x' ? '×' : s.op} {s.b} = {s.given ?? '…'}</span>
              {status === 'juist' && <span className="font-bold text-green-700">✔ Juist!</span>}
              {status === 'kijk' && <><span className="font-bold">🔍 Kijk nog eens</span><button className="btn btn-soft !min-h-10" onClick={() => onHelp(i)}>Help me</button></>}
              {status === 'leeg' && <span className="text-base">Ik kan je antwoord niet lezen, of het is nog leeg. Dat telt niet als fout.</span>}
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-sm">De tablet leest geschreven cijfers niet altijd goed. Klopt iets niet? Laat het een volwassene nakijken.</p>
    </section>
  );
}
