// Testpreview herontwerp (13/12): drie avatarstijlen naast elkaar, met dezelfde
// kleren, huidskleur en pose. Openbaar via ?stijlen=1. Enkel fictieve figuren,
// alles in het geheugen: niets wordt bewaard of verstuurd.
import { useState } from 'react';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { useApp } from '../../app/AppContext';
import { CLOTH_COLORS, HAIR_COLORS, SKIN_TONES, type AvatarAnimation, type AvatarLook, type HairStyle } from '../../domain/avatar';
import { AVATAR_STYLES, type AvatarStyle } from '../../components/avatar3d/styleList';
import { StyledLive, StyledShot } from '../../components/avatar3d/StyledAvatar';
import { VersionLine } from '../../components/VersionLine';
import { COMPARE_LOOK, DEMO_LABEL, VARIANTS } from '../../demo/data';
import './welcome.css';

const HAIRS: { id: HairStyle; title: string }[] = [
  { id: 'vlechten', title: 'Vlechten' }, { id: 'krullen', title: 'Krullen' }, { id: 'afro', title: 'Afro' }, { id: 'kort', title: 'Kort' },
  { id: 'paardenstaart', title: 'Paardenstaart' }, { id: 'lang', title: 'Lang' }, { id: 'hoofddoek', title: 'Hoofddoek' }
];
const SKINS = [1, 3, 5, 6, 8, 10];
const HAIR_COLS = [0, 2, 4, 5];
const TOP_COLS = [4, 0, 3, 6, 7];
const ANIMS: { id: AvatarAnimation; title: string }[] = [
  { id: 'zwaaien', title: 'Zwaaien' }, { id: 'springen', title: 'Springen' }, { id: 'dansen', title: 'Dansen' }, { id: 'juichen', title: 'Juichen' }
];

function Swatches({ label, values, hex, name, current, onPick }: { label: string; values: number[]; hex: (i: number) => string; name: (i: number) => string; current: number; onPick: (i: number) => void }) {
  return (
    <fieldset className="grid gap-2">
      <legend className="font-bold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {values.map((i) => (
          <button key={i} type="button" aria-pressed={i === current} aria-label={name(i)} title={name(i)} onClick={() => onPick(i)}
            className="h-11 w-11 rounded-full border-4" style={{ background: hex(i), borderColor: i === current ? 'var(--c-ink)' : 'white' }} />
        ))}
      </div>
    </fieldset>
  );
}

