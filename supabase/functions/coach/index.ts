// Edge Function `coach`: de enige plek die met de AI-dienst praat.
// - Controleert login en gezinslidmaatschap.
// - Kiest het model volgens de AI-stand van het gezin (zuinig/gebalanceerd/extra).
// - Reserveert het budget atomisch vóór de oproep (geen overschrijding bij gelijktijdige vragen).
// - Behandelt documenttekst als gegevens (bescherming tegen misleidende instructies).
// - Bewaart enkel tokens en kosten (geen vragen, antwoorden, foto's of stemmen).
import { createClient } from 'npm:@supabase/supabase-js@2';
import { buildMessages, chooseModel, costEur, MODEL_STERK, MODEL_ZUINIG, postProcess, systemPrompt, validateRequest, worstCaseEur } from '../_shared/coach-core.ts';
import { providerError, reserveError } from '../_shared/errors.ts';
import { mockProvider, type AiProvider } from '../_shared/provider.ts';
import { anthropicProvider } from './anthropic.ts';
import type { AiMode, CoachError, CoachResponse } from '../_shared/contract.ts';

const MAX_TOKENS = 4000;
const env = (k: string) => Deno.env.get(k) ?? '';
const ORIGINS = env('ALLOWED_ORIGINS').split(',').map((s) => s.trim()).filter(Boolean);
const USD_TO_EUR = Number(env('USD_TO_EUR') || '0.95'); // bewust iets hoog geschat
const MODELS = { zuinig: env('COACH_MODEL_ZUINIG') || MODEL_ZUINIG, sterk: env('COACH_MODEL_STERK') || MODEL_STERK };

function cors(origin: string | null): Record<string, string> {
  const allow = origin && (ORIGINS.includes(origin) || ORIGINS.length === 0) ? origin : ORIGINS[0] ?? '';
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Headers': 'authorization, content-type, apikey, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin'
  };
}
const json = (body: CoachResponse | CoachError | Record<string, unknown>, status: number, origin: string | null) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(origin), 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const fail = (code: CoachError['code'], message: string, status: number, origin: string | null) => json({ ok: false, code, message }, status, origin);

function provider(): AiProvider | null {
  const which = env('AI_PROVIDER') || 'anthropic';
  if (which === 'mock') return mockProvider();
  if (which === 'anthropic' && env('ANTHROPIC_API_KEY')) return anthropicProvider(env('ANTHROPIC_API_KEY'));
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
  const { data: member } = await admin.from('family_members').select('family_id, role').eq('user_id', u.user.id).maybeSingle();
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

  // Statuscontrole voor het testcentrum: kost niets, roept de AI-dienst niet aan.
  if ((body as { check?: unknown })?.check === true) {
    const { data: fam } = await admin.from('families').select('ai_enabled, ai_mode, monthly_budget_eur').eq('id', fid).single();
    return json({ ok: true, check: true, keyConfigured: !!env('ANTHROPIC_API_KEY'), provider: env('AI_PROVIDER') || 'anthropic', aiEnabled: fam?.ai_enabled === true, aiMode: fam?.ai_mode, models: MODELS }, 200, origin);
  }

  const v = validateRequest(body);
  if (!v.ok) return fail('ongeldig', v.message, 400, origin);
  const cr = v.req;

  const p = provider();
  if (!p) return fail('niet-ingesteld', 'De online coach is nog niet ingesteld.', 503, origin);

  const { data: fam } = await admin.from('families').select('ai_enabled, photos_to_ai, ai_mode, monthly_budget_eur').eq('id', fid).single();
  if (!fam?.ai_enabled) return fail('geen-toestemming', 'De online coach staat uit. Een ouder kan hem aanzetten.', 403, origin);
  if (cr.image && fam.photos_to_ai !== true) return fail('geen-toestemming', "Foto's naar de online coach sturen staat uit. Een ouder kan dit aanzetten.", 403, origin);

  // Kind-id enkel bewaren als het kind bij dit gezin hoort.
  let childId: string | null = null;
  if (cr.childId) {
    const { data: ch } = await admin.from('children').select('id').eq('id', cr.childId).eq('family_id', fid).maybeSingle();
    childId = ch ? cr.childId : null;
  }

  const choice = p.name === 'mock' ? { model: 'mock', effort: 'low' as const, reden: 'test' } : chooseModel((fam.ai_mode as AiMode) ?? 'gebalanceerd', cr, MODELS);
  const est = worstCaseEur(choice.model, cr, MAX_TOKENS, USD_TO_EUR);
  const { data: rid, error: rerr } = await admin.rpc('reserve_ai_call', { fid, child: childId, kind: cr.mode, model: choice.model, est });
  if (rerr || rid == null) {
    const r = reserveError(rerr?.message);
    return fail(r.code, r.message, r.code === 'dienst-fout' ? 500 : 429, origin);
  }

  try {
    const res = await p.call({ system: systemPrompt(cr.grade), messages: buildMessages(cr), maxTokens: MAX_TOKENS, model: choice.model, effort: choice.effort });
    const cost = costEur(res.model, res.inputTokens, res.outputTokens, USD_TO_EUR);
    await admin.rpc('finish_ai_call', { rid, model: res.model, in_tok: Math.round(res.inputTokens), out_tok: res.outputTokens, cost, ok: true });
    if (res.refused || !res.json) return fail('geweigerd', 'Daar kan ik niet mee helpen. Vraag het aan mama, papa of de juf.', 200, origin);
    const { data: spent } = await admin.from('ai_usage').select('cost_eur, estimated_eur, status').eq('family_id', fid).gte('at', new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1)).toISOString());
    const monthCost = ((spent ?? []) as { cost_eur: number; estimated_eur: number; status: string }[]).reduce((s, r) => s + Number(r.status === 'gereserveerd' ? r.estimated_eur : r.cost_eur), 0);
    return json({ ok: true, reply: postProcess(res.json, cr), usage: { model: res.model, inputTokens: Math.round(res.inputTokens), outputTokens: res.outputTokens, costEur: cost, monthCostEur: monthCost, monthBudgetEur: Number(fam.monthly_budget_eur), estimated: true } }, 200, origin);
  } catch (e) {
    await admin.rpc('finish_ai_call', { rid, model: choice.model, in_tok: 0, out_tok: 0, cost: 0, ok: false });
    const pe = providerError(e);
    // Geen inhoud of sleutel loggen: enkel het soort fout.
    console.error('coach: providerfout', pe.code, (e as { status?: number }).status ?? 'onbekend');
    return fail(pe.code, pe.message, pe.status, origin);
  }
});
