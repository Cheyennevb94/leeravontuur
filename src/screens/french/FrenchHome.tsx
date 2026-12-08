// Frans: woordkaartjes per thema en korte oefenlessen per leerjaar (3 tot 6).
// Uitspraak via een Franse computerstem (fr-BE), enkel als die op het toestel bestaat.
import { useState } from 'react';
import { Volume2 } from 'lucide-react';
import { Page, TopBar } from '../../components/ui';
import { LumiSays } from '../../components/art/Lumi';
import { FRENCH_LEVELS, frenchGradeFor, frenchLessons, themeCards, type FrenchGrade, type FrenchLesson } from '../../content/french/french';
import { THEME_LABEL, type FrenchTheme } from '../../content/french/frenchData';
import { MiniQuiz, type QuizQ } from './MiniQuiz';
import { speakFrench, useFrenchVoice } from './frenchSpeech';

type Tab = 'woorden' | 'oefenen';

export function toQuiz(l: FrenchLesson): QuizQ[] {
  return l.questions.map((q) => ({ id: q.id, prompt: q.prompt, options: q.options, answer: q.answer, hint: q.hint, explain: q.explain, visual: q.visual, speak: q.speak, lang: q.prompt.startsWith('Hoe zeg je') ? 'fr' : 'nl' }));
}

export function FrenchHome({ grade, onBack }: { grade: number; onBack: () => void }) {
  const [level, setLevel] = useState<FrenchGrade>(frenchGradeFor(grade));
  const [tab, setTab] = useState<Tab>('woorden');
  const [theme, setTheme] = useState<FrenchTheme>(FRENCH_LEVELS[frenchGradeFor(grade)].themes[0]);
  const [lesson, setLesson] = useState<FrenchLesson | null>(null);
  const voice = useFrenchVoice();
  const lv = FRENCH_LEVELS[level];
  const activeTheme = lv.themes.includes(theme) ? theme : lv.themes[0];

  if (lesson) {
    return (
      <>
        <TopBar title="Frans" onBack={() => setLesson(null)} />
        <Page>
          <MiniQuiz title={lesson.title} items={toQuiz(lesson)} onClose={() => setLesson(null)} />
        </Page>
      </>
    );
  }

  const lessons = frenchLessons(level);

  return (
    <>
      <TopBar title="Frans" onBack={onBack} />
      <Page>
        <section className="card mb-4 grid gap-2" aria-label="Niveau">
          <h2 className="display text-2xl">{lv.title}</h2>
          <p>{lv.note}</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Kies het leerjaar">
            {([3, 4, 5, 6] as FrenchGrade[]).map((g) => (
              <button key={g} className={`btn ${g === level ? '' : 'btn-soft'}`} aria-pressed={g === level} onClick={() => setLevel(g)}>{g}de leerjaar</button>
            ))}
          </div>
          {!voice && <p className="text-sm">Er is geen Franse stem op dit toestel. Je kunt een Franse stem toevoegen in de instellingen van het toestel (spraak / tekst-naar-spraak).</p>}
        </section>

        <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Onderdelen Frans">
          <button className={`btn ${tab === 'woorden' ? '' : 'btn-soft'}`} aria-pressed={tab === 'woorden'} onClick={() => setTab('woorden')}>Woordkaartjes</button>
          <button className={`btn ${tab === 'oefenen' ? '' : 'btn-soft'}`} aria-pressed={tab === 'oefenen'} onClick={() => setTab('oefenen')}>Oefenen</button>
        </div>

        {tab === 'woorden' && (
          <section className="grid gap-4" aria-label="Woordkaartjes">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Kies een thema">
              {lv.themes.map((t) => (
                <button key={t} className={`btn ${t === activeTheme ? '' : 'btn-soft'}`} aria-pressed={t === activeTheme} onClick={() => setTheme(t)}>
                  <span aria-hidden>{THEME_LABEL[t].emoji}</span> {THEME_LABEL[t].nl}
                </button>
              ))}
            </div>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {themeCards(level, activeTheme).map((c) => (
                <li key={c.fr} className="card flex items-center gap-3">
                  {c.emoji && <span className="text-4xl" aria-hidden>{c.emoji}</span>}
                  <div className="flex-1">
                    <p className="text-2xl font-bold" lang="fr">{c.fr}</p>
                    <p>{c.nl}</p>
                  </div>
                  {voice && (
                    <button type="button" className="btn btn-soft !min-h-12 !px-3" onClick={() => speakFrench(c.fr)} aria-label={`Luister: ${c.fr}`}>
                      <Volume2 aria-hidden size={22} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {activeTheme === 'getallen' && level >= 5 && (
              <p className="text-sm">In België zeg je septante (70) en nonante (90). In Frankrijk zeggen ze soixante-dix en quatre-vingt-dix. Vraag je juf of meester welke vorm jullie in de klas gebruiken.</p>
            )}
          </section>
        )}

        {tab === 'oefenen' && (
          <section className="card" aria-label="Lessen">
            <LumiSays mood="blij">Kies een les. Elke les heeft 6 korte vragen. Neem gerust je tijd.</LumiSays>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {lessons.map((l) => (
                <li key={l.id}>
                  <button className="lesson-card" onClick={() => setLesson(l)}>
                    <span className="lesson-badge text-2xl" aria-hidden>{l.theme === 'mix' ? '🔁' : THEME_LABEL[l.theme].emoji}</span> {l.title}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </Page>
    </>
  );
}
