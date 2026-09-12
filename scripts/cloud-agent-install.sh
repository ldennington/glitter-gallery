#!/usr/bin/env bash
# Cloud Agent environment "install" step.
#
# Runs once after checkout to produce a durable, snapshot-able baseline:
# node dependencies, a local PostgreSQL server, the app's .env, and a
# generated + migrated + seeded database. Must be idempotent: it can run
# repeatedly and on top of a previous snapshot.
set -euo pipefail

cd "$(dirname "$0")/.."

DB_USER="glitter"
DB_PASSWORD="glitter"
DB_NAME="glitter-gallery-db"
PG_VERSION="16"

echo "==> Installing node dependencies"
npm ci

echo "==> Ensuring PostgreSQL ${PG_VERSION} is installed"
if ! command -v pg_ctlcluster >/dev/null 2>&1; then
  sudo apt-get update -qq
  sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq \
    "postgresql-${PG_VERSION}" postgresql-contrib
fi

echo "==> Starting PostgreSQL cluster"
sudo pg_ctlcluster "${PG_VERSION}" main start 2>/dev/null || true
for _ in $(seq 1 30); do
  pg_isready -q -h localhost -p 5432 && break
  sleep 1
done
pg_isready -q -h localhost -p 5432

echo "==> Ensuring database role and database exist"
if ! sudo -u postgres psql -tAc "SELECT 1 FROM pg_roles WHERE rolname='${DB_USER}'" | grep -q 1; then
  sudo -u postgres psql -v ON_ERROR_STOP=1 \
    -c "CREATE ROLE ${DB_USER} LOGIN PASSWORD '${DB_PASSWORD}';"
fi
if ! sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='${DB_NAME}'" | grep -q 1; then
  sudo -u postgres createdb -O "${DB_USER}" "${DB_NAME}"
fi

echo "==> Writing .env (if missing)"
if [ ! -f .env ]; then
  cat > .env <<ENV
# Local development database (provisioned by the Cloud Agent environment)
DATABASE_URL="postgresql://${DB_USER}:${DB_PASSWORD}@localhost:5432/${DB_NAME}"

# Shared secret expected by the Sparkle Ops alert webhook (dev default)
SPARKLE_OPS_WEBHOOK_SECRET="sparkle-ops-dev-secret"
ENV
fi

echo "==> Generating Prisma client, pushing schema, seeding data"
npm run prisma:generate
npm run db:push
npm run db:seed

echo "==> Install complete"
