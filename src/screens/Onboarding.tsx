import { schoolToday } from '../domain/schoolCalendar';
import { useState } from 'react';
import { useApp } from '../app/AppContext';
import * as repo from '../db/repo';
import { THEMES } from '../themes/themes';
import { ARABIC_LEVELS, LETTERS } from '../content/arabicData';
import type { AvatarKind, Grade, ThemeId } from '../domain/types';
import { Page, TopBar } from '../components/ui';
import { GRADES, gradeLabel, MAX_AGE, MIN_AGE } from '../domain/grades';
import { ParentGate } from './ParentGate';
import { AvatarStage, AvatarStudio } from './Wardrobe';
import { DEFAULT_LOOK, type AvatarLook } from '../domain/avatar';

const AVATARS: Record<AvatarKind, string[]> = {
  jongen: ['👦', '👦🏽', '👦🏿', '🧒'],
  meisje: ['👧', '👧🏽', '👧🏿', '🧒🏻'],
  eigen: ['🦊', '🐼', '🐯', '🦁', '🐸', '🐨', '🦄', '🐙', '🤖', '👽']
};
const COLORS = [
  { n: 'rood', c: '#dc2626' }, { n: 'oranje', c: '#ea580c' }, { n: 'geel', c: '#eab308' }, { n: 'groen', c: '#16a34a' },
  { n: 'blauw', c: '#2563eb' }, { n: 'paars', c: '#7c3aed' }, { n: 'roze', c: '#db2777' }, { n: 'bruin', c: '#92400e' }, { n: 'zwart', c: '#111827' }
];

