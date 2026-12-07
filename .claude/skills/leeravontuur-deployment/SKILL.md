---
name: leeravontuur-deployment
description: Mijn Leeravontuur publiceren (GitHub, Vercel, Supabase-migraties en Edge Functions). Gebruik bij elke release, bij wijzigingen in supabase/migrations of supabase/functions, of bij DEPLOYMENT.md.
---

# Publiceren

## Regels
- Enkel gratis abonnementen (Supabase Free, Vercel Hobby). Niets betalends zonder toestemming.
- Eén Supabase-project: `leeravontuur` (lazrrbgwkfzlwttuxzjp, Frankfurt). Geen tweede aanmaken. Niets verwijderen zonder toestemming.
- Frontend krijgt enkel `VITE_SUPABASE_URL` en `VITE_SUPABASE_ANON_KEY` (publieke key). `ANTHROPIC_API_KEY` enkel als Edge Function-secret; nooit vragen, tonen of loggen.
- GitHub-repo privé; eerst controleren of er al een is; aanmaken pas na toestemming.

## Volgorde
1. QA (skill leeravontuur-qa) groen.
2. Migraties in volgorde: `20261207120000_leeravontuur_4.sql`, `20261207180000_leeravontuur_41.sql`.
3. Edge Functions `coach` en `account` deployen; secrets/env: `ALLOWED_ORIGINS` (Vercel-URL), optioneel `USD_TO_EUR`, `COACH_MODEL_ZUINIG`, `COACH_MODEL_STERK`.
4. Gratis controle: coach `{check:true}` → keyConfigured true.
5. Supabase-advisors (security, performance) nakijken.
6. Vercel: framework Vite, build `npm run build`, output `dist`, env-variabelen hierboven. Push naar main = automatische deploy.
7. Op het toestel: Testcentrum doorlopen.
