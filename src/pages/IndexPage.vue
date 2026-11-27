<template>
  <q-page class="q-pa-md q-pa-lg-lg">
    <div class="row items-center q-col-gutter-md q-mb-md">
      <div class="col-12 col-md">
        <div class="text-h4 text-weight-bold">Celulares en venta</div>
        <div class="text-soft">Explora anuncios, compara precios y encuentra tu próximo equipo.</div>
      </div>
      <div class="col-12 col-sm-6 col-md-3">
        <q-select
          v-model="ordenModel"
          :options="ordenOptions"
          label="Ordenar por"
          dense
          outlined
          emit-value
          map-options
          bg-color="white"
        />
      </div>
    </div>

    <q-banner v-if="errorConexion" rounded class="bg-red-1 text-negative q-mb-md app-card">
      <template #avatar><q-icon name="cloud_off" color="negative" /></template>
      No se pudo conectar con CouchDB (`fpi-imagenes`). Verifica que el servicio esté activo y las credenciales en
      <code>.env</code>. Puedes iniciar la base con <code>docker compose up -d</code> y luego <code>node scripts/init-couchdb.mjs</code>.
    </q-banner>

    <div v-if="loading" class="row q-col-gutter-md">
      <div v-for="n in 8" :key="n" class="col-12 col-sm-6 col-md-4 col-lg-3">
        <q-card class="app-card">
          <q-skeleton height="180px" square />
          <q-card-section>
            <q-skeleton type="text" width="60%" />
            <q-skeleton type="text" />
            <q-skeleton type="text" width="40%" />
          </q-card-section>
        </q-card>
      </div>
    </div>

    <div v-else-if="!errorConexion && anunciosFiltrados.length === 0" class="empty-state q-pa-xl text-center">
      <q-icon name="search_off" size="64px" color="grey-5" />
      <div class="text-h6 q-mt-md">No hay anuncios para mostrar</div>
      <div class="text-soft q-mt-sm">
        {{ anuncios.length === 0 ? 'Aún no hay celulares publicados o la base está vacía.' : 'Prueba ajustando o limpiando los filtros.' }}
      </div>
      <q-btn
        v-if="filtros.filtrosActivos > 0"
        color="primary"
        outline
        class="q-mt-md"
        label="Limpiar filtros"
        @click="filtros.limpiarFiltros()"
      />
      <q-btn v-else color="primary" unelevated class="q-mt-md" label="Publicar anuncio" to="/nuevo" />
    </div>

    <div v-else>
      <div class="row q-col-gutter-md">
        <div
          v-for="item in paginados"
          :key="item.id"
          class="col-12 col-sm-6 col-md-4 col-lg-3"
        >
          <q-card class="app-card cursor-pointer full-height column" @click="$router.push(`/anuncio/${item.id}`)">
            <q-img
              :src="item.imagenes?.[0] || item.imagen || placeholder"
              :ratio="4 / 3"
              class="bg-grey-2"
              :alt="item.titulo"
            >
              <template #error>
                <div class="absolute-full flex flex-center bg-grey-2 text-grey-6 column">
                  <q-icon name="smartphone" size="48px" />
                  <div class="text-caption">Sin imagen</div>
                </div>
              </template>
              <div class="absolute-top-right q-pa-sm">
                <q-badge :color="item.estado === 'Nuevo' ? 'positive' : 'grey-7'" :label="item.estado" />
              </div>
            </q-img>

            <q-card-section class="col">
              <div class="text-overline text-primary">{{ item.marca }}</div>
              <div class="text-subtitle1 text-weight-bold ellipsis-2-lines">{{ item.titulo }}</div>
              <div class="text-caption text-soft q-mt-xs">
                {{ item.modelo }} • {{ item.sistema }} • {{ item.pantalla }}
              </div>
            </q-card-section>

            <q-separator />

            <q-card-actions class="row items-center q-pa-md">
              <div class="text-h6 text-primary text-weight-bold">${{ Number(item.precio).toFixed(2) }}</div>
              <q-space />
              <q-btn flat color="primary" label="Ver" />
            </q-card-actions>
          </q-card>
        </div>
      </div>

      <div class="row justify-center q-mt-lg" v-if="maxPage > 1">
        <q-pagination v-model="pagina" :max="maxPage" color="primary" boundary-numbers direction-links />
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useFiltrosStore } from 'src/stores/filtros'
import { obtenerAnuncios } from 'src/services/celularesService'

const filtros = useFiltrosStore()
const anuncios = ref([])
const loading = ref(true)
const errorConexion = ref(false)
const pagina = ref(1)
const porPagina = 8
const placeholder = 'https://placehold.co/600x450/f5f5f5/9e9e9e?text=Celular'

const ordenOptions = [
  { label: 'Más recientes', value: 'recientes' },
  { label: 'Precio: menor a mayor', value: 'precio-asc' },
  { label: 'Precio: mayor a menor', value: 'precio-desc' },
  { label: 'Marca', value: 'marca' },
]

const ordenModel = computed({
  get: () => filtros.orden,
  set: (v) => filtros.setOrden(v),
})

const anunciosFiltrados = computed(() => filtros.filtrarAnuncios(anuncios.value))
const maxPage = computed(() => Math.max(1, Math.ceil(anunciosFiltrados.value.length / porPagina)))
const paginados = computed(() => {
  const start = (pagina.value - 1) * porPagina
  return anunciosFiltrados.value.slice(start, start + porPagina)
})

watch(
  () => [filtros.busqueda, filtros.marca, filtros.sistema, filtros.pantalla, filtros.precioMin, filtros.precioMax, filtros.orden],
  () => { pagina.value = 1 },
)

watch(maxPage, (m) => {
  if (pagina.value > m) pagina.value = m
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
.ellipsis-2-lines {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 2.8em;
}
</style>
