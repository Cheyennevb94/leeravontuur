-- RLS-test: twee gezinnen mogen elkaars gegevens nooit zien.
\set ON_ERROR_STOP on
insert into auth.users values ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b'), ('00000000-0000-0000-0000-0000000000a2'), ('00000000-0000-0000-0000-00000000000c');
grant usage on schema extensions to authenticated;
grant execute on all functions in schema extensions to authenticated;

-- Ouder A maakt een gezin
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false), set_config('request.jwt.claims', '{"is_anonymous":false}', false);
select public.create_family() as fam_a \gset
insert into public.children(id, family_id, display_name, grade) values ('11111111-1111-1111-1111-111111111111', :'fam_a', 'Kind A', 2);
insert into public.word_lists(id, family_id, child_id, title, week, words) values ('22222222-2222-2222-2222-222222222222', :'fam_a', '11111111-1111-1111-1111-111111111111', 'Week 50', '2026-W50', '[{"text":"trein"}]');
select public.create_pairing_code() as code \gset

-- Ouder B maakt een eigen gezin en ziet niets van A
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
select public.create_family() as fam_b \gset
do $$ begin
  if (select count(*) from public.word_lists) <> 0 then raise exception 'FOUT: B ziet woordenlijsten van A'; end if;
  if (select count(*) from public.children) <> 0 then raise exception 'FOUT: B ziet kinderen van A'; end if;
end $$;
-- B kan niet in gezin A schrijven
do $$ begin
  begin
    insert into public.children(id, family_id, display_name, grade) values ('33333333-3333-3333-3333-333333333333', (select id from public.families limit 1), 'X', 2);
    -- als B's eigen gezin gekozen wordt, mag het; forceer A:
  exception when others then null; end;
end $$;
\set ON_ERROR_STOP off
insert into public.children(id, family_id, display_name, grade) values ('44444444-4444-4444-4444-444444444444', :'fam_a', 'Indringer', 2);
\set ON_ERROR_STOP on
do $$ begin if exists (select 1 from public.children where display_name = 'Indringer') then raise exception 'FOUT: B schreef in gezin A'; end if; end $$;

-- Anonieme tablet koppelt met de code van A
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a2', false), set_config('request.jwt.claims', '{"is_anonymous":true}', false);
\set ON_ERROR_STOP off
select public.create_family(); -- moet mislukken: anoniem
\set ON_ERROR_STOP on
-- Koppelcode bestaat uit 8 cijfers
select :'code' ~ '^[0-9]{8}$' as ok \gset
\if :ok \else \echo FOUT: koppelcode is geen 8 cijfers \endif
-- Foute code geeft null en wordt geteld; na 5 fouten blokkeert het toestel
select public.redeem_pairing_code('00000000', 'Tablet') is null as fout1_null \gset
\if :fout1_null \else \echo FOUT: foute code gaf geen null \endif
select public.redeem_pairing_code('00000001', 'Tablet'), public.redeem_pairing_code('00000002', 'Tablet'), public.redeem_pairing_code('00000003', 'Tablet');
\set ON_ERROR_STOP off
select public.redeem_pairing_code('00000004', 'Tablet'); -- 5de fout: null
select public.redeem_pairing_code(:'code', 'Tablet'); -- moet mislukken: te veel pogingen, zelfs met juiste code
\set ON_ERROR_STOP on
reset role;
do $$ begin if exists (select 1 from public.family_members where user_id = '00000000-0000-0000-0000-0000000000a2') then raise exception 'FOUT: koppelen lukte na 5 fouten'; end if; end $$;
delete from public.pairing_attempts;
set role authenticated;
-- Spaties en streepjes in de code mogen
select public.redeem_pairing_code(substr(:'code',1,4) || ' ' || substr(:'code',5,4), 'Tablet van Kind A') = :'fam_a' as gekoppeld \gset
\if :gekoppeld \else \echo FOUT: koppelen met juiste code mislukte \endif
do $$ begin if (select count(*) from public.word_lists) <> 1 then raise exception 'FOUT: tablet ziet woordenlijst niet'; end if; end $$;
-- Tablet mag budget niet wijzigen
update public.families set monthly_budget_eur = 99;
reset role;
do $$ begin if exists (select 1 from public.families where monthly_budget_eur = 99) then raise exception 'FOUT: tablet wijzigde budget'; end if; end $$;
-- Code is eenmalig
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);
\set ON_ERROR_STOP off
select public.redeem_pairing_code(:'code', 'Tweede'); -- moet mislukken
\set ON_ERROR_STOP on
do $$ begin if exists (select 1 from public.family_members where user_id = '00000000-0000-0000-0000-00000000000c') then raise exception 'FOUT: code tweemaal gebruikt'; end if; end $$;

