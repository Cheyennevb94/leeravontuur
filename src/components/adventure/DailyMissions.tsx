// Missies van vandaag (upgrade december 2026): drie kleine opdrachten uit echte
// activiteit. Klaar = meteen (en één keer) munten en XP. Geen timer, geen reeks,
// niets te verliezen: morgen zijn er gewoon nieuwe.
import { useEffect, useState } from 'react';
import { BookOpen, Check, Coins, Compass, Gamepad2, Repeat, Sparkles, Target, Timer, type LucideIcon } from 'lucide-react';
import { useApp } from '../../app/AppContext';
import * as repo from '../../db/repo';
import { syncMissions, type MissionsToday } from '../../db/adventureRepo';
import { ALL_MISSIONS_COINS, MISSION_COINS, MISSION_MEDALS, earnedMedalIds } from '../../domain/adventure';
import { dueReviews } from '../../domain/adaptive';
import { localDay } from '../../domain/dates';
import { MedalArt } from './MedalArt';
import '../../styles/adventure.css';

const ICON: Record<string, LucideIcon> = {
  'les-1': BookOpen, 'les-2': BookOpen, 'vragen-10': Target, 'minuten-10': Timer, 'juist-5': Sparkles,
  'rekenen-1': BookOpen, 'taal-1': BookOpen, 'wo-1': Compass, 'spel-1': Gamepad2, 'herhaal-1': Repeat
};

export function DailyMissions() {
  const { child, refreshBalance } = useApp();
  const [data, setData] = useState<MissionsToday | null>(null);
  const [medals, setMedals] = useState<string[]>([]);
  const [news, setNews] = useState('');
  const childId = child?.id;
  useEffect(() => {
    if (!childId) return;
    let alive = true;
    (async () => {
      const today = localDay();
      const reviewsDue = dueReviews(await repo.dueReviewItems(childId), today).length > 0;
      const r = await syncMissions(childId, { day: today, reviewsDue });
      if (!alive) return;
      setData(r);
      setMedals(earnedMedalIds(await repo.byChild('ledger', childId)));
      if (r.added.length) {
        await refreshBalance();
        const coins = r.added.filter((e) => e.kind === 'coins').reduce((s, e) => s + e.amount, 0);
        setNews(`Missie gelukt! Je kreeg ${coins} munten.`);
      }
    })().catch(() => undefined);
    return () => { alive = false; };
  }, [childId, refreshBalance]);
  if (!child || !data) return <section className="dash-card mission-card" aria-labelledby="missietitel"><h2 id="missietitel" className="dash-card-title"><Compass aria-hidden /> Missies van vandaag</h2><p>Even kijken…</p></section>;
  const doneCount = data.missions.filter((m) => m.done).length;
  const all = doneCount === data.missions.length;
  const missionMedalIds = new Set(medals.filter((m) => m.startsWith('missies-')));
  const worldMedals = medals.filter((m) => m.startsWith('wereld-'));
  return (
    <section className="dash-card mission-card" aria-labelledby="missietitel" data-testid="missies">
      <div className="flex flex-wrap items-baseline gap-2">
        <h2 id="missietitel" className="dash-card-title flex-1"><Compass aria-hidden /> Missies van vandaag</h2>
        <span className="mission-count" aria-label={`${doneCount} van ${data.missions.length} missies klaar`}>{doneCount}/{data.missions.length}</span>
      </div>
      <ul className="mission-list">
        {data.missions.map((m) => {
          const I = ICON[m.def.id] ?? Target;
          return (
            <li key={m.def.id} className="mission" data-done={m.done}>
              <span className="mission-icon" aria-hidden>{m.done ? <Check size={22} strokeWidth={3} /> : <I size={22} />}</span>
              <span className="grid flex-1 gap-1">
                <span className="mission-title">{m.def.title}</span>
                <span className="mission-bar" aria-hidden><span style={{ width: `${(m.progress / m.def.goal) * 100}%` }} /></span>
                <span className="sr-only">{m.done ? 'klaar' : `${m.progress} van ${m.def.goal}`}</span>
              </span>
              <span className="mission-reward">{m.done ? 'Klaar!' : <><Coins aria-hidden size={16} /> +{MISSION_COINS}</>}</span>
            </li>
          );
        })}
      </ul>
      <p className="mission-foot" role="status">
        {news || (all ? `Alle missies klaar! Je kreeg ${ALL_MISSIONS_COINS} extra munten. Knap gedaan.` : 'Lukt het vandaag niet? Geen probleem. Morgen zijn er nieuwe missies.')}
      </p>
      <div className="medal-row" aria-label="Mijn medailles">
        {MISSION_MEDALS.map((m) => <span key={m.n} className="medal-slot"><MedalArt tier={m.tier} earned={missionMedalIds.has(`missies-${m.n}`)} size={40} label={missionMedalIds.has(`missies-${m.n}`) ? `${m.title}: verdiend` : `${m.title}: na ${m.n} missies`} /><span className="medal-name">{m.title}</span></span>)}
        {worldMedals.length > 0 && <span className="medal-slot"><MedalArt tier="goud" emoji="🌍" size={40} label={`${worldMedals.length} wereldmedailles`} /><span className="medal-name">{worldMedals.length} wereld</span></span>}
      </div>
    </section>
  );
}
