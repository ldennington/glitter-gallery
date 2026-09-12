#!/usr/bin/env bash
# Per-boot startup for the Glitter Gallery Cloud Agent environment.
# Ensures PostgreSQL is running and the schema + seed data are present,
# then returns so the dev server terminal can start.
set -euo pipefail

cd "$(dirname "$0")/.."

DB_USER="glitter"
DB_PASS="glitterpass"
DB_NAME="glitter-gallery-db"
PG_VERSION="16"

echo "==> Starting PostgreSQL cluster"
sudo pg_ctlcluster "${PG_VERSION}" main start 2>/dev/null || true
for _ in $(seq 1 30); do
  if sudo -u postgres pg_isready -q; then break; fi
  sleep 1
done

# Reconcile schema and seed data in case the persisted volume is empty.
# Both operations are idempotent (db push is declarative, seed uses upsert).
if [ -f .env ]; then
  PRODUCT_COUNT="$(PGPASSWORD="${DB_PASS}" psql -h localhost -U "${DB_USER}" -d "${DB_NAME}" -tAc 'SELECT count(*) FROM "Product"' 2>/dev/null || echo 0)"
  if [ "${PRODUCT_COUNT:-0}" = "0" ]; then
    echo "==> Database empty; applying schema and seed"
    npm run db:push || true
    npm run db:seed || true
  else
    echo "==> Database already has ${PRODUCT_COUNT} products"
  fi
fi

echo "==> Startup complete"
