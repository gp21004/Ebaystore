<template>
  <q-page class="q-pa-md q-pa-lg-lg">
    <div class="row items-center q-col-gutter-md q-mb-md">
      <div class="col-12 col-md">
        <div class="text-h4 text-weight-bold">Estadísticas del catálogo</div>
        <div class="text-soft">Métricas calculadas con los anuncios publicados y tu carrito local.</div>
      </div>
      <div class="col-12 col-sm-5 col-md-2">
        <q-btn
          color="primary"
          unelevated
          icon="refresh"
          label="Actualizar"
          class="full-width"
          :loading="loading"
          @click="cargar"
        />
      </div>
    </div>

    <q-banner rounded class="bg-blue-1 text-info q-mb-md app-card">
      <template #avatar><q-icon name="info" color="info" /></template>
      No se registran ventas reales. Estas cifras describen el <strong>inventario publicado</strong> y el carrito guardado en
      <strong>este navegador</strong>; no representan ingresos, pedidos ni clientes.
    </q-banner>

    <q-banner v-if="errorConexion" rounded class="bg-red-1 text-negative q-mb-md app-card">
      <template #avatar><q-icon name="cloud_off" color="negative" /></template>
      No se pudo leer la base de anuncios. Revisa que el backend siga activo.
      <template #action>
        <q-btn flat color="negative" label="Reintentar" @click="cargar" />
      </template>
    </q-banner>

    <div v-if="loading" class="row q-col-gutter-md">
      <div v-for="n in 4" :key="n" class="col-12 col-sm-6 col-md-3">
        <q-card class="app-card q-pa-md">
          <q-skeleton type="rect" height="48px" />
          <q-skeleton type="text" width="60%" class="q-mt-sm" />
        </q-card>
      </div>
    </div>

    <div v-else-if="anuncios.length === 0" class="empty-state q-pa-xl text-center">
      <q-icon name="inventory_2" size="64px" color="grey-5" />
      <div class="text-h6 q-mt-md">Aún no hay anuncios para analizar</div>
      <div class="text-soft q-mt-sm">Publica el primer celular y las métricas aparecerán automáticamente.</div>
      <q-btn color="primary" unelevated class="q-mt-md" label="Publicar anuncio" to="/nuevo" />
    </div>

    <template v-else>
      <div class="row q-col-gutter-md q-mb-md">
        <div v-for="kpi in kpis" :key="kpi.label" class="col-12 col-sm-6 col-md-3">
          <q-card class="app-card full-height q-pa-md">
            <div class="row items-center no-wrap">
              <q-avatar :color="kpi.color" text-color="white" :icon="kpi.icon" size="42px" />
              <div class="q-ml-md">
                <div class="text-caption text-grey-7">{{ kpi.label }}</div>
                <div class="text-h6 text-weight-bold">{{ kpi.value }}</div>
              </div>
            </div>
            <div v-if="kpi.hint" class="text-caption text-grey-6 q-mt-sm">{{ kpi.hint }}</div>
          </q-card>
        </div>
      </div>

      <div class="row q-col-gutter-md">
        <div v-for="sec in distribuciones" :key="sec.title" class="col-12 col-md-6">
          <q-card class="app-card full-height q-pa-md">
            <div class="row items-center no-wrap q-mb-md">
              <q-icon :name="sec.icon" color="primary" size="22px" class="q-mr-sm" />
              <div class="text-subtitle1 text-weight-bold">{{ sec.title }}</div>
              <q-space />
              <div class="text-caption text-grey-6">{{ sec.total }} anuncios</div>
            </div>

            <div v-if="sec.rows.length === 0" class="text-caption text-grey-6">Sin datos disponibles.</div>

            <div v-for="row in sec.rows" :key="row.label" class="q-mb-md">
              <div class="row items-center no-wrap q-mb-xs">
                <div class="text-caption">{{ row.label }}</div>
                <q-space />
                <div class="text-caption text-grey-7">{{ row.count }} · {{ row.pct }}%</div>
              </div>
              <q-linear-progress :value="row.frac" size="9px" color="primary" track-color="grey-3" rounded />
            </div>
          </q-card>
        </div>

        <div class="col-12 col-md-6">
          <q-card class="app-card full-height q-pa-md">
            <div class="row items-center no-wrap q-mb-md">
              <q-icon name="schedule" color="primary" size="22px" class="q-mr-sm" />
              <div class="text-subtitle1 text-weight-bold">Publicaciones recientes</div>
            </div>

            <div class="row q-col-gutter-md q-mb-md">
              <div class="col-6">
                <div class="text-caption text-grey-7">Últimos 7 días</div>
                <div class="text-h6 text-weight-bold">{{ recientes7 }}</div>
              </div>
              <div class="col-6">
                <div class="text-caption text-grey-7">Últimos 30 días</div>
                <div class="text-h6 text-weight-bold">{{ recientes30 }}</div>
              </div>
            </div>

            <q-separator class="q-mb-md" />

            <div v-if="recientes.length === 0" class="text-caption text-grey-6">Sin fechas válidas en los anuncios.</div>
            <q-list v-else dense separator>
              <q-item v-for="item in recientes" :key="item.id" clickable v-ripple :to="`/anuncio/${item.id}`">
                <q-item-section>
                  <q-item-label class="ellipsis">{{ item.titulo }}</q-item-label>
                  <q-item-label caption>{{ item.marca }} · {{ formatearFecha(item.fecha) }}</q-item-label>
                </q-item-section>
                <q-item-section side>
                  <div class="price-badge">{{ money(item.precio) }}</div>
                </q-item-section>
              </q-item>
            </q-list>
          </q-card>
        </div>

        <div class="col-12 col-md-6">
          <q-card class="app-card full-height q-pa-md">
            <div class="row items-center no-wrap q-mb-md">
              <q-icon name="shopping_cart" color="primary" size="22px" class="q-mr-sm" />
              <div class="text-subtitle1 text-weight-bold">Tu carrito</div>
              <q-space />
              <div class="text-caption text-grey-6">Solo este navegador</div>
            </div>

            <div class="row q-col-gutter-md q-mb-md">
              <div class="col-4">
                <div class="text-caption text-grey-7">Productos</div>
                <div class="text-h6 text-weight-bold">{{ carrito.items.length }}</div>
              </div>
              <div class="col-4">
                <div class="text-caption text-grey-7">Unidades</div>
                <div class="text-h6 text-weight-bold">{{ carrito.cantidadTotal }}</div>
              </div>
              <div class="col-4">
                <div class="text-caption text-grey-7">Valor estimado</div>
                <div class="text-h6 text-weight-bold">{{ money(carrito.total) }}</div>
              </div>
            </div>

            <q-separator class="q-mb-md" />

            <div class="text-caption text-grey-7 q-mb-sm">Marcas en tu carrito</div>
            <div v-if="carritoMarcas.length === 0" class="text-caption text-grey-6">Tu carrito está vacío.</div>
            <div v-for="row in carritoMarcas" :key="row.label" class="q-mb-md">
              <div class="row items-center no-wrap q-mb-xs">
                <div class="text-caption">{{ row.label }}</div>
                <q-space />
                <div class="text-caption text-grey-7">{{ row.count }} uds. · {{ row.pct }}%</div>
              </div>
              <q-linear-progress :value="row.frac" size="9px" color="secondary" track-color="grey-3" rounded />
            </div>

            <div class="text-caption text-grey-6 q-mt-md">
              Este carrito es local y no se comparte: no debe interpretarse como demanda global ni como venta.
            </div>
          </q-card>
        </div>
      </div>
    </template>
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useCarritoStore } from 'src/stores/carrito'
import { obtenerAnuncios } from 'src/services/celularesService'

