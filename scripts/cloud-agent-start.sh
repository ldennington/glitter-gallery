#!/usr/bin/env bash
# Cloud Agent environment "start" step.
#
# Runs on every container start. Brings up the local PostgreSQL server
# (the data directory is preserved in the snapshot from install) and then
# runs the Next.js dev server attached in the foreground so the agent can
# see its logs.
set -euo pipefail

cd "$(dirname "$0")/.."

PG_VERSION="16"

echo "==> Starting PostgreSQL cluster"
sudo pg_ctlcluster "${PG_VERSION}" main start 2>/dev/null || true
for _ in $(seq 1 30); do
  pg_isready -q -h localhost -p 5432 && break
  sleep 1
done
pg_isready -q -h localhost -p 5432
echo "==> PostgreSQL is ready"

echo "==> Starting Next.js dev server on http://localhost:3000"
exec npm run dev
