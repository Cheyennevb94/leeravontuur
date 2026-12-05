import { useEffect, useState } from 'react';
import { Coins } from 'lucide-react';
import { useApp } from '../app/AppContext';
import * as repo from '../db/repo';
import type { Unlock } from '../db/db';
import type { LedgerEntry, LessonResult, RewardItem, RewardRequest } from '../domain/types';
import { BADGES, MILESTONES, STICKERS, TROPHIES } from '../domain/gamification';
import { getProgram } from '../content/program';
import { WorldScene } from '../components/art/WorldScene';
import { THEMES } from '../themes/themes';
import { Avatar, Page, TopBar } from '../components/ui';
import { ARABIC_LEVELS, PROPHET_TOPICS, SURAHS } from '../content/arabicData';
import { arabicLesson, ARABIC_LESSONS_PER_LEVEL } from '../content/arabic';

export function Shop() {
  const { child, go, balance, refreshBalance } = useApp();
  const [rewards, setRewards] = useState<RewardItem[]>([]);
  const [requests, setRequests] = useState<RewardRequest[]>([]);
  const [msg, setMsg] = useState('');
  const load = async () => {
    if (!child) return;
    const p = await repo.getParent();
    setRewards(p.rewards.filter((r) => r.active && (r.childIds === 'all' || r.childIds.includes(child.id))));
    setRequests((await repo.byChild('requests', child.id)).sort((a, b) => b.at.localeCompare(a.at)));
    await refreshBalance();
  };
  useEffect(() => { load(); }, [child]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!child) return null;
  const pending = requests.filter((r) => r.status === 'aangevraagd').reduce((s, r) => s + r.price, 0);
  const free = balance.coins - pending;

  async function ask(r: RewardItem) {
    const res = await repo.requestReward(child!.id, r);
    setMsg(res === 'te-weinig' ? `Je hebt nog ${r.price - free} munten nodig. Blijf oefenen, het komt eraan!` : `Gevraagd! Een ouder kijkt je aanvraag na.`);
    await load();
  }

  return (
    <>
      <TopBar title="Beloningen" onBack={() => go({ name: 'home' })} right={<span className="flex items-center gap-2 text-xl font-bold"><Coins aria-hidden className="text-accent" /> {free}</span>} />
      <Page>
        <p className="mb-4">Munten uitgeven doet niets met je level. Je XP blijft altijd van jou.{pending > 0 && ` ${pending} munten wachten op een ouder.`}</p>
        {msg && <p role="status" className="card mb-4 font-bold">{msg}</p>}
        <ul className="grid gap-3 sm:grid-cols-2">
          {rewards.map((r) => (
            <li key={r.id} className="card flex items-center gap-3">
              <span className="text-4xl" aria-hidden>{r.emoji}</span>
              <span className="flex-1"><span className="block font-bold">{r.title}</span><span className="block text-sm">{r.type === 'echt' ? 'Echte beloning, met een ouder' : 'Digitale beloning'} · {r.price} munten</span></span>
              <button className="btn" onClick={() => ask(r)} disabled={free < r.price} aria-label={`${r.title} aanvragen voor ${r.price} munten`}>Vragen</button>
            </li>
          ))}
        </ul>
        <h2 className="mt-8 text-xl font-bold">Mijn aanvragen</h2>
        {requests.length === 0 ? <p>Nog geen aanvragen.</p> : (
          <ul className="mt-2 grid gap-2">
            {requests.map((r) => <li key={r.id} className="card !p-3">{r.title}: <strong>{r.status}</strong> ({r.price} munten)</li>)}
          </ul>
        )}
      </Page>
    </>
  );
}

