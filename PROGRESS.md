# Voortgang – Mijn Leeravontuur 3.1

Laatste update: 5 december 2026 (3.1: audit, verbeteringen en afwerking).

Legenda: ✅ klaar en getest · 🟡 klaar, maar menselijke controle of meer testen nodig · ⬜ niet gedaan

| Onderdeel | Status | Opmerking |
|---|---|---|
| Bestaande profielen, voortgang, XP, munten, beloningen behouden | ✅ | DB v1 → v2 en profiel-schema 1 → 2, getest met echte v1-database |
| Bug: herhaling met Arabische vragen (startReview/findLesson) | ✅ | centrale `resolve.ts`, regressietests |
| Weeknummer bij zomer-/wintertijd | ✅ | UTC-datumverschil, getest |
| Leercoach Lumi (uitleg vooraf, tip, kleine stappen, minder keuzes, voorbeeld, 3 pogingen, oefenvraag, pauze) | ✅ | e2e getest |
| Oefenstanden rustig / normaal / extra uitdaging | ✅ | rustig telt niet als hulp |
| Statistiek: in één keer / na nieuwe poging / met hulp / nog niet | ✅ | één categorie per vraag, getest |
| Ontwerp: startscherm met wereld, Lumi, weekplanning, avonturenkaart, tegels | ✅ | screenshots bekeken in 9 werelden × 3 formaten |
| Avatar-bouwer, kledingkast (16 accessoires: level of munten), stickerbord, trofeeën per vak, mijlpalen | ✅ | |
| 59 badges (53 behouden + doorzetten en beter doen) | ✅ | |
| Jaarprogramma: 2 × 52 weken, 2 × 208 lessen, 2 × 1.248 vragen | ✅/🟡 | 10 soorten vraagstukken, 28 leesteksten, 18 creatieve opdrachten; leerkrachtcontrole nodig |
| Weekplanning (instelbaar, met Arabisch) | ✅ | |
| Arabisch: letterkaarten met vormen, opname of computerstem (enkel letters), Arabische memory | ✅/🟡 | inhoud nog na te kijken |
| Leerkracht-controle voor soera's, recitaties, verhalen, letteropnames | ✅ | kind ziet enkel goedgekeurd; e2e getest |
| Koranteksten en recitaties in de app | ⬜ (bewust) | in te voeren door ouder/leerkracht uit gecontroleerde bron |
| 5 conceptverhalen over profeten | 🟡 | verborgen tot goedkeuring |
| Ouderdashboard: grafieken, begin/eind, per leerdoel, aanbevelingen, weekplan, maandrapport, jaaroverzicht, Arabisch apart | ✅ | dataviz-skill, palet gevalideerd |
| 8 PDF-werkboeken | ✅/🟡 | Chrome-PDF, beelden bekeken; nog niet op papier afgedrukt |
| 15 spelletjes | ✅ | elk apart in e2e (zie TESTING.md voor de grenzen) |
| QA (npm ci, tsc, vitest 85, build, playwright 33, axe, audit, codereview) | ✅ | Firefox/WebKit niet (niet geïnstalleerd) |

## Volgende stappen
1. Leerkracht laat de lesinhoud nakijken; bevoegde Arabisch-/Koranleerkracht kijkt de Arabische oefeningen en conceptverhalen na en voert gecontroleerde teksten en opnames in.
2. Met toestemming: Firefox en WebKit installeren en de tests daar draaien; testen op een echte tablet en met een schermlezer.
3. Werkboeken een keer op papier afdrukken en bijsturen.
4. vite-plugin-pwa opvolgen voor een versie zonder de matige kwetsbaarheden in bouwgereedschap.
