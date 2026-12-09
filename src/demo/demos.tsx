// De tien demo's. Alles in React-state; geen repo, geen cloud, geen opslag.
// Antwoorden worden berekend of komen uit src/demo/data.ts (nagekeken).
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from 'react';
import { ChevronDown, ChevronUp, Square, Volume2 } from 'lucide-react';
import '@fontsource/opendyslexic/400.css';
import { Lumi, LumiSays } from '../components/art/Lumi';
import { LookArt } from '../components/art/AvatarArt';
import { BeginEnd, Columns, StackedBars } from '../components/Charts';
import { speaker } from '../speech/tts';
import { syllabifyText } from '../literacy/syllables';
import { getProgram } from '../content/program';
import { worldForMonth } from '../domain/worlds';
import { supports3D, type StoneInfo } from '../components/map3d/layout';
import {
  CLOTH_COLORS, EYE_STYLES, HAIR_COLORS, HAIR_STYLES, SKIN_TONES, TOPS, isScarf, type AvatarLook
} from '../domain/avatar';
import type { ChoiceQuestion, Grade } from '../domain/types';
import { DEMO_ARABIC, DEMO_DASHBOARD, DEMO_LOOKS, DEMO_STORY, SPELL_ITEMS, SUPPORT_TEXT } from './data';

const Map3D = lazy(() => import('../components/map3d/Map3D'));

const say = (text: string) => speaker.speak(text, { lang: 'nl-BE' });

function Feedback({ ok, children }: { ok: boolean | null; children: React.ReactNode }) {
  if (ok === null) return null;
  return <p role="status" className="demo-pop font-bold">{ok ? '✔ ' : '↻ '}{children}</p>;
}

/** Keuzeknoppen met één antwoord; toont vriendelijke feedback. */
function Choice({ options, answer, onRight, label, right, wrong }: { options: string[]; answer: string; onRight?: () => void; label: string; right: string; wrong: (o: string) => string }) {
  const [picked, setPicked] = useState<string | null>(null);
  const ok = picked === null ? null : picked === answer;
  return (
    <div className="grid gap-2">
      <div className="demo-choices" role="group" aria-label={label}>
        {options.map((o) => (
          <button key={o} type="button" className="option !min-h-12 !px-5 text-lg" aria-pressed={picked === o} onClick={() => { setPicked(o); if (o === answer) onRight?.(); }}>{o}</button>
        ))}
      </div>
      <Feedback ok={ok}>{ok ? right : picked ? wrong(picked) : ''}</Feedback>
    </div>
  );
}

