// Demo zonder account (Inclusief 8/12, punten 10 en 11).
// Veiligheid: alles leeft in React-state (geheugen). Deze module en alles wat
// ze importeert gebruikt GEEN repo/IndexedDB, GEEN src/ai/cloud.ts (Supabase),
// geen uploads en geen tracking. Bij het sluiten is alles weg.
import { useState } from 'react';
import {
  ArrowLeft, BarChart3, Calculator, Camera, Gamepad2, Glasses, Languages, Map as MapIcon, MessageCircle, PenLine, Shirt, UserPlus
} from 'lucide-react';
import { useApp } from '../app/AppContext';
import { Lumi } from '../components/art/Lumi';
import type { Grade } from '../domain/types';
import { gradeLabel, GRADES } from '../domain/grades';
import { DEMO_LABEL } from './data';
import { HomeworkDemo } from './HomeworkDemo';
import { takePendingDemo } from './pending';
import {
  AvatarDemo, ArabicDemo, CoachDemo, DashboardDemo, GameDemo, GradeSamples, MathDemo, ReadingDemo, SpellingDemo, SupportDemo, WorldDemo
} from './demos';
import '../screens/welcome/welcome.css';

type DemoId = 'wereld' | 'avatar' | 'rekenen' | 'lezen' | 'leeshulp' | 'spelling' | 'spel' | 'huiswerk' | 'coach' | 'arabisch' | 'ouder';

const DEMOS: { id: DemoId; title: string; sub: string; icon: typeof MapIcon }[] = [
  { id: 'wereld', title: 'Avonturenwereld', sub: 'Een mini 3D-eiland', icon: MapIcon },
  { id: 'avatar', title: 'Avatar', sub: 'Maak je eigen figuur', icon: Shirt },
  { id: 'rekenen', title: 'Rekenen', sub: 'Tafels met groepjes appels', icon: Calculator },
  { id: 'lezen', title: 'Lezen', sub: 'Kort verhaal met vragen', icon: MessageCircle },
  { id: 'leeshulp', title: 'Leesondersteuning', sub: 'Met en zonder hulp naast elkaar', icon: Glasses },
  { id: 'spelling', title: 'Spelling', sub: 'ei of ij, klanken, lettergrepen', icon: PenLine },
  { id: 'spel', title: 'Spelletje', sub: 'Ballonnen-sommen', icon: Gamepad2 },
  { id: 'huiswerk', title: 'Huiswerkhulp', sub: 'Vier voorbeeldbladen nakijken', icon: Camera },
  { id: 'coach', title: 'Huiswerkcoach', sub: 'Gesimuleerd voorbeeld', icon: MessageCircle },
  { id: 'arabisch', title: 'Arabisch', sub: 'Enkele letters', icon: Languages },
  { id: 'ouder', title: 'Ouderdashboard', sub: 'Fictief overzicht', icon: BarChart3 }
];

export function DemoApp() {
  const { go } = useApp();
  const [open, setOpen] = useState<DemoId | null>(() => { const p = takePendingDemo(); return DEMOS.some((d) => d.id === p) ? (p as DemoId) : null; });
  const [grade, setGrade] = useState<Grade>(3);
  const current = DEMOS.find((d) => d.id === open);
  const toMenu = () => { setOpen(null); window.scrollTo?.(0, 0); };

  const create = (
    <button type="button" className="btn" onClick={() => go({ name: 'onboarding' })}><UserPlus aria-hidden size={22} /> Profiel aanmaken</button>
  );

  return (
    <div className="wl" data-testid="demo">
      <div className="wl-wrap pb-10">
        <header className="wl-top">
          <button type="button" className="btn btn-ghost" onClick={() => (open ? toMenu() : go({ name: 'welcome' }))}>
            <ArrowLeft aria-hidden size={20} /> {open ? 'Demomenu' : 'Terug'}
          </button>
          <span className="demo-badge" role="note">{DEMO_LABEL}</span>
        </header>

        {!current ? (
          <main className="grid gap-6">
            <section className="flex flex-wrap items-center gap-4">
              <Lumi mood="zwaait" size={88} />
              <div className="min-w-0 flex-1">
                <h1 className="display text-3xl sm:text-4xl">Probeer Mijn Leeravontuur</h1>
                <p className="mt-1 max-w-2xl">Korte demo’s met verzonnen voorbeelden. Er wordt niets bewaard en niets verstuurd. Sluit je de demo, dan is alles weg.</p>
              </div>
            </section>

            <section aria-labelledby="demo-leerjaar" className="card grid gap-3">
              <h2 id="demo-leerjaar" className="text-xl font-bold">Kies een leerjaar</h2>
              <div className="demo-choices" role="group" aria-label="Leerjaar voor de demo">
                {GRADES.map((g) => (
                  <button key={g} type="button" className="btn btn-soft" aria-pressed={g === grade} onClick={() => setGrade(g)}>{gradeLabel(g)}</button>
                ))}
              </div>
              <GradeSamples grade={grade} />
            </section>

            <section aria-labelledby="demo-lijst">
              <h2 id="demo-lijst" className="mb-3 text-xl font-bold">Kies een demo</h2>
              <ul className="demo-grid">
                {DEMOS.map((d) => (
                  <li key={d.id}>
                    <button type="button" className="demo-tile w-full" onClick={() => { setOpen(d.id); window.scrollTo?.(0, 0); }}>
                      <d.icon aria-hidden />
                      <span>{d.title}</span>
                      <small>{d.sub}</small>
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            <section className="card flex flex-wrap items-center justify-between gap-3">
              <p className="font-bold">Zin om echt te beginnen? Een ouder maakt een profiel aan; alles blijft op dit toestel.</p>
              {create}
            </section>
          </main>
        ) : (
          <main className="grid gap-5">
            <h1 className="display text-3xl">{current.title}</h1>
            <DemoBody id={current.id} grade={grade} />
            <div className="card flex flex-wrap items-center justify-between gap-3">
              <button type="button" className="btn btn-ghost" onClick={toMenu}><ArrowLeft aria-hidden size={20} /> Andere demo kiezen</button>
              {create}
            </div>
          </main>
        )}
      </div>
    </div>
  );
}

function DemoBody({ id, grade }: { id: DemoId; grade: Grade }) {
  switch (id) {
    case 'wereld': return <WorldDemo />;
    case 'avatar': return <AvatarDemo />;
    case 'rekenen': return <MathDemo grade={grade} />;
    case 'lezen': return <ReadingDemo />;
    case 'leeshulp': return <SupportDemo />;
    case 'spelling': return <SpellingDemo />;
    case 'spel': return <GameDemo grade={grade} />;
    case 'huiswerk': return <HomeworkDemo />;
    case 'coach': return <CoachDemo />;
    case 'arabisch': return <ArabicDemo />;
    case 'ouder': return <DashboardDemo />;
  }
}
