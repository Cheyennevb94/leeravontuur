// Budget en kostenoverzicht voor het AI-beheerpaneel (pure functies, getest).
export type AiMode = 'zuinig' | 'gebalanceerd' | 'extra';
/** Maximum per gezin per maand (beslissing eigenaar 8/12/2026; server: app_limits). */
export const MAX_BUDGET_EUR = 2;
/** Standaard € 0: geen betaalde AI tot de ouder zelf een bedrag kiest. */
export const BUDGET_PRESETS = [0, 0.5, 1, 1.5, 2] as const;
export const AI_MODE_INFO: Record<AiMode, { label: string; uitleg: string; perVraag: string }> = {
  zuinig: { label: 'Zuinig', uitleg: 'Altijd het goedkope model (Claude Haiku 5.5). Goed voor uitleg, spelling en eenvoudige vragen. Handschrift en Arabisch lezen zijn minder nauwkeurig.', perVraag: 'ongeveer € 0,001 per vraag' },
  gebalanceerd: { label: 'Gebalanceerd (aanbevolen)', uitleg: 'Meestal het goedkope model. Het sterke model (Claude Opus 5.5) enkel voor foto\'s, handschrift, Arabisch lezen of als je kind na 3 pogingen nog vastzit.', perVraag: 'meestal € 0,001, soms € 0,02–0,05' },
  extra: { label: 'Extra ondersteuning', uitleg: 'Altijd het sterke model. Beste uitleg en herkenning, maar ongeveer 40 keer duurder.', perVraag: 'ongeveer € 0,02–0,05 per vraag' }
};

export interface UsageRow { at: string; kind: string; model: string; childId?: string | null; costEur: number; estimatedEur?: number; status?: 'gereserveerd' | 'afgerond' | 'mislukt' }

export interface BudgetStatus { spent: number; budget: number; remaining: number; pct: number; warn: 0 | 50 | 75 | 90 | 100 }
export function budgetStatus(spent: number, budget: number): BudgetStatus {
  const pct = budget <= 0 ? (spent > 0 ? 100 : 100) : Math.min(100, Math.round((spent / budget) * 100));
  const warn = budget <= 0 || spent >= budget ? 100 : pct >= 90 ? 90 : pct >= 75 ? 75 : pct >= 50 ? 50 : 0;
  return { spent, budget, remaining: Math.max(0, budget - spent), pct, warn };
}
export function warnText(s: BudgetStatus): string | null {
  if (s.budget <= 0) return 'Het budget staat op € 0: de online coach is uit. Alles op de tablet zelf blijft werken.';
  if (s.warn === 100) return 'Het maandbudget is op. Nieuwe online vragen worden geweigerd tot volgende maand of tot je het budget verhoogt.';
  if (s.warn) return `Let op: ${s.warn}% van het maandbudget is gebruikt.`;
  return null;
}

/** Kosten van een rij: een lopende reservering telt met de geschatte bovengrens. */
export const rowCost = (r: UsageRow) => (r.status === 'gereserveerd' ? r.estimatedEur ?? 0 : r.status === 'mislukt' ? 0 : r.costEur);

export function monthRows(rows: UsageRow[], now = new Date()): UsageRow[] {
  const m = now.toISOString().slice(0, 7);
  return rows.filter((r) => r.at.slice(0, 7) === m);
}
export function groupCost(rows: UsageRow[], key: (r: UsageRow) => string): { key: string; calls: number; eur: number }[] {
  const map = new Map<string, { key: string; calls: number; eur: number }>();
  for (const r of rows) {
    if (r.status === 'mislukt') continue;
    const k = key(r) || 'onbekend';
    const g = map.get(k) ?? { key: k, calls: 0, eur: 0 };
    g.calls++; g.eur += rowCost(r);
    map.set(k, g);
  }
  return [...map.values()].sort((a, b) => b.eur - a.eur);
}
export const MODEL_LABEL = (m: string) => (m.startsWith('claude-haiku') ? 'Claude Haiku (zuinig)' : m.startsWith('claude-opus') ? 'Claude Opus (sterk)' : m.startsWith('claude-sonnet') ? 'Claude Sonnet' : m);
export const KIND_LABEL: Record<string, string> = {
  uitleg: 'Uitleg', hint: 'Tip', gesprek: 'Gesprek', vergelijkbaar: 'Extra oefeningen', 'foto-lezen': 'Foto lezen', leesvragen: 'Leesvragen',
  'woord-uitleg': 'Woord uitleggen', voorbeeldzinnen: 'Voorbeeldzinnen', handschrift: 'Handschrift nakijken', 'arabisch-lezen': 'Arabisch lezen'
};
export const eur = (n: number) => n.toLocaleString('nl-BE', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: n > 0 && n < 1 ? 3 : 2 });
