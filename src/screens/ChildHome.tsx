import { gradeLabel } from '../domain/grades';
import { useEffect, useMemo, useState } from 'react';
import { Lock, BookOpen, BookOpenText, Calculator, Camera, CheckCircle2, ClipboardCheck, Coins, Dices, Gamepad2, Gift, Globe2, Library, Map as MapIcon, MessageCircle, Moon, PencilLine, Play, Repeat, Settings, Shirt, Sparkles, Star, Target, Trees, Users, HeartHandshake, Languages, type LucideIcon } from 'lucide-react';
import { useApp, type Route } from '../app/AppContext';
import * as repo from '../db/repo';
import { childWeek, getProgram, monthGoals } from '../content/program';
import { schoolToday } from '../domain/schoolCalendar';
import { worldForMonth } from '../domain/worlds';
import { resolveQuestion } from '../content/resolve';
import { levelForXp } from '../domain/gamification';
import { dueReviews } from '../domain/adaptive';
import { DAY_LABELS, nextLesson, weekPlan, weekdayIndex } from '../domain/planning';
import type { Grade, Lesson, LessonResult, ReviewItem } from '../domain/types';
import { Avatar, Meter, Page } from '../components/ui';
import { localDay } from '../domain/dates';
import { WorldScene } from '../components/art/WorldScene';
import { LumiSays } from '../components/art/Lumi';
import { AdventureMap } from '../components/AdventureMap';
import { AvatarView } from '../components/avatar3d/AvatarView';
import { lookOf } from '../domain/avatar';
import { SyncBadge } from './family/FamilyCenter';
import { useLastLesson } from '../sync/resume';
import { ChildGoalCard } from './parent/ChildGoalCard';
import { DailyMissions } from '../components/adventure/DailyMissions';

const SUBJECT_LABEL = { rekenen: 'Rekenen', nederlands: 'Nederlands', wo: 'Wereldoriëntatie', arabisch: 'Arabisch' } as const;
// 8.0 (audit punt 4): professionele Lucide-iconen als UI-icoon i.p.v. emoji's.
const SUBJECT_ICON: Record<'rekenen' | 'nederlands' | 'wo' | 'arabisch', LucideIcon> = { rekenen: Calculator, nederlands: BookOpenText, wo: Globe2, arabisch: Moon };
const EXTRA_LABEL = { arabisch: 'Arabisch', herhaling: 'Herhalen', spel: 'Een spelletje', vrij: 'Vrije dag' } as const;
const EXTRA_ICON: Record<keyof typeof EXTRA_LABEL, LucideIcon> = { arabisch: Moon, herhaling: Repeat, spel: Dices, vrij: Trees };

const HW_TILES = [
  { label: 'Help met mijn huiswerk', icon: Camera, route: { name: 'scan', purpose: 'help' } },
  { label: 'Praat met mijn coach', icon: MessageCircle, route: { name: 'coach' } },
  { label: 'Mijn woordendictee', icon: PencilLine, route: { name: 'dictee' } },
  { label: 'Verbeter mijn huiswerk', icon: ClipboardCheck, route: { name: 'scan', purpose: 'verbeter' } },
  { label: 'Mijn leescoach', icon: Library, route: { name: 'lezen' } },
  { label: 'Oefen voor mijn toets', icon: Target, route: { name: 'toets' } },
] satisfies { label: string; icon: LucideIcon; route: Route }[];

function greeting(h: number) {
  if (h < 12) return 'Goeiemorgen';
  if (h < 18) return 'Hallo';
  return 'Goedenavond';
}

