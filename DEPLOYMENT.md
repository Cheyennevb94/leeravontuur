# Publiceren – Mijn Leeravontuur 4.1

Enkel gratis abonnementen: Supabase Free en Vercel Hobby.

## 1. Supabase (project `leeravontuur`, Frankfurt)
1. Migraties in volgorde: `supabase/migrations/20261207120000_leeravontuur_4.sql`, daarna `20261207180000_leeravontuur_41.sql`.
2. Authentication › Sign In / Providers: **Anonymous sign-ins** aan (tablet) en **Email** aan (ouder, met code).
3. Edge Functions `coach` en `account` deployen.
4. Secrets: `ANTHROPIC_API_KEY` (door de eigenaar zelf), `ALLOWED_ORIGINS` = de Vercel-link. Optioneel: `USD_TO_EUR`, `COACH_MODEL_ZUINIG`, `COACH_MODEL_STERK`.

## 2. GitHub (privé)
Push de code naar een privé-repository. Zonder `.env`, `node_modules`, `dist`.

## 3. Vercel
1. Maak een gratis Hobby-account op vercel.com (aanmelden met GitHub).
2. Add New › Project › kies de repository.
3. Framework: Vite. Build: `npm run build`. Output: `dist`.
4. Environment Variables: `VITE_SUPABASE_URL` en `VITE_SUPABASE_ANON_KEY` (publieke key uit Supabase › Settings › API).
5. Deploy. Elke push naar `main` publiceert automatisch.

## 4. Controle
- Open de link op de tablet, installeer (zie ANDROID_INSTALL.md), doorloop het Testcentrum.
- Testcentrum › AI-coach: gratis controle of de sleutel staat.

## 5. Automatische updates en terugdraaien (vanaf 7.0.0-alpha.6)
- Elke push naar `main` publiceert via Vercel. Toestellen halen de nieuwe versie op de achtergrond op (elk uur en bij terugkeer naar de app).
- De nieuwe versie wordt actief zodra de app naar de achtergrond gaat **en er geen les bezig is**, of als iemand op "Bijwerken" tikt. Nooit tijdens een les, spel, dictee, toets of atelier (`BUSY_ROUTES` in `src/pwa/update.ts`).
- Updaten vervangt enkel de bestanden in de cache. IndexedDB (profielen, XP, munten, badges, rapporten, instellingen) blijft staan. Schemawijzigingen enkel via een nieuwe stap in `db.ts`/`migrations.ts`, nooit een oude stap wijzigen.
- Versienummer: `package.json` (zichtbaar in de app). Bij elke publicatie: versie verhogen, `CHANGELOG.md` en `src/pwa/releaseNotes.ts` bijwerken (een test controleert dat ze overeenkomen).
- **Terugdraaien:** Vercel › project leeravontuur › Deployments › vorige werkende productieversie › "Instant Rollback" (of "Promote to Production"). Toestellen krijgen die versie bij hun volgende controle; lokale gegevens blijven. Daarna de fout herstellen op een branch en opnieuw publiceren. Een terugdraai maakt een databasemigratie niet ongedaan: migraties zijn daarom altijd uitbreidend (geen kolommen wissen).
