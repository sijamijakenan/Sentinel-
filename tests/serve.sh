#!/bin/sh
# Starts a throwaway production server with a fictional database.
rm -rf "${PGLITE_DIR:=/tmp/sentinel-test-db}"
export PGLITE_DIR SETUP_TOKEN=test-token-0123456789abcdef ALLOW_HTTP=1
exec npx next start -p "${PORT:-3111}"
