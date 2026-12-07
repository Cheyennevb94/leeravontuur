---
name: leeravontuur-arabisch
description: Arabisch-, Koran- of islamgerelateerde inhoud van Mijn Leeravontuur toevoegen of wijzigen. Gebruik altijd voor alles in src/content/arabic*, storyDrafts, ArabicHome of ArabicReview.
---

# Arabisch en Koran

## Harde regels
1. **Nooit** Koranteksten typen, genereren of uit het geheugen invullen. Teksten komen enkel uit een gecontroleerde bron die de ouder/leerkracht importeert, met bron en licentie.
2. **Nooit** een computerstem of zelfgemaakte opname als Koranrecitatie. Computerstem alleen voor losse letters, duidelijk gemarkeerd.
3. Alle religieuze inhoud (soeratekst, recitatie, verhaal, letteropname) start als `concept` en is onzichtbaar voor kinderen tot een bevoegde leerkracht goedkeurt (`src/db/contentRepo.ts`). Een wijziging zet de status terug.
4. Arabische oefeningen dragen `needsReview: true` tot een leerkracht ze nakeek.
5. Geen uitspraakbeoordeling door de app.
6. Herkenning (OCR/AI) van Arabisch: letterlijk lezen, nooit harakat of letters toevoegen, `[?]` bij twijfel, foto altijd naast de tekst tonen, RTL. Lokale OCR leest harakat (fatha, kasra, damma, sukūn, shadda, tanwīn) niet betrouwbaar; AI-modus `arabisch-lezen` met onzekerheid zichtbaar. Nooit een Koranvers aanvullen.

## Techniek
- Lettervormen via de tatweel (`arabicForms.ts`), nooit handmatig ingevulde presentatievormen.
- RTL: `dir="rtl"`, `lang="ar"`, klasse `.ar` (Noto Naskh Arabic, lokaal).
- PDF's via Chrome (`scripts/make-pdfs.mjs`), omdat Chrome de verbonden vormen correct maakt; controleer door pagina's naar PNG om te zetten en te bekijken.

## Bronnen voor ouders/leerkrachten
Tanzil.net (Uthmani-tekst, licentie: ongewijzigd en met bron) of materiaal van de eigen moskee/leerkracht. De app haalt zelf niets van het internet.
