-- Mijn Leeravontuur: bovengrens AI-budget € 2 per gezin per maand (beslissing eigenaar 8/12/2026).
-- Elke ouder kiest zelf een bedrag tussen € 0 en € 2. Wist niets.
update public.app_limits set max_monthly_eur = 2;
update public.families set monthly_budget_eur = least(monthly_budget_eur, 2);
alter table public.families alter column monthly_budget_eur set default 2;
