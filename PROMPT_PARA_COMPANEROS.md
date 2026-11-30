# Prompt exacto para replicar el proyecto desde cero

> Copia **todo** el contenido de este archivo y pégalo en una sesión nueva de OpenCode con permisos completos de terminal.
> No necesitas pasarle este repositorio ni ningún machote: el prompt es autocontenido.

---

Eres un desarrollador senior de Vue 3, Quasar Framework y DevOps. Tu tarea es crear desde cero una aplicación web tipo eBay enfocada exclusivamente en compra y venta de celulares, dejándola **funcionando de verdad**: catálogo con fotos en las tarjetas, detalle con carrusel, formulario con subida múltiple de fotos, filtros, carrito, borrador, backend CouchDB-compatible, túnel HTTPS público temporal y build final verificado.

Tienes **permisos completos en terminal** para instalar dependencias, herramientas y servicios dentro del proyecto. No pidas permiso para instalar paquetes: instálalos y verifícalos.

## 0. Reglas críticas

1. Crea todo en una carpeta nueva e independiente llamada `TiendaCellPhone/` dentro del directorio actual. **No modifiques, sobrescribas ni elimines archivos ajenos** al proyecto anterior.
2. Si existe un proyecto anterior, úsalo **solo en modo lectura** como referencia opcional. Ante cualquier diferencia, manda este prompt.
3. **No instales ni modifiques servicios del sistema**: no Docker, no CouchDB nativo, no Caddy, no Nginx/Apache, no Tailscale, no ngrok, no túnel nombrado de Cloudflare, no VPS. Todo debe quedar dentro de `TiendaCellPhone/`.
4. El backend será **PouchDB-server 4.2.0** instalado como dependencia local (API compatible con CouchDB). La exposición pública será un **cloudflared quick tunnel sin cuenta**, con el binario descargado dentro del proyecto.
5. Las credenciales serán **nuevas para este proyecto**, generadas por ti, documentadas en `EVIDENCIA_CREDENCIALES.md` y guardadas en `.env` (ignorado por Git). Nunca las subas a un repo público.

## 1. Preguntas iniciales obligatorias

Antes de escribir código, usa la herramienta de preguntas del harness y haz exactamente estas preguntas. Espera las respuestas y adáptate a ellas:

1. **Tema de color:** «¿Qué color principal quieres para la tienda? Responde con un nombre o código hexadecimal (ej. rojo `#d32f2f`, azul `#1565c0`, verde `#2e7d32`, morado `#6a1b9a`). Si no tienes preferencia uso rojo `#d32f2f`.»
2. **Imágenes:** «¿Quieres fotos precargadas? Elige: (a) usar fotos de internet distintas a las del proyecto de ejemplo, (b) voy a adjuntar mis propias fotos, (c) sin fotos por ahora. Si eliges (b), dime dónde las dejaste o adjúntalas.»
3. **Despliegue final:** «¿Cómo vas a publicar? Elige: (a) repositorio conectado a Netlify con variables de entorno, (b) ZIP / drag & drop con quick tunnel, (c) ambos. Prepararé los dos y te diré cuál usar.»

Reglas según respuesta:

- **Color:** usa el hexadecimal elegido para `$primary`. Deriva `$secondary` más oscuro, `$accent` más claro y mantén contraste limpio sobre blanco. Si el usuario no responde, usa `#d32f2f`.
- **Imágenes internet:** usa 3 fotos de celulares **distintas** a estas URLs/base: `photo-1610945265064-0e34e5519bbf`, `photo-1592750475338-74b7b21085ab`, `photo-1598327105666-5b89351aff97`. Candidatas válidas (verifica cada una con `curl -o /dev/null -w '%{http_code}'` y descarta las que no den 200): `photo-1578303512597-81e6cc155b3e`, `photo-1511707171634-5f897ff02aa9`, `photo-1580910051074-3eb694886505`, `photo-1606041008023-472dfb5e530f`, `photo-1565849904461-04a58ad377e0`. Guárdalas como URLs `https://images.unsplash.com/<id>?w=1000&q=80` en el campo `imagenes` del seed.
- **Imágenes propias:** pide al usuario que las deje dentro de `TiendaCellPhone/fotos-propias/` (o las adjunte). Al crear el seed, guárdalas como **attachments** de cada documento con `PUT /<db>/<id>/<nombre>?rev=<rev>` yctime-type correcto; el servicio ya sabrá construir las URLs desde `_attachments`.
- **Sin fotos:** deja `imagenes: []`, pero el código debe seguir mostrando un placeholder y no romperse.

