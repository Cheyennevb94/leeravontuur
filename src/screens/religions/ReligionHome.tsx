// Kindscherm levensbeschouwing: kaartjes bij het levensbeschouwelijk vak dat de
// ouder instelde, plus de gedeelde set 'samen leven'. Kinderen zien ENKEL
// kaartjes die een leerkracht goedkeurde (approvedContent in contentRepo) en
// waarvan de inhoud sindsdien niet veranderde. Geen computerstem voor religieuze
// inhoud: enkel de gewone voorleesknop voor de Nederlandse uitleg.
import { useEffect, useState } from 'react';
import { approvedContent } from '../../db/contentRepo';
import { Page, SpeakButton, TopBar } from '../../components/ui';
import { LumiSays } from '../../components/art/Lumi';
import { RELIGION_CARDS, type ReligionCard } from '../../content/religions/cards';
import { courseById, type CourseChoice } from '../../content/religions/courses';
import { approvedCards, cardsForChild, quizItem } from '../../content/religions/review';
import { MiniQuiz } from '../french/MiniQuiz';

type Tab = 'vak' | 'samen' | 'kennismaken';

const TOPIC_EMOJI: Record<ReligionCard['topic'], string> = { feest: '🎉', gebouw: '🏛️', symbool: '✨', boek: '📖', persoon: '🧑', waarde: '💛', samenleven: '🤝' };

export function ReligionHome({ course, islamEnabled, onBack }: { course: CourseChoice | null | undefined; islamEnabled: boolean; onBack: () => void }) {
  const [visible, setVisible] = useState<ReligionCard[] | null>(null);
  const [tab, setTab] = useState<Tab>('vak');
  const [quiz, setQuiz] = useState<ReligionCard[] | null>(null);
  const info = courseById(course);

  useEffect(() => {
    let alive = true;
    approvedContent().then((approved) => {
      if (alive) setVisible(approvedCards(cardsForChild({ course, islamEnabled }, RELIGION_CARDS), approved));
    });
    return () => { alive = false; };
  }, [course, islamEnabled]);

  if (quiz) {
    return (
      <>
        <TopBar title="Samen leven" onBack={() => setQuiz(null)} />
        <Page>
          <MiniQuiz title="Quiz" items={quiz.map((c) => ({ ...quizItem(c), lang: 'nl' as const }))} onClose={() => setQuiz(null)} />
        </Page>
      </>
    );
  }

  const cards = visible ?? [];
  const byTab: Record<Tab, ReligionCard[]> = {
    vak: cards.filter((c) => c.courses.length > 0),
    samen: cards.filter((c) => c.courses.length === 0 && c.worldviews.includes('algemeen')),
    kennismaken: cards.filter((c) => c.courses.length === 0 && !c.worldviews.includes('algemeen'))
  };
  const TABS: [Tab, string][] = [['vak', info ? info.short : 'Mijn vak'], ['samen', 'Samen leven'], ['kennismaken', 'Kennismaken']];
  const shown = byTab[tab];

  return (
    <>
      <TopBar title="Samen leven en geloven" onBack={onBack} />
      <Page>
        <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Onderdelen">
          {TABS.map(([id, label]) => (
            <button key={id} className={`btn ${tab === id ? '' : 'btn-soft'}`} aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>
          ))}
        </div>

        {tab === 'vak' && !info && (
          <LumiSays mood="rustig">Hier komen kaartjes over het vak godsdienst of zedenleer dat je op school volgt. Je ouder kan dat instellen.</LumiSays>
        )}

        {visible === null ? (
          <p>Even laden…</p>
        ) : shown.length === 0 ? (
          (tab !== 'vak' || info) && <LumiSays mood="rustig">Deze kaartjes worden eerst nagekeken door een juf of meester. Daarna verschijnen ze hier.</LumiSays>
        ) : (
          <section className="grid gap-4" aria-label="Kaartjes">
            <ul className="grid gap-3 sm:grid-cols-2">
              {shown.map((c) => (
                <li key={c.id} className="card grid gap-2">
                  <div className="flex items-start gap-2">
                    <h2 className="display flex-1 text-xl"><span aria-hidden>{TOPIC_EMOJI[c.topic]}</span> {c.title}</h2>
                    <SpeakButton text={`${c.title}. ${c.text}`} label="Lees voor" />
                  </div>
                  <p className="text-lg">{c.text}</p>
                </li>
              ))}
            </ul>
            <button className="btn justify-self-start" onClick={() => setQuiz(shown)}>Doe de quiz</button>
          </section>
        )}
      </Page>
    </>
  );
}
