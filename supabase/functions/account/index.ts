// Edge Function `account`: ouder wist het gezin en alle gekoppelde logins
// (ouder en tablets) in de cloud. Lokale gegevens wist de app zelf.
import { createClient } from 'npm:@supabase/supabase-js@2';

const env = (k: string) => Deno.env.get(k) ?? '';
const ORIGINS = env('ALLOWED_ORIGINS').split(',').map((s) => s.trim()).filter(Boolean);
const headers = (o: string | null) => ({
  'Access-Control-Allow-Origin': o && (ORIGINS.length === 0 || ORIGINS.includes(o)) ? o : ORIGINS[0] ?? '',
  'Access-Control-Allow-Headers': 'authorization, content-type, apikey, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json'
});

Deno.serve(async (req) => {
  const o = req.headers.get('Origin');
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: headers(o) });
  const userClient = createClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } });
  const { data: u } = await userClient.auth.getUser();
  if (!u?.user) return new Response(JSON.stringify({ ok: false }), { status: 401, headers: headers(o) });
  const admin = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'));
  const { data: me } = await admin.from('family_members').select('family_id, role').eq('user_id', u.user.id).maybeSingle();
  if (!me || me.role !== 'ouder') return new Response(JSON.stringify({ ok: false, message: 'Enkel een ouder kan dit.' }), { status: 403, headers: headers(o) });
  const { data: members } = await admin.from('family_members').select('user_id').eq('family_id', me.family_id);
  await admin.from('families').delete().eq('id', me.family_id); // cascade: alle gezinsgegevens
  for (const m of members ?? []) await admin.auth.admin.deleteUser(m.user_id as string);
  return new Response(JSON.stringify({ ok: true }), { status: 200, headers: headers(o) });
});