## 2. Auditoría del entorno

Ejecuta y registra en la evidencia:

- `uname -a`, `cat /etc/os-release`, `hostname`.
- `node -v`, `npm -v` (si faltan o son < 20, instala Node 22 portable dentro de `~/.local` y enlázalo; o usa el que ya haya).
- `command -v` de: `curl`, `git`, `zip`, `dig`, `python3`, `docker`, `couchdb`, `certbot`, `caddy`, `cloudflared`, `nginx`, `apache2`.
- IP local y IP pública saliente. No abras puertos ni toques el router.

## 3. Stack y parámetros obligatorios

- **Framework:** Quasar Framework + Vite, Vue 3 usando **exclusivamente `<script setup>`** en todos los componentes y páginas.
- **Estado global:** Pinia (filtros y carrito).
- **HTTP / DB:** Axios conectado a CouchDB/PouchDB, base de datos `fpi-imagenes`.
- **Estilos:** SCSS con `$primary` = color elegido en el paso 1.
- **Router:** modo hash (`vueRouterMode: 'hash'`).
- **Netlify:** `netlify.toml` con `npm run build`, publish `dist/spa` y redirect `/* -> /index.html 200`.
- **Notificaciones:** plugin `Notify` de Quasar.

## 4. Estructura exacta a crear

```text
TiendaCellPhone/
├─ quasar.config.js
├─ netlify.toml
├─ .env
├─ .env.example
├─ docker-compose.yml
├─ EVIDENCIA_CREDENCIALES.md
├─ PROMPT_PARA_COMPANEROS.md   ← este archivo, si lo copiaste aquí
├─ package.json
├─ bin/cloudflared             ← descargado por el script, ignorado por Git
├─ scripts/
│  ├─ start-couchdb.sh
│  ├─ init-couchdb.mjs
│  └─ deploy-temporal.sh
└─ src/
   ├─ App.vue
   ├─ boot/pinia.js
   ├─ css/quasar.variables.scss
   ├─ css/app.scss
   ├─ layouts/MainLayout.vue
   ├─ pages/IndexPage.vue
   ├─ pages/ProductoDetalle.vue
   ├─ pages/NuevoAnuncioPage.vue
   ├─ pages/EstadisticasPage.vue
   ├─ pages/ErrorNotFound.vue
   ├─ router/routes.js
   ├─ services/celularesService.js
   ├─ stores/filtros.js
   ├─ stores/carrito.js
   └─ composables/useBorrador.js
```

## 5. Instalación

1. Crea la carpeta y entra en ella.
2. Ejecuta `npm install` (o `npm init` si no hay `package.json`) e instala: `quasar`, `@quasar/app-vite`, `@quasar/extras`, `vue`, `vue-router`, `pinia`, `axios`, `vite`, `sass-embedded`, `postcss`, `autoprefixer`.
3. Instala como **devDependency** `pouchdb-server@4.2.0`.
4. Agrega scripts: `dev`, `build` (`quasar build`), `lint`, `format`.
5. Ejecuta `npx quasar prepare` y verifica que no haya errores.

## 6. Configuración

### `quasar.config.js`
- `boot: ['pinia']`, `css: ['app.scss']`, `extras: ['roboto-font', 'material-icons']`.
- `build.vueRouterMode: 'hash'`.
- `build.env` leyendo `process.env.VITE_COUCHDB_URL`, `VITE_COUCHDB_DB`, `VITE_COUCHDB_USER`, `VITE_COUCHDB_PASS` con defaults `/couchdb`, `fpi-imagenes`, `''`, `''`.
- `devServer.proxy['/couchdb']` → `process.env.VITE_COUCHDB_PROXY_TARGET || 'http://127.0.0.1:5984'`, `changeOrigin: true`, `rewrite` quitando el prefijo `/couchdb`.
- `framework.plugins: ['Notify']`, posición `top`, timeout `2200`.

