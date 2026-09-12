#!/usr/bin/env bash
# Idempotent bootstrap for the Glitter Gallery Cloud Agent environment.
# Installs PostgreSQL, provisions the local database, and prepares the
# Next.js / Prisma project (dependencies, client, schema, seed data).
set -euo pipefail

cd "$(dirname "$0")/.."

DB_USER="glitter"
DB_PASS="glitterpass"
DB_NAME="glitter-gallery-db"
DATABASE_URL="postgresql://${DB_USER}:${DB_PASS}@localhost:5432/${DB_NAME}"
PG_VERSION="16"

echo "==> Installing PostgreSQL (if needed)"
if ! command -v pg_ctlcluster >/dev/null 2>&1; then
  sudo apt-get update -qq
  sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq postgresql postgresql-contrib
fi

echo "==> Starting PostgreSQL cluster"
sudo pg_ctlcluster "${PG_VERSION}" main start 2>/dev/null || true
for _ in $(seq 1 30); do
  if sudo -u postgres pg_isready -q; then break; fi
  sleep 1
done

echo "==> Ensuring database role and database exist"
sudo -u postgres psql -v ON_ERROR_STOP=1 <<SQL
DO \$\$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = '${DB_USER}') THEN
    CREATE ROLE ${DB_USER} LOGIN PASSWORD '${DB_PASS}';
  END IF;
END \$\$;
SQL
if ! sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='${DB_NAME}'" | grep -q 1; then
  sudo -u postgres createdb -O "${DB_USER}" "${DB_NAME}"
fi

echo "==> Writing .env (if missing)"
if [ ! -f .env ]; then
  echo "DATABASE_URL=\"${DATABASE_URL}\"" > .env
fi

echo "==> Installing Node dependencies"
npm ci

echo "==> Generating Prisma client"
npm run prisma:generate

echo "==> Applying database schema"
npm run db:push

echo "==> Seeding database"
npm run db:seed

echo "==> Install complete"
