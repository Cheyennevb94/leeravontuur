// Rustige, inclusieve spelletjes (fase 8 december). Eén vraag tegelijk, eigen tempo,
// geen timers, geen levens, geen "game over". Een fout geeft een tip; het kind probeert opnieuw.
// Alles werkt met toetsenbord (gewone knoppen) en heeft tekst voor schermlezers.
import { useMemo, useState } from 'react';
import { useApp } from '../../app/AppContext';
import { hashString, rng, uid } from '../../domain/rng';
import { MONTH_WORLDS } from '../../domain/worlds';
import { Page, SpeakButton, TopBar } from '../../components/ui';
import { Lumi } from '../../components/art/Lumi';
import { PetArt } from '../../components/art/AvatarArt';
import {
  INCLUSIVE_GAMES, checkRound, formatNumber, mabValue, roundsFor, woordgeheugen,
  type BuildRound, type ChoiceRound, type DetectiveRound, type GameRound, type InclusiveGameInfo, type MemoryCard, type NumberLine, type SequenceRound
} from './data';
import { rewardInclusiveGame, type GameReward } from './rewards';
import { roundsToPlay } from './session';

export function worldOf(game: InclusiveGameInfo) {
  return MONTH_WORLDS.find((w) => w.id === game.world) ?? MONTH_WORLDS[0];
}

/** Kleine scène in de kleuren van de maandwereld, met Lumi of het eigen huisdier. */
function GameScene({ game, petId, petName }: { game: InclusiveGameInfo; petId?: string; petName?: string }) {
  const w = worldOf(game);
  return (
    <div className="flex items-center gap-3 rounded-2xl border-2 p-3" style={{ background: w.sky, borderColor: w.accent, color: '#1f2350' }}>
      {petId ? <PetArt id={petId} size={56} label={petName ? `${petName} speelt mee` : 'Je huisdier speelt mee'} /> : <Lumi mood="blij" size={56} title="Lumi speelt mee" />}
      <div className="min-w-0">
        <p className="font-bold">{w.emoji} {w.name}</p>
        <p className="text-sm">{game.description}</p>
      </div>
      <span className="ml-auto hidden text-2xl sm:inline" aria-hidden>{w.decor.slice(0, 3).join(' ')}</span>
    </div>
  );
}

export default function InclusiveGameScreen({ id }: { id: string }) {
  const { go, child, refreshBalance } = useApp();
  const game = INCLUSIVE_GAMES.find((g) => g.id === id);
  const [session, setSession] = useState(() => uid());
  const [reward, setReward] = useState<GameReward | null>(null);
  if (!child || !game) return null;
  const pet = child.avatar.look?.pet && child.avatar.look.pet !== 'geen' ? child.avatar.look.pet : undefined;
  const rounds = roundsToPlay(child.support?.comfort.shorterSessions || child.support?.focus.shortExercises);

  async function finish() {
    const r = await rewardInclusiveGame(child!.id, game!.id, session);
    await refreshBalance();
    setReward(r);
  }
  const again = () => { setSession(uid()); setReward(null); };

  return (
    <>
      <TopBar title={`${game.emoji} ${game.title}`} onBack={() => go({ name: 'games' })} />
      <Page>
        <div className="grid gap-4">
          <GameScene game={game} petId={pet} petName={child.avatar.look?.petName} />
          {reward ? (
            <div className="card grid gap-3 text-center" data-testid="inclusive-finished">
              <div className="mx-auto"><Lumi mood="juicht" size={96} title="Lumi is blij" /></div>
              <h2 className="text-2xl font-bold">Goed gewerkt!</h2>
              <p>Je hebt rustig doorgezet. Dat is knap.</p>
              <p role="status">
                {reward.xp > 0 ? `Je kreeg ${reward.xp} XP` : 'Je hebt vandaag al XP gekregen voor dit spel. Je mag gewoon verder oefenen'}
                {reward.coins > 0 ? ` en ${reward.coins} munten.` : '.'}
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <button className="btn btn-soft" onClick={again}>Nog eens</button>
                <button className="btn" onClick={() => go({ name: 'games' })}>Andere spelletjes</button>
              </div>
            </div>
          ) : (
            <div key={session}>
              {game.id === 'woordgeheugen'
                ? <MemoryPlay seed={session} onDone={finish} />
                : <RoundsPlay game={game} seed={session} total={rounds} onDone={finish} />}
            </div>
          )}
        </div>
      </Page>
    </>
  );
}

