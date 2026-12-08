# Gegevensmigratie (7.0)

- **IndexedDB**: blijft DB-versie 3; geen nieuwe stores nodig.
- **Profielschema v3** (`src/db/migrations.ts`): `weekMode` ('schooljaar', ook voor bestaande profielen) en `schoolDays`. Gebeurt bij het lezen; niets wordt gewist. Oude stappen v0→v1→v2 ongewijzigd.
- **updatedAt** op profielen en herhaalitems: wordt bij de volgende wijziging gezet; zonder waarde geldt de aanmaakdatum (profiel) of 1970 (herhaling), zodat elke echte wijziging wint.
- **Naar de cloud**: pas wanneer de ouder "Voortgang synchroniseren" aanzet. Eerst een lokale back-up (`meta › backup-voor-sync`), dan ophalen (niets overschreven), dan versturen.
- **Dubbele profielen**: elk profiel heeft een vaste id; hetzelfde kind op twee toestellen blijft één profiel. Een tweede, apart aangemaakt profiel met dezelfde naam wordt niet automatisch samengevoegd (dat zou voortgang kunnen mengen); de ouder kan het verwijderen.
- **Supabase**: migratie `20261208100000_leeravontuur_70_sync.sql` is additief (nieuwe tabel, kolommen, functies; leerjaarcontrole verruimd naar 1–6).
- **Herstel**: Ouderdashboard › Back-up kan een back-up terugzetten; de veiligheidsback-up staat in de app-opslag.
