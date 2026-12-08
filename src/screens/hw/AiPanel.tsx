// Centraal AI-beheerpaneel: toestemming, AI-stand, budget en kostenoverzicht.
// Wordt gebruikt op de tablet (lokaal of als weergave van de cloud) en op de gsm.
import { useState } from 'react';
import { AlertTriangle, Euro } from 'lucide-react';
import { AI_MODE_INFO, BUDGET_PRESETS, MAX_BUDGET_EUR, budgetStatus, eur, groupCost, KIND_LABEL, MODEL_LABEL, monthRows, rowCost, warnText, type AiMode, type UsageRow } from '../../ai/budget';

export interface AiValues { aiEnabled: boolean; photosToAi: boolean; onlineSpeech: boolean; aiMode: AiMode; monthlyBudgetEur: number; dailyAiLimit: number }
const field = 'rounded-xl border-2 p-3 font-normal';
/** Korte bedragen voor knoppen: € 0, € 0,50, € 2. */
const euroLabel = (b: number) => `€ ${b.toFixed(b % 1 ? 2 : 0).replace('.', ',')}`;

export function AiControls({ v, onChange, readOnly, maxBudget }: { v: AiValues; onChange: (p: Partial<AiValues>) => void; readOnly?: boolean; maxBudget?: number | null }) {
  const custom = !BUDGET_PRESETS.includes(v.monthlyBudgetEur as (typeof BUDGET_PRESETS)[number]);
  const [own, setOwn] = useState(custom);
  const max = Math.min(maxBudget ?? MAX_BUDGET_EUR, MAX_BUDGET_EUR);
  return (
    <fieldset className="grid gap-4" disabled={readOnly}>
      <label className="flex items-start gap-3"><input type="checkbox" className="mt-1 size-6" checked={v.aiEnabled} onChange={(e) => onChange({ aiEnabled: e.target.checked, photosToAi: e.target.checked && v.photosToAi })} />
        <span><b>Online AI-coach toestaan.</b> Enkel tekst gaat naar onze eigen server, nadat namen, school, adres, e-mail en telefoonnummers weggehaald zijn. Aanbieder: Anthropic (Claude). Gesprekken worden niet bewaard; enkel het aantal woorden en de kosten.</span></label>
      <label className="flex items-start gap-3"><input type="checkbox" className="mt-1 size-6" disabled={readOnly || !v.aiEnabled} checked={v.photosToAi} onChange={(e) => onChange({ photosToAi: e.target.checked })} />
        <span><b>Foto's mogen naar de AI</b> (voor handschrift, Arabisch en moeilijke bladen). Je kind kan namen eerst zwart maken. Standaard uit.</span></label>
      <label className="flex items-start gap-3"><input type="checkbox" className="mt-1 size-6" checked={v.onlineSpeech} onChange={(e) => onChange({ onlineSpeech: e.target.checked })} />
        <span><b>Online spraakherkenning toestaan.</b> Als de tablet geen herkenning op het toestel zelf heeft, stuurt Chrome de opname naar Google. Standaard uit; typen werkt altijd.</span></label>

      <div className="grid gap-2" role="radiogroup" aria-label="AI-stand">
        <p className="font-bold">AI-stand</p>
        {(Object.keys(AI_MODE_INFO) as AiMode[]).map((m) => (
          <label key={m} className={`flex items-start gap-3 rounded-xl border-2 p-3 ${v.aiMode === m ? 'border-primary bg-soft' : ''}`}>
            <input type="radio" name="aimode" className="mt-1 size-5" checked={v.aiMode === m} onChange={() => onChange({ aiMode: m })} />
            <span><b>{AI_MODE_INFO[m].label}</b><br /><span className="text-sm">{AI_MODE_INFO[m].uitleg} ({AI_MODE_INFO[m].perVraag})</span></span>
          </label>
        ))}
      </div>

      <div className="grid gap-2">
        <p className="font-bold">Maandbudget</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Maandbudget kiezen">
          {BUDGET_PRESETS.map((b) => <button type="button" key={b} className={`btn !min-h-11 ${!own && v.monthlyBudgetEur === b ? '' : 'btn-soft'}`} disabled={b > max} aria-pressed={!own && v.monthlyBudgetEur === b} onClick={() => { setOwn(false); onChange({ monthlyBudgetEur: b }); }}>{euroLabel(b)}</button>)}
          <button type="button" className={`btn !min-h-11 ${own ? '' : 'btn-soft'}`} aria-pressed={own} onClick={() => setOwn(true)}>Eigen bedrag</button>
        </div>
        {own && <label className="grid gap-1 font-bold">Eigen bedrag (euro, max. {euroLabel(max)})<input type="number" min={0} max={max} step={0.1} className={field} value={v.monthlyBudgetEur} onChange={(e) => onChange({ monthlyBudgetEur: Math.max(0, Math.min(max, Number(e.target.value) || 0)) })} /></label>}
        <p className="rounded-xl bg-soft p-2 text-sm">Maximum: <b>{euroLabel(max)}</b> per gezin per maand. De server laat nooit meer toe, ook niet als hier of op een ander toestel meer staat.</p>
        {v.aiEnabled && v.monthlyBudgetEur <= 0 && <p className="rounded-xl bg-soft p-2 font-bold" role="status">Het budget staat op € 0: de online coach doet nog niets. Kies een bedrag (bijvoorbeeld € 1 of € 2) als je hem wil gebruiken.</p>}
        <label className="grid gap-1 font-bold">Maximum online vragen per dag<input type="number" min={0} max={200} className={field} value={v.dailyAiLimit} onChange={(e) => onChange({ dailyAiLimit: Math.max(0, Math.min(200, Math.round(Number(e.target.value) || 0))) })} /></label>
        <p className="text-sm">Standaard staat het budget op € 0: er wordt niets betaald tot jij een bedrag kiest. Voorstel: € 1 tot € 2 per maand en gebalanceerd. De server controleert het budget vóór elke vraag en houdt ook rekening met vragen die tegelijk binnenkomen. Je kind kan dit niet omzeilen.</p>
      </div>
    </fieldset>
  );
}

