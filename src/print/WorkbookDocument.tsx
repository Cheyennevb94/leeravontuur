// Afdrukbaar werkboek (A4). Wordt zowel in de app (afdrukken/PDF) als door
// scripts/make-pdfs.mjs (Chrome-PDF) gebruikt. Bevat geen kindgegevens.
import { getProgram } from '../content/program';
import { arabicLesson, ARABIC_LESSONS_PER_LEVEL } from '../content/arabic';
import { ARABIC_LEVELS, LETTERS } from '../content/arabicData';
import { letterForms } from '../content/arabicForms';
import { READING_TEXTS } from '../content/dutchData';
import { guideFor } from '../content/guides';
import type { Grade, Question, Subject, ThemeId } from '../domain/types';
import { ClockFace } from '../components/Clock';
import { Lumi } from '../components/art/Lumi';
import { WorldScene } from '../components/art/WorldScene';
import { FONT_LABEL, FONT_STACK, NO_ADAPTATIONS, firstSentence, markSyllables, shortInstruction, type Adaptations } from './adapt';
import { syllables as wordSyllables } from '../literacy/syllables';
import './workbookAdapt.css';
import type { CSSProperties } from 'react';

export interface Book { id: string; title: string; grade?: Grade; subject: Subject; arabicLevels?: number[]; theme: ThemeId }
export const WORKBOOKS: Book[] = [
  { id: 'rek2', title: 'Rekenen – 2de leerjaar', grade: 2, subject: 'rekenen', theme: 'ruimte' },
  { id: 'ned2', title: 'Nederlands – 2de leerjaar', grade: 2, subject: 'nederlands', theme: 'vlinder' },
  { id: 'wo2', title: 'Wereldoriëntatie – 2de leerjaar', grade: 2, subject: 'wo', theme: 'natuur' },
  { id: 'ar1', title: 'Arabisch en Koranvoorbereiding – startniveau', subject: 'arabisch', arabicLevels: [0, 1, 2, 3, 4, 5, 6], theme: 'magie' },
  { id: 'rek3', title: 'Rekenen – 3de leerjaar', grade: 3, subject: 'rekenen', theme: 'geometrie' },
  { id: 'ned3', title: 'Nederlands – 3de leerjaar', grade: 3, subject: 'nederlands', theme: 'oceaan' },
  { id: 'wo3', title: 'Wereldoriëntatie – 3de leerjaar', grade: 3, subject: 'wo', theme: 'dino' },
  { id: 'ar2', title: 'Arabisch en Koranvoorbereiding – vervolgniveau', subject: 'arabisch', arabicLevels: [7, 8, 9, 10, 11, 12, 13, 14], theme: 'regenboog' },
  // 7.0: rekenen en Nederlands voor het 1ste, 4de, 5de en 6de leerjaar.
  { id: 'rek1', title: 'Rekenen – 1ste leerjaar', grade: 1, subject: 'rekenen', theme: 'regenboog' },
  { id: 'ned1', title: 'Nederlands – 1ste leerjaar', grade: 1, subject: 'nederlands', theme: 'vlinder' },
  { id: 'rek4', title: 'Rekenen – 4de leerjaar', grade: 4, subject: 'rekenen', theme: 'ruimte' },
  { id: 'ned4', title: 'Nederlands – 4de leerjaar', grade: 4, subject: 'nederlands', theme: 'natuur' },
  { id: 'rek5', title: 'Rekenen – 5de leerjaar', grade: 5, subject: 'rekenen', theme: 'geometrie' },
  { id: 'ned5', title: 'Nederlands – 5de leerjaar', grade: 5, subject: 'nederlands', theme: 'oceaan' },
  { id: 'rek6', title: 'Rekenen – 6de leerjaar', grade: 6, subject: 'rekenen', theme: 'voetbal' },
  { id: 'ned6', title: 'Nederlands – 6de leerjaar', grade: 6, subject: 'nederlands', theme: 'dino' }
];

export interface Sheet { key: string; badge: string; heading: string; sub: string; goals: string[]; questions: Question[]; creative?: string }

