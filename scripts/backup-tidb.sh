#!/usr/bin/env bash
set -euo pipefail

# ParkWise (BCP) — Zero-Cost TiDB Cloud / MariaDB / MySQL Database Backup Script
# Usage:
#   bash scripts/backup-tidb.sh                      # Uses .env.tidb.local or DB_* env vars
#   bash scripts/backup-tidb.sh --docker             # Dumps local Docker Compose MariaDB 11.4 container
#   bash scripts/backup-tidb.sh --out backups/       # Custom output directory

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT_DIR="${ROOT_DIR}/backups"
USE_DOCKER=false

while [[ $# -gt 0 ]]; do
  case "$1" in
    --docker) USE_DOCKER=true; shift ;;
    --out) OUT_DIR="$2"; shift 2 ;;
    *) echo "Unknown option: $1" >&2; exit 1 ;;
  esac
done

mkdir -p "$OUT_DIR"
STAMP="$(TZ=Asia/Manila date +%Y%m%d-%H%M%S)"

if [[ "$USE_DOCKER" == "true" ]]; then
  OUT_FILE="${OUT_DIR}/parkwise-docker-${STAMP}.sql.gz"
  echo "Backing up Docker MariaDB (parkwise-db-1) -> ${OUT_FILE}"
  docker compose -f "${ROOT_DIR}/docker-compose.yml" exec -T db \
    mariadb-dump --single-transaction --routines --triggers -uparkwise -pparkwise_dev parkwise_bcp \
    | gzip > "$OUT_FILE"
  echo "PASS: Backup saved ($(du -h "$OUT_FILE" | cut -f1))."
  exit 0
fi

if [[ -f "${ROOT_DIR}/.env.tidb.local" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "${ROOT_DIR}/.env.tidb.local"
  set +a
fi

DB_HOST="${DB_HOST:-127.0.0.1}"
DB_PORT="${DB_PORT:-4000}"
DB_NAME="${DB_NAME:-parkwise_bcp}"
DB_USER="${DB_USER:-root}"
DB_PASS="${DB_PASS:-}"
DB_SSL_CA="${DB_SSL_CA:-/etc/ssl/certs/ca-certificates.crt}"

OUT_FILE="${OUT_DIR}/parkwise-${DB_NAME}-${STAMP}.sql.gz"
echo "Backing up ${DB_HOST}:${DB_PORT}/${DB_NAME} -> ${OUT_FILE}"

SSL_FLAGS=()
if [[ "$DB_HOST" != "127.0.0.1" && "$DB_HOST" != "localhost" && -f "$DB_SSL_CA" ]]; then
  SSL_FLAGS=(--ssl-mode=VERIFY_CA --ssl-ca="$DB_SSL_CA")
fi

MYSQL_PWD="$DB_PASS" mysqldump \
  --host="$DB_HOST" \
  --port="$DB_PORT" \
  --user="$DB_USER" \
  "${SSL_FLAGS[@]}" \
  --single-transaction \
  --set-gtid-purged=OFF \
  --column-statistics=0 \
  "$DB_NAME" | gzip > "$OUT_FILE"

echo "PASS: Backup saved -> ${OUT_FILE} ($(du -h "$OUT_FILE" | cut -f1))."
