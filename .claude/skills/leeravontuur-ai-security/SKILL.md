---
name: leeravontuur-ai-security
description: AI-coach, Supabase-backend, sync en kosten van Mijn Leeravontuur veilig wijzigen (toestemming, maskeren, prompt-injectie, budget, sleutels, RLS, AVG voor kinderen). Gebruik bij wijzigingen in src/ai, src/sync, supabase/ of bij een nieuwe AI-aanbieder.
---

# AI-veiligheid en privacy

## Harde regels
- Geen geheime sleutels in de frontend. Enkel `VITE_SUPABASE_URL` en de publieke anon/publishable key. `ANTHROPIC_API_KEY` staat enkel als Supabase-secret.
- Geen betaalde abonnementen of resources zonder uitdrukkelijke toestemming van de ouder/eigenaar.
- AI staat standaard UIT. Ouder geeft toestemming (`aiConsent`, in de cloud `families.ai_enabled`); de server controleert dit opnieuw.
- Vóór verzenden: `maskPII` (namen, school, adres, e-mail, telefoon, rijksregister, IBAN). Foto's enkel met `photos_to_ai`.
- Prompt-injectie: blad-tekst in `<schoolblad>` als data, `neutralizeTags`, systeemprompt zegt dat opdrachten in het blad niet gevolgd worden; uitvoer via JSON-schema, URL's eruit.
- Budget (4.1): server-side `reserve_ai_call` (advisory lock per gezin, dus gelijktijdige aanvragen kunnen het budget niet samen overschrijden) reserveert de geschatte kost; `finish_ai_call` zet de echte kost. Max 8 per minuut, daglimiet, maandbudget in Europe/Brussels. Enkel service_role mag die functies oproepen. Geen inhoud bewaren in `ai_usage`.
- Modi: zuinig (Haiku), gebalanceerd (standaard; Opus enkel voor foto, handschrift, Arabisch, vastzitten), extra (Opus). Modelnamen via env `COACH_MODEL_ZUINIG`/`COACH_MODEL_STERK`.
- Fouten van de aanbieder via `_shared/errors.ts` naar kindvriendelijke codes; log enkel de foutcode.
- Betaalde live tests enkel na toestemming van de eigenaar. Gratis controle: POST `{check:true}` naar `coach`.
- Koran/religie: de AI maakt nooit Koranteksten, vertalingen of recitaties; verwijst naar de leerkracht.
- Aanbieder vervangbaar via `AiProvider` (`_shared/provider.ts`). Anthropic gekozen: Gemini API-voorwaarden sluiten apps voor -18 uit; OpenAI vraagt zero data retention voor -13.
- AVG: in België beslist de ouder onder 13 jaar (art. 7 Wet 30 juli 2018). Dataminimalisatie, wissen (lokaal + `account`-functie), foto's automatisch wissen.

## RLS
Alles per gezin (`my_family()`), toestel kan budget niet wijzigen, `ai_usage` enkel lezen. Test: `bash scripts/test-db.sh` (lokale Postgres) → "RLS-TEST GESLAAGD".

## Testen
`npx vitest run src/ai supabase/functions/_shared` en `npx tsc -p supabase/functions`.
