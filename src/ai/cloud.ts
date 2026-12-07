// Verbinding met de eigen Supabase-backend (optioneel). Enkel actief als de
// app gebouwd is met VITE_SUPABASE_URL en VITE_SUPABASE_ANON_KEY (publieke
// sleutel; de geheime sleutels staan enkel op de server).
import type { SupabaseClient } from '@supabase/supabase-js';
import type { CoachError, CoachRequest, CoachResponse } from '../../supabase/functions/_shared/contract.ts';
import { logAiUsage } from '../homework/hwRepo';
import { rowCost, type AiMode, type UsageRow } from './budget';

const URL_ = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

export const cloudConfigured = () => !!URL_ && !!KEY;

let client: Promise<SupabaseClient> | null = null;
export function supabase(): Promise<SupabaseClient> {
  if (!cloudConfigured()) return Promise.reject(new Error('Geen cloud ingesteld'));
  if (!client) client = import('@supabase/supabase-js').then(({ createClient }) => createClient(URL_, KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'leeravontuur-auth' } }));
  return client;
}

export interface CloudStatus {
  configured: boolean;
  signedIn: boolean;
  anonymous: boolean;
  familyId: string | null;
  role: 'ouder' | 'toestel' | null;
}

export async function cloudStatus(): Promise<CloudStatus> {
  const base: CloudStatus = { configured: cloudConfigured(), signedIn: false, anonymous: false, familyId: null, role: null };
  if (!base.configured) return base;
  try {
    const sb = await supabase();
    const { data } = await sb.auth.getSession();
    if (!data.session) return base;
    let { data: m } = await sb.from('family_members').select('family_id, role').eq('user_id', data.session.user.id).maybeSingle();
    // Ouder kwam binnen via de aanmeldlink: maak (eenmalig) het gezin aan.
    if (!m && !data.session.user.is_anonymous) {
      const { error } = await sb.rpc('create_family');
      if (!error) ({ data: m } = await sb.from('family_members').select('family_id, role').eq('user_id', data.session.user.id).maybeSingle());
    }
    return { ...base, signedIn: true, anonymous: !!data.session.user.is_anonymous, familyId: (m?.family_id as string) ?? null, role: (m?.role as CloudStatus['role']) ?? null };
  } catch {
    return base;
  }
}

/** Ouder: aanmelden met e-mail (eenmalige code of link, geen wachtwoord). */
export async function parentSendCode(email: string) {
  const sb = await supabase();
  // De standaardmail van Supabase bevat een aanmeldlink (een code vraagt eigen SMTP). De link brengt de ouder terug naar 'Ouder op gsm'.
  const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: `${location.origin}/?ouder=1` } });
  if (error) throw new Error('Kon de code niet sturen. Controleer het e-mailadres.');
}
export async function parentVerifyCode(email: string, token: string) {
  const sb = await supabase();
  const { error } = await sb.auth.verifyOtp({ email, token, type: 'email' });
  if (error) throw new Error('De code klopt niet of is verlopen.');
  const { error: e2 } = await sb.rpc('create_family');
  if (e2) throw new Error('Kon het gezin niet aanmaken.');
}
export async function createPairingCode(): Promise<string> {
  const sb = await supabase();
  const { data, error } = await sb.rpc('create_pairing_code');
  if (error) throw new Error('Kon geen koppelcode maken.');
  return data as string;
}
/** Tablet: anonieme login + koppelcode van de ouder. */
export async function pairDevice(code: string, label: string) {
  const sb = await supabase();
  const { data } = await sb.auth.getSession();
  if (!data.session) {
    const { error } = await sb.auth.signInAnonymously();
    if (error) throw new Error('Aanmelden lukte niet. Is er internet?');
  }
  const clean = code.replace(/[^0-9A-Za-z]/g, '').toUpperCase();
  const { data: fid, error } = await sb.rpc('redeem_pairing_code', { code: clean, label: label.slice(0, 40) });
  if (error && /Te veel pogingen/.test(error.message)) throw new Error('Te veel foute pogingen. Wacht 10 minuten en maak dan een nieuwe code op de gsm.');
  if (error && /al gekoppeld/.test(error.message)) throw new Error('Deze tablet is al gekoppeld.');
  if (error || !fid) throw new Error('Deze code klopt niet of is verlopen. Kijk de 8 cijfers na, of maak een nieuwe code op de gsm.');
}
export async function signOut() {
  const sb = await supabase();
  await sb.auth.signOut();
}

