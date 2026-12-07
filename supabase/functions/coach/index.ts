// Edge Function `coach`: de enige plek die met de AI-dienst praat.
// - Controleert login en gezinslidmaatschap.
// - Controleert ouderlijke toestemming, maandbudget en limieten.
// - Behandelt documenttekst als gegevens (bescherming tegen misleidende instructies).
// - Bewaart enkel tokens en kosten (geen vragen, antwoorden, foto's of stemmen).
import { createClient } from 'npm:@supabase/supabase-js@2';
import { buildMessages, checkBudget, costEur, postProcess, systemPrompt, validateRequest, worstCaseEur } from '../_shared/coach-core.ts';
import { mockProvider, type AiProvider } from '../_shared/provider.ts';
import { anthropicProvider } from './anthropic.ts';
import type { CoachError, CoachResponse } from '../_shared/contract.ts';

const MAX_TOKENS = 4000;
const env = (k: string) => Deno.env.get(k) ?? '';
const ORIGINS = env('ALLOWED_ORIGINS').split(',').map((s) => s.trim()).filter(Boolean);
const USD_TO_EUR = Number(env('USD_TO_EUR') || '0.9');

function cors(origin: string | null): Record<string, string> {
  const allow = origin && ORIGINS.includes(origin) ? origin : ORIGINS[0] ?? '';
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Headers': 'authorization, content-type, apikey, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin'
  };
}
const json = (body: CoachResponse | CoachError, status: number, origin: string | null) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(origin), 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const fail = (code: CoachError['code'], message: string, status: number, origin: string | null) => json({ ok: false, code, message }, status, origin);

function provider(): AiProvider | null {
  const which = env('AI_PROVIDER') || 'anthropic';
  if (which === 'mock') return mockProvider();
  if (which === 'anthropic' && env('ANTHROPIC_API_KEY')) return anthropicProvider(env('ANTHROPIC_API_KEY'), env('COACH_MODEL') || 'claude-opus-5-5');
  return null;
}

Deno.serve(async (req) => {
  const origin = req.headers.get('Origin');
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
  if (req.method !== 'POST') return fail('ongeldig', 'Enkel POST.', 405, origin);
  if (ORIGINS.length && origin && !ORIGINS.includes(origin)) return fail('ongeldig', 'Onbekende herkomst.', 403, origin);

  const auth = req.headers.get('Authorization') ?? '';
  const userClient = createClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), { global: { headers: { Authorization: auth } } });
  const { data: u } = await userClient.auth.getUser();
  if (!u?.user) return fail('niet-aangemeld', 'Meld je eerst aan.', 401, origin);

  const admin = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'));
  const { data: member } = await admin.from('family_members').select('family_id').eq('user_id', u.user.id).maybeSingle();
  if (!member) return fail('niet-aangemeld', 'Dit toestel is niet gekoppeld aan een gezin.', 403, origin);
  const fid = member.family_id as string;

  let body: unknown;
  try {
    const raw = await req.text();
    if (raw.length > 2_500_000) return fail('ongeldig', 'Aanvraag te groot.', 413, origin);
    body = JSON.parse(raw);
  } catch {
    return fail('ongeldig', 'Geen geldige JSON.', 400, origin);
  }
  const v = validateRequest(body);
  if (!v.ok) return fail('ongeldig', v.message, 400, origin);
  const cr = v.req;

  const p = provider();
  if (!p) return fail('niet-ingesteld', 'De online coach is nog niet ingesteld (geen sleutel op de server).', 503, origin);

  const { data: fam } = await admin.from('families').select('ai_enabled, photos_to_ai, monthly_budget_eur, daily_ai_limit').eq('id', fid).single();
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
  const dayStart = new Date(now.getTime() - 24 * 3600_000).toISOString();
  const minuteStart = new Date(now.getTime() - 60_000).toISOString();
  const { data: usage } = await admin.from('ai_usage').select('at, cost_eur').eq('family_id', fid).gte('at', monthStart < dayStart ? monthStart : dayStart);
  const rows = (usage ?? []) as { at: string; cost_eur: number }[];
  const state = {
    monthCostEur: rows.filter((r) => r.at >= monthStart).reduce((s, r) => s + Number(r.cost_eur), 0),
    monthBudgetEur: Number(fam?.monthly_budget_eur ?? 0),
    callsToday: rows.filter((r) => r.at >= dayStart).length,
    dailyLimit: Number(fam?.daily_ai_limit ?? 0),
    callsLastMinute: rows.filter((r) => r.at >= minuteStart).length,
    aiEnabled: fam?.ai_enabled === true,
    photosAllowed: fam?.photos_to_ai === true
  };
  const check = checkBudget(state, cr, worstCaseEur(p.model, cr, MAX_TOKENS, USD_TO_EUR));
  if (!check.ok) return fail(check.code, check.message, 429, origin);

  try {
    const res = await p.call({ system: systemPrompt(cr.grade), messages: buildMessages(cr), maxTokens: MAX_TOKENS });
    const cost = costEur(p.model, res.inputTokens, res.outputTokens, USD_TO_EUR);
    await admin.from('ai_usage').insert({ family_id: fid, kind: cr.mode, model: res.model, input_tokens: Math.round(res.inputTokens), output_tokens: res.outputTokens, cost_eur: cost });
    if (res.refused || !res.json) return fail('geweigerd', 'Daar kan ik niet mee helpen. Vraag het aan mama, papa of de juf.', 200, origin);
    return json({ ok: true, reply: postProcess(res.json, cr), usage: { model: res.model, inputTokens: Math.round(res.inputTokens), outputTokens: res.outputTokens, costEur: cost, monthCostEur: state.monthCostEur + cost, monthBudgetEur: state.monthBudgetEur } }, 200, origin);
  } catch (e) {
    // Geen inhoud loggen: enkel het soort fout.
    console.error('coach: providerfout', (e as { status?: number }).status ?? 'onbekend');
    return fail('dienst-fout', 'De online coach is even niet bereikbaar. De oefencoach op de tablet werkt wel.', 502, origin);
  }
});
