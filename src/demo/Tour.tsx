// "Probeer zonder account" (herontwerp 13/12): een rondleiding van ±2 minuten.
//  1. Korte leesoefening met Leeshulp (grotere tekst, regelafstand, leesliniaal,
//     voorlezen met pauze en herhalen, één vraag tegelijk).
//  2. Eén visuele rekensom (maaltafel met groepjes): Lumi toont eerst een
//     voorbeeld, stelt dan één vraag en wacht.
//  3. Een kleine interactieve avatarpreview.
// Veiligheid: alles in React-state. Geen repo/IndexedDB, geen web storage,
// geen cloud, geen naam of e-mail, geen betaalde aanroepen.
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, ChevronUp, Glasses, Pause, Play, RotateCcw, Square, Volume2 } from 'lucide-react';
import { useApp } from '../app/AppContext';
import { Lumi, LumiSays } from '../components/art/Lumi';
import { speaker } from '../speech/tts';
import { COMPARE_LOOK, DEMO_LABEL } from './data';
import { SKIN_TONES, type AvatarLook, type HairStyle } from '../domain/avatar';
import { AVATAR_STYLES, type AvatarStyle } from '../components/avatar3d/styleList';
import { StyledShot } from '../components/avatar3d/StyledAvatar';
import '../screens/welcome/welcome.css';
import { openDemoNext } from './pending';

/** Zelf geschreven, kort leesteksje (3de leerjaar, ±40 woorden). */
export const TOUR_TEXT = {
  title: 'Sneeuw in de tuin',
  sentences: [
    'Vanochtend ligt er sneeuw in de tuin.',
    'Sami trekt zijn warme laarzen aan.',
    'Hij rolt een grote bal en een kleine bal.',
    'Zijn zus zet er een wortel op als neus.',
    'Samen geven ze de sneeuwman een rode sjaal.'
  ],
  questions: [
    { q: 'Wat trekt Sami aan?', options: ['zijn sjaal', 'zijn warme laarzen', 'zijn muts'], answer: 'zijn warme laarzen', hint: 'Kijk in de tweede zin.' },
    { q: 'Wat wordt de neus van de sneeuwman?', options: ['een wortel', 'een steen', 'een knoop'], answer: 'een wortel', hint: 'Zoek het woord “neus” in de tekst.' }
  ]
};

/** Maaltafel met groepjes: voorbeeld 2 × 4, vraag 3 × 4 (antwoord berekend). */
export const TOUR_MATH = { example: [2, 4] as const, question: [3, 4] as const };

type Step = 0 | 1 | 2 | 3;

function useSpeech() {
  const [state, setState] = useState<'stil' | 'spreekt' | 'gepauzeerd'>('stil');
  useEffect(() => speaker.subscribe((s) => setState(s.state)), []);
  useEffect(() => () => speaker.stop(), []);
  return state;
}

function ReadAloudBar({ text }: { text: string[] }) {
  const state = useSpeech();
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  if (!supported) return <p className="text-sm">Voorlezen werkt niet in deze browser.</p>;
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Voorlezen">
      {state === 'stil' && <button type="button" className="btn btn-soft" onClick={() => speaker.speak(text, { lang: 'nl-BE' })}><Volume2 aria-hidden size={20} /> Lees voor</button>}
      {state === 'spreekt' && <button type="button" className="btn btn-soft" onClick={() => speaker.pause()}><Pause aria-hidden size={20} /> Pauze</button>}
      {state === 'gepauzeerd' && <button type="button" className="btn btn-soft" onClick={() => speaker.resume()}><Play aria-hidden size={20} /> Verder</button>}
      {state !== 'stil' && <button type="button" className="btn btn-ghost" onClick={() => speaker.repeat()}><RotateCcw aria-hidden size={18} /> Zin opnieuw</button>}
      {state !== 'stil' && <button type="button" className="btn btn-ghost" onClick={() => speaker.stop()}><Square aria-hidden size={18} /> Stop</button>}
    </div>
  );
}

