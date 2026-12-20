// Oudertab "Persoonlijke leerondersteuning" (Deel 4, punt 5). Per kind, zonder
// diagnose, alles standaard uit. Bewaard in het profiel (back-up en gezinssync),
// nooit naar een AI-dienst. Nergens een label zoals "dyslexie" bij het kind.
import { useEffect, useState, type ReactNode } from 'react';
import * as repo from '../../db/repo';
import { useApp } from '../../app/AppContext';
import type { ChildProfile } from '../../domain/types';
import {
  BACKGROUND_COLORS, BACKGROUNDS, contrast, defaultSupport, INPUT_METHODS, READING_INK, SIZE_PCT,
  sanitizeSupport, type InputMethod, type SupportSettings as Settings
} from '../../domain/support';
import { ReadableText } from '../../support/ReadableText';
import { BG_LABEL, ReadingControls, Toggle } from './ReadingControls';
import { VoicePicker } from './VoicePicker';
import type { A11ySettings } from '../../domain/types';

const INPUT_LABEL: Record<InputMethod, string> = { toetsenbord: 'Toetsenbord', touch: 'Tikken (aanraakscherm)', pen: 'Pen of S Pen', spraak: 'Spreken', handmatig: 'Op papier, ouder kijkt na' };
export const SAMPLE_TEXT = 'Lies neemt haar boterham mee naar school. Op de speelplaats ziet ze een egel.\n\nDe juf zegt: "Kijk goed, maar raak hem niet aan."';

function Group({ title, intro, children, id }: { title: string; intro?: string; children: ReactNode; id: string }) {
  return (
    <section className="card grid gap-3" aria-labelledby={id}>
      <h3 id={id} className="text-xl font-bold">{title}</h3>
      {intro && <p className="text-sm">{intro}</p>}
      {children}
    </section>
  );
}

/** Voorbeeld met en zonder ondersteuning, naast elkaar. */
export function SupportPreview({ s }: { s: Settings }) {
  const bg = s.reading.background === 'standaard' ? undefined : BACKGROUND_COLORS[s.reading.background];
  return (
    <div className="grid gap-3 md:grid-cols-2" data-testid="voorbeeld-ondersteuning">
      <figure className="grid gap-2 rounded-2xl border-2 p-3">
        <figcaption className="text-sm font-bold">Zonder ondersteuning</figcaption>
        <ReadableText text={SAMPLE_TEXT} settings={defaultSupport()} className="text-lg" />
      </figure>
      <figure className="grid gap-2 rounded-2xl border-2 p-3" style={bg ? { background: bg, color: READING_INK } : undefined}>
        <figcaption className="text-sm font-bold">Met deze instellingen</figcaption>
        <div style={{ fontSize: `${(1.125 * SIZE_PCT[s.reading.size]) / 100}rem` }}><ReadableText text={SAMPLE_TEXT} settings={s} /></div>
      </figure>
    </div>
  );
}

