#!/usr/bin/env bash
# DMC: FTT-90-20-10-700A — roda as migrações e os testes de permissão num Postgres limpo.
# Uso: PGHOST=... PGPORT=... PGUSER=postgres supabase/testes/rodar.sh
set -euo pipefail
cd "$(dirname "$0")/.."
dropdb --if-exists ftt_teste && createdb ftt_teste
psql -q -v ON_ERROR_STOP=1 -d ftt_teste -f testes/00_simula_supabase.sql
for m in migrations/*.sql; do psql -q -v ON_ERROR_STOP=1 -d ftt_teste -f "$m"; done
for t in testes/[1-9]*.sql; do psql -q -v ON_ERROR_STOP=1 -d ftt_teste -f "$t"; done