export function sheetsFor(book: Book, from: number, to: number): Sheet[] {
  if (book.subject === 'arabisch') {
    return book.arabicLevels!.map((lv) => {
      const lessons = Array.from({ length: ARABIC_LESSONS_PER_LEVEL }, (_, i) => arabicLesson(lv, i + 1));
      return { key: `ar${lv}`, badge: `N${lv + 1}`, heading: `Niveau ${lv + 1}: ${ARABIC_LEVELS[lv].title}`, sub: `${ARABIC_LEVELS[lv].baghdadiStep}.`, goals: lessons[0].goals, questions: lessons.flatMap((l) => l.questions).slice(0, 8) };
    });
  }
  return getProgram(book.grade!)
    .filter((w) => w.week >= from && w.week <= to)
    .map((w) => {
      const lessons = w.lessons.filter((l) => l.subject === book.subject || (w.kind !== 'les' && l.title.includes('mix')));
      return {
        key: `w${w.week}`, badge: String(w.week), heading: w.title, sub: w.weekGoal,
        goals: [...new Set(lessons.flatMap((l) => l.goals).filter((g) => g.includes(book.subject === 'rekenen' ? '-rek-' : book.subject === 'nederlands' ? '-ned-' : '-wo-')))],
        questions: lessons.flatMap((l) => l.questions).filter((q) => q.subject === book.subject),
        creative: lessons.find((l) => l.creative)?.creative
      };
    })
    .filter((s) => s.questions.length > 0);
}

export function answerText(q: Question): string {
  switch (q.kind) {
    case 'choice': case 'listen': case 'input': return q.answer;
    case 'order': return q.answer.join(' ');
    case 'clock': return `${q.hours}:${String(q.minutes).padStart(2, '0')}`;
    case 'numberline': return String(q.answer);
  }
}

const isAr = (s: string) => /[؀-ۿ]/.test(s);

function PrintQuestion({ q, n, a = NO_ADAPTATIONS }: { q: Question; n: number; a?: Adaptations }) {
  const shown = adaptText(a.shortInstructions ? shortInstruction(q.prompt) : q.prompt, a);
  const text = q.visual?.startsWith('text:') ? READING_TEXTS.find((t) => t.id === q.visual!.slice(5)) : null;
  return (
    <li className="wb-q">
      <p className="wb-prompt"><span className="wb-num">{n}</span>{q.kind === 'listen' || q.speak ? `${shown} (Een volwassene leest het woord voor.)` : shown}</p>
      {text && <p className="wb-read">{text.emoji} <strong>{text.title}.</strong> {adaptText(text.text, a)}</p>}
      {q.visual && !q.visual.includes(':') && <p className={q.rtl || isAr(q.visual) ? 'ar wb-visual-ar' : 'wb-visual'} lang={q.rtl ? 'ar' : undefined} style={{ whiteSpace: 'pre' }}>{q.visual}</p>}
      {q.visual?.startsWith('clock:') && <ClockFace h={Number(q.visual.split(':')[1])} m={Number(q.visual.split(':')[2])} size={120} />}
      {(q.kind === 'choice' || q.kind === 'listen') && (
        <ul className="wb-options">{q.options.map((o) => <li key={o}><span className="wb-box" /> <span className={isAr(o) ? 'ar wb-opt-ar' : ''} lang={isAr(o) ? 'ar' : undefined}>{o}</span></li>)}</ul>
      )}
      {q.kind === 'input' && <div className="wb-answer"><span>Antwoord:</span><span className="wb-line" /></div>}
      {q.kind === 'order' && (<><p className="wb-tokens">{q.tokens.map((t, i) => <span key={i} className="wb-token">{t}</span>)}</p><div className="wb-answer"><span className="wb-line" /></div></>)}
      {q.kind === 'clock' && <><p className="text-sm">Teken de wijzers.</p><ClockFace h={12} m={0} size={120} /></>}
      {q.kind === 'numberline' && (
        <svg viewBox="0 0 440 50" className="h-14 w-full max-w-lg" aria-hidden>
          <line x1="10" y1="20" x2="430" y2="20" stroke="#000" strokeWidth="2" />
          {Array.from({ length: (q.max - q.min) / q.step + 1 }, (_, i) => i).map((i, _k, a) => <g key={i}><line x1={10 + (420 / (a.length - 1)) * i} y1="12" x2={10 + (420 / (a.length - 1)) * i} y2="28" stroke="#000" />{(i === 0 || i === a.length - 1) && <text x={10 + (420 / (a.length - 1)) * i} y="45" fontSize="12" textAnchor="middle">{q.min + i * q.step}</text>}</g>)}
        </svg>
      )}
    </li>
  );
}