export function AvatarStyles() {
  const { go, profiles } = useApp();
  const [style, setStyle] = useState<AvatarStyle>('verhaal');
  const [look, setLook] = useState<AvatarLook>(COMPARE_LOOK);
  const [anim, setAnim] = useState<{ name: AvatarAnimation; key: number } | null>(null);
  const set = (p: Partial<AvatarLook>) => setLook((l) => ({ ...l, ...p }));

  return (
    <div className="wl" data-testid="avatarstijlen">
      <div className="wl-wrap pb-10">
        <header className="wl-top">
          <button type="button" className="btn btn-ghost" onClick={() => go({ name: profiles.length ? 'pick' : 'welcome' })}><ArrowLeft aria-hidden size={20} /> Terug</button>
          <span className="demo-badge" role="note">{DEMO_LABEL}</span>
        </header>
        <main className="grid gap-8">
          <section>
            <h1 className="display text-3xl sm:text-4xl">Welke avatar vind jij het mooist?</h1>
            <p className="mt-2 max-w-3xl">Drie nieuwe stijlen met hetzelfde figuur: dezelfde kleren, huidskleur en houding. Kijk naar het gezicht, het haar en de kleren. Je huidige avatar verandert nog niet; de kleren en keuzes van elk profiel blijven bewaard.</p>
          </section>

          <section aria-labelledby="vergelijk" className="grid gap-4">
            <h2 id="vergelijk" className="sr-only">De drie stijlen naast elkaar</h2>
            <ol className="stijl-grid">
              {AVATAR_STYLES.map((s, i) => (
                <li key={s.id} className="card grid gap-3" data-stijl={s.id}>
                  <h3 className="text-2xl font-extrabold"><span aria-hidden className="stijl-nr">{i + 1}</span> {s.title}</h3>
                  <p>{s.sub}</p>
                  <div className="flex items-end justify-center gap-1 rounded-2xl bg-[var(--c-soft)] p-2">
                    <figure className="grid justify-items-center"><StyledShot look={COMPARE_LOOK} styleId={s.id} size={170} label={`${s.title} van voren`} /><figcaption className="text-sm font-bold">Van voren</figcaption></figure>
                    <figure className="grid justify-items-center"><StyledShot look={COMPARE_LOOK} styleId={s.id} size={170} yaw={0.62} label={`${s.title} op driekwart`} /><figcaption className="text-sm font-bold">Driekwart</figcaption></figure>
                  </div>
                  <div className="flex items-center gap-3 rounded-2xl border-2 border-[var(--c-soft)] p-2" aria-label="Zo ziet het eruit op het dashboard">
                    <span className="overflow-hidden rounded-full bg-[var(--c-soft)]"><StyledShot look={COMPARE_LOOK} styleId={s.id} size={64} framing="portret" label={`${s.title} op het dashboard`} /></span>
                    <div><p className="text-sm">Op het dashboard</p><p className="text-lg font-extrabold">Hoi, Robin!</p></div>
                  </div>
                  <ul className="flex flex-wrap justify-center gap-1" aria-label={`Andere kinderen in de stijl ${s.title}`}>
                    {VARIANTS.map((v) => <li key={v.name}><StyledShot look={v.look} styleId={s.id} size={84} label={`${v.name} (${s.title})`} /></li>)}
                  </ul>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="probeer" className="card grid gap-5">
            <h2 id="probeer" className="flex items-center gap-2 text-2xl font-extrabold"><Sparkles aria-hidden /> Probeer zelf</h2>
            <div className="demo-choices" role="group" aria-label="Stijl">
              {AVATAR_STYLES.map((s, i) => <button key={s.id} type="button" className="btn btn-soft" aria-pressed={style === s.id} onClick={() => setStyle(s.id)}>{i + 1}. {s.title}</button>)}
            </div>
            <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <div className="grid gap-3">
                <div className="h-[380px] rounded-3xl bg-gradient-to-b from-[#fff8ef] to-[var(--c-soft)]"><StyledLive look={look} styleId={style} animation={anim} label={`Jouw figuur in de stijl ${AVATAR_STYLES.find((x) => x.id === style)!.title}`} /></div>
                <p className="text-center text-sm">Sleep om te draaien</p>
                <div className="flex flex-wrap justify-center gap-2">
                  {ANIMS.map((a) => <button key={a.id} type="button" className="btn btn-soft" onClick={() => setAnim({ name: a.id, key: Date.now() })}>{a.title}</button>)}
                </div>
              </div>
              <div className="grid content-start gap-4">
                <Swatches label="Huidskleur" values={SKINS} current={look.skin} hex={(i) => SKIN_TONES[i].hex} name={(i) => SKIN_TONES[i].name} onPick={(i) => set({ skin: i })} />
                <fieldset className="grid gap-2">
                  <legend className="font-bold">Kapsel</legend>
                  <div className="flex flex-wrap gap-2">
                    {HAIRS.map((h) => <button key={h.id} type="button" className="btn btn-soft" aria-pressed={look.hair === h.id} onClick={() => set({ hair: h.id })}>{h.title}</button>)}
                  </div>
                </fieldset>
                <Swatches label="Haarkleur" values={HAIR_COLS} current={look.hairColor} hex={(i) => HAIR_COLORS[i].hex} name={(i) => HAIR_COLORS[i].name} onPick={(i) => set({ hairColor: i })} />
                <Swatches label="Kleur van de trui" values={TOP_COLS} current={look.topColor} hex={(i) => CLOTH_COLORS[i].hex} name={(i) => CLOTH_COLORS[i].name} onPick={(i) => set({ topColor: i })} />
              </div>
            </div>
          </section>
        </main>
        <footer className="wl-foot"><VersionLine className="mt-1" /></footer>
      </div>
    </div>
  );
}
