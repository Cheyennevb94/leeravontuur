-- Mijn Leeravontuur 4.1: AI-beheer (zuinig/gebalanceerd/extra), budgetreservering
-- tegen gelijktijdige aanvragen, kosten per model/functie/kind, XP en munten
-- synchroniseren zonder dubbele beloningen.

alter table public.families
  add column ai_mode text not null default 'gebalanceerd' check (ai_mode in ('zuinig', 'gebalanceerd', 'extra')),
  add column online_speech boolean not null default false;
grant update (ai_mode, online_speech) on public.families to authenticated;

alter table public.ai_usage
  add column child_id text,
  add column status text not null default 'afgerond' check (status in ('gereserveerd', 'afgerond', 'mislukt')),
  add column estimated_eur numeric(10,5) not null default 0;

-- Harde bovengrens van de eigenaar (server-side, niet aanpasbaar door ouder of toestel).
-- Eigenaar koos op 7 december 2026: maximaal 5 euro per maand.
create table public.app_limits (
  id boolean primary key default true check (id),
  max_monthly_eur numeric(6,2) not null default 5 check (max_monthly_eur >= 0 and max_monthly_eur <= 100)
);
insert into public.app_limits default values;
alter table public.app_limits enable row level security;
revoke all on public.app_limits from public, anon, authenticated;
create policy al_select on public.app_limits for select to authenticated using (true);
grant select on public.app_limits to authenticated;
update public.families set monthly_budget_eur = least(monthly_budget_eur, 5);

-- Reserveert budget atomisch (slot per gezin): gelijktijdige aanvragen kunnen
-- het budget niet samen overschrijden. Enkel de server (service role) roept dit aan.
create or replace function public.reserve_ai_call(fid uuid, child text, kind text, model text, est numeric)
returns bigint language plpgsql security definer set search_path = '' as $$
declare fam public.families%rowtype; spent numeric; today int; minute int; rid bigint; cap numeric;
begin
  perform pg_advisory_xact_lock(hashtextextended(fid::text, 0));
  select * into fam from public.families where id = fid;
  if not found then raise exception 'geen-gezin'; end if;
  if not fam.ai_enabled then raise exception 'geen-toestemming'; end if;
  -- verlopen reserveringen (> 5 min) vrijgeven
  update public.ai_usage set status = 'mislukt', cost_eur = 0 where family_id = fid and status = 'gereserveerd' and at < now() - interval '5 minutes';
  select coalesce(sum(case when status = 'gereserveerd' then estimated_eur else cost_eur end), 0) into spent
    from public.ai_usage where family_id = fid and at >= date_trunc('month', now() at time zone 'Europe/Brussels') at time zone 'Europe/Brussels';
  select count(*) into today from public.ai_usage where family_id = fid and status <> 'mislukt' and at >= date_trunc('day', now() at time zone 'Europe/Brussels') at time zone 'Europe/Brussels';
  select count(*) into minute from public.ai_usage where family_id = fid and at >= now() - interval '1 minute';
  if minute >= 8 then raise exception 'limiet-minuut'; end if;
  if today >= fam.daily_ai_limit then raise exception 'limiet-dag'; end if;
  select coalesce((select max_monthly_eur from public.app_limits limit 1), 5) into cap;
  if spent + est > least(fam.monthly_budget_eur, cap) then raise exception 'budget-op'; end if;
  insert into public.ai_usage(family_id, child_id, kind, model, input_tokens, output_tokens, cost_eur, estimated_eur, status)
    values (fid, left(child, 80), left(kind, 40), left(model, 60), 0, 0, 0, est, 'gereserveerd') returning id into rid;
  return rid;
end $$;

create or replace function public.finish_ai_call(rid bigint, model text, in_tok int, out_tok int, cost numeric, ok boolean)
returns void language sql security definer set search_path = '' as $$
  update public.ai_usage set model = left(finish_ai_call.model, 60), input_tokens = in_tok, output_tokens = out_tok, cost_eur = cost,
    status = case when ok then 'afgerond' else 'mislukt' end where id = rid;
$$;
revoke all on function public.reserve_ai_call(uuid, text, text, text, numeric) from public, anon, authenticated;
revoke all on function public.finish_ai_call(bigint, text, int, int, numeric, boolean) from public, anon, authenticated;
grant execute on function public.reserve_ai_call(uuid, text, text, text, numeric) to service_role;
grant execute on function public.finish_ai_call(bigint, text, int, int, numeric, boolean) to service_role;

-- XP en munten: elke boeking heeft een vaste id (idempotent) -> geen dubbele beloningen bij sync.
create table public.ledger_entries (
  id text primary key check (char_length(id) between 3 and 200),
  family_id uuid not null references public.families(id) on delete cascade,
  child_id text not null references public.children(id) on delete cascade,
  kind text not null check (kind in ('xp', 'coins')),
  amount integer not null check (amount between -10000 and 10000),
  reason text check (char_length(reason) <= 120),
  at timestamptz not null
);
create index ledger_child on public.ledger_entries(child_id);
alter table public.ledger_entries enable row level security;
create policy le_select on public.ledger_entries for select to authenticated using (family_id = public.my_family());
create policy le_insert on public.ledger_entries for insert to authenticated with check (family_id = public.my_family());
-- geen update/delete: boekingen zijn onveranderlijk
grant select, insert on public.ledger_entries to authenticated;