-- ai_usage: niet schrijfbaar voor gebruikers
\set ON_ERROR_STOP off
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false), set_config('request.jwt.claims', '{"is_anonymous":false}', false);
insert into public.ai_usage(family_id, kind, model, input_tokens, output_tokens, cost_eur) values (:'fam_a', 'x', 'x', 1, 1, -5);
\set ON_ERROR_STOP on
reset role;
do $$ begin if exists (select 1 from public.ai_usage) then raise exception 'FOUT: gebruiker schreef ai_usage'; end if; end $$;

-- 4.1: gebruiker kan geen budget reserveren
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
\set ON_ERROR_STOP off
select public.reserve_ai_call(:'fam_a', null, 'x', 'x', 0);
\set ON_ERROR_STOP on
reset role;
do $$ begin if exists (select 1 from public.ai_usage) then raise exception 'FOUT: gebruiker reserveerde budget'; end if; end $$;

-- 4.1: budgetreservering (server)
update public.families set ai_enabled = true, monthly_budget_eur = 0.01 where id = :'fam_a';
set role service_role;
select public.reserve_ai_call(:'fam_a', '11111111-1111-1111-1111-111111111111', 'uitleg', 'claude-haiku-5-5', 0.006) as r1 \gset
\set ON_ERROR_STOP off
select public.reserve_ai_call(:'fam_a', null, 'uitleg', 'claude-haiku-5-5', 0.006); -- moet 'budget-op' geven (reservering telt mee)
\set ON_ERROR_STOP on
select public.finish_ai_call(:r1, 'claude-haiku-5-5', 1000, 200, 0.0002, true);
select public.reserve_ai_call(:'fam_a', null, 'uitleg', 'claude-haiku-5-5', 0.006) as r2 \gset
reset role;
do $$ begin
  if (select count(*) from public.ai_usage) <> 2 then raise exception 'FOUT: reservering telde niet mee'; end if;
  if (select status from public.ai_usage order by id limit 1) <> 'afgerond' then raise exception 'FOUT: afronden'; end if;
end $$;
update public.families set ai_enabled = false where id = :'fam_a';
set role service_role;
\set ON_ERROR_STOP off
select public.reserve_ai_call(:'fam_a', null, 'uitleg', 'x', 0); -- moet 'geen-toestemming' geven
\set ON_ERROR_STOP on
reset role;
do $$ begin if (select count(*) from public.ai_usage) <> 2 then raise exception 'FOUT: AI uit maar toch gereserveerd'; end if; end $$;

-- 4.1: bovengrens eigenaar (sinds 8/12: 2 euro, migratie budget_2eur) wint van een hoger gezinsbudget
update public.families set ai_enabled = true, monthly_budget_eur = 20 where id = :'fam_a';
set role service_role;
\set ON_ERROR_STOP off
select public.reserve_ai_call(:'fam_a', null, 'uitleg', 'x', 5.5); -- moet 'budget-op' geven
\set ON_ERROR_STOP on
reset role;
do $$ begin if (select count(*) from public.ai_usage) <> 2 then raise exception 'FOUT: bovengrens eigenaar niet afgedwongen'; end if; end $$;
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
\set ON_ERROR_STOP off
update public.app_limits set max_monthly_eur = 100;
\set ON_ERROR_STOP on
reset role;
do $$ begin if (select max_monthly_eur from public.app_limits) <> 2 then raise exception 'FOUT: ouder wijzigde bovengrens'; end if; end $$;
update public.families set ai_enabled = false where id = :'fam_a';

-- 4.1: ledger idempotent en per gezin
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
insert into public.ledger_entries(id, family_id, child_id, kind, amount, at) values ('les:1', :'fam_a', '11111111-1111-1111-1111-111111111111', 'xp', 10, now()) on conflict do nothing;
insert into public.ledger_entries(id, family_id, child_id, kind, amount, at) values ('les:1', :'fam_a', '11111111-1111-1111-1111-111111111111', 'xp', 10, now()) on conflict do nothing;
\set ON_ERROR_STOP off
update public.ledger_entries set amount = 9999;
\set ON_ERROR_STOP on
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b0', false);
reset role;
do $$ begin
  if (select count(*) from public.ledger_entries) <> 1 then raise exception 'FOUT: dubbele beloning'; end if;
  if (select amount from public.ledger_entries) <> 10 then raise exception 'FOUT: boeking gewijzigd'; end if;
end $$;

-- Ouder A wist alles
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
select public.delete_family_data();
reset role;
do $$ begin
  if exists (select 1 from public.families where id = (select id from public.families order by created_at limit 1) and id <> (select family_id from public.family_members where user_id = '00000000-0000-0000-0000-00000000000b')) then raise exception 'FOUT: gezin A niet gewist'; end if;
  if (select count(*) from public.word_lists) <> 0 then raise exception 'FOUT: woordenlijsten niet gewist'; end if;
end $$;
select 'RLS-TEST GESLAAGD' as resultaat;
