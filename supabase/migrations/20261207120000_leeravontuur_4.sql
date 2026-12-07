-- Mijn Leeravontuur 4.0: gezinnen, koppeling gsm-tablet, woordenlijsten,
-- huiswerk, toetsen, samenvattingen en AI-gebruik. Geen foto's, geen
-- stemopnames, geen leerresultaten per vraag. Alles met Row Level Security.

create extension if not exists pgcrypto with schema extensions;

create table public.families (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  ai_enabled boolean not null default false,
  ai_consent_at timestamptz,
  photos_to_ai boolean not null default false,
  monthly_budget_eur numeric(6,2) not null default 5 check (monthly_budget_eur >= 0 and monthly_budget_eur <= 100),
  daily_ai_limit integer not null default 40 check (daily_ai_limit >= 0 and daily_ai_limit <= 200)
);

create table public.family_members (
  family_id uuid not null references public.families(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('ouder', 'toestel')),
  device_label text check (char_length(device_label) <= 40),
  created_at timestamptz not null default now(),
  primary key (family_id, user_id)
);
create unique index family_members_one_family on public.family_members(user_id);

create table public.pairing_codes (
  code_hash text primary key,
  family_id uuid not null references public.families(id) on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz
);

create table public.children (
  id text primary key check (char_length(id) between 8 and 80),
  family_id uuid not null references public.families(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 20),
  grade smallint not null check (grade in (2, 3)),
  updated_at timestamptz not null default now()
);

