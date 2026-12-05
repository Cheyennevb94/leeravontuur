import { useEffect, useState } from 'react';
import { BookOpen, Volume2 } from 'lucide-react';
import { useApp } from '../app/AppContext';
import * as repo from '../db/repo';
import { approvedContent } from '../db/contentRepo';
import type { ReviewedContent } from '../domain/types';
import { ARABIC_LEVELS, LETTERS, SURAHS, VALUES, WORDS } from '../content/arabicData';
import { arabicLesson, ARABIC_LESSONS_PER_LEVEL } from '../content/arabic';
import { letterForms } from '../content/arabicForms';
import { Page, TopBar, speak } from '../components/ui';
import { AudioPlayer } from '../components/AudioPlayer';
import { LumiSays } from '../components/art/Lumi';

type Tab = 'lessen' | 'letters' | 'soeras' | 'verhalen';

export function ArabicHome() {
  const { child, go } = useApp();
  const [done, setDone] = useState<Set<string>>(new Set());
  const [approved, setApproved] = useState<ReviewedContent[]>([]);
  const [tab, setTab] = useState<Tab>('lessen');
  const [letter, setLetter] = useState(0);
  useEffect(() => {
    if (!child) return;
    repo.byChild('results', child.id).then((r) => setDone(new Set(r.map((x) => x.lessonId))));
    approvedContent().then(setApproved);
  }, [child]);
  if (!child) return null;
  const lv = ARABIC_LEVELS[child.arabicLevel];
  const lessons = Array.from({ length: ARABIC_LESSONS_PER_LEVEL }, (_, i) => arabicLesson(child.arabicLevel, i + 1));
  const L = LETTERS[letter];
  const forms = letterForms(L);
  const letterAudio = approved.find((c) => c.type === 'audio-letter' && c.id === `audio-letter-${L.ch}`);
  const texts = approved.filter((c) => c.type === 'soera-tekst');
  const recits = approved.filter((c) => c.type === 'audio-recitatie');
  const stories = approved.filter((c) => c.type === 'verhaal');
  const words = WORDS.filter((w) => w.ar.includes(L.ch)).slice(0, 3);

  const TABS: [Tab, string][] = [['lessen', 'Lessen'], ['letters', 'Letterkaarten'], ['soeras', "Soera's"], ['verhalen', 'Verhalen en waarden']];

  return (
    <>
      <TopBar title="Arabisch" onBack={() => go({ name: 'home' })} />
      <Page>
        <p className="card mb-4 border-dashed text-base">De oefeningen Arabisch zijn nog <strong>niet gecontroleerd</strong> door een bevoegde Arabisch- of Koranleerkracht. Koranteksten, recitaties en verhalen zie je hier pas als een leerkracht ze heeft goedgekeurd.</p>
        <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Onderdelen Arabisch">
          {TABS.map(([id, label]) => (
            <button key={id} role="tab" aria-selected={tab === id} className={`btn ${tab === id ? '' : 'btn-soft'}`} onClick={() => setTab(id)}>{label}</button>
          ))}
        </div>

        {tab === 'lessen' && (
          <section className="card" role="tabpanel" aria-label="Lessen">
            <h2 className="display text-2xl">Niveau {lv.level + 1} van {ARABIC_LEVELS.length}: {lv.title}</h2>
            <p>{lv.baghdadiStep}</p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {lessons.map((l) => (
                <li key={l.id}><button className="lesson-card" data-done={done.has(l.id)} onClick={() => go({ name: 'lesson', lesson: l })}><span className="lesson-badge text-2xl" aria-hidden>{done.has(l.id) ? '✅' : '🌙'}</span> {l.title}</button></li>
              ))}
            </ul>
            <p className="mt-3 text-sm">Een ouder zet je naar het volgende niveau in het ouderdashboard, samen met je leerkracht. Bij Spelletjes vind je ook Arabische memory en letters verbinden.</p>
          </section>
        )}

        {tab === 'letters' && (
          <section className="grid gap-4" role="tabpanel" aria-label="Letterkaarten">
            <div className="card grid gap-4 md:grid-cols-[1fr_1.2fr]">
              <div className="grid place-items-center gap-2 rounded-3xl bg-soft p-6">
                <span className="ar text-[7rem] leading-none" lang="ar" dir="rtl">{L.ch}</span>
                <p className="text-2xl font-bold">{L.name}</p>
                <p>Klank: {L.sound}</p>
              </div>
              <div className="grid content-start gap-3">
                <h2 className="display text-2xl">Zo ziet {L.name} eruit in een woord</h2>
                <dl className="grid grid-cols-4 gap-2 text-center" dir="ltr">
                  {(['los', 'begin', 'midden', 'eind'] as const).map((k) => (
                    <div key={k} className="rounded-2xl border-2 p-2">
                      <dt className="text-sm font-bold">{k === 'los' ? 'Alleen' : k === 'begin' ? 'Begin' : k === 'midden' ? 'Midden' : 'Einde'}</dt>
                      <dd className="ar text-5xl" lang="ar" dir="rtl">{forms[k]}</dd>
                    </div>
                  ))}
                </dl>
                {!L.connectsLeft && <p className="text-sm">{L.name} maakt nooit een verbinding met de letter erna (naar links).</p>}
                {words.length > 0 && (
                  <p className="text-lg">Woorden: {words.map((w) => <span key={w.ar} className="mr-3 inline-block"><span className="ar text-3xl" lang="ar" dir="rtl">{w.ar}</span> {w.emoji} {w.nl}</span>)}</p>
                )}
                {letterAudio?.mediaId ? (
                  <div className="grid gap-1">
                    <AudioPlayer mediaId={letterAudio.mediaId} label={`letter ${L.name}`} />
                    <p className="text-sm">Opname: {letterAudio.source}. Nagekeken door {letterAudio.reviewer}.</p>
                  </div>
                ) : (
                  <div className="grid gap-1">
                    <button className="btn btn-soft justify-self-start" onClick={() => speak(L.ch, 'ar-SA')}><Volume2 aria-hidden /> Computerstem</button>
                    <p className="text-sm">Er is nog geen opname van je leerkracht. De computerstem kan anders klinken dan je leerkracht. Luister vooral naar je juf of meester.</p>
                  </div>
                )}
              </div>
            </div>
            <ul className="grid grid-cols-7 gap-2 sm:grid-cols-14" dir="rtl" aria-label="Alle letters">
              {LETTERS.map((l, i) => (
                <li key={l.ch}><button className="option ar !min-h-14 w-full !p-1 text-3xl" lang="ar" aria-pressed={i === letter} aria-label={`Letter ${l.name}`} onClick={() => setLetter(i)}>{l.ch}</button></li>
              ))}
            </ul>
          </section>
        )}

        {tab === 'soeras' && (
          <section className="grid gap-4" role="tabpanel" aria-label="Soera's">
            {texts.length === 0 && (
              <LumiSays mood="rustig">Hier komen de soera's die je leerkracht heeft nagekeken. Tot dan leer je ze samen met je juf, meester of ouder.</LumiSays>
            )}
            {SURAHS.map((s) => {
              const t = texts.find((c) => c.id === `soera-${s.nr}`);
              const rec = recits.filter((c) => c.id.startsWith(`recitatie-${s.nr}-`));
              return (
                <article key={s.nr} className="card">
                  <h2 className="display text-xl">Soera {s.nr}: {s.name} ({s.nl}), {s.verses} verzen</h2>
                  {t ? (
                    <>
                      <p className="ar mt-3 text-3xl leading-[2.4]" lang="ar" dir="rtl">{t.text}</p>
                      {t.translation && <p className="mt-3"><strong>Betekenis:</strong> {t.translation}</p>}
                      <p className="mt-2 text-sm">Bron: {t.source}. Rechten: {t.license}. Nagekeken door {t.reviewer}.</p>
                    </>
                  ) : <p className="mt-1 text-sm">Nog niet nagekeken door een leerkracht.</p>}
                  {rec.map((r) => r.mediaId && (
                    <div key={r.id} className="mt-3 grid gap-1">
                      <p className="font-bold">{r.title}</p>
                      <AudioPlayer mediaId={r.mediaId} label={r.title} />
                      <p className="text-sm">Bron: {r.source}. Rechten: {r.license}.</p>
                    </div>
                  ))}
                </article>
              );
            })}
          </section>
        )}

        {tab === 'verhalen' && (
          <section className="grid gap-4" role="tabpanel" aria-label="Verhalen en waarden">
            {stories.length === 0 && <LumiSays mood="rustig">De verhalen over profeten verschijnen hier zodra een leerkracht ze heeft nagekeken.</LumiSays>}
            {stories.map((s) => (
              <article key={s.id} className="card">
                <h2 className="display flex items-center gap-2 text-xl"><BookOpen aria-hidden /> {s.title}</h2>
                <p className="mt-2 whitespace-pre-line text-lg">{s.text}</p>
                {s.translation && <p className="mt-2 rounded-2xl bg-soft p-3"><strong>Wat leren we?</strong> {s.translation}</p>}
                <p className="mt-2 text-sm">Nagekeken door {s.reviewer}.</p>
              </article>
            ))}
            <div className="card">
              <h2 className="display text-xl">Mooie gewoontes</h2>
              <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                {VALUES.map((v) => <li key={v.q} className="rounded-2xl bg-soft p-3">{v.x}</li>)}
              </ul>
            </div>
          </section>
        )}
      </Page>
    </>
  );
}