/** Lettergreepmarkering enkel als de ouder dat koos (nooit in antwoordopties: die kunnen spelling verklappen). */
function adaptText(text: string, a: Adaptations): string {
  return a.on && a.syllables ? markSyllables(text) : text;
}

function GuideBox({ goal, grade, a = NO_ADAPTATIONS }: { goal: string; grade: Grade; a?: Adaptations }) {
  const g = guideFor(goal, grade);
  const short = a.on && a.shortInstructions;
  return (
    <aside className="wb-guide">
      <p className="wb-guide-title"><Lumi size={34} mood="denkt" /> Zo doe je het: {g.title}</p>
      <p>{short ? firstSentence(g.uitleg) : g.uitleg}</p>
      <ol>{(short ? g.voorbeeld.slice(0, 2) : g.voorbeeld).map((s, i) => <li key={i}>{s}</li>)}</ol>
      {!short && <p className="wb-tip">Tip: {g.tip}</p>}
    </aside>
  );
}

/** Persoonlijke lees- en spellingoefeningen met de eigen woorden van het kind. */
function PersonalWords({ words, a }: { words: string[]; a: Adaptations }) {
  return (
    <>
      <section className="print-page wb-page" data-testid="wb-personal">
        <header className="wb-head"><Lumi size={60} mood="rustig" /><div><h2 className="wb-h2">Mijn eigen woorden</h2><p>Lees het woord. Schrijf het twee keer.</p></div></header>
        <ol className="wb-pw">
          {words.map((w) => (
            <li key={w} className="wb-pw-row">
              <span className="wb-pw-word">{a.syllables ? markSyllables(w) : w}</span>
              <span className="wb-pw-read" aria-label="drie keer gelezen"><span className="wb-box" /> <span className="wb-box" /> <span className="wb-box" /></span>
              <span className="wb-line" /><span className="wb-line" />
            </li>
          ))}
        </ol>
      </section>
      <section className="print-page wb-page">
        <h2 className="wb-h2">Mijn eigen woorden in een zin</h2>
        <p>Kies een woord. Maak er een zin mee.</p>
        <div className="wb-pw-sentences">{Array.from({ length: 6 }, (_, i) => <div key={i} className="wb-answer"><span className="wb-line wb-line-long" /></div>)}</div>
        <h2 className="wb-h2 mt-6">Klap de woorden</h2>
        <p>Hoeveel stukjes hoor je? Kleur zoveel bolletjes.</p>
        <ul className="wb-pw-clap">{words.slice(0, 8).map((w) => <li key={w}><span>{w}</span> <span aria-hidden>{'○ '.repeat(Math.max(2, Math.min(5, wordSyllables(w.split(' ')[0]).length + 1))).trim()}</span></li>)}</ul>
      </section>
    </>
  );
}

function ArabicLetterTable() {
  return (
    <section className="print-page wb-page">
      <h2 className="wb-h2">Letters en hun vormen</h2>
      <p>Een letter ziet er anders uit vooraan, in het midden of achteraan een woord. Zes letters verbinden nooit met de letter erna: <span className="ar" lang="ar" dir="rtl">ا د ذ ر ز و</span>.</p>
      <table className="wb-artable">
        <thead><tr><th>Naam</th><th>Alleen</th><th>Begin</th><th>Midden</th><th>Einde</th></tr></thead>
        <tbody>
          {LETTERS.map((l) => {
            const f = letterForms(l);
            return <tr key={l.ch}><td>{l.name}</td>{(['los', 'begin', 'midden', 'eind'] as const).map((k) => <td key={k} className="ar" lang="ar" dir="rtl">{f[k]}</td>)}</tr>;
          })}
        </tbody>
      </table>
    </section>
  );
}

