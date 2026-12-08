// Ouder/leerkracht (achter de oudergate): levensbeschouwelijke kaartjes nakijken.
// Stap 1: 'Klaarzetten' bewaart het kaartje als concept in contentRepo.
// Stap 2: een leerkracht van het vak keurt goed (naam + bevestiging).
// Kinderen zien enkel goedgekeurde kaartjes waarvan de tekst nog klopt.
import { useEffect, useState } from 'react';
import type { ReviewedContent } from '../../domain/types';
import { listContent, saveDraft, setReviewStatus } from '../../db/contentRepo';
import { Page, TopBar } from '../../components/ui';
import { RELIGION_CARDS, type ReligionCard } from '../../content/religions/cards';
import { SCHOOL_COURSES } from '../../content/religions/courses';
import { REVIEW_PREFIX, reviewDraft, reviewId, reviewState, reviewText, type ReviewState } from '../../content/religions/review';

const STATE_LABEL: Record<ReviewState, string> = {
  nieuw: 'Nog niet klaargezet',
  concept: 'Wacht op controle',
  goedgekeurd: 'Goedgekeurd',
  afgekeurd: 'Afgekeurd',
  gewijzigd: 'Gewijzigd sinds controle: opnieuw nakijken'
};

const GROUPS: { label: string; filter: (c: ReligionCard) => boolean }[] = [
  { label: 'Christendom (katholiek, protestants, orthodox, anglicaans)', filter: (c: ReligionCard) => c.courses.length > 1 },
  ...SCHOOL_COURSES.map((s) => ({ label: s.name, filter: (c: ReligionCard) => c.courses.length === 1 && c.courses[0] === s.id })),
  { label: 'Samen leven (voor iedereen)', filter: (c: ReligionCard) => c.courses.length === 0 && c.worldviews.includes('algemeen') },
  { label: 'Kennismaken met andere levensbeschouwingen', filter: (c: ReligionCard) => c.courses.length === 0 && !c.worldviews.includes('algemeen') }
];

export function ReligionReview({ onBack }: { onBack: () => void }) {
  const [stored, setStored] = useState<Map<string, ReviewedContent>>(new Map());
  const [msg, setMsg] = useState('');
  const reload = () => listContent().then((all) => setStored(new Map(all.filter((x) => x.id.startsWith(REVIEW_PREFIX)).map((x) => [x.id, x]))));
  useEffect(() => { reload(); }, []);

  async function prepareAll() {
    let n = 0;
    for (const c of RELIGION_CARDS) {
      const st = reviewState(c, stored.get(reviewId(c)));
      if (st === 'nieuw' || st === 'gewijzigd') { await saveDraft(reviewDraft(c)); n++; }
    }
    setMsg(n ? `${n} kaartjes klaargezet. Ze blijven verborgen tot een leerkracht ze goedkeurt.` : 'Alle kaartjes staan al klaar.');
    reload();
  }

  return (
    <>
      <TopBar title="Levensbeschouwing nakijken" onBack={onBack} />
      <Page>
        <section className="card mb-4 grid gap-2">
          <p>Deze kaartjes zijn <strong>concepten</strong>. Laat ze nakijken door een leerkracht van het vak (bijvoorbeeld de leerkracht godsdienst of zedenleer op school). Kinderen zien een kaartje pas na goedkeuring. Wijzigt een kaartje in een nieuwe versie van de app, dan verdwijnt het tot het opnieuw is nagekeken.</p>
          <p className="text-sm">De app bevat geen heilige teksten, gebeden of recitaties.</p>
          <button className="btn justify-self-start" onClick={prepareAll}>Alle kaartjes klaarzetten om na te kijken</button>
          {msg && <p role="status">{msg}</p>}
        </section>
        {GROUPS.map((g) => {
          const cards = RELIGION_CARDS.filter(g.filter);
          if (!cards.length) return null;
          return (
            <details key={g.label} className="card mb-3">
              <summary className="cursor-pointer text-xl font-bold">{g.label} ({cards.length})</summary>
              <ul className="mt-3 grid gap-3">
                {cards.map((c) => <Row key={c.id} card={c} stored={stored.get(reviewId(c))} onChange={reload} />)}
              </ul>
            </details>
          );
        })}
      </Page>
    </>
  );
}

function Row({ card, stored, onChange }: { card: ReligionCard; stored: ReviewedContent | undefined; onChange: () => void }) {
  const [reviewer, setReviewer] = useState('');
  const [note, setNote] = useState('');
  const [sure, setSure] = useState(false);
  const [err, setErr] = useState('');
  const state = reviewState(card, stored);

  async function decide(status: 'goedgekeurd' | 'afgekeurd') {
    setErr('');
    if (status === 'goedgekeurd' && !sure) { setErr('Vink eerst aan dat een leerkracht van dit vak het kaartje heeft nagekeken.'); return; }
    try {
      if (state === 'nieuw' || state === 'gewijzigd') await saveDraft(reviewDraft(card));
      await setReviewStatus(reviewId(card), status, reviewer, note);
      onChange();
    } catch (e) { setErr((e as Error).message); }
  }

  return (
    <li className="rounded-2xl border-2 p-3">
      <div className="flex flex-wrap items-baseline gap-2">
        <strong className="flex-1">{card.title}</strong>
        <span className={`rounded-full px-2 py-0.5 text-sm font-bold ${state === 'goedgekeurd' ? 'bg-green-100 text-green-900' : state === 'afgekeurd' ? 'bg-red-100 text-red-900' : 'bg-amber-100 text-amber-900'}`}>{STATE_LABEL[state]}</span>
      </div>
      <p className="mt-2 whitespace-pre-line">{reviewText(card)}</p>
      <p className="mt-1 text-sm">Bron: {card.source}{stored?.reviewer ? ` · ${STATE_LABEL[state]} door ${stored.reviewer}${stored.reviewNote ? `: ${stored.reviewNote}` : ''}` : ''}</p>
      <details className="mt-2">
        <summary className="cursor-pointer font-bold">Controleren</summary>
        <div className="mt-2 grid gap-2">
          <label className="grid gap-1">Naam van de leerkracht die controleert
            <input className="option" value={reviewer} onChange={(e) => setReviewer(e.target.value)} />
          </label>
          <label className="grid gap-1">Opmerking (optioneel)
            <input className="option" value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <label className="flex items-center gap-2"><input type="checkbox" className="h-6 w-6" checked={sure} onChange={(e) => setSure(e.target.checked)} /> Een leerkracht van dit vak heeft dit kaartje nagekeken.</label>
          {err && <p role="alert" className="font-bold text-red-700">{err}</p>}
          <div className="flex flex-wrap gap-2">
            <button className="btn" onClick={() => decide('goedgekeurd')}>Goedkeuren</button>
            <button className="btn btn-soft" onClick={() => decide('afgekeurd')}>Afkeuren</button>
          </div>
        </div>
      </details>
    </li>
  );
}