export function Collection() {
  const { child, go, reloadProfiles } = useApp();
  const [unlocks, setUnlocks] = useState<Unlock[]>([]);
  const [results, setResults] = useState<LessonResult[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  useEffect(() => {
    if (!child) return;
    repo.byChild('unlocks', child.id).then(setUnlocks);
    repo.byChild('results', child.id).then(setResults);
  }, [child]);
  if (!child) return null;
  const has = (id: string) => unlocks.some((u) => u.itemId === id);
  const ownedStickers = STICKERS.map((s, i) => ({ s, i })).filter((x) => has(`sticker-${x.i}`));
  const board = child.stickerBoard ?? {};
  const done = new Set(results.map((r) => r.lessonId));
  const program = getProgram(child.grade);
  const monthDone = (m: number) => program.filter((w) => w.month === m).every((w) => w.lessons.every((l) => done.has(l.id)));
  const place = async (slot: number) => {
    const next = { ...board };
    if (picked === null) delete next[slot];
    else next[slot] = picked;
    await repo.saveProfile({ ...child, stickerBoard: next });
    await reloadProfiles();
  };
  return (
    <>
      <TopBar title="Mijn verzameling" onBack={() => go({ name: 'home' })} />
      <Page>
        <section className="card" aria-labelledby="album-h">
          <h2 id="album-h" className="display text-2xl">Stickerbord</h2>
          <p className="text-sm">Elke 4 lessen krijg je een nieuwe sticker. Kies een sticker en tik dan op een plek in je wereld. Kies "Weghalen" om een plek leeg te maken.</p>
          <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Kies een sticker">
            {ownedStickers.length === 0 && <p>Nog geen stickers. Werk 4 lessen af voor je eerste!</p>}
            {ownedStickers.map(({ s, i }) => (
              <button key={i} role="radio" aria-checked={picked === i} aria-label={`Sticker ${s}`} className={`sticker-slot !h-14 !w-14 !text-3xl ${picked === i ? 'ring-4 ring-primary' : ''}`} data-has="true" onClick={() => setPicked(i)}>{s}</button>
            ))}
            {ownedStickers.length > 0 && <button role="radio" aria-checked={picked === null} className={`btn btn-soft ${picked === null ? 'ring-4 ring-primary' : ''}`} onClick={() => setPicked(null)}>Weghalen</button>}
          </div>
          <div className="hero relative mt-4 overflow-hidden" style={{ aspectRatio: '16 / 7' }}>
            <div className="absolute inset-0"><WorldScene theme={child.theme} /></div>
            <ul className="absolute inset-0 grid grid-cols-6 grid-rows-2 gap-2 p-3">
              {Array.from({ length: 12 }, (_, slot) => {
                const st = board[slot];
                return (
                  <li key={slot} className="grid place-items-center">
                    <button className="grid h-full max-h-20 w-full max-w-20 place-items-center rounded-2xl border-2 border-dashed border-white/70 text-[clamp(1.5rem,5vw,2.8rem)]"
                      style={{ transform: st !== undefined ? `rotate(${((slot * 37) % 21) - 10}deg)` : undefined }}
                      aria-label={st !== undefined ? `Plek ${slot + 1}: ${STICKERS[st]}` : `Lege plek ${slot + 1}`}
                      onClick={() => place(slot)} disabled={ownedStickers.length === 0}>
                      {st !== undefined ? STICKERS[st] : ''}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          <p className="mt-2 text-sm">{ownedStickers.length} van {STICKERS.length} stickers verzameld.</p>
        </section>

        <section className="card mt-6" aria-labelledby="trofee-h">
          <h2 id="trofee-h" className="display text-2xl">Trofeeënkast</h2>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {TROPHIES.map((t) => (
              <li key={t.id} className={`rounded-2xl p-3 text-center ${has(t.id) ? 'bg-soft' : 'opacity-50'}`}>
                <span className="block text-4xl" aria-hidden>{has(t.id) ? t.emoji : '🔒'}</span>
                <span className="font-bold">{t.title}</span>
                <span className="sr-only">{has(t.id) ? ', verdiend' : ', nog niet verdiend'}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card mt-6" aria-labelledby="mijl-h">
          <h2 id="mijl-h" className="display text-2xl">Mijlpalen</h2>
          <p className="text-sm">Een mijlpaal haal je als alle lessen van een maand klaar zijn. Het maakt niet uit hoe lang je erover doet.</p>
          <ol className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {MILESTONES.map((m) => (
              <li key={m.month} className={`rounded-2xl p-2 text-center ${monthDone(m.month) ? 'bg-soft' : 'opacity-50'}`}>
                <span className="block text-3xl" aria-hidden>{monthDone(m.month) ? m.emoji : '·'}</span>
                <span className="text-sm font-bold">Maand {m.month}</span>
                <span className="sr-only">{monthDone(m.month) ? ', klaar' : ', nog bezig'}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="card mt-6" aria-labelledby="badge-h">
          <h2 id="badge-h" className="display text-2xl">Badges ({BADGES.filter((b) => has(b.id)).length} van {BADGES.length})</h2>
          <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-5">
            {BADGES.map((b) => (
              <li key={b.id} className={`rounded-2xl p-3 text-center ${has(b.id) ? 'bg-soft' : 'opacity-50'}`}>
                <span className="block text-3xl" aria-hidden>{has(b.id) ? b.emoji : '🔒'}</span>
                <span className="block font-bold">{b.title}</span>
                <span className="block text-sm">{b.description}</span>
              </li>
            ))}
          </ul>
        </section>
        <button className="tile mt-6 w-full" onClick={() => go({ name: 'wardrobe' })}>👕 Naar je kledingkast</button>
      </Page>
    </>
  );
}

/** Kind kan zelf thema, avatar-accessoire en toegankelijkheid aanpassen (geen gevoelige instellingen). */
export function ChildSettings() {
  const { child, go, reloadProfiles } = useApp();
  if (!child) return null;
  const save = async (patch: Partial<typeof child>) => { await repo.saveProfile({ ...child, ...patch }); await reloadProfiles(); };
  return (
    <>
      <TopBar title="Mijn wereld" onBack={() => go({ name: 'home' })} />
      <Page>
        <section className="card">
          <h2 className="text-xl font-bold">Kies je wereld</h2>
          <p className="text-sm">Alle werelden zijn voor iedereen. Met hogere levels verschijnen er extra versieringen in je wereld.</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {THEMES.map((t) => (
              <button key={t.id} className="option flex items-center gap-2 text-left" aria-pressed={child.theme === t.id} onClick={() => save({ theme: t.id })}>
                <span className="text-3xl" aria-hidden>{t.emoji}</span>{t.name}
              </button>
            ))}
          </div>
        </section>
        <section className="card mt-4 flex flex-wrap items-center gap-3">
          <Avatar child={child} size={64} />
          <p className="flex-1">Je figuur en accessoires pas je aan in de kledingkast.</p>
          <button className="btn btn-soft" onClick={() => go({ name: 'wardrobe' })}>Naar de kledingkast</button>
        </section>
        <section className="card mt-4 grid gap-3">
          <h2 className="text-xl font-bold">Zo lees ik het liefst</h2>
          {([
            ['largeText', 'Grote letters'],
            ['highContrast', 'Hoog contrast'],
            ['reducedMotion', 'Minder bewegingen'],
            ['simpleScreens', 'Eenvoudige schermen'],
            ['readAloud', 'Vragen laten voorlezen']
          ] as const).map(([k, label]) => (
            <label key={k} className="flex items-center gap-3 text-lg">
              <input type="checkbox" className="h-7 w-7" checked={child.a11y[k]} onChange={(e) => save({ a11y: { ...child.a11y, [k]: e.target.checked } })} />
              {label}
            </label>
          ))}
        </section>
      </Page>
    </>
  );
}

export function ArabicHome() {
  const { child, go } = useApp();
  const [done, setDone] = useState<Set<string>>(new Set());
  useEffect(() => { if (child) repo.byChild('results', child.id).then((r) => setDone(new Set(r.map((x) => x.lessonId)))); }, [child]);
  if (!child) return null;
  const lv = ARABIC_LEVELS[child.arabicLevel];
  const lessons = Array.from({ length: ARABIC_LESSONS_PER_LEVEL }, (_, i) => arabicLesson(child.arabicLevel, i + 1));
  return (
    <>
      <TopBar title="Arabisch" onBack={() => go({ name: 'home' })} />
      <Page>
        <p className="card mb-4 border-dashed text-base">Alle Arabische inhoud is nog <strong>niet gecontroleerd</strong> door een bevoegde Arabisch- of Koranleerkracht. Er staat bewust geen Koranttekst of uitspraakbeoordeling in de app.</p>
        <section className="card">
          <h2 className="text-2xl font-bold">Niveau {lv.level + 1}: {lv.title}</h2>
          <p>{lv.baghdadiStep}</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {lessons.map((l) => (
              <li key={l.id}><button className="option flex w-full items-center gap-3 text-left" onClick={() => go({ name: 'lesson', lesson: l })}><span aria-hidden>{done.has(l.id) ? '✅' : '🌙'}</span> {l.title}</button></li>
            ))}
          </ul>
          <p className="mt-3 text-sm">Een ouder zet je naar het volgende niveau in het ouderdashboard, samen met je leerkracht.</p>
        </section>
        <section className="card mt-4">
          <h2 className="text-xl font-bold">Korte soera's</h2>
          <p className="text-sm">De tekst en recitatie leer je met je leerkracht of uit een gecontroleerde bron. Hier zie je enkel de namen.</p>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {SURAHS.map((s) => <li key={s.nr} className="rounded-xl bg-soft p-2">Soera {s.nr}: {s.name} ({s.nl}), {s.verses} verzen</li>)}
          </ul>
        </section>
        <section className="card mt-4">
          <h2 className="text-xl font-bold">Verhalen over profeten</h2>
          <p className="text-sm">Deze verhalen worden nog aangeleverd en gecontroleerd door een leerkracht.</p>
          <ul className="mt-2 flex flex-wrap gap-2">{PROPHET_TOPICS.map((p) => <li key={p} className="rounded-xl bg-soft px-3 py-1">{p}</li>)}</ul>
        </section>
      </Page>
    </>
  );
}

export type { LedgerEntry };
