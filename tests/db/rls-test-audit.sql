-- RLS-test audit 8/12: apparaten per gezin, nieuwe soorten kindgegevens,
-- rapporten wissen enkel door ouder, AI-budget standaard € 0.
\set ON_ERROR_STOP on
insert into auth.users values
  ('00000000-0000-0000-0000-0000000000a7'), -- ouder gezin 1
  ('00000000-0000-0000-0000-0000000000b7'), -- tablet 1 (gezin 1)
  ('00000000-0000-0000-0000-0000000000c7'), -- tablet 2 (gezin 1)
  ('00000000-0000-0000-0000-0000000000d7'); -- ouder gezin 2
grant usage on schema extensions to authenticated;
grant execute on all functions in schema extensions to authenticated;
set role authenticated;

-- Ouder 1 maakt een gezin en twee koppelcodes
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a7', false), set_config('request.jwt.claims', '{"is_anonymous":false}', false);
select public.create_family() as fam1 \gset
do $$ begin if (select monthly_budget_eur from public.families where id = public.my_family()) <> 0 then raise exception 'FOUT: nieuw gezin start niet op € 0'; end if; end $$;
insert into public.children(id, family_id, display_name, grade) values ('kind-audit-0001', :'fam1', 'Kind Een', 3);
select public.create_pairing_code() as code1 \gset
-- Tablet 1 koppelt
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b7', false), set_config('request.jwt.claims', '{"is_anonymous":true}', false);
select public.redeem_pairing_code(:'code1', 'Tablet 1');
-- Ouder maakt een nieuwe code voor tablet 2
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a7', false), set_config('request.jwt.claims', '{"is_anonymous":false}', false);
select public.create_pairing_code() as code2 \gset
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c7', false), set_config('request.jwt.claims', '{"is_anonymous":true}', false);
select public.redeem_pairing_code(:'code2', 'Tablet 2');
insert into public.devices(family_id, device_id, name, platform, last_sync_at) values (:'fam1', '22222222-0000-0000-0000-000000000002', 'Tablet 2', 'android', '2000-01-01');

-- Tablet 1 registreert zichzelf; tijdstip komt van de server
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b7', false);
insert into public.devices(family_id, device_id, name, platform, last_sync_at) values (:'fam1', '11111111-0000-0000-0000-000000000001', 'Tablet 1', 'android', '2000-01-01')
  on conflict (family_id, device_id) do update set last_sync_at = excluded.last_sync_at, name = excluded.name;
do $$ begin if (select last_sync_at from public.devices where device_id = '11111111-0000-0000-0000-000000000001') < now() - interval '1 minute' then raise exception 'FOUT: toestel koos zelf zijn synchronisatietijd'; end if; end $$;
-- Tweede registratie zoals PostgREST het doet (alle kolommen in SET): moet lukken
insert into public.devices(family_id, device_id, name, platform, last_sync_at) values (:'fam1', '11111111-0000-0000-0000-000000000001', 'Tablet 1b', 'android', now())
  on conflict (family_id, device_id) do update set family_id = excluded.family_id, device_id = excluded.device_id, name = excluded.name, platform = excluded.platform, last_sync_at = excluded.last_sync_at;
do $$ begin if (select name from public.devices where device_id = '11111111-0000-0000-0000-000000000001') <> 'Tablet 1b' then raise exception 'FOUT: tweede registratie mislukte'; end if; end $$;
-- Tablet 1 ziet tablet 2 niet
do $$ begin if (select count(*) from public.devices) <> 1 then raise exception 'FOUT: toestel ziet andere toestellen'; end if; end $$;
-- Tablet 1 mag geen rij op naam van tablet 2 maken
\set ON_ERROR_STOP off
insert into public.devices(family_id, device_id, user_id, name) values (:'fam1', '33333333-0000-0000-0000-000000000003', '00000000-0000-0000-0000-0000000000c7', 'Vals');
-- ... en de rij van tablet 2 niet overschrijven (upsert)
insert into public.devices(family_id, device_id, name) values (:'fam1', '22222222-0000-0000-0000-000000000002', 'Gekaapt')
  on conflict (family_id, device_id) do update set name = excluded.name;
