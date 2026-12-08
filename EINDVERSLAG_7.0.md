# Eindverslag Mijn Leeravontuur 7.0 (testversie, 8 december 2026)

## Kort
Alle fases 0 tot 12 zijn gebouwd op de testversie. De echte app op de tablet is niet veranderd. Publiceren gebeurt pas na jouw goedkeuring.

- Testlink: https://leeravontuur-git-claude-project-t-da83eb-cheyennevb94s-projects.vercel.app (eigen opslag, raakt de tablet niet)
- Code: branch `claude/project-thread-lewwe1`, PR #1 naar main (niet samengevoegd)

## Wat is er nieuw
| Onderdeel | Wat | Status |
|---|---|---|
| Schoolkalender | Vlaamse kalender 2026–27 en 2027–28, vakanties, eigen studiedagen; leerweek volgt het echte schooljaar | Automatisch getest |
| Avonturenkaart | 12 maandwerelden; 3D-eiland (Three.js) met tik op een week; gewone kaart blijft als reserve | Automatisch getest, op tablet nog te proberen |
| Ouderaccount | Account met wachtwoord, wachtwoord vergeten, aanmeldlink als alternatief | Gebouwd, live nog te testen |
| Synchronisatie | Voortgang, XP, munten, badges, herhaling en spelling op alle toestellen; nooit overschrijven, nooit dubbel, back-up vooraf; kind wissen in de cloud | Automatisch getest (ook met een echte databank lokaal) |
| Koppelen | 8 cijfers of QR-code; lijst van toestellen | Gebouwd |
| Installatie | Installatiecentrum voor Android, iPhone/iPad en Windows met QR; updates nooit tijdens een les | Automatisch getest, op toestellen nog te proberen |
| Leerjaren | 1ste tot 6de leerjaar, elk 52 weken × 4 lessen; 2de en 3de bewezen ongewijzigd; 16 werkboeken als PDF | Automatisch gevalideerd, leerkracht moet nog nakijken |
| Schooljaarovergang | Vanaf 15 juni vraagt de app de ouder om te bevestigen; niets gewist; vorig leerjaar blijft te herhalen | Automatisch getest |
| Begrijpend lezen en toetsen | Vraag altijd zichtbaar; toetsvoorbereiding met Start oefenen, proeftoets en oefenplan | Automatisch getest |
| Stem en huiswerkcoach | Juiste uitspraak van ×, :, €, breuken en tijden; Stemstudio; coach geeft tips van klein naar groot en uitleg stap voor stap | Automatisch getest, klank enkel op het toestel te beoordelen |
| Rapportanalyse | Rapport fotograferen of zelf invullen, verplicht nakijken, analyse en oefenvoorstel; blijft op het toestel | Automatisch getest met verzonnen rapporten |
| Frans en levensbeschouwing | Frans voor 3de–6de leerjaar; kaartjes voor de 7 erkende levensbeschouwelijke vakken; kinderen zien enkel nagekeken kaartjes | Leerkracht moet nog nakijken |

## Gebruikte skills en agents
- Skills: leeravontuur-design, -android, -voice-ai, -huiswerkcoach, -arabisch, -inhoud, -pedagogiek, -ai-security en dataviz.
- Agents: 3 tegelijk (installatie, stem en coach, godsdiensten en Frans), daarna 2 (leerjaar 1–6 en rapportanalyse), daarna een onafhankelijke code- en beveiligingsreview. Die vond 4 hoge en 9 middelgrote punten; ze zijn allemaal opgelost. Details staan in AGENTS_USED.md.

## Testresultaten
- 345 unit tests groen, waaronder de controle van alle vragen van 6 leerjaren.
- 68 browsertests groen: 60 op desktop en 8 met schermafbeeldingen op tablet en gsm. Ze controleren onder meer overlap op 14 schermbreedtes.
- Databanktests (rechten per gezin, synchronisatie, kind wissen): geslaagd.
- Niet getest: Firefox en Safari (niet geïnstalleerd), en de echte toestellen.

## Kosten
- Er zijn vandaag geen betaalde diensten gebruikt en geen betaalde AI-tests gedaan.
- Three.js is gratis (MIT-licentie).
- Supabase en Vercel blijven op het gratis plan.

## Eerlijke grenzen
- De nieuwe inhoud is nog door geen leerkracht nagekeken: leerjaren 1 en 4–6, Frans en levensbeschouwing.
- Handschrift, kinderspraak en echte rapporten zijn niet met echte gegevens getest.
- De Arabisch-voortgang gaat mee in de synchronisatie als die aanstaat. Daaruit kan een geloof afgeleid worden; dat staat in de uitleg.
- Tot de AI-coach opnieuw gepubliceerd is, behandelt hij het 1ste leerjaar als het 2de en het 4de tot 6de als het 3de.
- Er is geen echte Android-, iPhone- of Windows-app uit een winkel. Het gaat om een geïnstalleerde web-app (PWA).

## Wat ik van jou nodig heb (één per keer)
1. De SQL `leeravontuur-7.0-wissen.sql` plakken in Supabase.
2. De testlink bekijken, bij voorkeur ook op de tablet en de gsm.
3. Het budget van € 5 per maand opnieuw bevestigen.
4. Toestemming om te publiceren. Dan doe ik vier dingen:
   - de code samenvoegen naar main;
   - de testlink toevoegen aan de toegestane adressen in Supabase (één klik van jou);
   - de AI-coach opnieuw publiceren voor leerjaar 1–6;
   - de tablet laten bijwerken. Dat gebeurt nooit tijdens een les, en er wordt niets gewist.
