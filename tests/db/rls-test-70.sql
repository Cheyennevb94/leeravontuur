-- RLS-test 7.0: child_records per gezin, nooit oudere versie, onveranderbare records.
\set ON_ERROR_STOP on
insert into auth.users values ('00000000-0000-0000-0000-0000000000d1'), ('00000000-0000-0000-0000-0000000000e1');
set role authenticated;
-- Ouder D en ouder E maken elk een gezin
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000e1', false), set_config('request.jwt.claims', '{"is_anonymous":false}', false);
select public.create_family() as fam_e \gset
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000d1', false);
select public.create_family() as fam_a \gset
insert into public.child_records(family_id, child_id, store, id, payload, immutable, updated_at) values
  (:'fam_a', 'kind-a-0001', 'profile', 'kind-a-0001', '{"name":"Kind A","xp":1}', false, '2026-12-08T10:00:00Z'),
  (:'fam_a', 'kind-a-0001', 'results', 'r1', '{"total":6}', true, '2026-12-08T10:00:00Z');
-- Oudere versie wordt genegeerd
insert into public.child_records(family_id, child_id, store, id, payload, immutable, updated_at) values (:'fam_a', 'kind-a-0001', 'profile', 'kind-a-0001', '{"name":"OUD"}', false, '2026-12-01T10:00:00Z')
  on conflict (family_id, store, id) do update set payload = excluded.payload, updated_at = excluded.updated_at;
do $$ begin if (select payload->>'name' from public.child_records where id = 'kind-a-0001') <> 'Kind A' then raise exception 'FOUT: oudere versie overschreef nieuwere'; end if; end $$;
-- Nieuwere versie wint
insert into public.child_records(family_id, child_id, store, id, payload, immutable, updated_at) values (:'fam_a', 'kind-a-0001', 'profile', 'kind-a-0001', '{"name":"Kind A2"}', false, '2026-12-09T10:00:00Z')
  on conflict (family_id, store, id) do update set payload = excluded.payload, updated_at = excluded.updated_at;
do $$ begin if (select payload->>'name' from public.child_records where id = 'kind-a-0001') <> 'Kind A2' then raise exception 'FOUT: nieuwere versie niet bewaard'; end if; end $$;
-- Onveranderbaar record blijft
insert into public.child_records(family_id, child_id, store, id, payload, immutable, updated_at) values (:'fam_a', 'kind-a-0001', 'results', 'r1', '{"total":0}', false, '2027-01-01T10:00:00Z')
  on conflict (family_id, store, id) do update set payload = excluded.payload, updated_at = excluded.updated_at;
do $$ begin if (select payload->>'total' from public.child_records where id = 'r1') <> '6' then raise exception 'FOUT: onveranderbaar record overschreven'; end if; end $$;
-- Toestel kan niet wissen
\set ON_ERROR_STOP off
delete from public.child_records where id = 'r1';
\set ON_ERROR_STOP on
do $$ begin if not exists (select 1 from public.child_records where id = 'r1') then raise exception 'FOUT: record gewist zonder recht'; end if; end $$;
select public.touch_device();
-- Ouder E ziet niets van D en kan niet in D schrijven
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000e1', false);
do $$ begin if (select count(*) from public.child_records) <> 0 then raise exception 'FOUT: B ziet kindgegevens van A'; end if; end $$;
\set ON_ERROR_STOP off
insert into public.child_records(family_id, child_id, store, id, payload, updated_at) values (:'fam_a', 'x', 'profile', 'x', '{}', now());
\set ON_ERROR_STOP on
reset role;
do $$ begin if exists (select 1 from public.child_records where id = 'x') then raise exception 'FOUT: B schreef in gezin A'; end if; end $$;
-- Leerjaar 6 mag, 7 niet
\set ON_ERROR_STOP off
insert into public.children(id, family_id, display_name, grade) values ('kind-zeven-0001', (select family_id from public.family_members where user_id = '00000000-0000-0000-0000-0000000000d1'), 'Te oud', 7);
\set ON_ERROR_STOP on
do $$ begin if exists (select 1 from public.children where id = 'kind-zeven-0001') then raise exception 'FOUT: leerjaar 7 aanvaard'; end if; end $$;
select 'RLS-TEST 7.0 GESLAAGD';
