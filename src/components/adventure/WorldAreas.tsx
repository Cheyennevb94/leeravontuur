// Gebieden van de maandwereld (upgrade december 2026). Een gebied gaat open
// door lessen van die maand te maken: nooit door te kopen. Elk open gebied
// geeft één vondst voor je verzameling; brons, zilver en goud voor de maand.
import { useEffect, useState } from 'react';
import { Lock, MapPin } from 'lucide-react';
import { useAppOptional } from '../../app/AppContext';
import { syncWorld } from '../../db/adventureRepo';
import { areaStates, worldMedals, type MedalTier } from '../../domain/adventure';
import type { MonthWorld } from '../../domain/worlds';
import { MedalArt } from './MedalArt';
import '../../styles/adventure.css';

const TIERS: MedalTier[] = ['brons', 'zilver', 'goud'];
const TIER_NAME: Record<MedalTier, string> = { brons: 'Brons', zilver: 'Zilver', goud: 'Goud' };

export function WorldAreas({ world, yearLabel, done, total }: { world: MonthWorld; yearLabel: string; done: number; total: number }) {
  const app = useAppOptional();
  const childId = app?.child?.id;
  const refresh = app?.refreshBalance;
  const areas = areaStates(world.id, done, total);
  const medals = new Set(worldMedals(world, yearLabel, done, total).map((m) => m.tier));
  const [news, setNews] = useState('');
  useEffect(() => {
    setNews('');
    if (!childId || total <= 0) return;
    let alive = true;
    syncWorld(childId, world, yearLabel, done, total)
      .then(async (r) => {
        if (!alive || !r.added.length) return;
        await refresh?.();
        const finds = r.added.filter((e) => e.id.startsWith('vondst:')).length;
        const med = r.added.filter((e) => e.id.startsWith('medaille:')).length;
        setNews([finds ? `${finds === 1 ? 'Een nieuw gebied' : `${finds} nieuwe gebieden`} open!` : '', med ? 'Je verdiende een medaille.' : ''].filter(Boolean).join(' '));
      })
      .catch(() => undefined);
    return () => { alive = false; };
  }, [childId, world, yearLabel, done, total, refresh]);

  return (
    <section className="areas" aria-labelledby={`gebieden-${world.id}`} data-testid="gebieden">
      <h4 id={`gebieden-${world.id}`} className="areas-title"><MapPin aria-hidden size={20} /> Gebieden in {world.name.replace(/^(Het|De) /, (m) => m.toLowerCase())}</h4>
      <ol className="areas-list">
        {areas.map((a) => (
          <li key={a.index} className="area" data-open={a.open} data-finale={a.index === 3}>
            <span className="area-find" aria-hidden>{a.open ? a.findEmoji : <Lock size={22} />}</span>
            <span className="grid">
              <span className="area-name">{a.name}</span>
              <span className="area-sub">{a.open ? (a.index === 0 ? 'Hier begint je tocht' : `Gevonden: ${a.find}`) : `Nog ${a.lessonsToGo} ${a.lessonsToGo === 1 ? 'les' : 'lessen'}`}</span>
            </span>
          </li>
        ))}
      </ol>
      <div className="areas-medals" aria-label={`Medailles van ${world.name}`}>
        {TIERS.map((t) => <span key={t} className="medal-slot"><MedalArt tier={t} emoji={world.emoji} earned={medals.has(t)} size={38} label={`${TIER_NAME[t]}: ${medals.has(t) ? 'verdiend' : 'nog niet'}`} /><span className="medal-name">{TIER_NAME[t]}</span></span>)}
      </div>
      {news && <p className="areas-news" role="status">{news}</p>}
    </section>
  );
}