create table public.word_lists (
  id text primary key check (char_length(id) between 8 and 80),
  family_id uuid not null references public.families(id) on delete cascade,
  child_id text not null references public.children(id) on delete cascade,
  title text not null check (char_length(title) <= 60),
  week text not null check (week ~ '^\d{4}-W\d{2}$'),
  test_date date,
  words jsonb not null default '[]' check (jsonb_typeof(words) = 'array' and jsonb_array_length(words) <= 60),
  source text not null default 'gsm',
  deleted boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.homework_items (
  id text primary key check (char_length(id) between 8 and 80),
  family_id uuid not null references public.families(id) on delete cascade,
  child_id text not null references public.children(id) on delete cascade,
  title text not null check (char_length(title) <= 80),
  subject text not null check (subject in ('rekenen', 'nederlands', 'wo', 'arabisch', 'onbekend')),
  body text not null default '' check (char_length(body) <= 6000),
  deleted boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.planned_tests (
  id text primary key check (char_length(id) between 8 and 80),
  family_id uuid not null references public.families(id) on delete cascade,
  child_id text not null references public.children(id) on delete cascade,
  title text not null check (char_length(title) <= 80),
  subject text not null check (subject in ('rekenen', 'nederlands', 'wo', 'arabisch', 'onbekend')),
  test_date date not null,
  word_list_id text,
  note text check (char_length(note) <= 300),
  deleted boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Samenvatting voor het ouderdashboard op de gsm (cijfers, geen gesprekken).
create table public.progress_summaries (
  child_id text primary key references public.children(id) on delete cascade,
  family_id uuid not null references public.families(id) on delete cascade,
  payload jsonb not null check (pg_column_size(payload) < 20000),
  updated_at timestamptz not null default now()
);

create table public.ai_usage (
  id bigint generated always as identity primary key,
  family_id uuid not null references public.families(id) on delete cascade,
  at timestamptz not null default now(),
  kind text not null,
  model text not null,
  input_tokens integer not null,
  output_tokens integer not null,
  cost_eur numeric(10,5) not null
);
create index ai_usage_family_at on public.ai_usage(family_id, at);

-- ---------- Hulpfuncties ----------
create or replace function public.my_family() returns uuid
language sql stable security definer set search_path = '' as $$
  select family_id from public.family_members where user_id = auth.uid()
$$;
create or replace function public.is_parent(fid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.family_members where family_id = fid and user_id = auth.uid() and role = 'ouder')
$$;
revoke all on function public.my_family() from public, anon;
revoke all on function public.is_parent(uuid) from public, anon;
grant execute on function public.my_family() to authenticated;
grant execute on function public.is_parent(uuid) to authenticated;

-- Ouder maakt een gezin (enkel met een echte, niet-anonieme login).
create or replace function public.create_family() returns uuid
language plpgsql security definer set search_path = '' as $$
declare fid uuid;
begin
  if auth.uid() is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'Enkel een ouder met een account kan een gezin maken';
  end if;
  select family_id into fid from public.family_members where user_id = auth.uid();
  if fid is not null then return fid; end if;
  insert into public.families default values returning id into fid;
  insert into public.family_members(family_id, user_id, role) values (fid, auth.uid(), 'ouder');
  return fid;
end $$;

-- Ouder maakt een koppelcode (8 tekens, 10 minuten geldig, eenmalig).
create or replace function public.create_pairing_code() returns text
language plpgsql security definer set search_path = '' as $$
declare fid uuid; code text; alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; i int;
begin
  fid := public.my_family();
  if fid is null or not public.is_parent(fid) then raise exception 'Enkel een ouder kan een koppelcode maken'; end if;
  delete from public.pairing_codes where family_id = fid or expires_at < now();
  code := '';
  for i in 1..8 loop
    code := code || substr(alphabet, 1 + (get_byte(extensions.gen_random_bytes(1), 0) % 32), 1);
  end loop;
  insert into public.pairing_codes(code_hash, family_id, expires_at)
    values (encode(extensions.digest(code, 'sha256'), 'hex'), fid, now() + interval '10 minutes');
  return code;
end $$;

-- Tablet (anonieme login) wordt lid met een geldige code.
create or replace function public.redeem_pairing_code(code text, label text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare rec public.pairing_codes%rowtype;
begin
  if auth.uid() is null then raise exception 'Niet aangemeld'; end if;
  if exists (select 1 from public.family_members where user_id = auth.uid()) then raise exception 'Dit toestel is al gekoppeld'; end if;
  select * into rec from public.pairing_codes
    where code_hash = encode(extensions.digest(upper(trim(code)), 'sha256'), 'hex') and used_at is null and expires_at > now()
    for update;
  if not found then raise exception 'Code ongeldig of verlopen'; end if;
  update public.pairing_codes set used_at = now() where code_hash = rec.code_hash;
  insert into public.family_members(family_id, user_id, role, device_label) values (rec.family_id, auth.uid(), 'toestel', left(coalesce(label, 'Tablet'), 40));
  return rec.family_id;
end $$;

-- Ouder wist alle gegevens van het gezin in de cloud.
create or replace function public.delete_family_data() returns void
language plpgsql security definer set search_path = '' as $$
declare fid uuid;
begin
  fid := public.my_family();
  if fid is null or not public.is_parent(fid) then raise exception 'Enkel een ouder kan dit'; end if;
  delete from public.families where id = fid; -- cascade naar alle tabellen
end $$;

revoke all on function public.create_family() from public, anon;
revoke all on function public.create_pairing_code() from public, anon;
revoke all on function public.redeem_pairing_code(text, text) from public, anon;
revoke all on function public.delete_family_data() from public, anon;
grant execute on function public.create_family() to authenticated;
grant execute on function public.create_pairing_code() to authenticated;
grant execute on function public.redeem_pairing_code(text, text) to authenticated;
grant execute on function public.delete_family_data() to authenticated;

-- ---------- Row Level Security ----------
alter table public.families enable row level security;
alter table public.family_members enable row level security;
alter table public.pairing_codes enable row level security;
alter table public.children enable row level security;
alter table public.word_lists enable row level security;
alter table public.homework_items enable row level security;
alter table public.planned_tests enable row level security;
alter table public.progress_summaries enable row level security;
alter table public.ai_usage enable row level security;

create policy fam_select on public.families for select to authenticated using (id = public.my_family());
create policy fam_update on public.families for update to authenticated using (public.is_parent(id)) with check (public.is_parent(id));

create policy mem_select on public.family_members for select to authenticated using (family_id = public.my_family());
create policy mem_delete on public.family_members for delete to authenticated using (public.is_parent(family_id) and role = 'toestel');
-- pairing_codes: geen policies = enkel via de functies hierboven.

create policy ch_all on public.children for all to authenticated using (family_id = public.my_family()) with check (family_id = public.my_family());
create policy wl_all on public.word_lists for all to authenticated using (family_id = public.my_family()) with check (family_id = public.my_family());
create policy hw_all on public.homework_items for all to authenticated using (family_id = public.my_family()) with check (family_id = public.my_family());
create policy pt_all on public.planned_tests for all to authenticated using (family_id = public.my_family()) with check (family_id = public.my_family());
create policy ps_all on public.progress_summaries for all to authenticated using (family_id = public.my_family()) with check (family_id = public.my_family());
-- ai_usage: enkel lezen; schrijven gebeurt door de Edge Function (service role).
create policy ai_select on public.ai_usage for select to authenticated using (family_id = public.my_family());

-- Kolommen die een toestel niet mag wijzigen: enkel ouders updaten families (policy).
revoke all on all tables in schema public from anon;
grant select, insert, update, delete on public.children, public.word_lists, public.homework_items, public.planned_tests, public.progress_summaries to authenticated;
grant select on public.families, public.family_members, public.ai_usage to authenticated;
grant update (ai_enabled, ai_consent_at, photos_to_ai, monthly_budget_eur, daily_ai_limit) on public.families to authenticated;
grant delete on public.family_members to authenticated;
