#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
POUCH="/tmp/opencode/pouchdb/bin/pouchdb-server"
DIR="$ROOT/.data/pouchdb"
CFG="$ROOT/.data/pouchdb-config.json"
LOG="$ROOT/.data/logs/pouchdb-stdout.log"
PID="$ROOT/.data/pouchdb.pid"
mkdir -p "$DIR" "$ROOT/.data/logs"
if [ -f "$PID" ] && kill -0 "$(cat "$PID")" 2>/dev/null; then
  echo "PouchDB-server ya está corriendo (pid $(cat "$PID"))"
  exit 0
fi
nohup "$POUCH" --dir "$DIR" --config "$CFG" --port 5984 --host 127.0.0.1 </dev/null >>"$LOG" 2>&1 & disown
sleep 2
pgrep -f "node .*pouchdb-server --dir $DIR" | tail -1 > "$PID"
echo "PouchDB-server iniciado (pid $(cat "$PID")) en http://127.0.0.1:5984"