function OneQuestion({ q, onDone }: { q: { q: string; options: string[]; answer: string; hint: string }; onDone: () => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  const ok = picked === q.answer;
  return (
    <div className="grid gap-3">
      <h3 className="text-xl font-extrabold">{q.q}</h3>
      <div className="demo-choices" role="group" aria-label={q.q}>
        {q.options.map((o) => <button key={o} type="button" className="option !min-h-14 !px-5 text-lg" aria-pressed={picked === o} onClick={() => setPicked(o)}>{o}</button>)}
      </div>
      {picked && (
        <p role="status" className="demo-pop font-bold">{ok ? '✔ Juist! Dat staat in de tekst.' : `↻ Bijna. ${q.hint} Probeer nog eens.`}</p>
      )}
      {ok && <button type="button" className="btn justify-self-start" onClick={onDone}>Volgende <ArrowRight aria-hidden size={20} /></button>}
    </div>
  );
}

// ---------- Stap 1: lezen met Leeshulp ----------
function ReadStep({ next }: { next: () => void }) {
  const [help, setHelp] = useState(false);
  const [big, setBig] = useState(true);
  const [space, setSpace] = useState(true);
  const [ruler, setRuler] = useState(true);
  const [qi, setQi] = useState(0);
  const [line, setLine] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const para = useRef<HTMLParagraphElement>(null);
  const size = help && big ? 1.45 : 1.15;
  const lh = help && space ? 2.1 : 1.6;
  const linePx = 16 * size * lh;
  // Liniaal per zichtbare regel (zinnen lopen op een gsm over twee regels).
  const lines = Math.max(1, Math.round((para.current?.offsetHeight ?? linePx * TOUR_TEXT.sentences.length) / linePx));
  const top0 = para.current?.offsetTop ?? 16;
  const style: CSSProperties = { fontSize: `${size}rem`, lineHeight: lh, letterSpacing: help && space ? '0.05em' : undefined, wordSpacing: help && space ? '0.18em' : undefined };
  const move = (e: RPointerEvent<HTMLDivElement>) => {
    const r = box.current?.getBoundingClientRect();
    if (r) setLine(Math.max(0, Math.min(lines - 1, Math.floor((e.clientY - r.top - top0) / linePx))));
  };
  const Toggle = ({ on, set, children }: { on: boolean; set: (v: boolean) => void; children: string }) => (
    <label className="flex min-h-12 items-center gap-2 font-bold"><input type="checkbox" className="h-6 w-6" checked={on} onChange={(e) => set(e.target.checked)} /> {children}</label>
  );
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-extrabold">{TOUR_TEXT.title}</h2>
        <button type="button" className="btn leeshulp-btn" aria-pressed={help} aria-expanded={help} aria-controls="tour-leeshulp" onClick={() => setHelp((h) => !h)}>
          <Glasses aria-hidden size={22} /> Leeshulp {help ? 'aan' : 'uit'}
        </button>
      </div>
      {help && (
        <fieldset id="tour-leeshulp" className="card grid gap-1 sm:grid-cols-3">
          <legend className="px-1 font-bold">Leeshulp</legend>
          <Toggle on={big} set={setBig}>Grotere tekst</Toggle>
          <Toggle on={space} set={setSpace}>Meer ruimte</Toggle>
          <Toggle on={ruler} set={setRuler}>Leesliniaal</Toggle>
        </fieldset>
      )}
      <div ref={box} className={`card demo-ruler ${help ? 'demo-read calm' : 'demo-read'}`} onPointerMove={help && ruler ? move : undefined} data-testid="tour-tekst">
        <p ref={para} style={style}>
          {TOUR_TEXT.sentences.map((s, i) => <span key={i} className="block">{s}</span>)}
        </p>
        {help && ruler && <div className="demo-ruler-band" aria-hidden style={{ top: top0 + Math.min(line, lines - 1) * linePx, height: linePx }} />}
      </div>
      {help && ruler && (
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-soft !min-h-12" onClick={() => setLine((l) => Math.max(0, l - 1))}><ChevronUp aria-hidden size={20} /> Regel hoger</button>
          <button type="button" className="btn btn-soft !min-h-12" onClick={() => setLine((l) => Math.min(lines - 1, l + 1))}><ChevronDown aria-hidden size={20} /> Regel lager</button>
        </div>
      )}
      <ReadAloudBar text={TOUR_TEXT.sentences} />
      <div className="card" aria-live="polite">
        <p className="mb-2 text-sm font-bold">Vraag {qi + 1} van {TOUR_TEXT.questions.length}</p>
        <OneQuestion key={qi} q={TOUR_TEXT.questions[qi]} onDone={() => (qi + 1 < TOUR_TEXT.questions.length ? setQi(qi + 1) : next())} />
      </div>
    </div>
  );
}