export async function familySettings() {
  const sb = await supabase();
  const { data } = await sb.from('families').select('*').maybeSingle();
  return data as null | FamilyCloud;
}
/** Bovengrens die de eigenaar server-side instelde (tabel app_limits). */
export async function ownerBudgetCap(): Promise<number | null> {
  const sb = await supabase();
  const { data } = await sb.from('app_limits').select('max_monthly_eur').maybeSingle();
  return data ? Number(data.max_monthly_eur) : null;
}
export interface FamilyCloud { id: string; ai_enabled: boolean; ai_consent_at: string | null; photos_to_ai: boolean; monthly_budget_eur: number; daily_ai_limit: number; ai_mode: AiMode; online_speech: boolean }
export async function saveFamilySettings(id: string, s: Omit<FamilyCloud, 'id' | 'ai_consent_at'> & { ai_consent_at?: string | null }) {
  const sb = await supabase();
  const { ai_enabled, photos_to_ai, monthly_budget_eur, daily_ai_limit, ai_mode, online_speech } = s;
  const { error } = await sb.from('families').update({ ai_enabled, photos_to_ai, monthly_budget_eur, daily_ai_limit, ai_mode, online_speech, ai_consent_at: ai_enabled ? s.ai_consent_at ?? new Date().toISOString() : null }).eq('id', id);
  if (error) throw new Error('Opslaan lukte niet (enkel een ouder kan dit).');
}
export async function cloudUsageRows(): Promise<UsageRow[]> {
  const sb = await supabase();
  const now = new Date();
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
  const { data } = await sb.from('ai_usage').select('at, kind, model, child_id, cost_eur, estimated_eur, status').gte('at', from).limit(5000);
  return ((data ?? []) as { at: string; kind: string; model: string; child_id: string | null; cost_eur: number; estimated_eur: number; status: UsageRow['status'] }[])
    .map((r) => ({ at: r.at, kind: r.kind, model: r.model, childId: r.child_id, costEur: Number(r.cost_eur), estimatedEur: Number(r.estimated_eur), status: r.status }));
}
export async function cloudUsageThisMonth(): Promise<{ calls: number; costEur: number }> {
  const rows = (await cloudUsageRows()).filter((r) => r.status !== 'mislukt');
  return { calls: rows.length, costEur: rows.reduce((s, r) => s + rowCost(r), 0) };
}
/** Testcentrum: controleert de AI-instelling op de server zonder betaalde aanvraag. */
export async function aiServerCheck(): Promise<{ ok: boolean; message: string; detail?: { keyConfigured: boolean; aiEnabled: boolean; aiMode?: string } }> {
  if (!cloudConfigured()) return { ok: false, message: 'Geen cloud ingesteld in deze versie.' };
  try {
    const sb = await supabase();
    const { data, error } = await sb.functions.invoke('coach', { body: { check: true } });
    if (error) return { ok: false, message: 'De server antwoordt niet of dit toestel is niet gekoppeld.' };
    const d = data as { keyConfigured: boolean; aiEnabled: boolean; aiMode?: string };
    if (!d.keyConfigured) return { ok: false, message: 'De AI-sleutel ontbreekt op de server.', detail: d };
    return { ok: true, message: d.aiEnabled ? `Server klaar (stand: ${d.aiMode ?? 'gebalanceerd'}).` : 'Server klaar, maar de online coach staat uit.', detail: d };
  } catch {
    return { ok: false, message: 'Geen verbinding met de server.' };
  }
}
export async function deleteCloudAccount() {
  const sb = await supabase();
  const { error } = await sb.functions.invoke('account', { body: {} });
  if (error) throw new Error('Wissen in de cloud lukte niet.');
  await sb.auth.signOut();
}

/** Roept de online coach aan. Logt kosten lokaal. Gooit nooit: geeft een fout terug. */
export async function askCoach(req: CoachRequest, childId?: string): Promise<CoachResponse | CoachError> {
  if (!cloudConfigured()) return { ok: false, code: 'niet-ingesteld', message: 'De online coach is niet ingesteld. De oefencoach op de tablet helpt je.' };
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, code: 'dienst-fout', message: 'Geen internet. De oefencoach op de tablet helpt je.' };
  try {
    const sb = await supabase();
    const { data, error } = await sb.functions.invoke('coach', { body: { ...req, childId: req.childId ?? childId } });
    if (error) {
      // supabase-js geeft bij een foutstatus de body in error.context
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const body = await (error as any).context?.json?.().catch(() => null);
      if (body && body.ok === false) return body as CoachError;
      return { ok: false, code: 'dienst-fout', message: 'De online coach is even niet bereikbaar.' };
    }
    const res = data as CoachResponse | CoachError;
    if (res.ok) {
      await logAiUsage({ childId, kind: req.mode, model: res.usage.model, inputTokens: res.usage.inputTokens, outputTokens: res.usage.outputTokens, costEur: res.usage.costEur });
      localStorage.setItem('leeravontuur-ai-budget', JSON.stringify({ spent: res.usage.monthCostEur, budget: res.usage.monthBudgetEur, at: new Date().toISOString() }));
    } else localStorage.setItem('leeravontuur-ai-laatste-fout', JSON.stringify({ code: res.code, at: new Date().toISOString() }));
    return res;
  } catch {
    return { ok: false, code: 'dienst-fout', message: 'De online coach is even niet bereikbaar.' };
  }
}