### `.env` y `.env.example`
Genera credenciales nuevas tipo `tiendacell_<slug>_admin` / contraseña aleatoria segura (mínimo 20 caracteres con símbolos). En `.env`:

```dotenv
VITE_COUCHDB_URL=/couchdb
VITE_COUCHDB_PROXY_TARGET=http://127.0.0.1:5984
VITE_COUCHDB_DB=fpi-imagenes
VITE_COUCHDB_USER=<usuario_generado>
VITE_COUCHDB_PASS="<contraseña_generada>"
```

**Crítico:** la contraseña va entre comillas dobles; si contiene `#`, `dotenv` la truncaría sin comillas. `.env.example` lleva la misma estructura con valores ficticios y sin secretos.

### `.gitignore`
Incluye: `node_modules`, `/dist`, `.env`, `.env.local`, `.data/`, `/bin/cloudflared`, `/log.txt`, `*.log`.

### `docker-compose.yml`
Servicio `couchdb:3.3` en `5984:5984`, con `COUCHDB_USER` y `COUCHDB_PASSWORD` **parametrizados** (`${COUCHDB_USER:-...}`) y volúmenes. Es solo respaldo reproducible; no intentes usarlo si Docker no está disponible.

## 7. Backend local y scripts

### `scripts/start-couchdb.sh`
- `set -euo pipefail`; calcula `ROOT` desde el script.
- Usa `ROOT/node_modules/.bin/pouchdb-server`, datos en `.data/pouchdb`, config en `.data/pouchdb-config.json`, logs en `.data/logs`, PID en `.data/pouchdb.pid`.
- Si ya está corriendo y responde, no lo reinicia.
- Arranca con `--dir ... --config ... --port 5984 --host 127.0.0.1`, con `nohup`, y espera hasta 30 s a que `curl http://127.0.0.1:5984/` responda.
- **Haz `cd "$ROOT/.data"` antes de lanzarlo**: PouchDB escribe `log.txt` en el directorio de trabajo y no debe contaminar la raíz.

### `scripts/init-couchdb.mjs`
- Lee `.env` con un parser simple que quite comillas envolventes.
- Hace `PUT` de `_users`, `_replicator`, `_global_changes` y `fpi-imagenes`, tolerando 412.
- Configura CORS vía `/_config/...` (y fallback): `httpd.enable_cors=true`, `chttpd.enable_cors=true`, `cors.origins=*`, `cors.credentials=true`, `cors.methods=GET, PUT, POST, HEAD, DELETE`, `cors.headers=accept, authorization, content-type, origin, referer`.
- Si la base está vacía, inserta 3 documentos `type: 'celular'` con: `titulo`, `marca`, `modelo`, `sistema`, `pantalla`, `precio`, `estado`, `descripcion`, `vendedor`, `telefono`, `fecha` ISO e `imagenes` según la respuesta del paso 1. Usa `_bulk_docs`.
- Soporta admin-party: si una petición con Basic Auth devuelve 401, reintenta sin auth.

### `bin/cloudflared` y `scripts/deploy-temporal.sh`
El script debe:

1. Detectar arquitectura (`x86_64|amd64` → `amd64`, `aarch64|arm64` → `arm64`) y descargar `https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-<arch>` a `bin/cloudflared` si no existe. `chmod +x`.
2. Levantar DB con `start-couchdb.sh` e inicializar con `init-couchdb.mjs`.
3. Reutilizar el túnel si el PID sigue vivo y la URL guardada en `.data/url-publica.txt` responde. Si no, matar el anterior y lanzar:
   `bin/cloudflared tunnel --no-autoupdate --url http://127.0.0.1:5984`
   con log en `.data/logs/cloudflared.log`.
