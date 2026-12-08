-- RLS-test 7.0b: kind wissen enkel door ouder, gewist kind komt niet terug, klok in de toekomst.
\set ON_ERROR_STOP on
insert into auth.users values ('00000000-0000-0000-0000-0000000000f1');
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000f1', false), set_config('request.jwt.claims', '{"is_anonymous":false}', false);
select public.create_family() as fam \gset
insert into public.children(id, family_id, display_name, grade) values ('kind-f-0001', :'fam', 'Kind F', 3), ('kind-f-0002', :'fam', 'Kind G', 2);
insert into public.child_records(family_id, child_id, store, id, payload, immutable, updated_at) values
  (:'fam', 'kind-f-0001', 'profile', 'kind-f-0001', '{"name":"Kind F"}', false, '2026-12-08T10:00:00Z'),
  (:'fam', 'kind-f-0002', 'profile', 'kind-f-0002', '{"name":"Kind G"}', false, '2026-12-08T10:00:00Z');
-- Klok 2030: versie wordt begrensd
insert into public.child_records(family_id, child_id, store, id, payload, immutable, updated_at) values (:'fam', 'kind-f-0002', 'review', 'rv1', '{}', false, '2030-01-01T00:00:00Z');
do $$ begin if (select updated_at from public.child_records where id = 'rv1') > now() + interval '6 minutes' then raise exception 'FOUT: versie in de toekomst niet begrensd'; end if; end $$;
-- Kind F wissen
select public.delete_child('kind-f-0001');
do $$ begin if exists (select 1 from public.child_records where child_id = 'kind-f-0001') or exists (select 1 from public.children where id = 'kind-f-0001') then raise exception 'FOUT: kind niet gewist'; end if; end $$;
do $$ begin if not exists (select 1 from public.children where id = 'kind-f-0002') then raise exception 'FOUT: ander kind mee gewist'; end if; end $$;
-- Een ander toestel zet het gewiste kind opnieuw: wordt stil genegeerd
insert into public.children(id, family_id, display_name, grade) values ('kind-f-0001', :'fam', 'Kind F', 3) on conflict (id) do nothing;
insert into public.child_records(family_id, child_id, store, id, payload, immutable, updated_at) values (:'fam', 'kind-f-0001', 'profile', 'kind-f-0001', '{"name":"Kind F"}', false, now());
do $$ begin if exists (select 1 from public.child_records where child_id = 'kind-f-0001') or exists (select 1 from public.children where id = 'kind-f-0001') then raise exception 'FOUT: gewist kind kwam terug'; end if; end $$;
-- Gewone delete op children mag niet meer
\set ON_ERROR_STOP off
delete from public.children where id = 'kind-f-0002';
\set ON_ERROR_STOP on
do $$ begin if not exists (select 1 from public.children where id = 'kind-f-0002') then raise exception 'FOUT: children gewist zonder delete_child'; end if; end $$;
reset role;
select 'RLS-TEST 7.0b GESLAAGD';
