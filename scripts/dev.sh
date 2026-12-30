#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

PHP_PORT="${PHP_PORT:-8000}"
PHP_PID=""

cleanup() {
  if [ -n "$PHP_PID" ] && kill -0 "$PHP_PID" 2>/dev/null; then
    kill "$PHP_PID" 2>/dev/null || true
    wait "$PHP_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT INT TERM

echo "Starting ParkWise PHP API server on http://127.0.0.1:${PHP_PORT}..."
php -S "127.0.0.1:${PHP_PORT}" -t backend backend/router.php &
PHP_PID=$!

echo "Starting ParkWise Vite frontend on http://127.0.0.1:5173..."
VITE_BACKEND_URL="http://127.0.0.1:${PHP_PORT}" npm run dev
