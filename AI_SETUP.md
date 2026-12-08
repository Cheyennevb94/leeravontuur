# AI instellen – Mijn Leeravontuur 4.1

## Hoe het werkt
Tablet → Supabase Edge Function `coach` (met de geheime sleutel) → Anthropic. De sleutel komt nooit op de tablet.

## Modellen en prijzen (gecontroleerd 7 december 2026)
| Model | Gebruik | Prijs per miljoen tokens (in / uit) |
|---|---|---|
| Claude Haiku 5.5 (`claude-haiku-5-5`) | eenvoudige uitleg, gesprek | $0,10 / $0,50 |
| Claude Opus 5.5 (`claude-opus-5-5`) | foto's, handschrift, Arabisch, als je kind vastzit | $4 / $20 |
Omrekening naar euro met `USD_TO_EUR` (standaard 0,95). Dit is een schatting; de echte factuur staat op console.anthropic.com › Billing.

## Drie modi (Ouder › AI & privacy)
- **Zuinig**: altijd Haiku. Goedkoopst.
- **Gebalanceerd** (standaard): Haiku, en Opus enkel waar het echt nodig is.
- **Extra ondersteuning**: altijd Opus. Duurder.

## Budget
- Kies €0, €5 (aanbevolen), €10, €15, €20 of een eigen bedrag per maand, plus een daglimiet.
- Harde bovengrens van de eigenaar: **€5 per maand** (tabel `app_limits`, enkel via de database te wijzigen). Ook als een ouder meer kiest, laat de server niet meer toe.
- Waarschuwing bij 50, 75 en 90 procent. Bij 100 procent stopt de AI tot de volgende maand. De server controleert dit, niet de tablet.
- Kosten zichtbaar per model, per onderdeel en per kind.
- Gewoon dictee (voorlezen en nakijken van getypte woorden) gebruikt nooit betaalde AI.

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
