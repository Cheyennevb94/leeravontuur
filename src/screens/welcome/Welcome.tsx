// Openbare welkomstpagina (Inclusief 8/12, punt 9). Apart geladen (lazy):
// zit niet in de hoofdbundel. Leest en schrijft niets: geen IndexedDB, geen
// cloud, geen tracking. Nieuwe bezoekers zien deze pagina eerst (zie
// src/app/welcome.ts); bestaande gebruikers via "Over Mijn Leeravontuur".
import {
  ArrowRight, BookOpen, Calculator, Glasses, Shirt, Camera, Check, Download, FileText, Gamepad2, GraduationCap, HeartHandshake, Languages,
  LogIn, Map as MapIcon, PlayCircle, ShieldCheck, Sparkles, UserPlus, Users, Wallet
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useApp } from '../../app/AppContext';
import { Lumi } from '../../components/art/Lumi';
import { LookArt } from '../../components/art/AvatarArt';
import { VersionLine } from '../../components/VersionLine';
import { MONTH_WORLDS } from '../../domain/worlds';
import { MONTHS, SCHOOL_MONTH_ORDER } from '../../domain/schoolCalendar';
import { syllables } from '../../literacy/syllables';
import { DEMO_LOOKS } from '../../demo/data';
import './welcome.css';

const GRADES: { g: number; text: string }[] = [
  { g: 1, text: 'Letters en klanken, tellen en splitsen tot 20.' },
  { g: 2, text: 'Vlot lezen, rekenen tot 100, de klok en de eerste tafels.' },
  { g: 3, text: 'Alle tafels, spelling (ei/ij, au/ou) en begrijpend lezen.' },
  { g: 4, text: 'Grote getallen, breuken, woordenschat en langere teksten.' },
  { g: 5, text: 'Kommagetallen, meten, werkwoordspelling en studeren.' },
  { g: 6, text: 'Procenten, verhoudingen en herhalen voor het einde van de basisschool.' }
];

function Feature({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="wl-feature">
      {icon}
      <div>
        <h3>{title}</h3>
        <p>{children}</p>
      </div>
    </div>
  );
}

function Point({ children }: { children: ReactNode }) {
  return <li><Check aria-hidden size={20} /><span>{children}</span></li>;
}

