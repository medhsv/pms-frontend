#!/usr/bin/env bash
# Regenerates src/lib/api-types.ts from the backend's current OpenAPI schema,
# so a backend response-shape change surfaces as a TypeScript build error here
# instead of failing silently at runtime.
#
# Usage: npm run sync-types
#   (optionally: API_BASE_URL=https://staging.example.com npm run sync-types)
set -euo pipefail

cd "$(dirname "$0")/.."

TMP_SCHEMA="$(mktemp -t openapi-XXXX.json)"
trap 'rm -f "$TMP_SCHEMA"' EXIT

BACKEND_DIR="../pms-backend"

if [ -z "${API_BASE_URL:-}" ] && [ -x "$BACKEND_DIR/.venv/bin/python" ]; then
  echo "Generating schema directly from $BACKEND_DIR (no running server needed)..."
  # Settings() reads pms-backend/.env relative to CWD, so run from there.
  (cd "$BACKEND_DIR" && .venv/bin/python scripts/export_openapi.py "$TMP_SCHEMA")
else
  SRC="${API_BASE_URL:-http://localhost:8000}/openapi.json"
  echo "Fetching schema from $SRC..."
  curl -fsSL "$SRC" -o "$TMP_SCHEMA"
fi

npx openapi-typescript "$TMP_SCHEMA" -o src/lib/api-types.ts
echo "Wrote src/lib/api-types.ts"