/** Wat het kind koos, in de vorm die checkRound verwacht (sequence: ids → teksten). */
export function answerOf(round: GameRound, given: unknown): unknown {
  if (round.kind === 'sequence' && Array.isArray(given)) return given.map((id) => round.pieces.find((p) => p.id === id)?.text);
  return given;
}

function RoundsPlay({ game, seed, total, onDone }: { game: InclusiveGameInfo; seed: string; total: number; onDone: () => void }) {
  const { child } = useApp();
  const rounds = useMemo(() => roundsFor(game.id, rng(hashString(`${game.id}:${seed}`)), child!.grade).slice(0, total), [game.id, seed, child, total]);
  const [i, setI] = useState(0);
  const [given, setGiven] = useState<unknown>(null);
  const [fb, setFb] = useState<'right' | 'wrong' | 'shown' | null>(null);
  const [hint, setHint] = useState(false);
  if (!rounds.length) return <p className="card">Voor dit leerjaar is er nog geen spel klaar.</p>;
  const round = rounds[i];
  const done = fb === 'right' || fb === 'shown';
  const next = () => {
    if (i + 1 >= rounds.length) onDone();
    else { setI(i + 1); setGiven(null); setFb(null); setHint(false); }
  };
  const change = (v: unknown) => { setGiven(v); if (fb === 'wrong') setFb(null); };
  const canCheck = given !== null && !(Array.isArray(given) && given.length === 0);

  return (
    <div className="card grid gap-4" data-testid="inclusive-round">
      <p className="font-bold" aria-live="polite">Ronde {i + 1} van {rounds.length}</p>
      <div className="flex items-start gap-2">
        <p className="text-xl font-bold" id={`prompt-${round.id}`}>{round.prompt}</p>
        <span className="ml-auto shrink-0"><SpeakButton text={round.prompt} /></span>
      </div>
      <div key={round.id}>
        {round.kind === 'sequence' && <SequenceView round={round} value={(given as string[] | null) ?? []} onChange={change} locked={done} />}
        {round.kind === 'choice' && <ChoiceView round={round} value={given as string | null} onChange={change} locked={done} />}
        {round.kind === 'detective' && <DetectiveView round={round} value={given as number | null} onChange={change} locked={done} />}
        {round.kind === 'build' && <BuildView round={round} onChange={change} locked={done} />}
      </div>
      {fb === 'wrong' && <p role="status" className="rounded-xl bg-soft p-3">Nog niet. Probeer het nog eens. Tip: {round.hint}</p>}
      {hint && !fb && <p className="rounded-xl bg-soft p-3">Tip: {round.hint}</p>}
      {fb === 'right' && <p role="status" className="text-lg font-bold">Juist! {round.explain}</p>}
      {fb === 'shown' && <p role="status" className="rounded-xl bg-soft p-3">Kijk mee: {round.explain}</p>}
      <div className="flex flex-wrap justify-end gap-3">
        {!done && <button className="btn btn-soft" onClick={() => setHint(true)}>Tip</button>}
        {!done && <button className="btn btn-ghost" onClick={() => setFb('shown')}>Toon antwoord</button>}
        {done
          ? <button className="btn" autoFocus onClick={next}>{i + 1 >= rounds.length ? 'Klaar' : 'Volgende'}</button>
          : <button className="btn" disabled={!canCheck} onClick={() => setFb(checkRound(round, answerOf(round, given)) ? 'right' : 'wrong')}>Controleer</button>}
      </div>
    </div>
  );
}

