#!/bin/sh
# Wilenny start: migrations then server. Heap is fixed here, in the
# image command line, so NODE_OPTIONS from the panel or from variables
# cannot lower it. Heap 768 MB fits the 1 GB service limit.
export NODE_OPTIONS="--dns-result-order=ipv4first"
cd packages/twenty-server || exit 1
HEAP="--max-old-space-size=768"
node $HEAP dist/database/scripts/setup-db.js || exit 1
node $HEAP dist/command/command.js run-instance-commands --force --include-slow || exit 1
export NODE_PORT=${PORT:-3000}
exec node $HEAP --dns-result-order=ipv4first --enable-source-maps dist/main
