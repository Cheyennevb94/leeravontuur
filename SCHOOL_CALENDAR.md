# Vlaamse schoolkalender (7.0)

Code: `src/domain/schoolCalendar.ts` (+ `schoolCalendar.test.ts`), werelden in `src/domain/worlds.ts`.

## Bron
vlaanderen.be › Onderwijs en vorming › Wat mag en moet op school › Schoolvakanties
(https://www.vlaanderen.be/onderwijs-en-vorming/wat-mag-en-moet-op-school/schoolvakanties-vrije-dagen-en-afwezigheden/schoolvakanties), geraadpleegd op 8 december 2026.

## Regels in de code
- Schooljaar = 1 september t.e.m. 31 augustus. Eerste schooldag 1 september (za/zo → maandag erna). Laatste schooldag 30 juni (za/zo → vrijdag ervoor).
- Tijdzone Europe/Brussels (`brusselsDay`). Geen vaste datum in de code: "vandaag" komt van de klok.
- Leerweek 1 = de week (maandag–zondag) waarin 1 september valt. 52 pedagogische weekeenheden blijven bestaan en lopen gelijk met de kalenderweken.
- Een kalenderweek hoort bij de maand van haar donderdag.
- Een week is een vakantieweek als de vakantie minstens 3 schooldagen (ma–vr) van die week bedekt.

## Gecontroleerde schooljaren
| Schooljaar | Herfst | Kerst | Krokus | Pasen | Feestdagen | Zomer |
|---|---|---|---|---|---|---|
| 2026–2027 | 2–8 nov 2026 | 21 dec 2026 – 3 jan 2027 | 8–14 feb 2027 | 29 maa – 11 apr 2027 | 11 nov, 1 mei, 6–7 mei (Hemelvaart), 17 mei (Pinkstermaandag) | 1 jul – 31 aug 2027 |
| 2027–2028 | 1–7 nov 2027 | 27 dec 2027 – 9 jan 2028 | 28 feb – 5 maa 2028 | 3–17 apr 2028 | 11 nov, 1 mei, 25–26 mei, 5 jun | 1 jul – 31 aug 2028 |

Andere schooljaren: enkel begin, einde en zomervakantie; de app zegt dat eerlijk en ouders kunnen vakanties toevoegen. Voeg een nieuw schooljaar pas toe na controle in de officiële bron.

## Schoolspecifieke dagen
Ouders voegen pedagogische studiedagen, facultatieve vrije dagen of andere vrije dagen toe bij *Voor ouders › Profiel › Schoolkalender* (`profile.schoolDays`, bron 'ouder').

## Testscenario 8 december 2026
Schooljaar 2026–2027, leerweek 15 (7–13 dec), december, wereld "Het sneeuwkoninkrijk". September t.e.m. november staan niet op afgewerkt tenzij die lessen echt gedaan zijn. Getest in `schoolCalendar.test.ts` en `tests/e2e/v70.spec.ts` (Playwright met vaste klok).

## Twaalf werelden
sep leerbos · okt drakenland · nov dinosauruswereld · dec sneeuwkoninkrijk · jan ruimte · feb betoverd kasteel · maa safari · apr onderwater · mei wolkenrijk · jun kampioenenrijk · jul schateiland · aug vakantieavontuur.

## Nog niet gedaan
Schooljaarovergang (ouder bevestigt overgang naar volgend leerjaar, archief) en 3D-kaart: zie IMPLEMENTATION_STATUS.md.
