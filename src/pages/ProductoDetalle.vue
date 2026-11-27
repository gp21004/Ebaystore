<template>
  <q-page class="q-pa-md q-pa-lg-lg">
    <div class="row items-center q-mb-md q-gutter-sm">
      <q-btn flat color="primary" icon="arrow_back" label="Inicio" to="/" />
      <q-space />
      <q-btn
        outline
        color="primary"
        icon="shopping_cart"
        label="Carrito"
        @click="$emit('abrir-carrito')"
      />
    </div>

    <div v-if="loading" class="row q-col-gutter-lg">
      <div class="col-12 col-md-7"><q-skeleton height="420px" class="app-card" /></div>
      <div class="col-12 col-md-5">
        <q-card class="app-card q-pa-md">
          <q-skeleton type="text" width="40%" />
          <q-skeleton type="text" class="text-h4" />
          <q-skeleton type="text" width="60%" />
          <q-skeleton height="120px" class="q-mt-md" />
        </q-card>
      </div>
    </div>

    <q-banner v-else-if="error" rounded class="bg-red-1 text-negative app-card">
      <template #avatar><q-icon name="error" /></template>
      No se pudo cargar el anuncio. {{ error }}
      <template #action>
        <q-btn flat color="negative" label="Reintentar" @click="cargar" />
      </template>
    </q-banner>

    <div v-else-if="anuncio" class="row q-col-gutter-lg">
      <div class="col-12 col-md-7">
        <q-card class="app-card overflow-hidden">
          <q-carousel
            v-if="imagenes.length > 0"
            v-model="slide"
            animated
            arrows
            navigation
            infinite
            control-color="primary"
            height="480px"
            class="bg-grey-2"
          >
            <q-carousel-slide
              v-for="(img, idx) in imagenes"
              :key="idx"
              :name="idx"
              class="q-pa-none"
            >
              <q-img :src="img" fit="contain" style="height: 480px" class="bg-grey-1">
                <template #error>
                  <div class="absolute-full flex flex-center bg-grey-2 text-grey-6 column">
                    <q-icon name="broken_image" size="48px" />
                    <div>Imagen no disponible</div>
                  </div>
                </template>
              </q-img>
            </q-carousel-slide>
          </q-carousel>

          <div v-else class="flex flex-center column bg-grey-2 text-grey-6" style="height: 420px">
            <q-icon name="smartphone" size="96px" />
            <div class="text-subtitle1 q-mt-sm">Sin fotos disponibles</div>
          </div>
        </q-card>
      </div>

      <div class="col-12 col-md-5">
        <q-card class="app-card q-pa-md">
          <div class="row items-center q-gutter-sm q-mb-sm">
            <q-badge :color="anuncio.estado === 'Nuevo' ? 'positive' : 'grey-7'" :label="anuncio.estado" />
            <q-badge color="primary" outline :label="anuncio.marca" />
          </div>

          <div class="text-h4 text-weight-bold q-mb-xs">{{ anuncio.titulo }}</div>
          <div class="text-subtitle1 text-soft q-mb-md">{{ anuncio.modelo }}</div>

          <div class="text-h4 text-primary text-weight-bold q-mb-md">
            ${{ Number(anuncio.precio).toFixed(2) }}
          </div>

          <q-separator class="q-my-md" />

          <q-list dense>
            <q-item>
              <q-item-section avatar><q-icon name="smartphone" color="primary" /></q-item-section>
              <q-item-section>
                <q-item-label caption>Marca / Modelo</q-item-label>
                <q-item-label>{{ anuncio.marca }} {{ anuncio.modelo }}</q-item-label>
              </q-item-section>
            </q-item>
            <q-item>
              <q-item-section avatar><q-icon name="settings" color="primary" /></q-item-section>
              <q-item-section>
                <q-item-label caption>Sistema operativo</q-item-label>
                <q-item-label>{{ anuncio.sistema || 'No especificado' }}</q-item-label>
              </q-item-section>
            </q-item>
            <q-item>
              <q-item-section avatar><q-icon name="straighten" color="primary" /></q-item-section>
              <q-item-section>
                <q-item-label caption>Pantalla</q-item-label>
                <q-item-label>{{ anuncio.pantalla || 'No especificada' }}</q-item-label>
              </q-item-section>
            </q-item>
            <q-item>
              <q-item-section avatar><q-icon name="person" color="primary" /></q-item-section>
              <q-item-section>
                <q-item-label caption>Vendedor</q-item-label>
                <q-item-label>{{ anuncio.vendedor || 'No especificado' }}</q-item-label>
              </q-item-section>
            </q-item>
            <q-item>
              <q-item-section avatar><q-icon name="call" color="primary" /></q-item-section>
              <q-item-section>
                <q-item-label caption>Contacto</q-item-label>
                <q-item-label>{{ anuncio.telefono || 'No especificado' }}</q-item-label>
              </q-item-section>
            </q-item>
          </q-list>

          <q-separator class="q-my-md" />

          <div class="text-subtitle2 text-grey-8 q-mb-xs">Descripción</div>
          <p class="text-body2 text-soft" style="white-space: pre-line">{{ anuncio.descripcion || 'Sin descripción.' }}</p>

          <div class="row q-col-gutter-sm q-mt-md">
            <div class="col-12 col-sm">
              <q-btn
                unelevated
                color="primary"
                icon="shopping_cart"
                label="Comprar"
                class="full-width"
                @click="comprar"
              />
            </div>
            <div class="col-12 col-sm-auto">
              <q-btn outline color="primary" icon="home" label="Inicio" to="/" class="full-width" />
            </div>
          </div>
        </q-card>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useQuasar } from 'quasar'
import { obtenerAnuncioPorId } from 'src/services/celularesService'
import { useCarritoStore } from 'src/stores/carrito'

const emit = defineEmits(['abrir-carrito'])
const route = useRoute()
const $q = useQuasar()
const carrito = useCarritoStore()

const anuncio = ref(null)
const loading = ref(true)
const error = ref('')
const slide = ref(0)

const imagenes = computed(() => (anuncio.value?.imagenes || []).filter(Boolean))

async function cargar() {
  loading.value = true
  error.value = ''
  try {
    anuncio.value = await obtenerAnuncioPorId(route.params.id)
    slide.value = 0
  } catch (e) {
    console.error(e)
    error.value = e?.message || 'Error desconocido'
    anuncio.value = null
  } finally {
    loading.value = false
  }
}

function comprar() {
  if (!anuncio.value) return
  carrito.agregar(anuncio.value)
  $q.notify({ type: 'positive', message: 'Agregado al carrito', icon: 'shopping_cart' })
  emit('abrir-carrito')
}

watch(() => route.params.id, cargar)
onMounted(cargar)
</script>
