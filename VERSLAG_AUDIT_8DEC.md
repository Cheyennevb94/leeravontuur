# Verslag verbeterfase na onafhankelijke audit (8 december 2026)

Testversie, branch `claude/project-thread-lewwe1`, versie 7.0.0-alpha.5. De productieversie op de tablet is niet gewijzigd.

## Wat is geïmplementeerd
| Punt | Resultaat |
|---|---|
| 1 Gezin, apparaten, sync | Nieuw oudertabblad **Gezin & apparaten**: accountstatus, koppelen via QR of 8-cijferige code, lijst met verbonden apparaten en laatste synchronisatie, "Nu synchroniseren", duidelijke foutmeldingen. Sync uitgebreid met huiswerk, aanvragen, beloningen/instellingen en (enkel als de ouder het aanzet) schoolrapporten zonder foto's, opmerkingen of herkende tekst. Avatar en kleding gaan mee in het profiel. "Verder waar je was" op het kinddashboard, ook na oefenen op een ander toestel. Back-up herstellen: nieuwste wint, sync vergelijkt daarna opnieuw volledig, verse veiligheidskopie vóór vervangen. Gewist rapport wordt ook in de cloud gewist en komt nooit terug. |
| 2 Avatarstudio | Procedurele 3D-chibi-avatar (Three.js, lokaal): gezichten, huid- en oogkleuren, veel kapsels (ook hoofddoeken), kleren in lagen, kostuums, accessoires, seizoenskleding per wereld, 6 huisdieren. Draaien, zoomen, zwaaien/wandelen/springen/dansen/juichen. Kledingkast met tabs; alles eerst gratis passen, extra's met verdiende munten. 2D-terugval. Avatar op dashboard, kaart, spelletjes en viering. Profielschema v5 (verliesvrij). |
| 3 3D-werelden | Twaalf aparte werelden met eigen landschap, dieren, animaties, eindmissie en zachte geluidjes (standaard uit). Avatar wandelt naar de gekozen week. Weeklabels getest zonder overlap op 320–1440 px. Elke wereld apart geladen (± 3 kB). |
| 4 UI/UX | Donkere modus (AA-contrast getest in alle 9 thema's), verfijnde Lumi, confetti en sterrenkrans bij beloningen, Lucide-iconen i.p.v. UI-emoji's, modernere knoppen en kaarten, layouttest zonder horizontale scroll op 360/390/800/1440 px. |
| 5 Stem en coach | Tegenstrijdigheid opgelost (oorzaak: kopje en lijst lazen stemmen op een ander moment; Samsung-taalcodes nl_BE/nld-BEL niet herkend). Mannen/vrouwenstemmen, betrouwbaar pauzeren/hervatten/herhalen, uitspraak maaltafels, breuken, klok en geld. Coach: één stap tegelijk, wacht op het kind, interactieve groepjes, MAB-blokken, getallenlijn, breukstrook. |
| 6 AI-kosten | Standaardbudget € 0, maximum € 2 per gezin per maand (overal gelijk). Edge Function nagekeken (aanmelding, budgetslot per gezin, 8 vragen/minuut, daglimiet). Kleine fout in maandgrens gevonden en opgelost (nog te deployen). |
| 7 Rapport → leerplan | Camera/foto/PDF, meerdere pagina's, punten/percentages/letters/competenties, onzekere regels met reden, ouder kijkt na. Leerplan enkel uit nagekeken regels, startknoppen naar bestaande lessen, voortgangsgrafiek, afdrukbaar overzicht en oefenblad. |
| 8 Lezen, dictee, toetsen | Vraag boven de antwoorden (getest), "Start oefenen" bij elke toets, dictee met voorbeeldzin, enkel-het-woord en werkende snelheidsknop. Twijfel bij handschrift telt nooit als fout. |

Punten 9–11 (Arabisch, werkboeken, installatie) zijn ongewijzigd ten opzichte van 7.0-alpha.4; daar zijn geen nieuwe fouten gevonden. Zie IMPLEMENTATION_STATUS.md.

## Tests die werkelijk slagen (8 december, cloud, Linux, Chrome)
- Typecheck: 0 fouten. Productiebuild: geslaagd.
- Unit (Vitest): **45 bestanden, 475 tests geslaagd**.
- Playwright: **71 geslaagd** (desktop-flows + visuele tests op desktop, tablet en gsm), inclusief nieuwe layouttest (licht en donker) en 3D-wereldtest.
- Databank (lokale Postgres 16): RLS-test 4.x, 7.0, 7.0b en audit **geslaagd** (gezinsisolatie apparaten en nieuwe gegevens, tweede toestelregistratie, één rapport wissen).
- Screenshots: `/mnt/project-files/leeravontuur-screenshots-audit/` (avatar-, wereld- en ui-bestanden, gsm/tablet/desktop, licht en donker).

## Nog fysiek te testen
Samsung-tablet (3D-avatar en werelden: vloeiend? warm?), Android-gsm (koppelen, apparatenlijst), echte stemmen, S Pen, een echt schoolrapport, iPhone/iPad en Windows-installatie.

## Menselijke inhoudscontrole vereist
Leerinhoud leerjaar 1, 4, 5, 6; Frans; levensbeschouwing; alle Arabische en islamitische inhoud (blijft achter de leerkrachtcontrole).

## Kosten
Geen nieuwe kosten. Geen betaalde tests uitgevoerd. AI staat standaard op € 0.

## Wat de eigenaar nog moet doen
1. SQL plakken: `leeravontuur-7.0-audit.sql` (niet-destructief, mag opnieuw). Zonder die SQL werkt de app zoals vroeger (basissync).
2. Testlink bekijken en beoordelen.
3. Toestemming voor publicatie (merge naar main, Edge Function `coach` deployen).

## Bekende beperkingen
- De 3D-figuurtjes zijn procedureel gemaakt in de app; ze ogen eenvoudiger dan studio-renders.
- Op gsm-breedte is het eiland klein; labels overlappen elkaar niet maar bedekken een deel ervan.
- Donkere modus is per kind; de profielkeuze en het pincodescherm blijven licht.
- Mannen/vrouwenstem enkel herkenbaar uit de stemnaam; Google-stemmen op Android blijven "onbekend".
- Een lokale Vlaamse Piper-stem is onderzocht maar niet ingebouwd (tientallen MB, beslissing eigenaar).

## Gebruikte skills en agents
Projectskills: leeravontuur-ai-security, -security, -design, -gamification, -voice-ai, -huiswerkcoach, -dictee, -handschrift, -pedagogiek, -pdf. Agents: 4 parallelle general-purpose ontwikkelaars (sync, avatar, werelden, stem/coach/rapport), 1 UI/UX-ontwikkelaar (frontend-design-richtlijnen), en 1 onafhankelijke reviewer (feature-dev:code-reviewer) die 5 echte fouten vond; alle 5 zijn opgelost en getest.
