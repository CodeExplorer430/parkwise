#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if ! command -v docker >/dev/null 2>&1; then
  echo "[BLOCKED] Docker CLI not installed." >&2
  exit 1
fi

RUN_ID="$(date +%s)-$$"
PROJECT_NAME="parkwise-test-${RUN_ID}"

cleanup() {
  echo "[cleanup] Tearing down isolated Docker test project: ${PROJECT_NAME}..."
  docker compose -p "$PROJECT_NAME" -f docker-compose.test.yml down -v --remove-orphans >/dev/null 2>&1 || true
}
trap cleanup EXIT INT TERM

echo "================================================================"
echo "ParkWise (BCP) — Containerized MariaDB 11.4 + Apache PHP 8.3 Test"
echo "Compose Project: ${PROJECT_NAME}"
echo "================================================================"

docker compose -p "$PROJECT_NAME" -f docker-compose.test.yml up -d --build --wait

MAPPED_ADDR="$(docker compose -p "$PROJECT_NAME" -f docker-compose.test.yml port backend 80)"
TEST_BASE_URL="http://${MAPPED_ADDR}/api"
echo "Containerized backend healthy at: ${TEST_BASE_URL}"

# Verify forbidden internal paths are denied by Apache vhost & .htaccess
CONFIG_STATUS="$(curl -s -o /dev/null -w '%{http_code}' "http://${MAPPED_ADDR}/config/db.php")"
if [ "$CONFIG_STATUS" != "403" ] && [ "$CONFIG_STATUS" != "404" ]; then
  echo "[FAIL] Expected 403/404 for /config/db.php, got HTTP ${CONFIG_STATUS}" >&2
  exit 1
fi
echo "PASS: Apache denies direct access to /config/db.php (HTTP ${CONFIG_STATUS})."

PARKWISE_TEST_BASE_URL="$TEST_BASE_URL" PARKWISE_EXPECTED_DRIVER="mysql" php backend/tests/run.php
echo "PASS: Containerized MariaDB 11.4 integration & RBAC suite succeeded."
