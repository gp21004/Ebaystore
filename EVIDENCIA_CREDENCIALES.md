# Evidencia de credenciales e instalación - TiendaCellPhone

> Proyecto: `/home/chelito/ebaycell/Ebaystore` (repo Git `gp21004/Ebaystore`).
> El contenido del proyecto está en la **raíz del repo**, no en una subcarpeta `TiendaCellPhone/`.
> Todo lo del despliegue temporal vive dentro de esta carpeta: no se instalaron ni modificaron servicios del sistema.

## 1. Entorno real verificado

| Componente | Valor |
|---|---|
| SO | **Debian GNU/Linux 13 (trixie)**, hostname `server-enlaces` |
| Node.js | **v22.23.4** (nvm), npm **10.9.9** |
| IP local | `192.168.0.100/24` (detrás de NAT, IP pública saliente `190.86.199.29`) |
| Tailscale | Activo (`100.122.135.37`, `server-enlaces.tail49da0d.ts.net`) — **no tocado** |
| Apache2 | Activo en `:80` con otros virtualhost — **no tocado** |
| Docker / CouchDB nativo / certbot / Caddy / cloudflared global | No instalados ni requeridos |
| Backend usado | **PouchDB-server 4.2.0** como devDependency local, API CouchDB-compatible |
| Túnel público | **cloudflared quick tunnel** (binario local, sin cuenta, sin dominio) |

### Dependencias del proyecto
- `npm install` ejecutado en la raíz: 511 paquetes base.
- `npm install -D pouchdb-server@4.2.0`: 180 paquetes adicionales, binario en `node_modules/.bin/pouchdb-server`.
- `bin/cloudflared` descargado dentro del proyecto: **cloudflared 2026.11.2**. Está en `.gitignore`; `scripts/deploy-temporal.sh` lo descarga automáticamente si falta.
- Versiones principales según `package-lock.json`: Quasar 2.27.0, `@quasar/app-vite` 2.4.1, Vite 7.3.8, Vue 3.5.46, Pinia 2.3.1, Axios 1.21.1, sass-embedded 1.100.0.
- `npm run build` → **Build succeeded**, salida `dist/spa/` (20 JS, 4 CSS).
- Fix UI verificado: `IndexPage.vue` usa `:ratio="4 / 3"` (numérico) en las tarjetas. Con `ratio="4/3"` como texto, Quasar 2.27 devolvía altura 0 y las fotos no se veían en el grid; el detalle sí funcionaba porque usa `height="480px"`. Comprobación con navegador headless: imágenes de las 3 tarjetas cargadas y con caja de **266x199 px**.

## 2. Credenciales creadas para CouchDB

| Campo | Valor |
|---|---|
| Base de datos | `fpi-imagenes` |
| Usuario admin definido | `tiendacell_admin` |
| Contraseña definida | `Tc!2026_Fpi#CellPhone_9b7a` |
| Auth prevista | HTTP Basic (`Authorization: Basic <base64(usuario:contraseña)>`) |
| CORS | `origins=*`, `credentials=true`, `methods=GET, PUT, POST, HEAD, DELETE`, `headers=accept, authorization, content-type, origin, referer` |

**Nota importante:** el backend temporal es PouchDB-server en modo *admin-party*: responde **401** si recibe Basic Auth con esas credenciales. El cliente Axios hace un único retry sin `Authorization` y luego desactiva `api.defaults.auth` para no repetir el 401 en cada petición (`src/services/celularesService.js`). Las credenciales quedan documentadas para el CouchDB real de `docker-compose.yml`, si se llegara a levantar.

`.env` (ignorado por Git) contiene los valores activos de desarrollo:

| Clave | Valor |
|---|---|
| `VITE_COUCHDB_URL` | `/couchdb` (proxy de Vite en desarrollo) |
| `VITE_COUCHDB_PROXY_TARGET` | `http://127.0.0.1:5984` |
| `VITE_COUCHDB_DB` | `fpi-imagenes` |
| `VITE_COUCHDB_USER` | `tiendacell_admin` |
| `VITE_COUCHDB_PASS` | `Tc!2026_Fpi#CellPhone_9b7a` (entre comillas: contiene `#`) |