const carrito = useCarritoStore()
const anuncios = ref([])
const loading = ref(true)
const errorConexion = ref(false)

const RANGOS_PRECIO = [
  { label: 'Menos de $300', min: 0, max: 300 },
  { label: '$300 – $600', min: 300, max: 600 },
  { label: '$600 – $1,000', min: 600, max: 1000 },
  { label: 'Más de $1,000', min: 1000, max: Infinity },
]

function money(value) {
  const n = Number(value) || 0
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function dateTime(value) {
  if (value === null || value === undefined || value === '') return NaN
  const t = new Date(value).getTime()
  return Number.isFinite(t) ? t : NaN
}

function formatearFecha(value) {
  const t = dateTime(value)
  return Number.isFinite(t) ? new Date(t).toLocaleDateString() : 'Sin fecha'
}

function groupCount(list, keyFn, fallback = 'Sin definir') {
  const map = new Map()
  for (const item of list) {
    const raw = keyFn(item)
    const key = raw === '' || raw === null || raw === undefined ? fallback : String(raw)
    map.set(key, (map.get(key) || 0) + 1)
  }
  return map
}

function rowsFromMap(map, total, limit = 6) {
  return [...map.entries()]
    .map(([label, count]) => ({
      label,
      count,
      frac: total ? count / total : 0,
      pct: total ? Math.round((count / total) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
}

const precios = computed(() =>
  anuncios.value
    .map((a) => Number(a.precio) || 0)
    .filter((n) => Number.isFinite(n) && n > 0),
)

const precioPromedio = computed(() => {
  if (precios.value.length === 0) return 0
  return precios.value.reduce((acc, n) => acc + n, 0) / precios.value.length
})

const precioMin = computed(() => (precios.value.length ? Math.min(...precios.value) : 0))
const precioMax = computed(() => (precios.value.length ? Math.max(...precios.value) : 0))
const valorInventario = computed(() => precios.value.reduce((acc, n) => acc + n, 0))

const conFotoPct = computed(() => {
  const total = anuncios.value.length
  if (!total) return 0
  const conFoto = anuncios.value.filter((a) => Array.isArray(a.imagenes) && a.imagenes.length > 0).length
  return Math.round((conFoto / total) * 100)
})

const kpis = computed(() => [
  {
    label: 'Anuncios publicados',
    value: anuncios.value.length,
    icon: 'sell',
    color: 'primary',
    hint: `Con foto: ${conFotoPct.value}% · Valor del inventario: ${money(valorInventario.value)}`,
  },
  {
    label: 'Precio promedio',
    value: money(precioPromedio.value),
    icon: 'show_chart',
    color: 'info',
    hint: `${precios.value.length} anuncios con precio`,
  },
  {
    label: 'Precio mínimo',
    value: money(precioMin.value),
    icon: 'price_check',
    color: 'positive',
    hint: 'El más bajo del catálogo',
  },
  {
    label: 'Precio máximo',
    value: money(precioMax.value),
    icon: 'trending_up',
    color: 'warning',
    hint: 'El más alto del catálogo',
  },
])

const distribuciones = computed(() => {
  const total = anuncios.value.length
  const porMarca = rowsFromMap(groupCount(anuncios.value, (a) => a.marca), total, 6)
  const porEstado = rowsFromMap(groupCount(anuncios.value, (a) => a.estado || 'Sin estado'), total, 6)
  const porSistema = rowsFromMap(groupCount(anuncios.value, (a) => a.sistema || 'Sin sistema'), total, 6)
  const porRango = RANGOS_PRECIO.map((r) => {
    const count = precios.value.filter((p) => p >= r.min && p < r.max).length
    return {
      label: r.label,
      count,
      frac: total ? count / total : 0,
      pct: total ? Math.round((count / total) * 100) : 0,
    }
  })

  return [
    { title: 'Anuncios por marca', icon: 'branding_watermark', total, rows: porMarca },
    { title: 'Estado de los equipos', icon: 'verified', total, rows: porEstado },
    { title: 'Sistema operativo', icon: 'phone_android', total, rows: porSistema },
    { title: 'Rangos de precio', icon: 'payments', total, rows: porRango },
  ]
})

const conFecha = computed(() =>
  anuncios.value
    .map((a) => ({ ...a, _ts: dateTime(a.fecha) }))
    .filter((a) => Number.isFinite(a._ts)),
)

const recientes = computed(() => [...conFecha.value].sort((a, b) => b._ts - a._ts).slice(0, 5))

function cantidadEnDias(dias) {
  const limite = Date.now() - dias * 24 * 60 * 60 * 1000
  return conFecha.value.filter((a) => a._ts >= limite).length
}

const recientes7 = computed(() => cantidadEnDias(7))
const recientes30 = computed(() => cantidadEnDias(30))

const carritoMarcas = computed(() => {
  const map = new Map()
  for (const item of carrito.items) {
    const key = item.marca || 'Sin marca'
    map.set(key, (map.get(key) || 0) + (Number(item.cantidad) || 0))
  }
  const total = carrito.cantidadTotal || 0
  return [...map.entries()]
    .map(([label, count]) => ({
      label,
      count,
      frac: total ? count / total : 0,
      pct: total ? Math.round((count / total) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
})

async function cargar() {
  loading.value = true
  errorConexion.value = false
  try {
    anuncios.value = await obtenerAnuncios()
  } catch (e) {
    console.error(e)
    errorConexion.value = true
    anuncios.value = []
  } finally {
    loading.value = false
  }
}

onMounted(cargar)
</script>

<style scoped>
.ellipsis {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 260px;
}
</style>
