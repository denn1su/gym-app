#!/bin/sh
# Testet die Migration auf einer frischen lokalen Datenbank. Braucht ein laufendes Postgres (PG*-Variablen).
set -e
cd "$(dirname "$0")"
dropdb --if-exists eisen_test; createdb eisen_test
psql -qAt -v ON_ERROR_STOP=1 -d eisen_test -c 'drop role if exists anon' -c 'drop role if exists authenticated' -f local_auth_stub.sql -f ../migrations/*.sql
psql -qAt -d eisen_test -f access_test.sql 2>&1 | sed 's/^psql:[^ ]* //' | grep -v '^$'