Para el despliegue, `scripts/deploy-temporal.sh` exporta `VITE_COUCHDB_URL=<URL pública del túnel>` **antes de compilar**, porque las variables `VITE_*` se hornean en el bundle.

## 3. Backend local

Scripts:
- `scripts/start-couchdb.sh`: usa `node_modules/.bin/pouchdb-server`, guarda datos en `.data/pouchdb`, logs en `.data/logs` y PID en `.data/pouchdb.pid`. No escribe fuera del proyecto.
- `scripts/init-couchdb.mjs`: crea `_users`, `_replicator`, `_global_changes` y `fpi-imagenes`, configura CORS e inserta 3 anuncios de prueba **con imágenes Unsplash** si la base está vacía.

Verificación real:
- `GET http://127.0.0.1:5984/` → `{"express-pouchdb":"Welcome!","version":"4.2.0",...}`
- `GET /fpi-imagenes/_all_docs?include_docs=true` → `total_rows: 3` (Samsung Galaxy S24, iPhone 14, Xiaomi Redmi Note 13 Pro), cada uno con `imagenes[]`.
- Preflight `OPTIONS` con `Origin: https://ejemplo.netlify.app` → **204** con `Access-Control-Allow-Origin`, `Access-Control-Allow-Credentials: true`, métodos y headers esperados.

## 4. Despliegue temporal (quick tunnel)

URL pública actual: **ver `.data/url-publica.txt`** (cambia en cada reinicio del túnel).
El 2026-11-27 quedó activa en `https://das-santa-separately-landing.trycloudflare.com`, con PouchDB y cloudflared corriendo como usuario `chelito`.

`./scripts/deploy-temporal.sh` hace, en orden:
1. Arranca PouchDB local (si no está corriendo).
2. Inicializa/verifica la DB y el seed.
3. Levanta `bin/cloudflared tunnel --no-autoupdate --url http://127.0.0.1:5984`, reutiliza el túnel vivo si responde y reintenta hasta 5 veces si Cloudflare devuelve 429 al aprovisionar.
4. Verifica la API pública. En este equipo Tailscale sobreescribe `/etc/resolv.conf` y **no resuelve** `*.trycloudflare.com`; el script usa `dig @1.1.1.1` + `curl --resolve` solo para la verificación. Un navegador en otra red (o Netlify) resuelve normalmente.
5. Compila con `VITE_COUCHDB_URL` apuntando al túnel.
6. Regenera `TiendaCellPhone-spa-netlify/` y `TiendaCellPhone-spa-netlify.zip`.

Verificación pública ejecutada contra el túnel:
- `GET /fpi-imagenes/_all_docs?include_docs=true` → **200**, 3 documentos con imágenes (comprobado también desde red externa).
- `POST` con Basic Auth → **401**; reintento sin auth → **201** (crea anuncio).
- `PUT` de adjunto PNG al documento creado → **201**, `_attachments` presente.
- `DELETE` del documento de prueba → **200**; catálogo vuelve a 3 anuncios.
- CORS preflight público → **204** con los headers correctos.

### Cómo publicar en Netlify
1. Ejecutar `./scripts/deploy-temporal.sh`.
2. Subir a Netlify **el contenido de `TiendaCellPhone-spa-netlify/`** (drag & drop) o descomprimir `TiendaCellPhone-spa-netlify.zip` y subir ese contenido. No subir la carpeta padre.
3. Si se reinicia el túnel, repetir el paso 1 y volver a subir el build: la URL cambia y ya quedó horneada en el JS.
4. Si en cambio Netlify compila desde GitHub, configurar la variable de entorno `VITE_COUCHDB_URL` con la URL vigente y hacer *Clear cache and deploy*.

## 5. Seguridad

- `.env`, `.data/`, `bin/cloudflared` y `log.txt` están en `.gitignore`.
- Este documento y `docker-compose.yml` contienen credenciales de desarrollo: **no publicarlos en un repo público**; rotar antes de usar en producción.
- El modo *admin-party* permite **lectura y escritura** sin autenticación real: el despliegue es **temporal** y no debe dejarse levantado varios días sin reforzarlo.
- `netlify.toml` mantiene `publish = "dist/spa"` y el fallback `/* -> /index.html 200`; el router está en modo **hash**, por lo que no depende de rewrites del servidor.
