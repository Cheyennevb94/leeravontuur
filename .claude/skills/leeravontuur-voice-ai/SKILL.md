---
name: leeravontuur-voice-ai
description: Voorlezen (TTS), spraakherkenning (STT) en de pratende coach van Mijn Leeravontuur wijzigen. Gebruik bij wijzigingen in src/speech, src/coach/intents.ts, CoachScreen of nieuwe microfoon- of voorleesknoppen.
---

# Spraak en pratende coach

## Vaste regels
- Microfoon enkel via push-to-talk (`TalkButton`) of één korte beurt in gespreksmodus (max. 15 s, `continuous: false`). Nooit continu luisteren, nooit opnemen of bewaren.
- Volgorde STT: lokaal op het toestel (`processLocally`) → online enkel als de ouder "Online spraakherkenning" aanzette (Chrome stuurt audio naar Google) → anders typen. Typen werkt altijd.
- TTS: `speaker` (zinnen apart, markeren, pauze/stop/herhaal/vorige, snelheid 0,5–1,3, standaard 0,85). Kies een lokale nl-BE-stem, anders nl-NL.
- Starten van de microfoon stopt het voorlezen (onderbreken).
- Nooit een computerstem gebruiken als Koranrecitatie; Arabisch enkel letters/woorden, recitaties enkel goedgekeurde opnames van een leerkracht.
- Spraakherkenning van kinderen is onbetrouwbaar: leesfouten zijn "misschien", nooit automatisch fout.

## Pratende coach (4.1)
- Lokale intenties eerst (`src/coach/intents.ts`): moe → pauzevoorstel (geen diagnose), trager/sneller, herhaal, voorbeeld, snap-niet, is-juist, tip, stop. Die kosten geen AI.
- Sprak het kind, dan spreekt de coach het antwoord uit. Gespreksmodus (`autoListen`) luistert pas één keer opnieuw nadat het voorlezen klaar is (`speaker.whenDone()`), met zichtbare knop "Stop met luisteren".
- Herkenning met zekerheid < 0,6 komt in het invoerveld zodat het kind kan verbeteren vóór verzenden.
- Betaalde spraakdiensten (Whisper, Google STT, ElevenLabs …) nooit zonder toestemming van de ouder; nu niet actief.

## Testen
Unit: `src/speech/tts.test.ts`. Echte stemmen en microfoon kunnen enkel op het toestel (Samsung-tablet, Chrome) getest worden; zie TESTING.md.
