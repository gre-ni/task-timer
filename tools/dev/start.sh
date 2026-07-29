#!/bin/bash
# Starts the real dev stack (not the sandboxed verify.sh one) so you can click
# around and change data in the actual task_timer.db.
#   backend:            http://localhost:8000  (real db)
#   redesign frontend:   http://localhost:5173  (this worktree)
#   main-branch preview: http://localhost:5174  (.claude/worktrees/main-preview, if present)
#
# Run it, then `tools/dev/stop.sh` when done. Logs and PIDs live in tools/dev/run/.
set -u

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
RUN="$HERE/run"
mkdir -p "$RUN"

is_up() { lsof -nP -iTCP:"$1" -sTCP:LISTEN >/dev/null 2>&1; }

start() {
  local name="$1" port="$2" dir="$3"; shift 3
  if is_up "$port"; then
    echo "$name: already something listening on $port, leaving it alone"
    return
  fi
  ( cd "$dir" && "$@" ) > "$RUN/$name.log" 2>&1 &
  echo $! > "$RUN/$name.pid"
  echo "$name: starting on $port (pid $!, log $RUN/$name.log)"
}

start backend 8000 "$ROOT/backend" \
  ./.venv/bin/uvicorn app.main:app --reload --port 8000

start frontend 5173 "$ROOT/frontend" \
  npx vite --port 5173

if [ -d "$ROOT/.claude/worktrees/main-preview/frontend" ]; then
  start main-preview 5174 "$ROOT/.claude/worktrees/main-preview/frontend" \
    npx vite --port 5174
fi

echo
echo "waiting for services to come up..."
for _ in $(seq 1 30); do
  is_up 8000 && is_up 5173 && break
  sleep 1
done

echo
curl -sf -o /dev/null http://localhost:8000/projects && echo "backend:  http://localhost:8000  OK" || echo "backend:  http://localhost:8000  not responding yet"
curl -sf -o /dev/null http://localhost:5173/          && echo "frontend: http://localhost:5173  OK" || echo "frontend: http://localhost:5173  not responding yet"
if [ -f "$RUN/main-preview.pid" ]; then
  curl -sf -o /dev/null http://localhost:5174/ && echo "main-preview: http://localhost:5174  OK" || echo "main-preview: http://localhost:5174  not responding yet"
fi
echo
echo "stop with: tools/dev/stop.sh"