export function CostOverview({ rows, budget, childName }: { rows: UsageRow[]; budget: number; childName: (id: string) => string }) {
  const m = monthRows(rows);
  const spent = m.reduce((s, r) => s + rowCost(r), 0);
  const st = budgetStatus(spent, budget);
  const warn = warnText(st);
  const table = (title: string, groups: { key: string; calls: number; eur: number }[], label: (k: string) => string) => (
    <div>
      <h4 className="font-bold">{title}</h4>
      {groups.length === 0 ? <p className="text-sm">Nog geen gebruik.</p> : (
        <table className="w-full text-left text-sm"><thead><tr><th>Wat</th><th>Vragen</th><th>Geschat</th></tr></thead>
          <tbody>{groups.map((g) => <tr key={g.key}><td>{label(g.key)}</td><td>{g.calls}</td><td>{eur(g.eur)}</td></tr>)}</tbody></table>
      )}
    </div>
  );
  return (
    <section className="card grid gap-3" aria-labelledby="kosten">
      <h3 id="kosten" className="display flex items-center gap-2 text-xl"><Euro aria-hidden /> Kosten deze maand</h3>
      <p className="text-lg">Gebruikt: <b>{eur(spent)}</b> van {eur(budget)} · resterend <b>{eur(st.remaining)}</b></p>
      <div className="h-3 w-full overflow-hidden rounded-full bg-soft" role="progressbar" aria-valuenow={st.pct} aria-valuemin={0} aria-valuemax={100} aria-label="Deel van het budget gebruikt">
        <div className={`h-full ${st.warn >= 90 ? 'bg-red-600' : st.warn >= 75 ? 'bg-orange-500' : 'bg-primary'}`} style={{ width: `${st.pct}%` }} />
      </div>
      {warn && <p role="status" className="flex items-start gap-2 rounded-xl bg-soft p-2"><AlertTriangle aria-hidden className="shrink-0" /> {warn}</p>}
      <div className="grid gap-3 md:grid-cols-3">
        {table('Per model', groupCost(m, (r) => r.model), MODEL_LABEL)}
        {table('Per functie', groupCost(m, (r) => r.kind), (k) => KIND_LABEL[k] ?? k)}
        {table('Per kind', groupCost(m, (r) => r.childId ?? ''), (k) => (k === 'onbekend' || k === 'gezin' ? 'Niet gekoppeld' : childName(k)))}
      </div>
      <p className="text-xs">Dit zijn <b>geschatte</b> kosten, berekend uit het aantal woorden (tokens) met de prijzen van Anthropic en een voorzichtige wisselkoers. De echte factuur zie je in je Anthropic-account (console.anthropic.com › Billing) en kan enkele uren later bijgewerkt zijn. Lokale functies (tekstherkenning, voorlezen, rekencoach, dictee) kosten niets.</p>
    </section>
  );
}
