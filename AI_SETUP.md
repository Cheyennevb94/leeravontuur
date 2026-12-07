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
