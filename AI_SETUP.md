# AI instellen – Mijn Leeravontuur 4.1

## Hoe het werkt
Tablet → Supabase Edge Function `coach` (met de geheime sleutel) → Anthropic. De sleutel komt nooit op de tablet.

## Modellen en prijzen (gecontroleerd 7 december 2026, opnieuw 8 december 2026)
| Model | Gebruik | Prijs per miljoen tokens (in / uit) |
|---|---|---|
| Claude Haiku 5.5 (`claude-haiku-5-5`) | eenvoudige uitleg, gesprek | $0,10 / $0,50 |
| Claude Opus 5.5 (`claude-opus-5-5`) | foto's, handschrift, Arabisch, als je kind vastzit | $4 / $20 |
Modelnamen en prijzen komen overeen met de officiële Anthropic-modellentabel (nagekeken 8/12/2026; Haiku 5.5: deze prijs geldt tot 100 000 tokens per vraag, de coach blijft daar ver onder). Opus 5.5 denkt altijd na (`thinking` kan niet uit); de coach stuurt daarom enkel `output_config.effort`. Omrekening naar euro met `USD_TO_EUR` (standaard 0,95). Dit is een schatting; de echte factuur staat op console.anthropic.com › Billing.

## Drie modi (Ouder › AI & privacy)
- **Zuinig**: altijd Haiku. Goedkoopst.
- **Gebalanceerd** (standaard): Haiku, en Opus enkel waar het echt nodig is.
- **Extra ondersteuning**: altijd Opus. Duurder.

## Budget (audit 8/12/2026)
- **Standaard € 0**: zolang de ouder geen bedrag kiest, wordt er niets betaald, ook niet als de coach aanstaat. Nieuwe gezinnen krijgen in de databank `monthly_budget_eur = 0` (migratie `20261208180000_leeravontuur_70_audit.sql`); de app toont dan "Het budget staat op € 0".
- Keuzes in de app: € 0, € 0,50, € 1, € 1,50, € 2 of een eigen bedrag tot € 2, plus een daglimiet.
- Harde bovengrens van de eigenaar: **€ 2 per gezin per maand** (tabel `app_limits.max_monthly_eur = 2`, migratie `20261208160000_budget_2eur.sql`; enkel via de databank te wijzigen). Ontbreekt die rij, dan geldt € 0. De app (`MAX_BUDGET_EUR` in `src/ai/budget.ts`) begrenst ook op € 2, en oudere toestellen die nog € 5 bewaarden tonen voortaan maximaal € 2. Het oude verschil (€ 5 getoond, € 2 aanbevolen) is daarmee weg.
- Waarschuwing bij 50, 75 en 90 procent. Bij 100 procent stopt de AI tot de volgende maand. De server controleert dit, niet de tablet.
- Kosten zichtbaar per model, per onderdeel en per kind.
- Gewoon dictee (voorlezen en nakijken van getypte woorden) gebruikt nooit betaalde AI.

## Controle van de Edge Function `coach` (8/12/2026, niet gedeployd)
| Punt | Hoe | Oordeel |
|---|---|---|
| Aanmelding | `auth.getUser()` met het token van de aanvrager; zonder geldige gebruiker 401 | in orde |
| Gezin | lid van `family_members` (service role); kind-id enkel bewaard als het kind bij dat gezin hoort | in orde |
| Toestemming | `families.ai_enabled` moet aan staan; foto's enkel met `photos_to_ai` | in orde |
| Budget | `reserve_ai_call` (enkel `service_role`): slot per gezin (`pg_advisory_xact_lock`), reservering met de slechtst mogelijke kost vóór de oproep, grens = kleinste van gezinsbudget en `app_limits`; verlopen reserveringen na 5 min vrijgegeven | in orde |
| Limieten | max. 8 vragen per minuut per gezin, daglimiet van de ouder (max. 200), aanvraag max. 2,5 MB, `max_tokens` 4000 | in orde |
| Herkomst | `ALLOWED_ORIGINS` (CORS); zonder Origin-header (geen browser) blijft aanmelding verplicht | in orde |
| Sleutel | `ANTHROPIC_API_KEY` enkel als secret van de functie, nooit in de frontend | in orde |
| Logging | enkel soort fout, geen inhoud of sleutel | in orde |
| Maandverbruik in het antwoord | rekende met het begin van de maand in UTC, de budgetcontrole met Europe/Brussels | **kleine fout, hersteld** in de code (`monthStartBrussels` in `_shared/coach-core.ts`, met test). Enkel de weergave was fout (eerste 1–2 uur van de maand); het budget zelf werd altijd juist bewaakt. Wordt pas actief bij de volgende deploy van `coach`. |

## Controle zonder kosten
Testcentrum › "AI-coach" vraagt enkel of de sleutel ingesteld is. Er wordt niets naar Anthropic gestuurd.

## Andere aanbieders
De code heeft één `AiProvider`. Een andere aanbieder (OpenAI, Gemini, lokaal model) kan erbij, maar wordt niet geactiveerd zonder toestemming van de ouder. Zie PRIVACY.md voor de leeftijdsvoorwaarden.

## Spraak
- Voorlezen: stem van het toestel (gratis). Dicteewoorden altijd rustig (max. snelheid 0,8) met een stilte van 0,8 s tussen woord en zin; "Trager" voor één beurt.
- Herkenning: spraakherkenning van het toestel. Claude kan geen audio verwerken.
- Onderzocht: Whisper lokaal in de browser (transformers.js, gratis, audio blijft op de tablet, model ±80 MB). Gewone Whisper maakt nog fouten bij kinderstemmen; fijnafstemming op Nederlandstalige kinderspraak (JASMIN-CGN) helpt. Enkel na toestemming van de eigenaar.
- Betaalde spraakdiensten (OpenAI Whisper API, Google Cloud Speech) niet actief.

## Stem (voorlezen)
- Lumi gebruikt de stem van het toestel (gratis, `src/speech/tts.ts`). De app kiest automatisch de beste: eerst stemmen op het toestel zelf, geen eSpeak, nl-BE vóór nl-NL, natuurlijke/verbeterde stemmen eerst. Online browserstemmen (Edge "Online (Natural)", Chrome "Google Nederlands") worden enkel gekozen als de ouder dat in de Stemstudio toestaat of ze zelf kiest: de voorgelezen tekst gaat dan naar Microsoft/Google.
- Vóór het voorlezen wordt Nederlandse tekst genormaliseerd (`src/speech/normalize.ts`: 3 × 4 → 3 maal 4, € 2,50 → 2 euro 50, 1/2 → een half …). Arabische tekst nooit; een computerstem is nooit een Koranrecitatie.
- Stemstudio voor ouders: `src/screens/VoiceStudio.tsx` (stemmen beluisteren en kiezen, tempo, toonhoogte, volume).
- Betaalde cloudstemmen (Azure, Google Cloud, ElevenLabs, OpenAI) staan **niet** aan. Prijzen (opgezocht 8 december 2026) en hoe je gratis een betere stem krijgt op Android, iPad en Windows: zie **VOICE_SETUP.md**.