-- ... en zichzelf niet verwijderen (enkel ouder)
delete from public.devices where device_id = '11111111-0000-0000-0000-000000000001';
\set ON_ERROR_STOP on
reset role;
do $$ begin
  if exists (select 1 from public.devices where device_id = '33333333-0000-0000-0000-000000000003') then raise exception 'FOUT: toestel maakte rij voor een ander toestel'; end if;
  if (select name from public.devices where device_id = '22222222-0000-0000-0000-000000000002') <> 'Tablet 2' then raise exception 'FOUT: toestel overschreef ander toestel'; end if;
  if not exists (select 1 from public.devices where device_id = '11111111-0000-0000-0000-000000000001') then raise exception 'FOUT: toestel wiste zichzelf'; end if;
end $$;
set role authenticated;

-- Nieuwe soorten kindgegevens (tablet 1)
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b7', false), set_config('request.jwt.claims', '{"is_anonymous":true}', false);
insert into public.child_records(family_id, child_id, store, id, payload, immutable, updated_at) values
  (:'fam1', 'kind-audit-0001', 'homework', 'hw-1', '{"id":"hw-1","childId":"kind-audit-0001"}', false, now()),
  (:'fam1', 'kind-audit-0001', 'requests', 'rq-1', '{"id":"rq-1","childId":"kind-audit-0001"}', false, now()),
  (:'fam1', '_gezin', 'settings', 'beloningen', '{"id":"beloningen","childId":"_gezin","rewards":[]}', false, now()),
  (:'fam1', 'kind-audit-0001', 'schoolreports', 'schoolrapport:kind-audit-0001:r1', '{"id":"schoolrapport:kind-audit-0001:r1","childId":"kind-audit-0001"}', false, now());
-- Onbekende soort wordt geweigerd
\set ON_ERROR_STOP off
insert into public.child_records(family_id, child_id, store, id, payload, updated_at) values (:'fam1', 'kind-audit-0001', 'fotos', 'f1', '{}', now());
\set ON_ERROR_STOP on
-- Toets met leerstof en tafels
insert into public.planned_tests(id, family_id, child_id, title, subject, test_date, topic, times_tables) values ('toets-audit-01', :'fam1', 'kind-audit-0001', 'Tafels', 'rekenen', '2026-12-15', 'rekenen:tafels', '{2,5}');
-- Toestel mag rapporten in de cloud niet wissen
\set ON_ERROR_STOP off
select public.delete_school_reports();
\set ON_ERROR_STOP on
do $$ begin if not exists (select 1 from public.child_records where store = 'schoolreports') then raise exception 'FOUT: toestel wiste rapporten'; end if; end $$;
-- ... maar mag wel één lokaal gewist rapport ook in de cloud wissen
insert into public.child_records(family_id, child_id, store, id, payload, immutable, updated_at) values
  (:'fam1', 'kind-audit-0001', 'schoolreports', 'schoolrapport:kind-audit-0001:r2', '{"id":"schoolrapport:kind-audit-0001:r2","childId":"kind-audit-0001"}', false, now());
select public.delete_school_report('schoolrapport:kind-audit-0001:r2');
do $$ begin
  if exists (select 1 from public.child_records where id = 'schoolrapport:kind-audit-0001:r2') then raise exception 'FOUT: één rapport wissen lukte niet'; end if;
  if not exists (select 1 from public.child_records where id = 'schoolrapport:kind-audit-0001:r1') then raise exception 'FOUT: verkeerd rapport gewist'; end if;
end $$;

-- Ouder van gezin 2 ziet niets en kan niets schrijven in gezin 1
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000d7', false), set_config('request.jwt.claims', '{"is_anonymous":false}', false);
select public.create_family() as fam2 \gset
do $$ begin
  if (select count(*) from public.devices) <> 0 then raise exception 'FOUT: ander gezin ziet toestellen'; end if;
  if (select count(*) from public.child_records) <> 0 then raise exception 'FOUT: ander gezin ziet kindgegevens'; end if;
  if (select count(*) from public.planned_tests) <> 0 then raise exception 'FOUT: ander gezin ziet toetsen'; end if;
