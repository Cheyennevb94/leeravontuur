# Synchronisatie tussen toestellen (7.0)

Code: `src/sync/records.ts` (regels + versturen/ophalen), `src/sync/sync.ts` (`syncTablet`, `syncNow`, status), `src/screens/family/FamilyCenter.tsx` (UI), migratie `supabase/migrations/20261208100000_leeravontuur_70_sync.sql`.

## Wat gaat mee
Profiel (incl. leerjaar, weekstand, thema, avatar, kledingkast, instellingen), lesresultaten, pogingen per vraag, herhaling (Leitner), ontgrendelingen (badges, accessoires), spelling, dictees, leessessies, XP en munten (grootboek), woordenlijsten, toetsen, huiswerk van de ouder.
**Ook:** de schakelaar Arabisch en islamitische inhoud en de Arabisch-voortgang (als die aanstaat). Daaruit kan een geloofsovertuiging afgeleid worden; de ouder ziet dit in de uitleg bij het aanzetten.
**Nooit:** foto's, stemopnames, coachgesprekken, pincode, schoolrapporten (store `meta`), levensbeschouwelijk vak (`schoolCourse`).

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

## Status
`syncNow()` publiceert `lv-sync-state`: bezig, ok (tijd), offline, fout. Het kinderscherm toont één statusregel; fouten zeggen altijd dat de voortgang veilig op het toestel blijft.

## Tests
- `src/sync/records.test.ts`: nieuw toestel herstelt profiel, resultaten, XP/munten; geen dubbele boekingen; lege cloud overschrijft niets; oudere versie wint nooit; vreemde records geweigerd.
- `scripts/test-db.sh` + `tests/db/rls-test-70.sql`: RLS per gezin, trigger, geen delete, leerjaar 1–6.
- Live (echte Supabase) nog niet getest: de migratie moet eerst in de SQL-editor geplakt worden.
