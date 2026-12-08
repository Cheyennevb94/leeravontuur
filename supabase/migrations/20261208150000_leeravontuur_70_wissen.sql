-- Mijn Leeravontuur 7.0: veilig wissen van één kind en extra bescherming (na code-review).
-- Veilig om meerdere keren te plakken. Wist zelf niets.

-- 1. Toestellen (kindtablet) mogen kindrijen niet meer verwijderen; enkel ouders,
--    en dan via delete_child() hieronder. Lezen/toevoegen/bijwerken blijft voor het hele gezin.
drop policy if exists ch_all on public.children;
drop policy if exists ch_select on public.children;
drop policy if exists ch_insert on public.children;
drop policy if exists ch_update on public.children;
create policy ch_select on public.children for select to authenticated using (family_id = public.my_family());
create policy ch_insert on public.children for insert to authenticated with check (family_id = public.my_family());
create policy ch_update on public.children for update to authenticated using (family_id = public.my_family()) with check (family_id = public.my_family());
revoke delete on public.children from authenticated, anon;

-- 2. Gewiste kinderen: een ander toestel mag ze niet opnieuw in de cloud zetten.
create table if not exists public.deleted_children (
  family_id uuid not null references public.families(id) on delete cascade,
  child_id text not null,
  deleted_at timestamptz not null default now(),
  primary key (family_id, child_id)
);
alter table public.deleted_children enable row level security;
drop policy if exists dc_select on public.deleted_children;
create policy dc_select on public.deleted_children for select to authenticated using (family_id = public.my_family());
grant select on public.deleted_children to authenticated;

create or replace function public.block_deleted_child() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.deleted_children d where d.family_id = new.family_id and d.child_id = new.id) then
    return null; -- stil negeren
  end if;
  return new;
end $$;
create or replace function public.block_deleted_child_record() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.deleted_children d where d.family_id = new.family_id and d.child_id = new.child_id) then
    return null; -- stil negeren
  end if;
  return new;
end $$;
drop trigger if exists block_deleted_child on public.children;
create trigger block_deleted_child before insert or update on public.children for each row execute function public.block_deleted_child();
drop trigger if exists block_deleted_child on public.child_records;
create trigger block_deleted_child before insert on public.child_records for each row execute function public.block_deleted_child_record();

-- 3. Eén kind wissen (enkel een ouder): alle cloudgegevens van dat kind.
create or replace function public.delete_child(cid text) returns void
language plpgsql security definer set search_path = '' as $$
declare fid uuid;
begin
  fid := public.my_family();
  if fid is null or not public.is_parent(fid) then raise exception 'Enkel een ouder kan dit'; end if;
  insert into public.deleted_children(family_id, child_id) values (fid, cid) on conflict do nothing;
  delete from public.child_records where family_id = fid and child_id = cid;
  delete from public.children where family_id = fid and id = cid; -- grootboek en samenvattingen volgen (on delete cascade)
end $$;
revoke all on function public.delete_child(text) from public, anon;
grant execute on function public.delete_child(text) to authenticated;

-- 4. Klok in de toekomst mag updates niet blokkeren: versie hoogstens 5 minuten vooruit.
create or replace function public.child_records_clamp() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := least(new.updated_at, now() + interval '5 minutes');
  return new;
end $$;
drop trigger if exists a_child_records_clamp on public.child_records;
-- naam begint met 'a_' zodat deze trigger vóór child_records_guard loopt (alfabetisch)
create trigger a_child_records_clamp before insert or update on public.child_records for each row execute function public.child_records_clamp();
