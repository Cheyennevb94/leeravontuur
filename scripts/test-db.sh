#!/usr/bin/env bash
# Test de Supabase-migratie en RLS in een lokale, tijdelijke PostgreSQL-database.
set -euo pipefail
DB=leeravontuur_rls_test
cd "$(dirname "$0")/.."
sudo -u postgres dropdb --if-exists $DB >/dev/null
sudo -u postgres createdb $DB
sudo -u postgres psql -q -v ON_ERROR_STOP=1 -d $DB -c "create extension if not exists pgcrypto with schema public;" -f tests/db/rls-shim.sql >/dev/null
# pgcrypto zit in Supabase in schema 'extensions'
sudo -u postgres psql -q -v ON_ERROR_STOP=1 -d $DB -c "drop extension pgcrypto; create extension pgcrypto with schema extensions;" >/dev/null
sudo -u postgres psql -q -v ON_ERROR_STOP=1 -d $DB -f supabase/migrations/20261207120000_leeravontuur_4.sql -f supabase/migrations/20261207180000_leeravontuur_41.sql -f supabase/migrations/20261207220000_koppelcode_cijfers.sql -f supabase/migrations/20261208100000_leeravontuur_70_sync.sql -f supabase/migrations/20261208150000_leeravontuur_70_wissen.sql -f supabase/migrations/20261208160000_budget_2eur.sql -f supabase/migrations/20261208180000_leeravontuur_70_audit.sql >/dev/null
sudo -u postgres psql -q -d $DB -f tests/db/rls-test.sql 2>&1 | grep -E "FOUT|GESLAAGD|ERROR"
sudo -u postgres psql -q -d $DB -f tests/db/rls-test-70.sql 2>&1 | grep -E "FOUT|GESLAAGD|ERROR"
sudo -u postgres psql -q -d $DB -f tests/db/rls-test-70b.sql 2>&1 | grep -E "FOUT|GESLAAGD|ERROR"
sudo -u postgres psql -q -d $DB -f tests/db/rls-test-audit.sql 2>&1 | grep -E "FOUT|GESLAAGD|ERROR"
sudo -u postgres dropdb $DB