end $$;
\set ON_ERROR_STOP off
insert into public.devices(family_id, device_id, name) values (:'fam1', '44444444-0000-0000-0000-000000000004', 'Indringer');
insert into public.child_records(family_id, child_id, store, id, payload, updated_at) values (:'fam1', 'kind-audit-0001', 'homework', 'hw-x', '{}', now());
delete from public.devices where family_id = :'fam1';
select public.delete_school_reports(); -- wist enkel in het eigen gezin (0 rijen)
select public.delete_school_report('schoolrapport:kind-audit-0001:r1'); -- ander gezin: 0 rijen
\set ON_ERROR_STOP on
reset role;
do $$ begin
  if exists (select 1 from public.devices where device_id = '44444444-0000-0000-0000-000000000004') then raise exception 'FOUT: ander gezin maakte een toestel'; end if;
  if exists (select 1 from public.child_records where id = 'hw-x') then raise exception 'FOUT: ander gezin schreef kindgegevens'; end if;
  if (select count(*) from public.devices where family_id = (select family_id from public.family_members where user_id = '00000000-0000-0000-0000-0000000000a7')) <> 2 then raise exception 'FOUT: ander gezin wiste toestellen'; end if;
  if not exists (select 1 from public.child_records where store = 'schoolreports') then raise exception 'FOUT: ander gezin wiste rapporten'; end if;
end $$;
set role authenticated;

-- Ouder 1 ziet beide toestellen, hernoemt (synchronisatietijd blijft) en verwijdert
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a7', false), set_config('request.jwt.claims', '{"is_anonymous":false}', false);
do $$ begin if (select count(*) from public.devices) <> 2 then raise exception 'FOUT: ouder ziet niet alle toestellen'; end if; end $$;
select last_sync_at as before from public.devices where device_id = '22222222-0000-0000-0000-000000000002' \gset
update public.devices set name = 'Tablet keuken' where device_id = '22222222-0000-0000-0000-000000000002';
do $$ begin if (select name from public.devices where device_id = '22222222-0000-0000-0000-000000000002') <> 'Tablet keuken' then raise exception 'FOUT: ouder kan naam niet wijzigen'; end if; end $$;
select (last_sync_at = :'before'::timestamptz) as same from public.devices where device_id = '22222222-0000-0000-0000-000000000002' \gset
\if :same
\else
  select 'FOUT: hernoemen veranderde de synchronisatietijd' as fout;
  \quit
\endif
delete from public.devices where device_id = '22222222-0000-0000-0000-000000000002';
do $$ begin if (select count(*) from public.devices) <> 1 then raise exception 'FOUT: ouder kan toestel niet verwijderen'; end if; end $$;
-- Ouder zet rapporten-synchronisatie uit: enkel rapporten verdwijnen
select public.delete_school_reports() as n \gset
do $$ begin
  if exists (select 1 from public.child_records where store = 'schoolreports') then raise exception 'FOUT: rapporten niet gewist'; end if;
  if not exists (select 1 from public.child_records where store = 'homework') then raise exception 'FOUT: ander huiswerk mee gewist'; end if;
end $$;
reset role;

-- AI: ontbrekende bovengrens = € 0 (vroeger € 5)
update public.families set ai_enabled = true, monthly_budget_eur = 2 where id = :'fam1';
delete from public.app_limits;
set role service_role;
\set ON_ERROR_STOP off
select public.reserve_ai_call(:'fam1', null, 'uitleg', 'claude-haiku-5-5', 0.001) as rid_zonder_grens;
\set ON_ERROR_STOP on
reset role;
do $$ begin if exists (select 1 from public.ai_usage) then raise exception 'FOUT: AI-oproep zonder bovengrens toegelaten'; end if; end $$;
insert into public.app_limits default values;
do $$ begin if (select max_monthly_eur from public.app_limits) <> 2 then raise exception 'FOUT: standaard bovengrens is niet € 2'; end if; end $$;
set role service_role;
select public.reserve_ai_call(:'fam1', null, 'uitleg', 'claude-haiku-5-5', 0.001) as rid \gset
reset role;
do $$ begin if (select count(*) from public.ai_usage) <> 1 then raise exception 'FOUT: AI-oproep binnen budget geweigerd'; end if; end $$;
select 'RLS-TEST AUDIT GESLAAGD';
