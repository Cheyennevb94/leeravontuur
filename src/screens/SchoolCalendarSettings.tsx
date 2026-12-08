// Ouderinstelling: Vlaamse schoolkalender bekijken en schoolspecifieke vrije
// dagen (pedagogische studiedagen, facultatieve vrije dagen) toevoegen.
import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { MONTHS, schoolToday, shortDate, type Period, type PeriodKind } from '../domain/schoolCalendar';
import { uid } from '../domain/rng';

const KIND_LABEL: Record<PeriodKind, string> = { vakantie: 'Vakantie', feestdag: 'Feestdag', studiedag: 'Pedagogische studiedag', facultatief: 'Facultatieve vrije dag', andere: 'Andere vrije dag' };

export function SchoolDaysEditor({ value, onChange }: { value: Period[]; onChange: (v: Period[]) => void }) {
  const st = schoolToday(undefined, value);
  const [draft, setDraft] = useState<{ from: string; to: string; kind: PeriodKind; name: string }>({ from: st.today, to: st.today, kind: 'studiedag', name: '' });
  const [msg, setMsg] = useState('');
  const official = st.year.periods.filter((p) => p.source === 'officieel');
  function add() {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.from) || !/^\d{4}-\d{2}-\d{2}$/.test(draft.to) || draft.to < draft.from) return setMsg('Kies een geldige begin- en einddatum.');
    const name = draft.name.trim().slice(0, 60) || KIND_LABEL[draft.kind];
    if (value.some((p) => p.from === draft.from && p.to === draft.to && p.name === name)) return setMsg('Die dag staat er al in.');
    onChange([...value, { id: uid(), kind: draft.kind, name, from: draft.from, to: draft.to, source: 'ouder' as const }].sort((a, b) => a.from.localeCompare(b.from)));
    setMsg('Toegevoegd. Vergeet niet te bewaren.');
  }
  return (
    <section className="card grid gap-3" aria-labelledby="schoolkal">
      <h3 id="schoolkal" className="text-xl font-bold">Schoolkalender {st.year.label}</h3>
      <p className="text-sm">Vandaag: {Number(st.today.slice(8))} {MONTHS[st.month]}, leerweek {st.week}{st.holiday ? `, ${st.holiday.name}` : ''}. In vakanties is oefenen vrijblijvend.</p>
      {st.year.verified ? (
        <details>
          <summary className="cursor-pointer font-bold">Officiële vakanties en vrije dagen (Vlaanderen)</summary>
          <ul className="mt-2 grid gap-1 text-sm">{official.map((p) => <li key={p.id}>{p.name}: {shortDate(p.from)}{p.to !== p.from ? ` t.e.m. ${shortDate(p.to)}` : ''}</li>)}</ul>
          <p className="mt-1 text-xs">Bron: vlaanderen.be, schoolvakanties (gecontroleerd op 8 december 2026).</p>
        </details>
      ) : (
        <p className="text-sm">De officiële vakanties van dit schooljaar zitten nog niet in de app. Voeg ze hieronder toe, of wacht op een update.</p>
      )}
      <fieldset className="grid gap-2 sm:grid-cols-2">
        <legend className="font-bold">Vrije dag van de school toevoegen</legend>
        <label className="grid gap-1 text-sm">Soort<select className="option" value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value as PeriodKind })}>{(['studiedag', 'facultatief', 'andere', 'vakantie'] as PeriodKind[]).map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}</select></label>
        <label className="grid gap-1 text-sm">Naam (optioneel)<input className="option" maxLength={60} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="bv. Studiedag" /></label>
        <label className="grid gap-1 text-sm">Van<input className="option" type="date" value={draft.from} onChange={(e) => setDraft({ ...draft, from: e.target.value, to: draft.to < e.target.value ? e.target.value : draft.to })} /></label>
        <label className="grid gap-1 text-sm">Tot en met<input className="option" type="date" min={draft.from} value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} /></label>
      </fieldset>
      <div className="flex flex-wrap items-center gap-2"><button type="button" className="btn btn-soft" onClick={add}><Plus aria-hidden /> Toevoegen</button><span role="status" className="text-sm">{msg}</span></div>
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {value.map((p) => (
            <li key={p.id}><button type="button" className="option !min-h-10" aria-label={`${p.name} verwijderen`} onClick={() => onChange(value.filter((x) => x.id !== p.id))}>{p.name}: {shortDate(p.from)}{p.to !== p.from ? `–${shortDate(p.to)}` : ''} <X aria-hidden size={16} className="inline" /></button></li>
          ))}
        </ul>
      )}
    </section>
  );
}
