# Beveiliging – Mijn Leeravontuur 4.1

## Sleutels
- In de frontend staan enkel publieke waarden: `VITE_SUPABASE_URL` en `VITE_SUPABASE_ANON_KEY` (publieke key). Die zijn veilig omdat RLS alles per gezin afschermt.
- `ANTHROPIC_API_KEY` staat enkel als Supabase Edge Function-secret. Nooit in code, GitHub, screenshots, logs of documentatie.
- `.env` staat in `.gitignore` en wordt niet in de ZIP gestoken.

## Database (Supabase, Postgres)
- Row Level Security op alle tabellen; alles hangt aan `my_family()`.
- Toestellen kunnen het budget, de AI-toestemming en `ai_usage` niet zelf wijzigen.
- `reserve_ai_call` / `finish_ai_call` enkel voor `service_role` (de Edge Function). Gelijktijdige aanvragen wachten op een slot per gezin, zodat het budget niet overschreden kan worden.
- Beloningen (`ledger_entries`) kunnen enkel toegevoegd worden, niet gewijzigd of verwijderd; een vaste id voorkomt dubbele beloningen.
- Test: `bash scripts/test-db.sh` → "RLS-TEST GESLAAGD".

## Edge Function `coach`
- Controleert de aanmelding en of het toestel bij het gezin hoort, opnieuw de AI-toestemming, en of het kind bij het gezin hoort.
- Invoer wordt gevalideerd (grootte, modus, id-formaat), persoonsgegevens gemaskeerd, blad-tekst behandeld als data (prompt-injectie).
- Maximaal 8 aanvragen per minuut per gezin, daglimiet, maandbudget.
- Foutmeldingen zijn kort en kindvriendelijk; de log bevat enkel een foutcode, nooit inhoud of sleutels.
- `ALLOWED_ORIGINS` beperkt welke websites de functie mogen aanroepen.

## Melden
Zie je een probleem? Zet de AI uit in Ouder › AI & privacy en meld het aan de beheerder van het project.
