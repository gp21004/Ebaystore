# Evidencia de credenciales e instalación - TiendaCellPhone

> Documento generado por OpenCode para el proyecto `TiendaCellPhone/`.
> **Nota de seguridad:** `.env` está en `.gitignore`. Antes de subir a un repositorio público, **rota las credenciales** y excluye este archivo si contiene secretos reales.

## 1. Resumen del entorno instalado

| Componente | Valor |
|---|---|
| SO | Ubuntu 24.04.5 LTS (Noble) |
| Node.js (sistema anterior) | v12.22.12 (`~/.local/node-v12.22.12-linux-x64`) |
| Node.js **activo ahora** | **v22.11.0** (`~/.local/node-v22.11.0-linux-x64`, symlink en `~/.local/bin/node`) |
| npm activo | 10.9.0 |
| @quasar/cli global | No instalado globalmente; se usa toolchain local del proyecto (`npx quasar`) |
| Docker / docker compose | No disponibles en sistema; sin sudo no interactivo para instalarlos |
| CouchDB binario | No disponible en sistema |
| DB local operativa (alternativa compatible) | **PouchDB-server 4.2.0** (instalado en `/tmp/opencode/pouchdb`, API CouchDB-compatible) |
| curl | 8.5.0 |

### Dependencias del proyecto (package.json)
- **dependencies:** `@quasar/extras`, `axios`, `pinia`, `quasar`, `vue`, `vue-router`
- **devDependencies:** `@eslint/js`, `@quasar/app-vite`, `@vue/eslint-config-prettier`, `autoprefixer`, `eslint`, `eslint-plugin-vue`, `globals`, `postcss`, `prettier`, `sass-embedded`, `vite-plugin-checker`

> La versión exacta instalada queda registrada en `package-lock.json` tras `npm install`.

## 2. Credenciales creadas para CouchDB

Credenciales **nuevas** definidas exclusivamente para este proyecto:

| Campo | Valor |
|---|---|
| URL/host (local) | `http://127.0.0.1:5984` |
| Puerto | `5984` |
| Base de datos | `fpi-imagenes` |
| Usuario admin | `tiendacell_admin` |
| Contraseña | `Tc!2026_Fpi#CellPhone_9b7a` |
| Auth | HTTP Basic Auth (`Authorization: Basic <base64(user:pass)>`) |
| CORS habilitado | `enable_cors=true`, `origins=*`, `credentials=true`, `methods=GET,PUT,POST,HEAD,DELETE`, `headers=accept,authorization,content-type,origin,referer` |

### Estado del servicio
- **Operativo en local** con PouchDB-server (API CouchDB-compatible) por falta de Docker/sudo para instalar CouchDB/Docker daemon.
- Escuchando en `http://127.0.0.1:5984`, base `fpi-imagenes` creada, CORS configurado, seed de 3 documentos insertado.
- Verificación real ejecutada:
  - `GET /` → `{"express-pouchdb":"Welcome!","version":"4.2.0",...}`
  - `GET /_all_dbs` → incluye `fpi-imagenes`
  - `GET /fpi-imagenes/_all_docs?include_docs=true` → `total_rows: 3` (Samsung Galaxy S24 256GB, iPhone 14 128GB, Xiaomi Redmi Note 13 Pro)
  - CORS: `origins=*`, `credentials=true`, `methods=GET, PUT, POST, HEAD, DELETE`, `headers=accept, authorization, content-type, origin, referer`
- Para CouchDB real con Docker (cuando esté disponible):
  ```bash
  docker compose up -d
  node scripts/init-couchdb.mjs
  ```

## 3. Variables de entorno (.env y Netlify)

### `.env` (desarrollo local, con proxy Vite)
| Clave | Valor |
|---|---|
| `VITE_COUCHDB_URL` | `/couchdb` |
| `VITE_COUCHDB_PROXY_TARGET` | `http://127.0.0.1:5984` |
| `VITE_COUCHDB_DB` | `fpi-imagenes` |
| `VITE_COUCHDB_USER` | `tiendacell_admin` |
| `VITE_COUCHDB_PASS` | `Tc!2026_Fpi#CellPhone_9b7a` |

