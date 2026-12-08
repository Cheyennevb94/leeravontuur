-- Mijn Leeravontuur 7.0: volledige synchronisatie van kindgegevens tussen
-- toestellen, apparatenoverzicht en leerjaar 1 t.e.m. 6.
-- Principes:
--  * Elke rij hoort bij één gezin (RLS via public.my_family()).
--  * Onveranderbare records (pogingen, lesresultaten, ontgrendelingen) kunnen
--    nooit overschreven worden: dezelfde id = dezelfde gebeurtenis.
--  * Veranderbare records (profiel, herhaling, spelling) worden enkel
--    overschreven door een NIEUWERE versie (trigger), dus een oud toestel of
--    een lege cloud kan nooit nieuwere voortgang overschrijven.
--  * Geen harde deletes door toestellen; enkel een ouder wist het hele gezin.

-- ---------- Leerjaar 1 t.e.m. 6 ----------
alter table public.children drop constraint if exists children_grade_check;
alter table public.children add constraint children_grade_check check (grade between 1 and 6);

-- ---------- Apparaten ----------
alter table public.family_members add column if not exists last_sync_at timestamptz;

create or replace function public.touch_device() returns void
language sql security definer set search_path = '' as $$
  update public.family_members set last_sync_at = now() where user_id = auth.uid()
$$;
revoke all on function public.touch_device() from public, anon;
grant execute on function public.touch_device() to authenticated;

-- Ouder geeft een toestel een andere naam.
create or replace function public.rename_device(uid uuid, label text) returns void
language plpgsql security definer set search_path = '' as $$
declare fid uuid;
begin
  fid := public.my_family();
  if fid is null or not public.is_parent(fid) then raise exception 'Enkel een ouder kan dit'; end if;
  update public.family_members set device_label = left(coalesce(label, ''), 40) where family_id = fid and user_id = uid and role = 'toestel';
end $$;
revoke all on function public.rename_device(uuid, text) from public, anon;
grant execute on function public.rename_device(uuid, text) to authenticated;

-- ---------- Kindgegevens ----------
create table if not exists public.child_records (
  family_id uuid not null references public.families(id) on delete cascade,
  child_id text not null check (char_length(child_id) between 1 and 80),
  store text not null check (store in ('profile', 'attempts', 'results', 'review', 'unlocks', 'spelling', 'dictations', 'reading')),
  id text not null check (char_length(id) between 1 and 300),
  payload jsonb not null check (pg_column_size(payload) < 65536),
  immutable boolean not null default false,
  updated_at timestamptz not null,
  synced_at timestamptz not null default now(),
  device_id uuid default auth.uid(),
  primary key (family_id, store, id)
);
create index if not exists child_records_pull on public.child_records(family_id, synced_at);
create index if not exists child_records_child on public.child_records(family_id, child_id, store);

-- Enkel een nieuwere versie mag een veranderbaar record vervangen.
create or replace function public.child_records_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.immutable then return null; end if;               -- nooit overschrijven
  if new.updated_at <= old.updated_at then return null; end if; -- ouder of gelijk: negeren
  if new.child_id <> old.child_id or new.family_id <> old.family_id then return null; end if;
  new.immutable := false;
  new.synced_at := now();
  return new;
end $$;
drop trigger if exists child_records_guard on public.child_records;
create trigger child_records_guard before update on public.child_records for each row execute function public.child_records_guard();

alter table public.child_records enable row level security;
drop policy if exists cr_select on public.child_records;
drop policy if exists cr_insert on public.child_records;
drop policy if exists cr_update on public.child_records;
create policy cr_select on public.child_records for select to authenticated using (family_id = public.my_family());
create policy cr_insert on public.child_records for insert to authenticated with check (family_id = public.my_family());
create policy cr_update on public.child_records for update to authenticated using (family_id = public.my_family()) with check (family_id = public.my_family());
-- Geen delete-policy: toestellen wissen nooit kindgegevens.

-- Grootboek (XP en munten): ontvangstmoment, zodat een nieuw toestel enkel nieuwe boekingen ophaalt.
alter table public.ledger_entries add column if not exists created_at timestamptz not null default now();
create index if not exists ledger_pull on public.ledger_entries(family_id, created_at);

grant select, insert, update on public.child_records to authenticated;
revoke delete on public.child_records from authenticated, anon;
