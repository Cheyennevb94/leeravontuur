# Mijn Leeravontuur 4.1

Rustige leerapp voor het 2de en 3de leerjaar (Vlaanderen): rekenen, Nederlands, wereldoriëntatie en een apart traject Arabisch en Koranvoorbereiding. Met leercoach Lumi, een avonturenkaart, spelletjes, beloningen zonder druk, een ouderdashboard en 8 afdrukbare werkboeken. Nieuw in 4.0: huiswerkscanner, huiswerkcoach met voorlezen en spraak, woordendictee, spellingtrainer, leescoach, toetsvoorbereiding en koppeling met de gsm van de ouder. Zonder cloud werkt alles offline en blijft alles op het toestel; de online AI-coach en de gsm-koppeling zijn optioneel en staan standaard uit.

## Installeren (Windows, macOS of Linux)
1. Installeer Node.js 22 LTS (https://nodejs.org). Controleer met `node -v` (minstens 20.19 of 22.12).
2. Pak de ZIP uit en open een terminal in de map.
3. `npm ci`
4. `npm run dev` en open http://localhost:5173

Productieversie: `npm run build` en daarna `npm run preview` (http://localhost:4173). Installeer de app daarna via de browser ("Installeren" / "Toevoegen aan beginscherm"); vanaf dan werkt ze offline.

## Cloud en AI-coach (optioneel)
Zonder deze stappen werkt de app volledig lokaal (OCR, voorlezen, rekencoach, dictee, spelling).
1. Supabase-project (gratis plan volstaat): migratie `supabase/migrations/*.sql` toepassen; Authentication › Anonymous sign-ins aan; e-mail-OTP aan (6-cijferige code).
2. Edge Functions `coach` en `account` uitrollen: `npx supabase functions deploy coach account --project-ref <ref>`.
3. Secrets (enkel server-side, nooit in de app): `ANTHROPIC_API_KEY` (zet je zelf), optioneel `COACH_MODEL` (standaard `claude-opus-5-5`; `claude-haiku-5-5` is ± 40× goedkoper), `ALLOWED_ORIGINS` (bv. `https://jouw-app.vercel.app`), `USD_TO_EUR` (bv. `0.92`), `AI_PROVIDER` (`anthropic` of `mock`).
4. Bouwen met `VITE_SUPABASE_URL` en `VITE_SUPABASE_ANON_KEY` (publieke sleutel) in `.env.production`, dan `npm run build` en `dist/` hosten (bv. Vercel, gratis Hobby-plan).
5. Op de gsm: app openen › "Ouder op gsm" › aanmelden met e-mail › koppelcode maken. Op de tablet: Voor ouders › Gezin & apparaten › code invullen (of scan de QR-code).
Budget en daglimiet stel je in als ouder; de server weigert vragen boven het budget.

## Werkboeken als PDF
`npm run build` en daarna `npm run pdf`. De 8 PDF's komen in `werkboeken/`. Losse weekbladen: Ouderdashboard › Werkboeken › één week kiezen › Afdrukken of PDF.

## Belangrijk
- Huiswerkfoto's worden automatisch gewist (standaard na 3 dagen); stemopnames worden nooit bewaard. Handschrift en kinderspraak worden niet altijd goed herkend: twijfelgevallen rekent de app nooit fout, een ouder kijkt ze na.
- Bestaande gegevens van 3.0 en 3.1 blijven behouden: de database wordt automatisch bijgewerkt (getest).
- Arabische oefeningen zijn nog niet nagekeken door een bevoegde leerkracht. Koranteksten, recitaties en verhalen voegt een ouder of leerkracht zelf toe (Ouderdashboard › Arabisch); kinderen zien ze pas na goedkeuring.

Meer: `PROGRESS.md`, `CURRICULUM.md`, `TESTING.md`, `AUDIT.md`, `CHANGELOG.md`, `SKILLS_USED.md`.
