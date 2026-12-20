// 8.0 (audit punt 2): avatarstudio en kledingkast.
// - Alles is voor iedereen, los van jongen of meisje; hoofddoek is een gewoon kapsel.
// - Basis is gratis. Extra's: vrij met levels (oude 3.1-items) of te koop met
//   verdiende munten via repo.buyAccessory (ledger spend:acc:…, unlock acc-<id>).
//   Geen echt geld, geen kans, geen verplichte aankopen.
// - Alles kan eerst gratis gepast worden; enkel bewaren vraagt bezit.
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Backpack, Check, Coins, Crown, Lock, Minus, PawPrint, Plus, RotateCcw, RotateCw, Scissors, Shirt, Smile, Sparkles, type LucideIcon } from 'lucide-react';
import { useApp } from '../app/AppContext';
import * as repo from '../db/repo';
import { levelForXp } from '../domain/gamification';
import {
  ACCESSORIES, ANIMATIONS, BOTTOMS, CLOTH_COLORS, DEFAULT_LOOK, DRESSES, EYE_COLORS, EYE_STYLES, FACE_SHAPES, HAIR_COLORS, HAIR_LENGTHS, HAIR_STYLES,
  JACKETS, OUTFITS, PETS, SHOES, SKIN_TONES, TOPS, cleanPetName, describeLook, isScarf, lookOf, ownership, seasonalOutfit, toggleAccessory,
  type AccessorySlot, type AvatarAnimation, type AvatarLook, type Ownership, type Swatch
} from '../domain/avatar';
import { schoolToday } from '../domain/schoolCalendar';
import { worldForMonth } from '../domain/worlds';
import { LookArt, PetArt } from '../components/art/AvatarArt';
import { AvatarView, setStoredAvatarMode, storedAvatarMode, supportsAvatar3D } from '../components/avatar3d/AvatarView';
import type { AvatarControls } from '../components/avatar3d/Avatar3DCanvas';
import { Page, TopBar } from '../components/ui';
import { AVATAR_STYLES, type AvatarStyle } from '../components/avatar3d/styleList';
import { StyledFlat } from '../components/art/StyledFlat';
import { LumiSays } from '../components/art/Lumi';
import { LOOK_PRESETS, applyPreset } from '../domain/avatarPresets';

// ---------------------------------------------------------------------------
// Kleine bouwstenen
// ---------------------------------------------------------------------------
function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="studio-group">
      <legend className="studio-legend">{title}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

function Choice({ on, label, onClick, children }: { on: boolean; label: string; onClick: () => void; children?: ReactNode }) {
  return (
    <button type="button" className="option studio-chip" aria-pressed={on} onClick={onClick}>
      {children}
      <span>{label}</span>
    </button>
  );
}

function Swatches({ title, list, value, onPick }: { title: string; list: Swatch[]; value: number; onPick: (i: number) => void }) {
  return (
    <Group title={title}>
      {list.map((s, i) => (
        <button key={s.name} type="button" className="studio-swatch" aria-pressed={value === i} aria-label={`${title}: ${s.name}`} title={s.name} onClick={() => onPick(i)} style={{ background: s.hex }}>
          {value === i && <Check aria-hidden size={22} strokeWidth={3} />}
        </button>
      ))}
    </Group>
  );
}

/** Een item uit de kast: gratis, vrij met level, of te koop met munten. */
function ItemCard({ title, own, on, onClick, children }: { title: string; own: Ownership; on: boolean; onClick: () => void; children: ReactNode }) {
  const status = own.owned ? (on ? 'aan' : '') : 'price' in own ? `${own.price} munten` : `vanaf level ${own.level}`;
  return (
    <li>
      <button type="button" className="studio-item" aria-pressed={on} aria-label={`${title}${status ? `, ${status}` : ''}`} onClick={onClick}>
        <span className="studio-thumb" aria-hidden>{children}</span>
        <span className="studio-item-title">{title}</span>
        {own.owned ? (
          on ? <span className="studio-tag is-on"><Check aria-hidden size={14} strokeWidth={3} /> Aan</span> : <span className="studio-tag">Gratis</span>
        ) : 'price' in own ? (
          <span className="studio-tag is-price"><Coins aria-hidden size={14} /> {own.price}</span>
        ) : (
          <span className="studio-tag is-lock"><Lock aria-hidden size={13} /> level {own.level}</span>
        )}
      </button>
    </li>
  );
}

