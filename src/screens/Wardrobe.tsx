import { useEffect, useState } from 'react';
import { Coins, Lock } from 'lucide-react';
import { useApp } from '../app/AppContext';
import * as repo from '../db/repo';
import type { Unlock } from '../db/db';
import { levelForXp } from '../domain/gamification';
import { ACCESSORY_ART, AvatarArt, DEFAULT_PARTS, EYE_STYLES, HAIR_COLORS, HAIR_STYLES, SHIRTS, SKINS, type AvatarParts } from '../components/art/AvatarArt';
import { Page, TopBar } from '../components/ui';
import { LumiSays } from '../components/art/Lumi';

const MAX_WORN = 3;

/** Avatar-bouwer en kledingkast. Kapsels, kleuren en kleren zijn vrij voor iedereen. */
export function AvatarBuilder({ parts, onChange }: { parts: AvatarParts; onChange: (p: AvatarParts) => void }) {
  const row = (label: string, key: keyof AvatarParts, items: string[], swatch?: boolean) => (
    <fieldset className="grid gap-2">
      <legend className="font-bold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {items.map((it, i) => (
          <button key={i} type="button" className={`option !min-h-12 ${swatch ? '!w-12 !p-0' : ''}`} aria-pressed={parts[key] === i}
            aria-label={swatch ? `${label} ${i + 1}` : it} onClick={() => onChange({ ...parts, [key]: i })}
            style={swatch ? { background: it } : undefined}>
            {swatch ? '' : it}
          </button>
        ))}
      </div>
    </fieldset>
  );
  return (
    <div className="grid gap-4">
      {row('Huidskleur', 'skin', SKINS, true)}
      {row('Kapsel', 'hair', HAIR_STYLES)}
      {row('Haarkleur', 'hairColor', HAIR_COLORS, true)}
      {row('Ogen', 'eyes', EYE_STYLES)}
      {row('T-shirt', 'shirt', SHIRTS, true)}
    </div>
  );
}

export function Wardrobe() {
  const { child, go, balance, refreshBalance, reloadProfiles } = useApp();
  const [unlocks, setUnlocks] = useState<Unlock[]>([]);
  const [msg, setMsg] = useState('');
  useEffect(() => { if (child) repo.byChild('unlocks', child.id).then(setUnlocks); }, [child]);
  if (!child) return null;
  const level = levelForXp(balance.xp).level;
  const parts = child.avatar.parts ?? DEFAULT_PARTS;
  const worn = child.avatar.accessories.filter((a) => Object.hasOwn(ACCESSORY_ART, a));
  const owned = (id: string) => {
    const a = ACCESSORY_ART[id];
    return a.price ? unlocks.some((u) => u.itemId === `acc-${id}`) : level >= a.level;
  };
  // Altijd vertrekken van het profiel in de database: snelle klikken overschrijven elkaar niet.
  type Av = NonNullable<typeof child>["avatar"];
  const save = async (patch: (a: Av) => Partial<Av>) => {
    await repo.patchProfile(child!.id, (cur) => ({ avatar: { ...cur.avatar, ...patch(cur.avatar) } }));
    await reloadProfiles();
  };
  const toggle = (id: string) => {
    if (!worn.includes(id) && worn.length >= MAX_WORN) { setMsg(`Je kan ${MAX_WORN} dingen tegelijk dragen. Doe eerst iets uit.`); return; }
    setMsg('');
    return save((a) => {
      const cur = a.accessories.filter((x) => Object.hasOwn(ACCESSORY_ART, x));
      return { accessories: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id].slice(0, MAX_WORN) };
    });
  };
  async function buy(id: string) {
    const a = ACCESSORY_ART[id];
    const res = await repo.buyAccessory(child!.id, id, a.price!, a.title);
    setMsg(res === 'gekocht' ? `${a.title} is nu van jou!` : res === 'te-weinig' ? `Je hebt nog wat munten nodig voor ${a.title}. Blijf oefenen!` : `${a.title} heb je al.`);
    setUnlocks(await repo.byChild('unlocks', child!.id));
    await refreshBalance();
  }

  const ids = Object.keys(ACCESSORY_ART);
  return (
    <>
      <TopBar title="Kledingkast" onBack={() => go({ name: 'home' })} right={<span className="flex items-center gap-2 text-xl font-bold" aria-label={`${balance.coins} munten`}><Coins aria-hidden className="text-accent" /> {balance.coins}</span>} />
      <Page>
        <div className="grid gap-6 md:grid-cols-[minmax(0,18rem)_1fr]">
          <div className="card grid h-max place-items-center gap-3 md:sticky md:top-4">
            <AvatarArt parts={parts} accessories={worn} size={200} label={`Avatar van ${child.name}`} />
            <p className="font-bold">{child.name}</p>
            {!child.avatar.parts && <p className="text-center text-sm">Je gebruikt nu een dier-avatar. Kies iets hieronder om je eigen figuur te maken.</p>}
          </div>
          <div className="grid gap-6">
            <section className="card" aria-labelledby="bouw-h">
              <h2 id="bouw-h" className="display mb-3 text-2xl">Maak je figuur</h2>
              <AvatarBuilder parts={parts} onChange={(p) => save(() => ({ parts: p, kind: 'eigen' }))} />
            </section>
            <section className="card" aria-labelledby="acc-h">
              <h2 id="acc-h" className="display text-2xl">Accessoires</h2>
              <p className="mb-3 text-sm">Sommige speel je vrij met levels (je bent level {level}), andere koop je met munten. Je XP en level blijven altijd van jou.</p>
              <div role="status">{msg && <LumiSays mood="blij" size={48}>{msg}</LumiSays>}</div>
              <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {ids.map((id) => {
                  const a = ACCESSORY_ART[id];
                  const has = owned(id);
                  const on = worn.includes(id);
                  return (
                    <li key={id} className={`card grid place-items-center gap-1 !p-3 text-center ${on ? 'ring-4 ring-primary' : ''}`}>
                      <span aria-hidden><AvatarArt parts={parts} accessories={[id]} size={72} /></span>
                      <span className="font-bold">{a.title}</span>
                      {has ? (
                        <button className="btn btn-soft !min-h-11" aria-label={`${a.title} ${on ? 'uitdoen' : 'aandoen'}`} onClick={() => toggle(id)}>{on ? 'Uitdoen' : 'Aandoen'}</button>
                      ) : a.price ? (
                        <button className="btn !min-h-11" onClick={() => buy(id)} aria-label={`${a.title} kopen voor ${a.price} munten`}><Coins aria-hidden size={18} /> {a.price}</button>
                      ) : (
                        <span className="flex items-center gap-1 text-sm"><Lock aria-hidden size={16} /> vanaf level {a.level}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>
        </div>
      </Page>
    </>
  );
}