4. Extraer la URL con `grep -oE 'https://[a-z0-9-]+\.trycloudflare\.com' ... | tail -1`. Si Cloudflare devuelve 429 al aprovisionar, reintentar hasta 5 veces con espera creciente.
5. Verificar `GET <URL>/<DB>/_all_docs?limit=1`. En equipos donde Tailscale sobreescribe `/etc/resolv.conf` y no resuelve `*.trycloudflare.com`, usar `dig +short @1.1.1.1 <host>` y `curl --resolve <host>:443:<ip>` **solo para la verificación**.
6. Exportar `VITE_COUCHDB_URL=<URL>` y ejecutar `npm run build`. Las variables `VITE_*` se hornean en el bundle: cambiar la URL obliga a recompilar.
7. Copiar `dist/spa/` a `TiendaCellPhone-spa-netlify/` y generar `TiendaCellPhone-spa-netlify.zip`.
8. Imprimir la URL, la ruta del ZIP y la advertencia de que la URL cambia al reiniciar.

## 8. Código frontend

### `src/services/celularesService.js`
- `BASE = (import.meta.env.VITE_COUCHDB_URL || '/couchdb').replace(/\/$/, '')`, `DB`, `USER`, `PASS`.
- `api = axios.create({ baseURL: '${BASE}/${DB}', timeout: 20000 })`.
- Si hay `USER`, setea `api.defaults.auth = { username: USER, password: PASS }`.
- Interceptor de respuesta: si `401`, no se ha reintentado y hay `USER`, marca `__retriedNoAuth`, **pone `api.defaults.auth = null`** y reintenta con `auth: null` y sin header `Authorization`. Esto es necesario porque PouchDB en admin-party rechaza Basic Auth; sin el fix habría un 401 en cada petición.
- `buildImageUrls(doc)`: combina `_attachments` (`<BASE>/<DB>/<id>/<name>?rev=<rev>`), `doc.imagenes` y campos legacy `imagen`/`image`, sin duplicados.
- `normalizarDoc(doc)`: expone `id`, `_id`, `_rev`, `titulo`, `marca`, `modelo`, `sistema`, `pantalla`, `precio`, `estado`, `descripcion`, `vendedor`, `telefono`, `fecha`, `imagenes`, `imagen = imagenes[0] || ''`, `raw`.
- Funciones exportadas: `obtenerAnuncios()` (`_all_docs?include_docs=true&descending=true`, filtrando `_design/` y docs sin datos de celular), `obtenerAnuncioPorId(id)`, `subirFoto(docId, rev, archivo, index)` (`PUT` attachment con nombre sanitizado y `Content-Type`), `crearAnuncio(datos, archivosFotos)` (POST doc, sube fotos en secuencia actualizando `rev`, reintenta leer el doc final y usa dataURLs solo como último fallback).
- Exporta también `celularesService` como default.

### Stores y composable
- `stores/filtros.js`: Pinia options store con `busqueda`, `marca`, `sistema`, `pantalla`, `precioMin`, `precioMax`, `orden`; getter `filtrosActivos`; getter `filtrarAnuncios` con búsqueda insensible a mayúsculas, marca/sistema/pantalla, rango de precio y orden (`recientes`, `precio-asc`, `precio-desc`, `marca`); acciones `set*` y `limpiarFiltros`.
- `stores/carrito.js`: items persistidos en `localStorage['tiendacellphone_carrito']`; getters `cantidadTotal` y `total`; acciones `agregar`, `quitar`, `incrementar`, `decrementar`, `actualizarCantidad`, `vaciar`, `persistir`.
- `composables/useBorrador.js`: guarda/restaura/limpia un objeto reactive en `localStorage` con debounce, expone `restaurado`, `guardar`, `limpiar`, `cargar`.

### Layout y páginas
- `MainLayout.vue`: encabezado con degradado del color elegido, título, buscador (desktop y móvil), botón de carrito con badge, barra de nav, drawer izquierdo de filtros (marca, sistema, pantalla, precio mín/máx y limpiar), menú móvil, drawer derecho del carrito con cantidades, total, «Comprar» (Notify + vaciar) y «Vaciar carrito». `<router-view @abrir-carrito="cartDrawer = true" />`.
- `IndexPage.vue`: título, selector de orden, banner de error de conexión, skeletons, grid responsive, paginación de 8 por página, tarjetas clicables a `/anuncio/:id`. **Crítico:** en la tarjeta usa:
  ```vue
  <q-img
    :src="item.imagenes?.[0] || item.imagen || placeholder"
    :ratio="4 / 3"
    class="bg-grey-2"
    :alt="item.titulo"
  >
  ```
  `ratio` **debe ser numérico**: `ratio="4/3"` como string da `NaN` en Quasar 2.27 y la imagen queda con altura 0 (por eso no se ve en el grid aunque sí en el detalle). Incluye slot `#error` con icono «Sin imagen», badge de estado, marca, título, modelo/sistema/pantalla y precio.