// ---------------------------------------------------------------------------
// De podiumkant: 3D (of 2D) met draaien, zoomen en animaties
// ---------------------------------------------------------------------------
export function AvatarStage({ look, label, compact = false, children, styleId }: { look: AvatarLook; label: string; compact?: boolean; children?: ReactNode; styleId?: AvatarStyle | null }) {
  const [controls, setControls] = useState<AvatarControls | null>(null);
  const [kind, setKind] = useState<'3d' | '2d'>('2d');
  const [anim, setAnim] = useState<{ name: AvatarAnimation; key: number } | null>(null);
  const [mode, setMode] = useState<'3d' | '2d' | null>(() => storedAvatarMode());
  const can3D = useMemo(() => supportsAvatar3D(), []);
  const play = (name: AvatarAnimation) => setAnim((a) => ({ name, key: (a?.key ?? 0) + 1 }));
  return (
    <div className="grid gap-3">
      <div className={`studio-stage ${compact ? 'is-compact' : ''}`}>
        <div className="studio-stage-glow" aria-hidden />
        <AvatarView key={styleId ?? 'klassiek'} look={look} styleId={styleId} framing="volledig" live interactive sparkles animation={anim} label={label} onControls={setControls} onRender={setKind} round={false} />
        {kind === '3d' && controls && (
          <div className="studio-stage-tools">
            <button type="button" className="studio-round" aria-label="Draai naar links" onClick={() => controls.rotate(-Math.PI / 4)}><RotateCcw aria-hidden size={20} /></button>
            <button type="button" className="studio-round" aria-label="Draai naar rechts" onClick={() => controls.rotate(Math.PI / 4)}><RotateCw aria-hidden size={20} /></button>
            <span className="flex-1" />
            <button type="button" className="studio-round" aria-label="Inzoomen" onClick={() => controls.zoom(1.25)}><Plus aria-hidden size={20} /></button>
            <button type="button" className="studio-round" aria-label="Uitzoomen" onClick={() => controls.zoom(0.8)}><Minus aria-hidden size={20} /></button>
          </div>
        )}
        {kind === '3d' && !compact && <p className="studio-hint">Sleep om te draaien · knijp om te zoomen</p>}
      </div>
      {children}
      {kind === '3d' && <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Laat je avatar bewegen">
        {ANIMATIONS.map((a) => (
          <button key={a.id} type="button" className="btn btn-soft !min-h-12 !px-3 text-base" onClick={() => play(a.id)}>{a.title}</button>
        ))}
      </div>}
      {can3D && !compact && (
        <div className="flex flex-wrap items-center justify-center gap-2 text-sm" role="group" aria-label="Weergave van je avatar">
          <span className="font-bold">Weergave:</span>
          <button type="button" className="option !min-h-11 !px-3" aria-pressed={mode === null} onClick={() => { setStoredAvatarMode(null); setMode(null); }}>Automatisch</button>
          <button type="button" className="option !min-h-11 !px-3" aria-pressed={mode === '3d'} onClick={() => { setStoredAvatarMode('3d'); setMode('3d'); }}>3D</button>
          <button type="button" className="option !min-h-11 !px-3" aria-pressed={mode === '2d'} onClick={() => { setStoredAvatarMode('2d'); setMode('2d'); }}>Lichte tekening</button>
          {mode === null && <span className="w-full text-center">Automatisch toont nu {kind === '3d' ? '3D' : 'de lichte tekening (sneller op dit toestel)'}.</span>}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// De keuzes per tab
// ---------------------------------------------------------------------------
export type StudioTab = 'gezicht' | 'haar' | 'kleren' | 'kostuums' | 'accessoires' | 'huisdieren';
// 8.0 (audit punt 4): Lucide-iconen als UI-icoon.
const TABS: { id: StudioTab; title: string; icon: LucideIcon }[] = [
  { id: 'gezicht', title: 'Gezicht', icon: Smile },
  { id: 'haar', title: 'Haar', icon: Scissors },
  { id: 'kleren', title: 'Kleren', icon: Shirt },
  { id: 'kostuums', title: 'Kostuums', icon: Crown },
  { id: 'accessoires', title: 'Accessoires', icon: Backpack },
  { id: 'huisdieren', title: 'Huisdieren', icon: PawPrint }
];
const SLOT_TITLES: Record<AccessorySlot, string> = { hoofd: 'Op je hoofd', haar: 'In je haar', gezicht: 'Brillen', hals: 'Sieraden en sjaals', rug: 'Op je rug', hand: 'In je hand' };

export interface StudioProps {
  look: AvatarLook;
  /** Iets gratis of bezit gekozen: meteen bewaren. */
  onChange: (l: AvatarLook) => void;
  /** Iets dat (nog) niet van jou is: enkel passen. Zonder deze functie worden die items niet getoond (onboarding). */
  onTryOn?: (l: AvatarLook, item: { id: string; title: string; own: Ownership }) => void;
  level: number;
  unlocked: Set<string>;
  initialTab?: StudioTab;
}

export function AvatarStudio({ look, onChange, onTryOn, level, unlocked, initialTab = 'gezicht' }: StudioProps) {
  const [tab, setTab] = useState<StudioTab>(initialTab);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const set = (patch: Partial<AvatarLook>) => onChange({ ...look, ...patch });
  const own = (item: { id: string; price?: number; level?: number }) => ownership(item, level, unlocked);
  const pick = (next: AvatarLook, item: { id: string; title: string; price?: number; level?: number }) => {
    const o = own(item);
    if (o.owned) onChange(next);
    else onTryOn?.(next, { id: item.id, title: item.title, own: o });
  };
  const visible = <T extends { id: string; price?: number; level?: number }>(list: T[]) => (onTryOn ? list : list.filter((i) => own(i).owned));
  const month = schoolToday().month;
  const season = seasonalOutfit(month);
  const world = worldForMonth(month);
  const onKey = (e: KeyboardEvent, i: number) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (i + d + TABS.length) % TABS.length;
    setTab(TABS[n].id);
    tabRefs.current[n]?.focus();
  };
  const wearing = look.outfit !== 'geen';
  const clothes = (patch: Partial<AvatarLook>) => set({ outfit: 'geen', ...patch });

  return (
    <div className="studio-panel">
      <div role="tablist" aria-label="Onderdelen van je avatar" className="studio-tabs">
        {TABS.map((t, i) => (
          <button key={t.id} ref={(el) => { tabRefs.current[i] = el; }} type="button" role="tab" id={`tab-${t.id}`} aria-controls={`paneel-${t.id}`} aria-selected={tab === t.id} tabIndex={tab === t.id ? 0 : -1}
            className="studio-tab" onClick={() => setTab(t.id)} onKeyDown={(e) => onKey(e, i)}>
            <t.icon aria-hidden size={22} /> {t.title}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`paneel-${tab}`} aria-labelledby={`tab-${tab}`} className="studio-tabpanel">
        {tab === 'gezicht' && (
          <>
            <Group title="Gezichtsvorm">{FACE_SHAPES.map((f) => <Choice key={f.id} on={look.face === f.id} label={f.title} onClick={() => set({ face: f.id })} />)}</Group>
            <Swatches title="Huidskleur" list={SKIN_TONES} value={look.skin} onPick={(i) => set({ skin: i })} />
            <Group title="Ogen">{EYE_STYLES.map((f) => <Choice key={f.id} on={look.eyes === f.id} label={f.title} onClick={() => set({ eyes: f.id })} />)}</Group>
            <Swatches title="Oogkleur" list={EYE_COLORS} value={look.eyeColor} onPick={(i) => set({ eyeColor: i })} />
            <Group title="Sproetjes">
              <Choice on={!look.freckles} label="Zonder" onClick={() => set({ freckles: false })} />
              <Choice on={!!look.freckles} label="Met sproetjes" onClick={() => set({ freckles: true })} />
            </Group>
          </>
        )}
        {tab === 'haar' && (
          <>
            <Group title="Kapsel">{HAIR_STYLES.filter((h) => !h.scarf).map((h) => <Choice key={h.id} on={look.hair === h.id} label={h.title} onClick={() => set({ hair: h.id })} />)}</Group>
            <Group title="Hoofddoek">{HAIR_STYLES.filter((h) => h.scarf).map((h) => <Choice key={h.id} on={look.hair === h.id} label={h.title} onClick={() => set({ hair: h.id })} />)}</Group>
            {isScarf(look.hair) ? (
              <Swatches title="Kleur van de hoofddoek" list={CLOTH_COLORS} value={look.scarfColor} onPick={(i) => set({ scarfColor: i })} />
            ) : (
              <>
                <Group title="Lengte">{HAIR_LENGTHS.map((h) => <Choice key={h.id} on={look.hairLength === h.id} label={h.title} onClick={() => set({ hairLength: h.id })} />)}</Group>
                <Swatches title="Haarkleur" list={HAIR_COLORS} value={look.hairColor} onPick={(i) => set({ hairColor: i })} />
              </>
            )}
          </>
        )}
        {tab === 'kleren' && (
          <>
            <fieldset className="studio-group">
              <legend className="studio-legend">Snelle looks</legend>
              <p className="w-full text-sm">Eén tik: nieuwe kleren. Je kapsel, hoofddoek en gezicht blijven.</p>
              <ul className="studio-grid" aria-label="Snelle looks">
                {LOOK_PRESETS.map((p) => {
                  const next = applyPreset(look, p);
                  return (
                    <li key={p.id}>
                      <button type="button" className="studio-item" aria-label={`Snelle look: ${p.title}`} onClick={() => onChange(next)}>
                        <span className="studio-thumb" aria-hidden><StyledFlat look={{ ...next, pet: 'geen' }} styleId="held" size={84} /></span>
                        <span className="studio-item-title">{p.title}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </fieldset>
            {wearing && (
              <div className="studio-note">
                <span>Je draagt nu een pak. Kies hieronder iets of</span>
                <button type="button" className="btn btn-soft !min-h-11" onClick={() => set({ outfit: 'geen' })}>Gewone kleren aandoen</button>
              </div>
            )}
            <Group title="Bovenstuk">{TOPS.map((t) => <Choice key={t.id} on={!wearing && look.dress === 'geen' && look.top === t.id} label={t.title} onClick={() => clothes({ top: t.id, dress: 'geen' })} />)}</Group>
            <Swatches title="Kleur bovenstuk" list={CLOTH_COLORS} value={look.topColor} onPick={(i) => clothes({ topColor: i })} />
            <Group title="Broek of rok">{BOTTOMS.map((t) => <Choice key={t.id} on={!wearing && look.dress === 'geen' && look.bottom === t.id} label={t.title} onClick={() => clothes({ bottom: t.id, dress: 'geen' })} />)}</Group>
            <Swatches title="Kleur broek of rok" list={CLOTH_COLORS} value={look.bottomColor} onPick={(i) => clothes({ bottomColor: i })} />
            <Group title="Jurk">{DRESSES.map((t) => <Choice key={t.id} on={!wearing && look.dress === t.id} label={t.title} onClick={() => clothes({ dress: t.id })} />)}</Group>
            {look.dress !== 'geen' && <Swatches title="Kleur jurk" list={CLOTH_COLORS} value={look.dressColor} onPick={(i) => clothes({ dressColor: i })} />}
            <Group title="Jas">{JACKETS.map((t) => <Choice key={t.id} on={!wearing && look.jacket === t.id} label={t.title} onClick={() => clothes({ jacket: t.id })} />)}</Group>
            {look.jacket !== 'geen' && <Swatches title="Kleur jas" list={CLOTH_COLORS} value={look.jacketColor} onPick={(i) => clothes({ jacketColor: i })} />}
            <Group title="Schoenen">{SHOES.map((t) => <Choice key={t.id} on={!wearing && look.shoes === t.id} label={t.title} onClick={() => clothes({ shoes: t.id })} />)}</Group>
            <Swatches title="Kleur schoenen" list={CLOTH_COLORS} value={look.shoeColor} onPick={(i) => clothes({ shoeColor: i })} />
            <h3 className="studio-legend mt-2">Pyjama’s</h3>
            <ul className="studio-grid">
              {OUTFITS.filter((o) => o.kind === 'pyjama').map((o) => (
                <ItemCard key={o.id} title={o.title} own={own(o)} on={look.outfit === o.id} onClick={() => pick({ ...look, outfit: look.outfit === o.id ? 'geen' : o.id }, o)}>
                  <LookArt look={{ ...look, outfit: o.id, pet: 'geen' }} framing="volledig" size={84} round={false} label="" />
                </ItemCard>
              ))}
            </ul>
          </>
        )}
        {tab === 'kostuums' && (
          <>
            <h3 className="studio-legend">Verkleedkostuums</h3>
            <ul className="studio-grid">
              {visible(OUTFITS.filter((o) => o.kind === 'kostuum')).map((o) => (
                <ItemCard key={o.id} title={o.title} own={own(o)} on={look.outfit === o.id} onClick={() => pick({ ...look, outfit: look.outfit === o.id ? 'geen' : o.id }, o)}>
                  <LookArt look={{ ...look, outfit: o.id, pet: 'geen' }} framing="volledig" size={84} round={false} label="" />
                </ItemCard>
              ))}
            </ul>
            <h3 className="studio-legend mt-4">Seizoenskleding van de maandwerelden</h3>
            {season && <p className="text-sm">Nu in <strong>{world.name}</strong>: {season.title.toLowerCase()} past perfect.</p>}
            <ul className="studio-grid">
              {OUTFITS.filter((o) => o.kind === 'seizoen').sort((a, b) => (a.id === season?.id ? -1 : b.id === season?.id ? 1 : 0)).map((o) => (
                <ItemCard key={o.id} title={`${worldForMonth(o.month ?? 0).emoji} ${o.title}`} own={own(o)} on={look.outfit === o.id} onClick={() => pick({ ...look, outfit: look.outfit === o.id ? 'geen' : o.id }, o)}>
                  <LookArt look={{ ...look, outfit: o.id, pet: 'geen' }} framing="volledig" size={84} round={false} label="" />
                </ItemCard>
              ))}
            </ul>
          </>
        )}
        {tab === 'accessoires' && (
          <>
            <p className="text-sm">Eén ding per plek. Tik nog eens om het uit te doen.</p>
            <Swatches title="Kleur van hoeden, strikken en ballon" list={CLOTH_COLORS} value={look.accColor ?? 2} onPick={(i) => set({ accColor: i })} />
            {(Object.keys(SLOT_TITLES) as AccessorySlot[]).map((slot) => {
              const list = visible(ACCESSORIES.filter((a) => a.slot === slot));
              if (!list.length) return null;
              return (
                <section key={slot} aria-label={SLOT_TITLES[slot]}>
                  <h3 className="studio-legend mt-3">{SLOT_TITLES[slot]}</h3>
                  <ul className="studio-grid">
                    {list.map((a) => (
                      <ItemCard key={a.id} title={a.title} own={own(a)} on={look.accessories.includes(a.id)} onClick={() => pick(toggleAccessory(look, a.id), a)}>
                        <LookArt look={{ ...look, accessories: [a.id], pet: 'geen' }} framing={slot === 'hand' ? 'volledig' : slot === 'rug' || slot === 'hals' ? 'buste' : 'portret'} size={84} round={false} label="" />
                      </ItemCard>
                    ))}
                  </ul>
                </section>
              );
            })}
          </>
        )}
        {tab === 'huisdieren' && (
          <>
            <ul className="studio-grid">
              <ItemCard title="Geen huisdier" own={{ owned: true }} on={look.pet === 'geen'} onClick={() => set({ pet: 'geen' })}>
                <span className="text-4xl">🚫</span>
              </ItemCard>
              {visible(PETS).map((p) => (
                <ItemCard key={p.id} title={p.title} own={own(p)} on={look.pet === p.id} onClick={() => pick({ ...look, pet: p.id }, p)}>
                  <PetArt id={p.id} size={76} />
                </ItemCard>
              ))}
            </ul>
            {look.pet !== 'geen' && (
              <label className="mt-3 grid gap-1 font-bold">
                Naam van je huisdier
                <input className="option !min-h-12 max-w-xs" maxLength={16} value={look.petName} placeholder="Bijvoorbeeld Pluisje"
                  onChange={(e) => set({ petName: cleanPetName(e.target.value) })} />
              </label>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Scherm: de kledingkast
// ---------------------------------------------------------------------------
export function Wardrobe() {
  const { child, go, balance, refreshBalance, reloadProfiles } = useApp();
  const [unlocked, setUnlocked] = useState<Set<string>>(new Set());
  const [look, setLook] = useState<AvatarLook>(() => (child && lookOf(child.avatar)) || DEFAULT_LOOK);
  const [trying, setTrying] = useState<{ look: AvatarLook; id: string; title: string; own: Ownership } | null>(null);
  const [msg, setMsg] = useState('');
  const saving = useRef<Promise<unknown>>(Promise.resolve());
  const childId = child?.id;
  useEffect(() => {
    if (childId) repo.byChild('unlocks', childId).then((u) => setUnlocked(new Set(u.map((x) => x.itemId))));
  }, [childId]);
  if (!child) return null;
  const level = levelForXp(balance.xp).level;
  const emojiAvatar = !child.avatar.look && !child.avatar.parts;

  // Volgorde bewaren: snelle tikken overschrijven elkaar niet.
  const save = (next: AvatarLook) => {
    setLook(next);
    setTrying(null);
    setMsg('');
    saving.current = saving.current
      .then(() => repo.patchProfile(child.id, (cur) => ({ avatar: { ...cur.avatar, kind: 'eigen', look: next } })))
      .then(() => reloadProfiles())
      .catch(() => setMsg('Bewaren lukte even niet. Probeer het nog eens.'));
  };

  async function buy() {
    if (!trying || trying.own.owned || !('price' in trying.own)) return;
    const res = await repo.buyAccessory(child!.id, trying.id, trying.own.price, trying.title);
    await refreshBalance();
    if (res === 'te-weinig') {
      setMsg(`Je hebt nog wat munten nodig voor ${trying.title}. Blijf oefenen, het komt eraan!`);
      return;
    }
    setUnlocked(new Set((await repo.byChild('unlocks', child!.id)).map((x) => x.itemId)));
    const t = trying;
    save(t.look);
    setMsg(res === 'gekocht' ? `${t.title} is nu van jou!` : `${t.title} had je al.`);
  }

  const [styleSel, setStyleSel] = useState<AvatarStyle | null>(() => child.avatar.style ?? null);
  const pickStyle = (st: AvatarStyle | null) => {
    setStyleSel(st);
    saving.current = saving.current
      .then(() => repo.patchProfile(child.id, (cur) => {
        const { style: _old, ...rest } = cur.avatar;
        return { avatar: st ? { ...rest, style: st } : rest };
      }))
      .then(() => reloadProfiles())
      .catch(() => setMsg('Bewaren lukte even niet. Probeer het nog eens.'));
  };

  const shown = trying?.look ?? look;
  return (
    <>
      <TopBar title="Kledingkast" onBack={() => go({ name: 'home' })} right={<span className="flex items-center gap-2 text-xl font-bold" aria-label={`${balance.coins} munten`}><Coins aria-hidden className="text-accent" /> {balance.coins}</span>} />
      <Page wide>
        <div className="studio">
          <div className="studio-left">
            <div className="wardrobe-frame">
              <div className="wardrobe-top" aria-hidden><Sparkles size={18} /> <span>{child.name}</span> <Sparkles size={18} /></div>
              <fieldset className="stijl-kies" aria-describedby="stijl-uitleg">
                <legend className="studio-legend">Stijl van je figuur <span className="stijl-nieuw">Nieuw</span></legend>
                <p id="stijl-uitleg" className="text-sm">Je kleren, kapsel en kleuren blijven hetzelfde. Je kan altijd terug.</p>
                <div className="stijl-opties">
                  {AVATAR_STYLES.map((st) => (
                    <button key={st.id} type="button" className="option stijl-optie" aria-pressed={styleSel === st.id} aria-label={st.short} onClick={() => pickStyle(st.id)}>
                      <StyledFlat look={shown} styleId={st.id} size={56} /><span>{st.short}</span>
                    </button>
                  ))}
                  <button type="button" className="option stijl-optie" aria-pressed={styleSel === null} aria-label="Klassiek" onClick={() => pickStyle(null)}>
                    <LookArt look={shown} size={56} framing="volledig" round={false} /><span>Klassiek</span>
                  </button>
                </div>
              </fieldset>
              <AvatarStage look={shown} styleId={styleSel} label={`Avatar van ${child.name}: ${describeLook(shown)}`}>
                <div role="status" className="grid gap-2">
                  {trying && (
                    <div className="studio-try">
                      <p className="font-bold">Je past nu: {trying.title}</p>
                      {'price' in trying.own ? (
                        <p className="text-sm">Vind je het leuk? Koop het met je verdiende munten. Je XP en level blijven altijd van jou.</p>
                      ) : (
                        <p className="text-sm">Dit speel je vrij vanaf level {'level' in trying.own ? trying.own.level : ''}. Je bent level {level}. Blijf oefenen!</p>
                      )}
                      <div className="flex flex-wrap gap-2">
                        {'price' in trying.own && (
                          <button type="button" className="btn !min-h-12" onClick={buy} aria-label={`${trying.title} kopen voor ${trying.own.price} munten`}>
                            <Coins aria-hidden size={18} /> Kopen voor {trying.own.price}
                          </button>
                        )}
                        <button type="button" className="btn btn-ghost !min-h-12" onClick={() => setTrying(null)}>Terug</button>
                      </div>
                    </div>
                  )}
                  {msg && <LumiSays mood="blij" size={48}>{msg}</LumiSays>}
                </div>
              </AvatarStage>
            </div>
            {emojiAvatar && <p className="text-center text-sm">Je gebruikt nu een dier-avatar. Kies iets om je eigen figuur te maken.</p>}
          </div>
          <AvatarStudio look={look} level={level} unlocked={unlocked} onChange={save}
            onTryOn={(l, item) => { setMsg(''); setTrying({ look: l, ...item }); }} />
        </div>
        <p className="mt-4 text-center text-sm">Alles is voor iedereen. Basiskleren, kapsels en hoofddoeken zijn gratis. Extra’s speel je vrij met levels of verdiende munten, nooit met echt geld.</p>
      </Page>
    </>
  );
}
