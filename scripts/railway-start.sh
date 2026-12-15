#!/bin/sh
# Wilenny start: migrations then server.
# - Heap is fixed on the node command line (768 MB fits the 1 GB service
#   limit), so NODE_OPTIONS from variables cannot lower it.
# - Supabase session pooler allows only 15 connections. During a deploy
#   the old server may still hold connections, so setup-db and the
#   instance commands are retried until the pooler frees slots.
#   Without retries, a transient EMAXCONNSESSION aborts the deploy.
export NODE_OPTIONS="--dns-result-order=ipv4first"
# Supabase session pooler allows 15 connections in total. Default each
# app pool to 5 unless Railway already sets a value.
export PG_POOL_MAX_CONNECTIONS="${PG_POOL_MAX_CONNECTIONS:-5}"
cd packages/twenty-server || exit 1
HEAP="--max-old-space-size=768"

run_with_retry() {
  desc="$1"; shift
  attempt=1
  while [ "$attempt" -le 12 ]; do
    if "$@"; then
      return 0
    fi
    echo "[railway-start] $desc failed (attempt $attempt/12); waiting 15s"
    attempt=$((attempt + 1))
    sleep 15
  done
  echo "[railway-start] $desc still failing after 12 attempts; giving up"
  return 1
}

run_with_retry "setup-db" node $HEAP dist/database/scripts/setup-db.js || exit 1
run_with_retry "instance-commands" node $HEAP dist/command/command.js run-instance-commands --force --include-slow || exit 1
export NODE_PORT=${PORT:-3000}
exec node $HEAP --dns-result-order=ipv4first --enable-source-maps dist/main
