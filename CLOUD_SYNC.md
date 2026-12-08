# Synchronisatie tussen toestellen (7.0)

Code: `src/sync/records.ts` (regels + versturen/ophalen), `src/sync/sync.ts` (`syncTablet`, `syncNow`, status), `src/screens/family/FamilyCenter.tsx` (UI), migratie `supabase/migrations/20261208100000_leeravontuur_70_sync.sql`.

## Wat gaat mee
Profiel (incl. leerjaar, weekstand, thema, avatar, kledingkast, instellingen), lesresultaten, pogingen per vraag, herhaling (Leitner), ontgrendelingen (badges, accessoires), spelling, dictees, leessessies, XP en munten (grootboek), woordenlijsten, toetsen, huiswerk van de ouder.
**Ook:** de schakelaar Arabisch en islamitische inhoud en de Arabisch-voortgang (als die aanstaat). Daaruit kan een geloofsovertuiging afgeleid worden; de ouder ziet dit in de uitleg bij het aanzetten.
**Nooit:** foto's, stemopnames, coachgesprekken, pincode, levensbeschouwelijk vak (`schoolCourse`). Schoolrapporten enkel na uitdrukkelijk aanzetten (zie hieronder).

## Regels
1. **Onveranderbaar** (pogingen, resultaten, ontgrendelingen, dictees, leessessies): vaste id = zelfde gebeurtenis. Enkel toevoegen; de server weigert overschrijven (trigger) en wissen (geen delete-recht).
2. **Veranderbaar** (profiel, herhaling, spelling): versie = laatste wijziging. Enkel een nieuwere versie vervangt een oudere: lokaal (`shouldApply`) én op de server (trigger `child_records_guard`).
3. **XP en munten**: grootboek met vaste ids (`ledger_entries`, `ignoreDuplicates`). Saldo = som van unieke boekingen, dus overal gelijk en nooit dubbel.
4. **Nooit wissen**: een synchronisatie wist niets lokaal. Een lege cloud kan niets overschrijven (er valt niets "nieuwer" binnen).
5. **Volgorde**: eerst ophalen, dan versturen. Nooit twee synchronisaties tegelijk; automatisch bij opstart, bij terugkeer van internet en wanneer de app naar de achtergrond gaat (hoogstens om de 30 s).
6. **Back-up vooraf**: vóór de eerste volledige synchronisatie bewaart de app een volledige lokale back-up in IndexedDB (`meta › backup-voor-sync`).
7. **Toestemming**: volledige synchronisatie staat per toestel uit tot de ouder ze aanzet (ouderdashboard › Koppelen, of op de gsm).

## Na de code-review (8/12/2026)
- Watermerken per gezin (`lv-sync-*:<gezin>`); gewist bij afmelden, cloud wissen en koppelen aan een ander gezin.
- Ophalen met 5 minuten overlap en vaste volgorde (`synced_at`, `store`, `id`): niets gemist bij gelijke tijdstempels of gelijktijdige toestellen (toepassen is idempotent). Versturen met 1 minuut overlap.
- Grootboek: het watermerk schuift nooit voorbij een boeking waarvan het profiel nog niet lokaal is.
- Spelling heeft `updatedAt` (echte tijd); vroeger telde enkel de dag.
- Versie hoogstens 5 minuten in de toekomst (toestel en server): een verkeerde klok blokkeert niets.
- Profiel uit de cloud: leerjaar 1–6 gecontroleerd, opgeschoond (`sanitizeProfile`), vergelijken en schrijven in één transactie.
- Eén kind wissen: `delete_child()` (enkel ouder) wist de cloudgegevens en zet het kind op een lijst `deleted_children`, zodat een ander toestel het niet terugzet. Toestellen kunnen geen kindrij meer wissen (migratie `20261208150000_leeravontuur_70_wissen.sql`).

