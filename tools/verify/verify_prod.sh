#!/bin/bash
# Same sandbox guarantee as verify.sh, but serves a production build so
# StrictMode's dev-only double-effects are out of the picture.
set -u

# Both derived from this script's own location, so the harness travels
# with the repo instead of living in a session-scoped temp directory.
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
SCRATCH="$HERE/run"
mkdir -p "$SCRATCH"
SANDBOX_DB="$SCRATCH/verify.db"

cp "$ROOT/backend/task_timer.db" "$SANDBOX_DB"

cleanup() {
  [ -n "${BE:-}" ] && kill "$BE" 2>/dev/null
  [ -n "${FE:-}" ] && kill "$FE" 2>/dev/null
  wait 2>/dev/null
}
trap cleanup EXIT

cd "$ROOT/backend"
DATABASE_URL="sqlite:///$SANDBOX_DB" ./.venv/bin/uvicorn app.main:app --port 8100 \
  > "$SCRATCH/verify-backend.log" 2>&1 &
BE=$!

cd "$ROOT/frontend"
echo "building…"
npm run build > "$SCRATCH/verify-build.log" 2>&1 || { tail -20 "$SCRATCH/verify-build.log"; exit 1; }
VITE_DEV_PORT=5273 VITE_API_TARGET=http://localhost:8100 \
  npx vite preview --port 5273 --strictPort > "$SCRATCH/verify-frontend.log" 2>&1 &
FE=$!

for _ in $(seq 1 40); do
  if curl -sf -o /dev/null http://localhost:8100/projects \
     && curl -sf -o /dev/null http://localhost:5273/; then
    break
  fi
  sleep 1
done

echo "sandbox up (production build): api=8100 web=5273"
SCRIPT="${RUN_SCRIPT:-$HERE/drive.py}"
VERIFY_BASE=http://localhost:5273 VERIFY_API=http://localhost:8100 python3 "$SCRIPT"
RC=$?

echo
echo "real DB project count: $(cd "$ROOT/backend" && ./.venv/bin/python -c "
import sqlite3; print(sqlite3.connect('task_timer.db').execute('select count(*) from projects').fetchone()[0])")"
exit $RC