// ---------- Leerjaarkeuze: voorbeeldoefeningen uit het echte programma (enkel lezen) ----------
export function GradeSamples({ grade }: { grade: Grade }) {
  const samples = useMemo(() => {
    const weeks = getProgram(grade).filter((w) => w.kind === 'les');
    const out: ChoiceQuestion[] = [];
    const seen = new Set<string>();
    for (const w of weeks.slice(1, 6)) {
      for (const l of w.lessons) {
        if (l.subject === 'arabisch' || seen.has(l.subject)) continue;
        const q = l.questions.find((x): x is ChoiceQuestion => x.kind === 'choice' && !x.needsReview && x.options.length <= 4);
        if (q) { out.push(q); seen.add(l.subject); }
      }
      if (out.length >= 3) break;
    }
    return out;
  }, [grade]);
  return (
    <div className="grid gap-3">
      <p>Voorbeeldoefeningen uit het programma van het {grade === 1 ? '1ste' : `${grade}de`} leerjaar:</p>
      <ul className="wl-examples !mt-0">
        {samples.map((q) => (
          <li key={`${grade}-${q.id}`} className="wl-example grid gap-2">
            <p className="font-bold">{q.prompt}</p>
            {q.visual && !q.visual.includes(':') && <p aria-hidden className="text-2xl">{q.visual}</p>}
            <Choice options={q.options} answer={q.answer} label={q.prompt} right="Juist, goed gedaan!" wrong={() => `Bijna. ${q.hint}`} />
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------- 1. Mini 3D-wereld ----------
const DEMO_STONES: StoneInfo[] = [
  { week: 14, state: 'done', isNow: false, holiday: false },
  { week: 15, state: 'done', isNow: false, holiday: false },
  { week: 16, state: 'now', isNow: true, holiday: false },
  { week: 17, state: 'todo', isNow: false, holiday: true }
];

export function WorldDemo() {
  const world = worldForMonth(11);
  const [can3D] = useState(() => supports3D());
  const [mode, setMode] = useState<'3d' | '2d'>(can3D ? '3d' : '2d');
  const [selected, setSelected] = useState(16);
  useEffect(() => {
    const fail = () => setMode('2d');
    window.addEventListener('lv-3d-failed', fail);
    return () => window.removeEventListener('lv-3d-failed', fail);
  }, []);
  const reducedMotion = document.documentElement.dataset.reducedMotion === 'true' || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const show3D = mode === '3d' && can3D;
  return (
    <div className="adv grid gap-3" style={{ ['--w-sky' as string]: world.sky, ['--w-ground' as string]: world.ground, ['--w-path' as string]: world.path, ['--w-accent' as string]: world.accent } as CSSProperties}>
      <p>Dit is {world.emoji} {world.name}, de wereld van december. Elke steen is een week met vier korte lessen. Tik op een steen.</p>
      {can3D ? (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Soort kaart">
          <button type="button" className="option !min-h-11" aria-pressed={show3D} onClick={() => setMode('3d')}>3D-eiland</button>
          <button type="button" className="option !min-h-11" aria-pressed={!show3D} onClick={() => setMode('2d')}>Gewone kaart</button>
        </div>
      ) : <p className="text-sm">Dit toestel toont de gewone kaart (geen 3D).</p>}
      <section className="adv-world" aria-label={world.name}>
        {show3D && (
          <Suspense fallback={<div className="adv-3d-wrap"><div className="adv-3d grid place-items-center">3D-wereld laden…</div></div>}>
            <Map3D world={world} stones={DEMO_STONES} now={16} selected={selected} onSelect={setSelected} reducedMotion={reducedMotion} chestOpen={false}
              finale={{ text: world.finale, done: 9, total: 16, nextWeek: 16 }} avatarLook={DEMO_LOOKS[0].look} />
          </Suspense>
        )}
        <ol className="grid gap-2 p-3" aria-label="Weken in december (voorbeeld)">
          {DEMO_STONES.map((s) => (
            <li key={s.week} className="adv-row-simple">
              <button type="button" className="stone adv-stone" data-state={s.state} data-holiday={s.holiday} aria-pressed={selected === s.week} onClick={() => setSelected(s.week)}
                aria-label={`Week ${s.week}${s.state === 'done' ? ', klaar' : s.isNow ? ', deze week' : ''}${s.holiday ? ', kerstvakantie' : ''}`}>
                <span aria-hidden>{s.state === 'done' ? '★' : s.holiday ? '☀' : s.week}</span>
              </button>
              <span className="font-bold">Week {s.week}: {s.state === 'done' ? 'klaar' : s.isNow ? 'hier ben je' : s.holiday ? 'vakantie, oefenen mag' : 'nog te doen'}</span>
            </li>
          ))}
        </ol>
      </section>
      <p role="status" className="font-bold">Gekozen: week {selected}. In de echte app open je hier de lessen van die week.</p>
    </div>
  );
}

// ---------- 2. Avatar ----------
const FREE_HAIR = HAIR_STYLES.filter((h) => ['kort', 'lang', 'krullen', 'paardenstaart', 'staartjes', 'vlechten', 'afro', 'hoofddoek'].includes(h.id));

function Cycle({ label, value, count, onChange, name }: { label: string; value: number; count: number; onChange: (i: number) => void; name: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="font-bold">{label}</span>
      <span className="flex items-center gap-2">
        <button type="button" className="btn btn-soft !min-h-12 !px-3" aria-label={`Vorige ${label.toLowerCase()}`} onClick={() => onChange((value - 1 + count) % count)}>‹</button>
        <span className="min-w-28 text-center" aria-live="polite">{name}</span>
        <button type="button" className="btn btn-soft !min-h-12 !px-3" aria-label={`Volgende ${label.toLowerCase()}`} onClick={() => onChange((value + 1) % count)}>›</button>
      </span>
    </div>
  );
}

export function AvatarDemo() {
  const [look, setLook] = useState<AvatarLook>(DEMO_LOOKS[0].look);
  const hairIdx = Math.max(0, FREE_HAIR.findIndex((h) => h.id === look.hair));
  const topIdx = Math.max(0, TOPS.findIndex((t) => t.id === look.top));
  const eyeIdx = Math.max(0, EYE_STYLES.findIndex((e) => e.id === look.eyes));
  const set = (p: Partial<AvatarLook>) => setLook((l) => ({ ...l, ...p }));
  return (
    <div className="grid max-w-4xl gap-4 md:grid-cols-[auto_1fr] md:items-start">
      <div className="card grid place-items-center">
        <LookArt look={look} size={220} framing="volledig" round={false} label="Je demo-avatar" />
      </div>
      <div className="card grid gap-3">
        <p>Alle kapsels, kleuren en kleren zijn voor iedereen. In de demo gebruik je enkel gratis items en wordt niets bewaard.</p>
        <Cycle label="Huidskleur" value={look.skin} count={SKIN_TONES.length} onChange={(i) => set({ skin: i })} name={SKIN_TONES[look.skin].name} />
        <Cycle label="Kapsel" value={hairIdx} count={FREE_HAIR.length} onChange={(i) => set({ hair: FREE_HAIR[i].id, dress: 'geen' })} name={FREE_HAIR[hairIdx].title} />
        {isScarf(look.hair)
          ? <Cycle label="Kleur hoofddoek" value={look.scarfColor} count={CLOTH_COLORS.length} onChange={(i) => set({ scarfColor: i })} name={CLOTH_COLORS[look.scarfColor].name} />
          : <Cycle label="Haarkleur" value={look.hairColor} count={HAIR_COLORS.length} onChange={(i) => set({ hairColor: i })} name={HAIR_COLORS[look.hairColor].name} />}
        <Cycle label="Ogen" value={eyeIdx} count={EYE_STYLES.length} onChange={(i) => set({ eyes: EYE_STYLES[i].id })} name={EYE_STYLES[eyeIdx].title} />
        <Cycle label="Bovenstuk" value={topIdx} count={TOPS.length} onChange={(i) => set({ top: TOPS[i].id, dress: 'geen' })} name={TOPS[topIdx].title} />
        <Cycle label="Kleur kleren" value={look.topColor} count={CLOTH_COLORS.length} onChange={(i) => set({ topColor: i, dressColor: i })} name={CLOTH_COLORS[look.topColor].name} />
      </div>
    </div>
  );
}

// ---------- 3. Rekenen: tafels met groepjes appels ----------
function tablePairs(g: Grade): [number, number][] {
  return g <= 2 ? [[3, 2], [4, 5], [2, 10], [5, 2], [3, 5]] : [[3, 4], [6, 7], [4, 8], [7, 9], [5, 6]];
}

export function MathDemo({ grade }: { grade: Grade }) {
  const pairs = tablePairs(grade);
  const [i, setI] = useState(0);
  const [stars, setStars] = useState(0);
  const [groups, size] = pairs[i % pairs.length];
  const answer = groups * size;
  const options = [...new Set([answer, answer + size, Math.max(1, answer - size)])].sort((a, b) => a - b).map(String);
  return (
    <div className="card grid gap-4">
      <p className="text-sm">Vraag {(i % pairs.length) + 1} van {pairs.length} · sterren in de demo: {stars}</p>
      <h2 className="text-2xl font-bold">{groups} groepjes van {size} appels. Hoeveel appels zijn er samen?</h2>
      <p className="display text-3xl">{groups} × {size} = ?</p>
      <div className="demo-apples" aria-hidden>
        {Array.from({ length: groups }, (_, gI) => <div key={gI}>{'🍎'.repeat(size)}</div>)}
      </div>
      <Choice key={i} options={options} answer={String(answer)} label={`${groups} maal ${size}`} onRight={() => setStars((s) => s + 1)}
        right={`Juist! ${groups} groepjes van ${size} is ${answer}.`} wrong={() => `Bijna. Tel per groepje: ${Array.from({ length: groups }, () => size).join(' + ')}.`} />
      <button type="button" className="btn btn-soft justify-self-start" onClick={() => setI((x) => x + 1)}>Volgende vraag</button>
    </div>
  );
}

// ---------- 4. Lezen ----------
function ReadAloud({ text }: { text: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" className="btn btn-soft" onClick={() => say(text)}><Volume2 aria-hidden size={20} /> Lees voor</button>
      <button type="button" className="btn btn-ghost" onClick={() => speaker.stop()}><Square aria-hidden size={18} /> Stop</button>
    </div>
  );
}

export function ReadingDemo() {
  return (
    <div className="grid gap-4">
      <article className="card grid gap-3">
        <h2 className="text-2xl font-bold">{DEMO_STORY.title}</h2>
        <p className="demo-read text-xl">{DEMO_STORY.text}</p>
        <ReadAloud text={`${DEMO_STORY.title}. ${DEMO_STORY.text}`} />
      </article>
      {DEMO_STORY.questions.map((q) => (
        <div key={q.q} className="card grid gap-2">
          <h3 className="text-lg font-bold">{q.q}</h3>
          <Choice options={q.options} answer={q.answer} label={q.q} right="Juist! Dat staat in het verhaal." wrong={() => 'Kijk nog eens in het verhaal. Je mag het opnieuw laten voorlezen.'} />
        </div>
      ))}
    </div>
  );
}

// ---------- 5. Leesondersteuning: met en zonder naast elkaar ----------
type DemoFont = 'standaard' | 'verdana' | 'opendyslexic';
const FONTS: Record<DemoFont, { title: string; css: string }> = {
  standaard: { title: 'Standaard', css: 'var(--font-sans)' },
  verdana: { title: 'Verdana', css: "Verdana, 'DejaVu Sans', Geneva, sans-serif" },
  opendyslexic: { title: 'OpenDyslexic', css: "'OpenDyslexic', var(--font-sans)" }
};

// Per woord wisselen de lettergrepen van kleur (eerste lettergreep altijd blauw).
function Syllables({ text }: { text: string }) {
  return (
    <>
      {syllabifyText(text).map((w, i) => /^\s+$/.test(w.word) ? <span key={i}>{w.word}</span> : (
        <span key={i}>{w.parts.map((p, j) => <span key={j} className={j % 2 ? 'syl-b' : 'syl-a'}>{p}</span>)}</span>
      ))}
    </>
  );
}

export function SupportDemo() {
  const [size, setSize] = useState(1.25);
  const [space, setSpace] = useState(true);
  const [calm, setCalm] = useState(true);
  const [ruler, setRuler] = useState(true);
  const [syl, setSyl] = useState(true);
  const [font, setFont] = useState<DemoFont>('verdana');
  const PAD = 12; // p-3
  const [rulerTop, setRulerTop] = useState(PAD);
  const box = useRef<HTMLDivElement>(null);
  const lineH = space ? 2 : 1.6;
  const linePx = 18.4 * size * lineH; // 1.15rem × grootte × regelafstand
  const move = (e: RPointerEvent<HTMLDivElement>) => {
    const r = box.current?.getBoundingClientRect();
    if (r) setRulerTop(Math.max(0, Math.min(r.height - linePx, e.clientY - r.top - linePx / 2)));
  };
  const step = (d: number) => {
    const h = box.current?.getBoundingClientRect().height ?? 400;
    setRulerTop((t) => Math.max(PAD, Math.min(h - PAD - linePx, PAD + (Math.round((t - PAD) / linePx) + d) * linePx)));
  };
  const helped: CSSProperties = {
    fontFamily: FONTS[font].css,
    fontSize: `${1.15 * size}rem`,
    lineHeight: lineH,
    letterSpacing: space ? '0.06em' : undefined,
    wordSpacing: space ? '0.2em' : undefined,
    textAlign: 'left'
  };
  const Toggle = ({ on, set, children }: { on: boolean; set: (v: boolean) => void; children: string }) => (
    <label className="flex min-h-12 items-center gap-2 font-bold"><input type="checkbox" className="h-6 w-6" checked={on} onChange={(e) => set(e.target.checked)} /> {children}</label>
  );
  return (
    <div className="grid gap-4">
      <p className="max-w-3xl">Zelfde tekst, zonder en met hulp naast elkaar. Zet hulpmiddelen aan of uit en kijk wat voor jou prettig leest. Ze maken lezen voor sommige kinderen makkelijker; het is geen behandeling.</p>
      <fieldset className="card grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        <legend className="px-1 text-lg font-bold">Hulpmiddelen</legend>
        <label className="grid gap-1 font-bold">Lettergrootte
          <select className="option !min-h-12" value={size} onChange={(e) => setSize(Number(e.target.value))}>
            <option value={1}>Gewoon</option><option value={1.25}>Groter</option><option value={1.5}>Heel groot</option>
          </select>
        </label>
        <label className="grid gap-1 font-bold">Lettertype
          <select className="option !min-h-12" value={font} onChange={(e) => setFont(e.target.value as DemoFont)}>
            {(Object.keys(FONTS) as DemoFont[]).map((f) => <option key={f} value={f}>{FONTS[f].title}</option>)}
          </select>
        </label>
        <Toggle on={space} set={setSpace}>Meer afstand</Toggle>
        <Toggle on={calm} set={setCalm}>Rustige kleuren</Toggle>
        <Toggle on={ruler} set={setRuler}>Leesliniaal</Toggle>
        <Toggle on={syl} set={setSyl}>Lettergrepen in kleur</Toggle>
      </fieldset>
      <div className="grid gap-4 md:grid-cols-2">
        <section className="card grid content-start gap-2" aria-labelledby="zonder">
          <h2 id="zonder" className="text-lg font-bold">Zonder hulp</h2>
          <p className="demo-read" style={{ fontSize: '1rem', lineHeight: 1.4, textAlign: 'justify' }}>{SUPPORT_TEXT}</p>
        </section>
        <section className="card grid content-start gap-2" aria-labelledby="met">
          <h2 id="met" className="text-lg font-bold">Met hulp</h2>
          <div ref={box} className={`demo-ruler rounded-xl p-3 ${calm ? 'demo-read calm' : 'demo-read'}`} onPointerMove={ruler ? move : undefined} data-testid="leeshulp-met">
            <p style={helped}>{syl ? <Syllables text={SUPPORT_TEXT} /> : SUPPORT_TEXT}</p>
            {ruler && <div className="demo-ruler-band" aria-hidden style={{ top: rulerTop, height: linePx }} />}
          </div>
          {ruler && (
            <div className="flex gap-2">
              <button type="button" className="btn btn-soft !min-h-12" onClick={() => step(-1)}><ChevronUp aria-hidden size={20} /> Regel hoger</button>
              <button type="button" className="btn btn-soft !min-h-12" onClick={() => step(1)}><ChevronDown aria-hidden size={20} /> Regel lager</button>
            </div>
          )}
          <ReadAloud text={SUPPORT_TEXT} />
        </section>
      </div>
      <p className="text-sm">Lettergrepen worden met vaste regels gezocht. Bij samengestelde of leenwoorden kan het eens anders zijn: het is een hulp, geen beoordeling.</p>
    </div>
  );
}

// ---------- 6. Spelling ----------
export function SpellingDemo() {
  const [i, setI] = useState(0);
  const it = SPELL_ITEMS[i % SPELL_ITEMS.length];
  const [picked, setPicked] = useState<string | null>(null);
  const ok = picked === null ? null : picked === it.answer;
  const next = () => { setI((x) => x + 1); setPicked(null); };
  return (
    <div className="card grid gap-4">
      <p className="text-sm">Oefening {(i % SPELL_ITEMS.length) + 1} van {SPELL_ITEMS.length} · {it.kind === 'ei-ij' ? 'klinkers' : it.kind === 'lettergreep' ? 'lettergrepen' : 'klanken'}</p>
      <h2 className="text-2xl font-bold">{it.prompt}</h2>
      <div className="demo-choices" role="group" aria-label="Kies">
        {it.options.map((o) => <button key={o} type="button" className="option !min-h-12 !px-6 text-xl" aria-pressed={picked === o} onClick={() => setPicked(o)}>{o}</button>)}
      </div>
      <Feedback ok={ok}>{ok ? `Juist: ${it.word}. ${it.tip}` : `Nog niet. ${it.tip}`}</Feedback>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-soft" onClick={() => say(it.word)}><Volume2 aria-hidden size={20} /> Hoor het woord</button>
        <button type="button" className="btn" onClick={next}>Volgende</button>
      </div>
    </div>
  );
}

// ---------- 7. Spelletje: ballonnen-sommen (geen tijdsdruk) ----------
const BALLOON_COLORS = ['#ffd166', '#9be3b0', '#7bd3f2', '#ffb38a', '#b69cff'];
function rounds(g: Grade): { target: number; options: string[] }[] {
  if (g <= 2) return [
    { target: 10, options: ['6 + 4', '5 + 3', '7 + 1', '2 + 6'] },
    { target: 8, options: ['3 + 4', '5 + 3', '6 + 3', '9 + 0'] },
    { target: 12, options: ['6 + 5', '9 + 2', '7 + 5', '8 + 3'] }
  ];
  return [
    { target: 24, options: ['5 × 5', '4 × 6', '3 × 7', '2 × 11'] },
    { target: 36, options: ['6 × 6', '5 × 7', '4 × 8', '3 × 11'] },
    { target: 42, options: ['7 × 5', '8 × 5', '6 × 7', '9 × 4'] }
  ];
}
// Waarde van een som zoals '6 + 4' of '4 × 6' (berekend, niet ingevuld).
function value(expr: string): number {
  const [a, op, b] = expr.split(' ');
  return op === '+' ? Number(a) + Number(b) : Number(a) * Number(b);
}

export function GameDemo({ grade }: { grade: Grade }) {
  const rs = rounds(grade);
  const [r, setR] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  const [popped, setPopped] = useState<string | null>(null);
  const done = r >= rs.length;
  if (done) return (
    <div className="card grid justify-items-center gap-3 text-center">
      <Lumi mood="juicht" size={110} />
      <h2 className="text-2xl font-bold">Alle ballonnen gevonden!</h2>
      <p>In de app verdien je hiermee sterren en munten voor je avatar. Hier blijft niets bewaard.</p>
      <button type="button" className="btn" onClick={() => { setR(0); setMsg(null); setPopped(null); }}>Nog eens spelen</button>
    </div>
  );
  const cur = rs[r];
  return (
    <div className="card grid gap-4">
      <p className="text-sm">Ronde {r + 1} van {rs.length} · neem je tijd</p>
      <h2 className="text-2xl font-bold">Tik op de ballon die samen {cur.target} is.</h2>
      <div className="demo-balloons" role="group" aria-label="Ballonnen">
        {cur.options.map((o, i) => (
          <button key={o} type="button" className="demo-balloon" style={{ background: BALLOON_COLORS[i % BALLOON_COLORS.length], visibility: popped === o ? 'hidden' : undefined }}
            onClick={() => {
              if (value(o) === cur.target) { setPopped(o); setMsg(`Pop! ${o} = ${cur.target}.`); setTimeout(() => { setR((x) => x + 1); setPopped(null); }, 700); }
              else setMsg(`${o} is ${value(o)}. Probeer een andere ballon.`);
            }}>{o}</button>
        ))}
      </div>
      <p role="status" className="min-h-7 font-bold">{msg}</p>
    </div>
  );
}

// ---------- 8. Huiswerkcoach (gesimuleerd) ----------
const COACH_STEPS = [
  'Wat weet je al? Lien heeft 24 knikkers.',
  'Wat gebeurt er? Ze geeft er 9 weg. Worden het er meer of minder? Minder! Dus je trekt af: 24 − 9.',
  'Tip: haal eerst 4 weg, dan kom je op 20. Je moet nog 5 wegnemen.',
  'Hoeveel is 20 − 5? Vul je antwoord hieronder in.'
];

export function CoachDemo() {
  const [shown, setShown] = useState(1);
  const [val, setVal] = useState('');
  const [ok, setOk] = useState<boolean | null>(null);
  return (
    <div className="grid gap-4">
      <p className="demo-badge" role="note">Demo: een vooraf geschreven voorbeeld. Geen echte AI, er wordt niets verstuurd.</p>
      <div className="card grid gap-2">
        <h2 className="text-lg font-bold">Huiswerkblad (voorbeeld)</h2>
        <p className="rounded-xl border-2 border-dashed p-3 text-xl">Oefening 3. Lien heeft 24 knikkers. Ze geeft er 9 aan haar broer. Hoeveel knikkers heeft Lien nog?</p>
        <p className="text-sm">In de app neem je een foto van het huiswerk. De tekst wordt op de tablet zelf gelezen. In deze demo is er geen camera en geen upload.</p>
      </div>
      <div className="card grid gap-3" aria-live="polite">
        {COACH_STEPS.slice(0, shown).map((s, i) => <LumiSays key={i} mood={i === shown - 1 ? 'denkt' : 'blij'} size={56}>{s}</LumiSays>)}
        {shown < COACH_STEPS.length && <button type="button" className="btn btn-soft justify-self-start" onClick={() => setShown((n) => n + 1)}>Volgende hint</button>}
        <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); setOk(Number(val.trim()) === 24 - 9); }}>
          <label className="grid gap-1 font-bold">Mijn antwoord
            <input className="option !min-h-12 w-32 text-xl" inputMode="numeric" value={val} onChange={(e) => { setVal(e.target.value); setOk(null); }} />
          </label>
          <button type="submit" className="btn">Controleer</button>
        </form>
        <Feedback ok={ok}>{ok ? 'Juist! 24 − 9 = 15. Je hebt het zelf gevonden.' : 'Nog niet. Neem de hints erbij: eerst naar 20, dan nog 5 eraf.'}</Feedback>
      </div>
      <p className="text-sm">In de echte app helpt de coach eerst lokaal op het toestel. De AI-coach staat standaard uit; een ouder kiest of hij aan gaat.</p>
    </div>
  );
}

// ---------- 9. Arabisch (enkele letters) ----------
export function ArabicDemo() {
  const [sel, setSel] = useState(0);
  const L = DEMO_ARABIC[sel];
  return (
    <div className="grid gap-4">
      <p className="max-w-3xl">In de app staat Arabisch standaard uit: een ouder zet het aan. Hier zie je enkele losse letters met uitleg in het Nederlands. Arabische oefeningen worden in de app eerst door een bevoegde leerkracht nagekeken.</p>
      <div className="demo-choices" role="group" aria-label="Kies een letter">
        {DEMO_ARABIC.map((x, i) => (
          <button key={x.name} type="button" className="option !min-h-16 !px-5" aria-pressed={i === sel} aria-label={`Letter ${x.name}`} onClick={() => setSel(i)}>
            <span className="ar text-4xl" lang="ar" dir="rtl">{x.ch}</span>
          </button>
        ))}
      </div>
      <div className="card grid gap-2 sm:grid-cols-[auto_1fr] sm:items-center">
        <span className="demo-ar ar px-4 text-center" lang="ar" dir="rtl" aria-hidden>{L.ch}</span>
        <div>
          <h2 className="text-2xl font-bold">{L.name} <span className="font-normal">· klank “{L.sound}”</span></h2>
          <p className="mt-1">{L.uitleg}</p>
        </div>
      </div>
      <p className="card text-sm" role="note">Geen geluid in de demo: er is hier geen gecontroleerde opname. In de app gebruik je enkel opnames die een ouder of leerkracht toevoegt en goedkeurt. Een computerstem is nooit een recitatie.</p>
    </div>
  );
}

// ---------- 10. Ouderdashboard (fictief) ----------
const CATEGORIES = ['In één keer juist', 'Juist na nog eens proberen', 'Juist met hulp', 'Nog niet juist'];

export function DashboardDemo() {
  const d = DEMO_DASHBOARD;
  return (
    <div className="grid gap-4">
      <p className="demo-badge" role="note">Fictief kind “Robin”, 3de leerjaar. Geen echte gegevens.</p>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card"><Columns title="Minuten geoefend per dag (voorbeeldweek)" data={d.weekMinutes} unit="min" /></div>
        <div className="card"><StackedBars title="Antwoorden per vak (voorbeeld)" rows={d.attempts} categories={CATEGORIES} /></div>
        <div className="card"><BeginEnd rows={d.report} /></div>
        <div className="card grid gap-2">
          <h2 className="font-bold">Weekplan (voorbeeld)</h2>
          <ul className="grid gap-1">{d.plan.map((p) => <li key={p.day}><b>{p.day}:</b> {p.task}</li>)}</ul>
          <h2 className="mt-2 font-bold">Gekozen leesondersteuning</h2>
          <ul className="list-disc pl-5">{d.support.map((s) => <li key={s}>{s}</li>)}</ul>
        </div>
      </div>
    </div>
  );
}