function SequenceView({ round, value, onChange, locked }: { round: SequenceRound; value: string[]; onChange: (v: string[]) => void; locked: boolean }) {
  // value = piece-ids in de gekozen volgorde (zo blijven dubbele klanken uit elkaar).
  const text = (id: string) => round.pieces.find((p) => p.id === id)?.text ?? '';
  return (
    <div className="grid gap-3">
      {round.emoji && <p className="text-5xl" aria-hidden>{round.emoji}</p>}
      <p className="sr-only">Het woord is {round.word}.</p>
      <div className="flex min-h-16 flex-wrap items-center gap-2 rounded-2xl border-2 border-dashed p-2" aria-label="Jouw woord" role="group">
        {value.length === 0 && <span className="text-sm">Tik op de stukjes hieronder.</span>}
        {value.map((id, k) => (
          <button key={id} className="option !min-h-12" disabled={locked} onClick={() => onChange(value.filter((x) => x !== id))} aria-label={`${text(id)}, plek ${k + 1}. Tik om terug te leggen.`}>
            {text(id)}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Stukjes">
        {round.pieces.filter((p) => !value.includes(p.id)).map((p) => (
          <button key={p.id} className="option !min-h-12" disabled={locked} onClick={() => onChange([...value, p.id])}>{p.text}</button>
        ))}
      </div>
    </div>
  );
}

function ChoiceView({ round, value, onChange, locked }: { round: ChoiceRound; value: string | null; onChange: (v: string) => void; locked: boolean }) {
  return (
    <div className="grid gap-3">
      {round.visual && <p className="text-5xl" aria-hidden>{round.visual}</p>}
      {round.line && <NumberLineView line={round.line} />}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" role="group" aria-labelledby={`prompt-${round.id}`}>
        {round.options.map((o) => (
          <button key={o} aria-pressed={value === o} className="option" disabled={locked} onClick={() => onChange(o)}>{o}</button>
        ))}
      </div>
    </div>
  );
}

export function NumberLineView({ line }: { line: NumberLine }) {
  const ticks = Math.round((line.max - line.min) / line.step);
  const markTick = Math.round((line.mark - line.min) / line.step);
  const x = (k: number) => 20 + (k / ticks) * 560;
  return (
    <figure className="w-full">
      <svg viewBox="0 0 600 90" className="w-full" role="img" aria-label={`Getallenlijn van ${formatNumber(line.min, line.decimals)} tot ${formatNumber(line.max, line.decimals)}. Elk streepje is ${formatNumber(line.step, line.decimals)}. De ster staat op streepje ${markTick}.`}>
        <line x1={20} y1={50} x2={580} y2={50} stroke="currentColor" strokeWidth={3} />
        {Array.from({ length: ticks + 1 }, (_, k) => (
          <line key={k} x1={x(k)} x2={x(k)} y1={k === 0 || k === ticks ? 36 : 42} y2={k === 0 || k === ticks ? 64 : 58} stroke="currentColor" strokeWidth={2} />
        ))}
        <text x={x(0)} y={84} textAnchor="middle" fontSize={16} fill="currentColor">{formatNumber(line.min, line.decimals)}</text>
        <text x={x(ticks)} y={84} textAnchor="middle" fontSize={16} fill="currentColor">{formatNumber(line.max, line.decimals)}</text>
        <text x={x(markTick)} y={30} textAnchor="middle" fontSize={26}>⭐</text>
      </svg>
    </figure>
  );
}

function DetectiveView({ round, value, onChange, locked }: { round: DetectiveRound; value: number | null; onChange: (v: number) => void; locked: boolean }) {
  return (
    <div className="flex flex-wrap gap-2 text-2xl" role="group" aria-labelledby={`prompt-${round.id}`}>
      {round.words.map((w, k) => (
        <button key={k} aria-pressed={value === k} className="option !min-h-12" disabled={locked} onClick={() => onChange(k)}>{w}</button>
      ))}
    </div>
  );
}

const UNIT_NAME: Record<1 | 10 | 100, [string, string]> = { 100: ['plaat van 100', 'platen van 100'], 10: ['staaf van 10', 'staven van 10'], 1: ['blokje', 'blokjes'] };
const UNIT_KEY = { 100: 'h', 10: 't', 1: 'e' } as const;

function BuildView({ round, onChange, locked }: { round: BuildRound; onChange: (v: number) => void; locked: boolean }) {
  const [count, setCount] = useState({ h: 0, t: 0, e: 0 });
  const total = mabValue(count);
  const change = (u: 1 | 10 | 100, d: number) => {
    const k = UNIT_KEY[u];
    const next = { ...count, [k]: Math.max(0, Math.min(9, count[k] + d)) };
    setCount(next);
    onChange(mabValue(next));
  };
  return (
    <div className="grid gap-3">
      <div className="grid gap-2 sm:grid-cols-3">
        {round.units.map((u) => {
          const n = count[UNIT_KEY[u]];
          return (
            <div key={u} className="rounded-2xl border-2 p-2">
              <p className="font-bold">{n} {UNIT_NAME[u][n === 1 ? 0 : 1]}</p>
              <div className="my-2 flex min-h-12 flex-wrap items-end gap-1" aria-hidden>
                {Array.from({ length: n }, (_, k) => (
                  <span key={k} className="inline-block rounded-sm border border-black/40" style={{ background: u === 100 ? '#f59e0b' : u === 10 ? '#3b82f6' : '#10b981', width: u === 100 ? 36 : 10, height: u === 100 ? 36 : u === 10 ? 44 : 10 }} />
                ))}
              </div>
              <div className="flex gap-2">
                <button className="btn btn-soft !min-h-11 flex-1" disabled={locked || n === 0} onClick={() => change(u, -1)} aria-label={`Neem een ${UNIT_NAME[u][0]} weg`}>−</button>
                <button className="btn btn-soft !min-h-11 flex-1" disabled={locked || n === 9} onClick={() => change(u, 1)} aria-label={`Leg een ${UNIT_NAME[u][0]} bij`}>+</button>
              </div>
            </div>
          );
        })}
      </div>
      <p aria-live="polite">Je bouwde: <strong>{total}</strong></p>
    </div>
  );
}

/** Woordgeheugen zonder klok: twee kaarten die niet passen, blijven open tot je een nieuwe kaart kiest. */
function MemoryPlay({ seed, onDone }: { seed: string; onDone: () => void }) {
  const { child } = useApp();
  const cards = useMemo(() => woordgeheugen(rng(hashString(`mem:${seed}`)), child!.grade), [seed, child]);
  const [open, setOpen] = useState<string[]>([]);
  const [found, setFound] = useState<number[]>([]);
  const [msg, setMsg] = useState('Draai een woord en een plaatje om.');
  const byId = (id: string) => cards.find((c) => c.id === id)!;
  function flip(c: MemoryCard) {
    const start = open.length === 2 ? [] : open;
    if (start.includes(c.id) || found.includes(c.pair)) return;
    const next = [...start, c.id];
    setOpen(next);
    if (next.length === 2) {
      const [a, b] = next.map(byId);
      if (a.pair === b.pair) {
        const f = [...found, a.pair];
        setFound(f);
        setOpen([]);
        setMsg(`Juist: ${a.kind === 'woord' ? a.label : b.label} past bij het plaatje.`);
        if (f.length === cards.length / 2) onDone();
      } else setMsg('Die passen niet samen. Kijk nog eens goed en kies een nieuwe kaart.');
    } else setMsg(c.kind === 'woord' ? `Woord: ${c.label}` : `Een plaatje: ${c.label}`);
  }
  return (
    <div className="card grid gap-3" data-testid="inclusive-memory">
      <p>Zoek het woord bij het plaatje. Neem je tijd.</p>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {cards.map((c, k) => {
          const isFound = found.includes(c.pair);
          const visible = isFound || open.includes(c.id);
          return (
            <li key={c.id}>
              <button className={`option aspect-[4/3] w-full ${c.kind === 'plaatje' ? '!text-4xl' : '!text-xl'} ${isFound ? 'is-right' : ''}`} disabled={isFound} onClick={() => flip(c)}
                aria-label={visible ? (c.kind === 'woord' ? `Kaart ${k + 1}: woord ${c.label}` : `Kaart ${k + 1}: plaatje ${c.label}`) : `Kaart ${k + 1}, dicht`}>
                {visible ? c.label : '❓'}
              </button>
            </li>
          );
        })}
      </ul>
      <p role="status" aria-live="polite">{msg} ({found.length} van {cards.length / 2} paren)</p>
    </div>
  );
}