// ---------- Stap 2: maaltafel met groepjes ----------
function Groups({ groups, size, label }: { groups: number; size: number; label: string }) {
  return (
    <div className="tour-groups" role="img" aria-label={label}>
      {Array.from({ length: groups }, (_, g) => (
        <div key={g} className="tour-group">{Array.from({ length: size }, (_, i) => <span key={i} className="tour-dot" />)}</div>
      ))}
    </div>
  );
}

function MathStep({ next }: { next: () => void }) {
  const [eg, size] = TOUR_MATH.example;
  const [qg, qs] = TOUR_MATH.question;
  const answer = qg * qs;
  const options = [answer - qs, answer, answer + 1].map(String);
  const [ready, setReady] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const ok = picked === String(answer);
  return (
    <div className="grid gap-4">
      <section className="card grid gap-3" aria-labelledby="tour-vb">
        <h2 id="tour-vb" className="text-xl font-extrabold">Eerst een voorbeeld</h2>
        <LumiSays mood="denkt">{`Kijk: ${eg} groepjes van ${size}. Dat is ${size} + ${size} = ${eg * size}. Dus ${eg} × ${size} = ${eg * size}.`}</LumiSays>
        <Groups groups={eg} size={size} label={`${eg} groepjes van ${size} bolletjes`} />
        {!ready && <button type="button" className="btn justify-self-start" onClick={() => setReady(true)}>Ik snap het, geef mij een vraag</button>}
      </section>
      {ready && (
        <section className="card grid gap-3" aria-labelledby="tour-vraag">
          <h2 id="tour-vraag" className="text-xl font-extrabold">Nu jij: {qg} × {qs} = ?</h2>
          <p>Er komt één groepje van {qs} bij. Neem je tijd.</p>
          <Groups groups={qg} size={qs} label={`${qg} groepjes van ${qs} bolletjes`} />
          <div className="demo-choices" role="group" aria-label={`${qg} maal ${qs}`}>
            {options.map((o) => <button key={o} type="button" className="option !min-h-14 !px-6 text-xl" aria-pressed={picked === o} onClick={() => setPicked(o)}>{o}</button>)}
          </div>
          {picked && <p role="status" className="demo-pop font-bold">{ok ? `✔ Juist! ${Array.from({ length: qg }, () => qs).join(' + ')} = ${answer}.` : `↻ Bijna. Tel de groepjes: ${Array.from({ length: qg }, () => qs).join(' + ')}.`}</p>}
          <p className="text-sm">Bij rekenen kijken we enkel naar het getal. Schrijffouten tellen hier niet mee.</p>
          {ok && <button type="button" className="btn justify-self-start" onClick={next}>Volgende <ArrowRight aria-hidden size={20} /></button>}
        </section>
      )}
    </div>
  );
}

// ---------- Stap 3: avatarpreview ----------
const TOUR_HAIR: { id: HairStyle; title: string }[] = [
  { id: 'vlechten', title: 'Vlechten' }, { id: 'krullen', title: 'Krullen' }, { id: 'kort', title: 'Kort' }, { id: 'hoofddoek', title: 'Hoofddoek' }, { id: 'afro', title: 'Afro' }
];
const TOUR_SKIN = [1, 4, 6, 8, 10];

