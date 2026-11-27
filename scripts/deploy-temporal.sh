#!/usr/bin/env bash
# Despliegue temporal autocontenido: DB local + cloudflared quick tunnel + build Netlify.
# No instala servicios del sistema, no toca Apache/Tailscale y no usa dominio propio.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

DATA="$ROOT/.data"
LOG_DIR="$DATA/logs"
TUNNEL_LOG="$LOG_DIR/cloudflared.log"
TUNNEL_PID="$DATA/tunnel.pid"
URL_FILE="$DATA/url-publica.txt"
DEPLOY_DIR="$ROOT/TiendaCellPhone-spa-netlify"
ZIP_FILE="$ROOT/TiendaCellPhone-spa-netlify.zip"

for cmd in node npm curl zip; do
  command -v "$cmd" >/dev/null 2>&1 || { echo "Falta el comando: $cmd" >&2; exit 1; }
done

case "$(uname -m)" in
  x86_64|amd64) CF_ARCH="amd64" ;;
  aarch64|arm64) CF_ARCH="arm64" ;;
  *) echo "Arquitectura no soportada por cloudflared: $(uname -m)" >&2; exit 1 ;;
esac
if [ ! -x "$ROOT/bin/cloudflared" ]; then
  echo "Descargando cloudflared ($CF_ARCH) dentro del proyecto..."
  mkdir -p "$ROOT/bin"
  curl -fL --retry 3 -o "$ROOT/bin/cloudflared" \
    "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-${CF_ARCH}"
  chmod +x "$ROOT/bin/cloudflared"
fi

valor_env() {
  local key="$1" default="$2" v=""
  if [ -f "$ROOT/.env" ]; then
    v="$(grep -E "^${key}=" "$ROOT/.env" | tail -1 | cut -d= -f2- || true)"
  fi
  v="${v%\"}"; v="${v#\"}"; v="${v%\'}"; v="${v#\'}"
  printf '%s' "${v:-$default}"
}

# En este equipo Tailscale sobreescribe /etc/resolv.conf y no resuelve
# *.trycloudflare.com; si hay dig, usamos DNS público solo para verificar.
curl_publico() {
  local url="$1" host ip=""
  host="$(printf '%s' "$url" | sed -E 's#^https?://([^/]+).*#\1#')"
  if command -v dig >/dev/null 2>&1; then
    ip="$(dig +short @1.1.1.1 "$host" 2>/dev/null | grep -E '^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$' | head -1 || true)"
  fi
  if [ -n "$ip" ]; then
    curl -fsS --max-time 12 --resolve "${host}:443:${ip}" "$url"
  else
    curl -fsS --max-time 12 "$url"
  fi
}

DB="$(valor_env VITE_COUCHDB_DB fpi-imagenes)"

echo "[1/5] Backend CouchDB-compatible local"
./scripts/start-couchdb.sh
node scripts/init-couchdb.mjs

echo "[2/5] Quick tunnel Cloudflare (temporal, sin cuenta ni dominio)"
mkdir -p "$LOG_DIR"
URL=""
if [ -f "$TUNNEL_PID" ] && kill -0 "$(cat "$TUNNEL_PID")" 2>/dev/null && [ -s "$URL_FILE" ]; then
  CANDIDATO="$(tr -d '\r\n' < "$URL_FILE")"
  if curl_publico "$CANDIDATO/$DB/_all_docs?limit=1" >/dev/null 2>&1; then
    URL="$CANDIDATO"
    echo "Reutilizando túnel activo: $URL"
  fi
fi

if [ -z "$URL" ]; then
  if [ -f "$TUNNEL_PID" ]; then
    kill "$(cat "$TUNNEL_PID")" 2>/dev/null || true
    rm -f "$TUNNEL_PID"
  fi

  # Cloudflare puede devolver 429 al aprovisionar quick tunnels; reintentamos.
  intento=0
  while [ -z "$URL" ] && [ "$intento" -lt 5 ]; do
    intento=$((intento + 1))
    echo "Provisionando túnel (intento $intento/5)"
    : > "$TUNNEL_LOG"
    nohup "$ROOT/bin/cloudflared" tunnel --no-autoupdate --url http://127.0.0.1:5984 </dev/null >>"$TUNNEL_LOG" 2>&1 &
    echo $! > "$TUNNEL_PID"

    for _ in $(seq 1 30); do
      URL="$(grep -oE 'https://[a-z0-9-]+\.trycloudflare\.com' "$TUNNEL_LOG" | tail -1 || true)"
      [ -n "$URL" ] && break
      if grep -qi 'provisioning failed\|429' "$TUNNEL_LOG"; then break; fi
      sleep 1
    done

    if [ -z "$URL" ]; then
      kill "$(cat "$TUNNEL_PID")" 2>/dev/null || true
      rm -f "$TUNNEL_PID"
      sleep $((intento * 5))
    fi
  done

  if [ -z "$URL" ]; then
    echo "No se obtuvo URL del túnel. Últimas líneas de $TUNNEL_LOG:" >&2
    tail -40 "$TUNNEL_LOG" >&2
    exit 1
  fi
  printf '%s\n' "$URL" > "$URL_FILE"
fi

echo "URL pública: $URL"

echo "[3/5] Verificando API pública"
OK=0
for _ in $(seq 1 15); do
  if curl_publico "$URL/$DB/_all_docs?limit=1" >/dev/null 2>&1; then OK=1; break; fi
  sleep 2
done
if [ "$OK" -ne 1 ]; then
  echo "La API pública no respondió correctamente en $URL/$DB" >&2
  exit 1
fi

echo "[4/5] Compilando SPA con la URL pública (VITE_* se hornea en el build)"
export VITE_COUCHDB_URL="$URL"
npm run build

echo "[5/5] Preparando artefacto para Netlify"
rm -rf "$DEPLOY_DIR"
mkdir -p "$DEPLOY_DIR"
cp -a "$ROOT/dist/spa/." "$DEPLOY_DIR/"
rm -f "$ZIP_FILE"
(cd "$DEPLOY_DIR" && zip -qr "$ZIP_FILE" .)

echo
echo "Listo."
echo "  URL pública CouchDB : $URL"
echo "  ZIP para Netlify    : $ZIP_FILE"
echo "  Subir a Netlify     : contenido de $DEPLOY_DIR (drag & drop) o el ZIP descomprimido"
echo "  La URL cambia si se reinicia el túnel: vuelve a ejecutar este script."
