#!/bin/bash
# Browser verification against a sandbox stack, so the pass can never touch
# the real task_timer.db. Backend 8100 + Vite 5273, both torn down on exit.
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
VITE_DEV_PORT=5273 VITE_API_TARGET=http://localhost:8100 npm run dev \
  > "$SCRATCH/verify-frontend.log" 2>&1 &
FE=$!

for _ in $(seq 1 30); do
  if curl -sf -o /dev/null http://localhost:8100/projects \
     && curl -sf -o /dev/null http://localhost:5273/; then
    break
  fi
  sleep 1
done

echo "sandbox up: api=8100 web=5273 db=$SANDBOX_DB"
SCRIPT="${RUN_SCRIPT:-$HERE/drive.py}"
VERIFY_BASE=http://localhost:5273 VERIFY_API=http://localhost:8100 \
  VERIFY_DB="$SANDBOX_DB" python3 "$SCRIPT"
RC=$?

# Prove the real database was untouched.
echo
echo "real DB project count: $(cd "$ROOT/backend" && ./.venv/bin/python -c "
import sqlite3; print(sqlite3.connect('task_timer.db').execute('select count(*) from projects').fetchone()[0])")"
exit $RC