export function ChildHome() {
  const { child, balance, go, selectChild } = useApp();
  const [results, setResults] = useState<LessonResult[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [viewWeek, setViewWeek] = useState<number | null>(null);
  // 7.0 fase 4b: lessen van een vorig leerjaar blijven te herhalen.
  const [viewGrade, setViewGrade] = useState<Grade | null>(null);
  const resume = useLastLesson(child?.id, child?.grade);

  useEffect(() => {
    if (!child) return;
    repo.byChild('results', child.id).then(setResults);
    repo.dueReviewItems(child.id).then(setReviews);
  }, [child]);

  const earlierGrades = useMemo(() => (child ? [...new Set(child.gradeHistory.map((g) => g.grade))].filter((g) => g < child.grade).sort() : []), [child]);
  const program = useMemo(() => (child ? getProgram(viewGrade ?? child.grade) : []), [child, viewGrade]);
  if (!child) return null;
  const nowWeek = childWeek(child);
  const st = schoolToday(undefined, child.schoolDays ?? []);
  const world = worldForMonth(st.month);
  const shownWeek = viewWeek ?? nowWeek;
  const week = program[shownWeek - 1];
  const done = new Set(results.map((r) => r.lessonId));
  const lvl = levelForXp(balance.xp);
  const today = localDay();
  const due = dueReviews(reviews, today);
  const goals = monthGoals(program);
  const weekDone = week.lessons.filter((l) => done.has(l.id)).length;
  const simple = child.a11y.simpleScreens;
  const plan = weekPlan(week, { arabicEnabled: child.arabicEnabled, lessonDays: child.plan?.lessonDays, arabicDays: child.plan?.arabicDays });
  const todayIdx = weekdayIndex();
  const isNow = shownWeek === nowWeek && viewGrade === null;
  const upNext = nextLesson(plan, done, isNow ? todayIdx : 0);
  // Verder waar je was (ook als die les op een ander toestel begonnen werd en via sync binnenkwam).
  const resumeLesson = resume && resume.kind === 'bezig' && resume.grade === child.grade && isNow
    ? getProgram(child.grade)[resume.week - 1]?.lessons[resume.lesson - 1] ?? null : null;

  /** Vakknop: volgende les van dat vak in deze week (of de eerste). */
  function openSubject(s: 'rekenen' | 'nederlands' | 'wo') {
    const w = getProgram(child!.grade)[nowWeek - 1];
    const ls = w.lessons.filter((l) => l.subject === s);
    const l = ls.find((x) => !done.has(x.id)) ?? ls[0];
    if (l) go({ name: 'lesson', lesson: l });
  }

  function startReview() {
    const questions = due
      .map((d) => resolveQuestion(d.questionId))
      .filter((q): q is NonNullable<typeof q> => !!q && (child!.arabicEnabled || q.subject !== 'arabisch'));
    if (!questions.length) return;
    const lesson: Lesson = { id: `review-${today}`, grade: child!.grade, week: 0, index: 0, subject: questions[0].subject, title: 'Herhaling van vroeger', goals: [], minutes: 5, intro: 'Deze vragen waren eerder lastig. Nu lukt het vast beter!', questions };
    go({ name: 'lesson', lesson });
  }

  // Herontwerp 13/12: één duidelijke hoofdactie. Eerst verder waar je was, anders de volgende les.
  const primary = resumeLesson ?? upNext;
  const openMap = () => document.getElementById('trailtitle')?.scrollIntoView({ behavior: child.a11y.reducedMotion ? 'auto' : 'smooth' });
  const look = lookOf(child.avatar);

  return (
    <Page>
      {/* Held: avatar, begroeting en één hoofdknop */}
      <section className={`hero dash-hero px-5 pt-5 ${simple ? 'pb-5' : 'pb-24 sm:pb-28'}`} aria-labelledby="hallo">
        {!simple && <div className="hero-scene"><WorldScene theme={child.theme} /></div>}
        <div className="relative flex flex-wrap items-center gap-4">
          {/* 8.0: de eigen avatar, ten voeten uit (3D waar het kan); tikken opent de kledingkast. */}
          {look ? (
            <button type="button" className="avatar-hero rounded-3xl" onClick={() => go({ name: 'wardrobe' })} aria-label="Mijn avatar aanpassen">
              <AvatarView look={look} framing="volledig" size={simple ? 96 : 132} live={!simple && child.avatar.style === 'held'} label={`Avatar van ${child.name}`} />
            </button>
          ) : <Avatar child={child} size={84} />}
          <div className="min-w-48 flex-1">
            <p id="hallo" className="display text-3xl">Hoi {child.name}!</p>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm font-bold">
              <span className="dash-pill">Level {lvl.level}: {lvl.name}</span>
              <span className="dash-pill" aria-label={`${balance.coins} munten`}><Coins aria-hidden size={16} className="text-accent" /> {balance.coins}</span>
              <span className="dash-pill"><span aria-hidden>{world.emoji}</span> {world.name}{st.holiday ? ` · ${st.holiday.name}` : ''}</span>
            </div>
            <div className="mt-2 max-w-sm"><Meter value={lvl.progress} label={`Voortgang naar level ${Math.min(20, lvl.level + 1)}`} /></div>
            <p className="text-sm">{lvl.next ? `${balance.xp} van ${lvl.next} XP` : `${balance.xp} XP, hoogste level!`}</p>
          </div>
          <button className="btn btn-ghost bg-surface" onClick={() => { selectChild(null); go({ name: 'pick' }); }} aria-label="Ander profiel kiezen">
            <Users aria-hidden />
          </button>
        </div>
        <div className="relative mt-4 grid max-w-xl gap-3">
          <LumiSays mood="zwaait" size={56}>
            {greeting(new Date().getHours())}! {primary
              ? resumeLesson ? 'Je was goed bezig. Zullen we verder doen?' : isNow ? `We gaan verder met ${SUBJECT_LABEL[primary.subject].toLowerCase()}.` : `Je kijkt naar week ${shownWeek}.`
              : weekDone === week.lessons.length ? 'Alle lessen van deze week zijn klaar. Knap!' : 'Kies een les hieronder.'}
          </LumiSays>
          {primary ? (
            <button className="btn dash-primary justify-self-start" aria-label={`Verder oefenen: ${primary.title}`} onClick={() => go({ name: 'lesson', lesson: primary })} data-testid="verder-oefenen">
              <Play aria-hidden size={30} />
              <span className="grid text-left"><span className="text-2xl">Verder oefenen</span><span className="text-base font-bold opacity-90">{primary.title}</span></span>
            </button>
          ) : (
            <button className="btn dash-primary justify-self-start" onClick={() => go({ name: 'games' })} data-testid="verder-oefenen"><Gamepad2 aria-hidden size={30} /> <span className="text-2xl">Speel een spelletje</span></button>
          )}
          {/* Dagelijkse oefensessie (leermotor): kind kiest 5, 10, 15 of 20 minuten. */}
          <button className="btn btn-soft justify-self-start" onClick={() => go({ name: 'sessie' })} data-testid="start-sessie">
            <Sparkles aria-hidden size={20} /> Oefensessie op maat
          </button>
          {resumeLesson && upNext && upNext.id !== resumeLesson.id && (
            <button className="btn btn-soft justify-self-start" aria-label={`Start de volgende les: ${upNext.title}`} onClick={() => go({ name: 'lesson', lesson: upNext })}>
              <Play aria-hidden size={18} /> Of start: {upNext.title}
            </button>
          )}
        </div>
      </section>

      {(() => { try { return !!sessionStorage.getItem('lv-koppelcode'); } catch { return false; } })() && (
        <p className="card mt-4 font-bold" role="status">Koppelcode ontvangen van de ouder-gsm. Een ouder tikt onderaan op “Voor ouders” om deze tablet te koppelen.</p>
      )}

      {/* Huiswerkhulp en Mijn avontuur: elk een eigen, herkenbare plek */}
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <section className="dash-card dash-hw" aria-labelledby="hwtitle">
          <h2 id="hwtitle" className="dash-card-title"><Camera aria-hidden /> Huiswerkhulp</h2>
          <nav aria-label="Huiswerkhulp">
            <ul className="dash-rows">
              {HW_TILES.map((t) => (
                <li key={t.label}><button className="dash-row hw-tile" onClick={() => go(t.route)}><t.icon aria-hidden size={24} /> <span>{t.label}</span></button></li>
              ))}
            </ul>
          </nav>
        </section>
        <section className="dash-card dash-adv" aria-labelledby="advtitle" style={{ ['--w-sky' as string]: world.sky }}>
          <h2 id="advtitle" className="dash-card-title"><MapIcon aria-hidden /> Mijn avontuur</h2>
          <p className="text-lg font-bold"><span aria-hidden>{world.emoji}</span> {world.name}</p>
          <p className="dash-week" aria-label={`Week ${nowWeek}`}>Week <strong>{nowWeek}</strong></p>
          <p>{weekDone} van {week.lessons.length} lessen klaar deze week.</p>
          <div className="mt-2 max-w-xs"><Meter value={weekDone / week.lessons.length} label="Lessen deze week" /></div>
          <button className="btn mt-3" onClick={openMap}><MapIcon aria-hidden /> Open de kaart</button>
        </section>
      </div>

      {/* Upgrade dec 2026: drie kleine missies van vandaag en medailles */}
      <div className="mt-5"><DailyMissions /></div>

      {/* Leren en spelen: gegroepeerd, zodat er minder tegelijk te lezen is */}
      <nav className="dash-groups mt-5" aria-label="Leren en spelen">
        <section aria-labelledby="vaktitle">
          <h2 id="vaktitle" className="dash-group-title">Vakken</h2>
          <div className="dash-chips">
            {(['rekenen', 'nederlands', 'wo'] as const).map((s) => (
              <button key={s} className="tile dash-chip" data-subject={s} onClick={() => openSubject(s)}>{(() => { const I = SUBJECT_ICON[s]; return <I aria-hidden className="tile-icon" />; })()} {SUBJECT_LABEL[s]}</button>
            ))}
            {child.grade >= 3 && <button className="tile dash-chip" onClick={() => go({ name: 'french' })}><Languages aria-hidden className="tile-icon" /> Frans</button>}
            {child.arabicEnabled && <button className="tile dash-chip" onClick={() => go({ name: 'arabic' })}><Moon aria-hidden className="tile-icon" /> Arabisch en Koran</button>}
            <button className="tile dash-chip" onClick={() => go({ name: 'religion' })}><HeartHandshake aria-hidden className="tile-icon" /> Samen leven en geloven</button>
            <button className="tile dash-chip" onClick={() => go({ name: 'atelier' })} data-testid="tegel-atelier"><BookOpen aria-hidden className="tile-icon" /> Lees- en spellingatelier</button>
          </div>
        </section>
        <section aria-labelledby="speltitle">
          <h2 id="speltitle" className="dash-group-title">Spelen en belonen</h2>
          <div className="dash-chips">
            <button className="tile dash-chip" onClick={() => go({ name: 'games' })}><Gamepad2 aria-hidden className="tile-icon" /> Mijn spelletjes</button>
            <button className="tile dash-chip" onClick={() => go({ name: 'shop' })}><Gift aria-hidden className="tile-icon" /> Mijn beloningen</button>
            <button className="tile dash-chip" onClick={() => go({ name: 'wardrobe' })}><Shirt aria-hidden className="tile-icon" /> Kledingkast</button>
            <button className="tile dash-chip" onClick={() => go({ name: 'collection' })}><Star aria-hidden className="tile-icon" /> Verzameling</button>
            <button className="tile dash-chip" onClick={openMap}><MapIcon aria-hidden className="tile-icon" /> Mijn avontuur</button>
          </div>
        </section>
      </nav>

      {/* Weekplanning */}
      <section className="card mt-6" aria-labelledby="weektitle">
        <div className="flex flex-wrap items-baseline gap-2">
          <h2 id="weektitle" className="display flex-1 text-2xl">Week {shownWeek}: {week.title}</h2>
          {viewWeek && viewWeek !== nowWeek && <button className="btn btn-soft !min-h-10" onClick={() => setViewWeek(null)}>Naar deze week</button>}
        </div>
        <p className="mt-1">{week.weekGoal}</p>
        <div className="mt-3 flex items-center gap-3">
          <span className="font-bold">Weekdoel</span>
          <div className="flex-1"><Meter value={weekDone / week.lessons.length} label="Lessen deze week" /></div>
          <span>{weekDone}/{week.lessons.length}</span>
        </div>
        <ol className="mt-4 grid gap-3 md:grid-cols-2" aria-label="Weekplanning">
          {plan.filter((d) => d.items.some((x) => x.kind !== 'vrij') || d.day === todayIdx).map((d) => (
            <li key={d.day} className={`rounded-2xl p-3 ${isNow && d.day === todayIdx ? 'bg-soft ring-2 ring-primary' : ''}`}>
              <p className="mb-2 font-bold">{DAY_LABELS[d.day]}{isNow && d.day === todayIdx ? ' (vandaag)' : ''}</p>
              <ul className="grid gap-2">
                {d.items.map((it, k) =>
                  it.kind === 'les' ? (
                    <li key={it.lesson.id}>
                      <button className="lesson-card" data-done={done.has(it.lesson.id)} onClick={() => go({ name: 'lesson', lesson: it.lesson })}>
                        <span className="lesson-badge" data-done={done.has(it.lesson.id)} aria-hidden>{(() => { const I = done.has(it.lesson.id) ? CheckCircle2 : SUBJECT_ICON[it.lesson.subject]; return <I size={26} />; })()}</span>
                        <span className="flex-1">
                          <span className="block">{it.lesson.title}</span>
                          <span className="block text-sm font-normal">{SUBJECT_LABEL[it.lesson.subject]}, ongeveer {it.lesson.minutes} minuten{done.has(it.lesson.id) ? ', klaar' : ''}</span>
                        </span>
                      </button>
                    </li>
                  ) : (
                    <li key={k} className="flex items-center gap-2 px-2 text-base">{(() => { const I = EXTRA_ICON[it.kind]; return <I aria-hidden size={18} className="text-primary" />; })()}{EXTRA_LABEL[it.kind]}</li>
                  )
                )}
              </ul>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-sm">De planning is een voorstel. Je mag altijd een andere les kiezen.</p>
        {due.length > 0 && (
          <button className="btn btn-soft mt-4" onClick={startReview}>
            <Repeat aria-hidden /> Herhaal {due.length} {due.length === 1 ? 'vraag' : 'vragen'} van vroeger
          </button>
        )}
      </section>

      {/* Avonturenkaart */}
      <section className="card mt-6" aria-labelledby="trailtitle">
        <h2 id="trailtitle" className="display text-2xl">Jouw avonturenkaart</h2>
        {earlierGrades.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-2" role="group" aria-label="Leerjaar op de kaart">
            {[...earlierGrades, child.grade].map((g) => (
              <button key={g} className="option !min-h-11" aria-pressed={(viewGrade ?? child.grade) === g} onClick={() => { setViewGrade(g === child.grade ? null : g); setViewWeek(null); }}>{g === child.grade ? 'Dit leerjaar' : `Herhaal ${gradeLabel(g)}`}</button>
            ))}
          </div>
        )}
        <p className="mb-3 text-sm">{goals[week.month - 1].goal} Tik op een steen om die week te bekijken. Eerdere weken kan je altijd nog oefenen.</p>
        <AdventureMap weeks={program} done={(w) => w.lessons.filter((l) => done.has(l.id)).length} now={nowWeek} selected={shownWeek} onSelect={(w) => { setViewWeek(w); document.getElementById('weektitle')?.scrollIntoView({ behavior: child.a11y.reducedMotion ? 'auto' : 'smooth', block: 'start' }); }} simple={simple} schoolDays={child.schoolDays} />
      </section>

      {/* Kind en ouder duidelijk gescheiden: de ouderknop staat apart, met een slotje */}
      <nav className="dash-foot mt-6" aria-label="Meer">
        <button className="tile dash-chip" onClick={() => go({ name: 'settings' })}><Settings aria-hidden className="tile-icon" /> Mijn wereld</button>
        <button className="parent-door" onClick={() => go({ name: 'parentGate', next: 'parent' })}><Lock aria-hidden size={18} /> Voor ouders</button>
      </nav>
      {/* Ouderportaal: dagdoel (minuten of oefeningen) en oefeningen van thuis. */}
      <ChildGoalCard child={child} results={results} />
      <SyncBadge />
    </Page>
  );
}
