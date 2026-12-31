#!/usr/bin/env bash
set -euo pipefail

# ParkWise (BCP) — Deterministic Campus Demo Reset Script
# Drops and re-imports database/schema.sql so BCP defense/demo environments start fresh.
#
# Safety guard: requires explicit --confirm flag.
# Usage:
#   bash scripts/reset-demo.sh --docker --confirm   # Resets local Docker MariaDB 11.4
#   bash scripts/reset-demo.sh --tidb --confirm     # Resets TiDB Cloud using .env.tidb.local

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SCHEMA_FILE="${ROOT_DIR}/database/schema.sql"
TARGET=""
CONFIRMED=false

while [[ $# -gt 0 ]]; do
  case "$1" in
    --docker) TARGET="docker"; shift ;;
    --tidb) TARGET="tidb"; shift ;;
    --confirm) CONFIRMED=true; shift ;;
    *) echo "Unknown option: $1" >&2; exit 1 ;;
  esac
done

if [[ -z "$TARGET" || "$CONFIRMED" != "true" ]]; then
  echo "Usage: bash scripts/reset-demo.sh (--docker | --tidb) --confirm" >&2
  echo "Refusing to wipe database without explicit target and --confirm flag." >&2
  exit 1
fi

DROP_SQL='DROP DATABASE IF EXISTS parkwise_bcp; CREATE DATABASE parkwise_bcp CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;'

if [[ "$TARGET" == "docker" ]]; then
  echo "Resetting local Docker MariaDB database (parkwise_bcp)..."
  docker compose -f "${ROOT_DIR}/docker-compose.yml" exec -T db \
    mariadb -uroot "-p${MARIADB_ROOT_PASSWORD:-parkwise_root}" -e "$DROP_SQL"
  docker compose -f "${ROOT_DIR}/docker-compose.yml" exec -T db \
    mariadb -uparkwise "-p${DB_PASS:-parkwise_dev}" parkwise_bcp < "$SCHEMA_FILE"
  echo "PASS: Docker MariaDB reset to clean BCP campus demo dataset."
  exit 0
fi

if [[ -f "${ROOT_DIR}/.env.tidb.local" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "${ROOT_DIR}/.env.tidb.local"
  set +a
fi

DB_HOST="${DB_HOST:?Set DB_HOST in .env.tidb.local or environment}"
DB_PORT="${DB_PORT:-4000}"
DB_USER="${DB_USER:?Set DB_USER in .env.tidb.local or environment}"
DB_PASS="${DB_PASS:?Set DB_PASS in .env.tidb.local or environment}"
DB_SSL_CA="${DB_SSL_CA:-/etc/ssl/certs/ca-certificates.crt}"

echo "Resetting TiDB Cloud (${DB_HOST}:${DB_PORT}/parkwise_bcp)..."
MYSQL_PWD="$DB_PASS" mysql \
  --host="$DB_HOST" --port="$DB_PORT" --user="$DB_USER" \
  --ssl-mode=VERIFY_CA --ssl-ca="$DB_SSL_CA" \
  -e "$DROP_SQL"
MYSQL_PWD="$DB_PASS" mysql \
  --host="$DB_HOST" --port="$DB_PORT" --user="$DB_USER" \
  --ssl-mode=VERIFY_CA --ssl-ca="$DB_SSL_CA" \
  parkwise_bcp < "$SCHEMA_FILE"

echo "PASS: TiDB Cloud reset to clean BCP campus demo dataset."