function AvatarStep({ next }: { next: () => void }) {
  const [style, setStyle] = useState<AvatarStyle>('cartoon');
  const [look, setLook] = useState<AvatarLook>({ ...COMPARE_LOOK, accessories: [] });
  return (
    <div className="grid gap-4">
      <div className="grid gap-4 md:grid-cols-[auto_minmax(0,1fr)]">
        <div className="justify-self-center rounded-3xl bg-gradient-to-b from-[#fff8ef] to-[var(--c-soft)] p-2"><StyledShot look={look} styleId={style} size={240} label="Jouw figuur" /></div>
        <div className="grid content-start gap-3">
          <fieldset className="grid gap-2"><legend className="font-bold">Stijl</legend>
            <div className="flex flex-wrap gap-2">{AVATAR_STYLES.map((s) => <button key={s.id} type="button" className="btn btn-soft" aria-pressed={style === s.id} onClick={() => setStyle(s.id)}>{s.title}</button>)}</div>
          </fieldset>
          <fieldset className="grid gap-2"><legend className="font-bold">Kapsel</legend>
            <div className="flex flex-wrap gap-2">{TOUR_HAIR.map((h) => <button key={h.id} type="button" className="btn btn-soft" aria-pressed={look.hair === h.id} onClick={() => setLook((l) => ({ ...l, hair: h.id }))}>{h.title}</button>)}</div>
          </fieldset>
          <fieldset className="grid gap-2"><legend className="font-bold">Huidskleur</legend>
            <div className="flex flex-wrap gap-2">{TOUR_SKIN.map((i) => <button key={i} type="button" aria-label={SKIN_TONES[i].name} aria-pressed={look.skin === i} className="h-12 w-12 rounded-full border-4" style={{ background: SKIN_TONES[i].hex, borderColor: look.skin === i ? 'var(--c-ink)' : 'white' }} onClick={() => setLook((l) => ({ ...l, skin: i }))} />)}</div>
          </fieldset>
        </div>
      </div>
      <button type="button" className="btn justify-self-start" onClick={next}>Klaar <ArrowRight aria-hidden size={20} /></button>
    </div>
  );
}

const STEPS = ['Lezen met Leeshulp', 'Rekenen met groepjes', 'Maak je figuur'];

export function Tour() {
  const { go, profiles } = useApp();
  const [step, setStep] = useState<Step>(0);
  const to = (s: Step) => { setStep(s); window.scrollTo?.(0, 0); };
  return (
    <div className="wl" data-testid="rondleiding">
      <div className="wl-wrap pb-10">
        <header className="wl-top">
          <button type="button" className="btn btn-ghost" onClick={() => (step > 0 && step < 3 ? to((step - 1) as Step) : go({ name: 'welcome' }))}><ArrowLeft aria-hidden size={20} /> Terug</button>
          <span className="demo-badge" role="note">{DEMO_LABEL}</span>
        </header>
        <main className="grid gap-5">
          {step < 3 ? (
            <>
              <div className="flex flex-wrap items-center gap-3">
                <Lumi mood="zwaait" size={64} />
                <div>
                  <p className="text-sm font-bold">Stap {step + 1} van 3 · ongeveer 2 minuten</p>
                  <h1 className="display text-3xl">{STEPS[step]}</h1>
                </div>
              </div>
              <ol className="tour-steps" aria-label="Stappen">
                {STEPS.map((s, i) => <li key={s} aria-current={i === step ? 'step' : undefined} className={i < step ? 'done' : ''}>{s}</li>)}
              </ol>
              {step === 0 && <ReadStep next={() => to(1)} />}
              {step === 1 && <MathStep next={() => to(2)} />}
              {step === 2 && <AvatarStep next={() => to(3)} />}
            </>
          ) : (
            <section className="card grid justify-items-center gap-4 text-center">
              <Lumi mood="juicht" size={120} />
              <h1 className="display text-3xl">Goed gedaan!</h1>
              <p className="max-w-xl">Zo werkt Mijn Leeravontuur: korte opdrachten, één vraag tegelijk en hulp wanneer je die wil. Er is niets bewaard.</p>
              <div className="wl-ctas justify-center">
                <button type="button" className="btn" onClick={() => go({ name: 'onboarding' })}>Profiel aanmaken (voor ouders)</button>
                <button type="button" className="btn btn-soft" onClick={() => go({ name: 'demoMenu' })}>Meer voorbeelden bekijken</button>
                <button type="button" className="btn btn-soft" onClick={() => { openDemoNext('huiswerk'); go({ name: 'demoMenu' }); }}>Huiswerkhulp met een voorbeeldblad</button>
                {profiles.length > 0 && <button type="button" className="btn btn-ghost" onClick={() => go({ name: 'pick' })}>Verder naar mijn profiel</button>}
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
