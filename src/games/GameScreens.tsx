import { lazy, Suspense, useMemo, useState } from 'react';
import { useApp } from '../app/AppContext';
import * as repo from '../db/repo';
import { GAMES, memoryPairs, ROUNDS_PER_GAME, type GameDef } from './games';
import { hashString, int, rng, sample, shuffle, uid } from '../domain/rng';
import { isCorrect } from '../content/helpers';
import { QuestionView, type Answer } from '../components/QuestionView';
import { Page, TopBar } from '../components/ui';
import { LETTERS } from '../content/arabicData';
import { lookOf } from '../domain/avatar';
import { AvatarView } from '../components/avatar3d/AvatarView';
import { INCLUSIVE_GAMES } from './inclusive/data';
import { isInclusiveGame } from './inclusive/session';
import { MONTH_WORLDS } from '../domain/worlds';

const InclusiveGameScreen = lazy(() => import('./inclusive/InclusiveGame'));

export function GamesHub() {
  const { go, child } = useApp();
  if (!child) return null;
  return (
    <>
      <TopBar title="Spelletjes" onBack={() => go({ name: 'home' })} right={(() => { const look = lookOf(child.avatar); return look ? <div className="shrink-0" aria-hidden><AvatarView look={look} size={56} label="" /></div> : null; })()} />
      <Page>
        <p className="mb-4 text-lg">Spelen zonder klok en zonder strafpunten. Een spel levert XP op, munten één keer per spel per dag.</p>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {GAMES.filter((g) => !g.arabic || child.arabicEnabled).map((g) => (
            <li key={g.id}>
              <button className="card flex w-full items-center gap-3 text-left" onClick={() => go({ name: 'game', game: g.id })}>
                <span className="text-4xl" aria-hidden>{g.emoji}</span>
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere] hyphens-auto"><span className="block text-xl font-bold">{g.title}</span><span className="block">{g.description}</span></span>
              </button>
            </li>
          ))}
        </ul>
        <h2 className="mb-2 mt-6 text-2xl font-bold">Rustige spelletjes</h2>
        <p className="mb-3">Eén vraag tegelijk, met tips en voorlezen. Fout is niet erg: je probeert gewoon opnieuw.</p>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="inclusive-games">
          {INCLUSIVE_GAMES.map((g) => {
            const w = MONTH_WORLDS.find((x) => x.id === g.world);
            return (
              <li key={g.id}>
                <button className="card flex w-full items-center gap-3 text-left" style={w ? { borderLeft: `6px solid ${w.accent}` } : undefined} onClick={() => go({ name: 'game', game: g.id })}>
                  <span className="text-4xl" aria-hidden>{g.emoji}</span>
                  <span className="min-w-0 flex-1 [overflow-wrap:anywhere] hyphens-auto"><span className="block text-xl font-bold">{g.title}</span><span className="block">{g.description}</span>{w && <span className="block text-sm">{w.emoji} {w.name}</span>}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </Page>
    </>
  );
}

function Finished({ game, onAgain }: { game: GameDef; onAgain: () => void }) {
  const { go, child } = useApp();
  const look = child ? lookOf(child.avatar) : undefined;
  return (
    <div className="card pop mx-auto grid max-w-md gap-3 text-center">
      {look ? (
        <div className="relative mx-auto h-44 w-40">
          <AvatarView look={look} framing="volledig" live size={160} animation={{ name: 'dansen', key: 1 }} sparkles round={false} label={`${child!.name} danst`} />
          <span className="absolute -right-6 top-0 text-4xl" aria-hidden>{game.emoji}</span>
        </div>
      ) : <p className="text-6xl" aria-hidden>{game.emoji}</p>}
      <h2 className="text-2xl font-bold">Goed gespeeld!</h2>
      <p>Je kreeg XP voor het spelen.</p>
      <div className="flex justify-center gap-3">
        <button className="btn btn-soft" onClick={onAgain}>Nog eens</button>
        <button className="btn" onClick={() => go({ name: 'games' })}>Andere spelletjes</button>
      </div>
    </div>
  );
}

export function GameScreen({ id }: { id: string }) {
  if (isInclusiveGame(id)) return <Suspense fallback={<p className="p-4">Even laden…</p>}><InclusiveGameScreen id={id} /></Suspense>;
  return <ClassicGameScreen id={id} />;
}

function ClassicGameScreen({ id }: { id: string }) {
  const { go, child, refreshBalance } = useApp();
  const game = GAMES.find((g) => g.id === id)!;
  const [session, setSession] = useState(() => uid());
  const [finished, setFinished] = useState(false);
  if (!child) return null;

  async function finish() {
    await repo.recordGamePlayed(child!.id, game.id, session, 3);
    await refreshBalance();
    setFinished(true);
  }
  const again = () => { setSession(uid()); setFinished(false); };

  return (
    <>
      <TopBar title={`${game.emoji} ${game.title}`} onBack={() => go({ name: 'games' })} />
      <Page>
        {finished ? <Finished game={game} onAgain={again} /> : (
          <div key={session}>
            {game.kind === 'rounds' && <RoundsGame game={game} seed={session} onDone={finish} />}
            {game.kind === 'memory' && <MemoryGame seed={session} onDone={finish} arabic={game.arabic} />}
            {game.kind === 'shop' && <ShopGame seed={session} onDone={finish} />}
            {game.kind === 'sort' && <SortGame seed={session} onDone={finish} />}
            {game.kind === 'connect' && <ConnectGame seed={session} onDone={finish} />}
          </div>
        )}
      </Page>
    </>
  );
}

function RoundsGame({ game, seed, onDone }: { game: GameDef; seed: string; onDone: () => void }) {
  const { child } = useApp();
  const r = useMemo(() => rng(hashString(seed)), [seed]);
  const questions = useMemo(() => Array.from({ length: ROUNDS_PER_GAME }, (_, i) => game.rounds!(r, child!.grade, i, child!.arabicLevel)), [r, game, child]);
  const [i, setI] = useState(0);
  const [value, setValue] = useState<Answer>(null);
  const [fb, setFb] = useState<'right' | 'wrong' | null>(null);
  const [showHint, setShowHint] = useState(false);
  const q = questions[i];
  const val = value ?? (q.kind === 'clock' ? { h: 12, m: 0 } : null);
  return (
    <div className="card grid gap-4">
      <p className="font-bold" aria-live="polite">Ronde {i + 1} van {questions.length}</p>
      <QuestionView key={q.id} q={q} value={val} onChange={(v) => { setValue(v); if (fb === 'wrong') setFb(null); }} feedback={fb} readAloud={child!.a11y.readAloud} />
      {fb === 'wrong' && <p role="status" className="rounded-xl bg-soft p-3">Nog niet. Tip: {q.hint}</p>}
      {showHint && fb !== 'wrong' && fb !== 'right' && <p className="rounded-xl bg-soft p-3">Tip: {q.hint}</p>}
      {fb === 'right' && <p role="status" className="pop text-lg font-bold">Juist! {q.explain}</p>}
      <div className="flex justify-end gap-3">
        {fb !== 'right' && <button className="btn btn-soft" onClick={() => setShowHint(true)}>Tip</button>}
        {fb !== 'right' && <button className="btn btn-ghost" onClick={() => setFb('right')}>Toon antwoord</button>}
        {fb === 'right' ? (
          <button className="btn" autoFocus onClick={() => { if (i + 1 >= questions.length) onDone(); else { setI(i + 1); setValue(null); setFb(null); setShowHint(false); } }}>{i + 1 >= questions.length ? 'Klaar' : 'Volgende'}</button>
        ) : (
          <button className="btn" disabled={val === null || val === ''} onClick={() => setFb(isCorrect(q, val) ? 'right' : 'wrong')}>Controleer</button>
        )}
      </div>
      {fb === 'right' && !isCorrect(q, val) && <p>Het juiste antwoord: {'answer' in q ? (Array.isArray(q.answer) ? q.answer.join(' ') : String(q.answer)) : q.kind === 'clock' ? `${q.hours}:${String(q.minutes).padStart(2, '0')}` : ''}</p>}
    </div>
  );
}

function MemoryGame({ seed, onDone, arabic }: { seed: string; onDone: () => void; arabic?: boolean }) {
  const { child } = useApp();
  const cards = useMemo(() => memoryPairs(rng(hashString(seed)), child!.grade, arabic ? child!.arabicLevel : undefined), [seed, child, arabic]);
  const [open, setOpen] = useState<string[]>([]);
  const [found, setFound] = useState<number[]>([]);
  function flip(id: string) {
    if (open.length === 2 || open.includes(id)) return;
    const next = [...open, id];
    setOpen(next);
    if (next.length === 2) {
      const [a, b] = next.map((x) => cards.find((c) => c.id === x)!);
      setTimeout(() => {
        if (a.pair === b.pair) {
          const f = [...found, a.pair];
          setFound(f);
          if (f.length === cards.length / 2) onDone();
        }
        setOpen([]);
      }, a.pair === b.pair ? 400 : 1100);
    }
  }
  return (
    <div className="card">
      <p className="mb-3">{arabic ? 'Draai twee kaarten om. Hoort de letter bij de naam? Dan blijven ze open.' : 'Draai twee kaarten om. Past de som bij het antwoord? Dan blijven ze open.'}</p>
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {cards.map((c) => {
          const visible = open.includes(c.id) || found.includes(c.pair);
          return (
            <li key={c.id}>
              <button className={`option aspect-[4/3] w-full !text-2xl ${found.includes(c.pair) ? 'is-right' : ''}`} onClick={() => flip(c.id)} aria-label={visible ? c.label : 'Gesloten kaart'} disabled={found.includes(c.pair)}>
                {visible ? (c.ar ? <span className="ar text-4xl" lang="ar">{c.label}</span> : c.label) : '❓'}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-3" aria-live="polite">{found.length} van {cards.length / 2} paren gevonden.</p>
    </div>
  );
}

const COINS = [200, 100, 50, 20, 10, 5];
const euro = (c: number) => `€ ${(c / 100).toFixed(2).replace('.', ',')}`;
const ITEMS = [{ n: 'appel', e: '🍎' }, { n: 'boek', e: '📕' }, { n: 'bal', e: '⚽' }, { n: 'ijsje', e: '🍦' }, { n: 'potlood', e: '✏️' }, { n: 'brood', e: '🍞' }];

function ShopGame({ seed, onDone }: { seed: string; onDone: () => void }) {
  const { child } = useApp();
  const r = useMemo(() => rng(hashString(seed)), [seed]);
  const rounds = useMemo(() => Array.from({ length: 5 }, () => ({ item: ITEMS[int(r, 0, ITEMS.length - 1)], price: child!.grade === 1 ? int(r, 1, 10) * 10 : child!.grade === 2 ? int(r, 2, 20) * 10 : int(r, 7, 99) * 5 })), [r, child]);
  const [i, setI] = useState(0);
  const [paid, setPaid] = useState<number[]>([]);
  const sum = paid.reduce((a, b) => a + b, 0);
  const round = rounds[i];
  const ok = sum === round.price;
  return (
    <div className="card grid gap-4">
      <p className="text-2xl font-bold"><span aria-hidden>{round.item.e}</span> Een {round.item.n} kost {euro(round.price)}.</p>
      <p>Tik op munten om te betalen. Tik op een betaalde munt om ze terug te nemen.</p>
      <div className="flex flex-wrap gap-2">
        {COINS.map((c) => (
          <button key={c} className="option rounded-full" onClick={() => setPaid([...paid, c])} aria-label={`Leg ${euro(c)}`}>{c >= 100 ? `€${c / 100}` : `${c}c`}</button>
        ))}
      </div>
      <div className="flex min-h-14 flex-wrap gap-2 rounded-2xl border-2 border-dashed p-2" aria-live="polite" aria-label="Betaalde munten">
        {paid.map((c, k) => <button key={k} className="option !min-h-10 rounded-full !text-base" onClick={() => setPaid(paid.filter((_, x) => x !== k))}>{c >= 100 ? `€${c / 100}` : `${c}c`}</button>)}
      </div>
      <p className="text-xl font-bold" role="status">Betaald: {euro(sum)} {ok ? '✅ Precies juist!' : sum > round.price ? '· Dat is te veel. Neem er een munt af.' : ''}</p>
      <div className="flex justify-end">
        <button className="btn" disabled={!ok} onClick={() => { if (i + 1 >= rounds.length) onDone(); else { setI(i + 1); setPaid([]); } }}>{i + 1 >= rounds.length ? 'Klaar' : 'Volgende klant'}</button>
      </div>
    </div>
  );
}

function SortGame({ seed, onDone }: { seed: string; onDone: () => void }) {
  const r = useMemo(() => rng(hashString(seed)), [seed]);
  const items = useMemo(() => shuffle(r, Array.from({ length: 8 }, () => int(r, 1, 99))).filter((v, k, a) => a.indexOf(v) === k), [r]);
  const [placed, setPlaced] = useState<Record<number, 'even' | 'oneven'>>({});
  const [selected, setSelected] = useState<number | null>(null);
  const [msg, setMsg] = useState('');
  function put(n: number, bin: 'even' | 'oneven') {
    const right = (n % 2 === 0) === (bin === 'even');
    if (!right) { setMsg(`${n} is ${n % 2 === 0 ? 'even' : 'oneven'}. Kijk naar het laatste cijfer: 0, 2, 4, 6, 8 is even.`); return; }
    const next = { ...placed, [n]: bin };
    setPlaced(next);
    setSelected(null);
    setMsg('Goed zo!');
    if (Object.keys(next).length === items.length) setTimeout(onDone, 500);
  }
  return (
    <div className="card grid gap-4">
      <p>Sleep een getal naar de juiste doos. Slepen lukt niet? Tik eerst op het getal en dan op de doos.</p>
      <div className="flex flex-wrap gap-2">
        {items.filter((n) => !placed[n]).map((n) => (
          <button key={n} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', String(n))} className="option" aria-pressed={selected === n} onClick={() => setSelected(n)}>{n}</button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        {(['even', 'oneven'] as const).map((bin) => (
          <button key={bin} className="card min-h-32 text-left" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); put(Number(e.dataTransfer.getData('text/plain')), bin); }} onClick={() => selected !== null && put(selected, bin)} aria-label={`Doos ${bin}${selected !== null ? `, leg ${selected} hier` : ''}`}>
            <span className="block text-xl font-bold">{bin === 'even' ? 'Even' : 'Oneven'}</span>
            <span className="flex flex-wrap gap-1">{Object.entries(placed).filter(([, b]) => b === bin).map(([n]) => <span key={n} className="rounded-lg bg-soft px-2">{n}</span>)}</span>
          </button>
        ))}
      </div>
      <p role="status" aria-live="polite">{msg}</p>
    </div>
  );
}

function ConnectGame({ seed, onDone }: { seed: string; onDone: () => void }) {
  const r = useMemo(() => rng(hashString(seed)), [seed]);
  const set = useMemo(() => sample(r, LETTERS, 5), [r]);
  const names = useMemo(() => shuffle(r, set.map((l) => l.name)), [r, set]);
  const [pickL, setPickL] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [msg, setMsg] = useState('');
  function choose(name: string) {
    if (!pickL) { setMsg('Kies eerst een letter.'); return; }
    const l = set.find((x) => x.ch === pickL)!;
    if (l.name === name) {
      const m = [...matched, l.ch];
      setMatched(m);
      setPickL(null);
      setMsg(`Juist: ${l.ch} is ${l.name}.`);
      if (m.length === set.length) setTimeout(onDone, 600);
    } else setMsg('Nog niet. Kijk naar de puntjes.');
  }
  return (
    <div className="card grid gap-4">
      <p>Tik op een letter en daarna op zijn naam. <span className="text-sm">(Inhoud nog na te kijken door een leerkracht.)</span></p>
      <div className="grid grid-cols-2 gap-6">
        <div className="grid gap-2" dir="rtl">
          {set.map((l) => (
            <button key={l.ch} className={`option ar !text-5xl ${matched.includes(l.ch) ? 'is-right' : ''}`} aria-pressed={pickL === l.ch} disabled={matched.includes(l.ch)} onClick={() => setPickL(l.ch)} aria-label={`Arabische letter ${matched.includes(l.ch) ? l.name : ''}`}>{l.ch}</button>
          ))}
        </div>
        <div className="grid gap-2">
          {names.map((n) => (
            <button key={n} className={`option ${set.some((l) => l.name === n && matched.includes(l.ch)) ? 'is-right' : ''}`} disabled={set.some((l) => l.name === n && matched.includes(l.ch))} onClick={() => choose(n)}>{n}</button>
          ))}
        </div>
      </div>
      <p role="status" aria-live="polite">{msg}</p>
    </div>
  );
}
