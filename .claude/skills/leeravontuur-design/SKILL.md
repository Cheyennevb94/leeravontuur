---
name: leeravontuur-design
description: Schermen of illustraties van Mijn Leeravontuur ontwerpen of aanpassen (kindschermen, Lumi, avatars, werelden, avonturenkaart). Gebruik bij elke visuele wijziging.
---

# Ontwerp Mijn Leeravontuur

Doelgroep: kinderen van 7 tot 9 jaar, Vlaanderen. Rustig, warm, niet druk.

## Vaste bouwstenen
- Mascotte **Lumi** (`src/components/art/Lumi.tsx`): stemmingen blij, denkt, juicht, rustig, zwaait. Lumi praat via `LumiSays` en is nooit bang makend of streng.
- Avatars (`AvatarArt.tsx`): alle kapsels, kleuren en kleren voor iedereen. Hoofddoek is een gewoon kapsel. Accessoires via level of munten.
- Werelden (`WorldScene.tsx`): 9 thema's, alle thema's voor elk kind. Hoog contrast verbergt decoratie.
- Klassen: `.hero`, `.tile`, `.lesson-card`, `.stone`, `.sticker-slot`, `.display` (Baloo 2), lettertype Atkinson Hyperlegible, Arabisch Noto Naskh.

## Regels
1. Knoppen minstens 48px hoog; belangrijke acties groter. Eén hoofdactie per scherm.
2. Kleur draagt nooit alleen betekenis: altijd tekst of icoon erbij.
3. Animatie enkel als reactie of één moment (viering); respecteer `data-reduced-motion` en `prefers-reduced-motion`.
4. Contrast AA in alle thema's (`themes.test.ts`). Test hoog contrast en grote letters.
5. Geen tracking, geen externe afbeeldingen of lettertypes van het net: alles lokaal (offline).
6. Teksten in eenvoudig Vlaams Nederlands, actieve zinnen, geen hoofdletters als labels.

## Controle
Screenshots via `npx playwright test visual` (desktop, tablet, mobiel) en ze echt bekijken: overloop, overlappen, leesbaarheid.