export function Onboarding() {
  const { go, reloadProfiles, selectChild, profiles, parentUnlocked, setParentUnlocked } = useApp();
  const [gateOk, setGateOk] = useState(parentUnlocked);
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [age, setAge] = useState(7);
  const [grade, setGrade] = useState<Grade>(2);
  const [figure, setFigure] = useState(true);
  const [look, setLook] = useState<AvatarLook>(DEFAULT_LOOK);
  const noUnlocks = useState(() => new Set<string>())[0];
  const [emoji, setEmoji] = useState('🦊');
  const [colors, setColors] = useState<string[]>([]);
  const [themes, setThemes] = useState<ThemeId[]>([]);
  const [arabicEnabled, setArabicEnabled] = useState(false);
  const [weekMode, setWeekMode] = useState<'schooljaar' | 'eigen'>('schooljaar');
  const st = schoolToday();
  const [arabicLevel, setArabicLevel] = useState(0);
  const [quiz, setQuiz] = useState<{ i: number; score: number } | null>(null);

  if (!gateOk) return <ParentGate title="Nieuw profiel: eerst de ouder" onBack={() => go({ name: 'pick' })} onOk={() => { setGateOk(true); setParentUnlocked(true); }} />;

  const steps = ['Naam', 'Leeftijd en leerjaar', 'Avatar', 'Kleuren en werelden', 'Arabisch en islam'];
  const canNext = step === 0 ? name.trim().length >= 1 && name.trim().length <= 20 : step === 3 ? themes.length >= 1 : true;

  async function finish() {
    const p = repo.newProfile({ name: name.trim(), age, grade, avatar: figure ? { kind: 'eigen', emoji, accessories: [], look, style: 'held' } : { kind: 'eigen', emoji, accessories: [] }, favoriteColors: colors, favoriteThemes: themes, theme: themes[0] ?? 'regenboog', arabicLevel, arabicEnabled });
    p.weekMode = weekMode;
    await repo.saveProfile(p);
    await reloadProfiles();
    selectChild(p.id);
    setParentUnlocked(false);
    go({ name: 'home' });
  }

  // Optionele korte niveaucheck Arabisch: herken 3 letters
  const quizLetters = [LETTERS[1], LETTERS[11], LETTERS[23]];

  return (
    <>
      <TopBar title="Nieuw profiel" onBack={() => (step ? setStep(step - 1) : go({ name: 'pick' }))} />
      <Page>
        <ol className="mb-6 flex flex-wrap gap-2" aria-label="Stappen">
          {steps.map((s, i) => (
            <li key={s} className={`rounded-full px-3 py-1 text-sm font-bold ${i === step ? 'bg-primary text-primary-ink' : 'bg-soft'}`} aria-current={i === step ? 'step' : undefined}>
              {i + 1}. {s}
            </li>
          ))}
        </ol>
        <div className="card grid gap-5">
          {step === 0 && (
            <label className="grid gap-2">
              <span className="text-2xl font-bold">Hoe noemen we je?</span>
              <span>Een voornaam of bijnaam is genoeg. Geen achternaam nodig.</span>
              <input className="option" value={name} maxLength={20} onChange={(e) => setName(e.target.value)} autoFocus />
              {profiles.some((p) => p.name.toLowerCase() === name.trim().toLowerCase()) && <span>Er is al een profiel met deze naam. Dat mag, maar een bijnaam maakt het makkelijker kiezen.</span>}
            </label>
          )}
          {step === 1 && (
            <>
              <fieldset className="grid gap-2">
                <legend className="text-2xl font-bold">Hoe oud ben je?</legend>
                <div className="flex flex-wrap gap-2">
                  {Array.from({ length: MAX_AGE - MIN_AGE + 1 }, (_, i) => MIN_AGE + i).map((a) => (
                    <button key={a} type="button" className="option w-20" aria-pressed={age === a} onClick={() => setAge(a)}>{a}</button>
                  ))}
                </div>
              </fieldset>
              <fieldset className="grid gap-2">
                <legend className="text-2xl font-bold">In welk leerjaar zit je?</legend>
                <div className="flex flex-wrap gap-2">
                  {GRADES.map((g) => (
                    <button key={g} type="button" className="option" aria-pressed={grade === g} onClick={() => setGrade(g)}>{gradeLabel(g)}</button>
                  ))}
                </div>
              </fieldset>
            </>
          )}
          {step === 2 && (
            <fieldset className="grid gap-4">
              <legend className="text-2xl font-bold">Maak je avatar</legend>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="option" aria-pressed={figure} onClick={() => setFigure(true)}>Eigen figuur</button>
                <button type="button" className="option" aria-pressed={!figure} onClick={() => setFigure(false)}>Dier of gezichtje</button>
              </div>
              {figure ? (
                <div className="grid items-start gap-4 md:grid-cols-[minmax(0,18rem)_1fr]">
                  <AvatarStage look={look} label="Jouw avatar" compact styleId="held" />
                  <AvatarStudio look={look} onChange={setLook} level={1} unlocked={noUnlocks} initialTab="haar" />
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {[...AVATARS.eigen, ...AVATARS.jongen, ...AVATARS.meisje].map((e) => (
                    <button key={e} type="button" className="option text-4xl" aria-pressed={emoji === e} aria-label={`Avatar ${e}`} onClick={() => setEmoji(e)}>{e}</button>
                  ))}
                </div>
              )}
              <p className="text-sm">Alle kapsels, kleuren en kleren zijn voor iedereen. Je kan alles later nog veranderen in je kledingkast.</p>
            </fieldset>
          )}
          {step === 3 && (
            <>
              <fieldset className="grid gap-2">
                <legend className="text-2xl font-bold">Wat zijn je lievelingskleuren?</legend>
                <div className="flex flex-wrap gap-2">
                  {COLORS.map((c) => (
                    <button key={c.n} type="button" className="option flex items-center gap-2" aria-pressed={colors.includes(c.n)} onClick={() => setColors(colors.includes(c.n) ? colors.filter((x) => x !== c.n) : [...colors, c.n])}>
                      <span className="inline-block h-6 w-6 rounded-full" style={{ background: c.c }} aria-hidden />
                      {c.n}
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset className="grid gap-2">
                <legend className="text-2xl font-bold">Welke werelden vind je leuk?</legend>
                <p>Kies er minstens één. De eerste wordt jouw wereld. Je kan later altijd wisselen.</p>
                <div className="grid gap-2 sm:grid-cols-3">
                  {THEMES.map((t) => (
                    <button key={t.id} type="button" className="option flex items-center gap-2 text-left" aria-pressed={themes.includes(t.id)} onClick={() => setThemes(themes.includes(t.id) ? themes.filter((x) => x !== t.id) : [...themes, t.id])}>
                      <span className="text-3xl" aria-hidden>{t.emoji}</span> {t.name}
                    </button>
                  ))}
                </div>
              </fieldset>
            </>
          )}
          {step === 4 && (
            <div className="grid gap-4">
              <fieldset className="grid gap-2">
                <legend className="text-2xl font-bold">Waar begin je?</legend>
                <label className="flex items-start gap-3 text-lg"><input type="radio" name="weekmode" className="mt-1 h-6 w-6" checked={weekMode === 'schooljaar'} onChange={() => setWeekMode('schooljaar')} /> <span>Bij deze schoolweek ({st.monthName}, leerweek {st.week}). Eerdere weken kan je altijd nog oefenen.</span></label>
                <label className="flex items-start gap-3 text-lg"><input type="radio" name="weekmode" className="mt-1 h-6 w-6" checked={weekMode === 'eigen'} onChange={() => setWeekMode('eigen')} /> <span>Bij de startweek, in eigen tempo vanaf vandaag</span></label>
              </fieldset>
              <h2 className="text-2xl font-bold">Arabisch en islamitische inhoud</h2>
              <p>Niet elk gezin wil dit. Het staat daarom standaard <strong>uit</strong>. Zet het enkel aan als het bij jullie gezin past. Je kan dit later altijd wijzigen bij <strong>Voor ouders › Profiel</strong>.</p>
              <label className="flex items-center gap-3 text-lg">
                <input type="checkbox" className="h-7 w-7" checked={arabicEnabled} onChange={(e) => setArabicEnabled(e.target.checked)} />
                Arabisch en islamitische inhoud tonen (Arabische letters, Koranvoorbereiding, soera’s, verhalen en waarden)
              </label>
              {arabicEnabled && (
                <>
                  <label className="grid gap-1">
                    <span className="font-bold">Startniveau</span>
                    <select className="option" value={arabicLevel} onChange={(e) => setArabicLevel(Number(e.target.value))}>
                      {ARABIC_LEVELS.map((l) => (
                        <option key={l.level} value={l.level}>Niveau {l.level + 1}: {l.title}</option>
                      ))}
                    </select>
                  </label>
                  {!quiz && <button type="button" className="btn btn-soft w-fit" onClick={() => setQuiz({ i: 0, score: 0 })}>Korte niveaucheck (3 letters, optioneel)</button>}
                  {quiz && quiz.i < 3 && (
                    <div className="grid gap-2">
                      <p className="font-bold">Ken je deze letter? ({quiz.i + 1}/3)</p>
                      <p className="ar text-7xl">{quizLetters[quiz.i].ch}</p>
                      <div className="flex flex-wrap gap-2">
                        {[quizLetters[quiz.i], LETTERS[(quiz.i * 7 + 3) % 28], LETTERS[(quiz.i * 5 + 17) % 28]].sort((a, b) => a.name.localeCompare(b.name)).map((l) => (
                          <button key={l.ch} type="button" className="option" onClick={() => setQuiz({ i: quiz.i + 1, score: quiz.score + (l.ch === quizLetters[quiz.i].ch ? 1 : 0) })}>{l.name}</button>
                        ))}
                        <button type="button" className="option" onClick={() => setQuiz({ i: quiz.i + 1, score: quiz.score })}>Weet ik niet</button>
                      </div>
                    </div>
                  )}
                  {quiz && quiz.i >= 3 && (
                    <div className="grid gap-2">
                      <p>{quiz.score === 3 ? 'Knap! Je kent de letters al. We stellen niveau 4 (fatha) voor.' : 'Prima! We beginnen bij de letters.'}</p>
                      <button type="button" className="btn btn-soft w-fit" onClick={() => setArabicLevel(quiz.score === 3 ? 3 : 0)}>Dat niveau kiezen</button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
          <div className="flex justify-end gap-3">
            {step < steps.length - 1 ? (
              <button className="btn" disabled={!canNext} onClick={() => setStep(step + 1)}>Volgende</button>
            ) : (
              <button className="btn" onClick={finish}>Profiel maken</button>
            )}
          </div>
        </div>
      </Page>
    </>
  );
}