function ArabicTracing({ levels }: { levels: number[] }) {
  const letters = levels[0] <= 2 ? LETTERS : LETTERS.slice(0, 14);
  return (
    <section className="print-page wb-page">
      <h2 className="wb-h2">Letters overtrekken</h2>
      <p>Trek de grijze letter over en schrijf hem daarna zelf, van rechts naar links.</p>
      <div className="wb-trace">
        {letters.slice(0, 14).map((l) => (
          <div key={l.ch} className="wb-trace-row" dir="rtl">
            <span className="ar wb-trace-model" lang="ar">{l.ch}</span>
            <span className="ar wb-trace-ghost" lang="ar">{l.ch}</span>
            <span className="ar wb-trace-ghost" lang="ar">{l.ch}</span>
            <span className="wb-trace-free" />
            <span className="wb-trace-name" dir="ltr">{l.name}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

export function WorkbookDocument({ book, from, to, adapt = NO_ADAPTATIONS }: { book: Book; from: number; to: number; adapt?: Adaptations }) {
  const a: Adaptations = book.subject === 'arabisch' ? { ...adapt, syllables: false } : adapt;
  const sheets = sheetsFor(book, from, to);
  const grade = book.grade ?? 2;
  const range = book.subject === 'arabisch' ? `Niveaus ${book.arabicLevels![0] + 1} tot ${book.arabicLevels!.at(-1)! + 1}` : from === to ? `Weekblad week ${from}` : `Week ${from} tot ${to}`;
  const cardsFor = sheets.length > 4 ? Array.from({ length: Math.ceil(sheets.length / 4) }, (_, i) => sheets.slice(i * 4, i * 4 + 4)) : [sheets];
  return (
    <div className={`workbook${a.on ? ' wb-adapt' : ''}`} data-testid="workbook" data-pages-ready="true"
      data-large={a.on && a.large ? 'true' : undefined} data-spacious={a.on && a.spacious ? 'true' : undefined} data-bw={a.on && a.blackWhite ? 'true' : undefined}
      style={a.on && a.font !== 'standaard' ? ({ '--wb-font': FONT_STACK[a.font] } as CSSProperties) : undefined}>
      <section className="print-page wb-cover">
        <div className="wb-cover-scene"><WorldScene theme={book.theme} /></div>
        <div className="wb-cover-text">
          <p className="wb-brand">Mijn Leeravontuur</p>
          <h1 className="wb-title">{book.title}</h1>
          <p className="wb-range">{range}</p>
          {a.on && <p className="wb-range" data-testid="wb-adapted">Aangepaste versie: {[a.large && 'grote letters', a.spacious && 'meer ruimte', a.syllables && 'lettergrepen', FONT_LABEL[a.font] !== 'Standaard' && FONT_LABEL[a.font]].filter(Boolean).join(', ')}</p>}
          <Lumi size={150} mood="zwaait" />
          <p className="wb-name">Dit werkboek is van: <span className="wb-line wb-name-line" /></p>
        </div>
      </section>

      <section className="print-page wb-page">
        <h2 className="wb-h2">Voor ouders en leerkrachten</h2>
        <ul className="wb-list">
          <li>Elke week begint met een korte uitleg en een voorbeeld. Lees die samen.</li>
          <li>Per week staan er oefeningen met ruimte om te schrijven. Zoveel als het kind aankan is genoeg.</li>
          <li>De oplossingen staan apart achteraan, zodat het kind ze niet meteen ziet.</li>
          <li>Achteraan zitten beloningskaartjes om uit te knippen: voor inzet, niet voor een perfecte score.</li>
          <li>De leerdoelen volgen een eigen verdeling naar de Vlaamse minimumdoelen (ankerpunten einde 4de en 6de leerjaar). Stem af met het leerplan van de school.</li>
          {a.on && <li><strong>Aangepaste versie.</strong> Gekozen door de ouder: {[a.large && 'grotere letters', a.spacious && 'meer regelafstand en schrijfruimte', a.shortInstructions && 'korte instructies', a.syllables && 'lettergrepen gemarkeerd met ·', a.separateAnswers && 'aparte antwoordbladen', a.blackWhite && 'zwart-wit', `lettertype ${FONT_LABEL[a.font]}`].filter(Boolean).join(', ')}. Dit is een comfortkeuze, geen behandeling.</li>}
          {book.subject === 'arabisch' && <li><strong>Arabisch:</strong> dit werkboek bevat geen Koranttekst. De oefeningen zijn nog niet nagekeken door een bevoegde Arabisch- of Koranleerkracht.</li>}
        </ul>
      </section>

      {a.on && a.personalWords.length > 0 && <PersonalWords words={a.personalWords} a={a} />}

      {book.subject === 'arabisch' && <><ArabicLetterTable /><ArabicTracing levels={book.arabicLevels!} /></>}

      {sheets.map((s) => (
        <section key={s.key} className="print-page wb-page">
          <header className="wb-head">
            <span className="wb-badge">{book.subject === 'arabisch' ? s.badge : <><small>week</small>{s.badge}</>}</span>
            <div><h2 className="wb-h2">{s.heading}</h2><p>{a.on && a.shortInstructions ? firstSentence(s.sub) : s.sub}</p></div>
            {a.on && <span className="wb-head-art"><Lumi size={52} mood="blij" /></span>}
          </header>
          {s.goals[0] && <GuideBox goal={s.goals[0]} grade={grade} a={a} />}
          <ol className="wb-qs">{s.questions.map((q, i) => <PrintQuestion key={q.id} q={q} n={i + 1} a={a} />)}</ol>
          {s.creative && (
            <div className="wb-creative"><p><strong>Creatieve opdracht:</strong> {s.creative}</p><div className="wb-draw" /></div>
          )}
          <p className="wb-feel">Hoe ging het deze week? Kleur een gezichtje: 😀 🙂 😕</p>
        </section>
      ))}

      {a.on && a.separateAnswers ? sheets.map((s) => (
        <section key={`sol-${s.key}`} className="print-page wb-page wb-answer-sheet" data-testid="wb-answer-sheet">
          <h2 className="wb-h2">Antwoordblad – {book.subject === 'arabisch' ? s.heading : `week ${s.badge}`}</h2>
          <p>Voor de volwassene. Kijk samen na en benoem wat al goed gaat.</p>
          <ol>{s.questions.map((q) => <li key={q.id}><span className={isAr(answerText(q)) ? 'ar' : ''} lang={isAr(answerText(q)) ? 'ar' : undefined}>{answerText(q)}</span></li>)}</ol>
        </section>
      )) : (
      <section className="print-page wb-page wb-solutions">
        <h2 className="wb-h2">Oplossingen (voor ouders)</h2>
        <div className="wb-sol-grid">
          {sheets.map((s) => (
            <div key={s.key} className="wb-sol">
              <h3>{book.subject === 'arabisch' ? s.heading : `Week ${s.badge}`}</h3>
              <ol>{s.questions.map((q) => <li key={q.id}><span className={isAr(answerText(q)) ? 'ar' : ''} lang={isAr(answerText(q)) ? 'ar' : undefined}>{answerText(q)}</span></li>)}</ol>
            </div>
          ))}
        </div>
      </section>
      )}

      <section className="print-page wb-page">
        <h2 className="wb-h2">Beloningskaartjes</h2>
        <p>Knip uit en geef een kaartje na elk blok weken. Het gaat om doorzetten, niet om alles juist hebben.</p>
        <div className="wb-cards">
          {cardsFor.slice(0, 8).map((group, i) => (
            <div key={i} className="wb-card">
              <Lumi size={56} mood="juicht" />
              <p className="wb-card-title">Goed gewerkt!</p>
              <p>{book.subject === 'arabisch' ? `${group[0]?.heading ?? ''}` : `Week ${group[0]?.badge}${group.length > 1 ? ` tot ${group.at(-1)!.badge}` : ''}`}</p>
              <p className="wb-card-sign">Handtekening: ________</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