- `ProductoDetalle.vue`: botones «Inicio» y «Carrito`, carrusel con `height="480px"` y una slide por imagen, lista de especificaciones, descripción, botones «Comprar» (agrega al carrito, Notify y abre drawer) e «Inicio`. Maneja loading, error con retry y `watch(() => route.params.id, cargar)`.
- `NuevoAnuncioPage.vue`: formulario validado con título, marca, modelo, sistema, pantalla, precio, estado, contacto, vendedor y descripción; `q-file multiple accept="image/*"` con previews y botón para quitar; banner si se restauró borrador; botones «Publicar anuncio», «Limpiar formulario» y «Descartar borrador»; al publicar navega a `/anuncio/:id`.
- `EstadisticasPage.vue`: card centrado indicando «pendiente de definir con el ingeniero».
- `ErrorNotFound.vue`: 404 a pantalla completa con botón «Ir al inicio`.
- `routes.js`: `''`, `anuncio/:id`, `nuevo`, `estadisticas` como hijos de `MainLayout`, más fallback 404.

## 9. Evidencia y verificación final

Crea `EVIDENCIA_CREDENCIALES.md` con: entorno real, comandos ejecutados, versiones instaladas, credenciales generadas, CORS configurado, URL pública vigente, verificaciones y pasos de publicación. Avisa que el backend es temporal y de escritura abierta; rotar credenciales antes de producción.

Antes de dar por terminado, ejecuta y verifica:

1. `./scripts/start-couchdb.sh` y `node scripts/init-couchdb.mjs` sin errores.
2. `GET http://127.0.0.1:5984/fpi-imagenes/_all_docs?include_docs=true` → 3 docs con imágenes/adjuntos.
3. Preflight `OPTIONS` con `Origin` externo → 204 con headers CORS.
4. `./scripts/deploy-temporal.sh` → build exitoso y ZIP generado.
5. Prueba funcional contra la URL pública: crear un doc con Basic (401 esperado) y sin auth (201), subir un adjunto (201), borrar el doc de prueba (200), catálogo vuelve a 3.
6. Abre el build con un navegador headless (Chromium/Playwright si está disponible; si no, al menos inspecciona el DOM) y comprueba que las **3 tarjetas tienen `<img>` con altura > 0** y `naturalWidth > 0`. Si miden 0, revisa el `ratio` numérico.
7. Confirma que `dist/spa/index.html` y los assets existen y que el bundle contiene la URL pública de CouchDB.

## 10. Entrega final

Reporta al usuario:

- Color aplicado y cómo cambiarlo.
- Origen de las imágenes (internet/propias/sin fotos) y URLs usadas.
- URL pública actual de CouchDB y que cambia si se reinicia el túnel.
- Ruta del ZIP y de la carpeta a subir.
- Si eligió Netlify conectado a Git: variables `VITE_*` a configurar y necesidad de *Clear cache and deploy*.
- Variables pendientes y advertencias de seguridad.
- No hagas commit/push a menos que el usuario lo pida explícitamente.

## Criterios de aceptación

- [ ] Estructura exacta creada dentro de `TiendaCellPhone/`.
- [ ] Todo componente/página usa `<script setup>`.
- [ ] Tema con el color elegido y contraste limpio.
- [ ] Pinia, Axios, CouchDB/PouchDB, hash router, Notify y Netlify configurados.
- [ ] 3 anuncios con fotos visibles **en las tarjetas** y en el detalle.
- [ ] Filtros, orden, paginación, carrito y borrador funcionando.
- [ ] Formulario crea anuncios con fotos como attachments.
- [ ] Backend local + quick tunnel HTTPS público + build compilado sin errores.
- [ ] `EVIDENCIA_CREDENCIALES.md` completo y `.env` ignorado.