### Netlify (producción) - configurar en Site settings > Environment variables
| Clave | Valor recomendado |
|---|---|
| `VITE_COUCHDB_URL` | `https://TU-COUCHDB-PUBLICO` |
| `VITE_COUCHDB_DB` | `fpi-imagenes` |
| `VITE_COUCHDB_USER` | `tiendacell_admin` |
| `VITE_COUCHDB_PASS` | `Tc!2026_Fpi#CellPhone_9b7a` |

> En producción, CouchDB debe estar expuesto por HTTPS con CORS configurado para el dominio Netlify.

## 4. Comandos ejecutados y verificación

### Instalación
```bash
# Node 22 portable para toolchain moderna (el sistema tenía Node 12.22.12)
curl -fsSL https://nodejs.org/dist/v22.11.0/node-v22.11.0-linux-x64.tar.xz -o /tmp/opencode/node22.tar.xz
tar -xf /tmp/opencode/node22.tar.xz -C /tmp/opencode

cd TiendaCellPhone
/tmp/opencode/node-v22.11.0-linux-x64/bin/npm install
```

**Resultado:** dependencias instaladas (con warnings de engine por Node 20.18 inicial; se recompiló con Node 22.11.0). `quasar prepare` ejecutado correctamente.

### Versiones exactas instaladas (package-lock)
| Paquete | Versión |
|---|---|
| quasar | 2.27.0 |
| @quasar/app-vite | 2.4.1 |
| vite | 7.3.8 |
| vue | 3.5.46 |
| pinia | 2.3.1 |
| axios | 1.21.1 |
| sass-embedded | 1.100.0 |

### Node (actualizado)
```bash
# Se copió Node 22 portable al perfil del usuario y se actualizó el symlink
cp -a /tmp/opencode/node-v22.11.0-linux-x64 ~/.local/node-v22.11.0-linux-x64
ln -sfn ~/.local/node-v22.11.0-linux-x64/bin/node ~/.local/bin/node
ln -sfn ~/.local/node-v22.11.0-linux-x64/bin/npm ~/.local/bin/npm
ln -sfn ~/.local/node-v22.11.0-linux-x64/bin/npx ~/.local/bin/npx
node -v # v22.11.0
npm -v  # 10.9.0
```

### CouchDB/PouchDB-server local (operativo)
```bash
# Instalación de PouchDB-server (API CouchDB compatible, sin Docker/sudo)
export PATH=/home/edu/.local/bin:$PATH
npm install -g --prefix /tmp/opencode/pouchdb pouchdb-server@4.2.0

# Iniciar servicio local
cd /home/edu/ebayphone/TiendaCellPhone
bash scripts/start-couchdb.sh
# o manual:
# /tmp/opencode/pouchdb/bin/pouchdb-server --dir .data/pouchdb --config .data/pouchdb-config.json --port 5984 --host 127.0.0.1

# Inicializar DB, CORS y seed
node scripts/init-couchdb.mjs
```

**Resultado verificado:** `couchdb: 4.2.0`, `db ok: fpi-imagenes`, CORS configurado, `seed ok: 3 documentos`, `GET /fpi-imagenes/_all_docs?include_docs=true` devuelve 3 filas.

### Docker (pendiente por permisos)
- Docker no está instalado y `sudo -n` no tiene permisos en esta sesión. Se dejó `docker-compose.yml` listo. Para CouchDB real:
  ```bash
  docker compose up -d
  node scripts/init-couchdb.mjs
  ```

### Build
```bash
cd TiendaCellPhone
export PATH=/tmp/opencode/node-v22.11.0-linux-x64/bin:$PATH
npm run build
```

**Resultado:** `Build succeeded` (Quasar SPA / Vite). Salida en `dist/spa/`. Build summary: 20 JS files (410.15 KB total), 4 CSS files (202.44 KB), `index.html` generado.

## 5. Nota de seguridad
- `.env` está incluido en `.gitignore`.
- `.data/` (datos locales de PouchDB-server) está incluido en `.gitignore`.
- Este archivo contiene credenciales de desarrollo: **no publicarlo** en repositorios públicos; rotar credenciales antes de producción.
- Para Netlify, usar variables de entorno del panel, no commitear secretos.