export function Welcome() {
  const { go, profiles } = useApp();
  const known = profiles.length > 0;
  const tryDemo = () => go({ name: 'demo' });
  const create = () => go({ name: 'onboarding' });
  const signIn = () => go({ name: 'gsmOuder' });

  // Herontwerp 13/12: één duidelijke hoofdknop; profiel aanmaken en aanmelden als kleinere links.
  const ctas = (
    <div className="grid gap-3">
      <button type="button" className="btn wl-hero-cta justify-self-start" onClick={tryDemo}><PlayCircle aria-hidden size={26} /> Probeer zonder account</button>
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-base">
        <button type="button" className="wl-link" onClick={create}><UserPlus aria-hidden size={18} /> Profiel aanmaken</button>
        <button type="button" className="wl-link" onClick={signIn}><LogIn aria-hidden size={18} /> Aanmelden als ouder</button>
      </p>
    </div>
  );

  return (
    <div className="wl">
      <div className="wl-wrap">
        <header className="wl-top">
          <span className="wl-brand"><img src="/icon.svg" alt="" width={40} height={40} /> Mijn Leeravontuur</span>
          {!known && <button type="button" className="btn btn-ghost" onClick={signIn}><LogIn aria-hidden size={20} /> Aanmelden</button>}
        </header>

        {known && (
          <section className="wl-back-card" aria-labelledby="wl-terug" data-testid="welkom-terug">
            <div>
              <h2 id="wl-terug" className="text-xl font-extrabold">Welkom terug!</h2>
              <p>Op dit toestel {profiles.length === 1 ? 'staat al een profiel' : `staan al ${profiles.length} profielen`}. Je voortgang is veilig bewaard.</p>
            </div>
            <button type="button" className="btn" onClick={() => go({ name: 'pick' })}>Verder naar mijn profiel <ArrowRight aria-hidden size={20} /></button>
          </section>
        )}

        <main>
          <section className="wl-hero" aria-labelledby="wl-titel">
            <div>
              <h1 id="wl-titel" className="display">Mijn Leeravontuur</h1>
              <p className="wl-slogan">Samen leren, spelen en groeien!</p>
              <p className="wl-lead">
                Een warme leerapp voor kinderen van het 1ste tot het 6de leerjaar, gemaakt voor het Vlaamse onderwijs.
                Korte lessen, eigen avonturenwerelden, hulp bij huiswerk en lezen, en de ouder houdt het overzicht.
              </p>
              {ctas}
              <p className="mt-3 text-sm">Twee minuten, zonder naam of e-mailadres. De demo bewaart niets.</p>
            </div>
            <div className="wl-island" aria-hidden>
              <p className="wl-bubble">Hoi! Ik ben Lumi. Kom je mee op avontuur?</p>
              <div className="wl-island-row">
                <LookArt look={DEMO_LOOKS[0].look} size={104} framing="volledig" round={false} />
                <Lumi mood="zwaait" size={150} />
                <LookArt look={DEMO_LOOKS[1].look} size={104} framing="volledig" round={false} />
                <LookArt look={DEMO_LOOKS[2].look} size={96} framing="volledig" round={false} />
              </div>
            </div>
          </section>

          <section className="wl-section" aria-labelledby="wl-nu">
            <h2 id="wl-nu">Dit kun je nu meteen proberen</h2>
            <p>De demo zonder account heeft drie korte stappen. Alles is verzonnen en blijft niet bewaard.</p>
            <div className="wl-features">
              <Feature icon={<Glasses aria-hidden />} title="Lezen met Leeshulp">Een kort verhaal met grotere letters, meer ruimte, een leesliniaal en voorlezen met pauze. Eén vraag tegelijk.</Feature>
              <Feature icon={<Calculator aria-hidden />} title="Rekenen met groepjes">Lumi toont eerst een voorbeeld en stelt dan één maaltafelvraag met zichtbare groepjes.</Feature>
              <Feature icon={<Shirt aria-hidden />} title="Maak je figuur">Kies een stijl, een kapsel en een huidskleur voor je avatar.</Feature>
            </div>
            <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
              <button type="button" className="wl-link" onClick={() => go({ name: 'demoMenu' })}>Meer voorbeelden (spelletje, spelling, ouderoverzicht …)</button>
              <button type="button" className="wl-link" onClick={() => go({ name: 'stijlen' })}>Nieuwe avatarstijlen vergelijken</button>
            </p>
          </section>

          <section className="wl-section" aria-labelledby="wl-werelden">
            <h2 id="wl-werelden">Elke maand een nieuwe wereld</h2>
            <p>De avonturenkaart volgt het Vlaamse schooljaar. Van het magische leerbos in september tot het zomerse schateiland: elke week is een steen op het pad.</p>
            <div className="wl-path" tabIndex={0} role="region" aria-label="Werelden: schuif opzij om alles te zien">
              <ol aria-label="De twaalf werelden van het schooljaar">
                {SCHOOL_MONTH_ORDER.map((m) => {
                  const w = MONTH_WORLDS.find((x) => x.month === m)!;
                  return (
                    <li key={w.id} className="wl-world">
                      <span aria-hidden style={{ background: w.sky }}>{w.emoji}</span>
                      <span className="block">{w.name}</span>
                      <span className="block font-normal">{MONTHS[m]}</span>
                    </li>
                  );
                })}
              </ol>
            </div>
          </section>

          <section className="wl-section" aria-labelledby="wl-voorbeelden">
            <h2 id="wl-voorbeelden">Zo ziet oefenen eruit</h2>
            <p>Korte opdrachten, één vraag tegelijk, met prenten en voorlezen. Fouten zijn er om van te leren.</p>
            <div className="wl-examples">
              <div className="wl-example">
                <h3>Rekenen</h3>
                <p className="wl-q">3 × 4 = ?</p>
                <p aria-hidden className="wl-apples"><span>🍎🍎🍎🍎</span><span>🍎🍎🍎🍎</span><span>🍎🍎🍎🍎</span></p>
                <p className="mt-1">Drie groepjes van vier appels.</p>
              </div>
              <div className="wl-example">
                <h3>Lezen</h3>
                <p className="wl-q" aria-label="boterham in lettergrepen: bo, ter, ham">
                  {syllables('boterham').map((p, i) => <span key={i} className={i % 2 ? 'syl-b' : 'syl-a'}>{p}{i < 2 ? '·' : ''}</span>)}
                </p>
                <p>Lettergrepen in kleur helpen bij het lezen van lange woorden.</p>
              </div>
              <div className="wl-example">
                <h3>Spelling</h3>
                <p className="wl-q">De tr…n rijdt.</p>
                <p>ei of ij? Met een tip na elke keuze.</p>
              </div>
              <div className="wl-example">
                <h3>Spelletjes</h3>
                <p className="wl-q" aria-hidden>🎈 🚂 🧩</p>
                <p>Ballonnen, de klankentrein en puzzels: leren door te spelen, zonder tijdsdruk.</p>
              </div>
            </div>
          </section>

          <section className="wl-section" aria-labelledby="wl-leerjaren">
            <h2 id="wl-leerjaren">Voor het 1ste tot het 6de leerjaar</h2>
            <ul className="wl-examples">
              {GRADES.map((x) => (
                <li key={x.g} className="wl-example">
                  <h3>{x.g === 1 ? '1ste' : `${x.g}de`} leerjaar</h3>
                  <p className="mt-1">{x.text}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className="wl-section" aria-labelledby="wl-wat">
            <h2 id="wl-wat">Met een gratis profiel</h2>
            <p>Een ouder maakt het profiel aan op dit toestel. Daarna kan je kind dit allemaal gebruiken.</p>
            <div className="wl-features">
              <Feature icon={<MapIcon aria-hidden />} title="Leertrajecten">Volg het schooljaar week per week, of start bij een eigen startweek en werk op eigen tempo. Herhaling komt vanzelf terug.</Feature>
              <Feature icon={<BookOpen aria-hidden />} title="Leesondersteuning">Mijn Leeravontuur ondersteunt kinderen met leesmoeilijkheden zoals dyslexie: grotere letters, meer ruimte, rustige kleuren, een leesliniaal, lettergrepen en voorlezen. De app vervangt geen school of logopedist.</Feature>
              <Feature icon={<HeartHandshake aria-hidden />} title="Andere leerbehoeften">Hulp bij rekenen met prenten en stappen, beweegpauzes, rustige schermen en geen tijdsdruk. De ouder kiest wat helpt, zonder diagnose.</Feature>
              <Feature icon={<Camera aria-hidden />} title="Huiswerkcoach">Neem een foto van het huiswerk. Lumi helpt stap voor stap, zonder het antwoord voor te zeggen. Werkt op de tablet zelf.</Feature>
              <Feature icon={<FileText aria-hidden />} title="Rapportanalyse">De ouder vult het rapport in en krijgt een rustig overzicht met oefentips. Niets wordt bewaard zonder bevestiging.</Feature>
              <Feature icon={<Gamepad2 aria-hidden />} title="Educatieve spelletjes">Spelletjes bij elke wereld. Je verdient sterren en munten met inzet, nooit met echt geld.</Feature>
              <Feature icon={<Languages aria-hidden />} title="Frans en Arabisch">Frans vanaf het 3de leerjaar. Arabisch is er enkel als een ouder het aanzet, en religieuze inhoud wordt eerst door een bevoegde leerkracht nagekeken.</Feature>
              <Feature icon={<Users aria-hidden />} title="Ouderbeheer">Profielen, pincode, weekplanning, voortgang en afdrukbare werkboeken. Meerdere kinderen en toestellen in één gezin.</Feature>
              <Feature icon={<Download aria-hidden />} title="Installeren">Werkt in de browser en als app op Android, Samsung-tablets, iPhone, iPad en Windows, ook zonder internet.</Feature>
              <Feature icon={<GraduationCap aria-hidden />} title="Gemaakt met zorg">Uitleg in eenvoudig Vlaams Nederlands, één vraag tegelijk en altijd positieve feedback.</Feature>
            </div>
          </section>

          <section className="wl-section" aria-labelledby="wl-vertrouwen">
            <h2 id="wl-vertrouwen">Privacy en kosten</h2>
            <div className="wl-trust">
              <div>
                <h3 className="flex items-center gap-2 text-xl font-bold"><ShieldCheck aria-hidden /> Privacy</h3>
                <ul>
                  <Point>Lokaal eerst: alles blijft op dit toestel.</Point>
                  <Point>Synchroniseren tussen toestellen is optioneel en enkel na koppelen door de ouder.</Point>
                  <Point>De AI-coach staat standaard uit. Een ouder kiest zelf of hij aan gaat.</Point>
                  <Point>Geen tracking, geen advertenties, geen ranglijsten en geen aankopen.</Point>
                </ul>
              </div>
              <div>
                <h3 className="flex items-center gap-2 text-xl font-bold"><Wallet aria-hidden /> Kosten</h3>
                <ul>
                  <Point>Mijn Leeravontuur is gratis.</Point>
                  <Point>De AI-coach is optioneel en staat standaard uit (budget € 0).</Point>
                  <Point>Kiest een ouder voor de AI-coach, dan is het maximum € 2 per maand per gezin.</Point>
                  <Point>Geen abonnement en geen aankopen in de app.</Point>
                </ul>
              </div>
            </div>
          </section>

          <section className="wl-end" aria-labelledby="wl-start">
            <Sparkles aria-hidden className="mx-auto" size={36} />
            <h2 id="wl-start" className="display text-3xl">Klaar om te beginnen?</h2>
            <p className="mx-auto mt-2 max-w-xl">Probeer eerst de demo met fictieve voorbeelden, of maak meteen een profiel aan.</p>
            <div className="mt-4 flex justify-center"><button type="button" className="btn wl-hero-cta" onClick={tryDemo}><PlayCircle aria-hidden size={26} /> Probeer zonder account</button></div>
          </section>
        </main>

        <footer className="wl-foot">
          <p>Mijn Leeravontuur · lokaal eerst · geen tracking, geen advertenties</p>
          <VersionLine className="mt-1" />
        </footer>
      </div>
    </div>
  );
}