## Audit 8/12/2026 (migratie `20261208180000_leeravontuur_70_audit.sql`)
- **Nieuwe soorten** in `child_records.store`: `homework` (enkel tekst, max. 6000 tekens), `requests` (beloningsaanvragen), `settings` (beloningenlijst van het gezin, `child_id = '_gezin'`), `schoolreports`. Ze gaan enkel mee als de databank ze kent (`auditSchemaReady()` = tabel `devices` bestaat); anders synchroniseert de app zoals vroeger. Zodra de migratie geplakt is, bekijkt de app één keer alles opnieuw (idempotent), zodat ook oudere records meegaan.
- **Schoolrapporten**: `HwSettings.syncReports`, standaard uit, enkel aan te zetten als volledige synchronisatie aanstaat. Verstuurd via `stripSensitive` (zonder godsdienst/zedenleer, opmerking van de leerkracht en ruwe tekst); bij ontvangen blijven die lokale delen behouden (`mergeReport`). Uitzetten: ouder kan alle rapporten in de cloud wissen (`delete_school_reports()`, enkel ouder).
- **Toetsen**: kolommen `topic` en `times_tables` (enkel verstuurd met bijgewerkte databank). Lokaal gewiste toetsen en woordenlijsten worden onthouden (`src/sync/tombstones.ts`) tot de cloud ze als gewist kent; een wissing die uit de cloud komt, wordt niet teruggemeld.
- **Apparaten**: tabel `devices` (gezin, willekeurige toestel-id, naam, soort, laatste synchronisatie door de server gezet). Ouder ziet alle toestellen, een toestel enkel zichzelf; enkel een ouder kan verwijderen. UI: Ouder › Gezin & apparaten (`src/screens/family/FamilyDevices.tsx`, lazy) en Ouder op gsm.
- **Avatar**: `sanitizeProfile` behoudt `avatar.look` (gecontroleerd met `sanitizeLook`) en onbekende, kleine avatarvelden; gevaarlijke sleutels (`__proto__`) en te grote waarden worden geweigerd.
- **Verder waar je was**: `src/sync/resume.ts` (`lastLesson`, pure functie) leidt uit gesynchroniseerde resultaten en pogingen af welke les bezig was of de volgende is. Geen nieuw profielveld.
- **Foutmeldingen**: `classifySyncError` → offline, niet aangemeld, sessie verlopen, databank niet bijgewerkt, serverfout, elk met een Nederlandse uitleg (`SYNC_ERROR_TEXT`).

## Status
`syncNow()` publiceert `lv-sync-state`: bezig, ok (tijd), offline, fout. Het kinderscherm toont één statusregel; fouten zeggen altijd dat de voortgang veilig op het toestel blijft.

## Tests
- `src/sync/audit.test.ts` (fictieve gegevens): offline en later alsnog versturen, mislukte verzending schuift het watermerk niet op, conflicten (nieuwste wint, ook bij huiswerk), beloningsaanvraag op twee toestellen goedgekeurd = één keer afgeboekt, dubbele boekingen, oude databank, rapporten (standaard nooit, zonder gevoelige delen), beloningenlijst, back-up en herstel, veiligheidskopie bij de overstap, avatar.look en onbekende avatarvelden, toestel-id, toetsen.
- `src/sync/resume.test.ts`: verder op een ander toestel.
- `tests/db/rls-test-audit.sql`: devices-RLS (gezinsisolatie, enkel ouder wist), nieuwe soorten, rapporten wissen enkel door ouder, budget standaard € 0.
- `src/sync/records.test.ts`: nieuw toestel herstelt profiel, resultaten, XP/munten; geen dubbele boekingen; lege cloud overschrijft niets; oudere versie wint nooit; vreemde records geweigerd.
- `scripts/test-db.sh` + `tests/db/rls-test-70.sql`: RLS per gezin, trigger, geen delete, leerjaar 1–6.
- Live (echte Supabase) nog niet getest: de migratie moet eerst in de SQL-editor geplakt worden.
