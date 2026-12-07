-- 4.1b: koppelcode uit 8 cijfers (werkt met elk tablettoetsenbord) + bescherming tegen raden.
-- Eenmalig en 10 minuten geldig (ongewijzigd). Mislukte pogingen worden bewaard:
-- max. 5 per toestel en max. 100 in totaal per 10 minuten.

create table if not exists public.pairing_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  at timestamptz not null default now()
);
create index if not exists pairing_attempts_at_idx on public.pairing_attempts (at);
create index if not exists pairing_attempts_user_idx on public.pairing_attempts (user_id, at);
alter table public.pairing_attempts enable row level security;
-- Geen policies: enkel de functies hieronder (security definer) mogen erbij.
revoke all on public.pairing_attempts from anon, authenticated;

create or replace function public.create_pairing_code() returns text
language plpgsql security definer set search_path = '' as $$
declare fid uuid; code text := ''; i int; b int;
begin
  fid := public.my_family();
  if fid is null or not public.is_parent(fid) then raise exception 'Enkel een ouder kan een koppelcode maken'; end if;
  delete from public.pairing_codes where family_id = fid or expires_at < now();
  for i in 1..8 loop
    loop
      b := get_byte(extensions.gen_random_bytes(1), 0);
      exit when b < 250; -- 250 = 25 x 10: elk cijfer even waarschijnlijk
    end loop;
    code := code || (b % 10)::text;
  end loop;
  insert into public.pairing_codes(code_hash, family_id, expires_at)
    values (encode(extensions.digest(code, 'sha256'), 'hex'), fid, now() + interval '10 minutes');
  return code;
end $$;

-- Geeft null terug bij een foute code (zodat de mislukte poging bewaard blijft).
create or replace function public.redeem_pairing_code(code text, label text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare rec public.pairing_codes%rowtype; clean text;
begin
  if auth.uid() is null then raise exception 'Niet aangemeld'; end if;
  if exists (select 1 from public.family_members where user_id = auth.uid()) then raise exception 'Dit toestel is al gekoppeld'; end if;
  delete from public.pairing_attempts where at < now() - interval '1 day';
  if (select count(*) from public.pairing_attempts where user_id = auth.uid() and at > now() - interval '10 minutes') >= 5
     or (select count(*) from public.pairing_attempts where at > now() - interval '10 minutes') >= 100 then
    raise exception 'Te veel pogingen';
  end if;
  clean := upper(regexp_replace(coalesce(code, ''), '[^0-9A-Za-z]', '', 'g'));
  select * into rec from public.pairing_codes
    where code_hash = encode(extensions.digest(clean, 'sha256'), 'hex') and used_at is null and expires_at > now()
    for update;
  if not found then
    insert into public.pairing_attempts(user_id) values (auth.uid());
    return null;
  end if;
  update public.pairing_codes set used_at = now() where code_hash = rec.code_hash;
  insert into public.family_members(family_id, user_id, role, device_label) values (rec.family_id, auth.uid(), 'toestel', left(coalesce(label, 'Tablet'), 40));
  return rec.family_id;
end $$;

revoke all on function public.create_pairing_code() from public, anon;
revoke all on function public.redeem_pairing_code(text, text) from public, anon;
grant execute on function public.create_pairing_code() to authenticated;
grant execute on function public.redeem_pairing_code(text, text) to authenticated;
