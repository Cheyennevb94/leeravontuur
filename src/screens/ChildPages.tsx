import { useEffect, useState } from 'react';
import { Coins } from 'lucide-react';
import { useApp } from '../app/AppContext';
import * as repo from '../db/repo';
import type { Unlock } from '../db/db';
import type { LedgerEntry, RewardItem, RewardRequest } from '../domain/types';
import { ACCESSORIES, BADGES, levelForXp, STICKERS, TROPHIES } from '../domain/gamification';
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
  const { child, go, balance } = useApp();
  const [unlocks, setUnlocks] = useState<Unlock[]>([]);
  useEffect(() => { if (child) repo.byChild('unlocks', child.id).then(setUnlocks); }, [child]);
  if (!child) return null;
  const has = (id: string) => unlocks.some((u) => u.itemId === id);
  const level = levelForXp(balance.xp).level;
  return (
    <>
      <TopBar title="Mijn verzameling" onBack={() => go({ name: 'home' })} />
      <Page>
        <section>
          <h2 className="text-xl font-bold">Trofeeën</h2>
          <ul className="mt-2 flex flex-wrap gap-3">
            {TROPHIES.map((t) => <li key={t.id} className={`card w-40 text-center ${has(t.id) ? '' : 'opacity-40'}`}><span className="block text-4xl" aria-hidden>{t.emoji}</span>{t.title}{has(t.id) ? '' : ' (nog niet)'}</li>)}
          </ul>
        </section>
        <section className="mt-6">
          <h2 className="text-xl font-bold">Badges ({BADGES.filter((b) => has(b.id)).length} van {BADGES.length})</h2>
          <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-5">
            {BADGES.map((b) => (
              <li key={b.id} className={`card !p-3 text-center ${has(b.id) ? '' : 'opacity-40'}`}>
                <span className="block text-3xl" aria-hidden>{has(b.id) ? b.emoji : '🔒'}</span>
                <span className="block font-bold">{b.title}</span>
                <span className="block text-sm">{b.description}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="mt-6">
          <h2 className="text-xl font-bold">Stickeralbum</h2>
          <p className="text-sm">Elke 4 lessen krijg je een sticker.</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {STICKERS.map((s, i) => <li key={i} className="grid h-14 w-14 place-items-center rounded-2xl bg-soft text-3xl" aria-label={has(`sticker-${i}`) ? `Sticker ${s}` : 'Lege plek'}>{has(`sticker-${i}`) ? s : ''}</li>)}
          </ul>
        </section>
        <section className="mt-6">
          <h2 className="text-xl font-bold">Accessoires voor je avatar</h2>
          <p className="text-sm">Je speelt ze vrij met levels. Je bent level {level}.</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {ACCESSORIES.map((a) => <li key={a.id} className={`card !p-3 text-center ${level >= a.level ? '' : 'opacity-40'}`}><span className="text-3xl" aria-hidden>{a.emoji}</span><span className="block text-sm">{a.title} · level {a.level}</span></li>)}
          </ul>
        </section>
      </Page>
    </>
  );
}

/** Kind kan zelf thema, avatar-accessoire en toegankelijkheid aanpassen (geen gevoelige instellingen). */
export function ChildSettings() {
  const { child, go, balance, reloadProfiles } = useApp();
  if (!child) return null;
  const level = levelForXp(balance.xp).level;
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
        <section className="card mt-4">
          <h2 className="text-xl font-bold">Accessoire</h2>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Avatar child={child} size={64} />
            <button className="option" aria-pressed={child.avatar.accessories.length === 0} onClick={() => save({ avatar: { ...child.avatar, accessories: [] } })}>Geen</button>
            {ACCESSORIES.filter((a) => level >= a.level).map((a) => (
              <button key={a.id} className="option text-3xl" aria-label={a.title} aria-pressed={child.avatar.accessories[0] === a.emoji} onClick={() => save({ avatar: { ...child.avatar, accessories: [a.emoji] } })}>{a.emoji}</button>
            ))}
          </div>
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