export function SupportSettings({ child }: { child: ChildProfile }) {
  const { reloadProfiles, route, go } = useApp();
  const [s, setS] = useState<Settings>(() => sanitizeSupport(child.support));
  const [reduced, setReduced] = useState(!!child.a11y.reducedMotion);
  const [a11y, setA11y] = useState<A11ySettings>(child.a11y);
  const [saved, setSaved] = useState<'nee' | 'bezig' | 'ja'>('nee');
  useEffect(() => { setS(sanitizeSupport(child.support)); setReduced(!!child.a11y.reducedMotion); setA11y(child.a11y); setSaved('nee'); }, [child.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Bewaart meteen bij elke wijziging (zoals de andere schakelaars in de app).
  async function persist(next: Settings, nextReduced = reduced) {
    setS(next);
    setReduced(nextReduced);
    setSaved('bezig');
    await repo.patchProfile(child.id, (p) => ({ support: sanitizeSupport(next), a11y: { ...p.a11y, reducedMotion: nextReduced } }));
    await reloadProfiles();
    setSaved('ja');
  }
  async function persistA11y(patch: Partial<A11ySettings>) {
    const next = { ...a11y, ...patch };
    setA11y(next);
    setSaved('bezig');
    await repo.patchProfile(child.id, (p) => ({ a11y: { ...p.a11y, ...patch } }));
    await reloadProfiles();
    setSaved('ja');
  }
  const set = <K extends keyof Settings>(k: K, patch: Partial<Settings[K]>) => persist({ ...s, [k]: { ...(s[k] as object), ...patch } } as Settings);

  return (
    <div className="grid gap-4" data-testid="leerondersteuning">
      <section className="card grid gap-2">
        <h2 className="display text-2xl">Persoonlijke leerondersteuning voor {child.name}</h2>
        <p>Zet enkel aan wat {child.name} helpt. Een diagnose is niet nodig, en de app stelt er ook geen. Alles staat standaard uit en geldt enkel voor dit profiel.</p>
        <p className="rounded-2xl bg-soft p-3 text-sm">
          Eerlijk gezegd: dit zijn hulpmiddelen, geen behandeling. De app vervangt geen school, leerkracht, CLB of logopedist.
          Lettertypes en achtergrondkleuren helpen sommige kinderen, maar werken niet voor iedereen; probeer samen wat prettig leest.
        </p>
        <p className="text-sm">Privacy: deze keuzes worden bewaard op dit toestel, in je back-up en (als je toestellen koppelde) in jullie afgeschermde gezinsruimte. Ze gaan nooit naar de AI-coach.</p>
        {route.name !== 'leesinstellingen' && (
          <button type="button" className="btn btn-soft justify-self-start" onClick={() => go({ name: 'leesinstellingen', childId: child.id })}>Leesinstellingen van {child.name} op een apart scherm</button>
        )}
        <p className="text-sm" aria-live="polite">{saved === 'bezig' ? 'Bewaren…' : saved === 'ja' ? 'Bewaard.' : ''}</p>
      </section>

      <Group id="ls-lezen" title="Lezen" intro="Geldt in de hele app: lessen, begrijpend lezen, huiswerkcoach en toetsvoorbereiding. Arabisch schrift blijft altijd in het gewone Arabische lettertype.">
        <ReadingControls r={s.reading} set={(patch) => set('reading', patch)} />
        <SupportPreview s={s} />
      </Group>

      <Group id="ls-voorlezen" title="Voorlezen en stem" intro="Teksten voor het kind kunnen voorgelezen worden met de stem van dit toestel. Tijdens het voorlezen licht het woord op; geeft de stem geen woordsignalen, dan volgt de markering een geschat tempo.">
        <Toggle label="Voorleesknop bij elke vraag" hint="Een luidsprekerknop naast elke vraag en opdracht." checked={!!a11y.readAloud} onChange={(readAloud) => void persistA11y({ readAloud })} />
        <VoicePicker value={s.reading.voiceURI} rate={s.reading.rate} onChange={(voiceURI) => persist({ ...s, reading: { ...s.reading, voiceURI } })} />
      </Group>

      <Group id="ls-opdrachten" title="Opdrachten en scherm">
        <Toggle label="Korte opdrachten" hint="Eerst één korte zin. De rest van de uitleg staat achter de knop 'Meer uitleg'." checked={s.focus.shortInstructions} onChange={(shortInstructions) => set('focus', { shortInstructions })} />
        <Toggle label="Visuele steun" hint="Prenten en rekenhulp staan meteen open in de oefensessies; pictogrammen zijn groter." checked={s.focus.visualSupport} onChange={(visualSupport) => set('focus', { visualSupport })} />
        <Toggle label="Hoog contrast" hint="Zwarte tekst op wit, dikke randen, geen versiering." checked={!!a11y.highContrast} onChange={(highContrast) => void persistA11y({ highContrast })} />
        <Toggle label="Geen tijdsgrens in oefensessies" hint="Er staat nergens een verplichte klok in de app. Met deze keuze stopt ook de dagelijkse oefensessie niet na de gekozen tijd, enkel na de oefeningen." checked={s.comfort.noTimers} onChange={(noTimers) => set('comfort', { noTimers })} />
      </Group>

      <Group id="ls-rekenen" title="Rekenen" intro="Extra prenten bij rekenvragen. Ze tonen nooit het antwoord. Een getal in woorden met een schrijffout (zoals 'drieentwintich') telt altijd als juist als het getal klopt.">
        <Toggle label="Getallenlijn" checked={s.math.numberLine} onChange={(numberLine) => set('math', { numberLine })} />
        <Toggle label="Blokjes (tientallen en eenheden)" checked={s.math.blocks} onChange={(blocks) => set('math', { blocks })} />
        <Toggle label="Tafels als groepjes" checked={s.math.timesTables} onChange={(timesTables) => set('math', { timesTables })} />
        <Toggle label="Breuken als cirkel" checked={s.math.fractions} onChange={(fractions) => set('math', { fractions })} />
        <Toggle label="Klokhulp" checked={s.math.clock} onChange={(clock) => set('math', { clock })} />
        <Toggle label="Geldkaart (munten)" checked={s.math.money} onChange={(money) => set('math', { money })} />
        <Toggle label="Stap voor stap" hint="De kleine stappen staan meteen open. Dat telt niet als gevraagde hulp." checked={s.math.stepByStep} onChange={(stepByStep) => set('math', { stepByStep })} />
      </Group>

      <Group id="ls-concentratie" title="Concentratie">
        <Toggle label="Focusmodus: één opdracht tegelijk" hint="De hulpknoppen zitten achter één knop 'Ik wil hulp'." checked={s.focus.oneAtATime} onChange={(oneAtATime) => set('focus', { oneAtATime })} />
        <Toggle label="Minder afleiding" hint="Geen achtergrondpatronen en versieringen." checked={s.focus.lessDistraction} onChange={(lessDistraction) => set('focus', { lessDistraction })} />
        <Toggle label="Korte oefeningen" hint="Lessen starten in de rustige stand (4 vragen)." checked={s.focus.shortExercises} onChange={(shortExercises) => set('focus', { shortExercises })} />
        <Toggle label="Bewegingspauzes" hint="Na elke 3 vragen een korte beweegopdracht. Overslaan mag." checked={s.focus.movementBreaks} onChange={(movementBreaks) => set('focus', { movementBreaks })} />
      </Group>

      <Group id="ls-prikkels" title="Prikkels">
        <Toggle label="Rustig scherm" hint="Geen animaties, patronen of versieringen." checked={s.sensory.calmScreen} onChange={(calmScreen) => set('sensory', { calmScreen })} />
        <Toggle label="Minder animaties" hint="Dezelfde instelling als 'Minder bewegingen' bij het profiel." checked={reduced} onChange={(v) => void persist(s, v)} />
        <Toggle label="Geluidjes uit" hint="Geen geluidjes op de avonturenkaart. Voorlezen blijft mogelijk." checked={s.sensory.soundOff} onChange={(soundOff) => set('sensory', { soundOff })} />
        <Toggle label="2D in plaats van 3D" hint="Kaart en avatar in 2D op dit toestel (minder beweging en prikkels)." checked={s.sensory.prefer2D} onChange={(prefer2D) => set('sensory', { prefer2D })} />
      </Group>

      <Group id="ls-schrijven" title="Schrijven" intro="Welke manier van antwoorden verkiest dit kind? De bovenste keuze komt eerst.">
        <ol className="grid gap-2">
          {s.writing.inputOrder.map((m, k) => (
            <li key={m} className="flex flex-wrap items-center gap-2">
              <span className="w-6 font-bold">{k + 1}.</span>
              <span className="flex-1">{INPUT_LABEL[m]}</span>
              <button type="button" className="btn btn-soft !min-h-11" aria-label={`${INPUT_LABEL[m]} hoger`} disabled={k === 0} onClick={() => {
                const o = [...s.writing.inputOrder]; [o[k - 1], o[k]] = [o[k], o[k - 1]]; set('writing', { inputOrder: o });
              }}>↑</button>
              <button type="button" className="btn btn-soft !min-h-11" aria-label={`${INPUT_LABEL[m]} lager`} disabled={k === INPUT_METHODS.length - 1} onClick={() => {
                const o = [...s.writing.inputOrder]; [o[k + 1], o[k]] = [o[k], o[k + 1]]; set('writing', { inputOrder: o });
              }}>↓</button>
            </li>
          ))}
        </ol>
        <p className="text-sm">Handschrift en spraak worden nooit automatisch fout gerekend: bij twijfel kijkt een ouder na.</p>
      </Group>

      <Group id="ls-comfort" title="Vermoeidheid en spanning">
        <Toggle label="Pauzeknop: later verder" hint="In een les kan het kind stoppen en later verdergaan waar het was." checked={s.comfort.pauseButton} onChange={(pauseButton) => set('comfort', { pauseButton })} />
        <Toggle label="Enkel positieve feedback" hint="Geen teller met resterende pogingen, enkel bemoediging." checked={s.comfort.positiveFeedback} onChange={(positiveFeedback) => set('comfort', { positiveFeedback })} />
      </Group>

      <section className="card grid gap-2">
        <h3 className="text-xl font-bold">Gebruikte ondersteuning</h3>
        <p className="text-sm">Bij elke vraag onthoudt de app welke hulp gebruikt werd (bv. voorgelezen of lettergrepen). Dat is enkel ter info: XP, munten en juist of fout veranderen er nooit door.</p>
        <button type="button" className="btn btn-soft justify-self-start" onClick={() => persist(defaultSupport())}>Alles terug uit</button>
      </section>
      <p className="sr-only">Contrast van de leesachtergronden: {BACKGROUNDS.filter((b) => b !== 'standaard').map((b) => `${BG_LABEL[b]} ${contrast(READING_INK, BACKGROUND_COLORS[b as Exclude<typeof b, 'standaard'>]).toFixed(1)}:1`).join(', ')}</p>
    </div>
  );
}

export default SupportSettings;
