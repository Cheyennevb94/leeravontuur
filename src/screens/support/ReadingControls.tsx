// Lees-instellingen (lettertype, grootte, afstand, achtergrond, focus, voorlezen, ...).
// Gebruikt in de oudertab "Persoonlijke leerondersteuning" en door het kind zelf.
import { BACKGROUND_COLORS, BACKGROUNDS, FOCUS_MODES, FONTS, RATE_MAX, RATE_MIN, type ReadingSupport } from '../../domain/support';
import { rateLabel } from '../../speech/tts';

export const FONT_LABEL: Record<ReadingSupport['font'], string> = { standaard: 'Standaard (Atkinson Hyperlegible)', arial: 'Arial', verdana: 'Verdana', opendyslexic: 'OpenDyslexic' };
export const BG_LABEL: Record<ReadingSupport['background'], string> = { standaard: 'Kleur van de wereld', creme: 'Crème', geel: 'Lichtgeel', blauw: 'Lichtblauw', groen: 'Lichtgroen', grijs: 'Lichtgrijs' };
export const FOCUS_LABEL: Record<ReadingSupport['focus'], string> = { uit: 'Uit', woord: 'Eén woord', zin: 'Eén zin', regel: 'Eén regel', alinea: 'Eén alinea' };
const STEP_LABEL = ['Gewoon', 'Iets meer', 'Veel meer'];
const SIZE_LABEL = ['Gewoon', 'Groter', 'Nog groter', 'Heel groot'];


export function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-start gap-3">
      <input type="checkbox" className="mt-1 h-6 w-6 shrink-0" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}{hint && <span className="block text-sm opacity-80">{hint}</span>}</span>
    </label>
  );
}

export function Choice<T extends string | number>({ label, value, options, onChange, name }: { label: string; value: T; options: { v: T; l: string }[]; onChange: (v: T) => void; name: string }) {
  return (
    <fieldset className="grid gap-2">
      <legend className="font-bold">{label}</legend>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button key={String(o.v)} type="button" role="radio" aria-checked={value === o.v} name={name} className={`btn ${value === o.v ? '' : 'btn-soft'} !min-h-11`} onClick={() => onChange(o.v)}>{o.l}</button>
        ))}
      </div>
    </fieldset>
  );
}

/** Lees-instellingen; ook bruikbaar voor het kind zelf (ChildPages). */
export function ReadingControls({ r, set, compact = false }: { r: ReadingSupport; set: (patch: Partial<ReadingSupport>) => void; compact?: boolean }) {
  return (
    <div className="grid gap-4">
      <Choice name="font" label="Lettertype" value={r.font} options={FONTS.map((f) => ({ v: f, l: FONT_LABEL[f] }))} onChange={(font) => set({ font })} />
      <Choice name="size" label="Lettergrootte" value={r.size} options={SIZE_LABEL.map((l, v) => ({ v: v as ReadingSupport['size'], l }))} onChange={(size) => set({ size })} />
      <Choice name="letter" label="Ruimte tussen letters" value={r.letterSpacing} options={STEP_LABEL.map((l, v) => ({ v: v as 0 | 1 | 2, l }))} onChange={(letterSpacing) => set({ letterSpacing })} />
      <Choice name="word" label="Ruimte tussen woorden" value={r.wordSpacing} options={STEP_LABEL.map((l, v) => ({ v: v as 0 | 1 | 2, l }))} onChange={(wordSpacing) => set({ wordSpacing })} />
      <Choice name="line" label="Ruimte tussen regels" value={r.lineHeight} options={STEP_LABEL.map((l, v) => ({ v: v as 0 | 1 | 2, l }))} onChange={(lineHeight) => set({ lineHeight })} />
      <fieldset className="grid gap-2">
        <legend className="font-bold">Achtergrond om op te lezen</legend>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Achtergrond om op te lezen">
          {BACKGROUNDS.map((b) => (
            <button key={b} type="button" role="radio" aria-checked={r.background === b} className={`btn ${r.background === b ? '' : 'btn-soft'} !min-h-11`} onClick={() => set({ background: b })}>
              {b !== 'standaard' && <span aria-hidden className="inline-block h-5 w-5 rounded-full border" style={{ background: BACKGROUND_COLORS[b] }} />}
              {BG_LABEL[b]}
            </button>
          ))}
        </div>
        {!compact && <p className="text-sm">Alle achtergronden hebben donkere tekst met voldoende contrast (minstens 4,5:1). Bij donkere modus of hoog contrast blijft de kleur van die stand.</p>}
      </fieldset>
      <Choice name="focus" label="Focus bij lezen" value={r.focus} options={FOCUS_MODES.map((f) => ({ v: f, l: FOCUS_LABEL[f] }))} onChange={(focus) => set({ focus })} />
      <Toggle label="Leesliniaal" hint="Een balk die met je vinger of muis meegaat. Wegklikken kan altijd." checked={r.ruler} onChange={(ruler) => set({ ruler })} />
      <Toggle label="Voorlezen met markering" hint="Knoppen om voor te lezen, te pauzeren, te stoppen en te herhalen. De zin die voorgelezen wordt, licht op (en het woord, als de stem dat toelaat)." checked={r.readAloud} onChange={(readAloud) => set({ readAloud })} />
      <label className="grid gap-1">
        <span className="font-bold">Voorleessnelheid: {rateLabel(r.rate)}</span>
        <input type="range" min={RATE_MIN} max={RATE_MAX} step={0.05} value={r.rate} onChange={(e) => set({ rate: Number(e.target.value) })} aria-label="Voorleessnelheid" />
      </label>
      <Toggle label="Lettergrepen tonen" hint="bo·ter·ham. Automatisch berekend: bij samenstellingen kan het eens afwijken." checked={r.syllables} onChange={(syllables) => set({ syllables })} />
      <Toggle label="Klankgroepen tonen" hint="De klinkers (aa, ie, ui, ...) worden onderlijnd." checked={r.soundGroups} onChange={(soundGroups) => set({ soundGroups })} />
      <Toggle label="Moeilijke woorden aantikken" hint="Tik op een woord: de app zegt het en geeft een korte uitleg als die bekend is." checked={r.tapWords} onChange={(tapWords) => set({ tapWords })} />
    </div>
  );
}

