---
name: leeravontuur-spraak
description: Voorlezen (TTS) en spraakherkenning (STT) in Mijn Leeravontuur wijzigen. Gebruik bij wijzigingen in src/speech of bij nieuwe schermen met voorlees- of microfoonknoppen.
---

# Spraak

## Vaste regels
- Microfoon enkel via push-to-talk (`TalkButton`) of één korte beurt in gespreksmodus (max. 15 s, `continuous: false`). Nooit continu luisteren, nooit opnemen of bewaren.
- Volgorde STT: lokaal op het toestel (`processLocally`) → online enkel als de ouder "Online spraakherkenning" aanzette (Chrome stuurt audio naar Google) → anders typen. Typen werkt altijd.
- TTS: `speaker` (zinnen apart, markeren, pauze/stop/herhaal/vorige, snelheid 0,5–1,3, standaard 0,85). Kies een lokale nl-BE-stem, anders nl-NL.
- Starten van de microfoon stopt het voorlezen (onderbreken).
- Nooit een computerstem gebruiken als Koranrecitatie; Arabisch enkel letters/woorden, recitaties enkel goedgekeurde opnames van een leerkracht.
- Spraakherkenning van kinderen is onbetrouwbaar: leesfouten zijn "misschien", nooit automatisch fout.

## Testen
Unit: `src/speech/tts.test.ts`. Echte stemmen en microfoon kunnen enkel op het toestel (Samsung-tablet, Chrome) getest worden; zie TESTING.md.
