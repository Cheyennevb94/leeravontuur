-- Mijn Leeravontuur 7.0 – verbeterfase na de audit van 8/12/2026 (punt 1 en 6).
-- Gezin, apparaten, meer synchronisatie en AI-budget standaard op € 0.
--
-- NIET-DESTRUCTIEF en veilig om meerdere keren te plakken:
--  * wist geen rijen en geen kolommen;
--  * vervangt enkel de check-constraint op child_records.store door een
--    ruimere lijst (bestaande rijen blijven geldig);
--  * past bestaande budgetten van gezinnen NIET aan; zet enkel de bovengrens in
--    app_limits op hoogstens € 2 (zoals 20261208160000_budget_2eur.sql).
-- De app werkt ook zonder deze migratie: ze detecteert de tabel `devices` en
-- synchroniseert de nieuwe soorten gegevens pas daarna.

-- ---------- 1. Meer soorten kindgegevens ----------
-- homework       = huiswerk (gecontroleerde tekst, geen foto's), veranderbaar
-- requests       = beloningsaanvragen, veranderbaar (status)
-- settings       = gezinsinstellingen voor beloningen (child_id '_gezin')
-- schoolreports  = schoolrapporten, ENKEL als de ouder dit uitdrukkelijk aanzet;
--                  zonder godsdienst/zedenleer en zonder vrije tekst van de leerkracht.
alter table public.child_records drop constraint if exists child_records_store_check;
alter table public.child_records add constraint child_records_store_check check (store in (
  'profile', 'attempts', 'results', 'review', 'unlocks', 'spelling', 'dictations', 'reading',
  'homework', 'requests', 'settings', 'schoolreports'
));

-- Ouder zet "rapporten synchroniseren" uit: de rapporten in de cloud wissen.
create or replace function public.delete_school_reports() returns integer
language plpgsql security definer set search_path = '' as $$
declare fid uuid; n integer;
begin
  fid := public.my_family();
  if fid is null or not public.is_parent(fid) then raise exception 'Enkel een ouder kan dit'; end if;
  delete from public.child_records where family_id = fid and store = 'schoolreports';
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.delete_school_reports() from public, anon;
grant execute on function public.delete_school_reports() to authenticated;

-- Eén rapport wissen (na wissen op een toestel). Elk lid van het eigen gezin mag
-- dit: wissen beschermt de privacy, en raakt enkel rapporten van het eigen gezin.
create or replace function public.delete_school_report(p_id text) returns integer
language plpgsql security definer set search_path = '' as $$
declare fid uuid; n integer;
begin
  fid := public.my_family();
  if fid is null then raise exception 'Niet gekoppeld'; end if;
  delete from public.child_records where family_id = fid and store = 'schoolreports' and id = p_id;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.delete_school_report(text) from public, anon;
grant execute on function public.delete_school_report(text) to authenticated;

-- ---------- 2. Toetsen: gekozen leerstof en tafels mee synchroniseren ----------
alter table public.planned_tests add column if not exists topic text check (char_length(topic) <= 80);
alter table public.planned_tests add column if not exists times_tables smallint[] check (cardinality(times_tables) <= 12);

-- ---------- 3. Apparaten ----------
-- Eén rij per installatie van de app (device_id = willekeurige id op het toestel).
-- Bevat geen kindgegevens: enkel naam, soort toestel en laatste synchronisatie.
create table if not exists public.devices (
  family_id uuid not null references public.families(id) on delete cascade,
  device_id uuid not null,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null default 'Toestel' check (char_length(name) between 1 and 40),
  platform text not null default 'onbekend' check (platform in ('android', 'ios', 'windows', 'mac', 'linux', 'chromeos', 'onbekend')),
  last_sync_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (family_id, device_id)
);
create index if not exists devices_user on public.devices(user_id);

-- Tijdstip komt van de server (een verkeerde klok op het toestel telt niet).
create or replace function public.devices_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    new.created_at := old.created_at;
    new.user_id := old.user_id;
    new.family_id := old.family_id;
    new.device_id := old.device_id;
    -- Naam wijzigen verandert de laatste synchronisatie niet.
    new.last_sync_at := case when new.last_sync_at is distinct from old.last_sync_at and new.last_sync_at is not null then now() else old.last_sync_at end;
  else
    new.last_sync_at := case when new.last_sync_at is null then null else now() end;
  end if;
  return new;
end $$;
drop trigger if exists devices_touch on public.devices;
create trigger devices_touch before insert or update on public.devices for each row execute function public.devices_touch();

alter table public.devices enable row level security;
drop policy if exists dev_select on public.devices;
drop policy if exists dev_insert on public.devices;
drop policy if exists dev_update on public.devices;
drop policy if exists dev_delete on public.devices;
-- Ouder ziet alle toestellen van het gezin; een toestel enkel zichzelf.
create policy dev_select on public.devices for select to authenticated
  using (family_id = public.my_family() and (user_id = auth.uid() or public.is_parent(family_id)));
-- Een toestel maakt enkel zijn eigen rij, in zijn eigen gezin.
create policy dev_insert on public.devices for insert to authenticated
  with check (family_id = public.my_family() and user_id = auth.uid());
-- Bijwerken: het toestel zelf (laatste synchronisatie), of een ouder (naam).
create policy dev_update on public.devices for update to authenticated
  using (family_id = public.my_family() and (user_id = auth.uid() or public.is_parent(family_id)))
  with check (family_id = public.my_family());
-- Verwijderen: enkel een ouder.
create policy dev_delete on public.devices for delete to authenticated
  using (public.is_parent(family_id));

revoke all on public.devices from anon;
grant select, insert, delete on public.devices to authenticated;
-- family_id/device_id staan erbij omdat upsert (ON CONFLICT DO UPDATE) alle kolommen zet; de trigger devices_touch zet ze terug.
grant update (family_id, device_id, name, platform, last_sync_at) on public.devices to authenticated;

-- ---------- 4. AI-budget: standaard € 0 tot de ouder kiest ----------
-- Nieuwe gezinnen starten op € 0 (geen betaalde AI zonder uitdrukkelijke keuze).
-- Bestaande gezinnen behouden hun bedrag (al begrensd op € 2).
alter table public.families alter column monthly_budget_eur set default 0;
alter table public.app_limits alter column max_monthly_eur set default 2;
-- Bovengrens € 2 (beslissing eigenaar), ook als 20261208160000_budget_2eur.sql nog niet geplakt is.
-- Verlaagt enkel; wijzigt geen budgetten van gezinnen (de server neemt altijd het kleinste).
update public.app_limits set max_monthly_eur = least(max_monthly_eur, 2);

-- Als de rij in app_limits ooit ontbreekt, gold vroeger € 5 als bovengrens.
-- Nu: € 0 (veilig). Verder identiek aan 4.1.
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
  select coalesce((select max_monthly_eur from public.app_limits limit 1), 0) into cap;
  if spent + est > least(fam.monthly_budget_eur, cap) then raise exception 'budget-op'; end if;
  insert into public.ai_usage(family_id, child_id, kind, model, input_tokens, output_tokens, cost_eur, estimated_eur, status)
    values (fid, left(child, 80), left(kind, 40), left(model, 60), 0, 0, 0, est, 'gereserveerd') returning id into rid;
  return rid;
end $$;
revoke all on function public.reserve_ai_call(uuid, text, text, text, numeric) from public, anon, authenticated;
grant execute on function public.reserve_ai_call(uuid, text, text, text, numeric) to service_role;
