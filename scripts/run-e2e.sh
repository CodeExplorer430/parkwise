#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if [[ -n "${PARKWISE_E2E_BASE_URL:-}" ]]; then
  echo "Running Playwright E2E against external server: $PARKWISE_E2E_BASE_URL"
  npx playwright test
  exit 0
fi

TMP_DIR="$(mktemp -d)"
SQLITE_DB="$TMP_DIR/e2e.sqlite"
PHP_PID=""
VITE_PID=""

cleanup() {
  [[ -n "$VITE_PID" ]] && kill "$VITE_PID" >/dev/null 2>&1 || true
  [[ -n "$PHP_PID" ]] && kill "$PHP_PID" >/dev/null 2>&1 || true
  rm -rf "$TMP_DIR"
}
trap cleanup EXIT INT TERM

php -r '
$pdo = new PDO("sqlite:" . $argv[1]);
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$pdo->exec(file_get_contents($argv[2]));
' "$SQLITE_DB" "$ROOT_DIR/backend/tests/test_schema_sqlite.sql"

API_PORT=8194
WEB_PORT=4194

PARKWISE_DB_DSN="sqlite:$SQLITE_DB" php -S "127.0.0.1:${API_PORT}" -t "$ROOT_DIR/backend" "$ROOT_DIR/backend/router.php" >"$TMP_DIR/php.log" 2>&1 &
PHP_PID=$!

VITE_BACKEND_URL="http://127.0.0.1:${API_PORT}" npx vite --host 127.0.0.1 --port "$WEB_PORT" --strictPort >"$TMP_DIR/vite.log" 2>&1 &
VITE_PID=$!

for _ in $(seq 1 40); do
  if curl -sf "http://127.0.0.1:${API_PORT}/api/health.php" >/dev/null 2>&1 \
     && curl -sf "http://127.0.0.1:${WEB_PORT}/" >/dev/null 2>&1; then
    break
  fi
  sleep 0.3
done

PARKWISE_E2E_BASE_URL="http://127.0.0.1:${WEB_PORT}" npx playwright test "$@"
