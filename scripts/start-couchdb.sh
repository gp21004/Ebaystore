#!/usr/bin/env bash
# Inicia el backend CouchDB-compatible del proyecto, sin instalar nada fuera de la carpeta.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DATA="$ROOT/.data"
BIN="$ROOT/node_modules/.bin/pouchdb-server"
DIR="$DATA/pouchdb"
CFG="$DATA/pouchdb-config.json"
LOG_DIR="$DATA/logs"
LOG="$LOG_DIR/pouchdb-stdout.log"
PID="$DATA/pouchdb.pid"
PORT="${COUCHDB_PORT:-5984}"
HOST="${COUCHDB_HOST:-127.0.0.1}"
BASE="http://${HOST}:${PORT}"

if [ ! -x "$BIN" ]; then
  echo "Falta pouchdb-server. Ejecuta: npm install" >&2
  exit 1
fi

mkdir -p "$DIR" "$LOG_DIR"

if [ -f "$PID" ] && kill -0 "$(cat "$PID")" 2>/dev/null && curl -fsS "$BASE/" >/dev/null 2>&1; then
  echo "PouchDB-server ya está corriendo (pid $(cat "$PID")) en $BASE"
  exit 0
fi
rm -f "$PID"

cd "$DATA"
nohup "$BIN" --dir "$DIR" --config "$CFG" --port "$PORT" --host "$HOST" </dev/null >>"$LOG" 2>&1 &
echo $! >"$PID"

for _ in $(seq 1 30); do
  if curl -fsS "$BASE/" >/dev/null 2>&1; then
    echo "PouchDB-server iniciado (pid $(cat "$PID")) en $BASE"
    exit 0
  fi
  sleep 1
done

echo "PouchDB-server no respondió en $BASE; revisa $LOG" >&2
exit 1
